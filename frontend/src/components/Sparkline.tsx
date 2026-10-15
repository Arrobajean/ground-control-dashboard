interface SparklineProps {
  values: number[];
  label: string;
  unit: string;
}

const WIDTH = 240;
const HEIGHT = 56;

/** Presentational: draws a small line chart with plain SVG, no chart library. */
export function Sparkline({ values, label, unit }: SparklineProps) {
  const latest = values.at(-1);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;

  const points = values
    .map((value, index) => {
      const x = values.length === 1 ? WIDTH : (index / (values.length - 1)) * WIDTH;
      const y = HEIGHT - ((value - min) / span) * HEIGHT;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");

  return (
    <figure className="sparkline">
      <figcaption>
        {label}
        {latest !== undefined && <strong> {latest.toFixed(1)} {unit}</strong>}
      </figcaption>
      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="img" aria-label={`${label} history`} preserveAspectRatio="none">
        {values.length > 1 && <polyline points={points} fill="none" stroke="currentColor" strokeWidth="2" />}
      </svg>
    </figure>
  );
}
