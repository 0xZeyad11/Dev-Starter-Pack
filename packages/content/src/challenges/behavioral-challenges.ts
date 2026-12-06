import type { ChallengeDefinition } from '@dp/shared';

export const BEHAVIORAL_CHALLENGES: ChallengeDefinition[] = [
  {
    id: 'chain-request-pipeline',
    title: 'Composable HTTP Validation Chain',
    patternId: 'chain-of-responsibility',
    category: 'behavioral',
    difficulty: 'intermediate',
    mode: 'implement',
    summary:
      'Implement Chain of Responsibility to route HTTP requests through composable authentication, rate-limit, and payload-size middleware handlers.',
    description: `Build an extensible request validation chain where each handler decides either to reject a request immediately with a structured \`GatewayResponse\` or forward it to its successor.

Callers must be able to compose and reorder handlers dynamically using \`setNext()\`.`,
    learningObjectives: [
      'Chain independent request handlers dynamically using `setNext()`.',
      'Guard against accidental handler cycles and provide clean terminal success behavior.',
    ],
    requirements: [
      'Use the provided `GatewayRequest` and `GatewayResponse` data types.',
      'Implement abstract `RequestHandler` supporting `setNext` / `set_next` (rejecting self-cycles) and `handle(req)` (returning `{ status: 200, ok: true, reason: "OK" }` at chain end).',
      'Implement `AuthHandler` (rejects missing/blank `token` with `401`), `RateLimitHandler` (rejects `requestsInWindow` / `requests_in_window > maxRequests` with `429`), and `PayloadSizeHandler` (rejects `bodyBytes` / `body_bytes > maxBytes` with `413`).',
    ],
    constraints: [
      'Abstract `RequestHandler` must never reference `AuthHandler`, `RateLimitHandler`, or `PayloadSizeHandler`.',
      'Code must compile cleanly under strict type checking without bypassing the type system.',
    ],
    expectedStructure: ['src/types.ts', 'src/handler.ts', 'src/handlers.ts', 'src/index.ts'],
    starterFiles: [
      {
        path: 'src/types.ts',
        readOnly: true,
        content: `export interface GatewayRequest {
  readonly token?: string;
  readonly requestsInWindow: number;
  readonly bodyBytes: number;
}

export interface GatewayResponse {
  readonly status: number;
  readonly ok: boolean;
  readonly reason: string;
}
`,
      },
      {
        path: 'src/handler.ts',
        content: `import type { GatewayRequest, GatewayResponse } from './types.js';

export abstract class RequestHandler {
  // TODO: Implement setNext(next) and base handle(req) forwarding
  setNext(next: RequestHandler): RequestHandler {
    void next;
    throw new Error('Not implemented');
  }

  handle(req: GatewayRequest): GatewayResponse {
    void req;
    throw new Error('Not implemented');
  }
}
`,
      },
      {
        path: 'src/handlers.ts',
        content: `import { RequestHandler } from './handler.js';
import type { GatewayRequest, GatewayResponse } from './types.js';

export class AuthHandler extends RequestHandler {
  override handle(req: GatewayRequest): GatewayResponse {
    void req;
    throw new Error('Not implemented');
  }
}

export class RateLimitHandler extends RequestHandler {
  constructor(private readonly maxRequests: number) {
    super();
    void this.maxRequests;
  }

  override handle(req: GatewayRequest): GatewayResponse {
    void req;
    throw new Error('Not implemented');
  }
}

export class PayloadSizeHandler extends RequestHandler {
  constructor(private readonly maxBytes: number) {
    super();
    void this.maxBytes;
  }

  override handle(req: GatewayRequest): GatewayResponse {
    void req;
    throw new Error('Not implemented');
  }
}
`,
      },
      {
        path: 'src/index.ts',
        content: `export type { GatewayRequest, GatewayResponse } from './types.js';
export { RequestHandler } from './handler.js';
export { AuthHandler, RateLimitHandler, PayloadSizeHandler } from './handlers.js';
`,
      },
    ],
    visibleTests: `import { describe, expect, it } from 'vitest';
import {
  AuthHandler,
  PayloadSizeHandler,
  RateLimitHandler,
} from '../src/index.js';

describe('Chain of Responsibility — Gateway Pipeline (Visible)', () => {
  const buildChain = () => {
    const auth = new AuthHandler();
    auth.setNext(new RateLimitHandler(10)).setNext(new PayloadSizeHandler(1024));
    return auth;
  };

  it('passes valid requests through the full chain', () => {
    const res = buildChain().handle({ token: 'abc', requestsInWindow: 3, bodyBytes: 256 });
    expect(res).toEqual({ status: 200, ok: true, reason: 'OK' });
  });

  it('short-circuits on auth, rate limit, or payload size failures', () => {
    const chain = buildChain();
    expect(chain.handle({ requestsInWindow: 1, bodyBytes: 10 }).status).toBe(401);
    expect(chain.handle({ token: 'abc', requestsInWindow: 11, bodyBytes: 10 }).status).toBe(429);
    expect(chain.handle({ token: 'abc', requestsInWindow: 1, bodyBytes: 2048 }).status).toBe(413);
  });
});
`,
    hiddenTests: `import { describe, expect, it } from 'vitest';
import { AuthHandler, RequestHandler, type GatewayRequest, type GatewayResponse } from '../src/index.js';

describe('Chain of Responsibility — Gateway Pipeline (Hidden)', () => {
  it('supports custom handlers appended dynamically and rejects self-cycles', () => {
    const auth = new AuthHandler();
    expect(() => auth.setNext(auth)).toThrow();

    class MaintenanceHandler extends RequestHandler {
      override handle(req: GatewayRequest): GatewayResponse {
        void req;
        return { status: 503, ok: false, reason: 'Maintenance' };
      }
    }
    auth.setNext(new MaintenanceHandler());
    expect(auth.handle({ token: 'ok', requestsInWindow: 0, bodyBytes: 0 }).status).toBe(503);
  });
});
`,
    structuralRules: [
      {
        kind: 'abstraction-exists',
        id: 'handler-abstraction',
        label: 'RequestHandler base abstraction defined',
        fileHint: 'src/handler.ts',
        requiredMethods: ['setNext', 'handle'],
        minImplementors: 3,
        description: 'RequestHandler must be extended by AuthHandler, RateLimitHandler, and PayloadSizeHandler.',
      },
      {
        kind: 'no-concrete-coupling',
        id: 'handler-base-decoupled',
        label: 'RequestHandler decoupled from concrete handlers',
        sourceFile: 'src/handler.ts',
        forbiddenConcreteIdentifiers: ['AuthHandler', 'RateLimitHandler', 'PayloadSizeHandler'],
        description: 'Base RequestHandler must not reference concrete handlers.',
      },
    ],
    rubric: [
      { id: 'chain', label: 'Chain Linking & Forwarding', description: 'setNext() returns successor for fluent chaining and forwards cleanly.', weight: 55 },
      { id: 'short-circuit', label: 'Short-Circuit & Cycle Safety', description: 'Failures stop forwarding and self-cycles throw.', weight: 45 },
    ],
    hints: [
      { level: 1, title: 'Return `next` from `setNext` / `set_next`', content: 'Returning the passed successor reference/pointer enables fluent `a -> b -> c` chaining.' },
      { level: 2, title: 'Forward to the base handler on pass', content: 'In each concrete handler, return an error response if validation fails; otherwise delegate to `RequestHandler::handle` / `super.handle(req)`.' },
    ],
    completionCriteria: ['Visible and hidden tests pass.', 'RequestHandler has zero concrete handler imports.'],
    aiFocusAreas: ['Chain cycle prevention.', 'Fallback terminal response vs unhandled requests.'],
    patternComparison: {
      title: 'Chain of Responsibility vs. Middleware Array Loop',
      prompt: 'Compare linked `RequestHandler` objects with iterating an ordered list/slice of `(req, next) -> res` middleware callbacks.',
      takeaway: 'An array loop avoids linked-list cycle bugs in functional/callback styles, while linked handler objects fit class-based OOP hierarchies cleanly.',
    },
  },
  {
    id: 'command-text-editor',
    title: 'Undoable Text Editor Command Stack',
    patternId: 'command',
    category: 'behavioral',
    difficulty: 'intermediate',
    mode: 'implement',
    summary:
      'Implement the Command Pattern with reversible InsertTextCommand and DeleteTailCommand operations managed by an undo/redo CommandHistory invoker.',
    description: `Build an undo/redo engine for a \`TextDocument\` receiver:
- \`InsertTextCommand\`: appends text on \`execute()\` and removes it on \`undo()\`.
- \`DeleteTailCommand\`: deletes the last \`count\` characters on \`execute()\` (clamped to current length) and restores the exact deleted substring on \`undo()\`.
- \`CommandHistory\`: executes commands, maintains undo/redo stacks, and clears the redo stack when a new command executes.`,
    learningObjectives: [
      'Encapsulate state-mutating operations as objects supporting `execute()` and `undo()`.',
      'Decouple the `CommandHistory` invoker from concrete command implementations.',
    ],
    requirements: [
      'Define `TextCommand` (`execute()`, `undo()`).',
      'Implement `TextDocument` exposing text retrieval, `append(text)`, and `deleteLast` / `delete_last(count)` returning the deleted text.',
      'Implement `InsertTextCommand` and `DeleteTailCommand` capturing the exact state needed to undo cleanly.',
      'Implement `CommandHistory` exposing `execute(cmd)`, `undo()`, `redo()`, and `canUndo`/`can_undo` / `canRedo`/`can_redo`.',
    ],
    constraints: [
      '`CommandHistory` must never import, include, or reference `InsertTextCommand`, `DeleteTailCommand`, or `TextDocument`.',
      'Executing a new command after an `undo()` must clear the redo stack.',
    ],
    expectedStructure: [
      'src/command.ts',
      'src/document.ts',
      'src/commands.ts',
      'src/command-history.ts',
      'src/index.ts',
    ],
    starterFiles: [
      {
        path: 'src/command.ts',
        content: `export interface TextCommand {
  execute(): void;
  undo(): void;
}
`,
      },
      {
        path: 'src/document.ts',
        content: `export class TextDocument {
  private content = '';

  getText(): string {
    return this.content;
  }

  append(text: string): void {
    this.content += text;
  }

  deleteLast(count: number): string {
    if (count <= 0) return '';
    const clamped = Math.min(count, this.content.length);
    const removed = this.content.slice(this.content.length - clamped);
    this.content = this.content.slice(0, this.content.length - clamped);
    return removed;
  }
}
`,
      },
      {
        path: 'src/commands.ts',
        content: `import type { TextCommand } from './command.js';
import type { TextDocument } from './document.js';

export class InsertTextCommand implements TextCommand {
  constructor(
    private readonly doc: TextDocument,
    private readonly text: string,
  ) {
    void this.doc;
    void this.text;
  }

  execute(): void {
    throw new Error('Not implemented');
  }

  undo(): void {
    throw new Error('Not implemented');
  }
}

export class DeleteTailCommand implements TextCommand {
  constructor(
    private readonly doc: TextDocument,
    private readonly count: number,
  ) {
    void this.doc;
    void this.count;
  }

  execute(): void {
    throw new Error('Not implemented');
  }

  undo(): void {
    throw new Error('Not implemented');
  }
}
`,
      },
      {
        path: 'src/command-history.ts',
        content: `import type { TextCommand } from './command.js';

export class CommandHistory {
  // TODO: Implement execute, undo, redo, canUndo, canRedo
  execute(cmd: TextCommand): void {
    void cmd;
    throw new Error('Not implemented');
  }

  undo(): boolean {
    throw new Error('Not implemented');
  }

  redo(): boolean {
    throw new Error('Not implemented');
  }

  canUndo(): boolean {
    throw new Error('Not implemented');
  }

  canRedo(): boolean {
    throw new Error('Not implemented');
  }
}
`,
      },
      {
        path: 'src/index.ts',
        content: `export type { TextCommand } from './command.js';
export { TextDocument } from './document.js';
export { InsertTextCommand, DeleteTailCommand } from './commands.js';
export { CommandHistory } from './command-history.js';
`,
      },
    ],
    visibleTests: `import { describe, expect, it } from 'vitest';
import {
  CommandHistory,
  DeleteTailCommand,
  InsertTextCommand,
  TextDocument,
} from '../src/index.js';

describe('Command Pattern — Undo/Redo Editor (Visible)', () => {
  it('executes, undoes, and redoes insert and delete commands accurately', () => {
    const doc = new TextDocument();
    const history = new CommandHistory();

    history.execute(new InsertTextCommand(doc, 'Hello '));
    history.execute(new InsertTextCommand(doc, 'World!'));
    expect(doc.getText()).toBe('Hello World!');

    history.execute(new DeleteTailCommand(doc, 6));
    expect(doc.getText()).toBe('Hello ');

    expect(history.undo()).toBe(true);
    expect(doc.getText()).toBe('Hello World!');

    expect(history.redo()).toBe(true);
    expect(doc.getText()).toBe('Hello ');
  });

  it('clears redo stack when a new command executes after undo', () => {
    const doc = new TextDocument();
    const history = new CommandHistory();

    history.execute(new InsertTextCommand(doc, 'A'));
    history.execute(new InsertTextCommand(doc, 'B'));
    history.undo();
    expect(history.canRedo()).toBe(true);

    history.execute(new InsertTextCommand(doc, 'C'));
    expect(history.canRedo()).toBe(false);
    expect(doc.getText()).toBe('AC');
  });
});
`,
    hiddenTests: `import { describe, expect, it } from 'vitest';
import { CommandHistory, DeleteTailCommand, TextDocument } from '../src/index.js';

describe('Command Pattern — Undo/Redo Editor (Hidden)', () => {
  it('handles DeleteTailCommand larger than document length and empty undo/redo stacks', () => {
    const doc = new TextDocument();
    doc.append('Hi');
    const history = new CommandHistory();

    expect(history.undo()).toBe(false);
    expect(history.redo()).toBe(false);

    history.execute(new DeleteTailCommand(doc, 99));
    expect(doc.getText()).toBe('');
    history.undo();
    expect(doc.getText()).toBe('Hi');
  });
});
`,
    structuralRules: [
      {
        kind: 'abstraction-exists',
        id: 'text-command-abstraction',
        label: 'TextCommand abstraction implemented by concrete commands',
        fileHint: 'src/command.ts',
        requiredMethods: ['execute', 'undo'],
        minImplementors: 2,
        description: 'TextCommand must be implemented by InsertTextCommand and DeleteTailCommand.',
      },
      {
        kind: 'no-concrete-coupling',
        id: 'history-decoupled',
        label: 'CommandHistory decoupled from concrete commands and receiver',
        sourceFile: 'src/command-history.ts',
        forbiddenConcreteIdentifiers: ['InsertTextCommand', 'DeleteTailCommand', 'TextDocument'],
        description: 'CommandHistory must depend solely on TextCommand.',
      },
      {
        kind: 'runtime-setter-or-collection',
        id: 'history-invoker-api',
        label: 'CommandHistory exposes execute, undo, and redo',
        targetFile: 'src/command-history.ts',
        targetClassName: 'CommandHistory',
        methodNames: ['execute', 'undo', 'redo'],
        description: 'CommandHistory must implement execute, undo, and redo.',
      },
    ],
    rubric: [
      { id: 'state-capture', label: 'Accurate Undo State Capture', description: 'DeleteTailCommand restores exact deleted text even when clamped.', weight: 50 },
      { id: 'invoker', label: 'Invoker Stack & Decoupling', description: 'Undo/redo stacks reset properly with zero coupling to concrete commands.', weight: 50 },
    ],
    hints: [
      { level: 1, title: 'Save deleted substring in DeleteTailCommand', content: 'Store a private `deleted` string field inside `DeleteTailCommand` capturing what `deleteLast`/`delete_last` removed during `execute()`, then pass it back to `doc.append(...)` in `undo()`.' },
      { level: 2, title: 'Reset redoStack on execute()', content: 'In `CommandHistory.execute(cmd)`, invoke `cmd.execute()`, push the command onto the undo stack, and clear the redo stack.' },
    ],
    completionCriteria: ['Visible and hidden tests pass.', 'CommandHistory depends only on TextCommand.'],
    aiFocusAreas: ['Command vs Memento for undo/redo.', 'Handling clamped/partial mutations cleanly on undo.'],
    patternComparison: {
      title: 'Command Deltas vs. Full-Document Memento Snapshots',
      prompt: 'When is storing reversible `TextCommand` operations better than snapshotting the entire document string with Memento?',
      takeaway: 'Commands store tiny deltas for large documents, whereas Mementos are simpler when inverse operations are hard to compute.',
    },
  },
  {
    id: 'iterator-paged-feed',
    title: 'Concurrent Paged Feed Iterator',
    patternId: 'iterator',
    category: 'behavioral',
    difficulty: 'beginner',
    mode: 'implement',
    summary:
      'Implement the Iterator Pattern for a multi-page PagedFeed<T> aggregate supporting independent concurrent iterators over chunked pages.',
    description: `You store items internally in nested chunked pages (a sequence of pages, where each page is a list of \`T\`). Consumers must traverse all items sequentially without knowing page boundaries, and two simultaneous traversals must maintain independent cursor positions.`,
    learningObjectives: [
      'Separate traversal state into independent Iterator instances rather than storing a cursor on the Aggregate.',
      'Implement explicit GoF external iteration (`hasNext`/`has_next` and `next`), plus any language-native iteration protocol declared in the starter files.',
    ],
    requirements: [
      'Define `FeedIterator<T>` declaring `hasNext` / `has_next` (boolean) and `next()` returning `T`.',
      'Implement `PagedFeed<T>` accepting nested pages, exposing `createIterator` / `create_iterator` (and native iteration where present in the starter contract).',
      'Skip empty pages transparently (`[[1], [], [2, 3]]` yields `1, 2, 3`).',
      'Raise an error/exception if `next()` is called when `hasNext` / `has_next` is `false`.',
    ],
    constraints: [
      'Two iterators created from the same `PagedFeed` must advance independently without interfering with each other.',
      'Code must compile cleanly under strict type checking without bypassing the type system.',
    ],
    expectedStructure: ['src/contracts.ts', 'src/paged-feed.ts', 'src/index.ts'],
    starterFiles: [
      {
        path: 'src/contracts.ts',
        content: `export interface FeedIterator<T> {
  hasNext(): boolean;
  next(): T;
}
`,
      },
      {
        path: 'src/paged-feed.ts',
        content: `import type { FeedIterator } from './contracts.js';

export class PagedFeed<T> implements Iterable<T> {
  constructor(private readonly pages: readonly (readonly T[])[]) {
    void this.pages;
  }

  createIterator(): FeedIterator<T> {
    throw new Error('Not implemented');
  }

  [Symbol.iterator](): Iterator<T> {
    throw new Error('Not implemented');
  }
}
`,
      },
      {
        path: 'src/index.ts',
        content: `export type { FeedIterator } from './contracts.js';
export { PagedFeed } from './paged-feed.js';
`,
      },
    ],
    visibleTests: `import { describe, expect, it } from 'vitest';
import { PagedFeed } from '../src/index.js';

describe('Iterator Pattern — PagedFeed (Visible)', () => {
  it('traverses across pages and skips empty pages in both APIs', () => {
    const feed = new PagedFeed<number>([[1, 2], [], [3], [4, 5]]);
    expect([...feed]).toEqual([1, 2, 3, 4, 5]);

    const it1 = feed.createIterator();
    const collected: number[] = [];
    while (it1.hasNext()) {
      collected.push(it1.next());
    }
    expect(collected).toEqual([1, 2, 3, 4, 5]);
  });

  it('maintains independent cursors across concurrent iterators', () => {
    const feed = new PagedFeed<string>([['a', 'b'], ['c']]);
    const first = feed.createIterator();
    const second = feed.createIterator();

    expect(first.next()).toBe('a');
    expect(first.next()).toBe('b');
    expect(second.next()).toBe('a');
    expect(first.next()).toBe('c');
    expect(first.hasNext()).toBe(false);
    expect(second.hasNext()).toBe(true);
  });
});
`,
    hiddenTests: `import { describe, expect, it } from 'vitest';
import { PagedFeed } from '../src/index.js';

describe('Iterator Pattern — PagedFeed (Hidden)', () => {
  it('handles completely empty feeds and throws when advancing past the end', () => {
    const empty = new PagedFeed<number>([[], []]);
    const it = empty.createIterator();
    expect(it.hasNext()).toBe(false);
    expect(() => it.next()).toThrow();
    expect([...empty]).toEqual([]);
  });
});
`,
    structuralRules: [
      {
        kind: 'abstraction-exists',
        id: 'feed-iterator-abstraction',
        label: 'FeedIterator contract defined and implemented',
        fileHint: 'src/contracts.ts',
        requiredMethods: ['hasNext', 'next'],
        minImplementors: 0,
        description: 'FeedIterator interface must define hasNext() and next().',
      },
      {
        kind: 'runtime-setter-or-collection',
        id: 'paged-feed-factory',
        label: 'PagedFeed exposes createIterator',
        targetFile: 'src/paged-feed.ts',
        targetClassName: 'PagedFeed',
        methodNames: ['createIterator'],
        description: 'PagedFeed must expose createIterator().',
      },
    ],
    rubric: [
      { id: 'cursor-isolation', label: 'Independent Iterator Cursors', description: 'Each createIterator() call owns private page/item indices.', weight: 60 },
      { id: 'edge-cases', label: 'Empty Pages & Bounds', description: 'Empty pages skip cleanly and exhausted next() throws.', weight: 40 },
    ],
    hints: [
      { level: 1, title: 'Advance past empty pages in a helper', content: 'In a private `advanceToValid()` helper inside your iterator class, advance `pageIdx` while `pageIdx < pages.length` and `itemIdx >= pages[pageIdx].length` (resetting `itemIdx = 0` on each page advance).' },
      { level: 2, title: 'Delegate any native iteration to createIterator()', content: 'If your starter files declare a language-native iteration hook alongside `createIterator()`, wrap a call to `createIterator()` instead of duplicating page-skipping cursor logic.' },
    ],
    completionCriteria: ['Visible and hidden tests pass.', 'Concurrent iterators do not share cursor state.'],
    aiFocusAreas: ['External vs internal iterators.', 'Lazy page traversal vs flattening into a new collection.'],
    patternComparison: {
      title: 'Explicit Iterator Class vs. Generators / Coroutines',
      prompt: 'Compare writing a dedicated `PagedFeedIterator` class against using a language generator/coroutine yield loop.',
      takeaway: 'Generators eliminate iterator state-machine boilerplate, while explicit Iterator classes make exposing extra methods like `hasNext()`, `peek()`, or `reset()` easy.',
    },
  },
  {
    id: 'mediator-checkout-form',
    title: 'Decoupled Checkout Form Mediator',
    patternId: 'mediator',
    category: 'behavioral',
    difficulty: 'intermediate',
    mode: 'implement',
    summary:
      'Implement the Mediator Pattern so CouponField, AddressField, and SubmitButton coordinate validation rules through CheckoutFormMediator without referencing each other.',
    description: `In a multi-field checkout form:
- \`AddressField\` tracks whether a shipping address is entered.
- \`CouponField\` tracks a promo code (e.g. \`"SAVE20"\` is valid; \`""\` means no coupon; any other non-empty code is invalid).
- \`SubmitButton\` must only be enabled when the trimmed address is non-empty AND the coupon is either empty or \`"SAVE20"\`.

Coordinate these rules inside \`CheckoutFormMediator\` so the three UI colleagues communicate ONLY through \`FormMediator\`.`,
    learningObjectives: [
      'Replace many-to-many peer references with hub-and-spoke Mediator coordination.',
      'Keep UI colleagues reusable and decoupled from sibling controls.',
    ],
    requirements: [
      'Define `FormMediator` declaring `notify(sender, event)`.',
      'Implement `AddressField`, `CouponField`, and `SubmitButton` colleagues holding ONLY a `FormMediator` reference.',
      'Implement `CheckoutFormMediator` wiring the three colleagues and updating submit-button enabled state whenever address or coupon changes.',
      'Support valid coupon `"SAVE20"` (case-insensitive after trimming) and empty coupon `""`; any other code disables submission.',
    ],
    constraints: [
      'Colleague classes must never import, include, or reference `CheckoutFormMediator` or other colleagues directly inside another colleague.',
      'Code must compile cleanly under strict type checking without bypassing the type system.',
    ],
    expectedStructure: ['src/mediator.ts', 'src/colleagues.ts', 'src/checkout-mediator.ts', 'src/index.ts'],
    starterFiles: [
      {
        path: 'src/mediator.ts',
        content: `export interface FormMediator {
  notify(sender: string, event: string): void;
}
`,
      },
      {
        path: 'src/colleagues.ts',
        content: `import type { FormMediator } from './mediator.js';

export class AddressField {
  public value = '';
  constructor(private readonly mediator: FormMediator) {
    void this.mediator;
  }

  setAddress(value: string): void {
    void value;
    throw new Error('Not implemented');
  }
}

export class CouponField {
  public code = '';
  constructor(private readonly mediator: FormMediator) {
    void this.mediator;
  }

  setCode(code: string): void {
    void code;
    throw new Error('Not implemented');
  }
}

export class SubmitButton {
  public enabled = false;
  constructor(private readonly mediator: FormMediator) {
    void this.mediator;
  }

  click(): boolean {
    throw new Error('Not implemented');
  }
}
`,
      },
      {
        path: 'src/checkout-mediator.ts',
        content: `import { AddressField, CouponField, SubmitButton } from './colleagues.js';
import type { FormMediator } from './mediator.js';

export class CheckoutFormMediator implements FormMediator {
  public readonly address = new AddressField(this);
  public readonly coupon = new CouponField(this);
  public readonly submit = new SubmitButton(this);

  public submittedCount = 0;

  notify(sender: string, event: string): void {
    void sender;
    void event;
    throw new Error('Not implemented');
  }
}
`,
      },
      {
        path: 'src/index.ts',
        content: `export type { FormMediator } from './mediator.js';
export { AddressField, CouponField, SubmitButton } from './colleagues.js';
export { CheckoutFormMediator } from './checkout-mediator.js';
`,
      },
    ],
    visibleTests: `import { describe, expect, it } from 'vitest';
import { CheckoutFormMediator } from '../src/index.js';

describe('Mediator Pattern — CheckoutFormMediator (Visible)', () => {
  it('enables submit when address is valid and coupon is empty or SAVE20', () => {
    const form = new CheckoutFormMediator();
    expect(form.submit.enabled).toBe(false);

    form.address.setAddress('221B Baker Street');
    expect(form.submit.enabled).toBe(true);

    form.coupon.setCode('BADCODE');
    expect(form.submit.enabled).toBe(false);
    expect(form.submit.click()).toBe(false);

    form.coupon.setCode(' save20 ');
    expect(form.submit.enabled).toBe(true);
    expect(form.submit.click()).toBe(true);
    expect(form.submittedCount).toBe(1);
  });
});
`,
    hiddenTests: `import { describe, expect, it } from 'vitest';
import { AddressField, CheckoutFormMediator } from '../src/index.js';

describe('Mediator Pattern — CheckoutFormMediator (Hidden)', () => {
  it('notifies mediator even when colleagues are tested with a mock FormMediator', () => {
    const events: Array<[string, string]> = [];
    const field = new AddressField({
      notify(sender, event) {
        events.push([sender, event]);
      },
    });
    field.setAddress('123 Main');
    expect(events).toHaveLength(1);
  });

  it('disables submit again if address is cleared', () => {
    const form = new CheckoutFormMediator();
    form.address.setAddress('123 Main');
    expect(form.submit.enabled).toBe(true);
    form.address.setAddress('   ');
    expect(form.submit.enabled).toBe(false);
  });
});
`,
    structuralRules: [
      {
        kind: 'abstraction-exists',
        id: 'form-mediator-contract',
        label: 'FormMediator interface implemented by CheckoutFormMediator',
        fileHint: 'src/mediator.ts',
        requiredMethods: ['notify'],
        minImplementors: 1,
        description: 'FormMediator must be implemented by CheckoutFormMediator.',
      },
      {
        kind: 'no-concrete-coupling',
        id: 'colleagues-decoupled',
        label: 'Colleagues decoupled from CheckoutFormMediator',
        sourceFile: 'src/colleagues.ts',
        forbiddenConcreteIdentifiers: ['CheckoutFormMediator'],
        description: 'Colleagues must depend only on FormMediator.',
      },
    ],
    rubric: [
      { id: 'coordination', label: 'Centralized Coordination', description: 'CheckoutFormMediator enforces validation rules across fields cleanly.', weight: 55 },
      { id: 'decoupling', label: 'Colleague Isolation', description: 'Colleagues notify FormMediator without knowing sibling controls.', weight: 45 },
    ],
    hints: [
      { level: 1, title: 'Notify mediator from setters and click()', content: 'Call `mediator.notify("address", "change")` when address updates, `mediator.notify("coupon", "change")` when coupon updates, and in `SubmitButton.click()` return `false` if disabled; otherwise notify `("submit", "click")` and return `true`.' },
      { level: 2, title: 'Recompute submit-button state on field changes', content: 'Inside `CheckoutFormMediator.notify()`, check that trimmed address is non-empty and trimmed/uppercased coupon code is either `""` or `"SAVE20"`, then update the submit button enabled flag accordingly.' },
    ],
    completionCriteria: ['Visible and hidden tests pass.', 'Colleagues have zero references to CheckoutFormMediator.'],
    aiFocusAreas: ['Avoiding God-Mediator bloat.', 'Mediator vs Observer for multi-peer UI coordination.'],
    patternComparison: {
      title: 'Mediator vs. Reactive Derived State (Signals / Data Binding)',
      prompt: 'Compare an imperative `CheckoutFormMediator` class against declarative derived state (`canSubmit = hasAddr && couponOk`) in reactive UI frameworks.',
      takeaway: 'Declarative derived state eliminates event plumbing in reactive UIs, whereas Mediator works well in framework-agnostic OOP controllers and workflows.',
    },
  },
  {
    id: 'memento-document-snapshots',
    title: 'Encapsulated Document Snapshot Memento',
    patternId: 'memento',
    category: 'behavioral',
    difficulty: 'intermediate',
    mode: 'implement',
    summary:
      'Implement the Memento Pattern so DocumentEditor saves and restores private state snapshots through an opaque SnapshotHistory caretaker without breaking encapsulation.',
    description: `Implement a \`DocumentEditor\` Originator that maintains private text and cursor state, produces immutable opaque \`DocumentMemento\` snapshots via \`save()\`, and restores them via \`restore(memento)\`.

A \`SnapshotHistory\` Caretaker stores checkpoints in a stack and rolls back without reading or mutating internal editor fields.`,
    learningObjectives: [
      'Externalize and restore internal state without exposing mutable private fields.',
      'Ensure saved mementos cannot be corrupted by subsequent Originator edits or external callers.',
    ],
    requirements: [
      'Expose an opaque `DocumentMemento` token carrying metadata (`label` / creation metadata) without exposing mutable text or cursor state publicly.',
      'Implement `DocumentEditor` with `write(text)`, `moveCursor` / `move_cursor(pos)`, text & cursor getters, `save(label?)` returning `DocumentMemento`, and `restore(memento)`.',
      'Reject foreign/tampered mementos or out-of-bounds cursors (`< 0` or `> text length`).',
      'Implement `SnapshotHistory` with `backup(label?)`, `undo()`, and `size()`.',
    ],
    constraints: [
      '`SnapshotHistory` must treat `DocumentMemento` opaquely without reading text or cursor state from it.',
      'Code must compile cleanly under strict type checking without bypassing the type system.',
    ],
    expectedStructure: ['src/memento.ts', 'src/editor.ts', 'src/history.ts', 'src/index.ts'],
    starterFiles: [
      {
        path: 'src/memento.ts',
        content: `export interface DocumentMemento {
  readonly label: string;
  readonly createdAt: number;
}
`,
      },
      {
        path: 'src/editor.ts',
        content: `import type { DocumentMemento } from './memento.js';

export class DocumentEditor {
  // TODO: Keep text/cursor private, support save() and restore() via WeakMap or symbol privacy
  write(text: string): void {
    void text;
    throw new Error('Not implemented');
  }

  moveCursor(position: number): void {
    void position;
    throw new Error('Not implemented');
  }

  getText(): string {
    throw new Error('Not implemented');
  }

  getCursor(): number {
    throw new Error('Not implemented');
  }

  save(label = 'checkpoint'): DocumentMemento {
    void label;
    throw new Error('Not implemented');
  }

  restore(memento: DocumentMemento): void {
    void memento;
    throw new Error('Not implemented');
  }
}
`,
      },
      {
        path: 'src/history.ts',
        content: `import type { DocumentEditor } from './editor.js';
import type { DocumentMemento } from './memento.js';

export class SnapshotHistory {
  private readonly stack: DocumentMemento[] = [];

  constructor(private readonly editor: DocumentEditor) {}

  backup(label?: string): void {
    void label;
    throw new Error('Not implemented');
  }

  undo(): boolean {
    throw new Error('Not implemented');
  }

  size(): number {
    return this.stack.length;
  }
}
`,
      },
      {
        path: 'src/index.ts',
        content: `export type { DocumentMemento } from './memento.js';
export { DocumentEditor } from './editor.js';
export { SnapshotHistory } from './history.js';
`,
      },
    ],
    visibleTests: `import { describe, expect, it } from 'vitest';
import { DocumentEditor, SnapshotHistory } from '../src/index.js';

describe('Memento Pattern — DocumentEditor (Visible)', () => {
  it('captures and restores private text and cursor snapshots', () => {
    const editor = new DocumentEditor();
    const history = new SnapshotHistory(editor);

    editor.write('Hello');
    editor.moveCursor(2);
    history.backup('v1');

    editor.write(' World');
    expect(editor.getText()).toBe('Hello World');
    expect(editor.getCursor()).toBe(11);

    expect(history.undo()).toBe(true);
    expect(editor.getText()).toBe('Hello');
    expect(editor.getCursor()).toBe(2);
  });
});
`,
    hiddenTests: `import { describe, expect, it } from 'vitest';
import { DocumentEditor, SnapshotHistory } from '../src/index.js';

describe('Memento Pattern — DocumentEditor (Hidden)', () => {
  it('rejects forged mementos, mementos from another editor, and invalid cursor positions', () => {
    const e1 = new DocumentEditor();
    const e2 = new DocumentEditor();
    const m1 = e1.save('e1');

    expect(() => e2.restore(m1)).toThrow();
    expect(() => e1.restore({ label: 'fake', createdAt: 1 })).toThrow();
    expect(() => e1.moveCursor(-1)).toThrow();
    expect(() => e1.moveCursor(5)).toThrow();

    const hist = new SnapshotHistory(e1);
    expect(hist.undo()).toBe(false);
  });
});
`,
    structuralRules: [
      {
        kind: 'runtime-setter-or-collection',
        id: 'editor-memento-api',
        label: 'DocumentEditor implements save and restore',
        targetFile: 'src/editor.ts',
        targetClassName: 'DocumentEditor',
        methodNames: ['save', 'restore'],
        description: 'DocumentEditor must expose save() and restore().',
      },
      {
        kind: 'runtime-setter-or-collection',
        id: 'caretaker-api',
        label: 'SnapshotHistory implements backup and undo',
        targetFile: 'src/history.ts',
        targetClassName: 'SnapshotHistory',
        methodNames: ['backup', 'undo'],
        description: 'SnapshotHistory must expose backup() and undo().',
      },
    ],
    rubric: [
      { id: 'encapsulation', label: 'Opaque Memento Encapsulation', description: 'Private state stays inaccessible outside DocumentEditor and foreign mementos are rejected.', weight: 60 },
      { id: 'caretaker', label: 'Caretaker Stack Behavior', description: 'SnapshotHistory backs up and restores snapshots in LIFO order.', weight: 40 },
    ],
    hints: [
      { level: 1, title: 'Encapsulate snapshot state per Originator instance', content: 'Bind stored snapshot state privately to the creating `DocumentEditor` (for example via an identity map or friend-restricted/package-private fields storing the owning instance) so foreign or forged mementos from another editor are rejected automatically.' },
      { level: 2, title: 'Make DocumentMemento immutable to callers', content: 'Return an immutable `DocumentMemento` from `save()` after capturing the current text and cursor position, ensuring callers and `SnapshotHistory` cannot mutate snapshot state.' },
    ],
    completionCriteria: ['Visible and hidden tests pass.', 'Foreign or forged mementos throw on restore.'],
    aiFocusAreas: ['Narrow vs wide Memento interfaces.', 'Memory bounds of full snapshots.'],
    patternComparison: {
      title: 'Memento Snapshots vs. Command Undo',
      prompt: 'Compare `DocumentEditor.save()`/`restore()` against `InsertTextCommand.undo()`.',
      takeaway: 'Memento preserves encapsulation for complex multi-field state transitions, whereas Command minimizes memory by recording tiny reversible deltas.',
    },
  },
  {
    id: 'state-order-lifecycle',
    title: 'Order Fulfillment State Machine',
    patternId: 'state',
    category: 'behavioral',
    difficulty: 'advanced',
    mode: 'implement',
    summary:
      'Implement the State Pattern to model Draft, Paid, Shipped, and Cancelled order states while preventing illegal transitions without switch-case bloat in OrderContext.',
    description: `An e-commerce order progresses through four states: \`draft\`, \`paid\`, \`shipped\`, and \`cancelled\`.
Allowed transitions:
- \`draft\` → \`pay()\` → \`paid\` | \`cancel()\` → \`cancelled\`
- \`paid\` → \`ship()\` → \`shipped\` | \`cancel()\` → \`cancelled\`
- \`shipped\` and \`cancelled\` are terminal (any \`pay\`, \`ship\`, or \`cancel\` throws an \`Error\`).

Model each state as a cohesive \`OrderState\` class so \`OrderContext\` contains zero \`switch\` or string state conditionals.`,
    learningObjectives: [
      'Eliminate sprawling state `switch` conditionals by delegating behavior to State objects.',
      'Enforce valid state machine transitions explicitly inside each ConcreteState.',
    ],
    requirements: [
      'Define `OrderState` exposing state name (`"draft"`, `"paid"`, `"shipped"`, `"cancelled"`) and transitions `pay(ctx)`, `ship(ctx)`, and `cancel(ctx)`.',
      'Implement `OrderContext` starting in `DraftState`, exposing status retrieval (`getStatus` / `status` per starter contract), `transitionTo` / `transition_to(next)`, `pay()`, `ship()`, and `cancel()`.',
      'Implement `DraftState`, `PaidState`, `ShippedState`, and `CancelledState`.',
      'Raise clear errors/exceptions on illegal transitions (e.g. shipping a `draft` order or cancelling a `shipped` order).',
    ],
    constraints: [
      '`OrderContext` must contain zero `switch` statements or string state comparisons.',
      'Code must compile cleanly under strict type checking without bypassing the type system.',
    ],
    expectedStructure: ['src/order-state.ts', 'src/order-context.ts', 'src/states.ts', 'src/index.ts'],
    starterFiles: [
      {
        path: 'src/order-state.ts',
        content: `export type OrderStatus = 'draft' | 'paid' | 'shipped' | 'cancelled';

export interface OrderTransitionTarget {
  transitionTo(next: OrderState): void;
}

export interface OrderState {
  readonly name: OrderStatus;
  pay(ctx: OrderTransitionTarget): void;
  ship(ctx: OrderTransitionTarget): void;
  cancel(ctx: OrderTransitionTarget): void;
}
`,
      },
      {
        path: 'src/states.ts',
        content: `import type { OrderState, OrderTransitionTarget } from './order-state.js';

// TODO: Implement DraftState, PaidState, ShippedState, and CancelledState
export class DraftState implements OrderState {
  readonly name = 'draft' as const;
  pay(ctx: OrderTransitionTarget): void {
    void ctx;
    throw new Error('Not implemented');
  }
  ship(ctx: OrderTransitionTarget): void {
    void ctx;
    throw new Error('Not implemented');
  }
  cancel(ctx: OrderTransitionTarget): void {
    void ctx;
    throw new Error('Not implemented');
  }
}

export class PaidState implements OrderState {
  readonly name = 'paid' as const;
  pay(ctx: OrderTransitionTarget): void {
    void ctx;
    throw new Error('Not implemented');
  }
  ship(ctx: OrderTransitionTarget): void {
    void ctx;
    throw new Error('Not implemented');
  }
  cancel(ctx: OrderTransitionTarget): void {
    void ctx;
    throw new Error('Not implemented');
  }
}

export class ShippedState implements OrderState {
  readonly name = 'shipped' as const;
  pay(ctx: OrderTransitionTarget): void {
    void ctx;
    throw new Error('Not implemented');
  }
  ship(ctx: OrderTransitionTarget): void {
    void ctx;
    throw new Error('Not implemented');
  }
  cancel(ctx: OrderTransitionTarget): void {
    void ctx;
    throw new Error('Not implemented');
  }
}

export class CancelledState implements OrderState {
  readonly name = 'cancelled' as const;
  pay(ctx: OrderTransitionTarget): void {
    void ctx;
    throw new Error('Not implemented');
  }
  ship(ctx: OrderTransitionTarget): void {
    void ctx;
    throw new Error('Not implemented');
  }
  cancel(ctx: OrderTransitionTarget): void {
    void ctx;
    throw new Error('Not implemented');
  }
}
`,
      },
      {
        path: 'src/order-context.ts',
        content: `import type { OrderState, OrderStatus, OrderTransitionTarget } from './order-state.js';
import { DraftState } from './states.js';

export class OrderContext implements OrderTransitionTarget {
  // TODO: Delegate pay(), ship(), cancel() to the current OrderState without switch/if state checks
  constructor(initialState: OrderState = new DraftState()) {
    void initialState;
  }

  getStatus(): OrderStatus {
    throw new Error('Not implemented');
  }

  transitionTo(next: OrderState): void {
    void next;
    throw new Error('Not implemented');
  }

  pay(): void {
    throw new Error('Not implemented');
  }

  ship(): void {
    throw new Error('Not implemented');
  }

  cancel(): void {
    throw new Error('Not implemented');
  }
}
`,
      },
      {
        path: 'src/index.ts',
        content: `export type { OrderStatus, OrderState, OrderTransitionTarget } from './order-state.js';
export { DraftState, PaidState, ShippedState, CancelledState } from './states.js';
export { OrderContext } from './order-context.js';
`,
      },
    ],
    visibleTests: `import { describe, expect, it } from 'vitest';
import { OrderContext } from '../src/index.js';

describe('State Pattern — OrderContext (Visible)', () => {
  it('supports valid draft -> paid -> shipped lifecycle', () => {
    const order = new OrderContext();
    expect(order.getStatus()).toBe('draft');

    order.pay();
    expect(order.getStatus()).toBe('paid');

    order.ship();
    expect(order.getStatus()).toBe('shipped');
  });

  it('rejects illegal transitions such as shipping draft or cancelling shipped', () => {
    const order = new OrderContext();
    expect(() => order.ship()).toThrow();

    order.pay();
    expect(() => order.pay()).toThrow();

    order.ship();
    expect(() => order.cancel()).toThrow();
  });
});
`,
    hiddenTests: `import { describe, expect, it } from 'vitest';
import { OrderContext } from '../src/index.js';

describe('State Pattern — OrderContext (Hidden)', () => {
  it('supports cancelling from draft or paid and blocks further actions after cancel', () => {
    const a = new OrderContext();
    a.cancel();
    expect(a.getStatus()).toBe('cancelled');
    expect(() => a.pay()).toThrow();
    expect(() => a.ship()).toThrow();

    const b = new OrderContext();
    b.pay();
    b.cancel();
    expect(b.getStatus()).toBe('cancelled');
    expect(() => b.ship()).toThrow();
  });
});
`,
    structuralRules: [
      {
        kind: 'abstraction-exists',
        id: 'order-state-abstraction',
        label: 'OrderState abstraction implemented by all 4 states',
        fileHint: 'src/order-state.ts',
        requiredMethods: ['pay', 'ship', 'cancel'],
        minImplementors: 4,
        description: 'OrderState must be implemented by DraftState, PaidState, ShippedState, and CancelledState.',
      },
      {
        kind: 'no-type-switching',
        id: 'no-state-switch-in-context',
        label: 'No switch or string state branching in OrderContext',
        sourceFile: 'src/order-context.ts',
        maxSwitchOrStringBranching: 0,
        description: 'OrderContext must delegate unconditionally to its current OrderState.',
      },
      {
        kind: 'runtime-setter-or-collection',
        id: 'context-transition-api',
        label: 'OrderContext exposes transitionTo',
        targetFile: 'src/order-context.ts',
        targetClassName: 'OrderContext',
        methodNames: ['transitionTo', 'pay', 'ship', 'cancel'],
        description: 'OrderContext must expose transitionTo and lifecycle operations.',
      },
    ],
    rubric: [
      { id: 'state-graph', label: 'Transition Graph Correctness', description: 'All legal and illegal transitions behave deterministically.', weight: 50 },
      { id: 'delegation', label: 'Pure State Delegation', description: 'OrderContext has zero conditional state checks.', weight: 50 },
    ],
    hints: [
      { level: 1, title: 'Each state triggers the next transition on ctx', content: 'For example, `DraftState.pay(ctx)` transitions the context to a new `PaidState`, while `DraftState.ship()` raises an error (`"Cannot ship an unpaid order"`).' },
      { level: 2, title: 'Keep OrderContext thin', content: '`OrderContext` simply holds the current `OrderState`, returns its state name for status queries, and forwards `pay()`, `ship()`, `cancel()` unconditionally to the active state.' },
    ],
    completionCriteria: ['Visible and hidden tests pass.', 'Zero state switch statements in OrderContext.'],
    aiFocusAreas: ['State vs Strategy intent differences.', 'Stateless singleton state objects vs per-transition instances.'],
    patternComparison: {
      title: 'State Classes vs. Declarative Transition Table',
      prompt: 'Compare 4 `OrderState` classes against a lookup map `{ draft: { pay: "paid", cancel: "cancelled" }, ... }`.',
      takeaway: 'Transition tables are concise when states only change labels; State classes pay off when each state has rich distinct side effects and guards.',
    },
  },
  {
    id: 'template-method-data-pipeline',
    title: 'Invariant ETL Data Import Pipeline',
    patternId: 'template-method',
    category: 'behavioral',
    difficulty: 'beginner',
    mode: 'implement',
    summary:
      'Implement Template Method in an abstract DataPipeline defining an invariant parse -> normalize -> summarize workflow while subclasses supply format-specific parsing.',
    description: `All data importers share an invariant workflow:
1. Reject blank input strings.
2. Call a subclass-specific \`parseRecords\` / \`parse_records\` step to extract raw string items.
3. Trim and filter out empty items (shared step).
4. Format an \`ImportSummary\` (\`count\`, \`items\`) using an optional hook (\`transformItem\` / ` + '`transform_item`' + `).

Implement \`DataPipeline\` as an abstract base class and extend it with \`CsvDataPipeline\` and the structured-lines importer declared in your starter files (\`JsonLinesDataPipeline\` / \`KeyValueLinesPipeline\`).`,
    learningObjectives: [
      'Lock down invariant algorithm structure in a base `process()` template method.',
      'Defer variable parsing steps and optional hooks to subclasses.',
    ],
    requirements: [
      'Implement abstract `DataPipeline` with `process(raw)` returning `ImportSummary`, a protected abstract parsing hook (`parseRecords` / `parse_records`), and an optional item-transform hook (`transformItem` / `transform_item`).',
      'Implement `CsvDataPipeline` splitting comma-separated values.',
      'Implement the structured line-based importer declared in your starter files (`JsonLinesDataPipeline` or `KeyValueLinesPipeline`) extracting non-empty `name` values per line and rejecting invalid records.',
      'Raise an error/exception if `raw` contains only whitespace inside `DataPipeline.process()`.',
    ],
    constraints: [
      'Base `DataPipeline` must never import, include, or reference concrete pipeline subclasses.',
      'Code must compile cleanly under strict type checking without bypassing the type system.',
    ],
    expectedStructure: ['src/data-pipeline.ts', 'src/pipelines.ts', 'src/index.ts'],
    starterFiles: [
      {
        path: 'src/data-pipeline.ts',
        content: `export interface ImportSummary {
  readonly count: number;
  readonly items: readonly string[];
}

export abstract class DataPipeline {
  // TODO: Implement invariant process(raw) template method, abstract parseRecords(), and transformItem() hook
  process(raw: string): ImportSummary {
    void raw;
    throw new Error('Not implemented');
  }

  protected abstract parseRecords(raw: string): string[];

  protected transformItem(item: string): string {
    return item;
  }
}
`,
      },
      {
        path: 'src/pipelines.ts',
        content: `import { DataPipeline } from './data-pipeline.js';

export class CsvDataPipeline extends DataPipeline {
  protected override parseRecords(raw: string): string[] {
    void raw;
    throw new Error('Not implemented');
  }
}

export class JsonLinesDataPipeline extends DataPipeline {
  protected override parseRecords(raw: string): string[] {
    void raw;
    throw new Error('Not implemented');
  }
}
`,
      },
      {
        path: 'src/index.ts',
        content: `export type { ImportSummary } from './data-pipeline.js';
export { DataPipeline } from './data-pipeline.js';
export { CsvDataPipeline, JsonLinesDataPipeline } from './pipelines.js';
`,
      },
    ],
    visibleTests: `import { describe, expect, it } from 'vitest';
import { CsvDataPipeline, JsonLinesDataPipeline } from '../src/index.js';

describe('Template Method — DataPipeline (Visible)', () => {
  it('processes CSV inputs through the shared normalization skeleton', () => {
    const res = new CsvDataPipeline().process(' alpha, , beta , gamma ');
    expect(res).toEqual({ count: 3, items: ['alpha', 'beta', 'gamma'] });
  });

  it('processes JSON-lines inputs extracting name fields', () => {
    const raw = '{"name":"Alice"}\\n\\n{"name":" Bob "}';
    const res = new JsonLinesDataPipeline().process(raw);
    expect(res).toEqual({ count: 2, items: ['Alice', 'Bob'] });
  });

  it('rejects empty raw input', () => {
    expect(() => new CsvDataPipeline().process('   ')).toThrow();
  });
});
`,
    hiddenTests: `import { describe, expect, it } from 'vitest';
import { DataPipeline, JsonLinesDataPipeline } from '../src/index.js';

describe('Template Method — DataPipeline (Hidden)', () => {
  it('supports overriding the transformItem hook in a custom subclass', () => {
    class UpperCsvPipeline extends DataPipeline {
      protected override parseRecords(raw: string): string[] {
        return raw.split('|');
      }
      protected override transformItem(item: string): string {
        return item.toUpperCase();
      }
    }
    expect(new UpperCsvPipeline().process(' a | b ')).toEqual({
      count: 2,
      items: ['A', 'B'],
    });
  });

  it('throws on malformed JSON-lines entries', () => {
    expect(() => new JsonLinesDataPipeline().process('{not-json}')).toThrow();
  });
});
`,
    structuralRules: [
      {
        kind: 'abstraction-exists',
        id: 'pipeline-template-base',
        label: 'DataPipeline abstract template class extended by concrete pipelines',
        fileHint: 'src/data-pipeline.ts',
        requiredMethods: ['process', 'parseRecords'],
        minImplementors: 2,
        description: 'DataPipeline must be extended by CsvDataPipeline and JsonLinesDataPipeline.',
      },
      {
        kind: 'no-concrete-coupling',
        id: 'pipeline-base-decoupled',
        label: 'DataPipeline decoupled from concrete subclasses',
        sourceFile: 'src/data-pipeline.ts',
        forbiddenConcreteIdentifiers: ['CsvDataPipeline', 'JsonLinesDataPipeline'],
        description: 'Base DataPipeline must not reference concrete subclasses.',
      },
    ],
    rubric: [
      { id: 'skeleton', label: 'Invariant Template Skeleton', description: 'Validation, trimming, filtering, and hook invocation live in DataPipeline.process().', weight: 55 },
      { id: 'parsers', label: 'Subclass Parsing Accuracy', description: 'CSV and JSON-lines parsing handle whitespace and malformed rows.', weight: 45 },
    ],
    hints: [
      { level: 1, title: 'Put all shared cleanup inside DataPipeline.process()', content: 'Validate non-blank `raw`, invoke the abstract parse step, trim each item, discard blanks, pass each kept item through the optional transform hook, and return `ImportSummary` (`count`, `items`).' },
      { level: 2, title: 'Validate each line in the structured-lines importer', content: 'Split `raw` by line breaks (`\\r?\\n`), ignore empty lines, validate each non-empty line according to the starter contract (`name` field / `name=<val>`), and extract the raw string.' },
    ],
    completionCriteria: ['Visible and hidden tests pass.', 'DataPipeline has zero references to subclasses.'],
    aiFocusAreas: ['Hollywood Principle ("don\'t call us, we\'ll call you").', 'Template Method inheritance vs Strategy composition.'],
    patternComparison: {
      title: 'Template Method vs. Strategy Composition',
      prompt: 'Compare subclassing `DataPipeline` against passing `{ parse, transform }` strategy callbacks into a concrete `DataPipeline` class.',
      takeaway: 'Strategy composition lets parsers swap at runtime and avoids inheritance coupling; Template Method guarantees invariant step ordering in class hierarchies.',
    },
  },
  {
    id: 'visitor-ast-expressions',
    title: 'Double-Dispatch AST Expression Evaluator',
    patternId: 'visitor',
    category: 'behavioral',
    difficulty: 'expert',
    mode: 'implement',
    summary:
      'Implement the Visitor Pattern using double dispatch over an arithmetic AST (NumberNode, AddNode, MultiplyNode) with independent EvalVisitor and FormatVisitor operations.',
    description: `You have a stable arithmetic expression AST consisting of \`NumberNode\`, \`AddNode\`, and \`MultiplyNode\`.
Implement the Visitor Pattern with true double dispatch (\`node.accept(visitor)\` -> \`visitor.visitX(this)\`) so new operations (\`EvalVisitor\`, \`FormatVisitor\`, and future visitors) can be added without modifying AST node classes or writing runtime type-check / \`switch\` branches inside visitors.`,
    learningObjectives: [
      'Implement double dispatch (`accept` / `visitConcreteNode`) in strongly typed OOP.',
      'Separate data structure nodes from extensible cross-cutting operations.',
    ],
    requirements: [
      'Define `ExprVisitor<R>` (`visitNumber`/`visit_number`, `visitAdd`/`visit_add`, `visitMultiply`/`visit_multiply`) and `ExprNode` accept dispatch per your language starter contracts.',
      'Implement `NumberNode`, `AddNode`, and `MultiplyNode` delegating accept calls via double dispatch.',
      'Implement `EvalVisitor` (computes numeric result) and `FormatVisitor` (formats parenthesized infix expressions, e.g. `"(2 + (3 * 4))"`).',
    ],
    constraints: [
      'Visitors module must contain zero `switch` statements or runtime type casts / type-tag checks.',
      'AST node classes must contain zero evaluation or formatting logic.',
    ],
    expectedStructure: ['src/contracts.ts', 'src/nodes.ts', 'src/visitors.ts', 'src/index.ts'],
    starterFiles: [
      {
        path: 'src/contracts.ts',
        content: `export interface ExprVisitor<R> {
  // TODO: Declare visitNumber, visitAdd, visitMultiply
  visitNumber(node: { readonly value: number }): R;
}

export interface ExprNode {
  accept<R>(visitor: ExprVisitor<R>): R;
}
`,
      },
      {
        path: 'src/nodes.ts',
        content: `import type { ExprNode, ExprVisitor } from './contracts.js';

export class NumberNode implements ExprNode {
  constructor(public readonly value: number) {}
  accept<R>(visitor: ExprVisitor<R>): R {
    void visitor;
    throw new Error('Not implemented');
  }
}

export class AddNode implements ExprNode {
  constructor(
    public readonly left: ExprNode,
    public readonly right: ExprNode,
  ) {}
  accept<R>(visitor: ExprVisitor<R>): R {
    void visitor;
    throw new Error('Not implemented');
  }
}

export class MultiplyNode implements ExprNode {
  constructor(
    public readonly left: ExprNode,
    public readonly right: ExprNode,
  ) {}
  accept<R>(visitor: ExprVisitor<R>): R {
    void visitor;
    throw new Error('Not implemented');
  }
}
`,
      },
      {
        path: 'src/visitors.ts',
        content: `import type { ExprVisitor } from './contracts.js';
import type { AddNode, MultiplyNode, NumberNode } from './nodes.js';

export class EvalVisitor implements ExprVisitor<number> {
  visitNumber(node: NumberNode): number {
    void node;
    throw new Error('Not implemented');
  }
  visitAdd(node: AddNode): number {
    void node;
    throw new Error('Not implemented');
  }
  visitMultiply(node: MultiplyNode): number {
    void node;
    throw new Error('Not implemented');
  }
}

export class FormatVisitor implements ExprVisitor<string> {
  visitNumber(node: NumberNode): string {
    void node;
    throw new Error('Not implemented');
  }
  visitAdd(node: AddNode): string {
    void node;
    throw new Error('Not implemented');
  }
  visitMultiply(node: MultiplyNode): string {
    void node;
    throw new Error('Not implemented');
  }
}
`,
      },
      {
        path: 'src/index.ts',
        content: `export type { ExprVisitor, ExprNode } from './contracts.js';
export { NumberNode, AddNode, MultiplyNode } from './nodes.js';
export { EvalVisitor, FormatVisitor } from './visitors.js';
`,
      },
    ],
    visibleTests: `import { describe, expect, it } from 'vitest';
import {
  AddNode,
  EvalVisitor,
  FormatVisitor,
  MultiplyNode,
  NumberNode,
} from '../src/index.js';

describe('Visitor Pattern — AST Double Dispatch (Visible)', () => {
  const ast = new AddNode(
    new NumberNode(2),
    new MultiplyNode(new NumberNode(3), new NumberNode(4)),
  );

  it('evaluates nested expressions via EvalVisitor', () => {
    expect(ast.accept(new EvalVisitor())).toBe(14);
  });

  it('formats nested expressions via FormatVisitor', () => {
    expect(ast.accept(new FormatVisitor())).toBe('(2 + (3 * 4))');
  });
});
`,
    hiddenTests: `import { describe, expect, it } from 'vitest';
import {
  AddNode,
  MultiplyNode,
  NumberNode,
  type ExprVisitor,
} from '../src/index.js';

describe('Visitor Pattern — AST Double Dispatch (Hidden)', () => {
  it('supports adding a brand-new visitor operation without modifying AST nodes', () => {
    const ast = new MultiplyNode(
      new AddNode(new NumberNode(1), new NumberNode(5)),
      new NumberNode(2),
    );

    const nodeCountVisitor: ExprVisitor<number> = {
      visitNumber: () => 1,
      visitAdd: (n) => 1 + n.left.accept(nodeCountVisitor) + n.right.accept(nodeCountVisitor),
      visitMultiply: (n) => 1 + n.left.accept(nodeCountVisitor) + n.right.accept(nodeCountVisitor),
    };

    expect(ast.accept(nodeCountVisitor)).toBe(5);
  });
});
`,
    structuralRules: [
      {
        kind: 'abstraction-exists',
        id: 'expr-node-abstraction',
        label: 'ExprNode implemented by NumberNode, AddNode, and MultiplyNode',
        fileHint: 'src/contracts.ts',
        requiredMethods: ['accept'],
        minImplementors: 3,
        description: 'ExprNode with accept() must be implemented by all 3 AST node classes.',
      },
      {
        kind: 'abstraction-exists',
        id: 'expr-visitor-abstraction',
        label: 'ExprVisitor implemented by EvalVisitor and FormatVisitor',
        fileHint: 'src/contracts.ts',
        requiredMethods: ['visitNumber', 'visitAdd', 'visitMultiply'],
        minImplementors: 2,
        description: 'ExprVisitor must declare visitNumber, visitAdd, visitMultiply with >= 2 visitors.',
      },
      {
        kind: 'no-type-switching',
        id: 'no-switch-in-visitors',
        label: 'No conditional type switching in visitors.ts',
        sourceFile: 'src/visitors.ts',
        maxSwitchOrStringBranching: 0,
        description: 'Visitors must rely on double dispatch instead of type switching.',
      },
    ],
    rubric: [
      { id: 'double-dispatch', label: 'Double Dispatch Mechanics', description: 'Every node delegates accept(v) to its corresponding visitX(this) method.', weight: 55 },
      { id: 'operations', label: 'Visitor Operations & Extensibility', description: 'EvalVisitor and FormatVisitor traverse recursively and new visitors plug in cleanly.', weight: 45 },
    ],
    hints: [
      { level: 1, title: 'Break interface-node circular dependencies cleanly', content: 'Use forward declarations or type-only imports in your contracts file so `ExprVisitor` can reference concrete node types without creating a runtime/include dependency cycle.' },
      { level: 2, title: 'Recurse via child accept dispatch', content: 'In `EvalVisitor` visit methods, evaluate `left` and `right` children through their `accept` method and combine with `+` or `*`. In `FormatVisitor`, format `"(left + right)"` and `"(left * right)"` recursively.' },
    ],
    completionCriteria: ['Visible and hidden tests pass.', 'Double dispatch works for custom third-party visitors.'],
    aiFocusAreas: ['Trade-off between adding new operations (easy in Visitor) vs new AST node types (hard in Visitor).', 'Visitor vs algebraic data types / tagged union pattern matching.'],
    patternComparison: {
      title: 'Visitor Double Dispatch vs. Tagged Unions / Algebraic Data Types',
      prompt: 'Compare `ExprVisitor<R>` against representing expressions as a closed tagged union / variant processed with exhaustive pattern matching.',
      takeaway: 'Tagged unions are idiomatic when node shapes are closed data; Visitor wins when AST nodes are polymorphic classes with third-party operations.',
    },
  },
];
