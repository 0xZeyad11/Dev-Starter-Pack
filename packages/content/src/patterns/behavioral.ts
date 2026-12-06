import type { PatternDocumentation } from '@dp/shared';

export const BEHAVIORAL_PATTERNS: PatternDocumentation[] = [
  {
    id: 'chain-of-responsibility',
    name: 'Chain of Responsibility',
    category: 'behavioral',
    intent:
      'Avoid coupling the sender of a request to its receiver by giving more than one object a chance to handle the request. Chain the receiving objects and pass the request along the chain until an object handles it.',
    authoritativeIntentSource:
      'Gamma, Helm, Johnson, Vlissides (GoF), Design Patterns (1994), p. 223',
    problem:
      'A request needs to pass through a configurable sequence of checks or handlers (authentication, rate limiting, schema validation, fallback routing) without hardcoding all handlers into one giant conditional function.',
    whenToUse: [
      'More than one handler may process a request and the handler is determined dynamically.',
      'You want to issue a request without coupling the sender to a specific concrete receiver.',
      'The set and order of handlers should be configurable at runtime.',
    ],
    whenNotToUse: [
      'Every request has a single known deterministic handler.',
      'Requests silently falling off the end of the chain would mask critical errors.',
    ],
    structure:
      'Handler defines an optional `setNext(handler)` link and `handle(request)`. ConcreteHandlers either process the request, short-circuit, or forward to the next handler.',
    participants: [
      { name: 'Handler', role: 'Defines an interface for handling requests and optionally implements the successor link.' },
      { name: 'ConcreteHandler', role: 'Handles requests it is responsible for or forwards them to its successor.' },
      { name: 'Client', role: 'Initiates the request to a ConcreteHandler on the chain.' },
    ],
    umlDiagram: {
      title: 'Chain of Responsibility Structure',
      nodes: [
        {
          id: 'Handler',
          name: 'MiddlewareHandler',
          stereotype: 'abstract',
          attributes: ['- next?: MiddlewareHandler'],
          methods: ['+ setNext(h): MiddlewareHandler', '+ handle(req): Result'],
          col: 1,
          row: 0,
        },
        {
          id: 'ConcreteA',
          name: 'AuthHandler',
          stereotype: 'class',
          attributes: [],
          methods: ['+ handle(req): Result'],
          col: 0,
          row: 2,
        },
        {
          id: 'ConcreteB',
          name: 'RateLimitHandler',
          stereotype: 'class',
          attributes: [],
          methods: ['+ handle(req): Result'],
          col: 2,
          row: 2,
        },
      ],
      relationships: [
        { from: 'Handler', to: 'Handler', type: 'associates', label: 'next' },
        { from: 'ConcreteA', to: 'Handler', type: 'extends' },
        { from: 'ConcreteB', to: 'Handler', type: 'extends' },
      ],
    },
    typescriptExample: {
      title: 'HTTP Request Validation Chain (Explanatory Example)',
      explanation: 'Original TypeScript example chaining authentication and payload checks with explicit terminal behavior.',
      code: `interface HttpRequest {
  token?: string;
  bodySize: number;
}

abstract class RequestHandler {
  private next?: RequestHandler;
  setNext(handler: RequestHandler): RequestHandler {
    this.next = handler;
    return handler;
  }
  handle(req: HttpRequest): string {
    return this.next ? this.next.handle(req) : '200 OK';
  }
}

class TokenHandler extends RequestHandler {
  override handle(req: HttpRequest): string {
    if (!req.token) return '401 Unauthorized';
    return super.handle(req);
  }
}

class SizeLimitHandler extends RequestHandler {
  override handle(req: HttpRequest): string {
    if (req.bodySize > 1024) return '413 Payload Too Large';
    return super.handle(req);
  }
}`,
    },
    realWorldUseCases: [
      'Express/Koa HTTP middleware pipelines.',
      'Approval workflows (team lead → director → VP).',
      'Event bubbling in UI trees.',
    ],
    advantages: [
      'Decouples request senders from receivers.',
      'Allows dynamic reordering and composition of handlers.',
    ],
    disadvantages: [
      'A request can go unhandled if no terminal fallback is defined.',
      'Deep chains can make call-flow debugging harder.',
    ],
    commonMistakes: [
      'Creating accidental cycles in `setNext` links.',
      'Forgetting to return `super.handle(req)` when forwarding.',
    ],
    relatedPatterns: ['composite', 'decorator', 'command'],
    references: [
      {
        title: 'Design Patterns: Elements of Reusable Object-Oriented Software',
        author: 'Gamma, Helm, Johnson, Vlissides (GoF)',
        note: 'Authoritative intent and structure (pp. 223–232).',
      },
    ],
  },
  {
    id: 'command',
    name: 'Command',
    category: 'behavioral',
    intent:
      'Encapsulate a request as an object, thereby letting you parameterize clients with different requests, queue or log requests, and support undoable operations.',
    authoritativeIntentSource:
      'Gamma, Helm, Johnson, Vlissides (GoF), Design Patterns (1994), p. 233',
    problem:
      'When UI buttons, job queues, or CLI dispatchers directly invoke receiver methods, you cannot easily queue actions, retry them, persist an audit log, or undo/redo state changes.',
    whenToUse: [
      'You need undo/redo history, transactional rollbacks, or macro recording.',
      'You want to queue, schedule, or serialize requests to run later.',
    ],
    whenNotToUse: [
      'Simple synchronous callbacks with no queuing, logging, or undo requirements (a plain function suffices).',
      'The extra Command classes add indirection where actions are trivial one-off handlers.',
    ],
    structure:
      'A Command interface declares `execute()` (and optionally `undo()`). ConcreteCommands bind a Receiver with specific parameters. An Invoker stores/triggers Commands without knowing Receiver details.',
    participants: [
      { name: 'Command', role: 'Declares an interface for executing an operation.' },
      { name: 'ConcreteCommand', role: 'Defines a binding between a Receiver object and an action.' },
      { name: 'Invoker', role: 'Asks the command to carry out the request and tracks history.' },
      { name: 'Receiver', role: 'Knows how to perform the work associated with carrying out a request.' },
    ],
    umlDiagram: {
      title: 'Command Structure',
      nodes: [
        {
          id: 'Invoker',
          name: 'CommandBus',
          stereotype: 'class',
          attributes: ['- history: Command[]'],
          methods: ['+ dispatch(cmd: Command): void', '+ undoLast(): void'],
          col: 0,
          row: 0,
        },
        {
          id: 'Command',
          name: 'Command',
          stereotype: 'interface',
          attributes: [],
          methods: ['+ execute(): void', '+ undo(): void'],
          col: 2,
          row: 0,
        },
        {
          id: 'ConcreteCommand',
          name: 'InsertTextCommand',
          stereotype: 'class',
          attributes: ['- doc: TextDoc', '- text: string'],
          methods: ['+ execute(): void', '+ undo(): void'],
          col: 2,
          row: 2,
        },
        {
          id: 'Receiver',
          name: 'TextDoc',
          stereotype: 'class',
          attributes: ['+ content: string'],
          methods: ['+ append(s: string): void', '+ truncate(n: number): void'],
          col: 0,
          row: 2,
        },
      ],
      relationships: [
        { from: 'Invoker', to: 'Command', type: 'aggregates', label: 'triggers' },
        { from: 'ConcreteCommand', to: 'Command', type: 'implements' },
        { from: 'ConcreteCommand', to: 'Receiver', type: 'associates', label: 'acts on' },
      ],
    },
    typescriptExample: {
      title: 'Undoable Text Editor Command Stack (Explanatory Example)',
      explanation: 'Original TypeScript example demonstrating reversible commands with an invoker history stack.',
      code: `interface UndoableCommand {
  execute(): void;
  undo(): void;
}

class TextBuffer {
  value = '';
}

class AppendCommand implements UndoableCommand {
  constructor(private readonly buffer: TextBuffer, private readonly text: string) {}
  execute(): void {
    this.buffer.value += this.text;
  }
  undo(): void {
    this.buffer.value = this.buffer.value.slice(0, -this.text.length);
  }
}

class EditorHistory {
  private readonly stack: UndoableCommand[] = [];
  run(cmd: UndoableCommand): void {
    cmd.execute();
    this.stack.push(cmd);
  }
  undo(): void {
    this.stack.pop()?.undo();
  }
}`,
    },
    realWorldUseCases: [
      'Undo/redo stacks in IDEs, CAD, and design tools.',
      'Background task queues and CQRS command buses.',
      'Database migrations (up/down).',
    ],
    advantages: [
      'Decouples invoker from receiver.',
      'Enables undo, queuing, logging, and macro composition.',
    ],
    disadvantages: [
      'Increases class count when every small action becomes a class.',
      'Debugging indirect command execution queues is less linear than direct method calls.',
    ],
    commonMistakes: [
      'Putting business logic in the Invoker instead of Receivers/Commands.',
      'Failing to capture pre-execution state needed for accurate `undo()`.',
    ],
    relatedPatterns: ['memento', 'composite', 'chain-of-responsibility'],
    references: [
      {
        title: 'Design Patterns: Elements of Reusable Object-Oriented Software',
        author: 'Gamma, Helm, Johnson, Vlissides (GoF)',
        note: 'Authoritative intent and structure (pp. 233–242).',
      },
    ],
  },
  {
    id: 'iterator',
    name: 'Iterator',
    category: 'behavioral',
    intent:
      'Provide a way to access the elements of an aggregate object sequentially without exposing its underlying representation.',
    authoritativeIntentSource:
      'Gamma, Helm, Johnson, Vlissides (GoF), Design Patterns (1994), p. 257',
    problem:
      'Exposing internal arrays, trees, or paginated API cursors directly couples consumers to storage layout and prevents supporting multiple simultaneous or lazy traversals.',
    whenToUse: [
      'You want to traverse a collection without exposing its internal representation.',
      'You want to support multiple traversal algorithms (BFS, DFS, paginated cursor) over the same aggregate.',
    ],
    whenNotToUse: [
      'A standard built-in array or `Map` already satisfies all traversal needs without hiding anything.',
      'Callers require random index access rather than sequential iteration.',
    ],
    structure:
      'An Aggregate exposes a factory method (`[Symbol.iterator]()` in TypeScript) returning an Iterator (`next(): IteratorResult<T>`) that tracks traversal cursor position independently.',
    participants: [
      { name: 'Iterator', role: 'Defines an interface for accessing and traversing elements.' },
      { name: 'ConcreteIterator', role: 'Implements Iterator and tracks current position in the traversal.' },
      { name: 'Aggregate', role: 'Defines an interface for creating an Iterator object.' },
      { name: 'ConcreteAggregate', role: 'Implements the Iterator creation interface to return a ConcreteIterator.' },
    ],
    umlDiagram: {
      title: 'Iterator Structure',
      nodes: [
        {
          id: 'Aggregate',
          name: 'Iterable<T>',
          stereotype: 'interface',
          attributes: [],
          methods: ['+ [Symbol.iterator](): Iterator<T>'],
          col: 0,
          row: 0,
        },
        {
          id: 'Iterator',
          name: 'Iterator<T>',
          stereotype: 'interface',
          attributes: [],
          methods: ['+ next(): IteratorResult<T>'],
          col: 2,
          row: 0,
        },
        {
          id: 'ConcreteAgg',
          name: 'PagedCollection<T>',
          stereotype: 'class',
          attributes: ['- pages: T[][]'],
          methods: ['+ [Symbol.iterator](): Iterator<T>'],
          col: 0,
          row: 2,
        },
        {
          id: 'ConcreteIter',
          name: 'PagedIterator<T>',
          stereotype: 'class',
          attributes: ['- pageIdx: number', '- itemIdx: number'],
          methods: ['+ next(): IteratorResult<T>'],
          col: 2,
          row: 2,
        },
      ],
      relationships: [
        { from: 'ConcreteAgg', to: 'Aggregate', type: 'implements' },
        { from: 'ConcreteIter', to: 'Iterator', type: 'implements' },
        { from: 'ConcreteAgg', to: 'ConcreteIter', type: 'depends', label: 'creates' },
      ],
    },
    typescriptExample: {
      title: 'Custom Range / Tree Iterable in TypeScript (Explanatory Example)',
      explanation: 'Original TypeScript example implementing `Iterable<number>` cleanly with generator-backed iteration.',
      code: `export class StepRange implements Iterable<number> {
  constructor(
    private readonly start: number,
    private readonly endInclusive: number,
    private readonly step = 1,
  ) {
    if (step <= 0) throw new Error('Step must be positive');
  }

  *[Symbol.iterator](): IterableIterator<number> {
    for (let current = this.start; current <= this.endInclusive; current += this.step) {
      yield current;
    }
  }
}`,
    },
    realWorldUseCases: [
      'TypeScript/JS `Iterable` and `AsyncIterable` paginated APIs.',
      'Tree/graph traversals (pre-order, breadth-first).',
      'Database cursor streaming.',
    ],
    advantages: [
      'Hides collection internals and supports lazy evaluation.',
      'Supports concurrent independent traversals of the same collection.',
    ],
    disadvantages: [
      'Can be overkill for simple in-memory arrays.',
      'Concurrent mutations to the underlying aggregate can invalidate active iterators.',
    ],
    commonMistakes: [
      'Storing traversal cursor state inside the collection itself instead of separate Iterator instances.',
      'Mutating the underlying collection mid-iteration without defining snapshot/fail-fast semantics.',
    ],
    relatedPatterns: ['composite', 'factory-method', 'memento'],
    references: [
      {
        title: 'Design Patterns: Elements of Reusable Object-Oriented Software',
        author: 'Gamma, Helm, Johnson, Vlissides (GoF)',
        note: 'Authoritative intent and external vs. internal iterators (pp. 257–271).',
      },
    ],
  },
  {
    id: 'mediator',
    name: 'Mediator',
    category: 'behavioral',
    intent:
      'Define an object that encapsulates how a set of objects interact. Mediator promotes loose coupling by keeping objects from referring to each other explicitly, and it lets you vary their interaction independently.',
    authoritativeIntentSource:
      'Gamma, Helm, Johnson, Vlissides (GoF), Design Patterns (1994), p. 273',
    problem:
      'When N peer components (form fields, air-traffic planes, chat participants, microservices) reference and trigger each other directly, dependencies form a dense many-to-many mesh that becomes impossible to reuse or modify safely.',
    whenToUse: [
      'A set of objects communicate in well-defined but complex ways creating tangled inter-object references.',
      'Reusing an object is difficult because it communicates directly with too many peers.',
    ],
    whenNotToUse: [
      'Components only need simple one-to-many broadcast notifications (Observer is lighter).',
      'The Mediator absorbs all domain logic from every colleague and turns into an unmaintainable God class.',
    ],
    structure:
      'Colleagues hold only a reference to the Mediator interface and notify it of state changes. ConcreteMediator coordinates responses across Colleagues.',
    participants: [
      { name: 'Mediator', role: 'Defines an interface for communicating with Colleague objects.' },
      { name: 'ConcreteMediator', role: 'Implements cooperative behavior by coordinating Colleague objects.' },
      { name: 'Colleague', role: 'Knows its Mediator and communicates with it instead of other colleagues.' },
    ],
    umlDiagram: {
      title: 'Mediator Structure',
      nodes: [
        {
          id: 'Mediator',
          name: 'DialogMediator',
          stereotype: 'interface',
          attributes: [],
          methods: ['+ notify(sender: string, event: string): void'],
          col: 1,
          row: 0,
        },
        {
          id: 'ConcreteMed',
          name: 'CheckoutDialog',
          stereotype: 'class',
          attributes: ['- couponInput', '- submitBtn'],
          methods: ['+ notify(sender: string, event: string): void'],
          col: 1,
          row: 2,
        },
        {
          id: 'ColleagueA',
          name: 'CouponInput',
          stereotype: 'class',
          attributes: ['- mediator: DialogMediator'],
          methods: ['+ setCode(code: string): void'],
          col: 0,
          row: 2,
        },
        {
          id: 'ColleagueB',
          name: 'SubmitButton',
          stereotype: 'class',
          attributes: ['- mediator: DialogMediator'],
          methods: ['+ setEnabled(ok: boolean): void'],
          col: 2,
          row: 2,
        },
      ],
      relationships: [
        { from: 'ConcreteMed', to: 'Mediator', type: 'implements' },
        { from: 'ColleagueA', to: 'Mediator', type: 'associates' },
        { from: 'ColleagueB', to: 'Mediator', type: 'associates' },
      ],
    },
    typescriptExample: {
      title: 'Air Traffic / Form Coordination Mediator (Explanatory Example)',
      explanation: 'Original TypeScript example coordinating a checkbox and text field without direct peer coupling.',
      code: `interface FormMediator {
  notify(sender: string, event: string): void;
}

class BillingToggle {
  checked = false;
  constructor(private readonly mediator: FormMediator) {}
  toggle(value: boolean) {
    this.checked = value;
    this.mediator.notify('billingToggle', 'change');
  }
}

class TaxIdField {
  required = false;
  constructor(private readonly mediator: FormMediator) {}
}

class InvoiceFormMediator implements FormMediator {
  toggle = new BillingToggle(this);
  taxId = new TaxIdField(this);

  notify(sender: string, event: string): void {
    if (sender === 'billingToggle' && event === 'change') {
      this.taxId.required = this.toggle.checked;
    }
  }
}`,
    },
    realWorldUseCases: [
      'Complex multi-field UI forms and dialog coordinators.',
      'In-process MediatR / command-event dispatchers.',
      'Chat rooms and workflow orchestrators.',
    ],
    advantages: [
      'Replaces many-to-many peer dependencies with one-to-many coordination.',
      'Makes individual Colleagues reusable independently.',
    ],
    disadvantages: [
      'Mediator can become overly complex if coordination rules grow unchecked.',
      'Centralizing all communication creates a single bottleneck for changes across colleagues.',
    ],
    commonMistakes: [
      'Moving component-internal logic into the Mediator.',
      'Allowing Colleagues to still hold direct references to each other.',
    ],
    relatedPatterns: ['facade', 'observer', 'command'],
    references: [
      {
        title: 'Design Patterns: Elements of Reusable Object-Oriented Software',
        author: 'Gamma, Helm, Johnson, Vlissides (GoF)',
        note: 'Authoritative intent and structure (pp. 273–282).',
      },
    ],
  },
  {
    id: 'memento',
    name: 'Memento',
    category: 'behavioral',
    intent:
      'Without violating encapsulation, capture and externalize an object\'s internal state so that the object can be restored to this state later.',
    authoritativeIntentSource:
      'Gamma, Helm, Johnson, Vlissides (GoF), Design Patterns (1994), p. 283',
    problem:
      'To implement snapshots or rollbacks, an external history manager needs to save an Originator\'s state, yet exposing private fields directly breaks encapsulation and lets external code corrupt invariants.',
    whenToUse: [
      'A snapshot of an object\'s state must be saved so it can be restored later.',
      'Exposing a direct state getter/setter interface would reveal implementation details and break encapsulation.',
    ],
    whenNotToUse: [
      'State objects are huge and snapshotted at high frequency (incremental Command undo/redo diffs may be cheaper).',
      'The Originator holds non-serializable external resources such as live network sockets.',
    ],
    structure:
      'Originator produces an opaque immutable Memento containing its state and restores from it. Caretaker stores Mementos in a stack without inspecting or mutating their contents.',
    participants: [
      { name: 'Memento', role: 'Stores internal state of the Originator and prevents other objects from accessing it.' },
      { name: 'Originator', role: 'Creates a memento containing a snapshot of its current state and restores from one.' },
      { name: 'Caretaker', role: 'Safekeeps mementos without operating on or examining their contents.' },
    ],
    umlDiagram: {
      title: 'Memento Structure',
      nodes: [
        {
          id: 'Originator',
          name: 'EditorDocument',
          stereotype: 'class',
          attributes: ['- content: string', '- cursor: number'],
          methods: ['+ save(): EditorMemento', '+ restore(m: EditorMemento): void'],
          col: 0,
          row: 0,
        },
        {
          id: 'Memento',
          name: 'EditorMemento',
          stereotype: 'class',
          attributes: ['- snapshot: ReadonlyState'],
          methods: ['+ getTimestamp(): number'],
          col: 1,
          row: 0,
        },
        {
          id: 'Caretaker',
          name: 'SnapshotHistory',
          stereotype: 'class',
          attributes: ['- mementos: EditorMemento[]'],
          methods: ['+ backup(): void', '+ rollback(): void'],
          col: 2,
          row: 0,
        },
      ],
      relationships: [
        { from: 'Originator', to: 'Memento', type: 'depends', label: 'creates & reads' },
        { from: 'Caretaker', to: 'Memento', type: 'aggregates', label: 'stores opaquely' },
      ],
    },
    typescriptExample: {
      title: 'Opaque Snapshot Memento (Explanatory Example)',
      explanation: 'Original TypeScript example using WeakMap/symbol privacy or readonly frozen snapshot to preserve Originator encapsulation.',
      code: `interface SnapshotToken {
  readonly createdAt: number;
}

const SECRET_STATE = new WeakMap<SnapshotToken, { text: string; cursor: number }>();

export class DocumentOriginator {
  private text = '';
  private cursor = 0;

  write(chunk: string): void {
    this.text += chunk;
    this.cursor = this.text.length;
  }

  save(): SnapshotToken {
    const token: SnapshotToken = Object.freeze({ createdAt: Date.now() });
    SECRET_STATE.set(token, { text: this.text, cursor: this.cursor });
    return token;
  }

  restore(token: SnapshotToken): void {
    const state = SECRET_STATE.get(token);
    if (!state) throw new Error('Invalid memento token');
    this.text = state.text;
    this.cursor = state.cursor;
  }

  read(): string {
    return this.text;
  }
}`,
    },
    realWorldUseCases: [
      'Save-state checkpoints in editors, forms, and games.',
      'In-memory transaction rollback before commit.',
    ],
    advantages: [
      'Preserves strict encapsulation of Originator internals.',
      'Keeps Caretaker history management simple.',
    ],
    disadvantages: [
      'Full snapshots of large objects consume memory rapidly.',
      'Careless caretakers retaining unbounded history stacks can cause memory leaks.',
    ],
    commonMistakes: [
      'Returning mutable references inside the Memento so mutating the Originator also mutates saved snapshots.',
      'Letting the Caretaker inspect and depend on internal Memento properties.',
    ],
    relatedPatterns: ['command', 'prototype', 'iterator'],
    references: [
      {
        title: 'Design Patterns: Elements of Reusable Object-Oriented Software',
        author: 'Gamma, Helm, Johnson, Vlissides (GoF)',
        note: 'Authoritative intent and narrow vs. wide interfaces (pp. 283–291).',
      },
    ],
  },
  {
    id: 'observer',
    name: 'Observer',
    category: 'behavioral',
    intent:
      'Define a one-to-many dependency between objects so that when one object changes state, all its dependents are notified and updated automatically.',
    authoritativeIntentSource:
      'Gamma, Helm, Johnson, Vlissides (GoF), Design Patterns (1994), p. 293',
    problem:
      'Multiple independent subsystems (alerts, audit logs, dashboards, caches) need to react whenever a domain subject changes state. Hardcoding direct calls inside the subject tightly couples it to every consumer and makes runtime subscription impossible.',
    whenToUse: [
      'A change to one object requires updating an open-ended, runtime-configurable set of dependent objects.',
      'An object should notify others without knowing who or how many subscribers exist.',
    ],
    whenNotToUse: [
      'A strict request-response or complex multi-peer coordination protocol is needed (consider Mediator).',
      'Cascading synchronous observer chains create unpredictable re-entrant loops.',
    ],
    structure:
      'Subject maintains a collection of Observer interfaces and provides `subscribe`/`unsubscribe` methods. When state changes, Subject iterates over observers and invokes `update(event)`.',
    participants: [
      { name: 'Subject', role: 'Knows its observers and provides an interface for attaching and detaching them.' },
      { name: 'Observer', role: 'Defines an updating interface for objects notified of changes in a Subject.' },
      { name: 'ConcreteSubject', role: 'Stores state of interest and sends notifications to observers when its state changes.' },
      { name: 'ConcreteObserver', role: 'Implements the Observer updating interface to stay consistent with Subject.' },
    ],
    umlDiagram: {
      title: 'Observer Structure',
      nodes: [
        {
          id: 'Subject',
          name: 'MarketSubject',
          stereotype: 'interface',
          attributes: [],
          methods: ['+ subscribe(o: Observer): void', '+ unsubscribe(o: Observer): void'],
          col: 0,
          row: 0,
        },
        {
          id: 'Observer',
          name: 'MarketObserver',
          stereotype: 'interface',
          attributes: [],
          methods: ['+ onTick(tick: PriceTick): void'],
          col: 2,
          row: 0,
        },
        {
          id: 'ConcreteSubject',
          name: 'MarketFeed',
          stereotype: 'class',
          attributes: ['- observers: Set<MarketObserver>'],
          methods: ['+ publish(tick: PriceTick): void'],
          col: 0,
          row: 2,
        },
        {
          id: 'ConcreteObserver',
          name: 'PriceAlertObserver',
          stereotype: 'class',
          attributes: ['- threshold: number'],
          methods: ['+ onTick(tick: PriceTick): void'],
          col: 2,
          row: 2,
        },
      ],
      relationships: [
        { from: 'ConcreteSubject', to: 'Subject', type: 'implements' },
        { from: 'ConcreteObserver', to: 'Observer', type: 'implements' },
        { from: 'Subject', to: 'Observer', type: 'aggregates', label: 'notifies *' },
      ],
    },
    typescriptExample: {
      title: 'Decoupled Domain Event Emitter (Explanatory Example)',
      explanation: 'Original TypeScript example using a `Set` to guarantee unique subscriptions and safe iteration during unsubscribe.',
      code: `interface BuildObserver {
  onBuildFinished(status: 'passed' | 'failed'): void;
}

class BuildPipeline {
  private readonly observers = new Set<BuildObserver>();

  subscribe(observer: BuildObserver): void {
    this.observers.add(observer);
  }

  unsubscribe(observer: BuildObserver): void {
    this.observers.delete(observer);
  }

  complete(status: 'passed' | 'failed'): void {
    for (const observer of [...this.observers]) {
      observer.onBuildFinished(status);
    }
  }
}`,
    },
    realWorldUseCases: [
      'Reactive UI state stores and DOM event listeners.',
      'Market data feeds, telemetry fan-out, and domain event buses.',
      'File watchers and reactive streams (RxJS).',
    ],
    advantages: [
      'Loose coupling between Subject and Observers.',
      'Dynamic runtime subscription and unsubscription.',
      'Supports broadcast communication.',
    ],
    disadvantages: [
      'Memory leaks ("lapsed listener" problem) if observers forget to unsubscribe.',
      'One throwing observer can abort notifications to later observers unless isolated.',
    ],
    commonMistakes: [
      'Allowing one observer exception to crash notification of remaining observers.',
      'Mutating the live observer array while iterating without taking a snapshot.',
      'Registering duplicate observers because a plain array was used without deduplication.',
    ],
    relatedPatterns: ['mediator', 'singleton', 'state'],
    references: [
      {
        title: 'Design Patterns: Elements of Reusable Object-Oriented Software',
        author: 'Gamma, Helm, Johnson, Vlissides (GoF)',
        note: 'Authoritative intent and update protocols (pp. 293–303).',
      },
    ],
  },
  {
    id: 'state',
    name: 'State',
    category: 'behavioral',
    intent:
      'Allow an object to alter its behavior when its internal state changes. The object will appear to change its class.',
    authoritativeIntentSource:
      'Gamma, Helm, Johnson, Vlissides (GoF), Design Patterns (1994), p. 305',
    problem:
      'State machines modeled with sprawling `switch (this.status)` checks across every method (`approve()`, `ship()`, `cancel()`) duplicate transition guards and easily permit illegal state transitions.',
    whenToUse: [
      'An object\'s behavior depends heavily on its current state and changes dynamically at runtime.',
      'Methods contain large multi-branch conditional statements keyed on state enums.',
    ],
    whenNotToUse: [
      'There are only 2 simple states with trivial behavior—a small boolean or match helper is simpler.',
      'State transitions rarely change and do not justify splitting logic across multiple classes.',
    ],
    structure:
      'Context holds a reference to a State interface representing its current state and delegates state-dependent actions to it. ConcreteState objects implement state-specific behavior and trigger valid transitions on the Context.',
    participants: [
      { name: 'Context', role: 'Defines the interface of interest to clients and maintains a ConcreteState instance.' },
      { name: 'State', role: 'Defines an interface for encapsulating behavior associated with a particular state.' },
      { name: 'ConcreteState', role: 'Implements behavior associated with a state of the Context.' },
    ],
    umlDiagram: {
      title: 'State Structure',
      nodes: [
        {
          id: 'Context',
          name: 'OrderContext',
          stereotype: 'class',
          attributes: ['- state: OrderState'],
          methods: ['+ setState(s: OrderState): void', '+ pay(): void', '+ ship(): void'],
          col: 0,
          row: 0,
        },
        {
          id: 'State',
          name: 'OrderState',
          stereotype: 'interface',
          attributes: [],
          methods: ['+ pay(ctx: OrderContext): void', '+ ship(ctx: OrderContext): void'],
          col: 2,
          row: 0,
        },
        {
          id: 'ConcreteState',
          name: 'PaidState',
          stereotype: 'class',
          attributes: [],
          methods: ['+ pay(ctx: OrderContext): void', '+ ship(ctx: OrderContext): void'],
          col: 2,
          row: 2,
        },
      ],
      relationships: [
        { from: 'Context', to: 'State', type: 'aggregates', label: 'currentState' },
        { from: 'ConcreteState', to: 'State', type: 'implements' },
      ],
    },
    typescriptExample: {
      title: 'Document Moderation Workflow State Machine (Explanatory Example)',
      explanation: 'Original TypeScript example enforcing legal transitions between Draft and Published states.',
      code: `interface DocState {
  readonly name: string;
  publish(doc: Article): void;
}

class DraftState implements DocState {
  readonly name = 'draft';
  publish(doc: Article): void {
    doc.transitionTo(new PublishedState());
  }
}

class PublishedState implements DocState {
  readonly name = 'published';
  publish(): void {
    throw new Error('Already published');
  }
}

export class Article {
  private state: DocState = new DraftState();
  transitionTo(next: DocState): void {
    this.state = next;
  }
  publish(): void {
    this.state.publish(this);
  }
  get status(): string {
    return this.state.name;
  }
}`,
    },
    realWorldUseCases: [
      'Order fulfillment, payment lifecycle, and connection state machines.',
      'Media players, protocol parsers, and game character states.',
    ],
    advantages: [
      'Localizes state-specific behavior and transition rules.',
      'Makes invalid transitions explicit and impossible to overlook.',
    ],
    disadvantages: [
      'Can feel heavy if a state machine has many states with almost identical behavior.',
      'Spreading transition rules across state classes makes it harder to see the whole graph at a glance.',
    ],
    commonMistakes: [
      'Confusing State (states know about transitions and evolve lifecycle) with Strategy (client swaps interchangeable algorithms).',
      'Leaving `if (state === ...)` checks inside Context instead of delegating.',
    ],
    relatedPatterns: ['strategy', 'flyweight', 'singleton'],
    references: [
      {
        title: 'Design Patterns: Elements of Reusable Object-Oriented Software',
        author: 'Gamma, Helm, Johnson, Vlissides (GoF)',
        note: 'Authoritative intent and comparison with Strategy (pp. 305–313).',
      },
    ],
  },
  {
    id: 'strategy',
    name: 'Strategy',
    category: 'behavioral',
    intent:
      'Define a family of algorithms, encapsulate each one, and make them interchangeable. Strategy lets the algorithm vary independently from clients that use it.',
    authoritativeIntentSource:
      'Gamma, Helm, Johnson, Vlissides (GoF), Design Patterns (1994), p. 315',
    problem:
      'A class embeds multiple variants of an algorithm (payment processing, shipping rates, compression, sorting) inside conditional branches (`if/else` or `switch`). Every new variant forces edits to the core class, risks breaking existing branches, and prevents swapping algorithms at runtime.',
    whenToUse: [
      'Many related classes differ only in their behavior or algorithm.',
      'You need different variants of an algorithm that can be swapped dynamically at runtime.',
      'An algorithm uses configuration or credentials that clients/context should not know about.',
      'A class defines multiple behaviors that appear as conditional statements inside its operations.',
    ],
    whenNotToUse: [
      'You only have one or two trivial, stable conditional branches unlikely to grow—introducing interfaces and multiple classes adds unnecessary indirection.',
      'Clients must already understand every internal detail of each algorithm to choose it, and functions/lambdas passed directly would be far simpler in TypeScript.',
    ],
    structure:
      'A Strategy interface declares the common algorithm contract. ConcreteStrategies implement each algorithm variant. The Context holds a reference to a Strategy interface, exposes a way to inject or swap it at runtime (`setStrategy`), and delegates execution without knowing any concrete Strategy class.',
    participants: [
      {
        name: 'Strategy',
        role: 'Declares an interface common to all supported algorithms.',
      },
      {
        name: 'ConcreteStrategy',
        role: 'Implements the algorithm using the Strategy interface.',
      },
      {
        name: 'Context',
        role: 'Maintains a reference to a Strategy object and delegates algorithmic work to it.',
      },
    ],
    umlDiagram: {
      title: 'Strategy Structure',
      nodes: [
        {
          id: 'Context',
          name: 'PaymentProcessor',
          stereotype: 'class',
          attributes: ['- strategy: PaymentStrategy'],
          methods: ['+ setStrategy(s: PaymentStrategy): void', '+ process(req): Result'],
          col: 0,
          row: 0,
        },
        {
          id: 'Strategy',
          name: 'PaymentStrategy',
          stereotype: 'interface',
          attributes: [],
          methods: ['+ pay(req: PaymentRequest): PaymentResult'],
          col: 2,
          row: 0,
        },
        {
          id: 'ConcreteA',
          name: 'CreditCardPayment',
          stereotype: 'class',
          attributes: [],
          methods: ['+ pay(req: PaymentRequest): PaymentResult'],
          col: 1,
          row: 2,
        },
        {
          id: 'ConcreteB',
          name: 'PayPalPayment',
          stereotype: 'class',
          attributes: [],
          methods: ['+ pay(req: PaymentRequest): PaymentResult'],
          col: 2,
          row: 2,
        },
      ],
      relationships: [
        { from: 'Context', to: 'Strategy', type: 'aggregates', label: 'delegates' },
        { from: 'ConcreteA', to: 'Strategy', type: 'implements' },
        { from: 'ConcreteB', to: 'Strategy', type: 'implements' },
      ],
    },
    typescriptExample: {
      title: 'Pluggable Compression Strategy (Explanatory Example)',
      explanation:
        'Original TypeScript example demonstrating runtime algorithm switching with zero coupling between `ArchiveService` and concrete compressors.',
      code: `interface CompressionStrategy {
  readonly name: string;
  compress(payload: string): string;
}

class RunLengthCompression implements CompressionStrategy {
  readonly name = 'rle';
  compress(payload: string): string {
    return \`rle(\${payload.length}):\${payload}\`;
  }
}

class NoOpCompression implements CompressionStrategy {
  readonly name = 'none';
  compress(payload: string): string {
    return payload;
  }
}

class ArchiveService {
  constructor(private strategy: CompressionStrategy) {}

  setStrategy(strategy: CompressionStrategy): void {
    this.strategy = strategy;
  }

  archive(data: string): { algorithm: string; output: string } {
    return {
      algorithm: this.strategy.name,
      output: this.strategy.compress(data),
    };
  }
}`,
    },
    realWorldUseCases: [
      'Payment gateway routing (Stripe, PayPal, SEPA, crypto).',
      'Pricing, tax, discount, and shipping rate engines.',
      'Authentication strategies (Passport.js OAuth, JWT, SAML).',
      'Retry/backoff policies and sorting comparators.',
    ],
    advantages: [
      'Eliminates conditional `if/switch` bloat from the Context.',
      'Supports runtime swapping and easy unit testing with fake strategies.',
      'Satisfies Open/Closed Principle for adding new algorithms.',
    ],
    disadvantages: [
      'Clients must be aware of available strategies to select and supply one.',
      'Adds extra interfaces/objects when a single pure function parameter `(x) => y` would suffice.',
    ],
    commonMistakes: [
      'Coupling Context to concrete strategies via `import` or `switch (type)` inside Context.',
      'Leaking strategy-specific fields onto the generic Context API.',
      'Using Strategy classes when a stateless higher-order function `(amount: number) => number` is cleaner in TypeScript.',
    ],
    relatedPatterns: ['state', 'bridge', 'template-method', 'decorator', 'flyweight'],
    references: [
      {
        title: 'Design Patterns: Elements of Reusable Object-Oriented Software',
        author: 'Gamma, Helm, Johnson, Vlissides (GoF)',
        note: 'Authoritative intent, participants, and consequences (pp. 315–323).',
      },
      {
        title: 'Refactoring.Guru — Strategy',
        author: 'Alexander Shvets',
        note: 'Contrast with State and conditional refactoring.',
      },
    ],
  },
  {
    id: 'template-method',
    name: 'Template Method',
    category: 'behavioral',
    intent:
      'Define the skeleton of an algorithm in an operation, deferring some steps to subclasses. Template Method lets subclasses redefine certain steps of an algorithm without changing the algorithm\'s structure.',
    authoritativeIntentSource:
      'Gamma, Helm, Johnson, Vlissides (GoF), Design Patterns (1994), p. 325',
    problem:
      'Multiple workflows share an identical invariant sequence (load → validate → transform → persist) while differing in one or two domain-specific steps, causing copy-pasted orchestration code across subclasses.',
    whenToUse: [
      'You want to implement the invariant parts of an algorithm once and leave variable steps to subclasses.',
      'You want to enforce the exact order of pipeline steps across extensions ("Hollywood Principle: don\'t call us, we\'ll call you").',
    ],
    whenNotToUse: [
      'You need runtime swapping of algorithm steps—prefer Strategy with composition over inheritance.',
      'Subclasses frequently need to reorder or skip the skeleton steps.',
    ],
    structure:
      'An AbstractClass defines a final/non-overridden `templateMethod()` calling primitive abstract steps and optional hook methods. ConcreteClasses override only the primitive steps.',
    participants: [
      { name: 'AbstractClass', role: 'Defines abstract primitive operations and implements the template method skeleton.' },
      { name: 'ConcreteClass', role: 'Implements primitive operations for subclass-specific steps.' },
    ],
    umlDiagram: {
      title: 'Template Method Structure',
      nodes: [
        {
          id: 'AbstractClass',
          name: 'DataImporter',
          stereotype: 'abstract',
          attributes: [],
          methods: ['+ run(raw: string): Record[]', '# parse(raw: string): Record[]', '# validate(rows): void'],
          col: 1,
          row: 0,
        },
        {
          id: 'ConcreteA',
          name: 'CsvImporter',
          stereotype: 'class',
          attributes: [],
          methods: ['# parse(raw: string): Record[]'],
          col: 0,
          row: 2,
        },
        {
          id: 'ConcreteB',
          name: 'JsonImporter',
          stereotype: 'class',
          attributes: [],
          methods: ['# parse(raw: string): Record[]'],
          col: 2,
          row: 2,
        },
      ],
      relationships: [
        { from: 'ConcreteA', to: 'AbstractClass', type: 'extends' },
        { from: 'ConcreteB', to: 'AbstractClass', type: 'extends' },
      ],
    },
    typescriptExample: {
      title: 'ETL Pipeline Template Method (Explanatory Example)',
      explanation: 'Original TypeScript example locking down the import order while delegating parsing to subclasses.',
      code: `abstract class ReportPipeline {
  run(raw: string): string {
    const parsed = this.parse(raw);
    const cleaned = parsed.filter((line) => line.trim().length > 0);
    return this.format(cleaned);
  }

  protected abstract parse(raw: string): string[];

  protected format(lines: string[]): string {
    return lines.join(' | ');
  }
}

class CsvLinePipeline extends ReportPipeline {
  protected parse(raw: string): string[] {
    return raw.split(',');
  }
}`,
    },
    realWorldUseCases: [
      'Test framework lifecycle hooks (`beforeEach`, `runTest`, `afterEach`).',
      'ETL / import-export pipelines.',
      'HTTP base controllers with invariant auth/audit wrappers.',
    ],
    advantages: [
      'Eliminates duplicated orchestration code across variants.',
      'Guarantees invariant step ordering.',
    ],
    disadvantages: [
      'Relies on inheritance, which is static at compile time and can violate Liskov Substitution if over-constrained.',
      'Debugging flow jumps between base class skeleton and subclass overrides can be non-obvious.',
    ],
    commonMistakes: [
      'Letting subclasses override the template method itself and break invariants.',
      'Using inheritance when Strategy composition would be more flexible.',
    ],
    relatedPatterns: ['factory-method', 'strategy'],
    references: [
      {
        title: 'Design Patterns: Elements of Reusable Object-Oriented Software',
        author: 'Gamma, Helm, Johnson, Vlissides (GoF)',
        note: 'Authoritative intent and hook operations (pp. 325–330).',
      },
    ],
  },
  {
    id: 'visitor',
    name: 'Visitor',
    category: 'behavioral',
    intent:
      'Represent an operation to be performed on the elements of an object structure. Visitor lets you define a new operation without changing the classes of the elements on which it operates.',
    authoritativeIntentSource:
      'Gamma, Helm, Johnson, Vlissides (GoF), Design Patterns (1994), p. 331',
    problem:
      'You have a stable object structure (such as an AST with `LiteralNode`, `BinaryOpNode`, `CallNode`) and frequently need to add new cross-cutting operations (type-checking, pretty-printing, linting, codegen) without polluting every AST node class.',
    whenToUse: [
      'An object structure contains many node classes with stable interfaces and you frequently add new operations over them.',
      'Related operations should live together in one Visitor rather than spread across all element classes.',
    ],
    whenNotToUse: [
      'New element classes are added frequently—every new element requires updating the Visitor interface and all ConcreteVisitors.',
      'Operations only inspect one or two simple element types where discriminated union switches are cleaner.',
    ],
    structure:
      'Each Element implements `accept(visitor: Visitor)` using double dispatch (`visitor.visitConcreteElement(this)`). ConcreteVisitors implement one operation across all element types.',
    participants: [
      { name: 'Visitor', role: 'Declares a Visit operation for each ConcreteElement class.' },
      { name: 'ConcreteVisitor', role: 'Implements each Visit operation for one algorithm.' },
      { name: 'Element', role: 'Defines an `accept(visitor)` operation.' },
      { name: 'ConcreteElement', role: 'Calls `visitor.visitX(this)` inside `accept`.' },
    ],
    umlDiagram: {
      title: 'Visitor Structure (Double Dispatch)',
      nodes: [
        {
          id: 'Visitor',
          name: 'AstVisitor<R>',
          stereotype: 'interface',
          attributes: [],
          methods: ['+ visitLiteral(n: Literal): R', '+ visitAdd(n: Add): R'],
          col: 0,
          row: 0,
        },
        {
          id: 'Element',
          name: 'ExprNode',
          stereotype: 'interface',
          attributes: [],
          methods: ['+ accept<R>(v: AstVisitor<R>): R'],
          col: 2,
          row: 0,
        },
        {
          id: 'ConcreteVisitor',
          name: 'EvalVisitor',
          stereotype: 'class',
          attributes: [],
          methods: ['+ visitLiteral(n): number', '+ visitAdd(n): number'],
          col: 0,
          row: 2,
        },
        {
          id: 'ConcreteElem',
          name: 'AddNode',
          stereotype: 'class',
          attributes: ['+ left: ExprNode', '+ right: ExprNode'],
          methods: ['+ accept<R>(v): R'],
          col: 2,
          row: 2,
        },
      ],
      relationships: [
        { from: 'ConcreteVisitor', to: 'Visitor', type: 'implements' },
        { from: 'ConcreteElem', to: 'Element', type: 'implements' },
        { from: 'Element', to: 'Visitor', type: 'depends', label: 'accept(v)' },
      ],
    },
    typescriptExample: {
      title: 'AST Expression Evaluator & Printer (Explanatory Example)',
      explanation: 'Original TypeScript example separating AST nodes from evaluation and formatting operations.',
      code: `interface ExprVisitor<R> {
  visitNumber(node: NumberExpr): R;
  visitAdd(node: AddExpr): R;
}

interface Expr {
  accept<R>(visitor: ExprVisitor<R>): R;
}

class NumberExpr implements Expr {
  constructor(public readonly value: number) {}
  accept<R>(v: ExprVisitor<R>): R { return v.visitNumber(this); }
}

class AddExpr implements Expr {
  constructor(public readonly left: Expr, public readonly right: Expr) {}
  accept<R>(v: ExprVisitor<R>): R { return v.visitAdd(this); }
}

class EvalVisitor implements ExprVisitor<number> {
  visitNumber(n: NumberExpr): number { return n.value; }
  visitAdd(n: AddExpr): number { return n.left.accept(this) + n.right.accept(this); }
}`,
    },
    realWorldUseCases: [
      'Compiler AST passes (type checking, optimization, formatting).',
      'Document export (HTML, Markdown, PDF visitors over DOM nodes).',
    ],
    advantages: [
      'Makes adding new operations easy and keeps related logic cohesive.',
      'Accumulates state cleanly during traversal inside the Visitor.',
    ],
    disadvantages: [
      'Adding a new ConcreteElement class breaks every existing Visitor implementation.',
      'TypeScript discriminated unions with exhaustive `switch` often offer a lighter alternative when AST nodes are closed data.',
    ],
    commonMistakes: [
      'Using Visitor when element types change constantly instead of operations.',
      'Forgetting double dispatch and writing `instanceof` chains inside a single `visit(node)` method.',
    ],
    relatedPatterns: ['composite', 'iterator'],
    references: [
      {
        title: 'Design Patterns: Elements of Reusable Object-Oriented Software',
        author: 'Gamma, Helm, Johnson, Vlissides (GoF)',
        note: 'Authoritative intent and double dispatch (pp. 331–344).',
      },
    ],
  },
];
