import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

export default function AdminContentChart({ data }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} layout="vertical" margin={{ top: 8, right: 12, left: 0, bottom: 4 }}>
        <CartesianGrid horizontal={false} stroke="#e9eef1" strokeDasharray="4 6" />
        <XAxis type="number" allowDecimals={false} axisLine={false} tickLine={false} tick={{ fill: '#87949e', fontSize: 11 }} />
        <YAxis dataKey="name" type="category" width={94} axisLine={false} tickLine={false} tick={{ fill: '#61717d', fontSize: 11 }} />
        <Tooltip
          cursor={{ fill: '#f1f5f7' }}
          contentStyle={{ border: '1px solid #e4eaee', borderRadius: 12, boxShadow: '0 10px 24px rgba(25, 45, 59, .1)' }}
          formatter={(value) => [value, 'Posts']}
        />
        <Bar dataKey="count" radius={[0, 8, 8, 0]} maxBarSize={28}>
          {data.map((item) => (
            <Cell key={item.name} fill={`var(--metric-${item.color})`} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
