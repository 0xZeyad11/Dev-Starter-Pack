import { spawnSync } from 'node:child_process';
import fs from 'node:fs/promises';
import http from 'node:http';
import { Socket } from 'node:net';
import type { Express } from 'express';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { ALL_CHALLENGES, getChallengeById } from '@dp/content';
import type { ChallengeFile } from '@dp/shared';
import { createApp } from '../app.js';
import { AiReviewService } from '../ai/review-service.js';
import { createDatabase, type DatabaseHandle } from '../db/client.js';
import { PlaygroundRepository } from '../db/repository.js';
import { validateArchitecture } from '../evaluation/architectural-validator.js';
import { parseCppDiagnosticsOutput } from '../evaluation/cpp-analyzer.js';
import { buildDockerRunArgs, detectOutdatedCppRunnerError } from '../execution/docker-runner.js';
import { ExecutionService } from '../execution/execution-service.js';
import { SubprocessExecutionRunner } from '../execution/subprocess-runner.js';
import { buildJobWorkspace } from '../execution/workspace-builder.js';

const STRATEGY_PAYMENT_CHALLENGE = getChallengeById('strategy-payment')!;
const OBSERVER_MARKET_FEED_CHALLENGE = getChallengeById('observer-market-feed')!;
const FACTORY_METHOD_EXPORTER_CHALLENGE = getChallengeById('factory-method-exporter')!;
const STATE_ORDER_LIFECYCLE_CHALLENGE = getChallengeById('state-order-lifecycle')!;
const VISITOR_AST_EXPRESSIONS_CHALLENGE = getChallengeById('visitor-ast-expressions')!;

async function invokeApp(
  app: Express,
  method: string,
  url: string,
  jsonBody?: unknown,
): Promise<{ status: number; body: unknown }> {
  const payload = jsonBody !== undefined ? Buffer.from(JSON.stringify(jsonBody), 'utf8') : null;
  const socket = new Socket();
  const req = new http.IncomingMessage(socket);
  req.method = method.toUpperCase();
  req.url = url;
  req.headers = payload
    ? {
        'content-type': 'application/json',
        'content-length': String(payload.byteLength),
      }
    : {};

  if (payload) {
    req.push(payload);
  }
  req.push(null);

  return new Promise((resolve, reject) => {
    const res = new http.ServerResponse(req);
    const chunks: Buffer[] = [];

    const origWrite = res.write.bind(res);
    res.write = ((chunk: Buffer | string, ...rest: unknown[]) => {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
      return (origWrite as (...a: unknown[]) => boolean)(chunk, ...rest);
    }) as typeof res.write;

    const origEnd = res.end.bind(res);
    res.end = ((chunk?: Buffer | string, ...rest: unknown[]) => {
      if (chunk && typeof chunk !== 'function') {
        chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
      }
      const raw = Buffer.concat(chunks).toString('utf8');
      let parsed: unknown = raw;
      try {
        parsed = raw ? JSON.parse(raw) : null;
      } catch {
        // Keep raw string
      }
      resolve({ status: res.statusCode, body: parsed });
      return (origEnd as (...a: unknown[]) => typeof res)(chunk, ...rest);
    }) as typeof res.end;

    (app as unknown as (req: unknown, res: unknown, next: (err?: unknown) => void) => void)(
      req,
      res,
      (err?: unknown) => {
        if (err) reject(err);
      },
    );
  });
}

const VALID_CPP_STRATEGY: ChallengeFile[] = [
  {
    path: 'src/types.hpp',
    content: `#pragma once
#include <map>
#include <string>
struct PaymentRequest { double amount = 0.0; std::string currency; std::map<std::string, std::string> metadata; };
struct PaymentResult { bool success = false; std::string method; double amount = 0.0; std::string currency; std::string transaction_id; std::string message; };
`,
  },
  {
    path: 'src/payment_strategy.hpp',
    content: `#pragma once
#include "types.hpp"
#include <string>
class PaymentStrategy {
public:
  virtual ~PaymentStrategy() = default;
  virtual std::string method_name() const = 0;
  virtual PaymentResult pay(const PaymentRequest& request) const = 0;
};
`,
  },
  {
    path: 'src/credit_card_payment.hpp',
    content: `#pragma once
#include "payment_strategy.hpp"
class CreditCardPayment : public PaymentStrategy {
public:
  CreditCardPayment(std::string card_number, std::string card_holder)
    : card_number_(std::move(card_number)), card_holder_(std::move(card_holder)) {}
  std::string method_name() const override { return "credit_card"; }
  PaymentResult pay(const PaymentRequest& req) const override {
    return {true, "credit_card", req.amount, req.currency, "cc-1", "ok"};
  }
private:
  std::string card_number_;
  std::string card_holder_;
};
`,
  },
  {
    path: 'src/paypal_payment.hpp',
    content: `#pragma once
#include "payment_strategy.hpp"
class PayPalPayment : public PaymentStrategy {
public:
  explicit PayPalPayment(std::string email) : email_(std::move(email)) {}
  std::string method_name() const override { return "paypal"; }
  PaymentResult pay(const PaymentRequest& req) const override {
    return {true, "paypal", req.amount, req.currency, "pp-1", "ok"};
  }
private:
  std::string email_;
};
`,
  },
  {
    path: 'src/payment_processor.hpp',
    content: `#pragma once
#include "payment_strategy.hpp"
#include <memory>
class PaymentProcessor {
public:
  explicit PaymentProcessor(std::shared_ptr<PaymentStrategy> strategy) : strategy_(std::move(strategy)) {}
  void set_strategy(std::shared_ptr<PaymentStrategy> strategy) { strategy_ = std::move(strategy); }
  PaymentResult process(const PaymentRequest& request) const { return strategy_->pay(request); }
private:
  std::shared_ptr<PaymentStrategy> strategy_;
};
`,
  },
];

const VALID_CPP_OBSERVER: ChallengeFile[] = [
  {
    path: 'src/contracts.hpp',
    content: `#pragma once
#include <string>
struct MarketTick { std::string symbol; double price = 0.0; };
class MarketObserver {
public:
  virtual ~MarketObserver() = default;
  virtual void on_tick(const MarketTick& tick) = 0;
};
`,
  },
  {
    path: 'src/observers.hpp',
    content: `#pragma once
#include "contracts.hpp"
class PriceAlertObserver : public MarketObserver {
public:
  void on_tick(const MarketTick&) override {}
};
class AuditLogObserver : public MarketObserver {
public:
  void on_tick(const MarketTick&) override {}
};
`,
  },
  {
    path: 'src/market_feed.hpp',
    content: `#pragma once
#include "contracts.hpp"
#include <memory>
#include <vector>
class MarketFeed {
public:
  void subscribe(std::shared_ptr<MarketObserver> obs) { observers_.push_back(std::move(obs)); }
  void unsubscribe(const MarketObserver* obs) { (void)obs; }
  void publish(const MarketTick& tick) { for (auto& o : observers_) o->on_tick(tick); }
private:
  std::vector<std::shared_ptr<MarketObserver>> observers_;
};
`,
  },
];

const VALID_CPP_FACTORY_METHOD: ChallengeFile[] = [
  {
    path: 'src/types.hpp',
    content: `#pragma once
#include <string>
struct ReportData { std::string title; };
struct ExportOutput { std::string title; std::string mime_type; std::string content; };
`,
  },
  {
    path: 'src/formatter.hpp',
    content: `#pragma once
#include "types.hpp"
class ReportFormatter {
public:
  virtual ~ReportFormatter() = default;
  virtual std::string mime_type() const = 0;
  virtual std::string format(const ReportData& data) const = 0;
};
`,
  },
  {
    path: 'src/concrete_formatters.hpp',
    content: `#pragma once
#include "formatter.hpp"
class CsvFormatter : public ReportFormatter {
public:
  std::string mime_type() const override { return "text/csv"; }
  std::string format(const ReportData& data) const override { return data.title; }
};
class JsonFormatter : public ReportFormatter {
public:
  std::string mime_type() const override { return "application/json"; }
  std::string format(const ReportData& data) const override { return data.title; }
};
`,
  },
  {
    path: 'src/report_exporter.hpp',
    content: `#pragma once
#include "formatter.hpp"
#include <memory>
class ReportExporter {
protected:
  virtual std::unique_ptr<ReportFormatter> create_formatter() const = 0;
public:
  virtual ~ReportExporter() = default;
  ExportOutput export_report(const ReportData& data) const {
    auto f = create_formatter();
    return {data.title, f->mime_type(), f->format(data)};
  }
};
`,
  },
  {
    path: 'src/concrete_exporters.hpp',
    content: `#pragma once
#include "concrete_formatters.hpp"
#include "report_exporter.hpp"
class CsvReportExporter : public ReportExporter {
protected:
  std::unique_ptr<ReportFormatter> create_formatter() const override { return std::make_unique<CsvFormatter>(); }
};
class JsonReportExporter : public ReportExporter {
protected:
  std::unique_ptr<ReportFormatter> create_formatter() const override { return std::make_unique<JsonFormatter>(); }
};
`,
  },
];

const VALID_CPP_VISITOR: ChallengeFile[] = [
  {
    path: 'src/contracts.hpp',
    content: `#pragma once
#include <string>
class ExprVisitor;
class ExprNode {
public:
  virtual ~ExprNode() = default;
  virtual int accept_int(ExprVisitor& visitor) const = 0;
  virtual std::string accept_str(ExprVisitor& visitor) const = 0;
};
class NumberNode : public ExprNode {
public:
  int accept_int(ExprVisitor&) const override { return 0; }
  std::string accept_str(ExprVisitor&) const override { return "0"; }
};
class AddNode : public ExprNode {
public:
  int accept_int(ExprVisitor&) const override { return 0; }
  std::string accept_str(ExprVisitor&) const override { return "+"; }
};
class MultiplyNode : public ExprNode {
public:
  int accept_int(ExprVisitor&) const override { return 0; }
  std::string accept_str(ExprVisitor&) const override { return "*"; }
};
`,
  },
  {
    path: 'src/nodes.hpp',
    content: `#pragma once
#include "contracts.hpp"
`,
  },
  {
    path: 'src/visitors.hpp',
    content: `#pragma once
#include "contracts.hpp"
class EvalVisitor {
public:
  int eval(const ExprNode& node) { return node.accept_int(*(reinterpret_cast<ExprVisitor*>(this))); }
};
`,
  },
];

describe('C++20 Language Support', () => {
  it('ensures every challenge in curriculum defines a C++20 variant', () => {
    expect(ALL_CHALLENGES.length).toBe(23);
    for (const ch of ALL_CHALLENGES) {
      expect(ch.cpp, `${ch.id} missing cpp`).toBeDefined();
    }
  });

  it('passes Layer 2 C++ validation on clean Strategy, Observer, Factory Method, and Visitor designs', () => {
    const strategy = validateArchitecture(STRATEGY_PAYMENT_CHALLENGE, VALID_CPP_STRATEGY, 'cpp');
    expect(strategy.passed).toBe(true);
    expect(strategy.score).toBe(100);

    const observer = validateArchitecture(OBSERVER_MARKET_FEED_CHALLENGE, VALID_CPP_OBSERVER, 'cpp');
    expect(observer.passed).toBe(true);

    const factory = validateArchitecture(
      FACTORY_METHOD_EXPORTER_CHALLENGE,
      VALID_CPP_FACTORY_METHOD,
      'cpp',
    );
    expect(factory.passed).toBe(true);

    const visitor = validateArchitecture(VISITOR_AST_EXPRESSIONS_CHALLENGE, VALID_CPP_VISITOR, 'cpp');
    expect(visitor.passed).toBe(true);
  });

  it('rejects coupled PaymentProcessor, switch/dynamic_cast in OrderContext, and missing virtual destructor', () => {
    const coupledStrategy = VALID_CPP_STRATEGY.map((f) =>
      f.path === 'src/payment_processor.hpp'
        ? {
            path: f.path,
            content: `#pragma once
#include "credit_card_payment.hpp"
class PaymentProcessor {
public:
  explicit PaymentProcessor(std::shared_ptr<PaymentStrategy> s) : strategy_(std::move(s)) {}
  void set_strategy(std::shared_ptr<PaymentStrategy> s) { strategy_ = std::move(s); }
  PaymentResult process(const PaymentRequest& r) const {
    if (dynamic_cast<CreditCardPayment*>(strategy_.get())) { return strategy_->pay(r); }
    switch (r.currency.size()) { default: return strategy_->pay(r); }
  }
private:
  std::shared_ptr<PaymentStrategy> strategy_;
};
`,
          }
        : f,
    );

    const strategyRes = validateArchitecture(STRATEGY_PAYMENT_CHALLENGE, coupledStrategy, 'cpp');
    expect(strategyRes.passed).toBe(false);
    expect(strategyRes.checks.some((c) => c.id === 'cpp-processor-decoupled' && !c.passed)).toBe(
      true,
    );
    expect(strategyRes.checks.some((c) => c.id === 'cpp-no-processor-switch' && !c.passed)).toBe(
      true,
    );

    const badStateFiles: ChallengeFile[] = [
      {
        path: 'src/order_state.hpp',
        content: `#pragma once
class OrderContext;
class OrderState {
public:
  virtual void pay(OrderContext&) = 0;
  virtual void ship(OrderContext&) = 0;
  virtual void cancel(OrderContext&) = 0;
};
class DraftState : public OrderState { void pay(OrderContext&) override {} void ship(OrderContext&) override {} void cancel(OrderContext&) override {} };
class PaidState : public OrderState { void pay(OrderContext&) override {} void ship(OrderContext&) override {} void cancel(OrderContext&) override {} };
class ShippedState : public OrderState { void pay(OrderContext&) override {} void ship(OrderContext&) override {} void cancel(OrderContext&) override {} };
class CancelledState : public OrderState { void pay(OrderContext&) override {} void ship(OrderContext&) override {} void cancel(OrderContext&) override {} };
`,
      },
      {
        path: 'src/states.hpp',
        content: `#pragma once
#include "order_state.hpp"
`,
      },
      {
        path: 'src/order_context.hpp',
        content: `#pragma once
#include "order_state.hpp"
class OrderContext {
public:
  void pay(int code) {
    switch (code) { case 1: break; default: break; }
  }
};
`,
      },
    ];

    const stateRes = validateArchitecture(STATE_ORDER_LIFECYCLE_CHALLENGE, badStateFiles, 'cpp');
    expect(stateRes.passed).toBe(false);
    expect(stateRes.checks.some((c) => c.id === 'cpp-no-state-switch' && !c.passed)).toBe(true);
    expect(stateRes.checks.some((c) => c.id === 'cpp-virtual-destructors' && !c.passed)).toBe(
      true,
    );
  });

  it('parses GCC/Clang diagnostics and strips runner temp directory prefixes', () => {
    const rawStderr = [
      '/tmp/dp-job-abc/src/payment_processor.hpp:12:5: error: expected ";" before "}" token',
      '/tmp/dp-job-abc/src/paypal_payment.hpp:8:3: warning: unused parameter "email"',
      '/tmp/dp-job-abc/src/payment_strategy.hpp:4:1: note: candidate is here',
    ].join('\n');

    const diags = parseCppDiagnosticsOutput(rawStderr);
    expect(diags).toHaveLength(2);
    expect(diags[0]).toEqual({
      file: 'src/payment_processor.hpp',
      line: 12,
      column: 5,
      code: 0,
      message: 'expected ";" before "}" token',
      severity: 'error',
    });
    expect(diags[1]?.severity).toBe('warning');
  });

  it('builds isolated C++ job workspaces with dp_test.hpp and emits JOB_LANGUAGE=cpp in Docker args', async () => {
    const job = await buildJobWorkspace(
      STRATEGY_PAYMENT_CHALLENGE,
      VALID_CPP_STRATEGY,
      'visible',
      'cpp',
    );
    try {
      const files = await fs.readdir(`${job.jobDir}/tests`);
      expect(files).toContain('dp_test.hpp');
      expect(files).toContain('visible.test.cpp');
      expect(files).not.toContain('hidden.test.cpp');
    } finally {
      await job.cleanup();
    }

    const { args } = buildDockerRunArgs(
      {
        jobId: 'abcdef1234567890',
        jobDir: '/tmp/dp-job-cpp',
        phase: 'visible',
        language: 'cpp',
        timeoutMs: 15000,
      },
      { imageName: 'dp-playground-runner:latest' },
    );

    const envIdx = args.indexOf('JOB_LANGUAGE=cpp');
    expect(envIdx).toBeGreaterThan(-1);
    expect(args).toContain('--network=none');
    expect(args).toContain('--read-only');
    expect(args).toContain('--cap-drop=ALL');
  });

  it('detects outdated Docker runner images emitting TS5058 / tsconfig.json errors during C++ runs', () => {
    const baseOutput = {
      compilationSuccess: false,
      compilerDiagnostics: [],
      tests: [],
      total: 0,
      passed: 0,
      failed: 0,
      executionErrors: ["error TS5058: The specified path does not exist: '/tmp/job/tsconfig.json'."],
      stdout: '',
      stderr: '',
      durationMs: 120,
    };

    const msg = detectOutdatedCppRunnerError('cpp', baseOutput);
    expect(msg).toContain('npm run docker:build');
    expect(detectOutdatedCppRunnerError('typescript', baseOutput)).toBeUndefined();
    expect(
      detectOutdatedCppRunnerError('cpp', {
        ...baseOutput,
        executionErrors: ['src/payment_processor.hpp:5:1: error: syntax error'],
      }),
    ).toBeUndefined();
  });
});

describe('API & DB Per-Language Draft Isolation + C++ Import Review', () => {
  let dbHandle: DatabaseHandle;
  let app: Express;

  beforeAll(() => {
    dbHandle = createDatabase(':memory:');
    const repo = new PlaygroundRepository(dbHandle.db);
    const executionService = new ExecutionService(new SubprocessExecutionRunner(), 15_000);
    const aiReviewService = new AiReviewService(repo);
    app = createApp({ repo, executionService, aiReviewService });
  });

  afterAll(() => {
    dbHandle.close();
  });

  it('isolates TypeScript and C++ drafts per language and strips cpp.hiddenTests on GET', async () => {
    const res = await invokeApp(app, 'GET', '/api/challenges/strategy-payment?language=cpp');
    expect(res.status).toBe(200);
    const body = res.body as {
      challenge: { cpp?: { visibleTests?: string; hiddenTests?: string } };
    };
    expect(body.challenge.cpp?.visibleTests).toBeTruthy();
    expect(body.challenge.cpp?.hiddenTests).toBeUndefined();

    const saveTs = await invokeApp(app, 'PUT', '/api/challenges/strategy-payment/draft', {
      language: 'typescript',
      files: [{ path: 'src/types.ts', content: '// ts draft' }],
    });
    expect(saveTs.status).toBe(200);

    const saveCpp = await invokeApp(app, 'PUT', '/api/challenges/strategy-payment/draft', {
      language: 'cpp',
      files: VALID_CPP_STRATEGY,
    });
    expect(saveCpp.status).toBe(200);

    const tsDraft = (await invokeApp(
      app,
      'GET',
      '/api/challenges/strategy-payment/draft?language=typescript',
    )) as { status: number; body: { draft: { files: ChallengeFile[]; language: string } | null } };
    expect(tsDraft.body.draft?.language).toBe('typescript');
    expect(tsDraft.body.draft?.files[0]?.path).toBe('src/types.ts');

    const cppDraft = (await invokeApp(
      app,
      'GET',
      '/api/challenges/strategy-payment/draft?language=cpp',
    )) as { status: number; body: { draft: { files: ChallengeFile[]; language: string } | null } };
    expect(cppDraft.body.draft?.language).toBe('cpp');
    expect(cppDraft.body.draft?.files.some((f) => f.path === 'src/payment_processor.hpp')).toBe(
      true,
    );

    const delCpp = (await invokeApp(
      app,
      'DELETE',
      '/api/challenges/strategy-payment/draft?language=cpp',
    )) as { status: number; body: { reset: boolean; language: string; starterFiles: ChallengeFile[] } };
    expect(delCpp.status).toBe(200);
    expect(delCpp.body.language).toBe('cpp');
    expect(delCpp.body.starterFiles.some((f) => f.path === 'src/payment_strategy.hpp')).toBe(true);

    // TS draft remains untouched after C++ draft reset
    const tsAfterDel = (await invokeApp(
      app,
      'GET',
      '/api/challenges/strategy-payment/draft?language=typescript',
    )) as { status: number; body: { draft: { files: ChallengeFile[] } | null } };
    expect(tsAfterDel.body.draft?.files[0]?.content).toBe('// ts draft');
  });

  it('validates imported AI reviews against C++ architecture rules when language=cpp', async () => {
    const res = await invokeApp(
      app,
      'POST',
      '/api/challenges/strategy-payment/review/import',
      {
        language: 'cpp',
        sourceLabel: 'Claude C++ Review',
        files: VALID_CPP_STRATEGY,
        rawResponse: JSON.stringify({
          summary: 'Clean C++20 Strategy design with virtual destructor and dependency injection.',
          architectureScore: 90,
          strengths: ['PaymentProcessor depends only on PaymentStrategy interface'],
          issues: [],
          improvements: ['Consider marking pay() noexcept where appropriate'],
          conceptualMistakes: [],
          suggestedRefactoring: [],
          learningRecommendations: [],
        }),
      },
    );

    expect(res.status).toBe(200);
    const body = res.body as {
      review: { model: string; review: { architectureScore: number } };
    };
    expect(body.review.model).toBe('Claude C++ Review');
    // Guardrail caps at 70 because no execution run happened yet
    expect(body.review.review.architectureScore).toBeLessThanOrEqual(70);
  });
});

const HAS_CPP_COMPILER =
  spawnSync('g++', ['--version'], { timeout: 2000 }).status === 0 ||
  spawnSync('clang++', ['--version'], { timeout: 2000 }).status === 0;

const FULL_CPP_STRATEGY_SOLUTION: ChallengeFile[] = [
  {
    path: 'src/types.hpp',
    readOnly: true,
    content: STRATEGY_PAYMENT_CHALLENGE.cpp!.starterFiles.find((f) => f.path === 'src/types.hpp')!
      .content,
  },
  {
    path: 'src/payment_strategy.hpp',
    content: `#pragma once
#include "types.hpp"
#include <string>

class PaymentStrategy {
public:
  virtual ~PaymentStrategy() = default;
  virtual std::string method_name() const = 0;
  virtual PaymentResult pay(const PaymentRequest& request) const = 0;
};
`,
  },
  {
    path: 'src/credit_card_payment.hpp',
    content: `#pragma once
#include "payment_strategy.hpp"
#include <algorithm>
#include <cctype>
#include <stdexcept>

class CreditCardPayment : public PaymentStrategy {
public:
  CreditCardPayment(std::string card_number, std::string card_holder)
    : card_number_(std::move(card_number)), card_holder_(std::move(card_holder)) {}

  std::string method_name() const override { return "credit_card"; }

  PaymentResult pay(const PaymentRequest& request) const override {
    int digits = 0;
    for (unsigned char ch : card_number_) {
      if (std::isdigit(ch)) digits += 1;
    }
    if (digits < 12) {
      throw std::invalid_argument("Invalid credit card number");
    }
    bool has_holder = std::any_of(card_holder_.begin(), card_holder_.end(), [](unsigned char ch) {
      return !std::isspace(ch);
    });
    if (!has_holder) {
      throw std::invalid_argument("Card holder is required");
    }
    return {true, "credit_card", request.amount, request.currency, "tx-cc-1", "Charged"};
  }

private:
  std::string card_number_;
  std::string card_holder_;
};
`,
  },
  {
    path: 'src/paypal_payment.hpp',
    content: `#pragma once
#include "payment_strategy.hpp"
#include <stdexcept>

class PayPalPayment : public PaymentStrategy {
public:
  explicit PayPalPayment(std::string email) : email_(std::move(email)) {}

  std::string method_name() const override { return "paypal"; }

  PaymentResult pay(const PaymentRequest& request) const override {
    auto at_pos = email_.find('@');
    if (at_pos == std::string::npos || at_pos == 0) {
      throw std::invalid_argument("Invalid PayPal email");
    }
    auto dot_pos = email_.find('.', at_pos + 1);
    if (dot_pos == std::string::npos || dot_pos + 1 >= email_.size()) {
      throw std::invalid_argument("Invalid PayPal email domain");
    }
    return {true, "paypal", request.amount, request.currency, "tx-pp-1", "Charged"};
  }

private:
  std::string email_;
};
`,
  },
  {
    path: 'src/payment_processor.hpp',
    content: `#pragma once
#include "payment_strategy.hpp"
#include <cctype>
#include <memory>
#include <stdexcept>

class PaymentProcessor {
public:
  explicit PaymentProcessor(std::shared_ptr<PaymentStrategy> strategy)
    : strategy_(std::move(strategy)) {
    if (!strategy_) throw std::invalid_argument("Strategy is required");
  }

  void set_strategy(std::shared_ptr<PaymentStrategy> strategy) {
    if (!strategy) throw std::invalid_argument("Strategy is required");
    strategy_ = std::move(strategy);
  }

  PaymentResult process(const PaymentRequest& request) const {
    if (request.amount <= 0.0) {
      throw std::invalid_argument("Amount must be positive");
    }
    if (request.currency.size() != 3) {
      throw std::invalid_argument("Currency must be a 3-letter ISO code");
    }
    PaymentRequest normalized = request;
    for (char& ch : normalized.currency) {
      if (!std::isalpha(static_cast<unsigned char>(ch))) {
        throw std::invalid_argument("Currency must be alphabetic");
      }
      ch = static_cast<char>(std::toupper(static_cast<unsigned char>(ch)));
    }
    return strategy_->pay(normalized);
  }

private:
  std::shared_ptr<PaymentStrategy> strategy_;
};
`,
  },
];

describe.runIf(HAS_CPP_COMPILER)('Live C++20 Execution (SubprocessExecutionRunner + g++)', () => {
  it('compiles and passes visible, hidden, and Layer 2 validation for C++20 strategy-payment', async () => {
    const service = new ExecutionService(new SubprocessExecutionRunner(), 20_000);
    const outcome = await service.evaluate(
      STRATEGY_PAYMENT_CHALLENGE,
      FULL_CPP_STRATEGY_SOLUTION,
      'submit',
      'cpp',
    );

    expect(outcome.executionResult.runnerError).toBeUndefined();
    expect(outcome.executionResult.compilationSuccess).toBe(true);
    expect(outcome.executionResult.visible.total).toBe(2);
    expect(outcome.executionResult.visible.passed).toBe(2);
    expect(outcome.executionResult.hidden?.total).toBe(1);
    expect(outcome.executionResult.hidden?.passed).toBe(1);
    expect(outcome.validationResult.passed).toBe(true);
    expect(outcome.validationResult.score).toBe(100);
    expect(outcome.overallScore).toBe(100);
    expect(outcome.passedAll).toBe(true);
  }, 20_000);

  it('fails starter stubs cleanly without runner errors', async () => {
    const service = new ExecutionService(new SubprocessExecutionRunner(), 20_000);
    const outcome = await service.evaluate(
      STRATEGY_PAYMENT_CHALLENGE,
      STRATEGY_PAYMENT_CHALLENGE.cpp!.starterFiles,
      'run',
      'cpp',
    );

    expect(outcome.executionResult.runnerError).toBeUndefined();
    expect(outcome.passedAll).toBe(false);
  }, 20_000);

  it('reports structured compilerDiagnostics on malformed C++20 code', async () => {
    const service = new ExecutionService(new SubprocessExecutionRunner(), 20_000);
    const broken = FULL_CPP_STRATEGY_SOLUTION.map((f) =>
      f.path === 'src/payment_processor.hpp'
        ? {
            path: f.path,
            content: `#pragma once
#include "payment_strategy.hpp"
class PaymentProcessor {
public:
  void broken() { undeclared_symbol(); }
};
`,
          }
        : f,
    );

    const outcome = await service.evaluate(STRATEGY_PAYMENT_CHALLENGE, broken, 'run', 'cpp');
    expect(outcome.executionResult.compilationSuccess).toBe(false);
    expect(outcome.executionResult.compilerDiagnostics.length).toBeGreaterThan(0);
    expect(outcome.passedAll).toBe(false);
  }, 20_000);
});
