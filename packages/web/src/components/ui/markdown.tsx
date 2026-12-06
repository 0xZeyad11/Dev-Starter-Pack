import type { ReactNode } from 'react';
import { cn } from '../../lib/utils';

const SAFE_LINK_PREFIXES = ['https://', 'http://', '/'];

function isSafeHref(url: string): boolean {
  const trimmed = url.trim().toLowerCase();
  return SAFE_LINK_PREFIXES.some((prefix) => trimmed.startsWith(prefix));
}

function readBracedGroup(src: string, startIdx: number): { content: string; nextIndex: number } | null {
  if (src[startIdx] !== '{') return null;
  let depth = 0;
  for (let idx = startIdx; idx < src.length; idx++) {
    const ch = src[idx];
    if (ch === '{') depth++;
    else if (ch === '}') {
      depth--;
      if (depth === 0) {
        return {
          content: src.slice(startIdx + 1, idx),
          nextIndex: idx + 1,
        };
      }
    }
  }
  return null;
}

const MATH_COMMANDS: Record<string, string> = {
  times: '×',
  div: '÷',
  approx: '≈',
  le: '≤',
  leq: '≤',
  ge: '≥',
  geq: '≥',
  ne: '≠',
  neq: '≠',
  to: '→',
  rightarrow: '→',
  propto: '∝',
  lambda: 'λ',
  mu: 'μ',
  cdot: '·',
  pm: '±',
  sum: '∑',
  quad: '\u2003',
  qquad: '\u2003\u2003',
};

export function renderMathExpression(expr: string, keyPrefix = 'm'): ReactNode[] {
  const nodes: ReactNode[] = [];
  let textBuf = '';
  let i = 0;
  let keyIdx = 0;

  const flushText = () => {
    if (textBuf.length > 0) {
      nodes.push(textBuf);
      textBuf = '';
    }
  };

  while (i < expr.length) {
    const ch = expr[i] ?? '';

    if (ch === '{' && expr[i + 1] === ',' && expr[i + 2] === '}') {
      textBuf += ',';
      i += 3;
      continue;
    }

    if (ch === '\\') {
      if (expr[i + 1] === ',') {
        textBuf += ' ';
        i += 2;
        continue;
      }

      if (expr.startsWith('\\frac', i)) {
        let cursor = i + 5;
        while (expr[cursor] === ' ') cursor++;
        const numGroup = readBracedGroup(expr, cursor);
        if (numGroup) {
          let denCursor = numGroup.nextIndex;
          while (expr[denCursor] === ' ') denCursor++;
          const denGroup = readBracedGroup(expr, denCursor);
          if (denGroup) {
            flushText();
            nodes.push(
              <span key={`${keyPrefix}-frac-${keyIdx++}`} className="md-frac">
                <span className="md-frac-num">
                  {renderMathExpression(numGroup.content, `${keyPrefix}-n-${keyIdx}`)}
                </span>
                <span className="md-frac-den">
                  {renderMathExpression(denGroup.content, `${keyPrefix}-d-${keyIdx}`)}
                </span>
              </span>,
            );
            i = denGroup.nextIndex;
            continue;
          }
        }
      }

      if (expr.startsWith('\\text', i)) {
        let cursor = i + 5;
        while (expr[cursor] === ' ') cursor++;
        const textGroup = readBracedGroup(expr, cursor);
        if (textGroup) {
          flushText();
          nodes.push(
            <span key={`${keyPrefix}-txt-${keyIdx++}`} className="font-sans not-italic font-medium">
              {textGroup.content.replace(/\{,\}/g, ',')}
            </span>,
          );
          i = textGroup.nextIndex;
          continue;
        }
      }

      const cmdMatch = /^\\([A-Za-z]+)/.exec(expr.slice(i));
      if (cmdMatch) {
        const cmd = cmdMatch[1] ?? '';
        const sym = MATH_COMMANDS[cmd];
        if (sym) {
          textBuf += sym;
          i += cmdMatch[0].length;
          continue;
        }
      }
    }

    if (ch === '^' || ch === '_') {
      const isSup = ch === '^';
      let content = '';
      let nextIdx = i + 1;

      if (expr[nextIdx] === '{') {
        const group = readBracedGroup(expr, nextIdx);
        if (group) {
          content = group.content;
          nextIdx = group.nextIndex;
        }
      } else if (nextIdx < expr.length) {
        content = expr[nextIdx] ?? '';
        nextIdx++;
      }

      if (content.length > 0) {
        flushText();
        const inner = renderMathExpression(content, `${keyPrefix}-${isSup ? 'sup' : 'sub'}-${keyIdx}`);
        nodes.push(
          isSup ? (
            <sup key={`${keyPrefix}-sup-${keyIdx++}`} className="text-[0.72em] leading-none">
              {inner}
            </sup>
          ) : (
            <sub key={`${keyPrefix}-sub-${keyIdx++}`} className="text-[0.72em] leading-none">
              {inner}
            </sub>
          ),
        );
        i = nextIdx;
        continue;
      }
    }

    if (ch === '{' || ch === '}') {
      i++;
      continue;
    }

    textBuf += ch;
    i++;
  }

  flushText();
  return nodes;
}

function findInlineMathMatch(input: string): { index: number; length: number; expr: string } | null {
  for (let i = 0; i < input.length; i++) {
    if (input[i] !== '$') continue;
    if (input[i + 1] === '$') {
      i++;
      continue;
    }
    const prev = i > 0 ? (input[i - 1] ?? '') : '';
    if (/[A-Za-z0-9\\]/.test(prev)) continue;

    const closeIdx = input.indexOf('$', i + 1);
    if (closeIdx === -1) break;

    const rawExpr = input.slice(i + 1, closeIdx);
    if (
      rawExpr.length === 0 ||
      rawExpr.includes('\n') ||
      /^\s/.test(rawExpr) ||
      /\s$/.test(rawExpr)
    ) {
      continue;
    }

    // Never confuse currency like "$20 to $50" with math
    const hasMathSignal = /[\\^_=+*/<>]|-(?=[A-Za-z0-9(])/.test(rawExpr);
    if (!hasMathSignal) continue;

    return {
      index: i,
      length: closeIdx - i + 1,
      expr: rawExpr,
    };
  }
  return null;
}

interface InlineMatch {
  index: number;
  length: number;
  node: ReactNode;
  prefixText?: string;
}

function findNextInlineMatch(input: string, keyPrefix: string, keyIndex: number): InlineMatch | null {
  const candidates: InlineMatch[] = [];

  const codeMatch = /`([^`\n]+)`/.exec(input);
  if (codeMatch && codeMatch.index !== undefined) {
    const codeText = codeMatch[1] ?? '';
    candidates.push({
      index: codeMatch.index,
      length: codeMatch[0].length,
      node: (
        <code key={`${keyPrefix}-code-${keyIndex}`} className="md-inline-code">
          {codeText}
        </code>
      ),
    });
  }

  const mathMatch = findInlineMathMatch(input);
  if (mathMatch) {
    candidates.push({
      index: mathMatch.index,
      length: mathMatch.length,
      node: (
        <span
          key={`${keyPrefix}-math-${keyIndex}`}
          className="md-math-inline"
          aria-label={mathMatch.expr}
        >
          {renderMathExpression(mathMatch.expr, `${keyPrefix}-m-${keyIndex}`)}
        </span>
      ),
    });
  }

  const boldMatch = /\*\*([^*\n]+?)\*\*/.exec(input);
  if (boldMatch && boldMatch.index !== undefined) {
    const boldInner = boldMatch[1] ?? '';
    candidates.push({
      index: boldMatch.index,
      length: boldMatch[0].length,
      node: (
        <strong key={`${keyPrefix}-bold-${keyIndex}`} className="font-bold text-cc-strong">
          <MarkdownInline text={boldInner} />
        </strong>
      ),
    });
  }

  const strikeMatch = /~~([^~\n]+?)~~/.exec(input);
  if (strikeMatch && strikeMatch.index !== undefined) {
    const strikeText = strikeMatch[1] ?? '';
    candidates.push({
      index: strikeMatch.index,
      length: strikeMatch[0].length,
      node: (
        <del key={`${keyPrefix}-strike-${keyIndex}`} className="line-through text-cc-muted">
          {strikeText}
        </del>
      ),
    });
  }

  const linkMatch = /\[([^\]\n]+)\]\(([^)\s]+)\)/.exec(input);
  if (linkMatch && linkMatch.index !== undefined) {
    const label = linkMatch[1] ?? '';
    const url = linkMatch[2] ?? '';
    const isExternal = url.startsWith('http://') || url.startsWith('https://');
    candidates.push({
      index: linkMatch.index,
      length: linkMatch[0].length,
      node: isSafeHref(url) ? (
        <a
          key={`${keyPrefix}-link-${keyIndex}`}
          href={url}
          target={isExternal ? '_blank' : undefined}
          rel={isExternal ? 'noopener noreferrer' : undefined}
          className="font-medium text-cc-accent underline decoration-cc-accent/50 underline-offset-2 hover:text-cc-accent-hover hover:decoration-cc-accent-hover"
        >
          {label}
        </a>
      ) : (
        <span key={`${keyPrefix}-unsafe-link-${keyIndex}`} className="text-cc-secondary">
          {label}
        </span>
      ),
    });
  }

  const starItalicMatch = /\*([^*\n\s](?:[^*\n]*?[^*\n\s])?)\*/.exec(input);
  if (starItalicMatch && starItalicMatch.index !== undefined) {
    const emText = starItalicMatch[1] ?? '';
    candidates.push({
      index: starItalicMatch.index,
      length: starItalicMatch[0].length,
      node: (
        <em key={`${keyPrefix}-em-${keyIndex}`} className="italic text-cc-primary">
          {emText}
        </em>
      ),
    });
  }

  const underItalicMatch =
    /(^|[\s(["'])_([^_\n\s](?:[^_\n]*?[^_\n\s])?)_(?=$|[\s).,!?:;\]"'])/.exec(input);
  if (underItalicMatch && underItalicMatch.index !== undefined) {
    const prefixText = underItalicMatch[1] ?? '';
    const emText = underItalicMatch[2] ?? '';
    candidates.push({
      index: underItalicMatch.index,
      length: underItalicMatch[0].length,
      prefixText,
      node: (
        <em key={`${keyPrefix}-uem-${keyIndex}`} className="italic text-cc-primary">
          {emText}
        </em>
      ),
    });
  }

  if (candidates.length === 0) return null;

  candidates.sort((a, b) => a.index - b.index);
  return candidates[0] ?? null;
}

export function renderInlineNodes(text: string, keyPrefix = 'inl'): ReactNode {
  if (!text) return null;
  const parts: ReactNode[] = [];
  let remaining = text;
  let count = 0;

  while (remaining.length > 0) {
    const next = findNextInlineMatch(remaining, keyPrefix, count++);
    if (!next) {
      parts.push(remaining);
      break;
    }

    if (next.index > 0) {
      parts.push(remaining.slice(0, next.index));
    }
    if (next.prefixText) {
      parts.push(next.prefixText);
    }
    parts.push(next.node);
    remaining = remaining.slice(next.index + next.length);
  }

  return parts.length === 1 ? parts[0] : parts;
}

export function MarkdownInline({
  text,
  className,
}: {
  text: string;
  className?: string;
}) {
  const rendered = renderInlineNodes(text);
  if (className) {
    return <span className={className}>{rendered}</span>;
  }
  return <>{rendered}</>;
}

export function MarkdownListItem({ text }: { text: string }) {
  if (!text.startsWith('**')) {
    const leadMatch = /^([A-Za-z0-9][^:]{1,52}):\s+(.+)$/.exec(text);
    const label = leadMatch?.[1];
    const rest = leadMatch?.[2];
    if (label && rest && !/^https?$/i.test(label)) {
      return (
        <>
          <strong className="font-bold text-cc-strong">{label}:</strong>{' '}
          <MarkdownInline text={rest} />
        </>
      );
    }
  }
  return <MarkdownInline text={text} />;
}

export function MarkdownHeading({
  level = 2,
  children,
  id,
  className,
  icon,
  underline,
}: {
  level?: 1 | 2 | 3 | 4;
  children: ReactNode;
  id?: string;
  className?: string;
  icon?: ReactNode;
  underline?: boolean;
}) {
  const Tag = `h${level}` as 'h1' | 'h2' | 'h3' | 'h4';
  const showUnderline = underline ?? level <= 2;

  const sizeClass =
    level === 1
      ? 'text-2xl sm:text-[28px] font-bold text-cc-heading'
      : level === 2
        ? 'text-lg sm:text-[21px] font-bold text-cc-heading'
        : level === 3
          ? 'text-base sm:text-[17px] font-bold text-cc-heading'
          : 'text-[15px] font-semibold text-cc-heading';

  return (
    <Tag
      id={id}
      className={cn(
        'font-display flex items-center gap-2.5 tracking-tight',
        sizeClass,
        showUnderline && 'border-b border-cc-border pb-2',
        className,
      )}
    >
      {icon}
      <span>{children}</span>
    </Tag>
  );
}

function splitTableRow(line: string): string[] {
  const trimmed = line.trim().replace(/^\|/, '').replace(/\|$/, '');
  return trimmed.split('|').map((cell) => cell.trim());
}

function isTableSeparator(line: string): boolean {
  return /^\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)+\|?$/.test(line.trim());
}

function lineAt(lines: readonly string[], index: number): string {
  return lines[index] ?? '';
}

export function MarkdownBlock({
  content,
  className,
}: {
  content: string;
  className?: string;
}) {
  const lines = content.replace(/\r\n/g, '\n').split('\n');
  const blocks: ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lineAt(lines, i);
    const trimmed = line.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    // 1. Display Math Block ($$ ... $$)
    if (trimmed.startsWith('$$')) {
      let expr = '';
      if (trimmed.length > 4 && trimmed.endsWith('$$')) {
        expr = trimmed.slice(2, -2).trim();
        i++;
      } else {
        const mathLines: string[] = [];
        const afterOpen = trimmed.slice(2).trim();
        if (afterOpen) mathLines.push(afterOpen);
        i++;
        while (i < lines.length && !lineAt(lines, i).trim().endsWith('$$')) {
          mathLines.push(lineAt(lines, i).trim());
          i++;
        }
        if (i < lines.length) {
          const closing = lineAt(lines, i).trim().slice(0, -2).trim();
          if (closing) mathLines.push(closing);
          i++;
        }
        expr = mathLines.join(' ');
      }
      blocks.push(
        <div
          key={`dmath-${i}`}
          role="math"
          aria-label={expr}
          className="md-math-block"
        >
          {renderMathExpression(expr, `dm-${i}`)}
        </div>,
      );
      continue;
    }

    // 2. Fenced code block
    if (trimmed.startsWith('```')) {
      const lang = trimmed.slice(3).trim();
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lineAt(lines, i).trim().startsWith('```')) {
        codeLines.push(lineAt(lines, i));
        i++;
      }
      if (i < lines.length && lineAt(lines, i).trim().startsWith('```')) {
        i++;
      }
      blocks.push(
        <div key={`code-${i}`} className="md-code-block">
          {lang && (
            <div className="border-b border-cc-border bg-cc-surface px-3.5 py-1.5 font-mono text-[11px] font-semibold uppercase tracking-wide text-cc-muted">
              {lang}
            </div>
          )}
          <pre className="overflow-x-auto p-3.5 font-mono text-sm leading-relaxed text-cc-cyan">
            <code>{codeLines.join('\n')}</code>
          </pre>
        </div>,
      );
      continue;
    }

    // 3. Horizontal rule
    if (/^(\*\s*\*\s*\*|-\s*-\s*-|_\s*_\s*_)\s*$/.test(trimmed)) {
      blocks.push(<hr key={`hr-${i}`} className="my-4 border-cc-border" />);
      i++;
      continue;
    }

    // 4. ATX Heading
    const headingMatch = /^(#{1,4})\s+(.+)$/.exec(trimmed);
    if (headingMatch) {
      const hashes = headingMatch[1] ?? '##';
      const headingText = headingMatch[2] ?? '';
      const level = Math.min(4, Math.max(1, hashes.length)) as 1 | 2 | 3 | 4;
      blocks.push(
        <MarkdownHeading key={`h-${i}`} level={level} underline={level <= 2}>
          <MarkdownInline text={headingText} />
        </MarkdownHeading>,
      );
      i++;
      continue;
    }

    // 5. Blockquote
    if (trimmed.startsWith('>')) {
      const quoteLines: string[] = [];
      while (i < lines.length && lineAt(lines, i).trim().startsWith('>')) {
        quoteLines.push(lineAt(lines, i).trim().replace(/^>\s?/, ''));
        i++;
      }
      blocks.push(
        <blockquote key={`bq-${i}`} className="md-blockquote space-y-1.5">
          {quoteLines
            .filter((l) => l.length > 0)
            .map((ql, idx) => (
              <p key={idx} className="leading-relaxed">
                <MarkdownInline text={ql} />
              </p>
            ))}
        </blockquote>,
      );
      continue;
    }

    // 6. GFM Table
    if (
      trimmed.includes('|') &&
      i + 1 < lines.length &&
      isTableSeparator(lineAt(lines, i + 1))
    ) {
      const headers = splitTableRow(line);
      i += 2;
      const rows: string[][] = [];
      while (
        i < lines.length &&
        lineAt(lines, i).trim().includes('|') &&
        lineAt(lines, i).trim().length > 0
      ) {
        rows.push(splitTableRow(lineAt(lines, i)));
        i++;
      }
      blocks.push(
        <div key={`tbl-${i}`} className="overflow-x-auto rounded border border-cc-border">
          <table className="md-table">
            <thead>
              <tr>
                {headers.map((head, hIdx) => (
                  <th key={hIdx}>
                    <MarkdownInline text={head} />
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, rIdx) => (
                <tr key={rIdx}>
                  {headers.map((_, cIdx) => (
                    <td key={cIdx}>
                      <MarkdownInline text={row[cIdx] ?? ''} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>,
      );
      continue;
    }

    // 7. Unordered list
    if (/^[-*+]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*[-*+]\s+/.test(lineAt(lines, i))) {
        items.push(lineAt(lines, i).trim().replace(/^[-*+]\s+/, ''));
        i++;
      }
      blocks.push(
        <ul key={`ul-${i}`} className="list-disc space-y-1.5 pl-6 text-cc-primary">
          {items.map((item, idx) => (
            <li key={idx} className="leading-relaxed">
              <MarkdownListItem text={item} />
            </li>
          ))}
        </ul>,
      );
      continue;
    }

    // 8. Ordered list
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lineAt(lines, i))) {
        items.push(lineAt(lines, i).trim().replace(/^\d+\.\s+/, ''));
        i++;
      }
      blocks.push(
        <ol key={`ol-${i}`} className="list-decimal space-y-1.5 pl-6 text-cc-primary">
          {items.map((item, idx) => (
            <li key={idx} className="leading-relaxed">
              <MarkdownListItem text={item} />
            </li>
          ))}
        </ol>,
      );
      continue;
    }

    // 9. Paragraph
    const paraLines: string[] = [];
    while (i < lines.length) {
      const curr = lineAt(lines, i).trim();
      if (
        curr.length === 0 ||
        curr.startsWith('$$') ||
        curr.startsWith('```') ||
        curr.startsWith('>') ||
        /^#{1,4}\s+/.test(curr) ||
        /^[-*+]\s+/.test(curr) ||
        /^\d+\.\s+/.test(curr) ||
        /^(\*\s*\*\s*\*|-\s*-\s*-|_\s*_\s*_)\s*$/.test(curr)
      ) {
        break;
      }
      paraLines.push(curr);
      i++;
    }
    if (paraLines.length > 0) {
      blocks.push(
        <p key={`p-${i}`} className="leading-relaxed text-cc-primary">
          <MarkdownInline text={paraLines.join(' ')} />
        </p>,
      );
    }
  }

  return <div className={cn('md-prose space-y-3.5', className)}>{blocks}</div>;
}
