import '@testing-library/jest-dom/vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { NotesEditor } from '../components/notes/NotesEditor';
import {
  MarkdownBlock,
  MarkdownHeading,
  MarkdownInline,
  MarkdownListItem,
} from '../components/ui/markdown';

describe('Tokyo Night Rich Markdown & Math Renderer', () => {
  it('renders inline code, bold, italic, strikethrough, preserves snake_case, and blocks unsafe URLs', () => {
    render(
      <div>
        <p>
          <MarkdownInline text="Send `GET /orders/42` with **Idempotency-Key** and *retry_budget* using foo_bar_baz plus ~~deprecated~~." />
        </p>
        <p>
          <MarkdownInline text="Docs: [HTTP Spec](https://example.com/http) or [Bad](javascript:alert(1))" />
        </p>
      </div>,
    );

    const codeEl = screen.getByText('GET /orders/42');
    expect(codeEl.tagName).toBe('CODE');
    expect(codeEl).toHaveClass('md-inline-code');

    const boldEl = screen.getByText('Idempotency-Key');
    expect(boldEl.tagName).toBe('STRONG');

    const emEl = screen.getByText('retry_budget');
    expect(emEl.tagName).toBe('EM');

    expect(screen.getByText(/foo_bar_baz/)).toBeInTheDocument();
    expect(screen.queryByText('bar')).toBeNull();

    expect(screen.getByText('deprecated').tagName).toBe('DEL');

    const safeLink = screen.getByRole('link', { name: 'HTTP Spec' });
    expect(safeLink).toHaveAttribute('href', 'https://example.com/http');

    expect(screen.queryByRole('link', { name: 'Bad' })).toBeNull();
    expect(screen.getByText(/Bad/)).toBeInTheDocument();
  });

  it('renders inline math and display math formulas while preserving currency text', () => {
    const { container } = render(
      <div>
        <p>
          <MarkdownInline text="Budget from $10 to $50 and charge $20 once, keeping $p_{99} \le 200\text{ ms}$." />
        </p>
        <MarkdownBlock content={'$$\\text{Avg RPS} = \\frac{10^7}{86{,}400}$$'} />
      </div>,
    );

    expect(screen.getByText(/Budget from \$10 to \$50 and charge \$20 once/)).toBeInTheDocument();

    const inlineMath = container.querySelectorAll('.md-math-inline');
    expect(inlineMath).toHaveLength(1);
    expect(inlineMath[0]).toHaveTextContent('p99 ≤ 200 ms');
    expect(inlineMath[0]?.querySelector('sub')).toHaveTextContent('99');

    const displayMath = screen.getByRole('math');
    expect(displayMath).toHaveClass('md-math-block');
    expect(displayMath.querySelector('.md-frac')).toBeInTheDocument();
    expect(displayMath.querySelector('.md-frac-num')?.querySelector('sup')).toHaveTextContent('7');
    expect(displayMath.querySelector('.md-frac-den')).toHaveTextContent('86,400');
  });

  it('renders MarkdownBlock headings without raw hash markers, plus blockquotes, lists, hr, tables, and code blocks', () => {
    const md = [
      '# Request Lifecycle',
      '',
      '> Every hop adds tail latency when queues saturate.',
      '',
      '- DNS lookup',
      '- TCP handshake',
      '',
      '1. Parse headers',
      '2. Query replica',
      '',
      '---',
      '',
      '| Layer | Protocol |',
      '| --- | --- |',
      '| Transport | `TCP` |',
      '',
      '```http',
      'GET /health HTTP/1.1',
      '```',
    ].join('\n');

    render(<MarkdownBlock content={md} />);

    const h1 = screen.getByRole('heading', { level: 1, name: 'Request Lifecycle' });
    expect(h1.textContent).toBe('Request Lifecycle');
    expect(h1.textContent).not.toContain('#');
    expect(screen.getByText(/Every hop adds tail latency/)).toBeInTheDocument();
    expect(screen.getByText('DNS lookup')).toBeInTheDocument();
    expect(screen.getByText('Parse headers')).toBeInTheDocument();
    expect(screen.getByText('Transport')).toBeInTheDocument();
    expect(screen.getByText('TCP').tagName).toBe('CODE');
    expect(screen.getByText('http')).toBeInTheDocument();
    expect(screen.getByText('GET /health HTTP/1.1')).toBeInTheDocument();
  });

  it('keeps MarkdownHeading free of hash characters and auto-bolds MarkdownListItem lead-ins', () => {
    render(
      <div>
        <MarkdownHeading level={2}>Key Terms Glossary (Plain English)</MarkdownHeading>
        <ul>
          <li>
            <MarkdownListItem text="Simplicity vs. Scale: One server is trivial to debug." />
          </li>
        </ul>
      </div>,
    );
    const h2 = screen.getByRole('heading', { level: 2, name: 'Key Terms Glossary (Plain English)' });
    expect(h2.textContent).toBe('Key Terms Glossary (Plain English)');

    const lead = screen.getByText('Simplicity vs. Scale:');
    expect(lead.tagName).toBe('STRONG');
  });

  it('switches NotesEditor between Write and rendered Markdown Preview', async () => {
    const user = userEvent.setup();
    render(
      <NotesEditor
        targetType="pattern"
        targetId="strategy"
        initialContent={'## Note Title\nUse `Context` with **Strategy**.'}
        initialUpdatedAt={null}
      />,
    );

    expect(screen.getByRole('textbox')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Preview' }));

    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    const h2 = screen.getByRole('heading', { level: 2, name: 'Note Title' });
    expect(h2.textContent).toBe('Note Title');
    expect(screen.getByText('Context').tagName).toBe('CODE');
    expect(screen.getByText('Strategy').tagName).toBe('STRONG');
  });
});
