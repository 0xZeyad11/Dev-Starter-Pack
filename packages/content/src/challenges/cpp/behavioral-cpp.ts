import type { CppChallengeVariant } from '@dp/shared';

export const BEHAVIORAL_CPP_VARIANTS: Record<string, CppChallengeVariant> = {
  'strategy-payment': {
    expectedStructure: [
      'src/types.hpp',
      'src/payment_strategy.hpp',
      'src/credit_card_payment.hpp',
      'src/paypal_payment.hpp',
      'src/payment_processor.hpp',
    ],
    starterFiles: [
      {
        path: 'src/types.hpp',
        readOnly: true,
        content: `#pragma once
#include <map>
#include <string>

struct PaymentRequest {
  double amount = 0.0;
  std::string currency;
  std::map<std::string, std::string> metadata;
};

struct PaymentResult {
  bool success = false;
  std::string method;
  double amount = 0.0;
  std::string currency;
  std::string transaction_id;
  std::string message;
};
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
  // TODO: Declare pure virtual method_name() and pay(const PaymentRequest&)
};
`,
      },
      {
        path: 'src/credit_card_payment.hpp',
        content: `#pragma once
#include "payment_strategy.hpp"
#include <stdexcept>

// TODO: Implement CreditCardPayment validating >= 12 card digits and non-blank card_holder
class CreditCardPayment : public PaymentStrategy {
public:
  CreditCardPayment(std::string card_number, std::string card_holder)
    : card_number_(std::move(card_number)), card_holder_(std::move(card_holder)) {}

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

// TODO: Implement PayPalPayment validating email contains '@' and '.' in domain
class PayPalPayment : public PaymentStrategy {
public:
  explicit PayPalPayment(std::string email) : email_(std::move(email)) {}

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
#include <stdexcept>

class PaymentProcessor {
public:
  explicit PaymentProcessor(std::shared_ptr<PaymentStrategy> strategy)
    : strategy_(std::move(strategy)) {}

  void set_strategy(std::shared_ptr<PaymentStrategy> strategy) {
    (void)strategy;
    throw std::runtime_error("Not implemented");
  }

  PaymentResult process(const PaymentRequest& request) const {
    (void)request;
    throw std::runtime_error("Not implemented");
  }

private:
  std::shared_ptr<PaymentStrategy> strategy_;
};
`,
      },
    ],
    visibleTests: `#include "dp_test.hpp"
#include "../src/credit_card_payment.hpp"
#include "../src/payment_processor.hpp"
#include "../src/paypal_payment.hpp"

DP_TEST("processes credit card and PayPal payments and swaps strategies at runtime") {
  auto cc = std::make_shared<CreditCardPayment>("4111 1111 1111 4242", "Ada Lovelace");
  PaymentProcessor processor(cc);

  auto r1 = processor.process({120.5, "usd", {}});
  DP_EXPECT_TRUE(r1.success);
  DP_EXPECT_EQ(r1.currency, std::string("USD"));
  DP_EXPECT_TRUE(r1.method.find("credit") != std::string::npos);

  processor.set_strategy(std::make_shared<PayPalPayment>("ada@example.com"));
  auto r2 = processor.process({49.99, "eur", {}});
  DP_EXPECT_TRUE(r2.success);
  DP_EXPECT_EQ(r2.currency, std::string("EUR"));
  DP_EXPECT_NE(r1.method, r2.method);
}

DP_TEST("rejects invalid amounts and credentials") {
  PaymentProcessor processor(std::make_shared<CreditCardPayment>("4111111111114242", "Ada"));
  DP_EXPECT_THROWS(processor.process({0.0, "USD", {}}));
  DP_EXPECT_THROWS(processor.process({-5.0, "USD", {}}));

  PaymentProcessor bad_card(std::make_shared<CreditCardPayment>("123", "Ada"));
  DP_EXPECT_THROWS(bad_card.process({10.0, "USD", {}}));

  PaymentProcessor bad_pp(std::make_shared<PayPalPayment>("not-an-email"));
  DP_EXPECT_THROWS(bad_pp.process({10.0, "USD", {}}));
}
`,
    hiddenTests: `#include "dp_test.hpp"
#include "../src/payment_processor.hpp"

class CryptoPayment : public PaymentStrategy {
public:
  std::string method_name() const override { return "crypto"; }
  PaymentResult pay(const PaymentRequest& req) const override {
    return {true, "crypto", req.amount, req.currency, "tx-crypto-1", "Settled"};
  }
};

DP_TEST("supports custom third-party strategies without modifying PaymentProcessor") {
  PaymentProcessor processor(std::make_shared<CryptoPayment>());
  auto res = processor.process({250.0, "usd", {}});
  DP_EXPECT_TRUE(res.success);
  DP_EXPECT_EQ(res.method, std::string("crypto"));
  DP_EXPECT_EQ(res.currency, std::string("USD"));
  DP_EXPECT_THROWS(processor.process({10.0, "US", {}}));
}
`,
    structuralRules: [
      {
        kind: 'abstraction-exists',
        id: 'cpp-strategy-abstraction',
        label: 'PaymentStrategy abstract interface defined',
        fileHint: 'src/payment_strategy.hpp',
        requiredMethods: ['pay'],
        minImplementors: 2,
        description: 'PaymentStrategy must declare pure virtual pay() implemented by >= 2 classes.',
      },
      {
        kind: 'no-concrete-coupling',
        id: 'cpp-processor-decoupled',
        label: 'PaymentProcessor decoupled from concrete strategies',
        sourceFile: 'src/payment_processor.hpp',
        forbiddenConcreteIdentifiers: ['CreditCardPayment', 'PayPalPayment'],
        description: 'PaymentProcessor must depend only on PaymentStrategy.',
      },
      {
        kind: 'no-type-switching',
        id: 'cpp-no-processor-switch',
        label: 'No conditional algorithm switching in PaymentProcessor',
        sourceFile: 'src/payment_processor.hpp',
        maxSwitchOrStringBranching: 0,
        description: 'PaymentProcessor must delegate polymorphically without switching.',
      },
      {
        kind: 'runtime-setter-or-collection',
        id: 'cpp-runtime-strategy-swap',
        label: 'Runtime strategy replacement supported',
        targetFile: 'src/payment_processor.hpp',
        targetClassName: 'PaymentProcessor',
        methodNames: ['set_strategy'],
        description: 'PaymentProcessor must expose set_strategy().',
      },
    ],
  },

  'strategy-shipping-refactor': {
    expectedStructure: [
      'src/types.hpp',
      'src/shipping_strategy.hpp',
      'src/strategies.hpp',
      'src/shipping_calculator.hpp',
    ],
    starterFiles: [
      {
        path: 'src/types.hpp',
        readOnly: true,
        content: `#pragma once
#include <string>

struct PackageDetails {
  double weight_kg = 0.0;
  double distance_km = 0.0;
};

struct ShippingQuote {
  std::string carrier;
  double cost = 0.0;
};
`,
      },
      {
        path: 'src/shipping_strategy.hpp',
        content: `#pragma once
#include "types.hpp"

// TODO: Define abstract ShippingStrategy with virtual ~ShippingStrategy() = default, carrier_name(), and calculate()
class ShippingStrategy {
public:
  virtual ~ShippingStrategy() = default;
  virtual std::string carrier_name() const = 0;
  virtual double calculate(const PackageDetails& pkg) const = 0;
};
`,
      },
      {
        path: 'src/strategies.hpp',
        content: `#pragma once
#include "shipping_strategy.hpp"

// TODO: Extract StandardShipping, ExpressShipping, and OvernightShipping here
`,
      },
      {
        path: 'src/shipping_calculator.hpp',
        content: `#pragma once
#include "types.hpp"
#include <cmath>
#include <stdexcept>

/**
 * LEGACY CODE TO REFACTOR:
 * Replace this tier enum + switch statement with ShippingStrategy composition.
 */
enum class LegacyTier { Standard, Express, Overnight };

class ShippingCalculator {
public:
  explicit ShippingCalculator(LegacyTier tier = LegacyTier::Standard) : tier_(tier) {}

  ShippingQuote quote(const PackageDetails& pkg) const {
    if (pkg.weight_kg <= 0.0) throw std::invalid_argument("Weight must be positive");
    if (pkg.distance_km < 0.0) throw std::invalid_argument("Distance cannot be negative");
    double raw = 0.0;
    std::string carrier = "standard";
    switch (tier_) {
      case LegacyTier::Standard:
        raw = 5.0 + pkg.weight_kg * 1.5;
        carrier = "standard";
        break;
      case LegacyTier::Express:
        raw = 15.0 + pkg.weight_kg * 3.0 + (pkg.distance_km > 500.0 ? 10.0 : 0.0);
        carrier = "express";
        break;
      case LegacyTier::Overnight:
        raw = 30.0 + pkg.weight_kg * 5.0 + pkg.distance_km * 0.05;
        carrier = "overnight";
        break;
    }
    return {carrier, std::round(raw * 100.0) / 100.0};
  }

private:
  LegacyTier tier_;
};
`,
      },
    ],
    visibleTests: `#include "dp_test.hpp"
#include "../src/shipping_calculator.hpp"
#include "../src/strategies.hpp"

DP_TEST("preserves exact pricing after Strategy refactoring") {
  ShippingCalculator calc(std::make_shared<StandardShipping>());
  auto q1 = calc.quote({4.0, 100.0});
  DP_EXPECT_EQ(q1.carrier, std::string("standard"));
  DP_EXPECT_EQ(q1.cost, 11.0);

  calc.set_strategy(std::make_shared<ExpressShipping>());
  auto q2 = calc.quote({4.0, 600.0});
  DP_EXPECT_EQ(q2.carrier, std::string("express"));
  DP_EXPECT_EQ(q2.cost, 37.0);

  calc.set_strategy(std::make_shared<OvernightShipping>());
  auto q3 = calc.quote({2.0, 200.0});
  DP_EXPECT_EQ(q3.carrier, std::string("overnight"));
  DP_EXPECT_EQ(q3.cost, 50.0);
}
`,
    hiddenTests: `#include "dp_test.hpp"
#include "../src/shipping_calculator.hpp"

class FreightShipping : public ShippingStrategy {
public:
  std::string carrier_name() const override { return "freight"; }
  double calculate(const PackageDetails& pkg) const override { return 100.0 + pkg.weight_kg * 0.8; }
};

DP_TEST("supports custom ShippingStrategy and validates inputs") {
  ShippingCalculator calc(std::make_shared<FreightShipping>());
  auto q = calc.quote({50.0, 1200.0});
  DP_EXPECT_EQ(q.carrier, std::string("freight"));
  DP_EXPECT_EQ(q.cost, 140.0);
  DP_EXPECT_THROWS(calc.quote({0.0, 10.0}));
  DP_EXPECT_THROWS(calc.quote({2.0, -5.0}));
}
`,
    structuralRules: [
      {
        kind: 'abstraction-exists',
        id: 'cpp-shipping-strategy',
        label: 'ShippingStrategy implemented by >= 3 strategies',
        fileHint: 'src/shipping_strategy.hpp',
        requiredMethods: ['calculate'],
        minImplementors: 3,
        description: 'ShippingStrategy must be implemented by StandardShipping, ExpressShipping, OvernightShipping.',
      },
      {
        kind: 'no-concrete-coupling',
        id: 'cpp-calculator-decoupled',
        label: 'ShippingCalculator decoupled from concrete strategies',
        sourceFile: 'src/shipping_calculator.hpp',
        forbiddenConcreteIdentifiers: ['StandardShipping', 'ExpressShipping', 'OvernightShipping'],
        description: 'ShippingCalculator must depend only on ShippingStrategy.',
      },
      {
        kind: 'no-type-switching',
        id: 'cpp-no-legacy-switch',
        label: 'Legacy switch removed from ShippingCalculator',
        sourceFile: 'src/shipping_calculator.hpp',
        maxSwitchOrStringBranching: 0,
        description: 'Remove switch statement from ShippingCalculator.',
      },
      {
        kind: 'runtime-setter-or-collection',
        id: 'cpp-shipping-setter',
        label: 'ShippingCalculator exposes set_strategy',
        targetFile: 'src/shipping_calculator.hpp',
        targetClassName: 'ShippingCalculator',
        methodNames: ['set_strategy'],
        description: 'ShippingCalculator must expose set_strategy().',
      },
    ],
  },

  'observer-market-feed': {
    expectedStructure: [
      'src/types.hpp',
      'src/contracts.hpp',
      'src/market_feed.hpp',
      'src/observers.hpp',
    ],
    starterFiles: [
      {
        path: 'src/types.hpp',
        readOnly: true,
        content: `#pragma once
#include <string>
#include <vector>

struct PriceTick {
  std::string symbol;
  double price = 0.0;
  long long timestamp = 0;
};

struct PublishReport {
  int delivered = 0;
  int failed = 0;
  std::vector<std::string> errors;
};
`,
      },
      {
        path: 'src/contracts.hpp',
        content: `#pragma once
#include "types.hpp"

class MarketObserver {
public:
  virtual ~MarketObserver() = default;
  virtual void on_tick(const PriceTick& tick) = 0;
};

class MarketSubject {
public:
  virtual ~MarketSubject() = default;
  virtual void subscribe(MarketObserver* observer) = 0;
  virtual void unsubscribe(MarketObserver* observer) = 0;
  virtual PublishReport publish(const PriceTick& tick) = 0;
};
`,
      },
      {
        path: 'src/market_feed.hpp',
        content: `#pragma once
#include "contracts.hpp"
#include <stdexcept>

class MarketFeed : public MarketSubject {
public:
  // TODO: Maintain unique observers, validate PriceTick, and isolate observer exceptions
  void subscribe(MarketObserver* observer) override {
    (void)observer;
    throw std::runtime_error("Not implemented");
  }

  void unsubscribe(MarketObserver* observer) override {
    (void)observer;
    throw std::runtime_error("Not implemented");
  }

  PublishReport publish(const PriceTick& tick) override {
    (void)tick;
    throw std::runtime_error("Not implemented");
  }
};
`,
      },
      {
        path: 'src/observers.hpp',
        content: `#pragma once
#include "contracts.hpp"
#include <stdexcept>

// TODO: Implement PriceAlertObserver and AuditLogObserver
class PriceAlertObserver : public MarketObserver {
public:
  PriceAlertObserver(std::string symbol, double threshold)
    : symbol_(std::move(symbol)), threshold_(threshold) {}

  const std::vector<PriceTick>& alerts() const { return alerts_; }
  void on_tick(const PriceTick&) override { throw std::runtime_error("Not implemented"); }

private:
  std::string symbol_;
  double threshold_;
  std::vector<PriceTick> alerts_;
};

class AuditLogObserver : public MarketObserver {
public:
  const std::vector<PriceTick>& entries() const { return entries_; }
  void on_tick(const PriceTick&) override { throw std::runtime_error("Not implemented"); }

private:
  std::vector<PriceTick> entries_;
};
`,
      },
    ],
    visibleTests: `#include "dp_test.hpp"
#include "../src/market_feed.hpp"
#include "../src/observers.hpp"

class FaultyObserver : public MarketObserver {
public:
  void on_tick(const PriceTick&) override { throw std::runtime_error("Sink failed"); }
};

DP_TEST("notifies unique observers, supports unsubscribe, and isolates errors") {
  MarketFeed feed;
  PriceAlertObserver alerts("AAPL", 200.0);
  AuditLogObserver audit;
  FaultyObserver faulty;

  feed.subscribe(&faulty);
  feed.subscribe(&alerts);
  feed.subscribe(&audit);
  feed.subscribe(&audit); // deduplicated

  auto report = feed.publish({"AAPL", 205.0, 1});
  DP_EXPECT_EQ(report.delivered, 2);
  DP_EXPECT_EQ(report.failed, 1);
  DP_EXPECT_EQ(audit.entries().size(), static_cast<std::size_t>(1));
  DP_EXPECT_EQ(alerts.alerts().size(), static_cast<std::size_t>(1));

  feed.unsubscribe(&audit);
  feed.publish({"AAPL", 210.0, 2});
  DP_EXPECT_EQ(audit.entries().size(), static_cast<std::size_t>(1));
}
`,
    hiddenTests: `#include "dp_test.hpp"
#include "../src/market_feed.hpp"
#include "../src/observers.hpp"

DP_TEST("rejects invalid ticks without notifying observers") {
  MarketFeed feed;
  AuditLogObserver audit;
  feed.subscribe(&audit);
  DP_EXPECT_THROWS(feed.publish({"", 10.0, 1}));
  DP_EXPECT_THROWS(feed.publish({"AAPL", -1.0, 1}));
  DP_EXPECT_EQ(audit.entries().size(), static_cast<std::size_t>(0));
}
`,
    structuralRules: [
      {
        kind: 'abstraction-exists',
        id: 'cpp-observer-abstraction',
        label: 'MarketObserver abstract interface defined',
        fileHint: 'src/contracts.hpp',
        requiredMethods: ['on_tick'],
        minImplementors: 2,
        description: 'MarketObserver must be implemented by >= 2 observers.',
      },
      {
        kind: 'no-concrete-coupling',
        id: 'cpp-feed-decoupled',
        label: 'MarketFeed decoupled from concrete observers',
        sourceFile: 'src/market_feed.hpp',
        forbiddenConcreteIdentifiers: ['PriceAlertObserver', 'AuditLogObserver'],
        description: 'MarketFeed must depend only on MarketObserver.',
      },
      {
        kind: 'runtime-setter-or-collection',
        id: 'cpp-feed-sub-api',
        label: 'MarketFeed exposes subscribe and unsubscribe',
        targetFile: 'src/market_feed.hpp',
        targetClassName: 'MarketFeed',
        methodNames: ['subscribe', 'unsubscribe'],
        description: 'MarketFeed must expose subscribe and unsubscribe.',
      },
    ],
  },

  'chain-request-pipeline': {
    expectedStructure: ['src/types.hpp', 'src/handler.hpp', 'src/handlers.hpp'],
    starterFiles: [
      {
        path: 'src/types.hpp',
        readOnly: true,
        content: `#pragma once
#include <string>

struct GatewayRequest {
  std::string token;
  int requests_in_window = 0;
  int body_bytes = 0;
};

struct GatewayResponse {
  int status = 200;
  bool ok = true;
  std::string reason = "OK";
};
`,
      },
      {
        path: 'src/handler.hpp',
        content: `#pragma once
#include "types.hpp"
#include <stdexcept>

class RequestHandler {
public:
  virtual ~RequestHandler() = default;

  RequestHandler& set_next(RequestHandler* next) {
    (void)next;
    throw std::runtime_error("Not implemented");
  }

  virtual GatewayResponse handle(const GatewayRequest& req) const {
    (void)req;
    throw std::runtime_error("Not implemented");
  }
};
`,
      },
      {
        path: 'src/handlers.hpp',
        content: `#pragma once
#include "handler.hpp"

// TODO: Implement AuthHandler (401), RateLimitHandler (429), and PayloadSizeHandler (413)
class AuthHandler : public RequestHandler {};
class RateLimitHandler : public RequestHandler {
public:
  explicit RateLimitHandler(int max_requests) : max_requests_(max_requests) {}
private:
  int max_requests_;
};
class PayloadSizeHandler : public RequestHandler {
public:
  explicit PayloadSizeHandler(int max_bytes) : max_bytes_(max_bytes) {}
private:
  int max_bytes_;
};
`,
      },
    ],
    visibleTests: `#include "dp_test.hpp"
#include "../src/handlers.hpp"

DP_TEST("routes requests through Auth, RateLimit, and PayloadSize handlers") {
  AuthHandler auth;
  RateLimitHandler rate(10);
  PayloadSizeHandler size(1024);
  auth.set_next(&rate).set_next(&size);

  auto ok = auth.handle({"tok", 3, 256});
  DP_EXPECT_TRUE(ok.ok);
  DP_EXPECT_EQ(ok.status, 200);
  DP_EXPECT_EQ(auth.handle({"", 1, 10}).status, 401);
  DP_EXPECT_EQ(auth.handle({"tok", 11, 10}).status, 429);
  DP_EXPECT_EQ(auth.handle({"tok", 1, 2048}).status, 413);
}
`,
    hiddenTests: `#include "dp_test.hpp"
#include "../src/handlers.hpp"

DP_TEST("rejects self-cycles on set_next") {
  AuthHandler auth;
  DP_EXPECT_THROWS(auth.set_next(&auth));
}
`,
    structuralRules: [
      {
        kind: 'abstraction-exists',
        id: 'cpp-handler-base',
        label: 'RequestHandler extended by concrete handlers',
        fileHint: 'src/handler.hpp',
        requiredMethods: ['handle'],
        minImplementors: 3,
        description: 'RequestHandler must be extended by all 3 handlers.',
      },
      {
        kind: 'no-concrete-coupling',
        id: 'cpp-handler-decoupled',
        label: 'RequestHandler decoupled from concrete handlers',
        sourceFile: 'src/handler.hpp',
        forbiddenConcreteIdentifiers: ['AuthHandler', 'RateLimitHandler', 'PayloadSizeHandler'],
        description: 'Base RequestHandler must not reference concrete handlers.',
      },
    ],
  },

  'command-text-editor': {
    expectedStructure: [
      'src/command.hpp',
      'src/document.hpp',
      'src/commands.hpp',
      'src/command_history.hpp',
    ],
    starterFiles: [
      {
        path: 'src/command.hpp',
        content: `#pragma once

class TextCommand {
public:
  virtual ~TextCommand() = default;
  virtual void execute() = 0;
  virtual void undo() = 0;
};
`,
      },
      {
        path: 'src/document.hpp',
        content: `#pragma once
#include <algorithm>
#include <string>

class TextDocument {
public:
  const std::string& text() const { return content_; }
  void append(const std::string& s) { content_ += s; }
  std::string delete_last(std::size_t count) {
    auto clamped = std::min(count, content_.size());
    std::string removed = content_.substr(content_.size() - clamped);
    content_.resize(content_.size() - clamped);
    return removed;
  }

private:
  std::string content_;
};
`,
      },
      {
        path: 'src/commands.hpp',
        content: `#pragma once
#include "command.hpp"
#include "document.hpp"
#include <stdexcept>

// TODO: Implement InsertTextCommand and DeleteTailCommand
class InsertTextCommand : public TextCommand {
public:
  InsertTextCommand(TextDocument& doc, std::string text) : doc_(doc), text_(std::move(text)) {}
  void execute() override { throw std::runtime_error("Not implemented"); }
  void undo() override { throw std::runtime_error("Not implemented"); }
private:
  TextDocument& doc_;
  std::string text_;
};

class DeleteTailCommand : public TextCommand {
public:
  DeleteTailCommand(TextDocument& doc, std::size_t count) : doc_(doc), count_(count) {}
  void execute() override { throw std::runtime_error("Not implemented"); }
  void undo() override { throw std::runtime_error("Not implemented"); }
private:
  TextDocument& doc_;
  std::size_t count_;
};
`,
      },
      {
        path: 'src/command_history.hpp',
        content: `#pragma once
#include "command.hpp"
#include <memory>
#include <stdexcept>
#include <vector>

class CommandHistory {
public:
  void execute(std::unique_ptr<TextCommand> cmd) {
    (void)cmd;
    throw std::runtime_error("Not implemented");
  }
  bool undo() { throw std::runtime_error("Not implemented"); }
  bool redo() { throw std::runtime_error("Not implemented"); }
  bool can_undo() const { return false; }
  bool can_redo() const { return false; }
};
`,
      },
    ],
    visibleTests: `#include "dp_test.hpp"
#include "../src/command_history.hpp"
#include "../src/commands.hpp"

DP_TEST("executes, undoes, and redoes insert and delete commands") {
  TextDocument doc;
  CommandHistory hist;

  hist.execute(std::make_unique<InsertTextCommand>(doc, "Hello "));
  hist.execute(std::make_unique<InsertTextCommand>(doc, "World!"));
  DP_EXPECT_EQ(doc.text(), std::string("Hello World!"));

  hist.execute(std::make_unique<DeleteTailCommand>(doc, 6));
  DP_EXPECT_EQ(doc.text(), std::string("Hello "));
  DP_EXPECT_TRUE(hist.undo());
  DP_EXPECT_EQ(doc.text(), std::string("Hello World!"));
  DP_EXPECT_TRUE(hist.redo());
  DP_EXPECT_EQ(doc.text(), std::string("Hello "));
}
`,
    hiddenTests: `#include "dp_test.hpp"
#include "../src/command_history.hpp"
#include "../src/commands.hpp"

DP_TEST("clears redo stack after new command and handles empty stacks") {
  TextDocument doc;
  CommandHistory hist;
  DP_EXPECT_FALSE(hist.undo());
  DP_EXPECT_FALSE(hist.redo());

  hist.execute(std::make_unique<InsertTextCommand>(doc, "A"));
  hist.execute(std::make_unique<InsertTextCommand>(doc, "B"));
  hist.undo();
  hist.execute(std::make_unique<InsertTextCommand>(doc, "C"));
  DP_EXPECT_FALSE(hist.can_redo());
  DP_EXPECT_EQ(doc.text(), std::string("AC"));
}
`,
    structuralRules: [
      {
        kind: 'abstraction-exists',
        id: 'cpp-command-abstraction',
        label: 'TextCommand implemented by concrete commands',
        fileHint: 'src/command.hpp',
        requiredMethods: ['execute', 'undo'],
        minImplementors: 2,
        description: 'TextCommand must be implemented by InsertTextCommand and DeleteTailCommand.',
      },
      {
        kind: 'no-concrete-coupling',
        id: 'cpp-history-decoupled',
        label: 'CommandHistory decoupled from concrete commands',
        sourceFile: 'src/command_history.hpp',
        forbiddenConcreteIdentifiers: ['InsertTextCommand', 'DeleteTailCommand', 'TextDocument'],
        description: 'CommandHistory must depend only on TextCommand.',
      },
    ],
  },

  'iterator-paged-feed': {
    expectedStructure: ['src/contracts.hpp', 'src/paged_feed.hpp'],
    starterFiles: [
      {
        path: 'src/contracts.hpp',
        content: `#pragma once

template <typename T>
class FeedIterator {
public:
  virtual ~FeedIterator() = default;
  virtual bool has_next() const = 0;
  virtual T next() = 0;
};
`,
      },
      {
        path: 'src/paged_feed.hpp',
        content: `#pragma once
#include "contracts.hpp"
#include <memory>
#include <stdexcept>
#include <vector>

template <typename T>
class PagedFeed {
public:
  explicit PagedFeed(std::vector<std::vector<T>> pages) : pages_(std::move(pages)) {}

  std::unique_ptr<FeedIterator<T>> create_iterator() const {
    throw std::runtime_error("Not implemented");
  }

private:
  std::vector<std::vector<T>> pages_;
};
`,
      },
    ],
    visibleTests: `#include "dp_test.hpp"
#include "../src/paged_feed.hpp"
#include <string>

DP_TEST("iterates across chunked pages skipping empty pages") {
  PagedFeed<int> feed({{1, 2}, {}, {3}, {4}});
  auto it = feed.create_iterator();
  std::vector<int> out;
  while (it->has_next()) out.push_back(it->next());
  DP_EXPECT_EQ(out.size(), static_cast<std::size_t>(4));
  DP_EXPECT_EQ(out[2], 3);
}

DP_TEST("maintains independent concurrent cursors") {
  PagedFeed<std::string> feed({{"a", "b"}, {"c"}});
  auto it1 = feed.create_iterator();
  auto it2 = feed.create_iterator();
  DP_EXPECT_EQ(it1->next(), std::string("a"));
  DP_EXPECT_EQ(it1->next(), std::string("b"));
  DP_EXPECT_EQ(it2->next(), std::string("a"));
}
`,
    hiddenTests: `#include "dp_test.hpp"
#include "../src/paged_feed.hpp"

DP_TEST("throws when calling next() on exhausted iterator") {
  PagedFeed<int> empty({{}, {}});
  auto it = empty.create_iterator();
  DP_EXPECT_FALSE(it->has_next());
  DP_EXPECT_THROWS(it->next());
}
`,
    structuralRules: [
      {
        kind: 'abstraction-exists',
        id: 'cpp-iterator-contract',
        label: 'FeedIterator abstract interface defined',
        fileHint: 'src/contracts.hpp',
        requiredMethods: ['has_next', 'next'],
        minImplementors: 0,
        description: 'FeedIterator must declare has_next and next.',
      },
      {
        kind: 'runtime-setter-or-collection',
        id: 'cpp-paged-feed-factory',
        label: 'PagedFeed exposes create_iterator',
        targetFile: 'src/paged_feed.hpp',
        targetClassName: 'PagedFeed',
        methodNames: ['create_iterator'],
        description: 'PagedFeed must expose create_iterator().',
      },
    ],
  },

  'mediator-checkout-form': {
    expectedStructure: ['src/mediator.hpp', 'src/colleagues.hpp', 'src/checkout_mediator.hpp'],
    starterFiles: [
      {
        path: 'src/mediator.hpp',
        content: `#pragma once
#include <string>

class FormMediator {
public:
  virtual ~FormMediator() = default;
  virtual void notify(const std::string& sender, const std::string& event) = 0;
};
`,
      },
      {
        path: 'src/colleagues.hpp',
        content: `#pragma once
#include "mediator.hpp"
#include <stdexcept>

class AddressField {
public:
  std::string value;
  explicit AddressField(FormMediator& mediator) : mediator_(mediator) {}
  void set_address(const std::string& v) {
    (void)v;
    (void)mediator_;
    throw std::runtime_error("Not implemented");
  }
private:
  FormMediator& mediator_;
};

class CouponField {
public:
  std::string code;
  explicit CouponField(FormMediator& mediator) : mediator_(mediator) {}
  void set_code(const std::string& c) {
    (void)c;
    (void)mediator_;
    throw std::runtime_error("Not implemented");
  }
private:
  FormMediator& mediator_;
};

class SubmitButton {
public:
  bool enabled = false;
  explicit SubmitButton(FormMediator& mediator) : mediator_(mediator) {}
  bool click() {
    (void)mediator_;
    throw std::runtime_error("Not implemented");
  }
private:
  FormMediator& mediator_;
};
`,
      },
      {
        path: 'src/checkout_mediator.hpp',
        content: `#pragma once
#include "colleagues.hpp"

class CheckoutFormMediator : public FormMediator {
public:
  AddressField address{*this};
  CouponField coupon{*this};
  SubmitButton submit{*this};
  int submitted_count = 0;

  void notify(const std::string& sender, const std::string& event) override {
    (void)sender;
    (void)event;
    throw std::runtime_error("Not implemented");
  }
};
`,
      },
    ],
    visibleTests: `#include "dp_test.hpp"
#include "../src/checkout_mediator.hpp"

DP_TEST("coordinates address, coupon, and submit button via CheckoutFormMediator") {
  CheckoutFormMediator form;
  DP_EXPECT_FALSE(form.submit.enabled);

  form.address.set_address("221B Baker St");
  DP_EXPECT_TRUE(form.submit.enabled);

  form.coupon.set_code("BAD");
  DP_EXPECT_FALSE(form.submit.enabled);
  DP_EXPECT_FALSE(form.submit.click());

  form.coupon.set_code(" save20 ");
  DP_EXPECT_TRUE(form.submit.enabled);
  DP_EXPECT_TRUE(form.submit.click());
  DP_EXPECT_EQ(form.submitted_count, 1);
}
`,
    hiddenTests: `#include "dp_test.hpp"
#include "../src/checkout_mediator.hpp"

DP_TEST("disables submit when address is cleared") {
  CheckoutFormMediator form;
  form.address.set_address("123 Main");
  DP_EXPECT_TRUE(form.submit.enabled);
  form.address.set_address("   ");
  DP_EXPECT_FALSE(form.submit.enabled);
}
`,
    structuralRules: [
      {
        kind: 'abstraction-exists',
        id: 'cpp-form-mediator',
        label: 'FormMediator implemented by CheckoutFormMediator',
        fileHint: 'src/mediator.hpp',
        requiredMethods: ['notify'],
        minImplementors: 1,
        description: 'FormMediator must be implemented by CheckoutFormMediator.',
      },
      {
        kind: 'no-concrete-coupling',
        id: 'cpp-colleagues-decoupled',
        label: 'Colleagues decoupled from CheckoutFormMediator',
        sourceFile: 'src/colleagues.hpp',
        forbiddenConcreteIdentifiers: ['CheckoutFormMediator'],
        description: 'Colleagues must depend only on FormMediator.',
      },
    ],
  },

  'memento-document-snapshots': {
    expectedStructure: ['src/memento.hpp', 'src/editor.hpp', 'src/history.hpp'],
    starterFiles: [
      {
        path: 'src/memento.hpp',
        content: `#pragma once
#include <string>

class DocumentEditor;

class DocumentMemento {
public:
  const std::string& label() const { return label_; }

private:
  friend class DocumentEditor;
  DocumentMemento(std::string label, std::string text, std::size_t cursor, const DocumentEditor* owner)
    : label_(std::move(label)), text_(std::move(text)), cursor_(cursor), owner_(owner) {}

  std::string label_;
  std::string text_;
  std::size_t cursor_;
  const DocumentEditor* owner_;
};
`,
      },
      {
        path: 'src/editor.hpp',
        content: `#pragma once
#include "memento.hpp"
#include <stdexcept>

class DocumentEditor {
public:
  void write(const std::string& chunk) { (void)chunk; throw std::runtime_error("Not implemented"); }
  void move_cursor(std::size_t pos) { (void)pos; throw std::runtime_error("Not implemented"); }
  const std::string& text() const { return text_; }
  std::size_t cursor() const { return cursor_; }
  DocumentMemento save(const std::string& label = "checkpoint") const {
    (void)label;
    throw std::runtime_error("Not implemented");
  }
  void restore(const DocumentMemento& memento) {
    (void)memento;
    throw std::runtime_error("Not implemented");
  }

private:
  std::string text_;
  std::size_t cursor_ = 0;
};
`,
      },
      {
        path: 'src/history.hpp',
        content: `#pragma once
#include "editor.hpp"
#include <vector>

class SnapshotHistory {
public:
  explicit SnapshotHistory(DocumentEditor& editor) : editor_(editor) {}
  void backup(const std::string& label = "checkpoint") {
    (void)label;
    (void)editor_;
    throw std::runtime_error("Not implemented");
  }
  bool undo() { throw std::runtime_error("Not implemented"); }
  std::size_t size() const { return stack_.size(); }

private:
  DocumentEditor& editor_;
  std::vector<DocumentMemento> stack_;
};
`,
      },
    ],
    visibleTests: `#include "dp_test.hpp"
#include "../src/history.hpp"

DP_TEST("saves and restores encapsulated text and cursor snapshots") {
  DocumentEditor editor;
  SnapshotHistory history(editor);

  editor.write("Hello");
  editor.move_cursor(2);
  history.backup("v1");

  editor.write(" World");
  DP_EXPECT_EQ(editor.text(), std::string("Hello World"));

  DP_EXPECT_TRUE(history.undo());
  DP_EXPECT_EQ(editor.text(), std::string("Hello"));
  DP_EXPECT_EQ(editor.cursor(), static_cast<std::size_t>(2));
}
`,
    hiddenTests: `#include "dp_test.hpp"
#include "../src/history.hpp"

DP_TEST("rejects foreign mementos and out-of-bounds cursor") {
  DocumentEditor e1;
  DocumentEditor e2;
  auto m1 = e1.save("e1");
  DP_EXPECT_THROWS(e2.restore(m1));
  DP_EXPECT_THROWS(e1.move_cursor(5));
  SnapshotHistory hist(e1);
  DP_EXPECT_FALSE(hist.undo());
}
`,
    structuralRules: [
      {
        kind: 'runtime-setter-or-collection',
        id: 'cpp-editor-memento',
        label: 'DocumentEditor exposes save and restore',
        targetFile: 'src/editor.hpp',
        targetClassName: 'DocumentEditor',
        methodNames: ['save', 'restore'],
        description: 'DocumentEditor must expose save() and restore().',
      },
      {
        kind: 'runtime-setter-or-collection',
        id: 'cpp-caretaker-api',
        label: 'SnapshotHistory exposes backup and undo',
        targetFile: 'src/history.hpp',
        targetClassName: 'SnapshotHistory',
        methodNames: ['backup', 'undo'],
        description: 'SnapshotHistory must expose backup() and undo().',
      },
    ],
  },

  'state-order-lifecycle': {
    expectedStructure: ['src/order_state.hpp', 'src/states.hpp', 'src/order_context.hpp'],
    starterFiles: [
      {
        path: 'src/order_state.hpp',
        content: `#pragma once
#include <memory>
#include <string>

class OrderState;

class OrderTransitionTarget {
public:
  virtual ~OrderTransitionTarget() = default;
  virtual void transition_to(std::unique_ptr<OrderState> next) = 0;
};

class OrderState {
public:
  virtual ~OrderState() = default;
  virtual std::string name() const = 0;
  virtual void pay(OrderTransitionTarget& ctx) = 0;
  virtual void ship(OrderTransitionTarget& ctx) = 0;
  virtual void cancel(OrderTransitionTarget& ctx) = 0;
};
`,
      },
      {
        path: 'src/states.hpp',
        content: `#pragma once
#include "order_state.hpp"
#include <stdexcept>

// TODO: Implement DraftState, PaidState, ShippedState, and CancelledState
class DraftState : public OrderState {
public:
  std::string name() const override { return "draft"; }
  void pay(OrderTransitionTarget&) override { throw std::runtime_error("Not implemented"); }
  void ship(OrderTransitionTarget&) override { throw std::runtime_error("Not implemented"); }
  void cancel(OrderTransitionTarget&) override { throw std::runtime_error("Not implemented"); }
};
`,
      },
      {
        path: 'src/order_context.hpp',
        content: `#pragma once
#include "states.hpp"

class OrderContext : public OrderTransitionTarget {
public:
  OrderContext() : state_(std::make_unique<DraftState>()) {}

  std::string status() const { return state_->name(); }
  void transition_to(std::unique_ptr<OrderState> next) override { state_ = std::move(next); }
  void pay() { throw std::runtime_error("Not implemented"); }
  void ship() { throw std::runtime_error("Not implemented"); }
  void cancel() { throw std::runtime_error("Not implemented"); }

private:
  std::unique_ptr<OrderState> state_;
};
`,
      },
    ],
    visibleTests: `#include "dp_test.hpp"
#include "../src/order_context.hpp"

DP_TEST("supports valid draft -> paid -> shipped transitions") {
  OrderContext order;
  DP_EXPECT_EQ(order.status(), std::string("draft"));
  order.pay();
  DP_EXPECT_EQ(order.status(), std::string("paid"));
  order.ship();
  DP_EXPECT_EQ(order.status(), std::string("shipped"));
}

DP_TEST("rejects illegal transitions") {
  OrderContext order;
  DP_EXPECT_THROWS(order.ship());
  order.pay();
  DP_EXPECT_THROWS(order.pay());
  order.ship();
  DP_EXPECT_THROWS(order.cancel());
}
`,
    hiddenTests: `#include "dp_test.hpp"
#include "../src/order_context.hpp"

DP_TEST("allows cancelling from draft or paid and blocks actions afterward") {
  OrderContext a;
  a.cancel();
  DP_EXPECT_EQ(a.status(), std::string("cancelled"));
  DP_EXPECT_THROWS(a.pay());
  DP_EXPECT_THROWS(a.ship());
}
`,
    structuralRules: [
      {
        kind: 'abstraction-exists',
        id: 'cpp-order-state-abstraction',
        label: 'OrderState implemented by all 4 states',
        fileHint: 'src/order_state.hpp',
        requiredMethods: ['pay', 'ship', 'cancel'],
        minImplementors: 4,
        description: 'OrderState must be implemented by DraftState, PaidState, ShippedState, CancelledState.',
      },
      {
        kind: 'no-type-switching',
        id: 'cpp-no-state-switch',
        label: 'No switch or string state branching in OrderContext',
        sourceFile: 'src/order_context.hpp',
        maxSwitchOrStringBranching: 0,
        description: 'OrderContext must delegate unconditionally to state_.',
      },
    ],
  },

  'template-method-data-pipeline': {
    expectedStructure: ['src/data_pipeline.hpp', 'src/pipelines.hpp'],
    starterFiles: [
      {
        path: 'src/data_pipeline.hpp',
        content: `#pragma once
#include <stdexcept>
#include <string>
#include <vector>

struct ImportSummary {
  std::size_t count = 0;
  std::vector<std::string> items;
};

class DataPipeline {
public:
  virtual ~DataPipeline() = default;

  ImportSummary process(const std::string& raw) const {
    (void)raw;
    throw std::runtime_error("Not implemented");
  }

protected:
  virtual std::vector<std::string> parse_records(const std::string& raw) const = 0;
  virtual std::string transform_item(const std::string& item) const { return item; }
};
`,
      },
      {
        path: 'src/pipelines.hpp',
        content: `#pragma once
#include "data_pipeline.hpp"

// TODO: Implement CsvDataPipeline and KeyValueLinesPipeline
class CsvDataPipeline : public DataPipeline {
protected:
  std::vector<std::string> parse_records(const std::string&) const override {
    throw std::runtime_error("Not implemented");
  }
};

class KeyValueLinesPipeline : public DataPipeline {
protected:
  std::vector<std::string> parse_records(const std::string&) const override {
    throw std::runtime_error("Not implemented");
  }
};
`,
      },
    ],
    visibleTests: `#include "dp_test.hpp"
#include "../src/pipelines.hpp"

DP_TEST("processes CSV and key=value lines through shared DataPipeline skeleton") {
  auto csv = CsvDataPipeline().process(" alpha, , beta , gamma ");
  DP_EXPECT_EQ(csv.count, static_cast<std::size_t>(3));
  DP_EXPECT_EQ(csv.items[0], std::string("alpha"));
  DP_EXPECT_EQ(csv.items[2], std::string("gamma"));

  auto kv = KeyValueLinesPipeline().process("name=Alice\\n\\nname= Bob ");
  DP_EXPECT_EQ(kv.count, static_cast<std::size_t>(2));
  DP_EXPECT_EQ(kv.items[1], std::string("Bob"));
}
`,
    hiddenTests: `#include "dp_test.hpp"
#include "../src/pipelines.hpp"

class UpperPipe : public DataPipeline {
protected:
  std::vector<std::string> parse_records(const std::string& raw) const override {
    return {raw};
  }
  std::string transform_item(const std::string& s) const override {
    std::string out = s;
    for (char& c : out) if (c >= 'a' && c <= 'z') c = static_cast<char>(c - 'a' + 'A');
    return out;
  }
};

DP_TEST("supports transform_item hook and rejects blank raw input") {
  DP_EXPECT_THROWS(CsvDataPipeline().process("   "));
  DP_EXPECT_EQ(UpperPipe().process(" hello ").items[0], std::string("HELLO"));
}
`,
    structuralRules: [
      {
        kind: 'abstraction-exists',
        id: 'cpp-pipeline-base',
        label: 'DataPipeline abstract template extended by subclasses',
        fileHint: 'src/data_pipeline.hpp',
        requiredMethods: ['process', 'parse_records'],
        minImplementors: 2,
        description: 'DataPipeline must be extended by >= 2 concrete pipelines.',
      },
      {
        kind: 'no-concrete-coupling',
        id: 'cpp-pipeline-decoupled',
        label: 'DataPipeline decoupled from concrete subclasses',
        sourceFile: 'src/data_pipeline.hpp',
        forbiddenConcreteIdentifiers: ['CsvDataPipeline', 'KeyValueLinesPipeline'],
        description: 'Base DataPipeline must not reference subclasses.',
      },
    ],
  },

  'visitor-ast-expressions': {
    expectedStructure: ['src/contracts.hpp', 'src/nodes.hpp', 'src/visitors.hpp'],
    starterFiles: [
      {
        path: 'src/contracts.hpp',
        content: `#pragma once
#include <string>

class NumberNode;
class AddNode;
class MultiplyNode;

template <typename R>
class ExprVisitor {
public:
  virtual ~ExprVisitor() = default;
  virtual R visit_number(const NumberNode& node) = 0;
  virtual R visit_add(const AddNode& node) = 0;
  virtual R visit_multiply(const MultiplyNode& node) = 0;
};

class ExprNode {
public:
  virtual ~ExprNode() = default;
  virtual int accept_int(ExprVisitor<int>& visitor) const = 0;
  virtual std::string accept_str(ExprVisitor<std::string>& visitor) const = 0;
};
`,
      },
      {
        path: 'src/nodes.hpp',
        content: `#pragma once
#include "contracts.hpp"
#include <memory>
#include <stdexcept>

class NumberNode : public ExprNode {
public:
  explicit NumberNode(int value) : value_(value) {}
  int value() const { return value_; }
  int accept_int(ExprVisitor<int>&) const override { throw std::runtime_error("Not implemented"); }
  std::string accept_str(ExprVisitor<std::string>&) const override { throw std::runtime_error("Not implemented"); }
private:
  int value_;
};

class AddNode : public ExprNode {
public:
  AddNode(std::unique_ptr<ExprNode> left, std::unique_ptr<ExprNode> right)
    : left_(std::move(left)), right_(std::move(right)) {}
  const ExprNode& left() const { return *left_; }
  const ExprNode& right() const { return *right_; }
  int accept_int(ExprVisitor<int>&) const override { throw std::runtime_error("Not implemented"); }
  std::string accept_str(ExprVisitor<std::string>&) const override { throw std::runtime_error("Not implemented"); }
private:
  std::unique_ptr<ExprNode> left_;
  std::unique_ptr<ExprNode> right_;
};

class MultiplyNode : public ExprNode {
public:
  MultiplyNode(std::unique_ptr<ExprNode> left, std::unique_ptr<ExprNode> right)
    : left_(std::move(left)), right_(std::move(right)) {}
  const ExprNode& left() const { return *left_; }
  const ExprNode& right() const { return *right_; }
  int accept_int(ExprVisitor<int>&) const override { throw std::runtime_error("Not implemented"); }
  std::string accept_str(ExprVisitor<std::string>&) const override { throw std::runtime_error("Not implemented"); }
private:
  std::unique_ptr<ExprNode> left_;
  std::unique_ptr<ExprNode> right_;
};
`,
      },
      {
        path: 'src/visitors.hpp',
        content: `#pragma once
#include "nodes.hpp"

class EvalVisitor : public ExprVisitor<int> {
public:
  int visit_number(const NumberNode&) override { throw std::runtime_error("Not implemented"); }
  int visit_add(const AddNode&) override { throw std::runtime_error("Not implemented"); }
  int visit_multiply(const MultiplyNode&) override { throw std::runtime_error("Not implemented"); }
};

class FormatVisitor : public ExprVisitor<std::string> {
public:
  std::string visit_number(const NumberNode&) override { throw std::runtime_error("Not implemented"); }
  std::string visit_add(const AddNode&) override { throw std::runtime_error("Not implemented"); }
  std::string visit_multiply(const MultiplyNode&) override { throw std::runtime_error("Not implemented"); }
};
`,
      },
    ],
    visibleTests: `#include "dp_test.hpp"
#include "../src/visitors.hpp"

DP_TEST("evaluates and formats AST expressions via double dispatch") {
  auto ast = std::make_unique<AddNode>(
    std::make_unique<NumberNode>(2),
    std::make_unique<MultiplyNode>(
      std::make_unique<NumberNode>(3),
      std::make_unique<NumberNode>(4)
    )
  );

  EvalVisitor eval;
  FormatVisitor fmt;
  DP_EXPECT_EQ(ast->accept_int(eval), 14);
  DP_EXPECT_EQ(ast->accept_str(fmt), std::string("(2 + (3 * 4))"));
}
`,
    hiddenTests: `#include "dp_test.hpp"
#include "../src/nodes.hpp"

class NodeCounter : public ExprVisitor<int> {
public:
  int visit_number(const NumberNode&) override { return 1; }
  int visit_add(const AddNode& n) override { return 1 + n.left().accept_int(*this) + n.right().accept_int(*this); }
  int visit_multiply(const MultiplyNode& n) override { return 1 + n.left().accept_int(*this) + n.right().accept_int(*this); }
};

DP_TEST("supports custom visitors without modifying AST nodes") {
  auto ast = std::make_unique<MultiplyNode>(
    std::make_unique<AddNode>(std::make_unique<NumberNode>(1), std::make_unique<NumberNode>(5)),
    std::make_unique<NumberNode>(2)
  );
  NodeCounter counter;
  DP_EXPECT_EQ(ast->accept_int(counter), 5);
}
`,
    structuralRules: [
      {
        kind: 'abstraction-exists',
        id: 'cpp-expr-node',
        label: 'ExprNode implemented by NumberNode, AddNode, MultiplyNode',
        fileHint: 'src/contracts.hpp',
        requiredMethods: ['accept_int', 'accept_str'],
        minImplementors: 3,
        description: 'ExprNode must be implemented by all 3 AST node classes.',
      },
      {
        kind: 'no-type-switching',
        id: 'cpp-no-visitor-switch',
        label: 'No switch or dynamic_cast in visitors.hpp',
        sourceFile: 'src/visitors.hpp',
        maxSwitchOrStringBranching: 0,
        description: 'Visitors must rely on double dispatch without switching or dynamic_cast.',
      },
    ],
  },
};
