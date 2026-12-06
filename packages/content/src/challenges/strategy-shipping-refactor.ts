import type { ChallengeDefinition } from '@dp/shared';

export const STRATEGY_SHIPPING_REFACTOR_CHALLENGE: ChallengeDefinition = {
  id: 'strategy-shipping-refactor',
  title: 'Refactor Legacy Shipping Calculator',
  patternId: 'strategy',
  category: 'behavioral',
  difficulty: 'advanced',
  mode: 'refactor',
  summary:
    'Refactor a tightly-coupled, switch-heavy legacy ShippingCalculator into an extensible Strategy architecture while preserving all existing pricing behavior.',
  description: `You inherited \`ShippingCalculator\`—a monolithic class containing hardcoded \`switch\` logic for \`standard\`, \`express\`, and \`overnight\` shipping tiers. Every time logistics adds a carrier or promo tier, engineers edit \`ShippingCalculator\` and break existing rules.

Refactor the design to use the Strategy Pattern while keeping existing pricing formulas exact and enabling callers to plug in custom shipping strategies without modifying \`ShippingCalculator\`.`,
  learningObjectives: [
    'Identify conditional algorithm branching as a code smell suitable for Strategy.',
    'Extract cohesive Strategy implementations while preserving exact observable behavior.',
    'Eliminate concrete strategy coupling and string switching inside the Context.',
  ],
  requirements: [
    'Define a `ShippingStrategy` abstraction with a carrier name accessor (`carrierName` / `carrier_name` per starter contract) and `calculate(pkg)` returning a numeric cost.',
    'Extract `StandardShipping`, `ExpressShipping`, and `OvernightShipping` preserving exact legacy pricing: standard = `5 + weightKg * 1.5`, express = `15 + weightKg * 3 + (distanceKm > 500 ? 10 : 0)`, overnight = `30 + weightKg * 5 + distanceKm * 0.05`.',
    'Refactor `ShippingCalculator` to accept a `ShippingStrategy`, support runtime replacement (`setStrategy` / `set_strategy`), validate weight `> 0` and distance `>= 0`, and delegate calculation without any `switch` or concrete carrier references.',
  ],
  constraints: [
    'Zero `switch` statements or carrier string conditionals inside `ShippingCalculator`.',
    'Preserve exact numerical pricing outputs rounded to 2 decimal places.',
    'Code must compile cleanly under strict type checking without bypassing the type system.',
  ],
  expectedStructure: [
    'src/types.ts',
    'src/shipping-strategy.ts',
    'src/strategies.ts',
    'src/shipping-calculator.ts',
    'src/index.ts',
  ],
  starterFiles: [
    {
      path: 'src/types.ts',
      readOnly: true,
      content: `export interface PackageDetails {
  readonly weightKg: number;
  readonly distanceKm: number;
}

export interface ShippingQuote {
  readonly carrier: string;
  readonly cost: number;
}
`,
    },
    {
      path: 'src/shipping-strategy.ts',
      content: `import type { PackageDetails } from './types.js';

// TODO: Define the ShippingStrategy interface
export interface ShippingStrategy {
  readonly carrierName: string;
  calculate(pkg: PackageDetails): number;
}
`,
    },
    {
      path: 'src/strategies.ts',
      content: `import type { ShippingStrategy } from './shipping-strategy.js';
import type { PackageDetails } from './types.js';

// TODO: Extract StandardShipping, ExpressShipping, and OvernightShipping classes here
export type LegacyPlaceholder = ShippingStrategy | PackageDetails;
`,
    },
    {
      path: 'src/shipping-calculator.ts',
      content: `import type { PackageDetails, ShippingQuote } from './types.js';

/**
 * LEGACY CODE TO REFACTOR:
 * This implementation relies on a brittle switch statement and cannot be extended
 * with new carriers without editing this class.
 */
export class ShippingCalculator {
  constructor(private tier: 'standard' | 'express' | 'overnight' = 'standard') {}

  setTier(tier: 'standard' | 'express' | 'overnight'): void {
    this.tier = tier;
  }

  quote(pkg: PackageDetails): ShippingQuote {
    if (!Number.isFinite(pkg.weightKg) || pkg.weightKg <= 0) {
      throw new Error('Weight must be positive');
    }
    if (!Number.isFinite(pkg.distanceKm) || pkg.distanceKm < 0) {
      throw new Error('Distance cannot be negative');
    }

    let rawCost = 0;
    switch (this.tier) {
      case 'standard':
        rawCost = 5 + pkg.weightKg * 1.5;
        break;
      case 'express':
        rawCost = 15 + pkg.weightKg * 3 + (pkg.distanceKm > 500 ? 10 : 0);
        break;
      case 'overnight':
        rawCost = 30 + pkg.weightKg * 5 + pkg.distanceKm * 0.05;
        break;
    }

    return {
      carrier: this.tier,
      cost: Number(rawCost.toFixed(2)),
    };
  }
}
`,
    },
    {
      path: 'src/index.ts',
      content: `export type { PackageDetails, ShippingQuote } from './types.js';
export type { ShippingStrategy } from './shipping-strategy.js';
export { ShippingCalculator } from './shipping-calculator.js';
`,
    },
  ],
  visibleTests: `import { describe, expect, it } from 'vitest';
import {
  ExpressShipping,
  OvernightShipping,
  ShippingCalculator,
  StandardShipping,
} from '../src/index.js';

describe('Strategy Refactor — ShippingCalculator (Visible)', () => {
  it('preserves exact pricing for standard, express, and overnight tiers', () => {
    const calc = new ShippingCalculator(new StandardShipping());
    expect(calc.quote({ weightKg: 4, distanceKm: 100 })).toEqual({ carrier: 'standard', cost: 11 });

    calc.setStrategy(new ExpressShipping());
    expect(calc.quote({ weightKg: 4, distanceKm: 600 })).toEqual({ carrier: 'express', cost: 37 });

    calc.setStrategy(new OvernightShipping());
    expect(calc.quote({ weightKg: 2, distanceKm: 200 })).toEqual({ carrier: 'overnight', cost: 50 });
  });

  it('rejects invalid weight or negative distance', () => {
    const calc = new ShippingCalculator(new StandardShipping());
    expect(() => calc.quote({ weightKg: 0, distanceKm: 10 })).toThrow();
    expect(() => calc.quote({ weightKg: 2, distanceKm: -5 })).toThrow();
  });
});
`,
  hiddenTests: `import { describe, expect, it } from 'vitest';
import { ShippingCalculator, type ShippingStrategy } from '../src/index.js';

describe('Strategy Refactor — ShippingCalculator (Hidden)', () => {
  it('supports custom shipping strategies injected at runtime', () => {
    const freight: ShippingStrategy = {
      carrierName: 'freight',
      calculate: (pkg) => 100 + pkg.weightKg * 0.8,
    };

    const calc = new ShippingCalculator(freight);
    expect(calc.quote({ weightKg: 50, distanceKm: 1200 })).toEqual({
      carrier: 'freight',
      cost: 140,
    });
  });
});
`,
  structuralRules: [
    {
      kind: 'abstraction-exists',
      id: 'shipping-strategy-abstraction',
      label: 'ShippingStrategy abstraction with >= 3 implementations',
      fileHint: 'src/shipping-strategy.ts',
      requiredMethods: ['calculate'],
      minImplementors: 3,
      description: 'ShippingStrategy must be implemented by StandardShipping, ExpressShipping, and OvernightShipping.',
    },
    {
      kind: 'no-concrete-coupling',
      id: 'calculator-decoupled',
      label: 'ShippingCalculator decoupled from concrete strategies',
      sourceFile: 'src/shipping-calculator.ts',
      forbiddenConcreteIdentifiers: ['StandardShipping', 'ExpressShipping', 'OvernightShipping'],
      description: 'ShippingCalculator must not reference concrete shipping classes.',
    },
    {
      kind: 'no-type-switching',
      id: 'no-legacy-switch',
      label: 'Legacy switch/branching removed from ShippingCalculator',
      sourceFile: 'src/shipping-calculator.ts',
      maxSwitchOrStringBranching: 0,
      description: 'Remove all switch/tier branching from ShippingCalculator.',
    },
    {
      kind: 'runtime-setter-or-collection',
      id: 'shipping-runtime-swap',
      label: 'setStrategy method exposed on ShippingCalculator',
      targetFile: 'src/shipping-calculator.ts',
      targetClassName: 'ShippingCalculator',
      methodNames: ['setStrategy'],
      description: 'ShippingCalculator must expose `setStrategy(strategy: ShippingStrategy)`.',
    },
  ],
  rubric: [
    {
      id: 'refactoring-fidelity',
      label: 'Behavior Preservation',
      description: 'All legacy pricing formulas and validation rules remain intact.',
      weight: 35,
    },
    {
      id: 'elimination-of-smell',
      label: 'Elimination of Conditional Coupling',
      description: 'All switch branching and tier strings are removed from ShippingCalculator.',
      weight: 40,
    },
    {
      id: 'exports-and-types',
      label: 'Clean Module Exports & Strict Types',
      description: 'Strategies and calculator are exported cleanly from src/index.ts.',
      weight: 25,
    },
  ],
  hints: [
    {
      level: 1,
      title: 'Move each switch case into its own Strategy class',
      content:
        'Implement `StandardShipping`, `ExpressShipping`, and `OvernightShipping` conforming to `ShippingStrategy` with carrier names `"standard"`, `"express"`, and `"overnight"`.',
    },
    {
      level: 2,
      title: 'Check public exports and context method signatures',
      content:
        'Make sure `StandardShipping`, `ExpressShipping`, and `OvernightShipping` are visible from your strategies/barrel module and update `ShippingCalculator` constructor & strategy setter to accept `ShippingStrategy`.',
    },
  ],
  completionCriteria: [
    'Visible and hidden tests pass with exact pricing parity.',
    'Legacy switch statement is completely removed from ShippingCalculator.',
  ],
  aiFocusAreas: [
    'Cleanliness of the refactoring without leaving residual tier-string unions.',
    'Shared rounding and validation responsibilities in ShippingCalculator.',
  ],
  patternComparison: {
    title: 'Evaluating Refactoring ROI',
    prompt:
      'How many shipping tiers or carrier-specific dependencies (API keys, rate tables, async quotes) justify refactoring from a `switch` statement to Strategy?',
    takeaway:
      'A 3-branch pure formula might stay a lookup map, whereas carrier strategies with distinct credentials, retries, or frequent additions clearly benefit from Strategy.',
  },
};
