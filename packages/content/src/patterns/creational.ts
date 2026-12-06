import type { PatternDocumentation } from '@dp/shared';

export const CREATIONAL_PATTERNS: PatternDocumentation[] = [
  {
    id: 'factory-method',
    name: 'Factory Method',
    category: 'creational',
    intent:
      'Define an interface for creating an object, but let subclasses decide which class to instantiate. Factory Method lets a class defer instantiation to subclasses.',
    authoritativeIntentSource:
      'Gamma, Helm, Johnson, Vlissides (GoF), Design Patterns (1994), p. 107',
    problem:
      'A framework or application workflow knows when an object must be created and how to use it through a common interface, yet cannot anticipate the exact concrete class required until runtime or until a domain-specific subclass supplies it. Calling `new ConcreteProduct()` directly inside the workflow couples the workflow to concrete implementations and forces conditional branching whenever a new product variant is introduced.',
    whenToUse: [
      'A class cannot anticipate the exact class of objects it must create ahead of time.',
      'A class wants its subclasses or pluggable creators to specify the concrete objects it creates.',
      'You want to localize object-creation knowledge and eliminate `switch`/`if` chains scattered across business workflows.',
      'You are building an extensible library or SDK where users subclass a base workflow to supply custom collaborators.',
    ],
    whenNotToUse: [
      'Product creation is simple, unlikely to vary, and a direct constructor call or plain helper function suffices.',
      'You only need one product family with no shared template workflow—a simple factory function or dependency injection is lighter.',
      'Multiple coordinated families of products must be created together (prefer Abstract Factory).',
    ],
    structure:
      'An abstract Creator declares the factory method (`createProduct(): Product`) and implements core operations (`operate()`) solely in terms of the abstract Product interface. ConcreteCreators override the factory method to instantiate ConcreteProducts. Neither the Creator nor client code depends on ConcreteProduct classes.',
    participants: [
      {
        name: 'Product',
        role: 'Defines the interface of objects the factory method creates.',
      },
      {
        name: 'ConcreteProduct',
        role: 'Implements the Product interface for a specific variant.',
      },
      {
        name: 'Creator',
        role: 'Declares the factory method returning a Product and contains workflow logic relying on Product.',
      },
      {
        name: 'ConcreteCreator',
        role: 'Overrides the factory method to return an instance of a ConcreteProduct.',
      },
    ],
    umlDiagram: {
      title: 'Factory Method Structure',
      nodes: [
        {
          id: 'Creator',
          name: 'Creator',
          stereotype: 'abstract',
          attributes: [],
          methods: ['+ createProduct(): Product', '+ exportWorkflow(): string'],
          col: 0,
          row: 0,
        },
        {
          id: 'Product',
          name: 'Product',
          stereotype: 'interface',
          attributes: [],
          methods: ['+ execute(data: string): string'],
          col: 2,
          row: 0,
        },
        {
          id: 'ConcreteCreator',
          name: 'ConcreteCreator',
          stereotype: 'class',
          attributes: [],
          methods: ['+ createProduct(): Product'],
          col: 0,
          row: 2,
        },
        {
          id: 'ConcreteProduct',
          name: 'ConcreteProduct',
          stereotype: 'class',
          attributes: [],
          methods: ['+ execute(data: string): string'],
          col: 2,
          row: 2,
        },
      ],
      relationships: [
        { from: 'Creator', to: 'Product', type: 'depends', label: 'uses' },
        { from: 'ConcreteCreator', to: 'Creator', type: 'extends' },
        { from: 'ConcreteProduct', to: 'Product', type: 'implements' },
        { from: 'ConcreteCreator', to: 'ConcreteProduct', type: 'depends', label: 'creates' },
      ],
    },
    typescriptExample: {
      title: 'Extensible Notification Dispatcher (Explanatory Example)',
      explanation:
        'Original TypeScript example showing an abstract `NotificationDispatcher` whose `sendDigest` workflow delegates channel creation to subclasses without knowing concrete transport classes.',
      code: `interface Transport {
  deliver(recipient: string, body: string): { channel: string; accepted: boolean };
}

class EmailTransport implements Transport {
  deliver(recipient: string, body: string) {
    return { channel: 'email', accepted: recipient.includes('@') && body.length > 0 };
  }
}

class WebhookTransport implements Transport {
  deliver(recipient: string, body: string) {
    return { channel: 'webhook', accepted: recipient.startsWith('https://') && body.length > 0 };
  }
}

abstract class NotificationDispatcher {
  protected abstract createTransport(): Transport;

  sendDigest(recipient: string, lines: readonly string[]) {
    const transport = this.createTransport();
    const payload = lines.join('\\n');
    return transport.deliver(recipient, payload);
  }
}

class EmailDispatcher extends NotificationDispatcher {
  protected createTransport(): Transport {
    return new EmailTransport();
  }
}

class WebhookDispatcher extends NotificationDispatcher {
  protected createTransport(): Transport {
    return new WebhookTransport();
  }
}`,
    },
    realWorldUseCases: [
      'Cross-platform UI toolkits creating native buttons or dialogs per OS.',
      'Document and report exporters (CSV, JSON, PDF, XML) sharing validation and metadata pipelines.',
      'Parser or serializer frameworks creating format-specific readers/writers.',
      'Test harnesses subclassing production services to inject deterministic test doubles.',
    ],
    advantages: [
      'Eliminates tight coupling between creator workflows and concrete product classes.',
      'Satisfies Single Responsibility Principle by isolating product construction.',
      'Satisfies Open/Closed Principle: new product/creator pairs can be added without modifying the base creator.',
    ],
    disadvantages: [
      'Can increase class count when every product variant requires a parallel ConcreteCreator subclass.',
      'Simple parameterized factory functions in TypeScript may be cleaner if no shared creator state or inheritance hierarchy is needed.',
    ],
    commonMistakes: [
      'Putting a `switch` statement inside the base Creator that checks a type string and instantiates ConcreteProducts—this defeats the pattern.',
      'Returning a concrete class instead of the Product interface from the factory method.',
      'Creating a subclass hierarchy when passing a factory callback `() => Product` via constructor injection would be simpler.',
    ],
    relatedPatterns: ['abstract-factory', 'template-method', 'prototype'],
    references: [
      {
        title: 'Design Patterns: Elements of Reusable Object-Oriented Software',
        author: 'Gamma, Helm, Johnson, Vlissides (GoF)',
        note: 'Authoritative intent, participants, and applicability (pp. 107–116).',
      },
      {
        title: 'Refactoring.Guru — Factory Method',
        author: 'Alexander Shvets',
        note: 'Structural motivation and trade-off comparisons.',
      },
    ],
  },
  {
    id: 'abstract-factory',
    name: 'Abstract Factory',
    category: 'creational',
    intent:
      'Provide an interface for creating families of related or dependent objects without specifying their concrete classes.',
    authoritativeIntentSource:
      'Gamma, Helm, Johnson, Vlissides (GoF), Design Patterns (1994), p. 87',
    problem:
      'An application must work with multiple variants of a cohesive family of objects (for example, UI widgets across Light/Dark themes or cloud storage/queue/secrets clients across AWS/GCP/Local). Creating individual parts ad-hoc risks mixing incompatible variants from different families.',
    whenToUse: [
      'A system must be independent of how its product families are created, composed, and represented.',
      'A family of related product objects is designed to be used together, and you must enforce that constraint.',
      'You want to reveal only interfaces of a product library while hiding concrete implementations.',
    ],
    whenNotToUse: [
      'Products do not belong to coordinated families and vary independently.',
      'You frequently add new product types to the family (adding a new method to AbstractFactory breaks every concrete factory implementation).',
    ],
    structure:
      'AbstractFactory declares creation methods for each abstract product (`createButton`, `createCheckbox`). ConcreteFactories implement those methods to produce matching ConcreteProducts belonging to one cohesive family. Clients interact solely with AbstractFactory and abstract Product interfaces.',
    participants: [
      { name: 'AbstractFactory', role: 'Declares an interface for operations that create abstract product objects.' },
      { name: 'ConcreteFactory', role: 'Implements operations to create concrete product objects of one family.' },
      { name: 'AbstractProduct', role: 'Declares an interface for a type of product object.' },
      { name: 'ConcreteProduct', role: 'Implements the AbstractProduct interface for a specific family.' },
      { name: 'Client', role: 'Uses only interfaces declared by AbstractFactory and AbstractProduct.' },
    ],
    umlDiagram: {
      title: 'Abstract Factory Structure',
      nodes: [
        {
          id: 'AbstractFactory',
          name: 'UiKitFactory',
          stereotype: 'interface',
          attributes: [],
          methods: ['+ createButton(): Button', '+ createInput(): TextInput'],
          col: 0,
          row: 0,
        },
        {
          id: 'Button',
          name: 'Button',
          stereotype: 'interface',
          attributes: [],
          methods: ['+ render(): string'],
          col: 2,
          row: 0,
        },
        {
          id: 'ConcreteFactory',
          name: 'DarkUiFactory',
          stereotype: 'class',
          attributes: [],
          methods: ['+ createButton(): Button', '+ createInput(): TextInput'],
          col: 0,
          row: 2,
        },
        {
          id: 'ConcreteButton',
          name: 'DarkButton',
          stereotype: 'class',
          attributes: [],
          methods: ['+ render(): string'],
          col: 2,
          row: 2,
        },
      ],
      relationships: [
        { from: 'ConcreteFactory', to: 'AbstractFactory', type: 'implements' },
        { from: 'ConcreteButton', to: 'Button', type: 'implements' },
        { from: 'AbstractFactory', to: 'Button', type: 'depends', label: 'returns' },
        { from: 'ConcreteFactory', to: 'ConcreteButton', type: 'depends', label: 'creates' },
      ],
    },
    typescriptExample: {
      title: 'Cloud Infrastructure Adapter Family (Explanatory Example)',
      explanation:
        'Original TypeScript example ensuring blob storage and message queue adapters always come from a matching provider family.',
      code: `interface BlobStore {
  put(key: string, data: string): string;
}
interface MessageQueue {
  publish(topic: string, payload: string): string;
}
interface CloudAdapterFactory {
  createBlobStore(): BlobStore;
  createQueue(): MessageQueue;
}

class LocalAdapterFactory implements CloudAdapterFactory {
  createBlobStore(): BlobStore {
    return { put: (key, data) => \`local://\${key}(\${data.length}b)\` };
  }
  createQueue(): MessageQueue {
    return { publish: (topic, payload) => \`local-queue[\${topic}]:\${payload}\` };
  }
}

function bootstrapWorker(factory: CloudAdapterFactory) {
  const store = factory.createBlobStore();
  const queue = factory.createQueue();
  const uri = store.put('job-1', '{"ok":true}');
  return queue.publish('jobs', uri);
}`,
    },
    realWorldUseCases: [
      'Multi-cloud provider abstractions (storage + queue + telemetry per provider).',
      'Database driver suites (connection + query builder + transaction manager per SQL dialect).',
      'Themeable or multi-platform design systems.',
    ],
    advantages: [
      'Guarantees product compatibility within a family.',
      'Isolates concrete classes from client code.',
      'Swapping entire product families is a single composition-root change.',
    ],
    disadvantages: [
      'Adding a new kind of product requires updating the AbstractFactory interface and all ConcreteFactories.',
      'Introduces many interfaces and classes if families are small.',
    ],
    commonMistakes: [
      'Returning concrete types instead of abstract product interfaces from factory methods.',
      'Using Abstract Factory when products are unrelated and do not need family consistency.',
    ],
    relatedPatterns: ['factory-method', 'prototype', 'singleton'],
    references: [
      {
        title: 'Design Patterns: Elements of Reusable Object-Oriented Software',
        author: 'Gamma, Helm, Johnson, Vlissides (GoF)',
        note: 'Authoritative intent and structure (pp. 87–95).',
      },
    ],
  },
  {
    id: 'builder',
    name: 'Builder',
    category: 'creational',
    intent:
      'Separate the construction of a complex object from its representation so that the same construction process can create different representations.',
    authoritativeIntentSource:
      'Gamma, Helm, Johnson, Vlissides (GoF), Design Patterns (1994), p. 97',
    problem:
      'Constructing a complex object with many optional parameters, nested components, or step-by-step validation leads to telescoping constructors (`new Query(a, b, undefined, true, null, 10)`) or partially initialized mutable objects in an inconsistent state.',
    whenToUse: [
      'An object requires multi-step construction with optional configurations or strict invariants validated on `build()`.',
      'You want to construct immutable objects cleanly without huge parameter lists.',
      'The same construction sequence should produce different representations (e.g., AST vs. formatted SQL string).',
    ],
    whenNotToUse: [
      'In TypeScript, a simple options object `{ host, port, tls?: boolean }` with sensible defaults already solves optional parameters cleanly.',
      'The object has only 2–3 required fields and no multi-step assembly invariants.',
    ],
    structure:
      'A Builder interface (or fluent concrete Builder) accumulates configuration steps (`setHost`, `addHeader`, `withTimeout`) and exposes a `build()` method that validates invariants and produces the final Product. An optional Director encapsulates reusable construction recipes.',
    participants: [
      { name: 'Builder', role: 'Specifies an interface for creating parts of a Product object.' },
      { name: 'ConcreteBuilder', role: 'Constructs and assembles parts and returns the completed Product.' },
      { name: 'Director', role: 'Optional coordinator executing construction steps in a specific order.' },
      { name: 'Product', role: 'Represents the complex object under construction.' },
    ],
    umlDiagram: {
      title: 'Builder Structure',
      nodes: [
        {
          id: 'Director',
          name: 'Director',
          stereotype: 'class',
          attributes: [],
          methods: ['+ constructStandard(b: Builder): void'],
          col: 0,
          row: 0,
        },
        {
          id: 'Builder',
          name: 'Builder',
          stereotype: 'interface',
          attributes: [],
          methods: ['+ stepA(): this', '+ stepB(): this', '+ build(): Product'],
          col: 1,
          row: 0,
        },
        {
          id: 'ConcreteBuilder',
          name: 'HttpRequestBuilder',
          stereotype: 'class',
          attributes: ['- state: Partial<Request>'],
          methods: ['+ stepA(): this', '+ stepB(): this', '+ build(): Request'],
          col: 1,
          row: 2,
        },
        {
          id: 'Product',
          name: 'HttpRequest',
          stereotype: 'class',
          attributes: ['+ url: string', '+ headers: Record'],
          methods: [],
          col: 2,
          row: 2,
        },
      ],
      relationships: [
        { from: 'Director', to: 'Builder', type: 'associates', label: 'directs' },
        { from: 'ConcreteBuilder', to: 'Builder', type: 'implements' },
        { from: 'ConcreteBuilder', to: 'Product', type: 'depends', label: 'builds' },
      ],
    },
    typescriptExample: {
      title: 'Validated SQL Select Query Builder (Explanatory Example)',
      explanation:
        'Original fluent builder enforcing required table selection and immutable output on `build()`.',
      code: `interface SelectQuery {
  readonly table: string;
  readonly columns: readonly string[];
  readonly limit?: number;
}

class SelectQueryBuilder {
  private tableName?: string;
  private selectedColumns: string[] = ['*'];
  private rowLimit?: number;

  from(table: string): this {
    this.tableName = table.trim();
    return this;
  }

  select(...columns: string[]): this {
    if (columns.length > 0) this.selectedColumns = [...columns];
    return this;
  }

  limit(count: number): this {
    if (!Number.isInteger(count) || count <= 0) {
      throw new Error('Limit must be a positive integer');
    }
    this.rowLimit = count;
    return this;
  }

  build(): SelectQuery {
    if (!this.tableName) throw new Error('Table name is required');
    return Object.freeze({
      table: this.tableName,
      columns: Object.freeze([...this.selectedColumns]),
      limit: this.rowLimit,
    });
  }
}`,
    },
    realWorldUseCases: [
      'SQL query builders (Knex, Drizzle query composition).',
      'HTTP request / OpenAPI / Docker command builders.',
      'Test data builders for domain fixtures.',
    ],
    advantages: [
      'Keeps complex construction readable and self-documenting.',
      'Centralizes invariant validation before an object becomes observable.',
      'Enables immutable final products.',
    ],
    disadvantages: [
      'More boilerplate than plain TypeScript options objects for simple structs.',
      'Mutable builder instances can leak state if reused without resetting.',
    ],
    commonMistakes: [
      'Forgetting to validate required fields or cross-field invariants inside `build()`.',
      'Using a fluent Builder in TypeScript when a typed config object `{ ...defaults, ...overrides }` is clearer.',
    ],
    relatedPatterns: ['abstract-factory', 'composite', 'prototype'],
    references: [
      {
        title: 'Design Patterns: Elements of Reusable Object-Oriented Software',
        author: 'Gamma, Helm, Johnson, Vlissides (GoF)',
        note: 'Authoritative intent and structure (pp. 97–106).',
      },
    ],
  },
  {
    id: 'singleton',
    name: 'Singleton',
    category: 'creational',
    intent:
      'Ensure a class only has one instance, and provide a global point of access to it.',
    authoritativeIntentSource:
      'Gamma, Helm, Johnson, Vlissides (GoF), Design Patterns (1994), p. 127',
    problem:
      'Certain resources—such as a hardware device driver, connection pool, or process-wide configuration registry—must exist once per process. However, global singletons also introduce hidden global state, which harms testability and modularity.',
    whenToUse: [
      'There must be exactly one instance of a resource coordinator accessible from a well-known point.',
      'When dependency injection at the composition root is unavailable or impractical (rare in modern TypeScript).',
    ],
    whenNotToUse: [
      'As a convenient global variable container for shared mutable application state.',
      'When unit tests need isolated instances with different configurations—prefer DI and single-instance lifetime managed by the composition root.',
    ],
    structure:
      'A class declares a private constructor and holds a static private reference to its sole instance, exposed through a static `getInstance()` accessor that lazily creates the instance once.',
    participants: [
      {
        name: 'Singleton',
        role: 'Defines a `getInstance()` operation that lets clients access its unique instance and controls instantiation.',
      },
      {
        name: 'Client',
        role: 'Accesses the unique instance via `Singleton.getInstance()`.',
      },
    ],
    umlDiagram: {
      title: 'Singleton Structure',
      nodes: [
        {
          id: 'Singleton',
          name: 'ConfigRegistry',
          stereotype: 'class',
          attributes: ['- instance: ConfigRegistry | null'],
          methods: ['- constructor()', '+ getInstance(): ConfigRegistry', '+ get(key: string): string'],
          col: 0,
          row: 0,
        },
        {
          id: 'Client',
          name: 'Client',
          stereotype: 'class',
          attributes: [],
          methods: ['+ run(): void'],
          col: 2,
          row: 0,
        },
      ],
      relationships: [
        { from: 'Client', to: 'Singleton', type: 'depends', label: 'getInstance()' },
      ],
    },
    typescriptExample: {
      title: 'Lazy Singleton vs. Module Scope (Explanatory Example)',
      explanation:
        'Original TypeScript example demonstrating private constructor enforcement while highlighting why DI is usually preferable for testability.',
      code: `export class MetricsRegistry {
  private static instance: MetricsRegistry | null = null;
  private readonly counters = new Map<string, number>();

  private constructor() {}

  static getInstance(): MetricsRegistry {
    if (!MetricsRegistry.instance) {
      MetricsRegistry.instance = new MetricsRegistry();
    }
    return MetricsRegistry.instance;
  }

  increment(metric: string): number {
    const next = (this.counters.get(metric) ?? 0) + 1;
    this.counters.set(metric, next);
    return next;
  }

  snapshot(): Record<string, number> {
    return Object.fromEntries(this.counters);
  }
}`,
    },
    realWorldUseCases: [
      'Process-wide logging or telemetry sinks when DI is absent.',
      'Hardware/OS handle wrappers.',
      'In Node.js/TypeScript, ES module evaluation caches exports once, though DI containers provide cleaner lifecycle control.',
    ],
    advantages: [
      'Guarantees controlled access to a sole instance.',
      'Supports lazy initialization on first use.',
    ],
    disadvantages: [
      'Creates hidden dependencies across modules.',
      'Makes parallel unit testing difficult due to shared mutable state.',
      'Violates Single Responsibility Principle by combining domain logic with lifecycle control.',
    ],
    commonMistakes: [
      'Using Singleton for everything (the "Singletonitis" anti-pattern) instead of passing dependencies through constructors.',
      'Forgetting that two module resolution paths or bundled copies in Node can instantiate two separate "singletons".',
    ],
    relatedPatterns: ['abstract-factory', 'facade', 'flyweight'],
    references: [
      {
        title: 'Design Patterns: Elements of Reusable Object-Oriented Software',
        author: 'Gamma, Helm, Johnson, Vlissides (GoF)',
        note: 'Authoritative intent and consequences (pp. 127–134).',
      },
    ],
  },
  {
    id: 'prototype',
    name: 'Prototype',
    category: 'creational',
    intent:
      'Specify the kinds of objects to create using a prototypical instance, and create new objects by copying this prototype.',
    authoritativeIntentSource:
      'Gamma, Helm, Johnson, Vlissides (GoF), Design Patterns (1994), p. 117',
    problem:
      'Creating an object from scratch may be expensive (e.g., parsing templates, compiling rules) or require reproducing runtime state of an already-configured instance without coupling the caller to its concrete class.',
    whenToUse: [
      'Classes to instantiate are specified dynamically at runtime (e.g., in a prototype registry).',
      'You want to avoid building a parallel factory hierarchy matching a product hierarchy.',
      'Cloning a pre-configured object is cheaper or cleaner than re-running complex setup.',
    ],
    whenNotToUse: [
      'Objects hold non-clonable external resources (open sockets, file handles) or deep cyclic graphs that complicate copying.',
      'A plain constructor or object spread `{ ...obj }` suffices for flat value objects.',
    ],
    structure:
      'A Prototype interface declares `clone(): Prototype`. ConcretePrototypes implement `clone()` (handling deep vs. shallow copying carefully) and return an independent copy of themselves.',
    participants: [
      { name: 'Prototype', role: 'Declares an interface for cloning itself.' },
      { name: 'ConcretePrototype', role: 'Implements an operation for cloning itself.' },
      { name: 'Client', role: 'Creates a new object by asking a prototype to clone itself.' },
    ],
    umlDiagram: {
      title: 'Prototype Structure',
      nodes: [
        {
          id: 'Prototype',
          name: 'Prototype<T>',
          stereotype: 'interface',
          attributes: [],
          methods: ['+ clone(): T'],
          col: 1,
          row: 0,
        },
        {
          id: 'ConcretePrototype',
          name: 'WorkflowTemplate',
          stereotype: 'class',
          attributes: ['- steps: string[]', '- retries: number'],
          methods: ['+ clone(): WorkflowTemplate'],
          col: 1,
          row: 2,
        },
      ],
      relationships: [
        { from: 'ConcretePrototype', to: 'Prototype', type: 'implements' },
      ],
    },
    typescriptExample: {
      title: 'Deep-Cloning Document Template Registry (Explanatory Example)',
      explanation:
        'Original TypeScript example demonstrating independent deep cloning of nested configuration arrays.',
      code: `interface Cloneable<T> {
  clone(): T;
}

class DocumentTemplate implements Cloneable<DocumentTemplate> {
  constructor(
    public title: string,
    public sections: string[],
    public metadata: Record<string, string>,
  ) {}

  clone(): DocumentTemplate {
    return new DocumentTemplate(
      this.title,
      [...this.sections],
      { ...this.metadata },
    );
  }
}

const baseSpec = new DocumentTemplate('RFC', ['Context', 'Proposal'], { status: 'draft' });
const copy = baseSpec.clone();
copy.sections.push('Security'); // Does not mutate baseSpec.sections`,
    },
    realWorldUseCases: [
      'Document, workflow, or game-entity preset registries.',
      'Snapshots before speculative edits.',
      'JavaScript prototype delegation and `structuredClone`.',
    ],
    advantages: [
      'Hides concrete product classes from clients.',
      'Avoids subclass explosion of Creator hierarchies.',
      'Allows adding/removing prototypes at runtime.',
    ],
    disadvantages: [
      'Deep cloning complex object graphs with circular references or private fields can be error-prone.',
      'Objects holding external OS handles, timers, or sockets cannot be safely cloned without explicit re-initialization.',
    ],
    commonMistakes: [
      'Doing a shallow `{ ...this }` or `Object.assign` copy when nested arrays/maps are mutated later.',
      'Forgetting to preserve class methods/prototype chain when cloning via `JSON.parse(JSON.stringify(...))` or `structuredClone`.',
    ],
    relatedPatterns: ['abstract-factory', 'composite', 'memento'],
    references: [
      {
        title: 'Design Patterns: Elements of Reusable Object-Oriented Software',
        author: 'Gamma, Helm, Johnson, Vlissides (GoF)',
        note: 'Authoritative intent and implementation notes (pp. 117–126).',
      },
    ],
  },
];
