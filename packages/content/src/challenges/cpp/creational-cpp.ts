import type { CppChallengeVariant } from '@dp/shared';

export const CREATIONAL_CPP_VARIANTS: Record<string, CppChallengeVariant> = {
  'factory-method-exporter': {
    expectedStructure: [
      'src/types.hpp',
      'src/formatter.hpp',
      'src/concrete_formatters.hpp',
      'src/report_exporter.hpp',
      'src/concrete_exporters.hpp',
    ],
    starterFiles: [
      {
        path: 'src/types.hpp',
        readOnly: true,
        content: `#pragma once
#include <map>
#include <string>
#include <vector>

struct ReportData {
  std::string title;
  std::vector<std::string> columns;
  std::vector<std::map<std::string, std::string>> rows;
};

struct ExportOutput {
  std::string title;
  std::string mime_type;
  std::string content;
  std::size_t row_count = 0;
};
`,
      },
      {
        path: 'src/formatter.hpp',
        content: `#pragma once
#include "types.hpp"
#include <string>

class ReportFormatter {
public:
  virtual ~ReportFormatter() = default;
  // TODO: Declare pure virtual mime_type() and format(const ReportData&)
};
`,
      },
      {
        path: 'src/concrete_formatters.hpp',
        content: `#pragma once
#include "formatter.hpp"
#include <stdexcept>

// TODO: Implement CsvFormatter ("text/csv") and JsonFormatter ("application/json")
class CsvFormatter : public ReportFormatter {
};

class JsonFormatter : public ReportFormatter {
};
`,
      },
      {
        path: 'src/report_exporter.hpp',
        content: `#pragma once
#include "formatter.hpp"
#include <memory>
#include <stdexcept>

class ReportExporter {
protected:
  virtual std::unique_ptr<ReportFormatter> create_formatter() const = 0;

public:
  virtual ~ReportExporter() = default;

  ExportOutput export_report(const ReportData& report) const {
    (void)report;
    throw std::runtime_error("Not implemented");
  }
};
`,
      },
      {
        path: 'src/concrete_exporters.hpp',
        content: `#pragma once
#include "concrete_formatters.hpp"
#include "report_exporter.hpp"

// TODO: Implement CsvReportExporter and JsonReportExporter overriding create_formatter()
class CsvReportExporter : public ReportExporter {
};

class JsonReportExporter : public ReportExporter {
};
`,
      },
    ],
    visibleTests: `#include "dp_test.hpp"
#include "../src/concrete_exporters.hpp"

DP_TEST("exports CSV report via CsvReportExporter") {
  ReportData report{
    "Quarterly Revenue",
    {"region", "amount"},
    {{{"region", "US"}, {"amount", "1200"}}, {{"region", "EU"}, {"amount", "950"}}}
  };
  CsvReportExporter exporter;
  auto out = exporter.export_report(report);
  DP_EXPECT_EQ(out.mime_type, std::string("text/csv"));
  DP_EXPECT_EQ(out.row_count, static_cast<std::size_t>(2));
  DP_EXPECT_EQ(out.content, std::string("region,amount\\nUS,1200\\nEU,950"));
}

DP_TEST("exports JSON report via JsonReportExporter") {
  ReportData report{"Sales", {"item"}, {{{"item", "book"}}}};
  JsonReportExporter exporter;
  auto out = exporter.export_report(report);
  DP_EXPECT_EQ(out.mime_type, std::string("application/json"));
  DP_EXPECT_TRUE(out.content.find("Sales") != std::string::npos);
  DP_EXPECT_TRUE(out.content.find("book") != std::string::npos);
}

DP_TEST("rejects empty title or empty rows") {
  CsvReportExporter exporter;
  DP_EXPECT_THROWS(exporter.export_report(ReportData{"  ", {"a"}, {{{"a", "1"}}}}));
  DP_EXPECT_THROWS(exporter.export_report(ReportData{"Empty", {"a"}, {}}));
}
`,
    hiddenTests: `#include "dp_test.hpp"
#include "../src/report_exporter.hpp"

class MarkdownFormatter : public ReportFormatter {
public:
  std::string mime_type() const override { return "text/markdown"; }
  std::string format(const ReportData& r) const override {
    return "# " + r.title + " (" + std::to_string(r.rows.size()) + " rows)";
  }
};

class MarkdownReportExporter : public ReportExporter {
protected:
  std::unique_ptr<ReportFormatter> create_formatter() const override {
    return std::make_unique<MarkdownFormatter>();
  }
};

DP_TEST("supports custom ReportExporter subclasses without editing ReportExporter") {
  MarkdownReportExporter exporter;
  auto out = exporter.export_report(ReportData{"Status", {"svc"}, {{{"svc", "api"}}}});
  DP_EXPECT_EQ(out.mime_type, std::string("text/markdown"));
  DP_EXPECT_EQ(out.content, std::string("# Status (1 rows)"));
}
`,
    structuralRules: [
      {
        kind: 'abstraction-exists',
        id: 'cpp-product-abstraction',
        label: 'ReportFormatter abstract product defined',
        fileHint: 'src/formatter.hpp',
        requiredMethods: ['format'],
        minImplementors: 2,
        description: 'ReportFormatter must declare pure virtual format() and be implemented by >= 2 classes.',
      },
      {
        kind: 'abstract-creator-factory-method',
        id: 'cpp-abstract-creator',
        label: 'Abstract ReportExporter declares create_formatter() factory method',
        creatorFile: 'src/report_exporter.hpp',
        creatorClassName: 'ReportExporter',
        factoryMethodName: 'create_formatter',
        minConcreteCreators: 2,
        description: 'ReportExporter must declare pure virtual create_formatter() with >= 2 concrete subclasses.',
      },
      {
        kind: 'no-concrete-coupling',
        id: 'cpp-exporter-decoupled',
        label: 'ReportExporter decoupled from concrete formatters/exporters',
        sourceFile: 'src/report_exporter.hpp',
        forbiddenConcreteIdentifiers: [
          'CsvFormatter',
          'JsonFormatter',
          'CsvReportExporter',
          'JsonReportExporter',
        ],
        description: 'ReportExporter must depend only on ReportFormatter.',
      },
    ],
  },

  'abstract-factory-cloud': {
    expectedStructure: [
      'src/contracts.hpp',
      'src/aws_factory.hpp',
      'src/local_factory.hpp',
      'src/worker_bootstrap.hpp',
    ],
    starterFiles: [
      {
        path: 'src/contracts.hpp',
        content: `#pragma once
#include <memory>
#include <string>

class BlobStore {
public:
  virtual ~BlobStore() = default;
  virtual std::string put(const std::string& key, const std::string& data) = 0;
};

class MessageQueue {
public:
  virtual ~MessageQueue() = default;
  virtual std::string publish(const std::string& topic, const std::string& payload) = 0;
};

class CloudAdapterFactory {
public:
  virtual ~CloudAdapterFactory() = default;
  // TODO: Declare pure virtual create_blob_store() and create_queue()
};
`,
      },
      {
        path: 'src/aws_factory.hpp',
        content: `#pragma once
#include "contracts.hpp"

// TODO: Implement AwsBlobStore, AwsMessageQueue, and AwsAdapterFactory
class AwsAdapterFactory : public CloudAdapterFactory {
};
`,
      },
      {
        path: 'src/local_factory.hpp',
        content: `#pragma once
#include "contracts.hpp"

// TODO: Implement LocalBlobStore, LocalMessageQueue, and LocalAdapterFactory
class LocalAdapterFactory : public CloudAdapterFactory {
};
`,
      },
      {
        path: 'src/worker_bootstrap.hpp',
        content: `#pragma once
#include "contracts.hpp"
#include <stdexcept>
#include <utility>

struct JobResult {
  std::string stored_uri;
  std::string queued_message;
};

class WorkerBootstrap {
public:
  explicit WorkerBootstrap(const CloudAdapterFactory& factory) : factory_(factory) {}

  JobResult run_job(const std::string& job_id, const std::string& payload) const {
    (void)job_id;
    (void)payload;
    throw std::runtime_error("Not implemented");
  }

private:
  const CloudAdapterFactory& factory_;
};
`,
      },
    ],
    visibleTests: `#include "dp_test.hpp"
#include "../src/aws_factory.hpp"
#include "../src/local_factory.hpp"
#include "../src/worker_bootstrap.hpp"

DP_TEST("provisions AWS and Local adapter families cleanly") {
  AwsAdapterFactory aws;
  WorkerBootstrap aws_worker(aws);
  auto res1 = aws_worker.run_job("job-1", "data");
  DP_EXPECT_EQ(res1.stored_uri, std::string("s3://job-1"));
  DP_EXPECT_TRUE(res1.queued_message.find("sqs[jobs]:") != std::string::npos);

  LocalAdapterFactory local;
  WorkerBootstrap local_worker(local);
  auto res2 = local_worker.run_job("job-2", "hello");
  DP_EXPECT_EQ(res2.stored_uri, std::string("local://job-2"));
  DP_EXPECT_TRUE(res2.queued_message.find("mem[jobs]:") != std::string::npos);
}

DP_TEST("rejects empty job_id or payload") {
  LocalAdapterFactory local;
  WorkerBootstrap worker(local);
  DP_EXPECT_THROWS(worker.run_job("  ", "x"));
  DP_EXPECT_THROWS(worker.run_job("job-3", ""));
}
`,
    hiddenTests: `#include "dp_test.hpp"
#include "../src/worker_bootstrap.hpp"

class GcpBlobStore : public BlobStore {
public:
  std::string put(const std::string& key, const std::string&) override { return "gs://" + key; }
};

class GcpQueue : public MessageQueue {
public:
  std::string publish(const std::string& topic, const std::string& payload) override {
    return "pubsub[" + topic + "]:" + payload;
  }
};

class GcpFactory : public CloudAdapterFactory {
public:
  std::unique_ptr<BlobStore> create_blob_store() const override { return std::make_unique<GcpBlobStore>(); }
  std::unique_ptr<MessageQueue> create_queue() const override { return std::make_unique<GcpQueue>(); }
};

DP_TEST("works with custom third-party CloudAdapterFactory") {
  GcpFactory gcp;
  auto res = WorkerBootstrap(gcp).run_job("j9", "ok");
  DP_EXPECT_EQ(res.stored_uri, std::string("gs://j9"));
  DP_EXPECT_EQ(res.queued_message, std::string("pubsub[jobs]:gs://j9"));
}
`,
    structuralRules: [
      {
        kind: 'abstraction-exists',
        id: 'cpp-cloud-factory',
        label: 'CloudAdapterFactory abstraction defined',
        fileHint: 'src/contracts.hpp',
        requiredMethods: ['create_blob_store', 'create_queue'],
        minImplementors: 2,
        description: 'CloudAdapterFactory must be implemented by >= 2 concrete factories.',
      },
      {
        kind: 'no-concrete-coupling',
        id: 'cpp-worker-decoupled',
        label: 'WorkerBootstrap decoupled from concrete factories',
        sourceFile: 'src/worker_bootstrap.hpp',
        forbiddenConcreteIdentifiers: ['AwsAdapterFactory', 'LocalAdapterFactory'],
        description: 'WorkerBootstrap must depend only on CloudAdapterFactory.',
      },
    ],
  },

  'builder-http-request': {
    expectedStructure: ['src/types.hpp', 'src/http_request_builder.hpp'],
    starterFiles: [
      {
        path: 'src/types.hpp',
        readOnly: true,
        content: `#pragma once
#include <map>
#include <optional>
#include <string>

struct HttpRequest {
  std::string method;
  std::string url;
  std::map<std::string, std::string> headers;
  int timeout_ms = 5000;
  std::optional<std::string> body;
};
`,
      },
      {
        path: 'src/http_request_builder.hpp',
        content: `#pragma once
#include "types.hpp"
#include <stdexcept>

class HttpRequestBuilder {
public:
  // TODO: Implement fluent methods url(), method(), header(), timeout(), body(), reset(), build()
  HttpRequestBuilder& url(const std::string& value) {
    (void)value;
    return *this;
  }

  HttpRequest build() const {
    throw std::runtime_error("Not implemented");
  }
};
`,
      },
    ],
    visibleTests: `#include "dp_test.hpp"
#include "../src/http_request_builder.hpp"

DP_TEST("builds a GET request with defaults and a POST request with options") {
  auto get_req = HttpRequestBuilder().url("https://api.example.com/users").build();
  DP_EXPECT_EQ(get_req.method, std::string("GET"));
  DP_EXPECT_EQ(get_req.timeout_ms, 5000);

  auto post_req = HttpRequestBuilder()
    .url("https://api.example.com/orders")
    .method("POST")
    .header("Content-Type", "application/json")
    .timeout(2500)
    .body("{\\"id\\":1}")
    .build();

  DP_EXPECT_EQ(post_req.method, std::string("POST"));
  DP_EXPECT_EQ(post_req.headers.at("Content-Type"), std::string("application/json"));
  DP_EXPECT_EQ(post_req.timeout_ms, 2500);
  DP_EXPECT_TRUE(post_req.body.has_value());
}

DP_TEST("rejects invalid URLs and non-positive timeouts") {
  DP_EXPECT_THROWS(HttpRequestBuilder().build());
  DP_EXPECT_THROWS(HttpRequestBuilder().url("ftp://bad.local").build());
  DP_EXPECT_THROWS(HttpRequestBuilder().url("https://example.com").timeout(0).build());
}
`,
    hiddenTests: `#include "dp_test.hpp"
#include "../src/http_request_builder.hpp"

DP_TEST("reset() clears prior headers and rejects blank header keys") {
  HttpRequestBuilder builder;
  auto first = builder.url("https://example.com/a").header("X-Trace", "1").build();
  DP_EXPECT_EQ(first.headers.at("X-Trace"), std::string("1"));

  auto second = builder.reset().url("https://example.com/b").build();
  DP_EXPECT_TRUE(second.headers.empty());
  DP_EXPECT_THROWS(HttpRequestBuilder().url("https://example.com").header("  ", "v"));
}
`,
    structuralRules: [
      {
        kind: 'runtime-setter-or-collection',
        id: 'cpp-builder-api',
        label: 'HttpRequestBuilder exposes fluent build API',
        targetFile: 'src/http_request_builder.hpp',
        targetClassName: 'HttpRequestBuilder',
        methodNames: ['url', 'method', 'header', 'timeout', 'body', 'build'],
        description: 'HttpRequestBuilder must expose fluent step methods and build().',
      },
    ],
  },

  'singleton-config-registry': {
    expectedStructure: ['src/feature_flag_registry.hpp'],
    starterFiles: [
      {
        path: 'src/feature_flag_registry.hpp',
        content: `#pragma once
#include <map>
#include <stdexcept>
#include <string>

class FeatureFlagRegistry {
private:
  FeatureFlagRegistry() = default;
  // TODO: Delete copy/move constructors, store flags, implement instance(), set_flag(), is_enabled(), snapshot(), reset_for_testing()

public:
  static FeatureFlagRegistry& instance() {
    throw std::runtime_error("Not implemented");
  }

  static void reset_for_testing() {
    throw std::runtime_error("Not implemented");
  }

  void set_flag(const std::string& key, bool enabled) {
    (void)key;
    (void)enabled;
    throw std::runtime_error("Not implemented");
  }

  bool is_enabled(const std::string& key) const {
    (void)key;
    throw std::runtime_error("Not implemented");
  }

  std::map<std::string, bool> snapshot() const {
    throw std::runtime_error("Not implemented");
  }
};
`,
      },
    ],
    visibleTests: `#include "dp_test.hpp"
#include "../src/feature_flag_registry.hpp"

DP_TEST("returns the exact same singleton instance across calls") {
  FeatureFlagRegistry::reset_for_testing();
  auto& a = FeatureFlagRegistry::instance();
  auto& b = FeatureFlagRegistry::instance();
  DP_EXPECT_EQ(&a, &b);
}

DP_TEST("shares flags across references and resets cleanly") {
  FeatureFlagRegistry::reset_for_testing();
  FeatureFlagRegistry::instance().set_flag("dark_mode", true);
  DP_EXPECT_TRUE(FeatureFlagRegistry::instance().is_enabled("dark_mode"));
  DP_EXPECT_FALSE(FeatureFlagRegistry::instance().is_enabled("missing"));

  FeatureFlagRegistry::reset_for_testing();
  DP_EXPECT_FALSE(FeatureFlagRegistry::instance().is_enabled("dark_mode"));
}
`,
    hiddenTests: `#include "dp_test.hpp"
#include "../src/feature_flag_registry.hpp"
#include <type_traits>

DP_TEST("forbids copy construction and returns isolated snapshot") {
  DP_EXPECT_FALSE(std::is_copy_constructible_v<FeatureFlagRegistry>);
  FeatureFlagRegistry::reset_for_testing();
  auto& reg = FeatureFlagRegistry::instance();
  reg.set_flag("beta", true);
  auto snap = reg.snapshot();
  snap["beta"] = false;
  DP_EXPECT_TRUE(reg.is_enabled("beta"));
  DP_EXPECT_THROWS(reg.set_flag("  ", true));
}
`,
    structuralRules: [
      {
        kind: 'runtime-setter-or-collection',
        id: 'cpp-singleton-methods',
        label: 'FeatureFlagRegistry implements singleton & flag API',
        targetFile: 'src/feature_flag_registry.hpp',
        targetClassName: 'FeatureFlagRegistry',
        methodNames: ['instance', 'reset_for_testing', 'set_flag', 'is_enabled', 'snapshot'],
        description: 'FeatureFlagRegistry must implement static instance() and flag operations.',
      },
    ],
  },

  'prototype-workflow-template': {
    expectedStructure: ['src/contracts.hpp', 'src/workflow_template.hpp', 'src/template_registry.hpp'],
    starterFiles: [
      {
        path: 'src/contracts.hpp',
        content: `#pragma once
#include <memory>

template <typename T>
class Cloneable {
public:
  virtual ~Cloneable() = default;
  virtual std::unique_ptr<T> clone() const = 0;
};
`,
      },
      {
        path: 'src/workflow_template.hpp',
        content: `#pragma once
#include "contracts.hpp"
#include <map>
#include <stdexcept>
#include <string>
#include <vector>

class WorkflowTemplate : public Cloneable<WorkflowTemplate> {
public:
  std::string name;
  std::vector<std::string> steps;
  std::map<std::string, std::string> env;

  WorkflowTemplate(std::string n, std::vector<std::string> s, std::map<std::string, std::string> e)
    : name(std::move(n)), steps(std::move(s)), env(std::move(e)) {}

  std::unique_ptr<WorkflowTemplate> clone() const override {
    throw std::runtime_error("Not implemented");
  }
};
`,
      },
      {
        path: 'src/template_registry.hpp',
        content: `#pragma once
#include "workflow_template.hpp"

class TemplateRegistry {
public:
  // TODO: Implement register_template(key, prototype) and create_from(key)
  void register_template(const std::string& key, const WorkflowTemplate& proto) {
    (void)key;
    (void)proto;
    throw std::runtime_error("Not implemented");
  }

  std::unique_ptr<WorkflowTemplate> create_from(const std::string& key) const {
    (void)key;
    throw std::runtime_error("Not implemented");
  }
};
`,
      },
    ],
    visibleTests: `#include "dp_test.hpp"
#include "../src/template_registry.hpp"

DP_TEST("deep-clones WorkflowTemplate without mutating prototype") {
  WorkflowTemplate base("ci-cpp", {"configure", "build"}, {{"CXX", "g++"}});
  auto copy = base.clone();
  copy->name = "ci-custom";
  copy->steps.push_back("test");
  copy->env["OPT"] = "-O2";

  DP_EXPECT_EQ(base.name, std::string("ci-cpp"));
  DP_EXPECT_EQ(base.steps.size(), static_cast<std::size_t>(2));
  DP_EXPECT_TRUE(base.env.find("OPT") == base.env.end());
}

DP_TEST("creates independent instances from TemplateRegistry") {
  TemplateRegistry registry;
  registry.register_template("default", WorkflowTemplate("default", {"lint"}, {{"CI", "1"}}));
  auto a = registry.create_from("default");
  auto b = registry.create_from("default");
  a->steps.push_back("deploy");
  DP_EXPECT_EQ(b->steps.size(), static_cast<std::size_t>(1));
}
`,
    hiddenTests: `#include "dp_test.hpp"
#include "../src/template_registry.hpp"

DP_TEST("isolates registered prototype and rejects invalid keys") {
  TemplateRegistry registry;
  WorkflowTemplate orig("base", {"s1"}, {{"K", "v1"}});
  registry.register_template("base", orig);
  orig.steps.push_back("mutated");

  auto cloned = registry.create_from("base");
  DP_EXPECT_EQ(cloned->steps.size(), static_cast<std::size_t>(1));
  DP_EXPECT_THROWS(registry.create_from("missing"));
  DP_EXPECT_THROWS(registry.register_template("  ", orig));
}
`,
    structuralRules: [
      {
        kind: 'abstraction-exists',
        id: 'cpp-cloneable-abstraction',
        label: 'Cloneable prototype contract implemented',
        fileHint: 'src/contracts.hpp',
        requiredMethods: ['clone'],
        minImplementors: 1,
        description: 'Cloneable<T> must declare pure virtual clone() implemented by WorkflowTemplate.',
      },
      {
        kind: 'runtime-setter-or-collection',
        id: 'cpp-registry-api',
        label: 'TemplateRegistry manages registration and cloning',
        targetFile: 'src/template_registry.hpp',
        targetClassName: 'TemplateRegistry',
        methodNames: ['register_template', 'create_from'],
        description: 'TemplateRegistry must expose register_template and create_from.',
      },
    ],
  },
};
