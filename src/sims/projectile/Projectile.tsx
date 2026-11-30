import { useState } from 'react';
import { fmtSI } from '../../sim/units';
import { G } from '../constants';
import { MiniPlot } from '../plot';
import { Arrow, Drawing, PlayButtons, Readings, SimLayout, Slider } from '../shared';
import { useClock } from '../useClock';
import { makeView, niceCeil, W } from '../view';
import { apexTime, flightAt, flightTime, launchVelocity, maxHeight, range, type Launch } from './model';

const PLOTS = 110;
/** The view is 640 wide by 280 high, scaled to a round size that fits the whole flight. */
const ASPECT = 280 / 640;

export default function Projectile() {
  const [l, setL] = useState<Launch>({ v0: 20, angle: 45, h0: 0, g: G });
  const T = flightTime(l);
  const span = niceCeil(Math.max(range(l) * 1.08, maxHeight(l) * 1.1 / ASPECT, 20));
  const VIEW = makeView({ x0: -span * 0.04, y0: -span * 0.03, x1: span * 0.96, y1: span * ASPECT - span * 0.03 });
  const vyMax = niceCeil(Math.max(Math.abs(launchVelocity(l).vy), Math.abs(flightAt(l, T).vy)));
  const clock = useClock(1, T);
  const { t } = clock;
  const s = flightAt(l, t);
  const set = (patch: Partial<Launch>) => {
    setL({ ...l, ...patch });
    clock.reset();
  };

  const path = (t1: number) =>
    Array.from({ length: 81 }, (_, k) => VIEW.px(flightAt(l, (t1 * k) / 80)))
      .map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`)
      .join(' ');
  const ball = VIEW.px(s);
  const apex = VIEW.px(flightAt(l, apexTime(l)));
  // Velocity arrows: the fastest component in the whole flight is 60 units long.
  const perMs = 60 / Math.max(l.v0, Math.abs(flightAt(l, T).vy), 1);
  const gy = VIEW.h + 26;
  const pw = (W - 20) / 3;
  const left = (k: number) => 60 + k * pw;

  return (
    <SimLayout
      drawing={
        <Drawing label="Projectile launcher" h={VIEW.h + PLOTS + 40}>
          <line x1={0} x2={W} y1={VIEW.px({ x: 0, y: 0 }).y} y2={VIEW.px({ x: 0, y: 0 }).y} stroke="#334155" strokeWidth={2} />
          {Array.from({ length: 11 }, (_, k) => {
            const p = VIEW.px({ x: (k * span) / 10, y: 0 });
            return (
              <text key={k} x={p.x} y={p.y + 13} fontSize={10} fill="#64748b" textAnchor="middle">
                {Number(((k * span) / 10).toPrecision(3))}
              </text>
            );
          })}
          {l.h0 > 0 && (
            <rect x={VIEW.px({ x: -span * 0.03, y: l.h0 }).x} y={VIEW.px({ x: 0, y: l.h0 }).y} width={span * 0.03 * VIEW.s} height={l.h0 * VIEW.s} fill="#cbd5e1" />
          )}
          <polyline points={path(T)} fill="none" stroke="#cbd5e1" strokeWidth={1.5} strokeDasharray="5 4" />
          <polyline points={path(Math.min(t, T))} fill="none" stroke="#2563eb" strokeWidth={2} />
          {apexTime(l) > 0 && <circle cx={apex.x} cy={apex.y} r={3} fill="#f97316" />}
          <Arrow from={ball} dx={s.vx * perMs} dy={0} color="#059669" width={2.5} />
          <Arrow from={ball} dx={0} dy={-s.vy * perMs} color="#7c3aed" width={2.5} />
          <circle cx={ball.x} cy={ball.y} r={6} fill="#dc2626" />
          <text x={W - 6} y={14} fontSize={11} fill="#64748b" textAnchor="end">
            meters along the ground
          </text>
          <MiniPlot x={left(0)} y={gy} w={pw - 70} h={PLOTS} t1={T} lo={0} hi={niceCeil(maxHeight(l))} unit="m" title="y (height)" now={t} series={[{ f: (x) => flightAt(l, x).y, color: '#2563eb' }]} />
          <MiniPlot x={left(1)} y={gy} w={pw - 70} h={PLOTS} t1={T} lo={-vyMax} hi={vyMax} unit="m/s" title="vy" now={t} series={[{ f: (x) => flightAt(l, x).vy, color: '#7c3aed' }]} />
          <MiniPlot x={left(2)} y={gy} w={pw - 70} h={PLOTS} t1={T} lo={-10} hi={10} unit="m/s²" title="ay" now={t} series={[{ f: () => -l.g, color: '#dc2626' }]} />
        </Drawing>
      }
      side={
        <>
          <Slider label="Launch speed" value={l.v0} min={5} max={30} step={1} show={fmtSI(l.v0, 'm/s')} onChange={(v0) => set({ v0 })} />
          <Slider label="Launch angle" value={l.angle} min={0} max={90} step={5} show={`${l.angle}°`} onChange={(angle) => set({ angle })} />
          <Slider label="Launch height" value={l.h0} min={0} max={20} step={1} show={fmtSI(l.h0, 'm')} onChange={(h0) => set({ h0 })} />
          <PlayButtons clock={clock} />
          <Readings
            rows={[
              ['Time', fmtSI(t, 's'), 'proj-clock'],
              ['x', fmtSI(s.x, 'm')],
              ['y', fmtSI(s.y, 'm')],
              ['vx', fmtSI(s.vx, 'm/s')],
              ['vy', fmtSI(s.vy, 'm/s')],
              ['Flight time', fmtSI(T, 's'), 'proj-time'],
              ['Range', fmtSI(range(l), 'm'), 'proj-range'],
              ['Highest point', fmtSI(maxHeight(l), 'm'), 'proj-height'],
            ]}
          />
        </>
      }
      note="No air resistance. The picture is rescaled to fit each launch; read the numbers on the ground. Green is vx, which never changes; purple is vy (+ is up), which falls by 9.8 m/s every second. The graphs share one time axis: the slope of y is vy, and the slope of vy is ay = −9.8 m/s². The orange dot marks the highest point."
    />
  );
}
