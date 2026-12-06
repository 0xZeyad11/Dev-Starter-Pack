import type { ChallengeDefinition } from '@dp/shared';

export const OBSERVER_MARKET_FEED_CHALLENGE: ChallengeDefinition = {
  id: 'observer-market-feed',
  title: 'Fault-Tolerant Market Ticker Feed',
  patternId: 'observer',
  category: 'behavioral',
  difficulty: 'intermediate',
  mode: 'implement',
  summary:
    'Apply the Observer Pattern to build a real-time market price feed with deduplicated subscriptions, safe unsubscribing, and observer error isolation.',
  description: `You are building the market data fan-out engine for a trading desk. Multiple independent subscribers (price alert monitors, audit loggers, risk engines) need to receive \`PriceTick\` updates whenever \`MarketFeed\` publishes a new quote.

In production, a misbehaving or failing observer must NEVER crash \`MarketFeed\` or starve downstream observers of critical ticks. Observers may also unsubscribe dynamically—even while notifications are in flight.`,
  learningObjectives: [
    'Separate Subject and Observer roles behind clean abstract interfaces.',
    'Manage subscriber lifecycles safely (deduplication, unsubscribe, snapshot iteration).',
    'Isolate subscriber exceptions so one failing observer does not break broadcast delivery.',
  ],
  requirements: [
    'Define `MarketObserver` (`onTick` / `on_tick` per starter contract) and `MarketSubject` (`subscribe`, `unsubscribe`, `publish`) in the contracts module.',
    'Implement `MarketFeed` depending exclusively on the `MarketObserver` abstraction.',
    'Prevent duplicate registrations when the same observer instance subscribes twice.',
    'Validate `PriceTick` on `publish`: symbol must be non-empty and price must be finite and `> 0`.',
    'Isolate observer errors during `publish()`: record `delivered`, `failed`, and `errors` in the returned `PublishReport` while still notifying all remaining observers.',
    'Implement `PriceAlertObserver` triggering alerts when a watched symbol meets or exceeds a threshold.',
    'Implement `AuditLogObserver` recording all received ticks in chronological order.',
  ],
  constraints: [
    'MarketFeed must never import, include, or reference concrete observer classes.',
    'Code must compile cleanly under strict type checking without bypassing the type system.',
    'All source files must stay under `src/`.',
  ],
  expectedStructure: [
    'src/types.ts',
    'src/contracts.ts',
    'src/market-feed.ts',
    'src/observers/price-alert-observer.ts',
    'src/observers/audit-log-observer.ts',
    'src/index.ts',
  ],
  starterFiles: [
    {
      path: 'src/types.ts',
      readOnly: true,
      content: `export interface PriceTick {
  readonly symbol: string;
  readonly price: number;
  readonly timestamp: number;
}

export interface PublishReport {
  readonly delivered: number;
  readonly failed: number;
  readonly errors: readonly string[];
}
`,
    },
    {
      path: 'src/contracts.ts',
      content: `import type { PriceTick, PublishReport } from './types.js';

export interface MarketObserver {
  // TODO: Define onTick(tick: PriceTick): void
}

export interface MarketSubject {
  // TODO: Define subscribe, unsubscribe, and publish
  publish(tick: PriceTick): PublishReport;
}
`,
    },
    {
      path: 'src/market-feed.ts',
      content: `import type { MarketObserver, MarketSubject } from './contracts.js';
import type { PriceTick, PublishReport } from './types.js';

export class MarketFeed implements MarketSubject {
  // TODO: Maintain unique observers, validate ticks, and isolate observer errors on publish
  subscribe(observer: MarketObserver): void {
    void observer;
    throw new Error('Not implemented');
  }

  unsubscribe(observer: MarketObserver): void {
    void observer;
    throw new Error('Not implemented');
  }

  publish(tick: PriceTick): PublishReport {
    void tick;
    throw new Error('Not implemented');
  }
}
`,
    },
    {
      path: 'src/observers/price-alert-observer.ts',
      content: `import type { MarketObserver } from '../contracts.js';
import type { PriceTick } from '../types.js';

export class PriceAlertObserver implements MarketObserver {
  // TODO: Record alerts when tick.symbol matches (case-insensitive or exact) and tick.price >= threshold
  constructor(
    private readonly symbol: string,
    private readonly threshold: number,
  ) {
    void this.symbol;
    void this.threshold;
  }

  getAlerts(): readonly PriceTick[] {
    throw new Error('Not implemented');
  }

  onTick(tick: PriceTick): void {
    void tick;
    throw new Error('Not implemented');
  }
}
`,
    },
    {
      path: 'src/observers/audit-log-observer.ts',
      content: `import type { MarketObserver } from '../contracts.js';
import type { PriceTick } from '../types.js';

export class AuditLogObserver implements MarketObserver {
  // TODO: Record all received ticks and expose getEntries()
  getEntries(): readonly PriceTick[] {
    throw new Error('Not implemented');
  }

  onTick(tick: PriceTick): void {
    void tick;
    throw new Error('Not implemented');
  }
}
`,
    },
    {
      path: 'src/index.ts',
      content: `export type { PriceTick, PublishReport } from './types.js';
export type { MarketObserver, MarketSubject } from './contracts.js';
export { MarketFeed } from './market-feed.js';
export { PriceAlertObserver } from './observers/price-alert-observer.js';
export { AuditLogObserver } from './observers/audit-log-observer.js';
`,
    },
  ],
  visibleTests: `import { describe, expect, it } from 'vitest';
import {
  AuditLogObserver,
  MarketFeed,
  PriceAlertObserver,
  type MarketObserver,
} from '../src/index.js';

describe('Observer Pattern — MarketFeed (Visible)', () => {
  it('notifies subscribed observers and filters price alerts accurately', () => {
    const feed = new MarketFeed();
    const alerts = new PriceAlertObserver('AAPL', 200);
    const audit = new AuditLogObserver();

    feed.subscribe(alerts);
    feed.subscribe(audit);

    feed.publish({ symbol: 'AAPL', price: 195, timestamp: 1 });
    feed.publish({ symbol: 'AAPL', price: 205, timestamp: 2 });
    feed.publish({ symbol: 'MSFT', price: 420, timestamp: 3 });

    expect(audit.getEntries()).toHaveLength(3);
    expect(alerts.getAlerts()).toHaveLength(1);
    expect(alerts.getAlerts()[0]?.price).toBe(205);
  });

  it('deduplicates identical observer subscriptions and supports unsubscribe', () => {
    const feed = new MarketFeed();
    const audit = new AuditLogObserver();

    feed.subscribe(audit);
    feed.subscribe(audit);
    feed.publish({ symbol: 'NVDA', price: 120, timestamp: 1 });
    expect(audit.getEntries()).toHaveLength(1);

    feed.unsubscribe(audit);
    feed.publish({ symbol: 'NVDA', price: 125, timestamp: 2 });
    expect(audit.getEntries()).toHaveLength(1);
  });

  it('isolates failing observers so remaining observers still receive ticks', () => {
    const feed = new MarketFeed();
    const faulty: MarketObserver = {
      onTick() {
        throw new Error('Downstream sink crashed');
      },
    };
    const audit = new AuditLogObserver();

    feed.subscribe(faulty);
    feed.subscribe(audit);

    const report = feed.publish({ symbol: 'BTC', price: 90000, timestamp: 10 });
    expect(report.delivered).toBe(1);
    expect(report.failed).toBe(1);
    expect(report.errors[0]).toContain('Downstream sink crashed');
    expect(audit.getEntries()).toHaveLength(1);
  });
});
`,
  hiddenTests: `import { describe, expect, it } from 'vitest';
import { MarketFeed, type MarketObserver, type PriceTick } from '../src/index.js';

describe('Observer Pattern — MarketFeed (Hidden)', () => {
  it('rejects invalid ticks without notifying observers', () => {
    const feed = new MarketFeed();
    const seen: PriceTick[] = [];
    feed.subscribe({ onTick: (t) => seen.push(t) });

    expect(() => feed.publish({ symbol: '', price: 10, timestamp: 1 })).toThrow();
    expect(() => feed.publish({ symbol: 'AAPL', price: -1, timestamp: 1 })).toThrow();
    expect(() => feed.publish({ symbol: 'AAPL', price: Number.NaN, timestamp: 1 })).toThrow();
    expect(seen).toHaveLength(0);
  });

  it('handles self-unsubscribing observers safely during iteration', () => {
    const feed = new MarketFeed();
    const calls: string[] = [];

    const oneShot: MarketObserver = {
      onTick() {
        calls.push('oneShot');
        feed.unsubscribe(oneShot);
      },
    };
    const steady: MarketObserver = {
      onTick() {
        calls.push('steady');
      },
    };

    feed.subscribe(oneShot);
    feed.subscribe(steady);

    feed.publish({ symbol: 'ETH', price: 3000, timestamp: 1 });
    feed.publish({ symbol: 'ETH', price: 3100, timestamp: 2 });

    expect(calls).toEqual(['oneShot', 'steady', 'steady']);
  });
});
`,
  structuralRules: [
    {
      kind: 'abstraction-exists',
      id: 'observer-abstraction',
      label: 'MarketObserver abstraction defined',
      fileHint: 'src/contracts.ts',
      requiredMethods: ['onTick'],
      minImplementors: 2,
      description: 'MarketObserver interface with `onTick` must be defined and implemented by >= 2 observers.',
    },
    {
      kind: 'no-concrete-coupling',
      id: 'feed-decoupled',
      label: 'MarketFeed decoupled from concrete observers',
      sourceFile: 'src/market-feed.ts',
      forbiddenConcreteIdentifiers: ['PriceAlertObserver', 'AuditLogObserver'],
      description: 'MarketFeed must never import or reference concrete observer implementations.',
    },
    {
      kind: 'runtime-setter-or-collection',
      id: 'feed-subscription-api',
      label: 'Subscribe and unsubscribe API present on MarketFeed',
      targetFile: 'src/market-feed.ts',
      targetClassName: 'MarketFeed',
      methodNames: ['subscribe', 'unsubscribe'],
      description: 'MarketFeed must expose `subscribe` and `unsubscribe` methods.',
    },
  ],
  rubric: [
    {
      id: 'decoupling',
      label: 'Subject/Observer Separation',
      description: 'MarketFeed depends only on MarketObserver and supports arbitrary subscribers.',
      weight: 35,
    },
    {
      id: 'lifecycle',
      label: 'Subscription Safety',
      description: 'Deduplication, safe unsubscription, and snapshot iteration work properly.',
      weight: 35,
    },
    {
      id: 'fault-isolation',
      label: 'Observer Error Isolation',
      description: 'Failing observers are captured in PublishReport without blocking healthy observers.',
      weight: 30,
    },
  ],
  hints: [
    {
      level: 1,
      title: 'Deduplicate registered observers',
      content:
        'Track subscribers using a deduplicated collection (or check for an existing reference before appending) so subscribing the same observer twice does not deliver duplicate ticks, and `unsubscribe()` cleanly removes it.',
    },
    {
      level: 2,
      title: 'Iterate over a snapshot and wrap each call in try/catch',
      content:
        'In `publish()`, validate the tick first, then iterate over a snapshot copy of the current observer list inside a `try/catch` per observer so dynamic unsubscribes or exceptions never disrupt delivery to remaining subscribers.',
    },
  ],
  completionCriteria: [
    'All visible and hidden behavioral tests pass.',
    'Code compiles cleanly under strict type checking.',
    'MarketFeed passes structural decoupling checks.',
  ],
  aiFocusAreas: [
    'Safe iteration during dynamic unsubscribe.',
    'Error isolation completeness and boundary validation.',
    'Encapsulation and safety of returned observer log/alert collections.',
  ],
  patternComparison: {
    title: 'Observer Broadcast vs. Direct Dependency Calls',
    prompt:
      'Compare using the Observer Pattern (`MarketFeed` + `MarketObserver`) against having `MarketFeed` accept fixed alert-service and audit-logger constructor dependencies and calling both directly.',
    takeaway:
      'Direct dependency injection is simpler when consumers are fixed at startup; Observer shines when subscribers attach and detach dynamically at runtime.',
  },
};
