import * as React from "react";

export const H3 = ({ children }: { children: React.ReactNode }) => (
  <h3 className="font-display text-lg font-semibold text-foreground pt-3">{children}</h3>
);

/* Stacked rows: layers or tiers, each with a name and a one-line description. */
export function RowsFigure({
  id,
  title,
  rows,
}: {
  id: string;
  title: string;
  rows: [string, string][];
}) {
  const h = 12 + rows.length * 50;
  return (
    <svg viewBox={`0 0 560 ${h}`} className="w-full h-auto min-w-[500px] text-foreground" role="img" aria-labelledby={id}>
      <title id={id}>{title}</title>
      {rows.map(([name, desc], i) => {
        const y = 6 + i * 50;
        return (
          <g key={name}>
            <rect x={4} y={y} width={552} height={44} rx={8} fill="currentColor" fillOpacity={0.05} stroke="currentColor" strokeOpacity={0.3} />
            <rect x={4} y={y} width={6} height={44} rx={3} className="text-teal-700 dark:text-mint" fill="currentColor" />
            <text x={22} y={y + 18} fontSize={14} fontWeight={700} fill="currentColor">{name}</text>
            <text x={22} y={y + 35} fontSize={12.5} fill="currentColor" fillOpacity={0.7}>{desc}</text>
          </g>
        );
      })}
    </svg>
  );
}

/* Left-to-right process: 3 to 5 boxes joined by arrows. Each step: title plus up to two short lines. */
export function FlowFigure({
  id,
  title,
  steps,
}: {
  id: string;
  title: string;
  steps: { t: string; s: string[] }[];
}) {
  const n = steps.length;
  const gap = 22;
  const w = (600 - gap * (n - 1)) / n;
  return (
    <svg viewBox="0 0 640 110" className="w-full h-auto min-w-[560px] text-foreground" role="img" aria-labelledby={id}>
      <title id={id}>{title}</title>
      <defs>
        <marker id={`${id}-arrow`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0 0 L10 5 L0 10 z" fill="currentColor" />
        </marker>
      </defs>
      {steps.map((st, i) => {
        const x = 20 + i * (w + gap);
        return (
          <g key={st.t}>
            <rect x={x} y={14} width={w} height={82} rx={8} fill="currentColor" fillOpacity={0.05} stroke="currentColor" strokeOpacity={0.35} />
            <text x={x + w / 2} y={38} textAnchor="middle" fontSize={13} fontWeight={700} className="text-teal-700 dark:text-mint" fill="currentColor">
              {i + 1}. {st.t}
            </text>
            {st.s.map((line, j) => (
              <text key={j} x={x + w / 2} y={58 + j * 17} textAnchor="middle" fontSize={11.5} fill="currentColor" fillOpacity={0.8}>
                {line}
              </text>
            ))}
            {i < n - 1 && (
              <line x1={x + w + 2} y1={55} x2={x + w + gap - 2} y2={55} stroke="currentColor" strokeWidth={1.5} markerEnd={`url(#${id}-arrow)`} />
            )}
          </g>
        );
      })}
    </svg>
  );
}
