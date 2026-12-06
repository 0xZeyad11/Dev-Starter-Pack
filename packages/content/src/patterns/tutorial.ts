import type { PatternDocumentation, PatternTutorial } from '@dp/shared';

/** Pattern-specific mental models and transfer exercises for the guided lesson. */
const LESSON_NOTES: Record<string, { scenario: string; mentalModel: string; modernNote: string; distinction: string; exercises: [string, string] }> = {
  'factory-method': {
    scenario: 'A report workflow must validate and archive every export the same way, but teams need to add CSV, JSON, or PDF output without editing that workflow.',
    mentalModel: 'Keep the workflow stable while moving the decision about which product to instantiate to a specialized creator. The creator owns the recipe; the subclass supplies one ingredient through an overridable factory method.',
    modernNote: 'In TypeScript, a `() => Product` dependency or a registry can be clearer than subclassing when there is no reusable creator workflow. Use the class form when the base creator genuinely owns steps that must stay consistent.',
    distinction: 'Abstract Factory creates several coordinated product types from one family; Factory Method focuses on one product creation point inside a creator workflow. A plain factory function is often the smallest option when there is no subclassable workflow.',
    exercises: ['Add a new transport without editing the digest workflow. Identify the new creator, product, and method that the workflow calls.', 'Replace the creator subclass with an injected factory function. Explain what becomes simpler and what extensibility or shared workflow behavior you give up.'],
  },
  'abstract-factory': {
    scenario: 'A service needs a storage client, queue, and secrets client. Switching from local development to a cloud provider must switch all three together so incompatible clients are never mixed.',
    mentalModel: 'Treat a factory as a kit supplier: one selected supplier provides a whole compatible family. The client asks for abstract product roles and never combines pieces from different suppliers by accident.',
    modernNote: 'Keep provider choice at the application composition root. In TypeScript, small factory interfaces and injected objects are usually enough; avoid adding a heavyweight abstract factory for products that do not need family consistency.',
    distinction: 'Factory Method chooses one product through an overridable creator method. Abstract Factory exposes several related creation methods so a client receives a matching family. Builder assembles one complex product step by step.',
    exercises: ['Add a second provider family and trace how the composition root selects it while the worker stays unchanged.', 'Imagine adding a new product kind to every family. Explain why this change is costly and when separate factories or capabilities would fit better.'],
  },
  builder: {
    scenario: 'A request has required URL and method fields, optional headers, retries, and authentication, plus rules such as “streaming cannot be combined with a buffered body.”',
    mentalModel: 'A builder is a temporary workbench. It gathers choices in any readable order, checks that the required pieces fit, then hands out a completed product whose state no longer changes.',
    modernNote: 'An options object with defaults is the idiomatic first choice for ordinary TypeScript configuration. Add a builder when construction has meaningful steps, cross-field validation, reusable recipes, or a need to prevent partially configured values.',
    distinction: 'A factory selects or creates a finished product; a Builder exposes a sequence of choices for one product. A Director is optional and only useful when named construction recipes are reused.',
    exercises: ['Add a mutually dependent option pair and reject invalid combinations in `build()`. State which invariants must hold before a product can escape.', 'Compare the fluent builder with an options object for a product that has only three optional fields. Identify the point where the builder earns its extra code.'],
  },
  singleton: {
    scenario: 'Several parts of one process need to share a resource pool. A global singleton seems convenient, but tests now depend on state left behind by earlier tests.',
    mentalModel: 'A singleton combines two claims: construction is restricted to one instance, and callers share a global access point. Those claims are separate from simply having one service instance in an application container.',
    modernNote: 'Prefer creating one instance at the application boundary and injecting it. This still gives one process-wide service when needed, while keeping dependencies visible and tests able to supply fakes.',
    distinction: 'Dependency injection can provide one shared instance without making the class globally accessible or responsible for its own lifetime. Singleton is about restricting construction and exposing global access, which creates hidden coupling.',
    exercises: ['Describe how two callers obtain the same instance and how initialization behaves when they arrive at nearly the same time.', 'Refactor a singleton dependency into constructor injection. Explain how this changes tests, lifetime ownership, and the risk of hidden global state.'],
  },
  prototype: {
    scenario: 'A user configures a complex diagram node with styles and nested defaults, then wants several similar nodes with small changes without repeating all the setup.',
    mentalModel: 'Prototype replaces repeated construction with copying a configured example. It is useful when setup is expensive or highly variable, but the copy must define what happens to nested mutable objects.',
    modernNote: 'JavaScript object spread only makes a shallow copy. For nested state, define an explicit clone method or immutable data transformation; do not assume a generic deep clone preserves class behavior or special values.',
    distinction: 'Builder describes how to assemble a new value; Prototype starts from an existing configured value and copies it. A constructor or factory is safer when copying semantics are unclear.',
    exercises: ['Clone a configured prototype, change one nested setting, and verify whether the original changes. Decide whether the required operation is shallow or deep copying.', 'Compare cloning with a constructor plus configuration object. Explain which setup work cloning avoids and what copying semantics it makes harder to see.'],
  },
  adapter: {
    scenario: 'The application expects `charge(amount, currency)`, while a legacy payment SDK accepts integer cents in a differently named method and returns vendor-specific result codes.',
    mentalModel: 'An adapter is a translator at a boundary: the client speaks the interface it wants, while the adapter converts that call into the shape required by an existing dependency.',
    modernNote: 'Keep translation at the integration boundary and convert vendor errors into domain errors there. A thin wrapper around an SDK is often an adapter even when it has only one class and no formal GoF hierarchy.',
    distinction: 'Facade offers a simpler entry point to a subsystem while preserving its underlying meaning. Adapter changes one interface into another so a client can use an otherwise incompatible dependency.',
    exercises: ['Add a second vendor SDK with different parameter and result shapes. Keep domain callers unchanged and identify where translation and vendor errors belong.', 'Explain why changing the domain interface to mirror the SDK would spread vendor knowledge instead of containing it.'],
  },
  bridge: {
    scenario: 'A remote-control abstraction has several variants, and each must work with multiple device implementations. One subclass for every combination grows as the two dimensions multiply.',
    mentalModel: 'Bridge separates two dimensions that would otherwise multiply into subclasses. One hierarchy expresses high-level control; a composed implementation hierarchy supplies the lower-level operation.',
    modernNote: 'In TypeScript, constructor-injected interfaces often provide the bridge without a large abstract class tree. Use this when both dimensions are expected to vary independently, not just to add an interface around one implementation.',
    distinction: 'Adapter reconciles interfaces that already exist and do not match. Bridge is planned up front to let two dimensions evolve independently. Strategy swaps an algorithm within one context rather than separating two hierarchies.',
    exercises: ['Add a new abstraction variant and a new implementation variant. Count the combinations needed with inheritance versus composition.', 'Trace one abstraction operation into its implementor. Explain which side may vary without changing the other side’s public role.'],
  },
  composite: {
    scenario: 'A file browser must calculate size for both a file and a folder containing files and other folders, without making the caller recursively inspect concrete types.',
    mentalModel: 'Composite lets a client treat one item and a group of items through the same component contract. Groups contain components recursively, so the client can operate on a tree without branching on leaf versus group.',
    modernNote: 'A discriminated union and recursive functions can be simpler than class hierarchies in TypeScript. Use a shared component interface when clients benefit from polymorphic operations or the tree is extended by independent implementations.',
    distinction: 'Decorator wraps one component to add behavior while preserving its identity and interface. Composite groups components into a tree so leaf and group can be treated uniformly; a composite changes the containment structure.',
    exercises: ['Add a nested group and compute an operation recursively. Define how an empty group behaves and whether child mutation belongs in the common interface.', 'Describe a domain where uniform leaf/group handling helps, then name one operation that may not make sense for leaves.'],
  },
  decorator: {
    scenario: 'A data source needs optional compression, encryption, metrics, or caching. Creating a subclass for every combination would produce a combinatorial class list.',
    mentalModel: 'A decorator wraps one component with another object that keeps the same interface. Stack wrappers to add responsibilities around a call while leaving the wrapped object and callers intact.',
    modernNote: 'Composition can be explicit at startup, and TypeScript higher-order functions can decorate functions without classes. Be deliberate about wrapper order, error behavior, and resource cleanup because layers can change semantics.',
    distinction: 'Proxy also presents a wrapped object, but controls access or lifecycle (such as lazy loading or authorization). Decorator’s main purpose is adding composable responsibilities. Composite uses the common interface to represent a tree.',
    exercises: ['Wrap a component with logging and caching, then reverse the order. Predict which calls each wrapper observes and whether the order changes behavior.', 'Explain when explicit wrapper composition is clearer than subclassing, and identify how many layers a debugger may need to traverse.'],
  },
  facade: {
    scenario: 'Starting a video export requires checking a codec, opening a file, configuring audio, and coordinating a renderer. Most callers want one safe `export()` operation.',
    mentalModel: 'A facade offers one convenient doorway into a subsystem. It coordinates existing parts for a common task; it does not need to hide every subsystem capability or make the subsystem disappear.',
    modernNote: 'A module-level function or application service can be a facade; a class hierarchy is not required. Keep policy that belongs to the domain in its proper owner and avoid turning the facade into a second monolithic subsystem.',
    distinction: 'Adapter translates an incompatible interface; Facade simplifies access to several cooperating interfaces. Mediator coordinates peer objects that otherwise know about each other, rather than presenting a simpler subsystem API to a client.',
    exercises: ['Design one facade operation that coordinates two subsystem services and handles a partial failure. State which policy belongs in the facade and which remains in the subsystem.', 'Explain how a facade differs from an adapter: what interface is being changed, if any?'],
  },
  flyweight: {
    scenario: 'A map renders hundreds of thousands of trees, but most trees share the same species, texture, and rendering data; each tree differs only in position and current condition.',
    mentalModel: 'Flyweight saves memory by sharing the repeated, intrinsic part of many logical objects. Unique, changing extrinsic data is supplied for each use instead of being stored in the shared object.',
    modernNote: 'Measure memory before adding a flyweight cache. Immutable shared records, interning, or typed arrays may be simpler; the pattern only helps when repeated intrinsic state dominates allocation cost.',
    distinction: 'Singleton restricts an object to one shared instance. Flyweight shares many reusable values across a large population while keeping per-use state separate. A cache alone is not a flyweight unless this state split is intentional.',
    exercises: ['For a map with many repeated tree symbols, separate shared symbol data from per-tree position and health. Verify that changing one tree’s state cannot mutate all trees.', 'Estimate whether sharing pays off using object count, shared-state size, and lookup overhead. Name a workload where the extra indirection loses.'],
  },
  proxy: {
    scenario: 'A report object loads a large remote document. Most callers only request its title, so loading the full document immediately wastes time and bandwidth.',
    mentalModel: 'A proxy stands in front of a subject and controls access while presenting the subject’s interface. This allows lazy loading, authorization, caching, or remote access to happen at the boundary.',
    modernNote: 'The proxy and real object should honor the same observable contract, including errors and timing assumptions. Framework proxies can hide network or database work, so document those costs and avoid surprising blocking calls.',
    distinction: 'Decorator adds a responsibility that can often be stacked by the caller; Proxy controls access, identity, or lifecycle on behalf of the real subject. Adapter changes the interface rather than preserving it.',
    exercises: ['Add a lazy-loading proxy and ensure the expensive subject is created only on first use. Decide how failures and repeated calls behave.', 'Compare a proxy with a decorator: both wrap an object, but what is each wrapper responsible for changing?'],
  },
  'chain-of-responsibility': {
    scenario: 'An HTTP request passes through authentication, rate limiting, validation, and routing. The pipeline should be configurable without hardcoding every handler into the endpoint.',
    mentalModel: 'A request travels through links that can handle it, reject it, or pass it onward. The sender knows the entry point rather than the eventual handler, and the chain order becomes part of system behavior.',
    modernNote: 'Middleware pipelines are a common modern form. Make continuation explicit and define terminal behavior so a request cannot silently vanish; keep ordering visible because security checks may depend on it.',
    distinction: 'Mediator centralizes coordination among several peers. Chain routes one request through an ordered path where a handler may stop or forward it. A simple function pipeline is often the most idiomatic implementation.',
    exercises: ['Add a handler between authentication and validation. Define short-circuit behavior and what happens when the request reaches the end untouched.', 'Explain how reordering two handlers could change results, security, or cost. Identify when one explicit dispatcher is safer.'],
  },
  command: {
    scenario: 'A text editor must let toolbar actions be queued, recorded in history, and undone, while the toolbar remains independent of document internals.',
    mentalModel: 'A command turns an action into an object. That object can be queued, logged, retried, scheduled, or undone because the request is separated from the code that performs it.',
    modernNote: 'A closure can represent a command when it only needs to be queued or invoked. A named command object is useful when the action needs metadata, serialization, retries, auditing, or an explicit undo contract.',
    distinction: 'Strategy represents a choice of algorithm and is usually selected to perform a task. Command represents a request as data so it can be delayed, logged, queued, or reversed. They can share an interface but serve different forces.',
    exercises: ['Add undo support for an action that changes document state. Decide what state the command must capture and what happens if execution fails halfway.', 'Trace the invoker, command, and receiver. Explain why the invoker should not need to know the receiver’s concrete API.'],
  },
  iterator: {
    scenario: 'A search result set may be backed by an in-memory array today and paginated network requests tomorrow; callers still need a simple way to consume results one by one.',
    mentalModel: 'An iterator owns traversal position and exposes items one at a time. It lets callers consume a collection without depending on how that collection stores or fetches its contents.',
    modernNote: 'TypeScript and JavaScript already provide iterable protocols, generators, and `for...of`. Prefer these native forms unless you need custom traversal state, asynchronous paging, snapshots, or controlled resource disposal.',
    distinction: 'Visitor adds operations over known element types; Iterator controls how elements are traversed. A traversal can use an iterator and then apply a visitor, but each solves a different dimension.',
    exercises: ['Adapt the iterator to fetch pages lazily. Define end-of-sequence behavior and what happens if the underlying collection changes during traversal.', 'Explain how two simultaneous iterators can traverse the same collection independently.'],
  },
  mediator: {
    scenario: 'A checkout dialog has coupon, address, shipping, and submit controls. Direct references among every pair make a small interaction change ripple through many components.',
    mentalModel: 'A mediator centralizes coordination among collaborating objects. Colleagues notify the mediator of events instead of accumulating direct references and rules about one another.',
    modernNote: 'A controller, application service, or event coordinator can serve as mediator without a dedicated framework. Keep the mediator cohesive; if every rule accumulates in it, split coordination by use case or domain boundary.',
    distinction: 'Observer broadcasts that something changed to subscribers. Mediator owns the rules for how peers react to each other. Event buses can accidentally obscure ownership, so prefer direct mediator dependencies when the collaboration is local and known.',
    exercises: ['Add a third colleague and implement a reaction that involves two existing colleagues. Identify how the mediator avoids peer-to-peer coupling and where it can become overloaded.', 'Compare a mediator with observer: which one coordinates reactions, and which one primarily broadcasts change?'],
  },
  memento: {
    scenario: 'A drawing editor supports undo. The history component should keep snapshots but must not inspect or mutate the drawing document’s private internal representation.',
    mentalModel: 'A memento captures an originator’s state so it can later be restored without exposing the originator’s internals to the history manager. Snapshot ownership and lifetime are central design choices.',
    modernNote: 'Immutable application state can make snapshots cheap and safe. For large mutable documents, consider bounded history or structural sharing; be explicit about privacy, serialization, and snapshot lifetime.',
    distinction: 'Command undo stores enough information to reverse a particular action; Memento stores a restorable state snapshot. Commands can be compact but need correct inverse logic; snapshots are simpler to restore but may consume more memory.',
    exercises: ['Add undo history for an editor and define whether each memento is immutable, how much state it captures, and who is allowed to inspect it.', 'Estimate memory use for frequent snapshots and propose a limit or delta strategy without giving the caretaker access to private state.'],
  },
  observer: {
    scenario: 'A market feed changes prices, and independent charts and alert rules need updates without the feed knowing which views exist or how they render.',
    mentalModel: 'A subject keeps a changing set of subscribers and notifies them when relevant state changes. This removes direct subject-to-view knowledge, while making subscription lifetime and notification timing explicit concerns.',
    modernNote: 'Callbacks, event emitters, DOM events, and reactive streams are native forms of Observer. Always expose unsubscription or cancellation and decide whether delivery is synchronous, queued, ordered, or allowed to fail independently.',
    distinction: 'Mediator coordinates which peer should do what; Observer distributes notifications to registered listeners. An event bus is a broader decoupling mechanism and may trade away discoverability and local control.',
    exercises: ['Add subscribe/unsubscribe behavior and show that a removed observer receives no later event. Decide how observer failures affect the remaining notifications.', 'Compare push notifications carrying event data with pull notifications where observers query the subject.'],
  },
  state: {
    scenario: 'An order can be pending, paid, shipped, or cancelled, and actions such as refund or ship are legal only in certain states.',
    mentalModel: 'An object delegates state-dependent behavior to its current state object. The state object can enforce legal transitions, replacing scattered conditionals with behavior organized by state.',
    modernNote: 'For a small finite state machine, a discriminated union plus an exhaustive transition function may be clearer in TypeScript. Use state objects when behavior per state is substantial or states have distinct collaborators and lifecycles.',
    distinction: 'State changes behavior as an object transitions through its lifecycle. Strategy is usually selected by a caller or configuration and can be swapped independently of a lifecycle. Both delegate behavior, but ownership of selection differs.',
    exercises: ['Add a cancelled state and list the legal transitions into and out of it. Identify which object owns each transition.', 'Compare State with Strategy: both delegate behavior, but where does the selected behavior come from and who is responsible for changing it?'],
  },
  strategy: {
    scenario: 'A shipping quote can use standard, express, or pickup pricing. The checkout flow should not grow a conditional branch every time the pricing rule changes.',
    mentalModel: 'A context delegates one interchangeable algorithm to a strategy object. The caller or composition layer chooses the algorithm; the context uses it without embedding a conditional for every variant.',
    modernNote: 'In TypeScript, a function parameter or map of named functions is often the simplest Strategy. Use strategy objects when algorithms need state, dependencies, identity, or a meaningful contract for testing and extension.',
    distinction: 'Template Method fixes an algorithm skeleton and lets subclasses override selected steps. Strategy composes a replaceable algorithm. Choose based on whether the variation belongs in an inheritance hook or an independently selected collaborator.',
    exercises: ['Add a new pricing or payment strategy and switch between strategies at runtime without changing the context.', 'Explain when a function parameter is enough and when named strategy objects provide useful state, testing seams, or domain meaning.'],
  },
  'template-method': {
    scenario: 'CSV and JSON imports share validation, transaction, and cleanup steps, but differ in how they parse records.',
    mentalModel: 'A base class fixes the order of an algorithm and leaves selected steps to subclasses. The invariant workflow stays in one place while variant-specific details fill its extension points.',
    modernNote: 'Template Method relies on inheritance, which can make hooks hard to compose. If the varying steps are independent or selected at runtime, inject functions or a Strategy instead. Keep overridable hooks narrow and document call order.',
    distinction: 'Strategy replaces a collaborator through composition; Template Method varies steps within an inherited workflow. Factory Method is often one hook inside Template Method, but its purpose is specifically to defer product creation.',
    exercises: ['Add another importer that changes parsing but preserves validation and finalization order. Mark which steps must remain fixed and which may be overridden.', 'Compare subclass hooks with a strategy object. Explain the trade-off between inheritance-based control and composition-based variation.'],
  },
  visitor: {
    scenario: 'A compiler has a stable set of syntax node types but needs separate evaluation, formatting, and validation operations without placing all those concerns on each node.',
    mentalModel: 'A visitor moves an operation across a stable set of element types. Each element routes the visitor to the matching visit method (double dispatch), making new operations easy while making new element types expensive.',
    modernNote: 'TypeScript discriminated unions and exhaustive `switch` statements are often lighter for closed data structures. Visitor is more attractive when nodes are class-based, many independent operations are added, or traversal behavior needs encapsulation.',
    distinction: 'Iterator controls traversal order and access to elements. Visitor organizes operations over element types. They work together naturally, but neither replaces the other; the cost of adding a new element type is the key Visitor trade-off.',
    exercises: ['Add a formatting operation over the expression nodes without changing their data. Trace `accept` to the type-specific visit method.', 'Now add a new node type. List the visitor implementations that must change and compare this cost with a type switch or pattern matching.'],
  },
};

export function createPatternTutorial(pattern: PatternDocumentation): PatternTutorial {
  const lesson = LESSON_NOTES[pattern.id];
  if (!lesson) throw new Error(`Missing tutorial lesson for pattern: ${pattern.id}`);

  const roles = pattern.participants
    .map((participant) => `**${participant.name}:** ${participant.role}`)
    .join('\n\n');
  return {
    scenario: lesson.scenario,
    mentalModel: lesson.mentalModel,
    modernNote: lesson.modernNote,
    distinction: lesson.distinction,
    walkthrough: [
      {
        title: 'Start with the design pressure',
        explanation: `${pattern.problem} Before looking at classes, restate this pressure in your own words and identify what is changing or becoming difficult to coordinate.`,
      },
      {
        title: 'Assign each role',
        explanation: `Read the diagram as a collaboration rather than a class checklist. These are the jobs each participant performs:\n\n${roles}`,
      },
      {
        title: 'Trace the example',
        explanation: `${pattern.typescriptExample.explanation} Read the code from the client-facing operation, follow each call across the pattern boundary, and name the abstraction that keeps the caller independent of the concrete detail.`,
      },
      {
        title: 'Judge the fit and the cost',
        explanation: `This pattern is useful when ${pattern.whenToUse[0].replace(/[.]$/, '')}. Avoid it when ${pattern.whenNotToUse[0].replace(/[.]$/, '')}. Also account for this cost: ${pattern.disadvantages[0]}`,
      },
    ],
    exercises: lesson.exercises,
    checks: [
      {
        question: `What design pressure does ${pattern.name} address?`,
        answer: pattern.problem,
      },
      {
        question: 'Which roles collaborate, and what does each role contribute?',
        answer: roles,
      },
      {
        question: `Name a situation where you should avoid ${pattern.name}.`,
        answer: pattern.whenNotToUse[0],
      },
    ],
  };
}
