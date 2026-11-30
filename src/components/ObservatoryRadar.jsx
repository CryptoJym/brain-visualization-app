import React, { useMemo } from 'react';
import { HERO_PROCESSES } from '../data/neurohero/processes.mjs';

// Six functional observation axes grouped from the Deep Hero Atlas chapters.
// Purely reflects self-reported observations (never a brain measurement or clinical score).
const AXES = [
  { id: 'signal', label: ['Signal Radar'], domains: ['salience', 'attention'] },
  { id: 'pattern', label: ['Pattern', 'Synthesis'], domains: ['executive', 'learning'] },
  { id: 'sense', label: ['Somatic', 'Anchor'], domains: ['interoception', 'regulation'] },
  { id: 'empathy', label: ['Social Field'], domains: ['social', 'support'] },
  { id: 'create', label: ['Creative', 'Loom'], domains: ['creativity', 'integration'] },
  { id: 'agency', label: ['Adaptive', 'Agency'], domains: ['memory', 'agency'] },
];

const WEIGHT = { often: 1, sometimes: 0.62, rarely: 0.28, no: 0.12 };

function polar(cx, cy, r, index, total) {
  const angle = -Math.PI / 2 + (index * Math.PI * 2) / total;
  return [cx + Math.cos(angle) * r, cy + Math.sin(angle) * r];
}

export default function ObservatoryRadar({ answers = {} }) {
  const data = useMemo(() => {
    return AXES.map((axis) => {
      const items = HERO_PROCESSES.filter((p) => axis.domains.includes(p.domain));
      const answered = items.filter((p) => answers[p.id]?.value && WEIGHT[answers[p.id].value] !== undefined);
      if (!answered.length) {
        return { ...axis, score: 0.22, answered: 0, total: items.length };
      }
      const sum = answered.reduce((acc, p) => {
        let w = WEIGHT[answers[p.id].value] ?? 0.3;
        if (answers[p.id]?.counter === 'often') w *= 0.65;
        return acc + w;
      }, 0);
      return {
        ...axis,
        score: Math.max(0.16, Math.min(1, sum / answered.length)),
        answered: answered.length,
        total: items.length,
      };
    });
  }, [answers]);

  const anyAnswered = data.some((d) => d.answered > 0);
  const cx = 180;
  const cy = 152;
  const maxR = 78;

  const polygonPoints = data
    .map((d, i) => polar(cx, cy, maxR * d.score, i, AXES.length).map((n) => n.toFixed(1)).join(','))
    .join(' ');
  const baselinePoints = AXES.map((_, i) => polar(cx, cy, maxR * 0.52, i, AXES.length).map((n) => n.toFixed(1)).join(',')).join(' ');

  return (
    <div className="rm-radar-wrap" aria-label="Hexagonal self-reported observation radar">
      <div className="rm-radar-head">
        <span>OBSERVATION FIELD</span>
        <span>{anyAnswered ? 'LIVE SELF-REPORT' : 'AWAITING INPUT'}</span>
      </div>
      <svg className="rm-radar-svg" viewBox="0 0 360 308" role="img" aria-label="Six-axis self-reported observation diagram">
        <defs>
          <radialGradient id="rmRadarFill" cx="50%" cy="50%" r="55%">
            <stop offset="0%" stopColor="#3bb8a4" stopOpacity="0.46" />
            <stop offset="100%" stopColor="#38bdf8" stopOpacity="0.16" />
          </radialGradient>
          <filter id="rmRadarGlow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="2.4" result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {[0.25, 0.5, 0.75, 1].map((ring) => (
          <polygon
            key={ring}
            points={AXES.map((_, i) => polar(cx, cy, maxR * ring, i, AXES.length).map((n) => n.toFixed(1)).join(',')).join(' ')}
            fill="none"
            stroke="rgba(212, 173, 90, 0.22)"
            strokeWidth={ring === 1 ? '1.1' : '0.75'}
          />
        ))}

        {AXES.map((axis, i) => {
          const [x, y] = polar(cx, cy, maxR, i, AXES.length);
          return (
            <line
              key={axis.id}
              x1={cx}
              y1={cy}
              x2={x.toFixed(1)}
              y2={y.toFixed(1)}
              stroke="rgba(148, 178, 198, 0.22)"
              strokeWidth="0.8"
            />
          );
        })}

        <polygon
          points={baselinePoints}
          fill="none"
          stroke="rgba(232, 84, 66, 0.55)"
          strokeWidth="1.1"
          strokeDasharray="3 3"
        />

        <polygon
          points={polygonPoints}
          fill="url(#rmRadarFill)"
          stroke="#3bb8a4"
          strokeWidth="1.9"
          filter="url(#rmRadarGlow)"
        />

        {data.map((d, i) => {
          const [px, py] = polar(cx, cy, maxR * d.score, i, AXES.length);
          const [lx, ly] = polar(cx, cy, maxR + 20, i, AXES.length);
          const anchor = lx < cx - 12 ? 'end' : lx > cx + 12 ? 'start' : 'middle';
          const adjX = lx < cx - 12 ? lx - 4 : lx > cx + 12 ? lx + 4 : lx;
          const pct = d.answered ? `${Math.round(d.score * 100)}%` : '—';
          const multi = d.label.length > 1;
          const baseY = i === 0 ? ly - 16 : i === 3 ? ly + 4 : ly - (multi ? 8 : 2);
          return (
            <g key={d.id}>
              <circle cx={px.toFixed(1)} cy={py.toFixed(1)} r="3.4" fill={d.answered ? '#d4ad5a' : '#526878'} stroke="#081018" strokeWidth="1.2" />
              {d.label.map((line, li) => (
                <text key={line} x={adjX.toFixed(1)} y={(baseY + li * 12).toFixed(1)} textAnchor={anchor} className="rm-radar-label">
                  {line}
                </text>
              ))}
              <text x={adjX.toFixed(1)} y={(baseY + d.label.length * 12 + 2).toFixed(1)} textAnchor={anchor} className="rm-radar-val">
                {pct}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
