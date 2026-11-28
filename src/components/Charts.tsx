import { useState } from 'react';

export interface BarDatum {
  label: string;
  value: number;
  secondaryValue?: number;
  hint?: string;
}

export function PerformanceBarChart({
  data,
  primaryLabel = 'Runs',
  secondaryLabel,
  height = 200,
}: {
  data: BarDatum[];
  primaryLabel?: string;
  secondaryLabel?: string;
  height?: number;
}) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  if (data.length === 0) {
    return (
      <div className="flex h-44 items-center justify-center text-sm text-slate-500">
        No performance data recorded yet.
      </div>
    );
  }

  const maxVal = Math.max(
    10,
    ...data.map((d) => Math.max(d.value, d.secondaryValue ?? 0)),
  );
  const w = 640;
  const h = height;
  const padL = 36;
  const padR = 16;
  const padT = 16;
  const padB = 30;
  const innerW = w - padL - padR;
  const innerH = h - padT - padB;
  const slotW = innerW / data.length;
  const barW = Math.min(28, slotW * (secondaryLabel ? 0.34 : 0.56));

  const gridLines = [0, 0.25, 0.5, 0.75, 1];

  return (
    <div className="relative w-full">
      <svg
        viewBox={`0 0 ${w} ${h}`}
        className="w-full overflow-visible select-none"
        role="img"
        aria-label={`${primaryLabel} performance chart`}
      >
        {gridLines.map((ratio) => {
          const y = padT + innerH * (1 - ratio);
          const tick = Math.round(maxVal * ratio);
          return (
            <g key={ratio}>
              <line
                x1={padL}
                x2={w - padR}
                y1={y}
                y2={y}
                stroke="rgba(148,163,184,0.1)"
                strokeDasharray="3 3"
              />
              <text
                x={padL - 8}
                y={y + 3}
                textAnchor="end"
                className="fill-slate-500 font-mono text-[10px]"
              >
                {tick}
              </text>
            </g>
          );
        })}

        {data.map((d, i) => {
          const cx = padL + i * slotW + slotW / 2;
          const barH = Math.max(2, (d.value / maxVal) * innerH);
          const barY = padT + innerH - barH;
          const isHover = hoveredIdx === i;

          const secH =
            d.secondaryValue !== undefined
              ? Math.max(2, (d.secondaryValue / maxVal) * innerH)
              : 0;
          const secY = padT + innerH - secH;

          return (
            <g
              key={`${d.label}-${i}`}
              onMouseEnter={() => setHoveredIdx(i)}
              onMouseLeave={() => setHoveredIdx(null)}
              className="cursor-pointer"
            >
              <rect
                x={padL + i * slotW}
                y={padT}
                width={slotW}
                height={innerH}
                fill={isHover ? 'rgba(16,185,129,0.06)' : 'transparent'}
              />
              <rect
                x={secondaryLabel ? cx - barW - 2 : cx - barW / 2}
                y={barY}
                width={barW}
                height={barH}
                rx={3}
                fill={isHover ? '#34d399' : '#10b981'}
              />
              {secondaryLabel && d.secondaryValue !== undefined && (
                <rect
                  x={cx + 2}
                  y={secY}
                  width={barW}
                  height={secH}
                  rx={3}
                  fill={isHover ? '#7dd3fc' : '#38bdf8'}
                />
              )}
              <text
                x={cx}
                y={h - 8}
                textAnchor="middle"
                className="fill-slate-400 font-mono text-[10px]"
              >
                {d.label}
              </text>
            </g>
          );
        })}
      </svg>

      {hoveredIdx !== null && data[hoveredIdx] && (
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] pt-2 text-xs text-slate-300">
          <span className="font-medium text-slate-100">
            {data[hoveredIdx].hint || data[hoveredIdx].label}
          </span>
          <div className="flex items-center gap-4 font-mono tabular-nums">
            <span className="text-emerald-400">
              {primaryLabel}: {data[hoveredIdx].value}
            </span>
            {secondaryLabel && data[hoveredIdx].secondaryValue !== undefined && (
              <span className="text-sky-400">
                {secondaryLabel}: {data[hoveredIdx].secondaryValue}
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export function WormLineChart({
  seriesA,
  seriesB,
  labelA,
  labelB,
}: {
  seriesA: number[];
  seriesB?: number[];
  labelA: string;
  labelB?: string;
}) {
  const maxOvers = Math.max(1, seriesA.length, seriesB?.length ?? 0);
  const maxRuns = Math.max(10, ...seriesA, ...(seriesB ?? [0]));
  const w = 640;
  const h = 190;
  const padL = 36;
  const padR = 16;
  const padT = 16;
  const padB = 28;
  const innerW = w - padL - padR;
  const innerH = h - padT - padB;

  const toPoints = (vals: number[]) =>
    vals
      .map((v, idx) => {
        const x = padL + ((idx + 1) / maxOvers) * innerW;
        const y = padT + innerH - (v / maxRuns) * innerH;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');

  return (
    <div className="w-full">
      <div className="mb-2 flex items-center gap-5 text-xs text-slate-300">
        <span className="flex items-center gap-2">
          <span className="inline-block h-2 w-4 rounded-sm bg-emerald-400" />
          {labelA}
        </span>
        {labelB && seriesB && (
          <span className="flex items-center gap-2">
            <span className="inline-block h-2 w-4 rounded-sm bg-sky-400" />
            {labelB}
          </span>
        )}
      </div>
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full select-none">
        {[0, 0.5, 1].map((ratio) => {
          const y = padT + innerH * (1 - ratio);
          return (
            <g key={ratio}>
              <line
                x1={padL}
                x2={w - padR}
                y1={y}
                y2={y}
                stroke="rgba(148,163,184,0.1)"
                strokeDasharray="3 3"
              />
              <text
                x={padL - 8}
                y={y + 3}
                textAnchor="end"
                className="fill-slate-500 font-mono text-[10px]"
              >
                {Math.round(maxRuns * ratio)}
              </text>
            </g>
          );
        })}

        {seriesA.length > 0 && (
          <polyline
            fill="none"
            stroke="#10b981"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={`${padL},${padT + innerH} ${toPoints(seriesA)}`}
          />
        )}
        {seriesB && seriesB.length > 0 && (
          <polyline
            fill="none"
            stroke="#38bdf8"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={`${padL},${padT + innerH} ${toPoints(seriesB)}`}
          />
        )}

        {seriesA.map((v, idx) => {
          const x = padL + ((idx + 1) / maxOvers) * innerW;
          const y = padT + innerH - (v / maxRuns) * innerH;
          return <circle key={`a-${idx}`} cx={x} cy={y} r={3.5} fill="#34d399" />;
        })}
        {seriesB?.map((v, idx) => {
          const x = padL + ((idx + 1) / maxOvers) * innerW;
          const y = padT + innerH - (v / maxRuns) * innerH;
          return <circle key={`b-${idx}`} cx={x} cy={y} r={3.5} fill="#7dd3fc" />;
        })}

        {Array.from({ length: maxOvers }).map((_, idx) => {
          const x = padL + ((idx + 1) / maxOvers) * innerW;
          return (
            <text
              key={`ov-${idx}`}
              x={x}
              y={h - 6}
              textAnchor="middle"
              className="fill-slate-500 font-mono text-[10px]"
            >
              Ov {idx + 1}
            </text>
          );
        })}
      </svg>
    </div>
  );
}
