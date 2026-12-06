import { describe, expect, it } from 'vitest';
import {
  ALL_CHALLENGES,
  FACTORY_METHOD_EXPORTER_CHALLENGE,
  OBSERVER_MARKET_FEED_CHALLENGE,
  STRATEGY_PAYMENT_CHALLENGE,
  STRATEGY_SHIPPING_REFACTOR_CHALLENGE,
} from '@dp/content';
import { validateArchitecture } from '../evaluation/architectural-validator.js';
import { EXTENDED_REFERENCE_SOLUTIONS } from './fixtures/extended-solutions.js';
import {
  FACTORY_METHOD_EXPORTER_SOLUTION,
  OBSERVER_MARKET_FEED_SOLUTION,
  STRATEGY_PAYMENT_SOLUTION,
  STRATEGY_SHIPPING_REFACTOR_SOLUTION,
} from './fixtures/reference-solutions.js';

describe('Layer 2: Architectural Validation', () => {
  it('accepts clean Strategy implementation', () => {
    const result = validateArchitecture(STRATEGY_PAYMENT_CHALLENGE, STRATEGY_PAYMENT_SOLUTION);
    expect(result.passed).toBe(true);
    expect(result.score).toBe(100);
  });

  it('accepts alternative structural typing implementation without explicit implements keyword', () => {
    const structuralVariant = STRATEGY_PAYMENT_SOLUTION.map((f) => {
      if (f.path === 'src/strategies/credit-card-payment.ts' || f.path === 'src/strategies/paypal-payment.ts') {
        return {
          ...f,
          content: f.content.replace('implements PaymentStrategy ', ''),
        };
      }
      return f;
    });

    const result = validateArchitecture(STRATEGY_PAYMENT_CHALLENGE, structuralVariant);
    expect(result.passed).toBe(true);
  });

  it('rejects PaymentProcessor coupled to concrete strategies and switch branching', () => {
    const coupledSolution = STRATEGY_PAYMENT_SOLUTION.map((f) => {
      if (f.path === 'src/payment-processor.ts') {
        return {
          path: f.path,
          content: `import { CreditCardPayment } from './strategies/credit-card-payment.js';
import type { PaymentStrategy } from './payment-strategy.js';
import type { PaymentRequest, PaymentResult } from './types.js';

export class PaymentProcessor {
  constructor(private strategy: PaymentStrategy) {}
  setStrategy(strategy: PaymentStrategy) { this.strategy = strategy; }
  process(request: PaymentRequest): PaymentResult {
    const kind = 'card';
    switch (kind) {
      case 'card':
        void CreditCardPayment;
        return this.strategy.pay(request);
      default:
        return this.strategy.pay(request);
    }
  }
}
`,
        };
      }
      return f;
    });

    const result = validateArchitecture(STRATEGY_PAYMENT_CHALLENGE, coupledSolution);
    expect(result.passed).toBe(false);
    const decouplingCheck = result.checks.find((c) => c.id === 'processor-decoupled');
    const switchCheck = result.checks.find((c) => c.id === 'no-processor-switch');
    expect(decouplingCheck?.passed).toBe(false);
    expect(switchCheck?.passed).toBe(false);
  });

  it('validates Observer and Factory Method reference architectures', () => {
    const observerResult = validateArchitecture(
      OBSERVER_MARKET_FEED_CHALLENGE,
      OBSERVER_MARKET_FEED_SOLUTION,
    );
    expect(observerResult.passed).toBe(true);

    const factoryResult = validateArchitecture(
      FACTORY_METHOD_EXPORTER_CHALLENGE,
      FACTORY_METHOD_EXPORTER_SOLUTION,
    );
    expect(factoryResult.passed).toBe(true);
  });

  it('flags legacy switch in shipping refactor starter and accepts refactored solution', () => {
    const starterValidation = validateArchitecture(
      STRATEGY_SHIPPING_REFACTOR_CHALLENGE,
      STRATEGY_SHIPPING_REFACTOR_CHALLENGE.starterFiles,
    );
    expect(starterValidation.passed).toBe(false);
    expect(starterValidation.checks.find((c) => c.id === 'no-legacy-switch')?.passed).toBe(false);

    const refactoredValidation = validateArchitecture(
      STRATEGY_SHIPPING_REFACTOR_CHALLENGE,
      STRATEGY_SHIPPING_REFACTOR_SOLUTION,
    );
    expect(refactoredValidation.passed).toBe(true);
    expect(refactoredValidation.score).toBe(100);
  });

  it('validates all 19 extended pattern challenge architectures cleanly', () => {
    for (const [challengeId, files] of Object.entries(EXTENDED_REFERENCE_SOLUTIONS)) {
      const challenge = ALL_CHALLENGES.find((c) => c.id === challengeId);
      expect(challenge).toBeDefined();
      const result = validateArchitecture(challenge!, files);
      expect(result.passed, `${challengeId}: ${JSON.stringify(result.checks)}`).toBe(true);
      expect(result.score).toBe(100);
    }
  }, 20_000);
});
