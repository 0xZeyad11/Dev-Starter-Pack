import type { ChallengeDefinition } from '@dp/shared';

export const STRUCTURAL_CHALLENGES: ChallengeDefinition[] = [
  {
    id: 'adapter-telemetry',
    title: 'Legacy Telemetry SDK Adapter',
    patternId: 'adapter',
    category: 'structural',
    difficulty: 'beginner',
    mode: 'implement',
    summary:
      'Implement the Object Adapter Pattern to bridge an incompatible LegacyMetricsSdk behind the clean TelemetryClient interface expected by AnalyticsService.',
    description: `Your core domain \`AnalyticsService\` reports structured events using \`TelemetryClient.track(event, tags)\`. However, the legacy vendor library \`LegacyMetricsSdk\` (read-only) only exposes \`recordRawMetric(metricName, serializedTags)\` accepting \`"key=value,..."\` sorted strings.

Build \`LegacyTelemetryAdapter\` implementing \`TelemetryClient\` so \`AnalyticsService\` works without ever importing \`LegacyMetricsSdk\`.`,
    learningObjectives: [
      'Translate an incompatible third-party interface into a clean domain Target interface.',
      'Keep vendor SDK details isolated inside the Adapter anti-corruption layer.',
    ],
    requirements: [
      'Define `TelemetryClient` declaring a `track(event, tags)` operation accepting an event name and key-value metric tags.',
      'Leave the read-only `LegacyMetricsSdk` adapter target untouched.',
      'Implement `LegacyTelemetryAdapter` wrapping `LegacyMetricsSdk` and converting metric tags into key-sorted `"k=v,..."` serialized strings.',
      'Implement `AnalyticsService` accepting `TelemetryClient` and exposing `recordCheckout` / `record_checkout`.',
      'Validate non-empty `event` names inside `LegacyTelemetryAdapter`.',
    ],
    constraints: [
      '`AnalyticsService` must never import, include, or reference `LegacyMetricsSdk` or `LegacyTelemetryAdapter`.',
      'Code must compile cleanly under strict type checking without bypassing the type system.',
    ],
    expectedStructure: [
      'src/telemetry-client.ts',
      'src/legacy-sdk.ts',
      'src/legacy-adapter.ts',
      'src/analytics-service.ts',
      'src/index.ts',
    ],
    starterFiles: [
      {
        path: 'src/legacy-sdk.ts',
        readOnly: true,
        content: `export interface RawMetricEntry {
  readonly metricName: string;
  readonly serializedTags: string;
}

/** Third-party legacy SDK that cannot be modified. */
export class LegacyMetricsSdk {
  private readonly entries: RawMetricEntry[] = [];

  recordRawMetric(metricName: string, serializedTags: string): void {
    this.entries.push({ metricName, serializedTags });
  }

  getRecordedMetrics(): readonly RawMetricEntry[] {
    return [...this.entries];
  }
}
`,
      },
      {
        path: 'src/telemetry-client.ts',
        content: `export interface TelemetryClient {
  // TODO: Declare track(event: string, tags: Readonly<Record<string, string | number>>): void
}
`,
      },
      {
        path: 'src/legacy-adapter.ts',
        content: `import type { LegacyMetricsSdk } from './legacy-sdk.js';
import type { TelemetryClient } from './telemetry-client.js';

export class LegacyTelemetryAdapter implements TelemetryClient {
  constructor(private readonly sdk: LegacyMetricsSdk) {
    void this.sdk;
  }

  track(event: string, tags: Readonly<Record<string, string | number>>): void {
    void event;
    void tags;
    throw new Error('Not implemented');
  }
}
`,
      },
      {
        path: 'src/analytics-service.ts',
        content: `import type { TelemetryClient } from './telemetry-client.js';

export class AnalyticsService {
  constructor(private readonly client: TelemetryClient) {
    void this.client;
  }

  recordCheckout(orderId: string, totalCents: number): void {
    void orderId;
    void totalCents;
    throw new Error('Not implemented');
  }
}
`,
      },
      {
        path: 'src/index.ts',
        content: `export type { TelemetryClient } from './telemetry-client.js';
export { LegacyMetricsSdk } from './legacy-sdk.js';
export type { RawMetricEntry } from './legacy-sdk.js';
export { LegacyTelemetryAdapter } from './legacy-adapter.js';
export { AnalyticsService } from './analytics-service.js';
`,
      },
    ],
    visibleTests: `import { describe, expect, it } from 'vitest';
import {
  AnalyticsService,
  LegacyMetricsSdk,
  LegacyTelemetryAdapter,
} from '../src/index.js';

describe('Adapter Pattern — LegacyTelemetryAdapter (Visible)', () => {
  it('translates AnalyticsService domain calls to LegacyMetricsSdk format', () => {
    const sdk = new LegacyMetricsSdk();
    const adapter = new LegacyTelemetryAdapter(sdk);
    const analytics = new AnalyticsService(adapter);

    analytics.recordCheckout('ord-42', 1999);

    const recorded = sdk.getRecordedMetrics();
    expect(recorded).toHaveLength(1);
    expect(recorded[0]?.metricName).toBe('checkout.completed');
    expect(recorded[0]?.serializedTags).toContain('orderId=ord-42');
    expect(recorded[0]?.serializedTags).toContain('totalCents=1999');
  });

  it('sorts tag keys deterministically in serialized output', () => {
    const sdk = new LegacyMetricsSdk();
    const adapter = new LegacyTelemetryAdapter(sdk);
    adapter.track('page.view', { z: '1', a: 2 });

    expect(sdk.getRecordedMetrics()[0]).toEqual({
      metricName: 'page.view',
      serializedTags: 'a=2,z=1',
    });
  });
});
`,
    hiddenTests: `import { describe, expect, it } from 'vitest';
import {
  AnalyticsService,
  LegacyMetricsSdk,
  LegacyTelemetryAdapter,
  type TelemetryClient,
} from '../src/index.js';

describe('Adapter Pattern — LegacyTelemetryAdapter (Hidden)', () => {
  it('rejects empty event names and empty orderId', () => {
    const sdk = new LegacyMetricsSdk();
    const adapter = new LegacyTelemetryAdapter(sdk);
    expect(() => adapter.track('  ', { k: 'v' })).toThrow();

    const service = new AnalyticsService(adapter);
    expect(() => service.recordCheckout('', 100)).toThrow();
    expect(() => service.recordCheckout('ord-1', -5)).toThrow();
  });

  it('allows AnalyticsService to work with any TelemetryClient implementation', () => {
    const calls: string[] = [];
    const fakeClient: TelemetryClient = {
      track(event, tags) {
        calls.push(\`\${event}:\${tags.orderId}\`);
      },
    };
    new AnalyticsService(fakeClient).recordCheckout('ord-7', 500);
    expect(calls).toEqual(['checkout.completed:ord-7']);
  });
});
`,
    structuralRules: [
      {
        kind: 'abstraction-exists',
        id: 'telemetry-target',
        label: 'TelemetryClient target interface defined',
        fileHint: 'src/telemetry-client.ts',
        requiredMethods: ['track'],
        minImplementors: 1,
        description: 'TelemetryClient interface with track() must be implemented by LegacyTelemetryAdapter.',
      },
      {
        kind: 'no-concrete-coupling',
        id: 'analytics-decoupled',
        label: 'AnalyticsService decoupled from LegacyMetricsSdk',
        sourceFile: 'src/analytics-service.ts',
        forbiddenConcreteIdentifiers: ['LegacyMetricsSdk', 'LegacyTelemetryAdapter'],
        description: 'AnalyticsService must depend only on TelemetryClient.',
      },
    ],
    rubric: [
      { id: 'translation', label: 'Interface Translation Accuracy', description: 'Adapter cleanly converts structured tags to deterministic sorted strings.', weight: 50 },
      { id: 'isolation', label: 'Anti-Corruption Boundary', description: 'AnalyticsService stays completely unaware of LegacyMetricsSdk.', weight: 50 },
    ],
    hints: [
      { level: 1, title: 'Sort tag entries by key', content: 'In `LegacyTelemetryAdapter.track()`, sort tag entries lexicographically by key, format each pair as `"<key>=<value>"`, and join with commas (`","`).' },
      { level: 2, title: 'Emit checkout.completed from AnalyticsService', content: 'Validate non-empty `orderId` and `totalCents >= 0`, then invoke `client.track("checkout.completed", ...)` with `orderId` and `totalCents`.' },
    ],
    completionCriteria: ['Visible and hidden tests pass.', 'AnalyticsService has zero references to LegacyMetricsSdk.'],
    aiFocusAreas: ['Separation between domain port and vendor adapter.', 'Object Adapter composition vs Class Adapter inheritance.'],
    patternComparison: {
      title: 'Adapter vs. Direct Wrapper Function',
      prompt: 'When does implementing a `TelemetryClient` Adapter class beat exporting a helper function `sendLegacyMetric(sdk, event, tags)`?',
      takeaway: 'An Adapter class implementing a domain interface allows `AnalyticsService` to swap vendors or inject test doubles cleanly.',
    },
  },
  {
    id: 'bridge-alert-channels',
    title: 'Orthogonal Alert & Delivery Channel Bridge',
    patternId: 'bridge',
    category: 'structural',
    difficulty: 'intermediate',
    mode: 'implement',
    summary:
      'Apply the Bridge Pattern to separate Alert abstractions (SecurityAlert, BillingAlert) from DeliveryChannel implementations (EmailChannel, SlackChannel).',
    description: `Your notification engine varies along two orthogonal axes:
1. **Alert types**: \`SecurityAlert\` (uppercase urgent formatting) and \`BillingAlert\` (invoice prefix formatting).
2. **Delivery channels**: \`EmailChannel\` and \`SlackChannel\`.

Avoid M×N subclass explosion (\`SecurityEmailAlert\`, \`SecuritySlackAlert\`, ...) by bridging the \`Alert\` abstraction to a \`DeliveryChannel\` implementor.`,
    learningObjectives: [
      'Separate two independent dimensions of variation using composition over inheritance.',
      'Enable adding new Alert subclasses or new DeliveryChannel implementations independently.',
    ],
    requirements: [
      'Define `DeliveryChannel` with `send(title, body)` returning a formatted delivery string.',
      'Implement `EmailChannel` (returns `"[EMAIL] <title>: <body>"`) and `SlackChannel` (returns `"[SLACK] *<title>* - <body>"`).',
      'Implement abstract `Alert` holding a protected `DeliveryChannel` reference and declaring abstract `dispatch(message)`.',
      'Implement `SecurityAlert` (`title = "SECURITY"`, uppercases non-empty message) and `BillingAlert` (`title = "BILLING"`, preserves trimmed message).',
    ],
    constraints: [
      '`Alert` and concrete alert classes must never import, include, or reference `EmailChannel` or `SlackChannel`.',
      'Reject empty/whitespace-only alert messages.',
    ],
    expectedStructure: ['src/channel.ts', 'src/channels.ts', 'src/alert.ts', 'src/alerts.ts', 'src/index.ts'],
    starterFiles: [
      {
        path: 'src/channel.ts',
        content: `export interface DeliveryChannel {
  // TODO: Declare send(title: string, body: string): string
}
`,
      },
      {
        path: 'src/channels.ts',
        content: `import type { DeliveryChannel } from './channel.js';

// TODO: Implement EmailChannel and SlackChannel
export class EmailChannel implements DeliveryChannel {
  send(title: string, body: string): string {
    void title;
    void body;
    throw new Error('Not implemented');
  }
}

export class SlackChannel implements DeliveryChannel {
  send(title: string, body: string): string {
    void title;
    void body;
    throw new Error('Not implemented');
  }
}
`,
      },
      {
        path: 'src/alert.ts',
        content: `import type { DeliveryChannel } from './channel.js';

export abstract class Alert {
  constructor(protected readonly channel: DeliveryChannel) {}
  abstract dispatch(message: string): string;
}
`,
      },
      {
        path: 'src/alerts.ts',
        content: `import { Alert } from './alert.js';

// TODO: Implement SecurityAlert and BillingAlert extending Alert
export class SecurityAlert extends Alert {
  dispatch(message: string): string {
    void message;
    throw new Error('Not implemented');
  }
}

export class BillingAlert extends Alert {
  dispatch(message: string): string {
    void message;
    throw new Error('Not implemented');
  }
}
`,
      },
      {
        path: 'src/index.ts',
        content: `export type { DeliveryChannel } from './channel.js';
export { EmailChannel, SlackChannel } from './channels.js';
export { Alert } from './alert.js';
export { SecurityAlert, BillingAlert } from './alerts.js';
`,
      },
    ],
    visibleTests: `import { describe, expect, it } from 'vitest';
import {
  BillingAlert,
  EmailChannel,
  SecurityAlert,
  SlackChannel,
} from '../src/index.js';

describe('Bridge Pattern — Alert & DeliveryChannel (Visible)', () => {
  it('combines SecurityAlert with SlackChannel and EmailChannel independently', () => {
    const slackSec = new SecurityAlert(new SlackChannel());
    expect(slackSec.dispatch('intrusion detected')).toBe('[SLACK] *SECURITY* - INTRUSION DETECTED');

    const emailSec = new SecurityAlert(new EmailChannel());
    expect(emailSec.dispatch('key rotated')).toBe('[EMAIL] SECURITY: KEY ROTATED');
  });

  it('combines BillingAlert with EmailChannel and SlackChannel', () => {
    const emailBill = new BillingAlert(new EmailChannel());
    expect(emailBill.dispatch('  Invoice #9 due  ')).toBe('[EMAIL] BILLING: Invoice #9 due');
  });
});
`,
    hiddenTests: `import { describe, expect, it } from 'vitest';
import { Alert, SecurityAlert, type DeliveryChannel } from '../src/index.js';

describe('Bridge Pattern — Alert & DeliveryChannel (Hidden)', () => {
  it('supports new Alert subclasses and new DeliveryChannel implementations independently', () => {
    const pagerChannel: DeliveryChannel = {
      send: (t, b) => \`PAGER:\${t}=\${b}\`,
    };
    class OpsAlert extends Alert {
      dispatch(msg: string): string {
        return this.channel.send('OPS', msg);
      }
    }
    expect(new OpsAlert(pagerChannel).dispatch('cpu high')).toBe('PAGER:OPS=cpu high');
  });

  it('rejects empty messages', () => {
    const sec = new SecurityAlert({ send: () => '' });
    expect(() => sec.dispatch('   ')).toThrow();
  });
});
`,
    structuralRules: [
      {
        kind: 'abstraction-exists',
        id: 'channel-implementor',
        label: 'DeliveryChannel implementor interface defined',
        fileHint: 'src/channel.ts',
        requiredMethods: ['send'],
        minImplementors: 2,
        description: 'DeliveryChannel must be implemented by EmailChannel and SlackChannel.',
      },
      {
        kind: 'no-concrete-coupling',
        id: 'alerts-decoupled',
        label: 'Alerts decoupled from concrete channels',
        sourceFile: 'src/alerts.ts',
        forbiddenConcreteIdentifiers: ['EmailChannel', 'SlackChannel'],
        description: 'Alert subclasses must depend only on DeliveryChannel.',
      },
    ],
    rubric: [
      { id: 'bridge', label: 'Orthogonal Separation', description: 'Alert hierarchy and DeliveryChannel hierarchy vary independently.', weight: 60 },
      { id: 'validation', label: 'Input Validation', description: 'Empty messages are rejected consistently.', weight: 40 },
    ],
    hints: [
      { level: 1, title: 'Validate trimmed message in Alert or subclasses', content: 'Trim `message` and raise an error if empty before calling `channel.send(...)`.' },
      { level: 2, title: 'Match channel output formats', content: '`EmailChannel`: `"[EMAIL] <title>: <body>"`; `SlackChannel`: `"[SLACK] *<title>* - <body>"`.' },
    ],
    completionCriteria: ['Visible and hidden tests pass.', 'Alerts have zero imports of concrete channels.'],
    aiFocusAreas: ['Bridge vs Adapter intent.', 'Avoiding M×N inheritance trees.'],
    patternComparison: {
      title: 'Bridge vs. Combinatorial Subclassing',
      prompt: 'Count how many classes 4 Alert types × 3 Delivery channels require with inheritance vs. Bridge.',
      takeaway: 'Inheritance needs 4×3 = 12 leaf classes; Bridge needs 4 + 3 = 7 focused classes.',
    },
  },
  {
    id: 'composite-permission-tree',
    title: 'Recursive File System Tree',
    patternId: 'composite',
    category: 'structural',
    difficulty: 'intermediate',
    mode: 'implement',
    summary:
      'Implement the Composite Pattern to model files and nested directories uniformly with recursive size calculation, search, and cycle protection.',
    description: `Model an in-memory file system tree where both individual files (\`FileLeaf\`) and nested folders (\`DirectoryComposite\`) implement a unified \`FsNode\` contract.

Clients must be able to compute total byte sizes and search nodes by name uniformly across leaves and arbitrarily nested directories.`,
    learningObjectives: [
      'Represent part-whole tree hierarchies with a uniform Component interface.',
      'Keep child management (`add`) on Composite rather than polluting Leaf nodes, and guard against cycles.',
    ],
    requirements: [
      'Define `FsNode` exposing node name access, recursive `getSize` / `get_size`, and `find(targetName)` returning matching nodes.',
      'Implement `FileLeaf` validating non-empty `name` and finite `sizeBytes >= 0`.',
      'Implement `DirectoryComposite` with `add(node)`, recursive size calculation, recursive `find` (including self if matching), and child collection access (`getChildren` / `get_children`).',
      'Reject adding a directory to itself (direct cycle guard) in `DirectoryComposite.add`.',
    ],
    constraints: [
      'Zero runtime type checks or downcasts on `FileLeaf` or `DirectoryComposite` inside `DirectoryComposite`.',
      'Code must compile cleanly under strict type checking without bypassing the type system.',
    ],
    expectedStructure: ['src/fs-node.ts', 'src/file-leaf.ts', 'src/directory-composite.ts', 'src/index.ts'],
    starterFiles: [
      {
        path: 'src/fs-node.ts',
        content: `export interface FsNode {
  // TODO: Declare readonly name, getSize(), and find(targetName)
}
`,
      },
      {
        path: 'src/file-leaf.ts',
        content: `import type { FsNode } from './fs-node.js';

export class FileLeaf implements FsNode {
  constructor(
    public readonly name: string,
    private readonly sizeBytes: number,
  ) {
    void this.sizeBytes;
  }

  getSize(): number {
    throw new Error('Not implemented');
  }

  find(targetName: string): FsNode[] {
    void targetName;
    throw new Error('Not implemented');
  }
}
`,
      },
      {
        path: 'src/directory-composite.ts',
        content: `import type { FsNode } from './fs-node.js';

export class DirectoryComposite implements FsNode {
  constructor(public readonly name: string) {}

  add(node: FsNode): void {
    void node;
    throw new Error('Not implemented');
  }

  getChildren(): readonly FsNode[] {
    throw new Error('Not implemented');
  }

  getSize(): number {
    throw new Error('Not implemented');
  }

  find(targetName: string): FsNode[] {
    void targetName;
    throw new Error('Not implemented');
  }
}
`,
      },
      {
        path: 'src/index.ts',
        content: `export type { FsNode } from './fs-node.js';
export { FileLeaf } from './file-leaf.js';
export { DirectoryComposite } from './directory-composite.js';
`,
      },
    ],
    visibleTests: `import { describe, expect, it } from 'vitest';
import { DirectoryComposite, FileLeaf } from '../src/index.js';

describe('Composite Pattern — FsNode Tree (Visible)', () => {
  it('computes recursive size uniformly across files and nested directories', () => {
    const root = new DirectoryComposite('root');
    const src = new DirectoryComposite('src');
    src.add(new FileLeaf('index.ts', 120));
    src.add(new FileLeaf('utils.ts', 80));
    root.add(src);
    root.add(new FileLeaf('README.md', 50));

    expect(src.getSize()).toBe(200);
    expect(root.getSize()).toBe(250);
  });

  it('finds matching nodes recursively by name', () => {
    const root = new DirectoryComposite('root');
    const sub = new DirectoryComposite('nested');
    sub.add(new FileLeaf('config.json', 30));
    root.add(sub);
    root.add(new FileLeaf('config.json', 10));

    expect(root.find('config.json')).toHaveLength(2);
    expect(root.find('nested')).toHaveLength(1);
  });
});
`,
    hiddenTests: `import { describe, expect, it } from 'vitest';
import { DirectoryComposite, FileLeaf } from '../src/index.js';

describe('Composite Pattern — FsNode Tree (Hidden)', () => {
  it('rejects self-nesting and invalid file sizes or blank names', () => {
    const dir = new DirectoryComposite('loop');
    expect(() => dir.add(dir)).toThrow();
    expect(() => new FileLeaf('bad.ts', -1)).toThrow();
    expect(() => new FileLeaf('  ', 10)).toThrow();
    expect(() => new DirectoryComposite('')).toThrow();
  });

  it('returns an immutable copy from getChildren()', () => {
    const dir = new DirectoryComposite('root');
    const f = new FileLeaf('a.ts', 1);
    dir.add(f);
    const list = dir.getChildren() as FileLeaf[];
    list.push(new FileLeaf('b.ts', 99));
    expect(dir.getSize()).toBe(1);
  });
});
`,
    structuralRules: [
      {
        kind: 'abstraction-exists',
        id: 'fsnode-abstraction',
        label: 'FsNode component abstraction implemented by Leaf and Composite',
        fileHint: 'src/fs-node.ts',
        requiredMethods: ['getSize', 'find'],
        minImplementors: 2,
        description: 'FsNode must be implemented by FileLeaf and DirectoryComposite.',
      },
      {
        kind: 'no-concrete-coupling',
        id: 'composite-uniform',
        label: 'DirectoryComposite treats children uniformly as FsNode',
        sourceFile: 'src/directory-composite.ts',
        forbiddenConcreteIdentifiers: ['FileLeaf'],
        description: 'DirectoryComposite must not special-case FileLeaf.',
      },
    ],
    rubric: [
      { id: 'uniformity', label: 'Uniform Tree Traversal', description: 'Composite delegates recursively without leaf checks.', weight: 60 },
      { id: 'guards', label: 'Cycle & Validation Guards', description: 'Self-nesting, negative sizes, and child array aliasing are prevented.', weight: 40 },
    ],
    hints: [
      { level: 1, title: 'Validate invariants in constructors', content: 'Check that `name` has non-whitespace content in both `FileLeaf` and `DirectoryComposite`, and validate `sizeBytes >= 0` in `FileLeaf`.' },
      { level: 2, title: 'Include self in DirectoryComposite.find()', content: 'Check whether this directory name matches `targetName` first, then append results from calling `child.find(targetName)` on each child.' },
    ],
    completionCriteria: ['Visible and hidden tests pass.', 'DirectoryComposite has zero references to FileLeaf.'],
    aiFocusAreas: ['Transparency vs safety in Composite (`add` on Composite only vs Component).', 'Preventing cycles in tree graphs.'],
    patternComparison: {
      title: 'Composite Tree vs. Tagged Union Recursion',
      prompt: 'Compare `FsNode` classes against a tagged union (`File` | `Directory` variants) processed by a recursive `switch` function.',
      takeaway: 'Tagged unions work well for closed data ASTs; Composite classes shine when node behaviors are open for extension.',
    },
  },
  {
    id: 'decorator-http-pipeline',
    title: 'Composable HTTP Client Middleware Decorators',
    patternId: 'decorator',
    category: 'structural',
    difficulty: 'intermediate',
    mode: 'implement',
    summary:
      'Implement the Decorator Pattern to stack authentication headers, retry logic, and response caching dynamically around a base HttpHandler.',
    description: `Instead of creating combinatorial subclasses like \`AuthenticatedRetryingCachingClient\`, implement composable decorators around a shared \`HttpHandler\` interface:
- \`AuthHeaderDecorator\`: injects an \`Authorization: Bearer <token>\` header without mutating the caller's request object.
- \`RetryDecorator\`: retries failed requests up to \`maxRetries\` times.
- \`CachingDecorator\`: caches \`GET\` responses by URL so repeated \`GET\` calls hit the cache.`,
    learningObjectives: [
      'Stack cross-cutting behaviors dynamically at runtime using a shared Component interface.',
      'Understand how decorator stacking order affects observable behavior (e.g. Cache outside Retry vs Retry outside Cache).',
    ],
    requirements: [
      'Use the provided `HttpRequest`, `HttpResponse`, and `HttpHandler` (`handle(req)` -> `HttpResponse`) contracts.',
      'Implement `AuthHeaderDecorator` injecting `"Authorization": "Bearer <token>"` on a copied request.',
      'Implement `RetryDecorator` retrying raised errors up to `maxRetries` additional attempts (`>= 0`).',
      'Implement `CachingDecorator` caching responses for `"GET"` requests keyed by URL (non-GET requests bypass cache).',
    ],
    constraints: [
      'Decorators must never mutate the input `HttpRequest` or `req.headers` object.',
      'Each decorator must accept and delegate to an arbitrary `HttpHandler` interface.',
    ],
    expectedStructure: [
      'src/contracts.ts',
      'src/decorators/auth-decorator.ts',
      'src/decorators/retry-decorator.ts',
      'src/decorators/cache-decorator.ts',
      'src/index.ts',
    ],
    starterFiles: [
      {
        path: 'src/contracts.ts',
        readOnly: true,
        content: `export interface HttpRequest {
  readonly method: 'GET' | 'POST';
  readonly url: string;
  readonly headers?: Readonly<Record<string, string>>;
}

export interface HttpResponse {
  readonly status: number;
  readonly body: string;
}

export interface HttpHandler {
  handle(req: HttpRequest): HttpResponse;
}
`,
      },
      {
        path: 'src/decorators/auth-decorator.ts',
        content: `import type { HttpHandler, HttpRequest, HttpResponse } from '../contracts.js';

export class AuthHeaderDecorator implements HttpHandler {
  constructor(
    private readonly inner: HttpHandler,
    private readonly token: string,
  ) {
    void this.inner;
    void this.token;
  }

  handle(req: HttpRequest): HttpResponse {
    void req;
    throw new Error('Not implemented');
  }
}
`,
      },
      {
        path: 'src/decorators/retry-decorator.ts',
        content: `import type { HttpHandler, HttpRequest, HttpResponse } from '../contracts.js';

export class RetryDecorator implements HttpHandler {
  constructor(
    private readonly inner: HttpHandler,
    private readonly maxRetries: number,
  ) {
    void this.inner;
    void this.maxRetries;
  }

  handle(req: HttpRequest): HttpResponse {
    void req;
    throw new Error('Not implemented');
  }
}
`,
      },
      {
        path: 'src/decorators/cache-decorator.ts',
        content: `import type { HttpHandler, HttpRequest, HttpResponse } from '../contracts.js';

export class CachingDecorator implements HttpHandler {
  constructor(private readonly inner: HttpHandler) {
    void this.inner;
  }

  handle(req: HttpRequest): HttpResponse {
    void req;
    throw new Error('Not implemented');
  }
}
`,
      },
      {
        path: 'src/index.ts',
        content: `export type { HttpRequest, HttpResponse, HttpHandler } from './contracts.js';
export { AuthHeaderDecorator } from './decorators/auth-decorator.js';
export { RetryDecorator } from './decorators/retry-decorator.js';
export { CachingDecorator } from './decorators/cache-decorator.js';
`,
      },
    ],
    visibleTests: `import { describe, expect, it } from 'vitest';
import {
  AuthHeaderDecorator,
  CachingDecorator,
  RetryDecorator,
  type HttpHandler,
  type HttpRequest,
} from '../src/index.js';

describe('Decorator Pattern — HttpHandler Stack (Visible)', () => {
  it('stacks Auth, Retry, and Cache decorators dynamically', () => {
    let calls = 0;
    let seenAuth = '';
    const flakyOrigin: HttpHandler = {
      handle(req) {
        calls += 1;
        seenAuth = req.headers?.Authorization ?? '';
        if (calls === 1) throw new Error('Transient network error');
        return { status: 200, body: \`ok:\${req.url}\` };
      },
    };

    const client = new CachingDecorator(
      new RetryDecorator(new AuthHeaderDecorator(flakyOrigin, 'tok-123'), 2),
    );

    const originalReq: HttpRequest = Object.freeze({ method: 'GET', url: '/items' });
    const first = client.handle(originalReq);
    const second = client.handle(originalReq);

    expect(first).toEqual({ status: 200, body: 'ok:/items' });
    expect(second).toEqual(first);
    expect(calls).toBe(2); // 1 failed + 1 retry succeeded, 2nd call hit cache
    expect(seenAuth).toBe('Bearer tok-123');
  });
});
`,
    hiddenTests: `import { describe, expect, it } from 'vitest';
import {
  AuthHeaderDecorator,
  CachingDecorator,
  RetryDecorator,
  type HttpHandler,
} from '../src/index.js';

describe('Decorator Pattern — HttpHandler Stack (Hidden)', () => {
  it('does not cache POST requests and rethrows after exhausting maxRetries', () => {
    let calls = 0;
    const origin: HttpHandler = {
      handle(req) {
        calls += 1;
        if (req.url === '/fail') throw new Error('Permanent error');
        return { status: 201, body: String(calls) };
      },
    };

    const cached = new CachingDecorator(origin);
    expect(cached.handle({ method: 'POST', url: '/orders' }).body).toBe('1');
    expect(cached.handle({ method: 'POST', url: '/orders' }).body).toBe('2');

    const retried = new RetryDecorator(origin, 1);
    expect(() => retried.handle({ method: 'GET', url: '/fail' })).toThrow('Permanent error');
    expect(calls).toBe(4); // 2 POSTs + 1 initial + 1 retry
  });

  it('validates non-empty token and non-negative maxRetries', () => {
    const noop: HttpHandler = { handle: () => ({ status: 200, body: '' }) };
    expect(() => new AuthHeaderDecorator(noop, '  ').handle({ method: 'GET', url: '/' })).toThrow();
    expect(() => new RetryDecorator(noop, -1).handle({ method: 'GET', url: '/' })).toThrow();
  });
});
`,
    structuralRules: [
      {
        kind: 'abstraction-exists',
        id: 'http-handler-component',
        label: 'HttpHandler component implemented by all 3 decorators',
        fileHint: 'src/contracts.ts',
        requiredMethods: ['handle'],
        minImplementors: 3,
        description: 'AuthHeaderDecorator, RetryDecorator, and CachingDecorator must implement HttpHandler.',
      },
    ],
    rubric: [
      { id: 'composition', label: 'Composable Wrapping', description: 'Each decorator wraps HttpHandler cleanly in any order.', weight: 50 },
      { id: 'immutability', label: 'Non-Mutating Request Cloning & Edge Cases', description: 'Headers are cloned safely; POST bypasses cache; retries bound cleanly.', weight: 50 },
    ],
    hints: [
      { level: 1, title: 'Clone headers in AuthHeaderDecorator', content: 'Copy the incoming `HttpRequest` and its `headers` map, add `"Authorization": "Bearer <token>"`, and forward the copy to the inner `HttpHandler`.' },
      { level: 2, title: 'Retry loop bounds', content: 'Attempt `maxRetries + 1` total tries (`attempt = 0 .. maxRetries`), rethrowing the last exception if every attempt fails.' },
    ],
    completionCriteria: ['All visible and hidden tests pass.', 'Input HttpRequest objects remain unmutated.'],
    aiFocusAreas: ['Decorator stacking order sensitivity.', 'Decorator vs Proxy vs middleware pipelines.'],
    patternComparison: {
      title: 'Class Decorators vs. Functional Middleware Composition',
      prompt: 'Compare wrapping objects (`CachingDecorator(RetryDecorator(base))`) with composing higher-order middleware functions (`(next) => (req) => ...`).',
      takeaway: 'Functional middleware can be lighter for stateless single-method handlers; Decorator classes shine when stateful wrappers expose multi-method contracts or lifecycle controls.',
    },
  },
  {
    id: 'facade-order-checkout',
    title: 'Unified Order Checkout Facade',
    patternId: 'facade',
    category: 'structural',
    difficulty: 'beginner',
    mode: 'implement',
    summary:
      'Implement the Facade Pattern to coordinate InventorySubsystem, PricingSubsystem, and InvoiceSubsystem behind a simple CheckoutFacade API.',
    description: `Placing an order requires coordinating three subsystem classes in exact order:
1. Check stock and reserve quantity in \`InventorySubsystem\`.
2. Compute subtotal, tax, and total in \`PricingSubsystem\`.
3. Issue an invoice ID in \`InvoiceSubsystem\`.

Implement \`CheckoutFacade.placeOrder(sku, quantity, unitPrice)\` so callers get a single cohesive operation while subsystem classes remain reusable and cleanly separated.`,
    learningObjectives: [
      'Provide a clean coarse-grained entry point over multi-step subsystem coordination.',
      'Keep domain rules inside subsystem classes rather than turning the Facade into a God Object.',
    ],
    requirements: [
      'Leave the three read-only subsystem classes (`InventorySubsystem`, `PricingSubsystem`, `InvoiceSubsystem`) untouched.',
      'Implement `CheckoutFacade` coordinating `InventorySubsystem`, `PricingSubsystem`, and `InvoiceSubsystem`.',
      'Expose `placeOrder` / `place_order(sku, quantity, unitPrice)` returning an `OrderConfirmation`.',
      'Fail cleanly without issuing an invoice if inventory reservation returns `false` (`"Insufficient inventory"`), or if `quantity <= 0` or `unitPrice < 0`.',
    ],
    constraints: [
      'Delegate stock, pricing, and invoice generation to the subsystems rather than duplicating their math inside `CheckoutFacade`.',
      'Code must compile cleanly under strict type checking without bypassing the type system.',
    ],
    expectedStructure: ['src/subsystems.ts', 'src/checkout-facade.ts', 'src/index.ts'],
    starterFiles: [
      {
        path: 'src/subsystems.ts',
        readOnly: true,
        content: `export class InventorySubsystem {
  private readonly stock = new Map<string, number>();

  seed(sku: string, qty: number): void {
    this.stock.set(sku, qty);
  }

  available(sku: string): number {
    return this.stock.get(sku) ?? 0;
  }

  reserve(sku: string, qty: number): boolean {
    const cur = this.available(sku);
    if (qty <= 0 || cur < qty) return false;
    this.stock.set(sku, cur - qty);
    return true;
  }
}

export class PricingSubsystem {
  calculateTotal(quantity: number, unitPrice: number, taxRate = 0.1): {
    subtotal: number;
    tax: number;
    total: number;
  } {
    const subtotal = Number((quantity * unitPrice).toFixed(2));
    const tax = Number((subtotal * taxRate).toFixed(2));
    return { subtotal, tax, total: Number((subtotal + tax).toFixed(2)) };
  }
}

export class InvoiceSubsystem {
  private seq = 0;

  issue(sku: string, total: number): string {
    this.seq += 1;
    return \`INV-\${this.seq}-\${sku}-\${total.toFixed(2)}\`;
  }
}
`,
      },
      {
        path: 'src/checkout-facade.ts',
        content: `import {
  InventorySubsystem,
  InvoiceSubsystem,
  PricingSubsystem,
} from './subsystems.js';

export interface OrderConfirmation {
  readonly invoiceId: string;
  readonly sku: string;
  readonly quantity: number;
  readonly subtotal: number;
  readonly tax: number;
  readonly total: number;
}

export class CheckoutFacade {
  constructor(
    private readonly inventory = new InventorySubsystem(),
    private readonly pricing = new PricingSubsystem(),
    private readonly invoices = new InvoiceSubsystem(),
  ) {
    void this.inventory;
    void this.pricing;
    void this.invoices;
  }

  placeOrder(sku: string, quantity: number, unitPrice: number): OrderConfirmation {
    void sku;
    void quantity;
    void unitPrice;
    throw new Error('Not implemented');
  }
}
`,
      },
      {
        path: 'src/index.ts',
        content: `export {
  InventorySubsystem,
  PricingSubsystem,
  InvoiceSubsystem,
} from './subsystems.js';
export { CheckoutFacade } from './checkout-facade.js';
export type { OrderConfirmation } from './checkout-facade.js';
`,
      },
    ],
    visibleTests: `import { describe, expect, it } from 'vitest';
import {
  CheckoutFacade,
  InventorySubsystem,
  InvoiceSubsystem,
  PricingSubsystem,
} from '../src/index.js';

describe('Facade Pattern — CheckoutFacade (Visible)', () => {
  it('orchestrates inventory, pricing, and invoice generation cleanly', () => {
    const inventory = new InventorySubsystem();
    inventory.seed('KB-01', 5);
    const facade = new CheckoutFacade(inventory, new PricingSubsystem(), new InvoiceSubsystem());

    const res = facade.placeOrder('KB-01', 2, 50);
    expect(res.subtotal).toBe(100);
    expect(res.tax).toBe(10);
    expect(res.total).toBe(110);
    expect(res.invoiceId).toBe('INV-1-KB-01-110.00');
    expect(inventory.available('KB-01')).toBe(3);
  });

  it('throws when stock is insufficient', () => {
    const inventory = new InventorySubsystem();
    inventory.seed('KB-01', 1);
    const facade = new CheckoutFacade(inventory);

    expect(() => facade.placeOrder('KB-01', 2, 50)).toThrow(/insufficient/i);
    expect(inventory.available('KB-01')).toBe(1);
  });
});
`,
    hiddenTests: `import { describe, expect, it } from 'vitest';
import { CheckoutFacade, InventorySubsystem } from '../src/index.js';

describe('Facade Pattern — CheckoutFacade (Hidden)', () => {
  it('validates sku, integer positive quantity, and non-negative finite unitPrice', () => {
    const inv = new InventorySubsystem();
    inv.seed('ITEM', 10);
    const facade = new CheckoutFacade(inv);

    expect(() => facade.placeOrder('  ', 1, 10)).toThrow();
    expect(() => facade.placeOrder('ITEM', 0, 10)).toThrow();
    expect(() => facade.placeOrder('ITEM', 1.5, 10)).toThrow();
    expect(() => facade.placeOrder('ITEM', 1, -5)).toThrow();
    expect(inv.available('ITEM')).toBe(10);
  });
});
`,
    structuralRules: [
      {
        kind: 'runtime-setter-or-collection',
        id: 'facade-place-order',
        label: 'CheckoutFacade exposes placeOrder workflow',
        targetFile: 'src/checkout-facade.ts',
        targetClassName: 'CheckoutFacade',
        methodNames: ['placeOrder'],
        description: 'CheckoutFacade must expose placeOrder().',
      },
    ],
    rubric: [
      { id: 'delegation', label: 'Subsystem Delegation', description: 'Facade coordinates subsystems without reimplementing their logic.', weight: 55 },
      { id: 'validation', label: 'Precondition Guards', description: 'Invalid inputs fail before reserving stock or issuing invoices.', weight: 45 },
    ],
    hints: [
      { level: 1, title: 'Validate inputs before calling reserve()', content: 'Ensure `sku` is non-blank, `quantity` is a positive whole number (`> 0`), and `unitPrice` is finite and `>= 0` first.' },
      { level: 2, title: 'Coordinate in order', content: 'Reserve inventory first, raise `"Insufficient inventory"` if reservation returns false, then calculate the pricing total and issue an invoice with that total.' },
    ],
    completionCriteria: ['Visible and hidden tests pass.', 'Stock is never decremented on invalid inputs.'],
    aiFocusAreas: ['Avoiding God-Object bloat inside Facade.', 'Allowing direct subsystem access for advanced callers.'],
    patternComparison: {
      title: 'Facade Class vs. Plain Module Function',
      prompt: 'Compare `CheckoutFacade` (class with injected subsystems) against a standalone `placeOrder(deps, input)` function.',
      takeaway: 'Both isolate subsystem choreography; a Facade class is convenient when holding shared subsystem references across many operations.',
    },
  },
  {
    id: 'flyweight-token-styles',
    title: 'Shared Syntax Token Style Pool',
    patternId: 'flyweight',
    category: 'structural',
    difficulty: 'intermediate',
    mode: 'implement',
    summary:
      'Implement the Flyweight Pattern to share immutable intrinsic TokenStyle objects across thousands of syntax tokens while passing extrinsic coordinates on render.',
    description: `In a code editor rendering 50,000 tokens, storing font family, bold flag, and hex color on every token duplicates thousands of identical objects.

Implement an immutable \`TokenStyle\` Flyweight (intrinsic state) managed by \`TokenStyleFactory\` so identical \`(kind, color, bold)\` styles reuse the exact same object instance, while extrinsic \`(lexeme, line, column)\` data is passed into \`render()\`.`,
    learningObjectives: [
      'Separate immutable shared intrinsic state from per-occurrence extrinsic context.',
      'Implement a FlyweightFactory pool guaranteeing referential identity reuse.',
    ],
    requirements: [
      'Implement `TokenStyle` holding immutable `kind`, `color`, and `bold` intrinsic attributes.',
      'Expose `render(lexeme, line, column)` returning `"[<line>:<column>][<kind>:<color><bold-tag>] <lexeme>"` where `<bold-tag>` is `":bold"` when `bold` is true else `""`.',
      'Implement `TokenStyleFactory` exposing `getStyle` / `get_style(kind, color, bold)` and `poolSize` / `pool_size`.',
      'Validate non-empty `kind` and `color` when requesting styles.',
    ],
    constraints: [
      'Calling the factory twice with equivalent normalized parameters must return the exact same shared instance reference.',
      'TokenStyle instances must be immutable so callers cannot alter shared intrinsic state.',
    ],
    expectedStructure: ['src/token-style.ts', 'src/token-style-factory.ts', 'src/index.ts'],
    starterFiles: [
      {
        path: 'src/token-style.ts',
        content: `export class TokenStyle {
  constructor(
    public readonly kind: string,
    public readonly color: string,
    public readonly bold: boolean,
  ) {
    // TODO: Freeze intrinsic state
  }

  render(lexeme: string, line: number, column: number): string {
    void lexeme;
    void line;
    void column;
    throw new Error('Not implemented');
  }
}
`,
      },
      {
        path: 'src/token-style-factory.ts',
        content: `import { TokenStyle } from './token-style.js';

export class TokenStyleFactory {
  // TODO: Cache and return shared TokenStyle instances
  getStyle(kind: string, color: string, bold = false): TokenStyle {
    void kind;
    void color;
    void bold;
    void TokenStyle;
    throw new Error('Not implemented');
  }

  poolSize(): number {
    throw new Error('Not implemented');
  }
}
`,
      },
      {
        path: 'src/index.ts',
        content: `export { TokenStyle } from './token-style.js';
export { TokenStyleFactory } from './token-style-factory.js';
`,
      },
    ],
    visibleTests: `import { describe, expect, it } from 'vitest';
import { TokenStyleFactory } from '../src/index.js';

describe('Flyweight Pattern — TokenStyleFactory (Visible)', () => {
  it('reuses identical TokenStyle instances from the pool', () => {
    const factory = new TokenStyleFactory();
    const s1 = factory.getStyle('keyword', '#60a5fa', true);
    const s2 = factory.getStyle('keyword', '#60a5fa', true);
    const s3 = factory.getStyle('string', '#34d399', false);

    expect(s1).toBe(s2);
    expect(s1).not.toBe(s3);
    expect(factory.poolSize()).toBe(2);
    expect(Object.isFrozen(s1)).toBe(true);
  });

  it('renders extrinsic lexeme and coordinates cleanly', () => {
    const factory = new TokenStyleFactory();
    const kw = factory.getStyle('keyword', '#60a5fa', true);
    const id = factory.getStyle('ident', '#f4f4f5', false);

    expect(kw.render('const', 1, 1)).toBe('[1:1][keyword:#60a5fa:bold] const');
    expect(id.render('total', 1, 7)).toBe('[1:7][ident:#f4f4f5] total');
  });
});
`,
    hiddenTests: `import { describe, expect, it } from 'vitest';
import { TokenStyleFactory } from '../src/index.js';

describe('Flyweight Pattern — TokenStyleFactory (Hidden)', () => {
  it('validates non-empty kind/color and negative coordinates', () => {
    const factory = new TokenStyleFactory();
    expect(() => factory.getStyle('', '#fff')).toThrow();
    expect(() => factory.getStyle('kw', '  ')).toThrow();

    const style = factory.getStyle('kw', '#fff');
    expect(() => style.render('if', 0, 1)).toThrow();
    expect(() => style.render('if', 1, 0)).toThrow();
  });
});
`,
    structuralRules: [
      {
        kind: 'runtime-setter-or-collection',
        id: 'flyweight-pool-api',
        label: 'TokenStyleFactory manages shared flyweight pool',
        targetFile: 'src/token-style-factory.ts',
        targetClassName: 'TokenStyleFactory',
        methodNames: ['getStyle', 'poolSize'],
        description: 'TokenStyleFactory must implement getStyle and poolSize.',
      },
    ],
    rubric: [
      { id: 'sharing', label: 'Intrinsic Sharing & Immutability', description: 'Factory returns canonical frozen instances by key.', weight: 60 },
      { id: 'extrinsic', label: 'Extrinsic Rendering & Validation', description: 'Extrinsic coordinates are validated and rendered cleanly.', weight: 40 },
    ],
    hints: [
      { level: 1, title: 'Use a deterministic composite cache key', content: 'Key the pool map by trimmed `kind`, trimmed `color`, and boolean `bold` (`"<kind>|<color>|<bold>"`).' },
      { level: 2, title: 'Keep TokenStyle immutable and validate coordinates', content: 'Mark intrinsic fields immutable/read-only (and freeze the instance where applicable in dynamic/object-mutable languages), and validate `line >= 1` and `column >= 1` inside `render()`.' },
    ],
    completionCriteria: ['Visible and hidden tests pass.', 'Duplicate style queries return identical references.'],
    aiFocusAreas: ['Intrinsic vs extrinsic state boundary.', 'Premature optimization trade-offs of Flyweight.'],
    patternComparison: {
      title: 'Flyweight Pool vs. Plain Per-Token Objects',
      prompt: 'Estimate when a `TokenStyleFactory` cache is worth the lookup overhead compared to allocating `{ kind, color, bold }` per token.',
      takeaway: 'With a few hundred objects Flyweight is needless complexity; with tens of thousands of repeated objects it cuts heap memory substantially.',
    },
  },
  {
    id: 'proxy-secret-vault',
    title: 'Authorization & Caching Secret Vault Proxy',
    patternId: 'proxy',
    category: 'structural',
    difficulty: 'beginner',
    mode: 'implement',
    summary:
      'Implement a Protection & Caching Proxy around InMemoryVault enforcing role-based access control and read caching transparently.',
    description: `Clients interact with a \`SecretVault\` interface. Your \`SecretVaultProxy\` wraps a real \`SecretVault\` instance and enforces two cross-cutting controls without modifying \`InMemoryVault\`:
1. **Protection**: Only \`"admin"\` role can call \`setSecret\`, and \`"viewer"\` can read non-\`"internal:"\` keys (keys prefixed with \`"internal:"\` require \`"admin"\`).
2. **Caching**: Cache reads on \`getSecret\` and invalidate the cached entry when \`setSecret\` updates a key.`,
    learningObjectives: [
      'Implement a Proxy conforming to the exact Subject interface as RealSubject.',
      'Combine protection checks and cache invalidation cleanly without modifying RealSubject.',
    ],
    requirements: [
      'Define `SecretVault` declaring `getSecret`/`get_secret` and `setSecret`/`set_secret`.',
      'Leave the read-only `InMemoryVault` implementation untouched.',
      'Implement `SecretVaultProxy` wrapping a `SecretVault` reference and a caller role (`"admin"` or `"viewer"`).',
      'Enforce role rules: `"viewer"` calling `setSecret` or reading keys prefixed with `"internal:"` must raise `"Forbidden"`.',
      'Cache successful reads and invalidate cached entries when `setSecret` updates a key.',
    ],
    constraints: [
      'SecretVaultProxy must implement `SecretVault` and delegate strictly through the `SecretVault` abstraction (not concrete `InMemoryVault`).',
      'Code must compile cleanly under strict type checking without bypassing the type system.',
    ],
    expectedStructure: ['src/vault.ts', 'src/in-memory-vault.ts', 'src/vault-proxy.ts', 'src/index.ts'],
    starterFiles: [
      {
        path: 'src/vault.ts',
        content: `export type VaultRole = 'admin' | 'viewer';

export interface SecretVault {
  getSecret(key: string): string | undefined;
  setSecret(key: string, value: string): void;
}
`,
      },
      {
        path: 'src/in-memory-vault.ts',
        readOnly: true,
        content: `import type { SecretVault } from './vault.js';

export class InMemoryVault implements SecretVault {
  private readonly store = new Map<string, string>();
  public readCount = 0;

  getSecret(key: string): string | undefined {
    this.readCount += 1;
    return this.store.get(key);
  }

  setSecret(key: string, value: string): void {
    this.store.set(key, value);
  }
}
`,
      },
      {
        path: 'src/vault-proxy.ts',
        content: `import type { SecretVault, VaultRole } from './vault.js';

export class SecretVaultProxy implements SecretVault {
  constructor(
    private readonly realVault: SecretVault,
    private readonly role: VaultRole,
  ) {
    void this.realVault;
    void this.role;
  }

  getSecret(key: string): string | undefined {
    void key;
    throw new Error('Not implemented');
  }

  setSecret(key: string, value: string): void {
    void key;
    void value;
    throw new Error('Not implemented');
  }
}
`,
      },
      {
        path: 'src/index.ts',
        content: `export type { SecretVault, VaultRole } from './vault.js';
export { InMemoryVault } from './in-memory-vault.js';
export { SecretVaultProxy } from './vault-proxy.js';
`,
      },
    ],
    visibleTests: `import { describe, expect, it } from 'vitest';
import { InMemoryVault, SecretVaultProxy } from '../src/index.js';

describe('Proxy Pattern — SecretVaultProxy (Visible)', () => {
  it('enforces admin/viewer permissions transparently', () => {
    const vault = new InMemoryVault();
    const admin = new SecretVaultProxy(vault, 'admin');
    const viewer = new SecretVaultProxy(vault, 'viewer');

    admin.setSecret('public:appName', 'PatternForge');
    admin.setSecret('internal:signingKey', 's3cr3t');

    expect(viewer.getSecret('public:appName')).toBe('PatternForge');
    expect(() => viewer.getSecret('internal:signingKey')).toThrow(/forbidden/i);
    expect(() => viewer.setSecret('public:appName', 'hacked')).toThrow(/forbidden/i);
  });

  it('caches repeated reads and invalidates on write', () => {
    const vault = new InMemoryVault();
    const admin = new SecretVaultProxy(vault, 'admin');
    admin.setSecret('apiKey', 'v1');

    expect(admin.getSecret('apiKey')).toBe('v1');
    expect(admin.getSecret('apiKey')).toBe('v1');
    expect(vault.readCount).toBe(1);

    admin.setSecret('apiKey', 'v2');
    expect(admin.getSecret('apiKey')).toBe('v2');
    expect(vault.readCount).toBe(2);
  });
});
`,
    hiddenTests: `import { describe, expect, it } from 'vitest';
import { InMemoryVault, SecretVaultProxy } from '../src/index.js';

describe('Proxy Pattern — SecretVaultProxy (Hidden)', () => {
  it('rejects empty secret keys and caches undefined reads cleanly or misses safely', () => {
    const vault = new InMemoryVault();
    const admin = new SecretVaultProxy(vault, 'admin');
    expect(() => admin.getSecret('   ')).toThrow();
    expect(() => admin.setSecret('', 'val')).toThrow();
    expect(admin.getSecret('missing')).toBeUndefined();
  });
});
`,
    structuralRules: [
      {
        kind: 'abstraction-exists',
        id: 'vault-subject',
        label: 'SecretVault subject implemented by RealSubject and Proxy',
        fileHint: 'src/vault.ts',
        requiredMethods: ['getSecret', 'setSecret'],
        minImplementors: 2,
        description: 'Both InMemoryVault and SecretVaultProxy must implement SecretVault.',
      },
      {
        kind: 'no-concrete-coupling',
        id: 'proxy-uses-interface',
        label: 'SecretVaultProxy depends on SecretVault interface only',
        sourceFile: 'src/vault-proxy.ts',
        forbiddenConcreteIdentifiers: ['InMemoryVault'],
        description: 'SecretVaultProxy must wrap SecretVault rather than concrete InMemoryVault.',
      },
    ],
    rubric: [
      { id: 'protection', label: 'Access Control Enforcement', description: 'Viewer restrictions on writes and internal keys are enforced.', weight: 50 },
      { id: 'caching', label: 'Cache & Invalidation', description: 'Reads cache hits accurately and writes invalidate stale entries.', weight: 50 },
    ],
    hints: [
      { level: 1, title: 'Check role & key before cache lookup', content: 'Always run key validation and the `internal:` viewer check at the start of `getSecret`, before checking the cache.' },
      { level: 2, title: 'Invalidate cache entry on setSecret', content: 'After authorizing `admin`, call `this.realVault.setSecret(key, value)` and `this.cache.delete(key)` (or `this.cache.set(key, value)`).' },
    ],
    completionCriteria: ['Visible and hidden tests pass.', 'SecretVaultProxy depends only on SecretVault.'],
    aiFocusAreas: ['Proxy vs Decorator intent.', 'Cache invalidation consistency when underlying store mutates outside the proxy.'],
    patternComparison: {
      title: 'Proxy vs. Embedding Auth in InMemoryVault',
      prompt: 'Compare keeping `InMemoryVault` pure and wrapping it in `SecretVaultProxy` versus adding `role` parameters directly to `InMemoryVault`.',
      takeaway: 'Proxy keeps storage focused on persistence and lets you compose auth, caching, or audit proxies independently.',
    },
  },
];
