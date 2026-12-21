"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { BudgetData } from "../../shared/types/jimu-jigyo";
import {
  formatBudgetAxis,
  shortShubetsu,
} from "../../shared/utils/budget-axis";

type Props = {
  budgetData?: BudgetData | null;
};

export function BudgetBarChart({ budgetData }: Props) {
  if (!budgetData) return null;

  const data = budgetData.明細
    .filter((m) => m.会計区分 === null)
    .map((m) => ({
      year: `${m.年度}${shortShubetsu(m.種別)}`,
      一般財源: m.一般財源,
      特定財源: m.特定財源,
    }));

  if (data.length === 0) return null;

  return (
    <ResponsiveContainer width="100%" height={200}>
      <BarChart data={data} margin={{ top: 5, right: 12, left: 0, bottom: 5 }}>
        <CartesianGrid
          strokeDasharray="3 3"
          stroke="var(--color-mirai-border)"
        />
        <XAxis dataKey="year" tick={{ fontSize: 11 }} interval={0} />
        {/* 長い「1,500,000千円」は欠けるので、億・万の短い表記にする（単位は円） */}
        <YAxis
          tick={{ fontSize: 11 }}
          width={52}
          tickFormatter={(v: number) => formatBudgetAxis(v)}
        />
        <Tooltip formatter={(v) => `${Number(v).toLocaleString()}千円`} />
        <Legend />
        <Bar dataKey="一般財源" stackId="a" fill="var(--color-grade-b)" />
        <Bar
          dataKey="特定財源"
          stackId="a"
          fill="var(--color-grade-b-bg)"
          stroke="var(--color-grade-b)"
        />
      </BarChart>
    </ResponsiveContainer>
  );
}
