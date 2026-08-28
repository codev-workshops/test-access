import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import type { TrendPoint } from '@shared/types/report';
import { formatAcu, formatDate } from '@/features/report/utils/format';

// Consumption trend over time for the active scope.
export function TrendChart({ data }: { data: TrendPoint[] }) {
  if (data.length === 0) {
    return <p className="py-8 text-center text-sm text-slate-400">No trend data for this period.</p>;
  }
  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="acuFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#356bff" stopOpacity={0.35} />
              <stop offset="100%" stopColor="#356bff" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#eef2f7" vertical={false} />
          <XAxis
            dataKey="date"
            tickFormatter={formatDate}
            tick={{ fontSize: 11, fill: '#94a3b8' }}
            tickLine={false}
            axisLine={{ stroke: '#e2e8f0' }}
            minTickGap={24}
          />
          <YAxis
            tick={{ fontSize: 11, fill: '#94a3b8' }}
            tickLine={false}
            axisLine={false}
            width={44}
          />
          <Tooltip
            formatter={(value) => [`${formatAcu(Number(value))} ACU`, 'Consumption']}
            labelFormatter={(label) => formatDate(String(label))}
            contentStyle={{ borderRadius: 8, border: '1px solid #e2e8f0', fontSize: 12 }}
          />
          <Area
            type="monotone"
            dataKey="acu"
            stroke="#356bff"
            strokeWidth={2}
            fill="url(#acuFill)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
