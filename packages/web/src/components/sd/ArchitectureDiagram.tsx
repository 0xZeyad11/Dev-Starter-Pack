import type { SdDiagramNodeKind, SdDiagramSpec } from '@dp/shared';

const KIND_ACCENTS: Record<SdDiagramNodeKind, { stroke: string; badge: string; text: string; tag: string }> = {
  client: { stroke: 'var(--accent)', badge: 'var(--tint-info)', text: 'var(--accent)', tag: 'CLIENT' },
  dns: { stroke: 'var(--status-purple)', badge: 'var(--tint-purple)', text: 'var(--status-purple)', tag: 'DNS' },
  cdn: { stroke: 'var(--status-cyan)', badge: 'var(--tint-cyan)', text: 'var(--status-cyan)', tag: 'CDN' },
  'load-balancer': { stroke: 'var(--status-pass)', badge: 'var(--tint-pass)', text: 'var(--status-pass)', tag: 'LB' },
  'api-gateway': { stroke: 'var(--status-cyan)', badge: 'var(--tint-cyan)', text: 'var(--status-cyan)', tag: 'GW' },
  server: { stroke: 'var(--accent)', badge: 'var(--tint-info)', text: 'var(--accent)', tag: 'API' },
  cache: { stroke: 'var(--status-warn)', badge: 'var(--tint-warn)', text: 'var(--status-warn)', tag: 'CACHE' },
  database: { stroke: 'var(--status-purple)', badge: 'var(--tint-purple)', text: 'var(--status-purple)', tag: 'DB' },
  queue: { stroke: 'var(--status-warn)', badge: 'var(--tint-warn)', text: 'var(--status-warn)', tag: 'QUEUE' },
  storage: { stroke: 'var(--status-pass)', badge: 'var(--tint-pass)', text: 'var(--status-pass)', tag: 'OBJ' },
  monitor: { stroke: 'var(--status-cyan)', badge: 'var(--tint-cyan)', text: 'var(--status-cyan)', tag: 'OBS' },
};

const NODE_W = 148;
const NODE_H = 56;

export function ArchitectureDiagram({ diagram }: { diagram: SdDiagramSpec }) {
  const nodeMap = new Map(diagram.nodes.map((n) => [n.id, n]));

  return (
    <div className="rounded-md border border-cc-border bg-cc-well p-4">
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
        <h4 className="font-display text-sm font-semibold text-cc-heading">{diagram.title}</h4>
        <span className="font-mono text-[10px] text-cc-muted">ARCHITECTURE BLUEPRINT</span>
      </div>

      <div className="overflow-x-auto">
        <svg
          viewBox={`0 0 ${diagram.width} ${diagram.height}`}
          className="h-auto w-full min-w-[540px]"
          role="img"
          aria-label={diagram.title}
        >
          <defs>
            <marker
              id={`arrow-${diagram.id}`}
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--accent)" />
            </marker>
          </defs>

          {diagram.edges.map((edge, idx) => {
            const fromNode = nodeMap.get(edge.from);
            const toNode = nodeMap.get(edge.to);
            if (!fromNode || !toNode) return null;

            const x1 = fromNode.x + NODE_W / 2;
            const y1 = fromNode.y + NODE_H / 2;
            const x2 = toNode.x + NODE_W / 2;
            const y2 = toNode.y + NODE_H / 2;

            const dx = x2 - x1;
            const dy = y2 - y1;
            const len = Math.max(1, Math.hypot(dx, dy));
            const ux = dx / len;
            const uy = dy / len;

            const startX = x1 + ux * (NODE_W * 0.48);
            const startY = y1 + uy * (NODE_H * 0.45);
            const endX = x2 - ux * (NODE_W * 0.52);
            const endY = y2 - uy * (NODE_H * 0.48);

            const midX = (startX + endX) / 2;
            const midY = (startY + endY) / 2;

            return (
              <g key={`${edge.from}-${edge.to}-${idx}`}>
                <line
                  x1={startX}
                  y1={startY}
                  x2={endX}
                  y2={endY}
                  stroke="var(--border-control)"
                  strokeWidth={1.5}
                  strokeDasharray={edge.dashed ? '4 4' : undefined}
                  markerEnd={`url(#arrow-${diagram.id})`}
                  markerStart={edge.bidirectional ? `url(#arrow-${diagram.id})` : undefined}
                />
                {edge.label && (
                  <g>
                    <rect
                      x={midX - Math.max(26, edge.label.length * 3.4)}
                      y={midY - 9}
                      width={Math.max(52, edge.label.length * 6.8)}
                      height={16}
                      rx={3}
                      fill="var(--bg-surface)"
                      stroke="var(--border-strong)"
                    />
                    <text
                      x={midX}
                      y={midY + 2.5}
                      textAnchor="middle"
                      fill="var(--text-primary)"
                      fontSize={9.5}
                      fontFamily="IBM Plex Mono, monospace"
                    >
                      {edge.label}
                    </text>
                  </g>
                )}
              </g>
            );
          })}

          {diagram.nodes.map((node) => {
            const accent = KIND_ACCENTS[node.kind];
            return (
              <g key={node.id} transform={`translate(${node.x}, ${node.y})`}>
                <rect
                  width={NODE_W}
                  height={NODE_H}
                  rx={6}
                  fill="var(--bg-surface)"
                  stroke={accent.stroke}
                  strokeOpacity={0.85}
                  strokeWidth={1.25}
                />
                <rect x={6} y={6} width={38} height={13} rx={3} fill={accent.badge} />
                <text
                  x={25}
                  y={15.5}
                  textAnchor="middle"
                  fill={accent.text}
                  fontSize={8}
                  fontWeight={600}
                  fontFamily="IBM Plex Mono, monospace"
                >
                  {accent.tag}
                </text>
                <text
                  x={NODE_W / 2}
                  y={33}
                  textAnchor="middle"
                  fill="var(--text-heading)"
                  fontSize={11}
                  fontWeight={600}
                >
                  {node.label}
                </text>
                {node.sublabel && (
                  <text x={NODE_W / 2} y={47} textAnchor="middle" fill="var(--text-secondary)" fontSize={9}>
                    {node.sublabel}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>

      <p className="mt-2.5 text-xs text-cc-secondary">{diagram.caption}</p>
    </div>
  );
}
