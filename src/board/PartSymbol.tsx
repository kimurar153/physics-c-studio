import type { CircuitElement } from '../sim/types';
import { GRID } from './boardModel';

/** Half length of a part's symbol body in local units, before scaling. */
const BODY = 24;

interface Props {
  el: CircuitElement;
  /** Lead colors for the a and b ends, from node voltages. */
  colorA: string;
  colorB: string;
  /** 0..1, bulbs only. */
  brightness: number;
}

const STROKE = '#0f172a';

/** Body of a two terminal part drawn along +x from -BODY to +BODY. */
function Body({ el, brightness }: { el: CircuitElement; brightness: number }) {
  const lead = (x1: number, x2: number) => <line x1={x1} y1={0} x2={x2} y2={0} />;
  switch (el.type) {
    case 'R':
      return <polyline fill="none" points="-24,0 -20,-8 -12,8 -4,-8 4,8 12,-8 20,8 24,0" />;
    case 'C':
      return (
        <>
          {lead(-24, -4)}
          {lead(4, 24)}
          <line x1={-4} y1={-14} x2={-4} y2={14} strokeWidth={3} />
          <line x1={4} y1={-14} x2={4} y2={14} strokeWidth={3} />
        </>
      );
    case 'L':
      return <path fill="none" d="M -24 0 a 6 6 0 0 1 12 0 a 6 6 0 0 1 12 0 a 6 6 0 0 1 12 0 a 6 6 0 0 1 12 0" />;
    case 'V':
      // The a end is the + terminal: long plate on the a side.
      return (
        <>
          {lead(-24, -4)}
          {lead(4, 24)}
          <line x1={-4} y1={-15} x2={-4} y2={15} strokeWidth={2} />
          <line x1={4} y1={-8} x2={4} y2={8} strokeWidth={4} />
        </>
      );
    case 'I':
      return (
        <>
          {lead(-24, -14)}
          {lead(14, 24)}
          <circle r={14} fill="white" />
          <line x1={-8} y1={0} x2={6} y2={0} />
          <polygon points="9,0 3,-4 3,4" fill={STROKE} />
        </>
      );
    case 'SW':
      return (
        <>
          {lead(-24, -18)}
          {lead(18, 24)}
          <circle cx={-18} cy={0} r={2.5} fill={STROKE} />
          <circle cx={18} cy={0} r={2.5} fill={STROKE} />
          {el.closed ? <line x1={-18} y1={0} x2={18} y2={0} /> : <line x1={-18} y1={0} x2={14} y2={-14} />}
        </>
      );
    case 'AM':
    case 'VM':
      return (
        <>
          {lead(-24, -14)}
          {lead(14, 24)}
          <circle r={14} fill={el.type === 'AM' ? '#ecfeff' : '#f5f3ff'} />
        </>
      );
    case 'B':
      return (
        <>
          {lead(-24, -14)}
          {lead(14, 24)}
          {brightness > 0 && <circle r={14 + 12 * brightness} fill="#facc15" opacity={0.35 * brightness} stroke="none" />}
          <circle r={14} fill={`rgba(250, 204, 21, ${0.15 + 0.85 * brightness})`} />
          <path fill="none" d="M -10 0 L -5 0 L -3 -6 L 0 6 L 3 -6 L 5 0 L 10 0" strokeWidth={1.2} />
        </>
      );
    default:
      return null;
  }
}

/** Letter drawn upright in the middle of meters. */
const METER_LETTER: Partial<Record<CircuitElement['type'], string>> = { AM: 'A', VM: 'V' };

export function PartSymbol({ el, colorA, colorB, brightness }: Props) {
  const ax = el.a[0] * GRID;
  const ay = el.a[1] * GRID;

  if (el.type === 'GND') {
    return (
      <g stroke={STROKE} strokeWidth={2}>
        <line x1={ax} y1={ay} x2={ax} y2={ay + 10} />
        <line x1={ax - 12} y1={ay + 10} x2={ax + 12} y2={ay + 10} />
        <line x1={ax - 8} y1={ay + 15} x2={ax + 8} y2={ay + 15} />
        <line x1={ax - 4} y1={ay + 20} x2={ax + 4} y2={ay + 20} />
      </g>
    );
  }

  const bx = el.b[0] * GRID;
  const by = el.b[1] * GRID;

  if (el.type === 'W') {
    return <line x1={ax} y1={ay} x2={bx} y2={by} stroke={colorA} strokeWidth={3} strokeLinecap="round" />;
  }

  const len = Math.hypot(bx - ax, by - ay);
  const ux = (bx - ax) / len;
  const uy = (by - ay) / len;
  const half = Math.min(BODY, len / 2 - 3);
  const scale = half / BODY;
  const mx = (ax + bx) / 2;
  const my = (ay + by) / 2;
  const angle = (Math.atan2(by - ay, bx - ax) * 180) / Math.PI;
  const letter = METER_LETTER[el.type];

  return (
    <g>
      <line x1={ax} y1={ay} x2={mx - ux * half} y2={my - uy * half} stroke={colorA} strokeWidth={3} strokeLinecap="round" />
      <line x1={mx + ux * half} y1={my + uy * half} x2={bx} y2={by} stroke={colorB} strokeWidth={3} strokeLinecap="round" />
      <g
        transform={`translate(${mx} ${my}) rotate(${angle}) scale(${scale})`}
        stroke={STROKE}
        strokeWidth={2}
        strokeLinejoin="round"
      >
        <Body el={el} brightness={brightness} />
      </g>
      {letter && (
        <text x={mx} y={my} textAnchor="middle" dominantBaseline="central" fontSize={14 * scale} fontWeight={700} fill={STROKE}>
          {letter}
        </text>
      )}
      {el.type === 'V' && (
        <text
          x={mx - ux * (half + 2) - uy * 12}
          y={my - uy * (half + 2) + ux * 12}
          textAnchor="middle"
          dominantBaseline="central"
          fontSize={13}
          fontWeight={700}
          fill="#dc2626"
        >
          +
        </text>
      )}
    </g>
  );
}
