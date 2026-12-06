import type { PatternDocumentation } from '@dp/shared';

export const STRUCTURAL_PATTERNS: PatternDocumentation[] = [
  {
    id: 'adapter',
    name: 'Adapter',
    category: 'structural',
    intent:
      'Convert the interface of a class into another interface clients expect. Adapter lets classes work together that couldn\'t otherwise because of incompatible interfaces.',
    authoritativeIntentSource:
      'Gamma, Helm, Johnson, Vlissides (GoF), Design Patterns (1994), p. 139',
    problem:
      'Application domain code expects a clean, stable interface (e.g. `PaymentGateway.charge()`), while an existing legacy module or third-party SDK exposes incompatible method signatures, parameter orders, or return types that you cannot or should not rewrite.',
    whenToUse: [
      'You want to use an existing class or third-party library whose interface does not match what your domain expects.',
      'You want to protect your core domain from vendor SDK churn by translating at an anti-corruption boundary.',
    ],
    whenNotToUse: [
      'You own both interfaces and can simply refactor the caller or callee directly.',
      'You are trying to simplify an entire complex subsystem of many classes (use Facade instead).',
    ],
    structure:
      'Object Adapter composes an instance of the Adaptee inside an Adapter class that implements the Target interface and delegates calls after translating inputs and outputs.',
    participants: [
      { name: 'Target', role: 'Defines the domain-specific interface that the Client uses.' },
      { name: 'Client', role: 'Collaborates with objects conforming to the Target interface.' },
      { name: 'Adaptee', role: 'Defines an existing interface that needs adapting.' },
      { name: 'Adapter', role: 'Adapts the interface of Adaptee to the Target interface.' },
    ],
    umlDiagram: {
      title: 'Adapter Structure (Object Adapter)',
      nodes: [
        {
          id: 'Client',
          name: 'Client',
          stereotype: 'class',
          attributes: [],
          methods: ['+ run(t: Target): void'],
          col: 0,
          row: 0,
        },
        {
          id: 'Target',
          name: 'Target',
          stereotype: 'interface',
          attributes: [],
          methods: ['+ request(): string'],
          col: 1,
          row: 0,
        },
        {
          id: 'Adapter',
          name: 'LegacyAdapter',
          stereotype: 'class',
          attributes: ['- adaptee: LegacySdk'],
          methods: ['+ request(): string'],
          col: 1,
          row: 2,
        },
        {
          id: 'Adaptee',
          name: 'LegacySdk',
          stereotype: 'class',
          attributes: [],
          methods: ['+ specificCall(): number'],
          col: 2,
          row: 2,
        },
      ],
      relationships: [
        { from: 'Client', to: 'Target', type: 'depends' },
        { from: 'Adapter', to: 'Target', type: 'implements' },
        { from: 'Adapter', to: 'Adaptee', type: 'associates', label: 'wraps' },
      ],
    },
    typescriptExample: {
      title: 'Adapting a Legacy Clock / Logger SDK (Explanatory Example)',
      explanation: 'Original TypeScript example translating a third-party `LegacyAnalytics` signature to an internal `TelemetrySink` interface.',
      code: `interface TelemetrySink {
  track(event: string, properties: Record<string, unknown>): void;
}

class LegacyAnalyticsSdk {
  sendMetric(metricName: string, jsonPayload: string): void {
    void metricName;
    void jsonPayload;
  }
}

class LegacyAnalyticsAdapter implements TelemetrySink {
  constructor(private readonly sdk: LegacyAnalyticsSdk) {}

  track(event: string, properties: Record<string, unknown>): void {
    this.sdk.sendMetric(event, JSON.stringify(properties));
  }
}`,
    },
    realWorldUseCases: [
      'Wrapping third-party payment, email, or storage SDKs behind internal ports.',
      'Integrating legacy XML/SOAP services into JSON-oriented domain layers.',
      'DOM/Node stream compatibility shims.',
    ],
    advantages: [
      'Separates interface/data translation from core domain business logic.',
      'Allows swapping vendor SDKs without touching domain consumers.',
    ],
    disadvantages: [
      'Increases indirection and small wrapper classes if overused inside internal code you control.',
      'Stack traces become deeper when multiple adapters translate across layers.',
    ],
    commonMistakes: [
      'Leaking Adaptee types or exceptions across the Adapter boundary.',
      'Adding business rules inside an Adapter instead of keeping it strictly as a translator.',
    ],
    relatedPatterns: ['bridge', 'decorator', 'facade', 'proxy'],
    references: [
      {
        title: 'Design Patterns: Elements of Reusable Object-Oriented Software',
        author: 'Gamma, Helm, Johnson, Vlissides (GoF)',
        note: 'Authoritative intent and Object vs. Class Adapter discussion (pp. 139–150).',
      },
    ],
  },
  {
    id: 'bridge',
    name: 'Bridge',
    category: 'structural',
    intent:
      'Decouple an abstraction from its implementation so that the two can vary independently.',
    authoritativeIntentSource:
      'Gamma, Helm, Johnson, Vlissides (GoF), Design Patterns (1994), p. 151',
    problem:
      'When a class hierarchy grows along two orthogonal dimensions (e.g., Message type: Alert/Report × Delivery channel: Email/Slack/SMS), inheritance produces a Cartesian explosion (`AlertEmail`, `AlertSlack`, `ReportEmail`, `ReportSlack`...).',
    whenToUse: [
      'You want to avoid permanent binding between an abstraction and its implementation.',
      'Both the abstractions and their implementations should be extensible via subclassing or composition independently.',
    ],
    whenNotToUse: [
      'There is only one dimension of variation (a single interface/strategy or plain inheritance is simpler).',
      'Abstractions and implementations are tightly coupled to a single platform with no planned variants.',
    ],
    structure:
      'An Abstraction holds a reference to an Implementor interface and delegates low-level work to it. RefinedAbstractions extend the high-level dimension; ConcreteImplementors implement the low-level platform dimension.',
    participants: [
      { name: 'Abstraction', role: 'Defines the high-level control interface and maintains a reference to an Implementor.' },
      { name: 'RefinedAbstraction', role: 'Extends the interface defined by Abstraction.' },
      { name: 'Implementor', role: 'Defines the interface for implementation classes.' },
      { name: 'ConcreteImplementor', role: 'Implements the Implementor interface for a specific platform or mechanism.' },
    ],
    umlDiagram: {
      title: 'Bridge Structure',
      nodes: [
        {
          id: 'Abstraction',
          name: 'Notification',
          stereotype: 'abstract',
          attributes: ['# channel: Channel'],
          methods: ['+ notify(msg: string): void'],
          col: 0,
          row: 0,
        },
        {
          id: 'Implementor',
          name: 'Channel',
          stereotype: 'interface',
          attributes: [],
          methods: ['+ send(title: string, body: string): void'],
          col: 2,
          row: 0,
        },
        {
          id: 'Refined',
          name: 'UrgentAlert',
          stereotype: 'class',
          attributes: [],
          methods: ['+ notify(msg: string): void'],
          col: 0,
          row: 2,
        },
        {
          id: 'ConcreteImpl',
          name: 'SlackChannel',
          stereotype: 'class',
          attributes: [],
          methods: ['+ send(title: string, body: string): void'],
          col: 2,
          row: 2,
        },
      ],
      relationships: [
        { from: 'Abstraction', to: 'Implementor', type: 'aggregates', label: 'delegates to' },
        { from: 'Refined', to: 'Abstraction', type: 'extends' },
        { from: 'ConcreteImpl', to: 'Implementor', type: 'implements' },
      ],
    },
    typescriptExample: {
      title: 'Notification Types × Delivery Channels (Explanatory Example)',
      explanation: 'Original TypeScript example avoiding M×N subclass explosion.',
      code: `interface DeliveryChannel {
  deliver(subject: string, body: string): string;
}

class EmailChannel implements DeliveryChannel {
  deliver(subject: string, body: string) {
    return \`[EMAIL] \${subject}: \${body}\`;
  }
}

abstract class Alert {
  constructor(protected readonly channel: DeliveryChannel) {}
  abstract dispatch(message: string): string;
}

class SecurityAlert extends Alert {
  dispatch(message: string): string {
    return this.channel.deliver('SECURITY', message.toUpperCase());
  }
}`,
    },
    realWorldUseCases: [
      'Cross-platform UI/rendering engines separating shapes from OS graphics backends.',
      'Domain workflows separated from persistence or messaging drivers.',
    ],
    advantages: [
      'Prevents M×N class explosion when two dimensions vary independently.',
      'Enables runtime switching of implementations.',
    ],
    disadvantages: [
      'Adds indirection if one of the two dimensions never actually varies.',
      'Up-front split across two hierarchies increases initial design complexity.',
    ],
    commonMistakes: [
      'Confusing Bridge (up-front architectural split of two hierarchies) with Adapter (retrofitting an incompatible API after the fact).',
      'Leaking platform-specific Implementor types into high-level Abstraction signatures.',
    ],
    relatedPatterns: ['adapter', 'strategy', 'abstract-factory'],
    references: [
      {
        title: 'Design Patterns: Elements of Reusable Object-Oriented Software',
        author: 'Gamma, Helm, Johnson, Vlissides (GoF)',
        note: 'Authoritative intent and structure (pp. 151–161).',
      },
    ],
  },
  {
    id: 'composite',
    name: 'Composite',
    category: 'structural',
    intent:
      'Compose objects into tree structures to represent part-whole hierarchies. Composite lets clients treat individual objects and compositions of objects uniformly.',
    authoritativeIntentSource:
      'Gamma, Helm, Johnson, Vlissides (GoF), Design Patterns (1994), p. 163',
    problem:
      'When modeling hierarchical data (file systems, UI component trees, nested permission rules, organizational charts), writing `if (node.isGroup)` checks everywhere makes client traversal brittle.',
    whenToUse: [
      'You want to represent part-whole hierarchies of objects.',
      'You want clients to ignore the difference between compositions of objects and individual objects.',
    ],
    whenNotToUse: [
      'Leaf nodes and container nodes share almost no meaningful common operations.',
      'Strict compile-time separation between containers and leaves is required everywhere.',
    ],
    structure:
      'A common Component interface defines operations shared by Leaves and Composites. Composite holds an array of Component children and implements operations by aggregating results recursively across its children.',
    participants: [
      { name: 'Component', role: 'Declares the interface for objects in the composition.' },
      { name: 'Leaf', role: 'Represents leaf objects in the composition with no children.' },
      { name: 'Composite', role: 'Defines behavior for components having children and stores child components.' },
    ],
    umlDiagram: {
      title: 'Composite Structure',
      nodes: [
        {
          id: 'Component',
          name: 'FsNode',
          stereotype: 'interface',
          attributes: ['+ name: string'],
          methods: ['+ sizeBytes(): number'],
          col: 1,
          row: 0,
        },
        {
          id: 'Leaf',
          name: 'FileNode',
          stereotype: 'class',
          attributes: ['- bytes: number'],
          methods: ['+ sizeBytes(): number'],
          col: 0,
          row: 2,
        },
        {
          id: 'Composite',
          name: 'DirectoryNode',
          stereotype: 'class',
          attributes: ['- children: FsNode[]'],
          methods: ['+ add(n: FsNode): void', '+ sizeBytes(): number'],
          col: 2,
          row: 2,
        },
      ],
      relationships: [
        { from: 'Leaf', to: 'Component', type: 'implements' },
        { from: 'Composite', to: 'Component', type: 'implements' },
        { from: 'Composite', to: 'Component', type: 'aggregates', label: 'children *' },
      ],
    },
    typescriptExample: {
      title: 'Recursive File System Size Calculation (Explanatory Example)',
      explanation: 'Original TypeScript example computing total byte size uniformly across files and nested directories.',
      code: `interface FsNode {
  readonly name: string;
  getSize(): number;
}

class FileLeaf implements FsNode {
  constructor(public readonly name: string, private readonly bytes: number) {}
  getSize(): number {
    return this.bytes;
  }
}

class DirectoryComposite implements FsNode {
  private readonly children: FsNode[] = [];
  constructor(public readonly name: string) {}

  add(node: FsNode): void {
    this.children.push(node);
  }

  getSize(): number {
    return this.children.reduce((sum, child) => sum + child.getSize(), 0);
  }
}`,
    },
    realWorldUseCases: [
      'AST nodes and expression trees.',
      'Boolean rule engines (`AndRule`, `OrRule`, `LeafPredicate`).',
      'UI widget trees and filesystem hierarchies.',
    ],
    advantages: [
      'Simplifies client code via uniform recursive traversal.',
      'Makes adding new Leaf or Composite types trivial.',
    ],
    disadvantages: [
      'Can make it harder to restrict what child types a Composite accepts without runtime checks.',
      'Over-generalizing the Component interface forces awkward no-op or throwing methods on Leaves.',
    ],
    commonMistakes: [
      'Putting `add`/`remove` on the Component interface when Leaves cannot meaningfully support them (forcing awkward throws) instead of keeping tree mutation on Composite.',
      'Not guarding against cycles when building mutable graphs.',
    ],
    relatedPatterns: ['decorator', 'iterator', 'visitor', 'flyweight'],
    references: [
      {
        title: 'Design Patterns: Elements of Reusable Object-Oriented Software',
        author: 'Gamma, Helm, Johnson, Vlissides (GoF)',
        note: 'Authoritative intent and design trade-offs (pp. 163–173).',
      },
    ],
  },
  {
    id: 'decorator',
    name: 'Decorator',
    category: 'structural',
    intent:
      'Attach additional responsibilities to an object dynamically. Decorators provide a flexible alternative to subclassing for extending functionality.',
    authoritativeIntentSource:
      'Gamma, Helm, Johnson, Vlissides (GoF), Design Patterns (1994), p. 175',
    problem:
      'Adding orthogonal cross-cutting features (compression, encryption, caching, retry, logging) via inheritance requires exponentially many subclasses for every combination.',
    whenToUse: [
      'You want to add responsibilities to individual objects dynamically and transparently without affecting other objects.',
      'Extension by subclassing is impractical due to combinatorial feature combinations.',
    ],
    whenNotToUse: [
      'The order of stacked decorators is fragile and opaque to callers without careful documentation.',
      'You need to alter the core interface (use Adapter) rather than wrap the same interface.',
    ],
    structure:
      'Decorator implements the same Component interface as the wrapped ConcreteComponent, holds a reference to a Component, and delegates to it while adding behavior before or after.',
    participants: [
      { name: 'Component', role: 'Defines the interface for objects that can have responsibilities added dynamically.' },
      { name: 'ConcreteComponent', role: 'Defines an object to which additional responsibilities can be attached.' },
      { name: 'Decorator', role: 'Maintains a reference to a Component and conforms to Component.' },
      { name: 'ConcreteDecorator', role: 'Adds responsibilities to the component.' },
    ],
    umlDiagram: {
      title: 'Decorator Structure',
      nodes: [
        {
          id: 'Component',
          name: 'HttpClient',
          stereotype: 'interface',
          attributes: [],
          methods: ['+ fetch(url: string): Promise<string>'],
          col: 1,
          row: 0,
        },
        {
          id: 'Concrete',
          name: 'FetchClient',
          stereotype: 'class',
          attributes: [],
          methods: ['+ fetch(url: string): Promise<string>'],
          col: 0,
          row: 2,
        },
        {
          id: 'Decorator',
          name: 'CachingClient',
          stereotype: 'class',
          attributes: ['- inner: HttpClient'],
          methods: ['+ fetch(url: string): Promise<string>'],
          col: 2,
          row: 2,
        },
      ],
      relationships: [
        { from: 'Concrete', to: 'Component', type: 'implements' },
        { from: 'Decorator', to: 'Component', type: 'implements' },
        { from: 'Decorator', to: 'Component', type: 'aggregates', label: 'wraps' },
      ],
    },
    typescriptExample: {
      title: 'Composable Data Source Decorators (Explanatory Example)',
      explanation: 'Original TypeScript example layering logging and uppercase transformation around a base reader.',
      code: `interface TextSource {
  read(): string;
}

class MemoryTextSource implements TextSource {
  constructor(private readonly text: string) {}
  read(): string {
    return this.text;
  }
}

class TrimDecorator implements TextSource {
  constructor(private readonly wrapped: TextSource) {}
  read(): string {
    return this.wrapped.read().trim();
  }
}

class PrefixDecorator implements TextSource {
  constructor(private readonly wrapped: TextSource, private readonly prefix: string) {}
  read(): string {
    return \`\${this.prefix}\${this.wrapped.read()}\`;
  }
}`,
    },
    realWorldUseCases: [
      'HTTP client middleware (retry, auth header injection, caching, metrics).',
      'Node.js stream wrappers (gzip, encryption, buffering).',
      'Repository caching layers.',
    ],
    advantages: [
      'Composes behaviors dynamically at runtime.',
      'Avoids combinatorial subclass hierarchies.',
    ],
    disadvantages: [
      'Many small wrapper objects can complicate stack traces and debugging.',
      'Behavior depends on wrapper stacking order.',
    ],
    commonMistakes: [
      'Breaking object identity assumptions (`x instanceof ConcreteComponent` fails when wrapped).',
      'Forgetting to forward all interface methods cleanly.',
    ],
    relatedPatterns: ['proxy', 'adapter', 'composite', 'strategy'],
    references: [
      {
        title: 'Design Patterns: Elements of Reusable Object-Oriented Software',
        author: 'Gamma, Helm, Johnson, Vlissides (GoF)',
        note: 'Authoritative intent and comparison with Proxy/Strategy (pp. 175–184).',
      },
    ],
  },
  {
    id: 'facade',
    name: 'Facade',
    category: 'structural',
    intent:
      'Provide a unified interface to a set of interfaces in a subsystem. Facade defines a higher-level interface that makes the subsystem easier to use.',
    authoritativeIntentSource:
      'Gamma, Helm, Johnson, Vlissides (GoF), Design Patterns (1994), p. 185',
    problem:
      'Complex subsystems require coordinating many low-level classes (tokenizers, caches, validators, formatters) in a fragile order, forcing every caller to duplicate orchestration boilerplate and couple directly to subsystem internals.',
    whenToUse: [
      'You want to provide a simple default entry point to a complex subsystem.',
      'You want to decouple callers from subsystem internals and layer an application cleanly.',
    ],
    whenNotToUse: [
      'The Facade turns into a bloated "God Object" holding all business logic instead of delegating to cohesive subsystem classes.',
      'The subsystem only consists of one or two simple classes that callers can invoke directly.',
    ],
    structure:
      'A Facade class exposes coarse-grained domain operations and orchestrates calls across multiple subsystem classes without hiding them from advanced callers who still need direct access.',
    participants: [
      { name: 'Facade', role: 'Knows which subsystem classes handle a request and delegates client requests appropriately.' },
      { name: 'SubsystemClasses', role: 'Implement subsystem functionality and have no knowledge of the Facade.' },
    ],
    umlDiagram: {
      title: 'Facade Structure',
      nodes: [
        {
          id: 'Client',
          name: 'Client',
          stereotype: 'class',
          attributes: [],
          methods: ['+ deploy(): void'],
          col: 0,
          row: 0,
        },
        {
          id: 'Facade',
          name: 'DeploymentFacade',
          stereotype: 'class',
          attributes: ['- compiler', '- packer', '- uploader'],
          methods: ['+ publish(dir: string): string'],
          col: 1,
          row: 0,
        },
        {
          id: 'SubA',
          name: 'Compiler',
          stereotype: 'class',
          attributes: [],
          methods: ['+ compile(): void'],
          col: 0,
          row: 2,
        },
        {
          id: 'SubB',
          name: 'Packer',
          stereotype: 'class',
          attributes: [],
          methods: ['+ bundle(): string'],
          col: 2,
          row: 2,
        },
      ],
      relationships: [
        { from: 'Client', to: 'Facade', type: 'depends' },
        { from: 'Facade', to: 'SubA', type: 'associates' },
        { from: 'Facade', to: 'SubB', type: 'associates' },
      ],
    },
    typescriptExample: {
      title: 'Order Checkout Facade (Explanatory Example)',
      explanation: 'Original TypeScript example coordinating inventory, tax calculation, and receipt generation behind one method.',
      code: `class InventoryService {
  reserve(sku: string): boolean { return sku.length > 0; }
}
class TaxCalculator {
  compute(amount: number): number { return Number((amount * 0.1).toFixed(2)); }
}

export class CheckoutFacade {
  constructor(
    private readonly inventory = new InventoryService(),
    private readonly tax = new TaxCalculator(),
  ) {}

  placeOrder(sku: string, subtotal: number) {
    if (!this.inventory.reserve(sku)) throw new Error('Out of stock');
    const taxAmount = this.tax.compute(subtotal);
    return { sku, subtotal, taxAmount, total: subtotal + taxAmount };
  }
}`,
    },
    realWorldUseCases: [
      'SDK entry points simplifying multi-step auth + signing + transport calls.',
      'Application service layers orchestrating repositories, validators, and events.',
    ],
    advantages: [
      'Reduces coupling between clients and subsystem classes.',
      'Improves ergonomics for the 90% common workflow.',
    ],
    disadvantages: [
      'Risk of becoming an oversized God class if responsibilities are not kept inside subsystem modules.',
      'Adds an extra wrapper layer that can drift out of sync with evolving subsystem APIs.',
    ],
    commonMistakes: [
      'Making the Facade reimplement subsystem logic instead of delegating.',
      'Preventing advanced callers from using subsystem classes directly when needed.',
    ],
    relatedPatterns: ['adapter', 'mediator', 'abstract-factory', 'singleton'],
    references: [
      {
        title: 'Design Patterns: Elements of Reusable Object-Oriented Software',
        author: 'Gamma, Helm, Johnson, Vlissides (GoF)',
        note: 'Authoritative intent and applicability (pp. 185–193).',
      },
    ],
  },
  {
    id: 'flyweight',
    name: 'Flyweight',
    category: 'structural',
    intent:
      'Use sharing to support large numbers of fine-grained objects efficiently.',
    authoritativeIntentSource:
      'Gamma, Helm, Johnson, Vlissides (GoF), Design Patterns (1994), p. 195',
    problem:
      'Rendering tens of thousands of objects (map tiles, font glyphs, syntax tokens) that duplicate identical immutable state (mesh, font metrics, color palette) exhausts RAM.',
    whenToUse: [
      'An application creates huge numbers of objects causing measurable memory pressure.',
      'Most object state can be split into shared immutable intrinsic state and per-occurrence extrinsic context.',
    ],
    whenNotToUse: [
      'You only have hundreds or a few thousand objects—premature Flyweight adds cache complexity for negligible memory savings.',
      'Object state is almost entirely unique per instance with no meaningful shared intrinsic properties.',
    ],
    structure:
      'Flyweight stores immutable intrinsic state and accepts extrinsic state via method arguments. A FlyweightFactory caches and returns shared Flyweight instances keyed by intrinsic properties.',
    participants: [
      { name: 'Flyweight', role: 'Declares an interface through which flyweights receive and act on extrinsic state.' },
      { name: 'ConcreteFlyweight', role: 'Stores sharable immutable intrinsic state.' },
      { name: 'FlyweightFactory', role: 'Creates and manages flyweight instances, ensuring proper sharing.' },
    ],
    umlDiagram: {
      title: 'Flyweight Structure',
      nodes: [
        {
          id: 'Factory',
          name: 'GlyphFactory',
          stereotype: 'class',
          attributes: ['- pool: Map<string, Glyph>'],
          methods: ['+ getGlyph(char: string, font: string): Glyph'],
          col: 0,
          row: 0,
        },
        {
          id: 'Flyweight',
          name: 'Glyph',
          stereotype: 'class',
          attributes: ['- char: string', '- font: string'],
          methods: ['+ render(x: number, y: number): string'],
          col: 2,
          row: 0,
        },
      ],
      relationships: [
        { from: 'Factory', to: 'Flyweight', type: 'aggregates', label: 'caches' },
      ],
    },
    typescriptExample: {
      title: 'Shared Syntax Token Style Pool (Explanatory Example)',
      explanation: 'Original TypeScript example sharing immutable token styles while passing line/column coordinates externally.',
      code: `class TokenStyle {
  constructor(public readonly kind: string, public readonly color: string) {
    Object.freeze(this);
  }
  format(lexeme: string, line: number): string {
    return \`[\${line}:\${this.color}] \${lexeme}\`;
  }
}

class TokenStyleFactory {
  private readonly cache = new Map<string, TokenStyle>();
  get(kind: string, color: string): TokenStyle {
    const key = \`\${kind}:\${color}\`;
    let style = this.cache.get(key);
    if (!style) {
      style = new TokenStyle(kind, color);
      this.cache.set(key, style);
    }
    return style;
  }
}`,
    },
    realWorldUseCases: [
      'Text editor glyph and syntax token caches.',
      'Game particle/terrain tile prototypes.',
      'String interning and connection metadata pools.',
    ],
    advantages: [
      'Dramatically cuts memory usage for massive object collections.',
      'Centralizes immutable shared configuration in a single canonical pool.',
    ],
    disadvantages: [
      'Trades CPU lookup and code complexity for RAM.',
      'Mutating shared intrinsic state causes subtle aliasing bugs.',
    ],
    commonMistakes: [
      'Allowing intrinsic flyweight fields to remain mutable.',
      'Applying Flyweight without profiling memory first.',
    ],
    relatedPatterns: ['composite', 'singleton', 'state', 'strategy'],
    references: [
      {
        title: 'Design Patterns: Elements of Reusable Object-Oriented Software',
        author: 'Gamma, Helm, Johnson, Vlissides (GoF)',
        note: 'Authoritative intent and intrinsic/extrinsic state split (pp. 195–206).',
      },
    ],
  },
  {
    id: 'proxy',
    name: 'Proxy',
    category: 'structural',
    intent:
      'Provide a surrogate or placeholder for another object to control access to it.',
    authoritativeIntentSource:
      'Gamma, Helm, Johnson, Vlissides (GoF), Design Patterns (1994), p. 207',
    problem:
      'You need to defer expensive initialization (virtual proxy), enforce authorization checks (protection proxy), cache results, or marshal calls over RPC (remote proxy) without polluting the core service or changing client contracts.',
    whenToUse: [
      'You need lazy instantiation, access control, rate limiting, or caching transparent to clients.',
      'The surrogate must conform to the exact same interface as the RealSubject.',
    ],
    whenNotToUse: [
      'You are stacking arbitrary reusable behaviors dynamically—Decorator may communicate intent better.',
      'There is no access control, caching, or lazy-loading concern—direct delegation adds pointless overhead.',
    ],
    structure:
      'Proxy implements the Subject interface, manages lifecycle or access checks, and forwards valid calls to a RealSubject instance.',
    participants: [
      { name: 'Subject', role: 'Defines the common interface for RealSubject and Proxy.' },
      { name: 'RealSubject', role: 'Defines the real object that the proxy represents.' },
      { name: 'Proxy', role: 'Maintains a reference to RealSubject and controls access to it.' },
    ],
    umlDiagram: {
      title: 'Proxy Structure',
      nodes: [
        {
          id: 'Subject',
          name: 'ReportStore',
          stereotype: 'interface',
          attributes: [],
          methods: ['+ read(id: string): string'],
          col: 1,
          row: 0,
        },
        {
          id: 'Real',
          name: 'DiskReportStore',
          stereotype: 'class',
          attributes: [],
          methods: ['+ read(id: string): string'],
          col: 0,
          row: 2,
        },
        {
          id: 'Proxy',
          name: 'AuthReportProxy',
          stereotype: 'class',
          attributes: ['- real: DiskReportStore', '- role: string'],
          methods: ['+ read(id: string): string'],
          col: 2,
          row: 2,
        },
      ],
      relationships: [
        { from: 'Real', to: 'Subject', type: 'implements' },
        { from: 'Proxy', to: 'Subject', type: 'implements' },
        { from: 'Proxy', to: 'Real', type: 'associates', label: 'controls access' },
      ],
    },
    typescriptExample: {
      title: 'Protection & Caching Proxy (Explanatory Example)',
      explanation: 'Original TypeScript example enforcing role authorization before delegating to the real repository.',
      code: `interface SecretVault {
  getSecret(key: string): string;
}

class InMemoryVault implements SecretVault {
  constructor(private readonly data: Record<string, string>) {}
  getSecret(key: string): string {
    return this.data[key] ?? '';
  }
}

class RoleCheckedVaultProxy implements SecretVault {
  constructor(
    private readonly realVault: SecretVault,
    private readonly role: 'admin' | 'viewer',
  ) {}

  getSecret(key: string): string {
    if (this.role !== 'admin') {
      throw new Error('Forbidden: admin role required');
    }
    return this.realVault.getSecret(key);
  }
}`,
    },
    realWorldUseCases: [
      'ORM lazy-loading proxies.',
      'Auth/ACL enforcement gateways.',
      'JavaScript ES6 `Proxy` for reactive state tracking.',
    ],
    advantages: [
      'Enforces access, caching, or lazy loading without modifying RealSubject.',
      'Transparent to clients programmed against the Subject interface.',
    ],
    disadvantages: [
      'Adds latency/indirection; hidden lazy-loading can cause unexpected I/O during property reads.',
      'Maintaining interface parity across large RealSubject contracts creates boilerplate.',
    ],
    commonMistakes: [
      'Bypassing the proxy by exposing direct references to RealSubject.',
      'Mixing Proxy (lifecycle/access control) with Adapter (interface translation).',
    ],
    relatedPatterns: ['decorator', 'adapter', 'facade'],
    references: [
      {
        title: 'Design Patterns: Elements of Reusable Object-Oriented Software',
        author: 'Gamma, Helm, Johnson, Vlissides (GoF)',
        note: 'Authoritative intent and proxy variants (pp. 207–217).',
      },
    ],
  },
];
