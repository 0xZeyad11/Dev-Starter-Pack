import type { ChallengeDefinition } from '@dp/shared';

export const CREATIONAL_CHALLENGES: ChallengeDefinition[] = [
  {
    id: 'abstract-factory-cloud',
    title: 'Multi-Cloud Infrastructure Adapter Suite',
    patternId: 'abstract-factory',
    category: 'creational',
    difficulty: 'intermediate',
    mode: 'implement',
    summary:
      'Implement the Abstract Factory Pattern to provision matching BlobStore and MessageQueue adapters per cloud provider without mixing incompatible families.',
    description: `Your platform deploys worker services across multiple environments (\`aws\` and \`local\`). Each environment requires a coordinated pair of collaborators: a \`BlobStore\` and a \`MessageQueue\`.

Implement an \`AbstractFactory\` (\`CloudAdapterFactory\`) so \`WorkerBootstrap\` provisions cohesive adapter families without importing or branching on concrete AWS or Local implementations.`,
    learningObjectives: [
      'Guarantee product family compatibility via an Abstract Factory interface.',
      'Decouple client orchestration (`WorkerBootstrap`) from concrete infrastructure families.',
    ],
    requirements: [
      'Define `BlobStore`, `MessageQueue`, and `CloudAdapterFactory` abstractions in the contracts module.',
      'Implement `AwsAdapterFactory` (with `AwsBlobStore` returning `"s3://<key>"` and `AwsMessageQueue` returning `"sqs[<topic>]:<payload>"`).',
      'Implement `LocalAdapterFactory` (with `LocalBlobStore` returning `"local://<key>"` and `LocalMessageQueue` returning `"mem[<topic>]:<payload>"`).',
      'Implement `WorkerBootstrap` accepting `CloudAdapterFactory` and exposing `runJob` / `run_job` returning a `JobReceipt` (`storedUri`, `queuedMessage`).',
      'Validate non-empty job ID and payload inside `WorkerBootstrap`.',
    ],
    constraints: [
      'WorkerBootstrap must never import, include, or instantiate AWS or Local concrete classes.',
      'Code must compile cleanly under strict type checking without bypassing the type system.',
    ],
    expectedStructure: [
      'src/contracts.ts',
      'src/aws-factory.ts',
      'src/local-factory.ts',
      'src/worker-bootstrap.ts',
      'src/index.ts',
    ],
    starterFiles: [
      {
        path: 'src/contracts.ts',
        content: `export interface BlobStore {
  put(key: string, data: string): string;
}

export interface MessageQueue {
  publish(topic: string, payload: string): string;
}

export interface CloudAdapterFactory {
  // TODO: Declare createBlobStore() and createQueue()
}
`,
      },
      {
        path: 'src/aws-factory.ts',
        content: `import type { BlobStore, CloudAdapterFactory, MessageQueue } from './contracts.js';

// TODO: Implement AwsBlobStore, AwsMessageQueue, and AwsAdapterFactory
export class AwsAdapterFactory implements CloudAdapterFactory {
  createBlobStore(): BlobStore {
    throw new Error('Not implemented');
  }

  createQueue(): MessageQueue {
    throw new Error('Not implemented');
  }
}
`,
      },
      {
        path: 'src/local-factory.ts',
        content: `import type { BlobStore, CloudAdapterFactory, MessageQueue } from './contracts.js';

// TODO: Implement LocalBlobStore, LocalMessageQueue, and LocalAdapterFactory
export class LocalAdapterFactory implements CloudAdapterFactory {
  createBlobStore(): BlobStore {
    throw new Error('Not implemented');
  }

  createQueue(): MessageQueue {
    throw new Error('Not implemented');
  }
}
`,
      },
      {
        path: 'src/worker-bootstrap.ts',
        content: `import type { CloudAdapterFactory } from './contracts.js';

export class WorkerBootstrap {
  constructor(private readonly factory: CloudAdapterFactory) {
    void this.factory;
  }

  runJob(jobId: string, payload: string): { storedUri: string; queuedMessage: string } {
    void jobId;
    void payload;
    throw new Error('Not implemented');
  }
}
`,
      },
      {
        path: 'src/index.ts',
        content: `export type { BlobStore, MessageQueue, CloudAdapterFactory } from './contracts.js';
export { AwsAdapterFactory } from './aws-factory.js';
export { LocalAdapterFactory } from './local-factory.js';
export { WorkerBootstrap } from './worker-bootstrap.js';
`,
      },
    ],
    visibleTests: `import { describe, expect, it } from 'vitest';
import {
  AwsAdapterFactory,
  LocalAdapterFactory,
  WorkerBootstrap,
} from '../src/index.js';

describe('Abstract Factory — CloudAdapterFactory (Visible)', () => {
  it('provisions AWS adapters cohesively', () => {
    const worker = new WorkerBootstrap(new AwsAdapterFactory());
    const res = worker.runJob('job-1', '{"ok":true}');
    expect(res.storedUri).toBe('s3://job-1');
    expect(res.queuedMessage).toContain('sqs[jobs]:');
    expect(res.queuedMessage).toContain('s3://job-1');
  });

  it('provisions Local adapters cohesively', () => {
    const worker = new WorkerBootstrap(new LocalAdapterFactory());
    const res = worker.runJob('job-2', 'hello');
    expect(res.storedUri).toBe('local://job-2');
    expect(res.queuedMessage).toContain('mem[jobs]:');
  });

  it('rejects empty jobId or payload', () => {
    const worker = new WorkerBootstrap(new LocalAdapterFactory());
    expect(() => worker.runJob('  ', 'x')).toThrow();
    expect(() => worker.runJob('job-3', '')).toThrow();
  });
});
`,
    hiddenTests: `import { describe, expect, it } from 'vitest';
import { WorkerBootstrap, type CloudAdapterFactory } from '../src/index.js';

describe('Abstract Factory — CloudAdapterFactory (Hidden)', () => {
  it('works with a custom GCP factory without modifying WorkerBootstrap', () => {
    const gcpFactory: CloudAdapterFactory = {
      createBlobStore: () => ({ put: (k) => \`gs://\${k}\` }),
      createQueue: () => ({ publish: (t, p) => \`pubsub[\${t}]:\${p}\` }),
    };
    const res = new WorkerBootstrap(gcpFactory).runJob('job-99', 'data');
    expect(res.storedUri).toBe('gs://job-99');
    expect(res.queuedMessage).toBe('pubsub[jobs]:gs://job-99');
  });
});
`,
    structuralRules: [
      {
        kind: 'abstraction-exists',
        id: 'cloud-factory-abstraction',
        label: 'CloudAdapterFactory abstraction defined',
        fileHint: 'src/contracts.ts',
        requiredMethods: ['createBlobStore', 'createQueue'],
        minImplementors: 2,
        description: 'CloudAdapterFactory must declare createBlobStore and createQueue with >= 2 concrete factories.',
      },
      {
        kind: 'no-concrete-coupling',
        id: 'bootstrap-decoupled',
        label: 'WorkerBootstrap decoupled from concrete factories',
        sourceFile: 'src/worker-bootstrap.ts',
        forbiddenConcreteIdentifiers: ['AwsAdapterFactory', 'LocalAdapterFactory'],
        description: 'WorkerBootstrap must depend only on CloudAdapterFactory.',
      },
    ],
    rubric: [
      { id: 'family', label: 'Family Consistency', description: 'Each concrete factory produces matched store and queue.', weight: 50 },
      { id: 'decoupling', label: 'Client Decoupling', description: 'WorkerBootstrap depends solely on CloudAdapterFactory.', weight: 50 },
    ],
    hints: [
      { level: 1, title: 'Declare both creation methods on CloudAdapterFactory', content: 'Declare abstract `createBlobStore` / `create_blob_store` and `createQueue` / `create_queue` methods on `CloudAdapterFactory`.' },
      { level: 2, title: 'Compose inside WorkerBootstrap', content: 'Validate that `jobId` and `payload` contain non-whitespace text, call `store.put(jobId, payload)` to get `storedUri`, then publish `storedUri` to topic `"jobs"`.' },
    ],
    completionCriteria: ['All visible and hidden tests pass.', 'WorkerBootstrap has zero references to concrete factories.'],
    aiFocusAreas: ['Cohesion of product families.', 'Trade-offs vs adding a third product method later.'],
    patternComparison: {
      title: 'Abstract Factory vs. Parameterized Options Bag',
      prompt: 'Compare using `CloudAdapterFactory` against passing `{ blobStore, queue }` directly into `WorkerBootstrap`.',
      takeaway: 'Passing collaborators directly is simpler for 1-2 items, while Abstract Factory prevents callers from accidentally mixing an AWS BlobStore with a Local Queue.',
    },
  },
  {
    id: 'builder-http-request',
    title: 'Validated Fluent HTTP Request Builder',
    patternId: 'builder',
    category: 'creational',
    difficulty: 'beginner',
    mode: 'implement',
    summary:
      'Implement the Builder Pattern to construct immutable, validated HttpRequest objects step by step without telescoping constructors.',
    description: `Building HTTP requests with optional headers, method defaults, timeouts, and payloads leads to error-prone constructors or partially valid mutable objects.

Implement \`HttpRequestBuilder\` so callers can configure a request fluently and produce an immutable, validated \`HttpRequest\` via \`build()\`.`,
    learningObjectives: [
      'Separate multi-step object assembly from final invariant validation.',
      'Produce immutable / defensively copied final products.',
    ],
    requirements: [
      'Use the provided `HttpRequest` structure (`method`, `url`, `headers`, `timeoutMs`/`timeout_ms`, `body`) from the starter types module.',
      'Implement `HttpRequestBuilder` with fluent setter methods: `url(u)`, `method(m)`, `header(k, v)`, `timeout(ms)`, `body(payload)`, and `build()` returning `HttpRequest`.',
      'Default HTTP method to `"GET"` and timeout to `5000` milliseconds.',
      'Validate inside `build()` that `url` is a valid `http://` or `https://` URL and timeout is positive/finite, returning an immutable / defensively copied `HttpRequest`.',
      'Support `reset()` (or fresh independent builds) so subsequent builds do not leak prior headers.',
    ],
    constraints: [
      'Calling `build()` without a valid URL must raise an error/exception.',
      'Code must compile cleanly under strict type checking without bypassing the type system.',
    ],
    expectedStructure: ['src/types.ts', 'src/http-request-builder.ts', 'src/index.ts'],
    starterFiles: [
      {
        path: 'src/types.ts',
        readOnly: true,
        content: `export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'DELETE';

export interface HttpRequest {
  readonly method: HttpMethod;
  readonly url: string;
  readonly headers: Readonly<Record<string, string>>;
  readonly timeoutMs: number;
  readonly body?: string;
}
`,
      },
      {
        path: 'src/http-request-builder.ts',
        content: `import type { HttpMethod, HttpRequest } from './types.js';

export class HttpRequestBuilder {
  // TODO: Implement fluent builder methods and validated build()
  url(value: string): this {
    void value;
    return this;
  }

  method(value: HttpMethod): this {
    void value;
    return this;
  }

  header(key: string, value: string): this {
    void key;
    void value;
    return this;
  }

  timeout(ms: number): this {
    void ms;
    return this;
  }

  body(payload: string): this {
    void payload;
    return this;
  }

  reset(): this {
    return this;
  }

  build(): HttpRequest {
    throw new Error('Not implemented');
  }
}
`,
      },
      {
        path: 'src/index.ts',
        content: `export type { HttpMethod, HttpRequest } from './types.js';
export { HttpRequestBuilder } from './http-request-builder.js';
`,
      },
    ],
    visibleTests: `import { describe, expect, it } from 'vitest';
import { HttpRequestBuilder } from '../src/index.js';

describe('Builder Pattern — HttpRequestBuilder (Visible)', () => {
  it('builds a valid GET request with defaults', () => {
    const req = new HttpRequestBuilder().url('https://api.example.com/users').build();
    expect(req.method).toBe('GET');
    expect(req.timeoutMs).toBe(5000);
    expect(req.url).toBe('https://api.example.com/users');
    expect(Object.isFrozen(req)).toBe(true);
  });

  it('builds a POST request with headers, body, and custom timeout', () => {
    const req = new HttpRequestBuilder()
      .url('https://api.example.com/orders')
      .method('POST')
      .header('Content-Type', 'application/json')
      .timeout(2500)
      .body('{"id":1}')
      .build();

    expect(req.method).toBe('POST');
    expect(req.headers['Content-Type']).toBe('application/json');
    expect(req.timeoutMs).toBe(2500);
    expect(req.body).toBe('{"id":1}');
  });

  it('rejects missing or invalid URLs and non-positive timeouts', () => {
    expect(() => new HttpRequestBuilder().build()).toThrow();
    expect(() => new HttpRequestBuilder().url('ftp://bad.local').build()).toThrow();
    expect(() =>
      new HttpRequestBuilder().url('https://example.com').timeout(0).build(),
    ).toThrow();
  });
});
`,
    hiddenTests: `import { describe, expect, it } from 'vitest';
import { HttpRequestBuilder } from '../src/index.js';

describe('Builder Pattern — HttpRequestBuilder (Hidden)', () => {
  it('freezes headers and isolates builds after reset()', () => {
    const builder = new HttpRequestBuilder()
      .url('https://example.com/a')
      .header('X-Trace', '1');
    const first = builder.build();
    expect(Object.isFrozen(first.headers)).toBe(true);

    const second = builder.reset().url('https://example.com/b').build();
    expect(second.headers['X-Trace']).toBeUndefined();
    expect(first.headers['X-Trace']).toBe('1');
  });

  it('rejects empty header keys', () => {
    expect(() =>
      new HttpRequestBuilder().url('https://example.com').header('  ', 'val').build(),
    ).toThrow();
  });
});
`,
    structuralRules: [
      {
        kind: 'runtime-setter-or-collection',
        id: 'builder-fluent-api',
        label: 'HttpRequestBuilder exposes fluent build API',
        targetFile: 'src/http-request-builder.ts',
        targetClassName: 'HttpRequestBuilder',
        methodNames: ['url', 'method', 'header', 'timeout', 'body', 'build'],
        description: 'HttpRequestBuilder must expose fluent step methods and build().',
      },
    ],
    rubric: [
      { id: 'fluent', label: 'Fluent Assembly & Reset', description: 'Builder methods return `this` and reset cleanly.', weight: 45 },
      { id: 'invariants', label: 'Validation & Immutability', description: 'build() enforces invariants and freezes output.', weight: 55 },
    ],
    hints: [
      { level: 1, title: 'Keep draft state private on the builder', content: 'Store `url`, `method`, `headers`, `timeout`, and `body` in private fields initialized inside `reset()`.' },
      { level: 2, title: 'Validate URL & timeout and copy headers in build()', content: 'Ensure `url` begins with `http://` or `https://`, has length `> 8` with no whitespace, `timeout > 0`, and copy `headers` into the returned immutable product.' },
    ],
    completionCriteria: ['Visible and hidden tests pass.', 'Returned HttpRequest does not expose mutable internal builder state.'],
    aiFocusAreas: ['Defensive copying vs shared mutable header containers.', 'When options structs/objects are simpler than Builder.'],
    patternComparison: {
      title: 'Fluent Builder vs. Options Object / Config Struct',
      prompt: 'Rewrite `HttpRequestBuilder` as a single `createHttpRequest(options)` function accepting a parameter object/struct and compare validation ergonomics.',
      takeaway: 'Options structs shine for flat configs; Builders pay off when steps accumulate across multiple call sites or require staged invariant checks.',
    },
  },
  {
    id: 'singleton-config-registry',
    title: 'Thread-Safe Feature Flag Registry',
    patternId: 'singleton',
    category: 'creational',
    difficulty: 'beginner',
    mode: 'implement',
    summary:
      'Implement the Singleton Pattern for a process-wide FeatureFlagRegistry with a private constructor, controlled global access, and test reset hook.',
    description: `Implement \`FeatureFlagRegistry\` using the Singleton Pattern so all callers obtain the exact same instance via the static \`getInstance\` / \`get_instance\` accessor, while exposing an explicit test reset hook to prevent test-order coupling.`,
    learningObjectives: [
      'Enforce single-instance creation using a private constructor and static accessor.',
      'Understand the testability pitfalls of global singletons and mitigate them with defensive snapshots and reset hooks.',
    ],
    requirements: [
      'Implement `FeatureFlagRegistry` with a private constructor so external callers cannot construct instances directly.',
      'Provide a static instance accessor (`getInstance` / `get_instance` per starter contract) returning the single shared instance.',
      'Implement `setFlag`/`set_flag`, `isEnabled`/`is_enabled` (defaults to `false`), and `snapshot()` returning a copied key-value map of all flags.',
      'Validate non-empty flag keys (rejecting blank/whitespace-only keys).',
      'Provide a static test reset hook (`resetForTesting` / `reset_for_testing`) clearing the singleton state so unit tests stay isolated.',
    ],
    constraints: [
      'Direct instantiation of `FeatureFlagRegistry` from outside the class must be prevented at compile time.',
      'Mutating the collection returned by `snapshot()` must not alter registry state.',
    ],
    expectedStructure: ['src/feature-flag-registry.ts', 'src/index.ts'],
    starterFiles: [
      {
        path: 'src/feature-flag-registry.ts',
        content: `export class FeatureFlagRegistry {
  // TODO: Enforce private constructor, static instance, getInstance(), and flag operations
  static getInstance(): FeatureFlagRegistry {
    throw new Error('Not implemented');
  }

  static resetForTesting(): void {
    throw new Error('Not implemented');
  }

  setFlag(key: string, enabled: boolean): void {
    void key;
    void enabled;
    throw new Error('Not implemented');
  }

  isEnabled(key: string): boolean {
    void key;
    throw new Error('Not implemented');
  }

  snapshot(): Record<string, boolean> {
    throw new Error('Not implemented');
  }
}
`,
      },
      {
        path: 'src/index.ts',
        content: `export { FeatureFlagRegistry } from './feature-flag-registry.js';
`,
      },
    ],
    visibleTests: `import { beforeEach, describe, expect, it } from 'vitest';
import { FeatureFlagRegistry } from '../src/index.js';

describe('Singleton Pattern — FeatureFlagRegistry (Visible)', () => {
  beforeEach(() => {
    FeatureFlagRegistry.resetForTesting();
  });

  it('returns the exact same instance across calls', () => {
    const a = FeatureFlagRegistry.getInstance();
    const b = FeatureFlagRegistry.getInstance();
    expect(a).toBe(b);
  });

  it('shares flag updates across references and resets cleanly', () => {
    const writer = FeatureFlagRegistry.getInstance();
    writer.setFlag('darkMode', true);

    const reader = FeatureFlagRegistry.getInstance();
    expect(reader.isEnabled('darkMode')).toBe(true);
    expect(reader.isEnabled('unknownFlag')).toBe(false);

    FeatureFlagRegistry.resetForTesting();
    expect(FeatureFlagRegistry.getInstance().isEnabled('darkMode')).toBe(false);
  });
});
`,
    hiddenTests: `import { beforeEach, describe, expect, it } from 'vitest';
import { FeatureFlagRegistry } from '../src/index.js';

describe('Singleton Pattern — FeatureFlagRegistry (Hidden)', () => {
  beforeEach(() => {
    FeatureFlagRegistry.resetForTesting();
  });

  it('returns an isolated snapshot and validates flag keys', () => {
    const reg = FeatureFlagRegistry.getInstance();
    reg.setFlag('beta', true);
    const snap = reg.snapshot();
    snap.beta = false;
    expect(reg.isEnabled('beta')).toBe(true);
    expect(() => reg.setFlag('  ', true)).toThrow();
  });
});
`,
    structuralRules: [
      {
        kind: 'runtime-setter-or-collection',
        id: 'singleton-methods',
        label: 'FeatureFlagRegistry implements singleton & flag methods',
        targetFile: 'src/feature-flag-registry.ts',
        targetClassName: 'FeatureFlagRegistry',
        methodNames: ['getInstance', 'resetForTesting', 'setFlag', 'isEnabled', 'snapshot'],
        description: 'FeatureFlagRegistry must implement static accessors and flag operations.',
      },
    ],
    rubric: [
      { id: 'lifecycle', label: 'Singleton Lifecycle Control', description: 'Private constructor and lazy getInstance() work accurately.', weight: 50 },
      { id: 'safety', label: 'Defensive Snapshot & Validation', description: 'Snapshot isolation and key validation prevent corruption.', weight: 50 },
    ],
    hints: [
      { level: 1, title: 'Enforce private constructor and single static storage', content: 'Declare a private constructor and store the single shared instance privately inside the class (clearing or resetting it in the test reset method).' },
      { level: 2, title: 'Return a defensive copy from snapshot()', content: 'Store flags in a private key-value map and return a fresh copy in `snapshot()` so caller edits cannot mutate internal registry state.' },
    ],
    completionCriteria: ['Visible and hidden tests pass.', 'Direct instantiation outside the class is disallowed.'],
    aiFocusAreas: ['Private constructor enforcement.', 'Why Dependency Injection is usually preferred over Singleton in testable services.'],
    patternComparison: {
      title: 'Singleton vs. Composition-Root Dependency Injection',
      prompt: 'Explain how passing a plain `FeatureFlagService` instance via constructor injection differs from calling `FeatureFlagRegistry` globally everywhere.',
      takeaway: 'Dependency Injection gives you single-instance semantics in production while making parallel tests trivial without global reset hooks.',
    },
  },
  {
    id: 'prototype-workflow-template',
    title: 'Deep-Cloning Workflow Template Registry',
    patternId: 'prototype',
    category: 'creational',
    difficulty: 'beginner',
    mode: 'implement',
    summary:
      'Implement the Prototype Pattern to clone pre-configured CI/CD workflow templates deeply without sharing mutable step arrays or metadata.',
    description: `Cloning pre-configured templates lets teams spin up customized pipelines from canonical presets without re-running expensive setup or coupling callers to concrete template classes.

Implement \`Cloneable<T>\`, \`WorkflowTemplate\`, and \`TemplateRegistry\` ensuring that cloning produces completely independent copies of nested arrays and records.`,
    learningObjectives: [
      'Implement a Prototype `clone()` contract producing deep copies of nested mutable state.',
      'Build a dynamic prototype registry that instantiates objects by cloning registered presets.',
    ],
    requirements: [
      'Define `Cloneable<T>` declaring `clone()` returning `T`.',
      'Implement `WorkflowTemplate` holding `name`, ordered `steps`, and `env` key-value pairs with deep `clone()`.',
      'Implement `TemplateRegistry` exposing `register(key, prototype)` and `createFrom` / `create_from(key)` returning a fresh cloned `WorkflowTemplate`.',
      'Raise an error/exception if template lookup receives an unknown key or `register` receives an empty key.',
    ],
    constraints: [
      'Mutating `steps` or `env` on a cloned template must NEVER mutate the registered prototype or other clones.',
      'Code must compile cleanly under strict type checking without bypassing the type system.',
    ],
    expectedStructure: [
      'src/contracts.ts',
      'src/workflow-template.ts',
      'src/template-registry.ts',
      'src/index.ts',
    ],
    starterFiles: [
      {
        path: 'src/contracts.ts',
        content: `export interface Cloneable<T> {
  // TODO: Declare clone(): T
}
`,
      },
      {
        path: 'src/workflow-template.ts',
        content: `import type { Cloneable } from './contracts.js';

export class WorkflowTemplate implements Cloneable<WorkflowTemplate> {
  constructor(
    public name: string,
    public steps: string[],
    public env: Record<string, string>,
  ) {}

  clone(): WorkflowTemplate {
    throw new Error('Not implemented');
  }
}
`,
      },
      {
        path: 'src/template-registry.ts',
        content: `import type { WorkflowTemplate } from './workflow-template.js';

export class TemplateRegistry {
  // TODO: Register prototypes and create independent clones via createFrom(key)
  register(key: string, prototype: WorkflowTemplate): void {
    void key;
    void prototype;
    throw new Error('Not implemented');
  }

  createFrom(key: string): WorkflowTemplate {
    void key;
    throw new Error('Not implemented');
  }
}
`,
      },
      {
        path: 'src/index.ts',
        content: `export type { Cloneable } from './contracts.js';
export { WorkflowTemplate } from './workflow-template.js';
export { TemplateRegistry } from './template-registry.js';
`,
      },
    ],
    visibleTests: `import { describe, expect, it } from 'vitest';
import { TemplateRegistry, WorkflowTemplate } from '../src/index.js';

describe('Prototype Pattern — WorkflowTemplate (Visible)', () => {
  it('deep-clones steps and env without aliasing the prototype', () => {
    const base = new WorkflowTemplate('ci-node', ['install', 'test'], { NODE_ENV: 'test' });
    const copy = base.clone();

    copy.name = 'ci-custom';
    copy.steps.push('deploy');
    copy.env.REGION = 'us-east';

    expect(base.name).toBe('ci-node');
    expect(base.steps).toEqual(['install', 'test']);
    expect(base.env.REGION).toBeUndefined();
  });

  it('creates independent instances from TemplateRegistry', () => {
    const registry = new TemplateRegistry();
    registry.register('default', new WorkflowTemplate('default', ['lint'], { CI: 'true' }));

    const a = registry.createFrom('default');
    const b = registry.createFrom('default');
    a.steps.push('build');

    expect(a).not.toBe(b);
    expect(b.steps).toEqual(['lint']);
  });
});
`,
    hiddenTests: `import { describe, expect, it } from 'vitest';
import { TemplateRegistry, WorkflowTemplate } from '../src/index.js';

describe('Prototype Pattern — WorkflowTemplate (Hidden)', () => {
  it('isolates registered prototype even if caller mutates original after register()', () => {
    const registry = new TemplateRegistry();
    const original = new WorkflowTemplate('base', ['step-1'], { K: 'v1' });
    registry.register('base', original);

    original.steps.push('mutated-after-register');
    const cloned = registry.createFrom('base');
    expect(cloned.steps).toEqual(['step-1']);
  });

  it('throws on unknown template keys or blank registration keys', () => {
    const registry = new TemplateRegistry();
    expect(() => registry.createFrom('missing')).toThrow();
    expect(() =>
      registry.register('  ', new WorkflowTemplate('x', [], {})),
    ).toThrow();
  });
});
`,
    structuralRules: [
      {
        kind: 'abstraction-exists',
        id: 'cloneable-abstraction',
        label: 'Cloneable prototype contract defined',
        fileHint: 'src/contracts.ts',
        requiredMethods: ['clone'],
        minImplementors: 1,
        description: 'Cloneable<T> interface with clone() must be implemented by WorkflowTemplate.',
      },
      {
        kind: 'runtime-setter-or-collection',
        id: 'registry-api',
        label: 'TemplateRegistry manages prototype registration and cloning',
        targetFile: 'src/template-registry.ts',
        targetClassName: 'TemplateRegistry',
        methodNames: ['register', 'createFrom'],
        description: 'TemplateRegistry must expose register and createFrom.',
      },
    ],
    rubric: [
      { id: 'deep-copy', label: 'Deep Copy Isolation', description: 'Nested arrays and records are copied cleanly without aliasing.', weight: 60 },
      { id: 'registry', label: 'Registry Validation', description: 'Unknown keys and blank registrations throw clear errors.', weight: 40 },
    ],
    hints: [
      { level: 1, title: 'Clone nested lists and maps explicitly', content: 'Construct a fresh `WorkflowTemplate` with deep copies of `steps` and `env` inside `clone()`.' },
      { level: 2, title: 'Clone on register() too', content: 'Store `prototype.clone()` inside `TemplateRegistry.register()` so mutating the caller’s original object later cannot corrupt the registry.' },
    ],
    completionCriteria: ['All visible and hidden tests pass.', 'No shallow-copy aliasing exists across clones.'],
    aiFocusAreas: ['Shallow vs deep copy bugs.', 'Preserving object behavior/encapsulation vs raw data serialization.'],
    patternComparison: {
      title: 'Prototype Cloning vs. Factory Functions',
      prompt: 'Compare registering `WorkflowTemplate` prototypes against registering factory functions/callables that construct fresh `WorkflowTemplate` instances.',
      takeaway: 'Factory callables are often simpler when constructing from fixed code, whereas Prototype excels when users customize an existing instance at runtime and save it as a new preset.',
    },
  },
];
