import { fmtSI } from '../sim/units';

export interface Series {
  f: (t: number) => number;
  color: string;
  dashed?: boolean;
  /** A reference line: no moving dot. */
  reference?: boolean;
}

interface PlotProps {
  /** Top left corner and size, in SVG units. */
  x: number;
  y: number;
  w: number;
  h: number;
  /** Horizontal range, from 0. */
  t1: number;
  lo: number;
  hi: number;
  series: Series[];
  /** Where to put the moving dot, if anywhere. */
  now?: number;
  title: string;
  unit: string;
  xLabel?: string;
}

/**
 * A small graph drawn inside a sim's SVG: axes, a zero line, and curves traced from 0 up to `now`
 * with a dot at the end. Without `now`, and for reference series, curves are drawn in full.
 */
export function MiniPlot({ x, y, w, h, t1: length, lo, hi, series, now, title, unit, xLabel = 't' }: PlotProps) {
  // A zero-length run (launched level from the ground) still gets a drawable axis.
  const t1 = length > 0 ? length : 1;
  const span = hi - lo || 1;
  const X = (t: number) => x + (t / t1) * w;
  const Y = (v: number) => y + h - ((Math.min(Math.max(v, lo), hi) - lo) / span) * h;
  const n = 150;
  return (
    <g data-testid={`plot-${title.split(/[ :(]/)[0]}`}>
      <rect x={x} y={y} width={w} height={h} fill="#f8fafc" stroke="#cbd5e1" />
      {lo < 0 && hi > 0 && <line x1={x} x2={x + w} y1={Y(0)} y2={Y(0)} stroke="#94a3b8" />}
      {series.map((s, k) => {
        // Curves trace out as the run plays, so a graph never shows an answer before Play.
        // Reference lines are drawn in full.
        const upTo = s.reference || now === undefined ? t1 : Math.min(Math.max(now, 0), t1);
        return (
        <polyline
          key={k}
          points={Array.from({ length: n + 1 }, (_, i) => (upTo * i) / n)
            .map((t) => `${X(t).toFixed(1)},${Y(s.f(t)).toFixed(1)}`)
            .join(' ')}
          fill="none"
          stroke={s.color}
          strokeWidth={2}
          strokeDasharray={s.dashed ? '6 4' : undefined}
        />
        );
      })}
      {now !== undefined &&
        series
          .filter((s) => !s.reference)
          .map((s, k) => <circle key={k} cx={X(Math.min(now, t1))} cy={Y(s.f(Math.min(now, t1)))} r={4} fill={s.color} />)}
      <text x={x + 4} y={y + 13} fontSize={12} fill="#334155">
        {title}
      </text>
      <text x={x - 3} y={y + 8} fontSize={10} fill="#64748b" textAnchor="end">
        {fmtSI(hi, unit)}
      </text>
      <text x={x - 3} y={y + h} fontSize={10} fill="#64748b" textAnchor="end">
        {fmtSI(lo, unit)}
      </text>
      <text x={x + w} y={y + h + 12} fontSize={10} fill="#64748b" textAnchor="end">
        {xLabel} to {fmtSI(t1, xLabel === 't' ? 's' : 'm')}
      </text>
    </g>
  );
}
