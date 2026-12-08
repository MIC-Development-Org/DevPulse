import * as React from "react";

/* Shared building blocks for the Track 2 (blockchain) lessons.
   All figures are original SVG drawn for DevPulse and use currentColor, so they
   follow the light and dark themes. */

export function Figure({
  caption,
  children,
}: {
  caption: string;
  children: React.ReactNode;
}) {
  return (
    <figure className="my-6">
      <div className="overflow-x-auto rounded-xl border border-border bg-slate-50 dark:bg-ink-950/40 p-3">
        {children}
      </div>
      <figcaption className="mt-2 text-xs text-foreground/60 leading-relaxed">{caption}</figcaption>
    </figure>
  );
}

export function DataTable({
  head,
  rows,
}: {
  head: string[];
  rows: React.ReactNode[][];
}) {
  return (
    <div className="my-4 overflow-x-auto rounded-xl border border-border">
      <table className="w-full text-xs text-left">
        <thead className="bg-slate-50 dark:bg-ink-950/40 text-foreground">
          <tr>
            {head.map((h) => (
              <th key={h} className="px-3 py-2 font-semibold whitespace-nowrap">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="text-foreground/75">
          {rows.map((row, i) => (
            <tr key={i} className="border-t border-border/70 align-top">
              {row.map((cell, j) => (
                <td key={j} className={j === 0 ? "px-3 py-2 font-semibold text-foreground" : "px-3 py-2"}>
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Box({
  cx,
  cy,
  w = 110,
  h = 34,
  label,
  accent = false,
}: {
  cx: number;
  cy: number;
  w?: number;
  h?: number;
  label: string;
  accent?: boolean;
}) {
  return (
    <g className={accent ? "text-teal-700 dark:text-mint" : "text-foreground"}>
      <rect
        x={cx - w / 2}
        y={cy - h / 2}
        width={w}
        height={h}
        rx={6}
        fill="currentColor"
        fillOpacity={accent ? 0.14 : 0.05}
        stroke="currentColor"
        strokeOpacity={accent ? 0.9 : 0.35}
      />
      <text
        x={cx}
        y={cy}
        textAnchor="middle"
        dominantBaseline="central"
        fontSize={13}
        fill="currentColor"
        fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
      >
        {label}
      </text>
    </g>
  );
}

/* Figure 1.1: the five logical layers of a blockchain system. */
export function LayerStackFigure() {
  const layers = [
    ["Layer 5 · Application", "Wallets, dApps, DeFi, user interfaces, APIs"],
    ["Layer 4 · Execution & Contract", "Smart contracts, virtual machines (EVM), state transitions"],
    ["Layer 3 · Consensus", "PoW, PoS, DPoS, PBFT, fork-choice rules"],
    ["Layer 2 · Network (P2P)", "Node discovery, gossip, transaction propagation"],
    ["Layer 1 · Data & Infrastructure", "Blocks, hash pointers, Merkle trees, digital signatures"],
  ];
  return (
    <svg
      viewBox="0 0 560 262"
      className="w-full h-auto min-w-[500px] text-foreground"
      role="img"
      aria-labelledby="bc-layers-title"
    >
      <title id="bc-layers-title">The five layers of a blockchain stack, from data at the bottom to applications at the top</title>
      {layers.map(([name, desc], i) => {
        const y = 6 + i * 50;
        return (
          <g key={name}>
            <rect x={4} y={y} width={552} height={44} rx={8} fill="currentColor" fillOpacity={0.05} stroke="currentColor" strokeOpacity={0.3} />
            <rect x={4} y={y} width={6} height={44} rx={3} className="text-teal-700 dark:text-mint" fill="currentColor" />
            <text x={22} y={y + 18} fontSize={14} fontWeight={700} fill="currentColor">
              {name}
            </text>
            <text x={22} y={y + 35} fontSize={12.5} fill="currentColor" fillOpacity={0.7}>
              {desc}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/* Figure 1.2: blocks linked by hash pointers. */
export function HashChainFigure() {
  const blocks = [
    { x: 10, n: "Block #0 (Genesis)", prev: "0000…0000", root: "4a5e…", hash: "0000a1…" },
    { x: 230, n: "Block #1", prev: "0000a1…", root: "0e3e…", hash: "00007c…" },
    { x: 450, n: "Block #2", prev: "00007c…", root: "9b0f…", hash: "0000d4…" },
  ];
  return (
    <svg
      viewBox="0 0 640 200"
      className="w-full h-auto min-w-[560px] text-foreground"
      role="img"
      aria-labelledby="bc-chain-title"
    >
      <title id="bc-chain-title">Three blocks, each storing the hash of the block before it</title>
      <defs>
        <marker id="bc-chain-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0 0 L10 5 L0 10 z" fill="currentColor" />
        </marker>
      </defs>
      {blocks.map((b, i) => (
        <g key={b.n}>
          <rect x={b.x} y={10} width={180} height={130} rx={8} fill="currentColor" fillOpacity={0.05} stroke="currentColor" strokeOpacity={0.35} />
          <text x={b.x + 12} y={32} fontSize={13.5} fontWeight={700} fill="currentColor">
            {b.n}
          </text>
          <g fontSize={12.5} fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace" fill="currentColor">
            <text x={b.x + 12} y={58}>Prev: {b.prev}</text>
            <text x={b.x + 12} y={80}>Merkle: {b.root}</text>
            <text x={b.x + 12} y={102}>Nonce: …</text>
          </g>
          <text x={b.x + 12} y={126} fontSize={12.5} fontWeight={700} fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace" className="text-teal-700 dark:text-mint" fill="currentColor">
            Hash: {b.hash}
          </text>
          {i < blocks.length - 1 && (
            <path d={`M${b.x + 180} 122 H${b.x + 200} V54 H${b.x + 220}`} fill="none" stroke="currentColor" strokeWidth={1.5} markerEnd="url(#bc-chain-arrow)" />
          )}
        </g>
      ))}
      <text x={10} y={168} fontSize={13} fill="currentColor" fillOpacity={0.8}>
        Edit Block #0 → its hash changes → Block #1’s “Prev” no longer matches → every later link breaks.
      </text>
      <text x={10} y={188} fontSize={11.5} fill="currentColor" fillOpacity={0.55}>
        (Hash values here are shortened examples, not real output.)
      </text>
    </svg>
  );
}

/* Figure 1.3: a Merkle tree and the proof path for one transaction. */
export function MerkleFigure() {
  return (
    <svg
      viewBox="0 0 560 292"
      className="w-full h-auto min-w-[500px] text-foreground"
      role="img"
      aria-labelledby="bc-merkle-title"
    >
      <title id="bc-merkle-title">A Merkle tree over four transactions, with the two hashes needed to prove Tx B</title>
      <g stroke="currentColor" strokeOpacity={0.4} strokeWidth={1.5}>
        <line x1={280} y1={53} x2={140} y2={103} />
        <line x1={280} y1={53} x2={420} y2={103} />
        <line x1={140} y1={137} x2={70} y2={183} />
        <line x1={140} y1={137} x2={210} y2={183} />
        <line x1={420} y1={137} x2={350} y2={183} />
        <line x1={420} y1={137} x2={490} y2={183} />
        <line x1={70} y1={217} x2={70} y2={243} />
        <line x1={210} y1={217} x2={210} y2={243} />
        <line x1={350} y1={217} x2={350} y2={243} />
        <line x1={490} y1={217} x2={490} y2={243} />
      </g>
      <Box cx={280} cy={36} label="Merkle root" w={130} />
      <Box cx={140} cy={120} label="H(AB)" />
      <Box cx={420} cy={120} label="H(CD)" accent />
      <Box cx={70} cy={200} label="H(A)" accent />
      <Box cx={210} cy={200} label="H(B)" />
      <Box cx={350} cy={200} label="H(C)" />
      <Box cx={490} cy={200} label="H(D)" />
      <Box cx={70} cy={260} label="Tx A" h={30} />
      <Box cx={210} cy={260} label="Tx B" h={30} />
      <Box cx={350} cy={260} label="Tx C" h={30} />
      <Box cx={490} cy={260} label="Tx D" h={30} />
      <text x={4} y={18} fontSize={12.5} fill="currentColor" fillOpacity={0.75}>
        Highlighted: the sibling
      </text>
      <text x={4} y={35} fontSize={12.5} fill="currentColor" fillOpacity={0.75}>
        hashes a light client
      </text>
      <text x={4} y={52} fontSize={12.5} fill="currentColor" fillOpacity={0.75}>
        needs to verify Tx B.
      </text>
    </svg>
  );
}
