"use client";

import { Bar, BarChart, CartesianGrid, Cell, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { TooltipContentProps } from "recharts";
import type { NameType, ValueType } from "recharts/types/component/DefaultTooltipContent";

export interface BarDatum {
  label: string;
  jumlah: number;
  /** Override warna batang ini — default var(--chart-1) kalau tak diisi. */
  warna?: string;
}

function TooltipIsi({ active, payload }: TooltipContentProps<ValueType, NameType>) {
  if (!active || !payload?.length) return null;
  const item = payload[0];
  const datum = item.payload as BarDatum;
  return (
    <div className="rounded-md border border-border bg-popover px-3 py-2 text-sm shadow-md">
      <div className="font-semibold text-popover-foreground">{item.value}</div>
      <div className="text-xs text-muted-foreground">{datum.label}</div>
    </div>
  );
}

/**
 * Bar chart horizontal generik (satu ukuran, banyak kategori) — dipakai utk
 * distribusi status Target Jabatan & distribusi rekomendasi di dashboard.
 * Ikut spesifikasi dataviz internal: batang tebal ≤24px + ujung membulat,
 * gridline hairline solid, label nilai di ujung batang, tooltip custom
 * (nilai dulu baru label, bukan sebaliknya).
 */
export function ChartBarHorizontal({ data }: { data: BarDatum[] }) {
  const maksimum = Math.max(1, ...data.map((d) => d.jumlah));

  return (
    <ResponsiveContainer width="100%" height={Math.max(120, data.length * 44)}>
      <BarChart data={data} layout="vertical" margin={{ top: 4, right: 28, bottom: 4, left: 0 }} barCategoryGap={12}>
        <CartesianGrid horizontal={false} stroke="var(--border)" strokeOpacity={0.6} />
        <XAxis
          type="number"
          allowDecimals={false}
          domain={[0, maksimum]}
          tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
          axisLine={false}
          tickLine={false}
        />
        <YAxis
          type="category"
          dataKey="label"
          width={140}
          tick={{ fill: "var(--foreground)", fontSize: 13 }}
          axisLine={false}
          tickLine={false}
        />
        <Tooltip cursor={{ fill: "var(--muted)", opacity: 0.5 }} content={TooltipIsi} />
        <Bar dataKey="jumlah" radius={[0, 4, 4, 0]} maxBarSize={24} isAnimationActive={false}>
          {data.map((d) => (
            <Cell key={d.label} fill={d.warna ?? "var(--chart-1)"} />
          ))}
          <LabelList dataKey="jumlah" position="right" fill="var(--muted-foreground)" fontSize={12} />
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
