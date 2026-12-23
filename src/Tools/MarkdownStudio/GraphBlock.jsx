import React, { useId, useMemo, useState } from 'react';
import { parseGraphSpec } from './markdownParser';

const PALETTE = [
  '#e5322d',
  '#33333b',
  '#2563eb',
  '#059669',
  '#f59e0b',
  '#7c3aed',
  '#0891b2',
  '#db2777',
];

function formatNumber(n) {
  if (!Number.isFinite(n)) return '0';
  return Number.isInteger(n) ? String(n) : n.toFixed(1);
}

function PieSvg({ spec }) {
  const total = spec.slices.reduce((acc, s) => acc + s.value, 0) || 1;
  const cx = 115;
  const cy = 110;
  const r = 82;
  const innerR = 40;

  const { slices: paths } = spec.slices.reduce(
    (acc, slice, idx) => {
      const ratio = slice.value / total;
      const sweep = ratio * Math.PI * 2;
      const startAngle = acc.angle;
      const endAngle = startAngle + sweep;

      if (spec.slices.length === 1) {
        return {
          angle: endAngle,
          slices: [
            ...acc.slices,
            {
              color: PALETTE[0],
              pct: '100%',
              label: slice.label,
              value: slice.value,
              isFull: true,
            },
          ],
        };
      }

      const largeArc = sweep > Math.PI ? 1 : 0;
      const x1 = cx + r * Math.cos(startAngle);
      const y1 = cy + r * Math.sin(startAngle);
      const x2 = cx + r * Math.cos(endAngle);
      const y2 = cy + r * Math.sin(endAngle);
      const ix1 = cx + innerR * Math.cos(endAngle);
      const iy1 = cy + innerR * Math.sin(endAngle);
      const ix2 = cx + innerR * Math.cos(startAngle);
      const iy2 = cy + innerR * Math.sin(startAngle);

      const d = [
        `M ${x1.toFixed(2)} ${y1.toFixed(2)}`,
        `A ${r} ${r} 0 ${largeArc} 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`,
        `L ${ix1.toFixed(2)} ${iy1.toFixed(2)}`,
        `A ${innerR} ${innerR} 0 ${largeArc} 0 ${ix2.toFixed(2)} ${iy2.toFixed(2)}`,
        'Z',
      ].join(' ');

      return {
        angle: endAngle,
        slices: [
          ...acc.slices,
          {
            d,
            color: PALETTE[idx % PALETTE.length],
            pct: `${(ratio * 100).toFixed(1)}%`,
            label: slice.label,
            value: slice.value,
            isFull: false,
          },
        ],
      };
    },
    { angle: -Math.PI / 2, slices: [] }
  );

  return (
    <div className="md-graph-pie-wrap">
      <svg viewBox="0 0 230 220" className="md-graph-pie-svg" role="img" aria-label={spec.title}>
        {paths.map((slice, idx) =>
          slice.isFull ? (
            <circle key={idx} cx={cx} cy={cy} r={r} fill={slice.color} />
          ) : (
            <path key={idx} d={slice.d} fill={slice.color} stroke="#ffffff" strokeWidth="2" />
          )
        )}
        <text x={cx} y={cy - 4} textAnchor="middle" fontSize="11" fill="#707078" fontWeight="700">
          TOTAL
        </text>
        <text x={cx} y={cy + 14} textAnchor="middle" fontSize="15" fill="#33333b" fontWeight="800">
          {formatNumber(total)}
        </text>
      </svg>

      <ul className="md-graph-legend">
        {paths.map((slice, idx) => (
          <li key={idx} className="md-graph-legend-item">
            <span className="md-graph-dot" style={{ backgroundColor: slice.color }} />
            <span className="md-graph-leg-name">{slice.label}</span>
            <span className="md-graph-leg-val">
              {formatNumber(slice.value)} ({slice.pct})
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function XYSvg({ spec }) {
  const width = 560;
  const height = 250;
  const pad = { top: 24, right: 20, bottom: 44, left: 48 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const allValues = spec.series.flatMap((s) => s.values);
  const rawMax = Math.max(...allValues, 1);
  const maxVal = rawMax > 0 ? rawMax * 1.15 : 10;
  const minVal = 0;
  const count = spec.labels.length || 1;
  const ticks = 4;

  const yAt = (val) => pad.top + plotH - ((val - minVal) / (maxVal - minVal || 1)) * plotH;

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="md-graph-svg" role="img" aria-label={spec.title}>
      {Array.from({ length: ticks + 1 }, (_, t) => {
        const val = (maxVal / ticks) * t;
        const y = yAt(val);
        return (
          <g key={t}>
            <line x1={pad.left} y1={y} x2={width - pad.right} y2={y} stroke="#e2e2e8" strokeWidth="1" />
            <text
              x={pad.left - 8}
              y={y + 4}
              textAnchor="end"
              fontSize="11"
              fill="#707078"
              fontWeight="600"
            >
              {formatNumber(val)}
            </text>
          </g>
        );
      })}

      <line
        x1={pad.left}
        y1={pad.top + plotH}
        x2={width - pad.right}
        y2={pad.top + plotH}
        stroke="#cbd5e1"
        strokeWidth="1.5"
      />

      {spec.series.map((serie, sIdx) => {
        const color = PALETTE[sIdx % PALETTE.length];
        if (serie.type === 'line') {
          const coords = serie.values.map((val, idx) => {
            const x =
              count === 1
                ? pad.left + plotW / 2
                : pad.left + (idx / (count - 1)) * (plotW - 24) + 12;
            return { x, y: yAt(val), val };
          });
          const poly = coords.map((pt) => `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`).join(' ');
          const area =
            coords.length > 1
              ? `${coords[0].x.toFixed(1)},${pad.top + plotH} ${poly} ${coords[coords.length - 1].x.toFixed(1)},${pad.top + plotH}`
              : '';
          return (
            <g key={sIdx}>
              {area && <polygon points={area} fill={color} fillOpacity="0.1" />}
              <polyline
                fill="none"
                stroke={color}
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
                points={poly}
              />
              {coords.map((pt, idx) => (
                <g key={idx}>
                  <circle cx={pt.x} cy={pt.y} r="4.5" fill="#ffffff" stroke={color} strokeWidth="2.5" />
                  <text
                    x={pt.x}
                    y={Math.max(12, pt.y - 9)}
                    textAnchor="middle"
                    fontSize="11"
                    fill="#33333b"
                    fontWeight="700"
                  >
                    {formatNumber(pt.val)}
                  </text>
                </g>
              ))}
            </g>
          );
        }

        const slotW = plotW / count;
        const barW = Math.min(44, (slotW * 0.66) / spec.series.length);
        const groupW = barW * spec.series.length;

        return (
          <g key={sIdx}>
            {serie.values.map((val, idx) => {
              const x = pad.left + idx * slotW + (slotW - groupW) / 2 + sIdx * barW;
              const y = yAt(val);
              const h = Math.max(2, pad.top + plotH - y);
              return (
                <g key={idx}>
                  <rect x={x} y={y} width={barW} height={h} rx="4" fill={color} />
                  <text
                    x={x + barW / 2}
                    y={Math.max(12, y - 6)}
                    textAnchor="middle"
                    fontSize="11"
                    fill="#33333b"
                    fontWeight="700"
                  >
                    {formatNumber(val)}
                  </text>
                </g>
              );
            })}
          </g>
        );
      })}

      {spec.labels.map((label, idx) => {
        const slotW = plotW / count;
        const isLineOnly = spec.series.every((s) => s.type === 'line');
        const x = isLineOnly
          ? count === 1
            ? pad.left + plotW / 2
            : pad.left + (idx / (count - 1)) * (plotW - 24) + 12
          : pad.left + idx * slotW + slotW / 2;
        const trimmed = label.length > 14 ? `${label.slice(0, 13)}…` : label;
        return (
          <text
            key={idx}
            x={x}
            y={height - 14}
            textAnchor="middle"
            fontSize="11.5"
            fill="#47474f"
            fontWeight="700"
          >
            {trimmed}
          </text>
        );
      })}
    </svg>
  );
}

function FlowchartSvg({ spec }) {
  const rawMarkerId = useId();
  const markerId = `md-arrow-${rawMarkerId.replace(/:/g, '')}`;

  const byLevel = new Map();
  for (const node of spec.nodes) {
    if (!byLevel.has(node.level)) byLevel.set(node.level, []);
    byLevel.get(node.level).push(node);
  }

  const levels = Array.from(byLevel.keys()).sort((a, b) => a - b);
  const maxPerLevel = Math.max(...Array.from(byLevel.values()).map((arr) => arr.length), 1);

  const nodeW = 148;
  const nodeH = 44;
  const gapX = spec.isVertical ? 28 : 54;
  const gapY = spec.isVertical ? 48 : 24;
  const pad = 20;

  const posMap = new Map();
  levels.forEach((lv, lIdx) => {
    const group = byLevel.get(lv);
    group.forEach((node, gIdx) => {
      if (spec.isVertical) {
        const rowSpan = maxPerLevel * (nodeW + gapX) - gapX;
        const currSpan = group.length * (nodeW + gapX) - gapX;
        const startX = pad + (rowSpan - currSpan) / 2;
        posMap.set(node.id, {
          x: startX + gIdx * (nodeW + gapX),
          y: pad + lIdx * (nodeH + gapY),
        });
      } else {
        const colSpan = maxPerLevel * (nodeH + gapY) - gapY;
        const currSpan = group.length * (nodeH + gapY) - gapY;
        const startY = pad + (colSpan - currSpan) / 2;
        posMap.set(node.id, {
          x: pad + lIdx * (nodeW + gapX),
          y: startY + gIdx * (nodeH + gapY),
        });
      }
    });
  });

  const totalW = spec.isVertical
    ? Math.max(320, pad * 2 + maxPerLevel * nodeW + (maxPerLevel - 1) * gapX)
    : Math.max(320, pad * 2 + levels.length * nodeW + (levels.length - 1) * gapX);
  const totalH = spec.isVertical
    ? Math.max(180, pad * 2 + levels.length * nodeH + (levels.length - 1) * gapY)
    : Math.max(140, pad * 2 + maxPerLevel * nodeH + (maxPerLevel - 1) * gapY);

  return (
    <svg viewBox={`0 0 ${totalW} ${totalH}`} className="md-graph-flow-svg" role="img" aria-label={spec.title}>
      <defs>
        <marker
          id={markerId}
          viewBox="0 0 10 10"
          refX="8"
          refY="5"
          markerWidth="7"
          markerHeight="7"
          orient="auto-start-reverse"
        >
          <path d="M 0 1 L 10 5 L 0 9 z" fill="#e5322d" />
        </marker>
      </defs>

      {spec.edges.map((edge, idx) => {
        const from = posMap.get(edge.from);
        const to = posMap.get(edge.to);
        if (!from || !to) return null;

        const x1 = spec.isVertical ? from.x + nodeW / 2 : from.x + nodeW;
        const y1 = spec.isVertical ? from.y + nodeH : from.y + nodeH / 2;
        const x2 = spec.isVertical ? to.x + nodeW / 2 : to.x;
        const y2 = spec.isVertical ? to.y : to.y + nodeH / 2;

        const midX = (x1 + x2) / 2;
        const midY = (y1 + y2) / 2;
        const d = spec.isVertical
          ? `M ${x1} ${y1} C ${x1} ${midY}, ${x2} ${midY}, ${x2} ${y2}`
          : `M ${x1} ${y1} C ${midX} ${y1}, ${midX} ${y2}, ${x2} ${y2}`;

        return (
          <g key={idx}>
            <path d={d} fill="none" stroke="#94a3b8" strokeWidth="2" markerEnd={`url(#${markerId})`} />
            {edge.label && (
              <text
                x={midX}
                y={midY - 6}
                textAnchor="middle"
                fontSize="11"
                fill="#47474f"
                fontWeight="700"
              >
                {edge.label}
              </text>
            )}
          </g>
        );
      })}

      {spec.nodes.map((node, idx) => {
        const pos = posMap.get(node.id);
        if (!pos) return null;
        const isFirst = node.level === 0;
        const displayLabel = node.label.length > 20 ? `${node.label.slice(0, 19)}…` : node.label;
        return (
          <g key={node.id}>
            <rect
              x={pos.x}
              y={pos.y}
              width={nodeW}
              height={nodeH}
              rx="8"
              fill={isFirst ? '#fdeded' : '#ffffff'}
              stroke={isFirst ? '#e5322d' : PALETTE[idx % PALETTE.length]}
              strokeWidth="1.8"
            />
            <text
              x={pos.x + nodeW / 2}
              y={pos.y + nodeH / 2 + 4}
              textAnchor="middle"
              fontSize="12.5"
              fill="#33333b"
              fontWeight="700"
            >
              {displayLabel}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

export default function GraphBlock({ lang, value }) {
  const [showRaw, setShowRaw] = useState(false);
  const [copied, setCopied] = useState(false);

  const spec = useMemo(() => parseGraphSpec(lang, value), [lang, value]);

  if (!spec) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1400);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  return (
    <div className="md-graph-card">
      <div className="md-graph-head">
        <span className="md-graph-title">{spec.title}</span>
        <div className="md-graph-actions">
          <button
            type="button"
            className="md-graph-btn"
            onClick={() => setShowRaw((v) => !v)}
          >
            {showRaw ? 'View Graph' : 'View Code'}
          </button>
          <button type="button" className="md-graph-btn" onClick={handleCopy}>
            {copied ? 'Copied' : 'Copy'}
          </button>
        </div>
      </div>

      {showRaw ? (
        <pre className="md-code-pre">
          <code>{value}</code>
        </pre>
      ) : (
        <div className="md-graph-body">
          {spec.kind === 'pie' && <PieSvg spec={spec} />}
          {(spec.kind === 'bar' || spec.kind === 'line') && <XYSvg spec={spec} />}
          {spec.kind === 'flowchart' && <FlowchartSvg spec={spec} />}
        </div>
      )}
    </div>
  );
}
