import type { CSSProperties } from 'react';

// CSS variables defined in index.css swap automatically when the `dark` class toggles.
export const chartColors = {
  primary: 'var(--chart-primary)',
  accent: 'var(--chart-accent)',
  track: 'var(--chart-track)',
  grid: 'var(--chart-grid)',
  axis: 'var(--chart-axis)',
  cursor: 'var(--chart-cursor)',
};

export const axisTick = { fontSize: 12, fill: chartColors.axis };

export const tooltipProps: {
  contentStyle: CSSProperties;
  labelStyle: CSSProperties;
  itemStyle: CSSProperties;
  cursor: { fill: string };
} = {
  contentStyle: {
    background: 'var(--chart-tooltip-bg)',
    border: '1px solid var(--chart-tooltip-border)',
    borderRadius: 6,
    color: 'var(--chart-tooltip-text)',
    fontSize: 12,
    boxShadow: 'none',
  },
  labelStyle: { color: 'var(--chart-tooltip-text)', fontWeight: 600 },
  itemStyle: { color: 'var(--chart-tooltip-text)' },
  cursor: { fill: chartColors.cursor },
};
