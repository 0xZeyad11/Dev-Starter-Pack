import type { UmlClassNode, UmlDiagramSpec, UmlRelationship } from '@dp/shared';

const BOX_W = 220;
const HEADER_H = 38;
const LINE_H = 16;
const COL_GAP = 64;
const ROW_GAP = 56;
const PAD_X = 24;
const PAD_Y = 24;

interface BoxRect {
  node: UmlClassNode;
  x: number;
  y: number;
  w: number;
  h: number;
  attrH: number;
  methodH: number;
}

function measureBox(node: UmlClassNode): { h: number; attrH: number; methodH: number } {
  const attrLines = Math.max(1, node.attributes.length);
  const methodLines = Math.max(1, node.methods.length);
  const attrH = attrLines * LINE_H + 10;
  const methodH = methodLines * LINE_H + 10;
  return {
    h: HEADER_H + attrH + methodH,
    attrH,
    methodH,
  };
}

function getCenter(rect: BoxRect) {
  return { x: rect.x + rect.w / 2, y: rect.y + rect.h / 2 };
}

function getEdgePoint(from: BoxRect, to: BoxRect): { x: number; y: number } {
  const fc = getCenter(from);
  const tc = getCenter(to);
  const dx = tc.x - fc.x;
  const dy = tc.y - fc.y;
  if (dx === 0 && dy === 0) return fc;

  const hw = from.w / 2;
  const hh = from.h / 2;
  const scaleX = dx !== 0 ? hw / Math.abs(dx) : Infinity;
  const scaleY = dy !== 0 ? hh / Math.abs(dy) : Infinity;
  const scale = Math.min(scaleX, scaleY);

  return {
    x: fc.x + dx * scale,
    y: fc.y + dy * scale,
  };
}

function markerForRelationship(rel: UmlRelationship): {
  markerEnd: string;
  markerStart?: string;
  dashed: boolean;
} {
  switch (rel.type) {
    case 'implements':
      return { markerEnd: 'url(#uml-inherit)', dashed: true };
    case 'extends':
      return { markerEnd: 'url(#uml-inherit)', dashed: false };
    case 'depends':
      return { markerEnd: 'url(#uml-open-arrow)', dashed: true };
    case 'associates':
      return { markerEnd: 'url(#uml-open-arrow)', dashed: false };
    case 'aggregates':
      return {
        markerStart: 'url(#uml-agg-diamond)',
        markerEnd: 'url(#uml-open-arrow)',
        dashed: false,
      };
    case 'composes':
      return {
        markerStart: 'url(#uml-comp-diamond)',
        markerEnd: 'url(#uml-open-arrow)',
        dashed: false,
      };
  }
}

export function UmlClassDiagram({ diagram }: { diagram: UmlDiagramSpec }) {
  const maxCol = Math.max(...diagram.nodes.map((n) => n.col), 0);
  const maxRow = Math.max(...diagram.nodes.map((n) => n.row), 0);

  const rowHeights = new Array<number>(maxRow + 1).fill(110);
  const measured = new Map<string, ReturnType<typeof measureBox>>();
  for (const node of diagram.nodes) {
    const m = measureBox(node);
    measured.set(node.id, m);
    rowHeights[node.row] = Math.max(rowHeights[node.row] ?? 0, m.h);
  }

  const rowYOffsets: number[] = [];
  let accY = PAD_Y;
  for (let r = 0; r <= maxRow; r += 1) {
    rowYOffsets[r] = accY;
    accY += (rowHeights[r] ?? 110) + ROW_GAP;
  }

  const rects = new Map<string, BoxRect>();
  for (const node of diagram.nodes) {
    const m = measured.get(node.id)!;
    rects.set(node.id, {
      node,
      x: PAD_X + node.col * (BOX_W + COL_GAP),
      y: rowYOffsets[node.row] ?? PAD_Y,
      w: BOX_W,
      h: m.h,
      attrH: m.attrH,
      methodH: m.methodH,
    });
  }

  const svgWidth = PAD_X * 2 + (maxCol + 1) * BOX_W + maxCol * COL_GAP;
  const svgHeight = accY - ROW_GAP + PAD_Y;

  return (
    <div className="overflow-x-auto rounded border border-cc-border bg-cc-well p-3">
      <div className="mb-2 flex items-center justify-between text-xs text-cc-secondary">
        <span className="font-semibold text-cc-heading">{diagram.title}</span>
        <span className="font-mono text-[10px] text-cc-muted">UML Class Diagram</span>
      </div>

      <svg
        viewBox={`0 0 ${svgWidth} ${svgHeight}`}
        className="w-full max-w-full"
        style={{ minWidth: Math.min(svgWidth, 540), maxHeight: 420 }}
      >
        <defs>
          <marker
            id="uml-inherit"
            viewBox="0 0 12 12"
            refX="11"
            refY="6"
            markerWidth="10"
            markerHeight="10"
            orient="auto"
          >
            <path d="M 1 1 L 11 6 L 1 11 z" fill="var(--bg-well)" stroke="var(--accent)" strokeWidth="1.5" />
          </marker>
          <marker
            id="uml-open-arrow"
            viewBox="0 0 12 12"
            refX="11"
            refY="6"
            markerWidth="9"
            markerHeight="9"
            orient="auto"
          >
            <path d="M 2 2 L 10 6 L 2 10" fill="none" stroke="var(--text-secondary)" strokeWidth="1.5" />
          </marker>
          <marker
            id="uml-agg-diamond"
            viewBox="0 0 14 10"
            refX="1"
            refY="5"
            markerWidth="12"
            markerHeight="10"
            orient="auto"
          >
            <path d="M 1 5 L 7 1 L 13 5 L 7 9 z" fill="var(--bg-well)" stroke="var(--text-secondary)" strokeWidth="1.3" />
          </marker>
          <marker
            id="uml-comp-diamond"
            viewBox="0 0 14 10"
            refX="1"
            refY="5"
            markerWidth="12"
            markerHeight="10"
            orient="auto"
          >
            <path d="M 1 5 L 7 1 L 13 5 L 7 9 z" fill="var(--text-secondary)" stroke="var(--text-secondary)" strokeWidth="1.3" />
          </marker>
        </defs>

        {diagram.relationships.map((rel, idx) => {
          const from = rects.get(rel.from);
          const to = rects.get(rel.to);
          if (!from || !to) return null;

          const start =
            from === to
              ? { x: from.x + from.w, y: from.y + 20 }
              : getEdgePoint(from, to);
          const end =
            from === to
              ? { x: from.x + from.w - 30, y: from.y }
              : getEdgePoint(to, from);

          const style = markerForRelationship(rel);
          const midX = (start.x + end.x) / 2;
          const midY = (start.y + end.y) / 2;

          return (
            <g key={`${rel.from}-${rel.to}-${idx}`}>
              {from === to ? (
                <path
                  d={`M ${start.x} ${start.y} C ${start.x + 36} ${start.y - 20}, ${end.x + 20} ${end.y - 36}, ${end.x} ${end.y}`}
                  fill="none"
                  stroke="var(--border-control)"
                  strokeWidth="1.4"
                  markerEnd={style.markerEnd}
                />
              ) : (
                <line
                  x1={start.x}
                  y1={start.y}
                  x2={end.x}
                  y2={end.y}
                  stroke={rel.type === 'implements' || rel.type === 'extends' ? 'var(--accent)' : 'var(--border-control)'}
                  strokeWidth="1.4"
                  strokeDasharray={style.dashed ? '5,4' : undefined}
                  markerStart={style.markerStart}
                  markerEnd={style.markerEnd}
                />
              )}
              {rel.label && (
                <g transform={`translate(${midX}, ${midY - 6})`}>
                  <rect
                    x={-(rel.label.length * 3.4 + 6)}
                    y={-9}
                    width={rel.label.length * 6.8 + 12}
                    height={14}
                    rx={2}
                    fill="var(--bg-well)"
                  />
                  <text
                    textAnchor="middle"
                    fill="var(--text-secondary)"
                    fontSize="10"
                    fontFamily="ui-monospace, monospace"
                  >
                    {rel.label}
                  </text>
                </g>
              )}
            </g>
          );
        })}

        {Array.from(rects.values()).map((rect) => {
          const { node, x, y, w, h, attrH } = rect;
          const isInterface = node.stereotype === 'interface';
          const isAbstract = node.stereotype === 'abstract';
          return (
            <g key={node.id} transform={`translate(${x}, ${y})`}>
              <rect
                width={w}
                height={h}
                rx={4}
                fill="var(--bg-surface)"
                stroke={isInterface ? 'var(--accent)' : isAbstract ? 'var(--status-purple)' : 'var(--border-strong)'}
                strokeWidth="1.2"
              />
              {node.stereotype && node.stereotype !== 'class' && (
                <text
                  x={w / 2}
                  y={13}
                  textAnchor="middle"
                  fill={isInterface ? 'var(--accent)' : 'var(--status-purple)'}
                  fontSize="9.5"
                  fontFamily="ui-monospace, monospace"
                >
                  {`<<${node.stereotype}>>`}
                </text>
              )}
              <text
                x={w / 2}
                y={node.stereotype && node.stereotype !== 'class' ? 28 : 23}
                textAnchor="middle"
                fill="var(--text-heading)"
                fontSize="12"
                fontWeight="600"
                fontStyle={isAbstract ? 'italic' : 'normal'}
              >
                {node.name}
              </text>

              <line x1={0} y1={HEADER_H} x2={w} y2={HEADER_H} stroke="var(--border-subtle)" strokeWidth="1" />

              {node.attributes.length === 0 ? (
                <text x={8} y={HEADER_H + 15} fill="var(--text-muted)" fontSize="10" fontFamily="monospace">
                  (none)
                </text>
              ) : (
                node.attributes.map((attr, i) => (
                  <text
                    key={i}
                    x={8}
                    y={HEADER_H + 15 + i * LINE_H}
                    fill="var(--text-secondary)"
                    fontSize="10.5"
                    fontFamily="ui-monospace, monospace"
                  >
                    {attr.length > 31 ? `${attr.slice(0, 29)}…` : attr}
                  </text>
                ))
              )}

              <line
                x1={0}
                y1={HEADER_H + attrH}
                x2={w}
                y2={HEADER_H + attrH}
                stroke="var(--border-subtle)"
                strokeWidth="1"
              />

              {node.methods.map((method, i) => (
                <text
                  key={i}
                  x={8}
                  y={HEADER_H + attrH + 15 + i * LINE_H}
                  fill="var(--text-primary)"
                  fontSize="10.5"
                  fontFamily="ui-monospace, monospace"
                >
                  {method.length > 31 ? `${method.slice(0, 29)}…` : method}
                </text>
              ))}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
