import type { ChallengeDefinition } from '@dp/shared';

export const STRATEGY_PAYMENT_CHALLENGE: ChallengeDefinition = {
  id: 'strategy-payment',
  title: 'Extensible Payment Processing Engine',
  patternId: 'strategy',
  category: 'behavioral',
  difficulty: 'beginner',
  mode: 'implement',
  summary:
    'Implement the Strategy Pattern to build a decoupled payment processor supporting Credit Card, PayPal, and runtime strategy swapping.',
  description: `Design and implement an extensible payment processing engine using the Strategy Pattern.

Your system must allow a \`PaymentProcessor\` context to process payments through interchangeable payment strategies without coupling \`PaymentProcessor\` to any concrete payment provider. New payment strategies added later by callers must work seamlessly without editing \`PaymentProcessor\`.

All monetary amounts and payment payloads must be validated consistently, returning structured \`PaymentResult\` objects or throwing descriptive errors for invalid requests as specified in the requirements.`,
  learningObjectives: [
    'Define a clean Strategy interface that decouples context orchestration from concrete algorithms.',
    'Implement multiple concrete strategies conforming to the shared contract.',
    'Support runtime strategy replacement without recreating the context.',
    'Validate inputs deterministically at strategy and context boundaries without leaking concrete details.',
  ],
  requirements: [
    'Define a common `PaymentStrategy` abstraction declaring a method identifier accessor (`methodName` / `method_name` per starter contract) and a `pay(request)` operation returning a `PaymentResult`.',
    'Implement `CreditCardPayment` validating `cardNumber` / `card_number` (at least 12 digits after ignoring spaces/dashes) and `cardHolder` / `card_holder` (non-blank).',
    'Implement `PayPalPayment` validating `email` (must contain `@` and a domain containing `.`).',
    'Implement `PaymentProcessor` accepting an initial `PaymentStrategy`, supporting runtime strategy swapping (`setStrategy` / `set_strategy`) and `process(request)` returning `PaymentResult`.',
    'Validate payment amounts (`amount` must be a finite positive number `> 0`) and currency (non-empty 3-letter code, normalized to uppercase in results).',
    'Never import, include, instantiate, or branch on `CreditCardPayment` or `PayPalPayment` inside `PaymentProcessor`.',
    'Expose all public contracts matching the starter file layout for your chosen language.',
  ],
  constraints: [
    'Code must compile cleanly under strict type checking without bypassing the type system.',
    'Do not mutate the caller-supplied `PaymentRequest` input.',
    'Invalid amounts or invalid/missing strategy credentials must raise an exception/error with a clear message.',
    'All source files must remain under `src/`.',
  ],
  expectedStructure: [
    'src/types.ts',
    'src/payment-strategy.ts',
    'src/strategies/credit-card-payment.ts',
    'src/strategies/paypal-payment.ts',
    'src/payment-processor.ts',
    'src/index.ts',
  ],
  starterFiles: [
    {
      path: 'src/types.ts',
      readOnly: true,
      content: `export interface PaymentRequest {
  readonly amount: number;
  readonly currency: string;
  readonly metadata?: Readonly<Record<string, string>>;
}

export interface PaymentResult {
  readonly success: boolean;
  readonly method: string;
  readonly amount: number;
  readonly currency: string;
  readonly transactionId: string;
  readonly message: string;
}
`,
    },
    {
      path: 'src/payment-strategy.ts',
      content: `import type { PaymentRequest, PaymentResult } from './types.js';

/**
 * Define the common Strategy abstraction for payment methods.
 * Every payment strategy should expose:
 * - readonly methodName: string
 * - pay(request: PaymentRequest): PaymentResult
 */
export interface PaymentStrategy {
  // TODO: Define the PaymentStrategy contract
}
`,
    },
    {
      path: 'src/strategies/credit-card-payment.ts',
      content: `import type { PaymentStrategy } from '../payment-strategy.js';
import type { PaymentRequest, PaymentResult } from '../types.js';

export interface CreditCardConfig {
  readonly cardNumber: string;
  readonly cardHolder: string;
}

export class CreditCardPayment implements PaymentStrategy {
  // TODO: Implement CreditCardPayment
  constructor(private readonly config: CreditCardConfig) {
    void this.config;
  }

  pay(request: PaymentRequest): PaymentResult {
    void request;
    throw new Error('Not implemented');
  }
}
`,
    },
    {
      path: 'src/strategies/paypal-payment.ts',
      content: `import type { PaymentStrategy } from '../payment-strategy.js';
import type { PaymentRequest, PaymentResult } from '../types.js';

export interface PayPalConfig {
  readonly email: string;
}

export class PayPalPayment implements PaymentStrategy {
  // TODO: Implement PayPalPayment
  constructor(private readonly config: PayPalConfig) {
    void this.config;
  }

  pay(request: PaymentRequest): PaymentResult {
    void request;
    throw new Error('Not implemented');
  }
}
`,
    },
    {
      path: 'src/payment-processor.ts',
      content: `import type { PaymentStrategy } from './payment-strategy.js';
import type { PaymentRequest, PaymentResult } from './types.js';

export class PaymentProcessor {
  // TODO: Hold a PaymentStrategy reference, validate requests, and allow runtime setStrategy()
  constructor(strategy: PaymentStrategy) {
    void strategy;
  }

  setStrategy(strategy: PaymentStrategy): void {
    void strategy;
    throw new Error('Not implemented');
  }

  process(request: PaymentRequest): PaymentResult {
    void request;
    throw new Error('Not implemented');
  }
}
`,
    },
    {
      path: 'src/index.ts',
      content: `export type { PaymentRequest, PaymentResult } from './types.js';
export type { PaymentStrategy } from './payment-strategy.js';
export { CreditCardPayment } from './strategies/credit-card-payment.js';
export type { CreditCardConfig } from './strategies/credit-card-payment.js';
export { PayPalPayment } from './strategies/paypal-payment.js';
export type { PayPalConfig } from './strategies/paypal-payment.js';
export { PaymentProcessor } from './payment-processor.js';
`,
    },
  ],
  visibleTests: `import { describe, expect, it } from 'vitest';
import {
  CreditCardPayment,
  PayPalPayment,
  PaymentProcessor,
} from '../src/index.js';

describe('Strategy Pattern — PaymentProcessor (Visible)', () => {
  it('processes a valid credit card payment', () => {
    const processor = new PaymentProcessor(
      new CreditCardPayment({ cardNumber: '4111 1111 1111 4242', cardHolder: 'Ada Lovelace' }),
    );
    const result = processor.process({ amount: 120.5, currency: 'usd' });

    expect(result.success).toBe(true);
    expect(result.amount).toBe(120.5);
    expect(result.currency).toBe('USD');
    expect(result.method.toLowerCase()).toContain('credit');
    expect(result.transactionId.length).toBeGreaterThan(0);
  });

  it('processes a valid PayPal payment', () => {
    const processor = new PaymentProcessor(new PayPalPayment({ email: 'ada@example.com' }));
    const result = processor.process({ amount: 49.99, currency: 'EUR' });

    expect(result.success).toBe(true);
    expect(result.amount).toBe(49.99);
    expect(result.currency).toBe('EUR');
    expect(result.method.toLowerCase()).toContain('paypal');
  });

  it('supports switching strategies at runtime on the same processor instance', () => {
    const processor = new PaymentProcessor(
      new CreditCardPayment({ cardNumber: '4111111111114242', cardHolder: 'Grace Hopper' }),
    );

    const first = processor.process({ amount: 25, currency: 'USD' });
    processor.setStrategy(new PayPalPayment({ email: 'grace@example.com' }));
    const second = processor.process({ amount: 75, currency: 'USD' });

    expect(first.method).not.toBe(second.method);
    expect(second.amount).toBe(75);
  });

  it('rejects non-positive or non-finite payment amounts', () => {
    const processor = new PaymentProcessor(
      new CreditCardPayment({ cardNumber: '4111111111114242', cardHolder: 'Ada' }),
    );

    expect(() => processor.process({ amount: 0, currency: 'USD' })).toThrow();
    expect(() => processor.process({ amount: -10, currency: 'USD' })).toThrow();
    expect(() => processor.process({ amount: Number.NaN, currency: 'USD' })).toThrow();
  });

  it('rejects invalid credit card or PayPal credentials', () => {
    const badCard = new CreditCardPayment({ cardNumber: '1234', cardHolder: 'Ada' });
    const badPayPal = new PayPalPayment({ email: 'not-an-email' });

    expect(() => new PaymentProcessor(badCard).process({ amount: 10, currency: 'USD' })).toThrow();
    expect(() => new PaymentProcessor(badPayPal).process({ amount: 10, currency: 'USD' })).toThrow();
  });
});
`,
  hiddenTests: `import { describe, expect, it } from 'vitest';
import {
  CreditCardPayment,
  PayPalPayment,
  PaymentProcessor,
  type PaymentRequest,
  type PaymentResult,
  type PaymentStrategy,
} from '../src/index.js';

describe('Strategy Pattern — PaymentProcessor (Hidden)', () => {
  it('accepts custom third-party strategies without modifying PaymentProcessor', () => {
    const cryptoStrategy: PaymentStrategy = {
      methodName: 'crypto',
      pay(req: PaymentRequest): PaymentResult {
        return {
          success: true,
          method: 'crypto',
          amount: req.amount,
          currency: req.currency,
          transactionId: 'tx-crypto-1',
          message: 'Settled on-chain',
        };
      },
    };

    const processor = new PaymentProcessor(cryptoStrategy);
    const result = processor.process({ amount: 250, currency: 'usd' });
    expect(result.success).toBe(true);
    expect(result.method).toBe('crypto');
    expect(result.currency).toBe('USD');
  });

  it('does not mutate caller-supplied PaymentRequest objects', () => {
    const request: PaymentRequest = Object.freeze({
      amount: 42,
      currency: 'usd',
      metadata: Object.freeze({ orderId: 'ord-9' }),
    });

    const processor = new PaymentProcessor(new PayPalPayment({ email: 'user@domain.org' }));
    const result = processor.process(request);
    expect(result.currency).toBe('USD');
    expect(request.currency).toBe('usd');
  });

  it('rejects invalid currency codes and Infinity amounts', () => {
    const processor = new PaymentProcessor(
      new CreditCardPayment({ cardNumber: '4111-1111-1111-4242', cardHolder: 'Alan Turing' }),
    );

    expect(() => processor.process({ amount: Number.POSITIVE_INFINITY, currency: 'USD' })).toThrow();
    expect(() => processor.process({ amount: 15, currency: '' })).toThrow();
    expect(() => processor.process({ amount: 15, currency: 'US' })).toThrow();
  });

  it('handles blank cardHolder and malformed PayPal domains', () => {
    expect(() =>
      new PaymentProcessor(
        new CreditCardPayment({ cardNumber: '4111111111114242', cardHolder: '   ' }),
      ).process({ amount: 10, currency: 'USD' }),
    ).toThrow();

    expect(() =>
      new PaymentProcessor(new PayPalPayment({ email: 'ada@localhost' })).process({
        amount: 10,
        currency: 'USD',
      }),
    ).toThrow();
  });
});
`,
  structuralRules: [
    {
      kind: 'abstraction-exists',
      id: 'strategy-abstraction',
      label: 'PaymentStrategy abstraction defined',
      fileHint: 'src/payment-strategy.ts',
      requiredMethods: ['pay'],
      minImplementors: 2,
      description:
        'A PaymentStrategy interface/type/abstract class with `pay(...)` must exist and be implemented by at least 2 concrete strategies.',
    },
    {
      kind: 'no-concrete-coupling',
      id: 'processor-decoupled',
      label: 'PaymentProcessor decoupled from concrete strategies',
      sourceFile: 'src/payment-processor.ts',
      forbiddenConcreteIdentifiers: ['CreditCardPayment', 'PayPalPayment'],
      description:
        'PaymentProcessor must depend solely on PaymentStrategy and must never import or reference CreditCardPayment or PayPalPayment.',
    },
    {
      kind: 'no-type-switching',
      id: 'no-processor-switch',
      label: 'No conditional algorithm branching in PaymentProcessor',
      sourceFile: 'src/payment-processor.ts',
      maxSwitchOrStringBranching: 0,
      description:
        'PaymentProcessor should delegate to the strategy instead of branching on payment type strings.',
    },
    {
      kind: 'runtime-setter-or-collection',
      id: 'runtime-strategy-swap',
      label: 'Runtime strategy replacement supported',
      targetFile: 'src/payment-processor.ts',
      targetClassName: 'PaymentProcessor',
      methodNames: ['setStrategy'],
      description: 'PaymentProcessor must expose `setStrategy` to swap strategies at runtime.',
    },
  ],
  rubric: [
    {
      id: 'abstraction',
      label: 'Strategy Contract Clarity',
      description: 'PaymentStrategy cleanly expresses payment execution without leaking provider details.',
      weight: 30,
    },
    {
      id: 'decoupling',
      label: 'Context Separation & Runtime Substitutability',
      description: 'PaymentProcessor delegates to PaymentStrategy and supports runtime swapping.',
      weight: 35,
    },
    {
      id: 'validation',
      label: 'Input Validation & Safety',
      description: 'Amounts, currencies, and provider credentials are validated without mutating inputs.',
      weight: 35,
    },
  ],
  hints: [
    {
      level: 1,
      title: 'Start with the Strategy contract',
      content:
        'Check the `PaymentStrategy` starter file. Both `CreditCardPayment` and `PayPalPayment` need to present an identical interface to `PaymentProcessor`. Declare abstract/virtual method-name and `pay(request)` operations on `PaymentStrategy`.',
    },
    {
      level: 2,
      title: 'Centralize shared request validation in PaymentProcessor',
      content:
        'Validate that `amount` is finite and `> 0`, and that `currency` is a 3-letter code inside `PaymentProcessor.process()`, then pass a copied request with uppercased currency to the active strategy so individual strategies do not duplicate currency logic or mutate caller input.',
    },
    {
      level: 3,
      title: 'Validate credentials during payment execution',
      content:
        'Validate card details inside `CreditCardPayment` and email format inside `PayPalPayment` inside `pay()` (so constructing an invalid strategy and then calling `.process(...)` raises cleanly during processing tests).',
    },
  ],
  completionCriteria: [
    'All visible and hidden behavioral tests pass.',
    'Code compiles cleanly under strict type checking.',
    'All architectural validation checks pass with PaymentProcessor decoupled from concrete strategies.',
  ],
  aiFocusAreas: [
    'Whether PaymentProcessor has any hidden coupling to concrete payment types.',
    'Whether shared validation vs. strategy-specific validation boundaries are clean.',
    'Whether PaymentStrategy supports third-party strategies without awkward optional fields.',
  ],
  patternComparison: {
    title: 'When Strategy Pays Off vs. Plain Conditionals',
    prompt:
      'Imagine your app only ever supports one fixed payment gateway and will never add another. Sketch how a single `processPayment(method, req)` function with a `switch` would look, and contrast its simplicity against the 4-file Strategy structure you just built.',
    takeaway:
      'Strategy eliminates branching and unlocks runtime extensibility across multiple variants, but for a single stable branch a plain function avoids unnecessary files and indirection.',
  },
};
