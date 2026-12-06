#pragma once

#include <chrono>
#include <cstdlib>
#include <exception>
#include <fstream>
#include <functional>
#include <iomanip>
#include <iostream>
#include <sstream>
#include <stdexcept>
#include <string>
#include <vector>

namespace dp_test {

struct TestCase {
  std::string name;
  std::function<void()> fn;
};

struct TestResult {
  std::string name;
  bool passed = false;
  double duration_ms = 0.0;
  std::string error_message;
};

inline std::vector<TestCase>& registry() {
  static std::vector<TestCase> cases;
  return cases;
}

struct Registrar {
  Registrar(const char* name, std::function<void()> fn) {
    registry().push_back({name, std::move(fn)});
  }
};

class AssertionFailure : public std::runtime_error {
public:
  using std::runtime_error::runtime_error;
};

inline std::string json_escape(const std::string& input) {
  std::ostringstream out;
  for (unsigned char c : input) {
    switch (c) {
      case '"': out << "\\\""; break;
      case '\\': out << "\\\\"; break;
      case '\b': out << "\\b"; break;
      case '\f': out << "\\f"; break;
      case '\n': out << "\\n"; break;
      case '\r': out << "\\r"; break;
      case '\t': out << "\\t"; break;
      default:
        if (c < 0x20) {
          out << "\\u00" << std::hex << std::setw(2) << std::setfill('0') << static_cast<int>(c)
              << std::dec;
        } else {
          out << static_cast<char>(c);
        }
    }
  }
  return out.str();
}

template <typename A, typename B>
inline void expect_eq(const A& a, const B& b, const char* expr_a, const char* expr_b, int line) {
  if (!(a == b)) {
    std::ostringstream msg;
    msg << "Expected " << expr_a << " == " << expr_b << " (line " << line << ")";
    throw AssertionFailure(msg.str());
  }
}

template <typename A, typename B>
inline void expect_ne(const A& a, const B& b, const char* expr_a, const char* expr_b, int line) {
  if (!(a != b)) {
    std::ostringstream msg;
    msg << "Expected " << expr_a << " != " << expr_b << " (line " << line << ")";
    throw AssertionFailure(msg.str());
  }
}

inline void expect_true(bool cond, const char* expr, int line) {
  if (!cond) {
    std::ostringstream msg;
    msg << "Expected true: " << expr << " (line " << line << ")";
    throw AssertionFailure(msg.str());
  }
}

inline void expect_false(bool cond, const char* expr, int line) {
  if (cond) {
    std::ostringstream msg;
    msg << "Expected false: " << expr << " (line " << line << ")";
    throw AssertionFailure(msg.str());
  }
}

inline int run_all_tests() {
  std::vector<TestResult> results;
  int passed = 0;
  int failed = 0;

  for (const auto& tc : registry()) {
    auto t0 = std::chrono::steady_clock::now();
    TestResult res;
    res.name = tc.name;
    try {
      tc.fn();
      res.passed = true;
      passed += 1;
    } catch (const std::exception& ex) {
      res.passed = false;
      res.error_message = ex.what();
      failed += 1;
    } catch (...) {
      res.passed = false;
      res.error_message = "Unknown non-std exception thrown";
      failed += 1;
    }
    auto t1 = std::chrono::steady_clock::now();
    res.duration_ms = std::chrono::duration<double, std::milli>(t1 - t0).count();
    results.push_back(std::move(res));
  }

  const char* report_env = std::getenv("DP_REPORT_FILE");
  std::string report_path = report_env ? report_env : "/tmp/cpp-report.json";
  std::ofstream out(report_path, std::ios::trunc);
  if (out.is_open()) {
    out << "{\n";
    out << "  \"total\": " << results.size() << ",\n";
    out << "  \"passed\": " << passed << ",\n";
    out << "  \"failed\": " << failed << ",\n";
    out << "  \"tests\": [\n";
    for (std::size_t i = 0; i < results.size(); ++i) {
      const auto& r = results[i];
      out << "    {\"name\": \"" << json_escape(r.name) << "\", "
          << "\"status\": \"" << (r.passed ? "passed" : "failed") << "\", "
          << "\"durationMs\": " << r.duration_ms;
      if (!r.passed) {
        out << ", \"errorMessage\": \"" << json_escape(r.error_message) << "\"";
      }
      out << "}";
      if (i + 1 < results.size()) out << ",";
      out << "\n";
    }
    out << "  ]\n";
    out << "}\n";
  }

  return failed == 0 ? 0 : 1;
}

} // namespace dp_test

#define DP_CONCAT_INNER(a, b) a##b
#define DP_CONCAT(a, b) DP_CONCAT_INNER(a, b)

#define DP_TEST(name)                                                              \
  static void DP_CONCAT(dp_test_fn_, __LINE__)();                                  \
  static ::dp_test::Registrar DP_CONCAT(dp_test_reg_, __LINE__)(                   \
      name, &DP_CONCAT(dp_test_fn_, __LINE__));                                    \
  static void DP_CONCAT(dp_test_fn_, __LINE__)()

#define DP_EXPECT_EQ(a, b) ::dp_test::expect_eq((a), (b), #a, #b, __LINE__)
#define DP_EXPECT_NE(a, b) ::dp_test::expect_ne((a), (b), #a, #b, __LINE__)
#define DP_EXPECT_TRUE(cond) ::dp_test::expect_true(static_cast<bool>(cond), #cond, __LINE__)
#define DP_EXPECT_FALSE(cond) ::dp_test::expect_false(static_cast<bool>(cond), #cond, __LINE__)

#define DP_EXPECT_THROWS(stmt)                                                     \
  do {                                                                             \
    bool dp_threw_ = false;                                                        \
    try {                                                                          \
      stmt;                                                                        \
    } catch (...) {                                                                \
      dp_threw_ = true;                                                            \
    }                                                                              \
    if (!dp_threw_) {                                                              \
      throw ::dp_test::AssertionFailure(                                           \
          std::string("Expected exception from: ") + #stmt);                       \
    }                                                                              \
  } while (false)

int main() {
  return ::dp_test::run_all_tests();
}
