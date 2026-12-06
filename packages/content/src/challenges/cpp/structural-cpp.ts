import type { CppChallengeVariant } from '@dp/shared';

export const STRUCTURAL_CPP_VARIANTS: Record<string, CppChallengeVariant> = {
  'adapter-telemetry': {
    expectedStructure: [
      'src/legacy_sdk.hpp',
      'src/telemetry_client.hpp',
      'src/legacy_adapter.hpp',
      'src/analytics_service.hpp',
    ],
    starterFiles: [
      {
        path: 'src/legacy_sdk.hpp',
        readOnly: true,
        content: `#pragma once
#include <string>
#include <vector>

struct RawMetricEntry {
  std::string metric_name;
  std::string serialized_tags;
};

class LegacyMetricsSdk {
public:
  void record_raw_metric(const std::string& metric_name, const std::string& serialized_tags) {
    entries_.push_back({metric_name, serialized_tags});
  }

  const std::vector<RawMetricEntry>& entries() const { return entries_; }

private:
  std::vector<RawMetricEntry> entries_;
};
`,
      },
      {
        path: 'src/telemetry_client.hpp',
        content: `#pragma once
#include <map>
#include <string>

class TelemetryClient {
public:
  virtual ~TelemetryClient() = default;
  virtual void track(const std::string& event, const std::map<std::string, std::string>& tags) = 0;
};
`,
      },
      {
        path: 'src/legacy_adapter.hpp',
        content: `#pragma once
#include "legacy_sdk.hpp"
#include "telemetry_client.hpp"
#include <stdexcept>

class LegacyTelemetryAdapter : public TelemetryClient {
public:
  explicit LegacyTelemetryAdapter(LegacyMetricsSdk& sdk) : sdk_(sdk) {}

  void track(const std::string& event, const std::map<std::string, std::string>& tags) override {
    (void)event;
    (void)tags;
    (void)sdk_;
    throw std::runtime_error("Not implemented");
  }

private:
  LegacyMetricsSdk& sdk_;
};
`,
      },
      {
        path: 'src/analytics_service.hpp',
        content: `#pragma once
#include "telemetry_client.hpp"
#include <stdexcept>

class AnalyticsService {
public:
  explicit AnalyticsService(TelemetryClient& client) : client_(client) {}

  void record_checkout(const std::string& order_id, int total_cents) {
    (void)order_id;
    (void)total_cents;
    (void)client_;
    throw std::runtime_error("Not implemented");
  }

private:
  TelemetryClient& client_;
};
`,
      },
    ],
    visibleTests: `#include "dp_test.hpp"
#include "../src/analytics_service.hpp"
#include "../src/legacy_adapter.hpp"

DP_TEST("translates AnalyticsService calls to LegacyMetricsSdk") {
  LegacyMetricsSdk sdk;
  LegacyTelemetryAdapter adapter(sdk);
  AnalyticsService analytics(adapter);

  analytics.record_checkout("ord-42", 1999);
  DP_EXPECT_EQ(sdk.entries().size(), static_cast<std::size_t>(1));
  DP_EXPECT_EQ(sdk.entries()[0].metric_name, std::string("checkout.completed"));
  DP_EXPECT_TRUE(sdk.entries()[0].serialized_tags.find("order_id=ord-42") != std::string::npos);
}

DP_TEST("sorts tag keys deterministically") {
  LegacyMetricsSdk sdk;
  LegacyTelemetryAdapter adapter(sdk);
  adapter.track("page.view", {{"z", "1"}, {"a", "2"}});
  DP_EXPECT_EQ(sdk.entries()[0].serialized_tags, std::string("a=2,z=1"));
}
`,
    hiddenTests: `#include "dp_test.hpp"
#include "../src/analytics_service.hpp"
#include "../src/legacy_adapter.hpp"

DP_TEST("validates event names, order_id, and total_cents") {
  LegacyMetricsSdk sdk;
  LegacyTelemetryAdapter adapter(sdk);
  DP_EXPECT_THROWS(adapter.track("  ", {}));

  AnalyticsService service(adapter);
  DP_EXPECT_THROWS(service.record_checkout("", 100));
  DP_EXPECT_THROWS(service.record_checkout("ord-1", -1));
}
`,
    structuralRules: [
      {
        kind: 'abstraction-exists',
        id: 'cpp-telemetry-target',
        label: 'TelemetryClient target interface defined',
        fileHint: 'src/telemetry_client.hpp',
        requiredMethods: ['track'],
        minImplementors: 1,
        description: 'TelemetryClient must declare pure virtual track() implemented by LegacyTelemetryAdapter.',
      },
      {
        kind: 'no-concrete-coupling',
        id: 'cpp-analytics-decoupled',
        label: 'AnalyticsService decoupled from LegacyMetricsSdk',
        sourceFile: 'src/analytics_service.hpp',
        forbiddenConcreteIdentifiers: ['LegacyMetricsSdk', 'LegacyTelemetryAdapter'],
        description: 'AnalyticsService must depend only on TelemetryClient.',
      },
    ],
  },

  'bridge-alert-channels': {
    expectedStructure: ['src/channel.hpp', 'src/channels.hpp', 'src/alert.hpp', 'src/alerts.hpp'],
    starterFiles: [
      {
        path: 'src/channel.hpp',
        content: `#pragma once
#include <string>

class DeliveryChannel {
public:
  virtual ~DeliveryChannel() = default;
  virtual std::string send(const std::string& title, const std::string& body) const = 0;
};
`,
      },
      {
        path: 'src/channels.hpp',
        content: `#pragma once
#include "channel.hpp"
#include <stdexcept>

// TODO: Implement EmailChannel ("[EMAIL] <title>: <body>") and SlackChannel ("[SLACK] *<title>* - <body>")
class EmailChannel : public DeliveryChannel {
public:
  std::string send(const std::string&, const std::string&) const override {
    throw std::runtime_error("Not implemented");
  }
};

class SlackChannel : public DeliveryChannel {
public:
  std::string send(const std::string&, const std::string&) const override {
    throw std::runtime_error("Not implemented");
  }
};
`,
      },
      {
        path: 'src/alert.hpp',
        content: `#pragma once
#include "channel.hpp"

class Alert {
public:
  explicit Alert(const DeliveryChannel& channel) : channel_(channel) {}
  virtual ~Alert() = default;
  virtual std::string dispatch(const std::string& message) const = 0;

protected:
  const DeliveryChannel& channel_;
};
`,
      },
      {
        path: 'src/alerts.hpp',
        content: `#pragma once
#include "alert.hpp"
#include <stdexcept>

// TODO: Implement SecurityAlert and BillingAlert
class SecurityAlert : public Alert {
public:
  using Alert::Alert;
  std::string dispatch(const std::string&) const override {
    throw std::runtime_error("Not implemented");
  }
};

class BillingAlert : public Alert {
public:
  using Alert::Alert;
  std::string dispatch(const std::string&) const override {
    throw std::runtime_error("Not implemented");
  }
};
`,
      },
    ],
    visibleTests: `#include "dp_test.hpp"
#include "../src/alerts.hpp"
#include "../src/channels.hpp"

DP_TEST("bridges SecurityAlert and BillingAlert with EmailChannel and SlackChannel") {
  SlackChannel slack;
  EmailChannel email;
  DP_EXPECT_EQ(SecurityAlert(slack).dispatch("intrusion"), std::string("[SLACK] *SECURITY* - INTRUSION"));
  DP_EXPECT_EQ(SecurityAlert(email).dispatch("key rotated"), std::string("[EMAIL] SECURITY: KEY ROTATED"));
  DP_EXPECT_EQ(BillingAlert(email).dispatch("  Invoice #9 due  "), std::string("[EMAIL] BILLING: Invoice #9 due"));
}
`,
    hiddenTests: `#include "dp_test.hpp"
#include "../src/alerts.hpp"

class PagerChannel : public DeliveryChannel {
public:
  std::string send(const std::string& t, const std::string& b) const override {
    return "PAGER:" + t + "=" + b;
  }
};

DP_TEST("rejects empty messages and works with custom DeliveryChannel") {
  PagerChannel pager;
  DP_EXPECT_EQ(BillingAlert(pager).dispatch("overdue"), std::string("PAGER:BILLING=overdue"));
  DP_EXPECT_THROWS(SecurityAlert(pager).dispatch("   "));
}
`,
    structuralRules: [
      {
        kind: 'abstraction-exists',
        id: 'cpp-channel-implementor',
        label: 'DeliveryChannel implementor interface defined',
        fileHint: 'src/channel.hpp',
        requiredMethods: ['send'],
        minImplementors: 2,
        description: 'DeliveryChannel must be implemented by EmailChannel and SlackChannel.',
      },
      {
        kind: 'no-concrete-coupling',
        id: 'cpp-alerts-decoupled',
        label: 'Alerts decoupled from concrete channels',
        sourceFile: 'src/alerts.hpp',
        forbiddenConcreteIdentifiers: ['EmailChannel', 'SlackChannel'],
        description: 'Alerts must depend only on DeliveryChannel.',
      },
    ],
  },

  'composite-permission-tree': {
    expectedStructure: ['src/fs_node.hpp', 'src/file_leaf.hpp', 'src/directory_composite.hpp'],
    starterFiles: [
      {
        path: 'src/fs_node.hpp',
        content: `#pragma once
#include <string>
#include <vector>

class FsNode {
public:
  virtual ~FsNode() = default;
  virtual const std::string& name() const = 0;
  virtual int get_size() const = 0;
  virtual std::vector<const FsNode*> find(const std::string& target) const = 0;
};
`,
      },
      {
        path: 'src/file_leaf.hpp',
        content: `#pragma once
#include "fs_node.hpp"
#include <stdexcept>

class FileLeaf : public FsNode {
public:
  FileLeaf(std::string name, int size_bytes)
    : name_(std::move(name)), size_bytes_(size_bytes) {
    // TODO: Validate name and size_bytes
  }

  const std::string& name() const override { return name_; }
  int get_size() const override { throw std::runtime_error("Not implemented"); }
  std::vector<const FsNode*> find(const std::string&) const override {
    throw std::runtime_error("Not implemented");
  }

private:
  std::string name_;
  int size_bytes_;
};
`,
      },
      {
        path: 'src/directory_composite.hpp',
        content: `#pragma once
#include "fs_node.hpp"
#include <memory>
#include <stdexcept>

class DirectoryComposite : public FsNode {
public:
  explicit DirectoryComposite(std::string name) : name_(std::move(name)) {
    // TODO: Validate non-empty name
  }

  void add(std::shared_ptr<FsNode> node) {
    (void)node;
    throw std::runtime_error("Not implemented");
  }

  const std::string& name() const override { return name_; }
  int get_size() const override { throw std::runtime_error("Not implemented"); }
  std::vector<const FsNode*> find(const std::string&) const override {
    throw std::runtime_error("Not implemented");
  }

private:
  std::string name_;
  std::vector<std::shared_ptr<FsNode>> children_;
};
`,
      },
    ],
    visibleTests: `#include "dp_test.hpp"
#include "../src/directory_composite.hpp"
#include "../src/file_leaf.hpp"

DP_TEST("computes recursive sizes and searches uniformly") {
  auto root = std::make_shared<DirectoryComposite>("root");
  auto src = std::make_shared<DirectoryComposite>("src");
  src->add(std::make_shared<FileLeaf>("main.cpp", 120));
  src->add(std::make_shared<FileLeaf>("config.json", 80));
  root->add(src);
  root->add(std::make_shared<FileLeaf>("config.json", 50));

  DP_EXPECT_EQ(src->get_size(), 200);
  DP_EXPECT_EQ(root->get_size(), 250);
  DP_EXPECT_EQ(root->find("config.json").size(), static_cast<std::size_t>(2));
}
`,
    hiddenTests: `#include "dp_test.hpp"
#include "../src/directory_composite.hpp"
#include "../src/file_leaf.hpp"

DP_TEST("prevents self-nesting and invalid leaf sizes or blank names") {
  auto dir = std::make_shared<DirectoryComposite>("loop");
  DP_EXPECT_THROWS(dir->add(dir));
  DP_EXPECT_THROWS(FileLeaf("bad.cpp", -1));
  DP_EXPECT_THROWS(FileLeaf("  ", 10));
  DP_EXPECT_THROWS(DirectoryComposite(""));
}
`,
    structuralRules: [
      {
        kind: 'abstraction-exists',
        id: 'cpp-fsnode-abstraction',
        label: 'FsNode component implemented by FileLeaf and DirectoryComposite',
        fileHint: 'src/fs_node.hpp',
        requiredMethods: ['get_size', 'find'],
        minImplementors: 2,
        description: 'FsNode must be implemented by FileLeaf and DirectoryComposite.',
      },
      {
        kind: 'no-concrete-coupling',
        id: 'cpp-composite-uniform',
        label: 'DirectoryComposite does not special-case FileLeaf',
        sourceFile: 'src/directory_composite.hpp',
        forbiddenConcreteIdentifiers: ['FileLeaf'],
        description: 'DirectoryComposite must depend only on FsNode.',
      },
    ],
  },

  'decorator-http-pipeline': {
    expectedStructure: ['src/contracts.hpp', 'src/decorators.hpp'],
    starterFiles: [
      {
        path: 'src/contracts.hpp',
        readOnly: true,
        content: `#pragma once
#include <map>
#include <string>

struct HttpRequest {
  std::string method;
  std::string url;
  std::map<std::string, std::string> headers;
};

struct HttpResponse {
  int status = 200;
  std::string body;
};

class HttpHandler {
public:
  virtual ~HttpHandler() = default;
  virtual HttpResponse handle(const HttpRequest& req) = 0;
};
`,
      },
      {
        path: 'src/decorators.hpp',
        content: `#pragma once
#include "contracts.hpp"
#include <memory>
#include <stdexcept>

// TODO: Implement AuthHeaderDecorator, RetryDecorator, and CachingDecorator
class AuthHeaderDecorator : public HttpHandler {
public:
  AuthHeaderDecorator(std::shared_ptr<HttpHandler> inner, std::string token)
    : inner_(std::move(inner)), token_(std::move(token)) {}

  HttpResponse handle(const HttpRequest&) override {
    (void)inner_;
    (void)token_;
    throw std::runtime_error("Not implemented");
  }

private:
  std::shared_ptr<HttpHandler> inner_;
  std::string token_;
};

class RetryDecorator : public HttpHandler {
public:
  RetryDecorator(std::shared_ptr<HttpHandler> inner, int max_retries)
    : inner_(std::move(inner)), max_retries_(max_retries) {}

  HttpResponse handle(const HttpRequest&) override {
    (void)inner_;
    (void)max_retries_;
    throw std::runtime_error("Not implemented");
  }

private:
  std::shared_ptr<HttpHandler> inner_;
  int max_retries_;
};

class CachingDecorator : public HttpHandler {
public:
  explicit CachingDecorator(std::shared_ptr<HttpHandler> inner) : inner_(std::move(inner)) {}

  HttpResponse handle(const HttpRequest&) override {
    (void)inner_;
    throw std::runtime_error("Not implemented");
  }

private:
  std::shared_ptr<HttpHandler> inner_;
  std::map<std::string, HttpResponse> cache_;
};
`,
      },
    ],
    visibleTests: `#include "dp_test.hpp"
#include "../src/decorators.hpp"

class FlakyOrigin : public HttpHandler {
public:
  int calls = 0;
  std::string seen_auth;
  HttpResponse handle(const HttpRequest& req) override {
    calls += 1;
    auto it = req.headers.find("Authorization");
    seen_auth = it != req.headers.end() ? it->second : "";
    if (calls == 1) throw std::runtime_error("Transient");
    return {200, "ok:" + req.url};
  }
};

DP_TEST("stacks Auth, Retry, and Cache decorators dynamically") {
  auto origin = std::make_shared<FlakyOrigin>();
  auto pipeline = std::make_shared<CachingDecorator>(
    std::make_shared<RetryDecorator>(
      std::make_shared<AuthHeaderDecorator>(origin, "tok-1"),
      2
    )
  );

  HttpRequest req{"GET", "/items", {}};
  auto r1 = pipeline->handle(req);
  auto r2 = pipeline->handle(req);
  DP_EXPECT_EQ(r1.body, std::string("ok:/items"));
  DP_EXPECT_EQ(r2.body, std::string("ok:/items"));
  DP_EXPECT_EQ(origin->calls, 2);
  DP_EXPECT_EQ(origin->seen_auth, std::string("Bearer tok-1"));
}
`,
    hiddenTests: `#include "dp_test.hpp"
#include "../src/decorators.hpp"

class CountingOrigin : public HttpHandler {
public:
  int calls = 0;
  HttpResponse handle(const HttpRequest& req) override {
    calls += 1;
    if (req.url == "/fail") throw std::runtime_error("Boom");
    return {201, std::to_string(calls)};
  }
};

DP_TEST("bypasses cache on POST and validates decorator inputs") {
  auto origin = std::make_shared<CountingOrigin>();
  CachingDecorator cached(origin);
  DP_EXPECT_EQ(cached.handle({"POST", "/orders", {}}).body, std::string("1"));
  DP_EXPECT_EQ(cached.handle({"POST", "/orders", {}}).body, std::string("2"));

  RetryDecorator retried(origin, 1);
  DP_EXPECT_THROWS(retried.handle({"GET", "/fail", {}}));
  DP_EXPECT_THROWS(AuthHeaderDecorator(origin, "  ").handle({"GET", "/", {}}));
  DP_EXPECT_THROWS(RetryDecorator(origin, -1).handle({"GET", "/", {}}));
}
`,
    structuralRules: [
      {
        kind: 'abstraction-exists',
        id: 'cpp-http-handler',
        label: 'HttpHandler implemented by all 3 decorators',
        fileHint: 'src/contracts.hpp',
        requiredMethods: ['handle'],
        minImplementors: 3,
        description: 'All 3 decorators must implement HttpHandler::handle.',
      },
    ],
  },

  'facade-order-checkout': {
    expectedStructure: ['src/subsystems.hpp', 'src/checkout_facade.hpp'],
    starterFiles: [
      {
        path: 'src/subsystems.hpp',
        readOnly: true,
        content: `#pragma once
#include <cmath>
#include <map>
#include <string>

class InventorySubsystem {
public:
  void seed(const std::string& sku, int qty) { stock_[sku] = qty; }
  int available(const std::string& sku) const {
    auto it = stock_.find(sku);
    return it == stock_.end() ? 0 : it->second;
  }
  bool reserve(const std::string& sku, int qty) {
    int cur = available(sku);
    if (qty <= 0 || cur < qty) return false;
    stock_[sku] = cur - qty;
    return true;
  }
private:
  std::map<std::string, int> stock_;
};

struct QuoteBreakdown {
  double subtotal;
  double tax;
  double total;
};

class PricingSubsystem {
public:
  QuoteBreakdown calculate_total(int qty, double unit_price, double tax_rate = 0.1) const {
    double sub = std::round(qty * unit_price * 100.0) / 100.0;
    double tx = std::round(sub * tax_rate * 100.0) / 100.0;
    return {sub, tx, std::round((sub + tx) * 100.0) / 100.0};
  }
};

class InvoiceSubsystem {
public:
  std::string issue(const std::string& sku) {
    seq_ += 1;
    return "INV-" + std::to_string(seq_) + "-" + sku;
  }
private:
  int seq_ = 0;
};
`,
      },
      {
        path: 'src/checkout_facade.hpp',
        content: `#pragma once
#include "subsystems.hpp"
#include <stdexcept>

struct OrderConfirmation {
  std::string invoice_id;
  std::string sku;
  int quantity = 0;
  double subtotal = 0;
  double tax = 0;
  double total = 0;
};

class CheckoutFacade {
public:
  explicit CheckoutFacade(InventorySubsystem& inventory)
    : inventory_(inventory) {}

  OrderConfirmation place_order(const std::string& sku, int quantity, double unit_price) {
    (void)sku;
    (void)quantity;
    (void)unit_price;
    (void)inventory_;
    throw std::runtime_error("Not implemented");
  }

private:
  InventorySubsystem& inventory_;
  PricingSubsystem pricing_;
  InvoiceSubsystem invoices_;
};
`,
      },
    ],
    visibleTests: `#include "dp_test.hpp"
#include "../src/checkout_facade.hpp"

DP_TEST("orchestrates inventory, pricing, and invoicing behind place_order") {
  InventorySubsystem inv;
  inv.seed("KB-01", 5);
  CheckoutFacade facade(inv);

  auto res = facade.place_order("KB-01", 2, 50.0);
  DP_EXPECT_EQ(res.subtotal, 100.0);
  DP_EXPECT_EQ(res.tax, 10.0);
  DP_EXPECT_EQ(res.total, 110.0);
  DP_EXPECT_EQ(res.invoice_id, std::string("INV-1-KB-01"));
  DP_EXPECT_EQ(inv.available("KB-01"), 3);
}

DP_TEST("throws on insufficient inventory") {
  InventorySubsystem inv;
  inv.seed("KB-01", 1);
  CheckoutFacade facade(inv);
  DP_EXPECT_THROWS(facade.place_order("KB-01", 2, 50.0));
  DP_EXPECT_EQ(inv.available("KB-01"), 1);
}
`,
    hiddenTests: `#include "dp_test.hpp"
#include "../src/checkout_facade.hpp"

DP_TEST("rejects invalid sku, non-positive quantity, or negative price") {
  InventorySubsystem inv;
  inv.seed("ITEM", 10);
  CheckoutFacade facade(inv);
  DP_EXPECT_THROWS(facade.place_order("  ", 1, 10.0));
  DP_EXPECT_THROWS(facade.place_order("ITEM", 0, 10.0));
  DP_EXPECT_THROWS(facade.place_order("ITEM", 1, -5.0));
  DP_EXPECT_EQ(inv.available("ITEM"), 10);
}
`,
    structuralRules: [
      {
        kind: 'runtime-setter-or-collection',
        id: 'cpp-facade-place-order',
        label: 'CheckoutFacade exposes place_order',
        targetFile: 'src/checkout_facade.hpp',
        targetClassName: 'CheckoutFacade',
        methodNames: ['place_order'],
        description: 'CheckoutFacade must expose place_order().',
      },
    ],
  },

  'flyweight-token-styles': {
    expectedStructure: ['src/token_style.hpp', 'src/token_style_factory.hpp'],
    starterFiles: [
      {
        path: 'src/token_style.hpp',
        content: `#pragma once
#include <stdexcept>
#include <string>

class TokenStyle {
public:
  TokenStyle(std::string kind, std::string color, bool bold)
    : kind_(std::move(kind)), color_(std::move(color)), bold_(bold) {}

  const std::string& kind() const { return kind_; }
  const std::string& color() const { return color_; }
  bool bold() const { return bold_; }

  std::string render(const std::string& lexeme, int line, int column) const {
    (void)lexeme;
    (void)line;
    (void)column;
    throw std::runtime_error("Not implemented");
  }

private:
  std::string kind_;
  std::string color_;
  bool bold_;
};
`,
      },
      {
        path: 'src/token_style_factory.hpp',
        content: `#pragma once
#include "token_style.hpp"
#include <map>
#include <memory>

class TokenStyleFactory {
public:
  std::shared_ptr<const TokenStyle> get_style(const std::string& kind, const std::string& color, bool bold = false) {
    (void)kind;
    (void)color;
    (void)bold;
    throw std::runtime_error("Not implemented");
  }

  std::size_t pool_size() const { throw std::runtime_error("Not implemented"); }

private:
  std::map<std::string, std::shared_ptr<const TokenStyle>> pool_;
};
`,
      },
    ],
    visibleTests: `#include "dp_test.hpp"
#include "../src/token_style_factory.hpp"

DP_TEST("reuses shared immutable TokenStyle instances from pool") {
  TokenStyleFactory factory;
  auto s1 = factory.get_style("keyword", "#60a5fa", true);
  auto s2 = factory.get_style("keyword", "#60a5fa", true);
  auto s3 = factory.get_style("string", "#34d399", false);

  DP_EXPECT_EQ(s1.get(), s2.get());
  DP_EXPECT_NE(s1.get(), s3.get());
  DP_EXPECT_EQ(factory.pool_size(), static_cast<std::size_t>(2));
  DP_EXPECT_EQ(s1->render("const", 1, 1), std::string("[1:1][keyword:#60a5fa:bold] const"));
  DP_EXPECT_EQ(s3->render("hi", 2, 4), std::string("[2:4][string:#34d399] hi"));
}
`,
    hiddenTests: `#include "dp_test.hpp"
#include "../src/token_style_factory.hpp"

DP_TEST("rejects empty kind/color and non-positive coordinates") {
  TokenStyleFactory factory;
  DP_EXPECT_THROWS(factory.get_style("", "#fff"));
  DP_EXPECT_THROWS(factory.get_style("kw", "  "));
  auto style = factory.get_style("kw", "#fff");
  DP_EXPECT_THROWS(style->render("if", 0, 1));
  DP_EXPECT_THROWS(style->render("if", 1, 0));
}
`,
    structuralRules: [
      {
        kind: 'runtime-setter-or-collection',
        id: 'cpp-flyweight-pool',
        label: 'TokenStyleFactory exposes get_style and pool_size',
        targetFile: 'src/token_style_factory.hpp',
        targetClassName: 'TokenStyleFactory',
        methodNames: ['get_style', 'pool_size'],
        description: 'TokenStyleFactory must expose get_style and pool_size.',
      },
    ],
  },

  'proxy-secret-vault': {
    expectedStructure: ['src/vault.hpp', 'src/in_memory_vault.hpp', 'src/vault_proxy.hpp'],
    starterFiles: [
      {
        path: 'src/vault.hpp',
        content: `#pragma once
#include <optional>
#include <string>

enum class VaultRole { Admin, Viewer };

class SecretVault {
public:
  virtual ~SecretVault() = default;
  virtual std::optional<std::string> get_secret(const std::string& key) = 0;
  virtual void set_secret(const std::string& key, const std::string& value) = 0;
};
`,
      },
      {
        path: 'src/in_memory_vault.hpp',
        readOnly: true,
        content: `#pragma once
#include "vault.hpp"
#include <map>

class InMemoryVault : public SecretVault {
public:
  int read_count = 0;

  std::optional<std::string> get_secret(const std::string& key) override {
    read_count += 1;
    auto it = store_.find(key);
    if (it == store_.end()) return std::nullopt;
    return it->second;
  }

  void set_secret(const std::string& key, const std::string& value) override {
    store_[key] = value;
  }

private:
  std::map<std::string, std::string> store_;
};
`,
      },
      {
        path: 'src/vault_proxy.hpp',
        content: `#pragma once
#include "vault.hpp"
#include <map>
#include <stdexcept>

class SecretVaultProxy : public SecretVault {
public:
  SecretVaultProxy(SecretVault& real_vault, VaultRole role)
    : real_vault_(real_vault), role_(role) {}

  std::optional<std::string> get_secret(const std::string& key) override {
    (void)key;
    (void)real_vault_;
    (void)role_;
    throw std::runtime_error("Not implemented");
  }

  void set_secret(const std::string& key, const std::string& value) override {
    (void)key;
    (void)value;
    throw std::runtime_error("Not implemented");
  }

private:
  SecretVault& real_vault_;
  VaultRole role_;
  std::map<std::string, std::optional<std::string>> cache_;
};
`,
      },
    ],
    visibleTests: `#include "dp_test.hpp"
#include "../src/in_memory_vault.hpp"
#include "../src/vault_proxy.hpp"

DP_TEST("enforces admin/viewer permissions and caches reads") {
  InMemoryVault vault;
  SecretVaultProxy admin(vault, VaultRole::Admin);
  SecretVaultProxy viewer(vault, VaultRole::Viewer);

  admin.set_secret("public:app", "PatternForge");
  admin.set_secret("internal:key", "secret");

  DP_EXPECT_EQ(viewer.get_secret("public:app").value(), std::string("PatternForge"));
  DP_EXPECT_THROWS(viewer.get_secret("internal:key"));
  DP_EXPECT_THROWS(viewer.set_secret("public:app", "hack"));

  DP_EXPECT_EQ(admin.get_secret("public:app").value(), std::string("PatternForge"));
  DP_EXPECT_EQ(admin.get_secret("public:app").value(), std::string("PatternForge"));
  DP_EXPECT_EQ(vault.read_count, 2); // 1 from viewer, 1 from admin (cached on 2nd admin read)
}
`,
    hiddenTests: `#include "dp_test.hpp"
#include "../src/in_memory_vault.hpp"
#include "../src/vault_proxy.hpp"

DP_TEST("invalidates cache on write and rejects blank keys") {
  InMemoryVault vault;
  SecretVaultProxy admin(vault, VaultRole::Admin);
  admin.set_secret("k", "v1");
  DP_EXPECT_EQ(admin.get_secret("k").value(), std::string("v1"));
  admin.set_secret("k", "v2");
  DP_EXPECT_EQ(admin.get_secret("k").value(), std::string("v2"));
  DP_EXPECT_THROWS(admin.get_secret("  "));
  DP_EXPECT_THROWS(admin.set_secret("", "x"));
}
`,
    structuralRules: [
      {
        kind: 'abstraction-exists',
        id: 'cpp-vault-subject',
        label: 'SecretVault subject implemented by InMemoryVault and SecretVaultProxy',
        fileHint: 'src/vault.hpp',
        requiredMethods: ['get_secret', 'set_secret'],
        minImplementors: 2,
        description: 'SecretVault must be implemented by InMemoryVault and SecretVaultProxy.',
      },
      {
        kind: 'no-concrete-coupling',
        id: 'cpp-proxy-decoupled',
        label: 'SecretVaultProxy depends on SecretVault interface only',
        sourceFile: 'src/vault_proxy.hpp',
        forbiddenConcreteIdentifiers: ['InMemoryVault'],
        description: 'SecretVaultProxy must depend only on SecretVault.',
      },
    ],
  },
};
