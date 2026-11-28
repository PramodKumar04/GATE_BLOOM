import { Table2, BarChart3 } from 'lucide-react';
import { useMemo, useState, type ReactNode } from 'react';
import { useLook } from './Scene';
import type { TooltipProps } from 'recharts';
import { cn } from '../lib/utils';
import { EmptyState, Glass } from './ui';

/** Validated categorical palette (fixed order, CVD-checked on the light surface). */
export const SERIES = ['#c2457a', '#5a62c9', '#2f8f6f', '#b86a1f'];
/** Sequential pink ramp, light → dark, for magnitude (heatmap). */
export const SEQ = ['#fbe3ec', '#f6bfd3', '#ec93b4', '#d76694', '#b8457a'];

const axis = (fill: string) => ({ tick: { fill, fontSize: 11 }, axisLine: false, tickLine: false }) as const;
const grid = (stroke: string) => ({ stroke, strokeDasharray: '0', vertical: false }) as const;

/** Chart colours per theme. Dark and white themes are monochrome; legends carry series identity. */
const CHART_THEMES = {
  floral: {
    series: SERIES, seq: SEQ, empty: 'rgba(255,255,255,0.7)', axisProps: axis('#9a8f9e'), gridProps: grid('#f1dfe6'),
    cursorFill: 'rgba(244,178,202,0.15)', cursorStroke: '#ecc6d4', refLine: '#9a8f9e', surface: '#ffffff', barBg: 'rgba(251,227,236,0.6)', today: '#c2457a',
  },
  noir: {
    series: ['#ececee', '#868c97', '#c3c7ce', '#5d626c'], seq: ['#2b2d33', '#4a4e57', '#737884', '#a9adb5', '#ececee'],
    empty: 'rgba(255,255,255,0.06)', axisProps: axis('#8a8e97'), gridProps: grid('#2a2c32'),
    cursorFill: 'rgba(255,255,255,0.06)', cursorStroke: '#55585f', refLine: '#8a8e97', surface: '#18191d', barBg: 'rgba(255,255,255,0.05)', today: '#ececee',
  },
  mono: {
    series: ['#1f2023', '#8b8f97', '#4b4e55', '#b9bcc2'], seq: ['#e4e4e6', '#c2c3c7', '#95979d', '#5f6168', '#232428'],
    empty: 'rgba(0,0,0,0.04)', axisProps: axis('#8a8c92'), gridProps: grid('#e6e6e8'),
    cursorFill: 'rgba(0,0,0,0.05)', cursorStroke: '#c4c5c9', refLine: '#8a8c92', surface: '#ffffff', barBg: 'rgba(0,0,0,0.05)', today: '#1f2023',
  },
};

export function useChartTheme() {
  const { theme } = useLook();
  return useMemo(() => CHART_THEMES[theme === 'noir' ? 'noir' : theme === 'mono' ? 'mono' : 'floral'], [theme]);
}

export function SoftTooltip({ active, payload, label, unit = '', labelFmt }: TooltipProps<number, string> & { unit?: string; labelFmt?: (l: string) => string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="glass-strong rounded-2xl px-3.5 py-2.5 text-xs shadow-soft">
      <div className="mb-1 font-medium text-ink">{labelFmt ? labelFmt(String(label)) : label}</div>
      {payload.map((p) => (
        <div key={String(p.dataKey)} className="flex items-center gap-2 text-ink-soft">
          <span className="h-2 w-2 rounded-full" style={{ background: p.color }} />
          <span>{p.name}</span>
          <span className="ml-auto pl-3 font-medium tabular-nums text-ink">{typeof p.value === 'number' ? Math.round(p.value * 10) / 10 : p.value}{unit}</span>
        </div>
      ))}
    </div>
  );
}

export function Legend({ items }: { items: { label: string; color: string }[] }) {
  return (
    <div className="flex flex-wrap gap-3 text-xs text-ink-soft">
      {items.map((i) => (
        <span key={i.label} className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: i.color }} />{i.label}</span>
      ))}
    </div>
  );
}

/** Card wrapper: title, optional legend, empty state, and a table view toggle for accessibility. */
export function ChartCard({ title, subtitle, legend, empty, emptyText, table, children, className, height = 240 }: {
  title: string; subtitle?: string; legend?: ReactNode; empty?: boolean; emptyText?: string;
  table?: { head: string[]; rows: (string | number)[][] }; children: ReactNode; className?: string; height?: number;
}) {
  const [asTable, setAsTable] = useState(false);
  return (
    <Glass className={cn('p-5', className)}>
      <div className="mb-3 flex items-start justify-between gap-3">
        <div>
          <h3 className="section-title text-lg">{title}</h3>
          {subtitle && <p className="text-xs text-ink-faint">{subtitle}</p>}
        </div>
        {table && !empty && (
          <button className="btn-icon h-8 w-8" onClick={() => setAsTable(!asTable)} aria-label={asTable ? 'Show chart' : 'Show as table'} title={asTable ? 'Chart view' : 'Table view'}>
            {asTable ? <BarChart3 className="h-4 w-4" /> : <Table2 className="h-4 w-4" />}
          </button>
        )}
      </div>
      {legend && !empty && !asTable && <div className="mb-3">{legend}</div>}
      {empty ? (
        <EmptyState icon="sprout" title="Not enough data yet" text={emptyText ?? 'This will bloom as you log your study.'} />
      ) : asTable && table ? (
        <div className="thin-scroll overflow-auto" style={{ maxHeight: height }}>
          <table className="w-full text-left text-xs">
            <thead className="text-ink-faint"><tr>{table.head.map((h) => <th key={h} className="py-1.5 pr-3 font-medium">{h}</th>)}</tr></thead>
            <tbody>{table.rows.map((r, i) => <tr key={i} className="border-t border-bloom-100/70">{r.map((c, j) => <td key={j} className="py-1.5 pr-3 tabular-nums text-ink">{c}</td>)}</tr>)}</tbody>
          </table>
        </div>
      ) : (
        <div style={{ height }}>{children}</div>
      )}
    </Glass>
  );
}
