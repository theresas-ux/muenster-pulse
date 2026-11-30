import { useNavigate } from 'react-router-dom';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, CartesianGrid } from 'recharts';
import { CalendarDays } from 'lucide-react';
import { useDay } from '../components/Layout';
import { KPI, Card, Badge, Tip, axisProps, Empty } from '../components/ui';
import { TimelineChart } from '../components/charts';
import { byDate, days, channels, CHANNEL_COLORS, COLORS, fmt, fmtDate, addDays, events, describeDay } from '../lib/data';

const window14 = (i, key) => days.slice(Math.max(0, i - 13), i + 1).map((d) => (typeof key === 'function' ? key(d) : d[key]));

export default function Overview() {
  const { day, setDay } = useDay();
  const nav = useNavigate();
  const d = byDate[day];
  const prevW = days[d.i - 7];
  const ch = (x) => (prevW ? x / 1 : x);
  const dlt = (k) => (prevW ? d[k] / prevW[k] - 1 : null);
  const bars = channels.map((c) => ({ id: c.id, label: c.label, n: d.channels[c.id].n }));
  const near = events
    .filter((e) => !(e.end < addDays(day, -3) || e.start > addDays(day, 3)))
    .sort((a, b) => a.start.localeCompare(b.start));

  return (
    <div className="space-y-6">
      <p className="text-sm text-mute"><span className="font-medium text-ink">{fmtDate(day, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}.</span> {describeDay(day)}</p>
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-6">
        <KPI label="Pedestrians" value={fmt(d.pedestrians)} delta={dlt('pedestrians')} deltaLabel="vs. same day last week"
          spark={window14(d.i, 'pedestrians')} color={COLORS.ped} badge={<Badge kind="real" />} />
        <KPI label="Total mentions" value={fmt(d.mentions)} delta={dlt('mentions')} deltaLabel="vs. same day last week"
          spark={window14(d.i, 'mentions')} color={COLORS.men} dashed badge={<Badge kind="sim" />} />
        <KPI label="Google search interest" value={fmt(d.trends)} unit="/ 100" delta={dlt('trends')} deltaLabel="vs. same day last week"
          spark={window14(d.i, 'trends')} color={COLORS.men} badge={<Badge kind="real" />} />
        <KPI label="Weather" value={fmt(d.temp, 1)} unit="°C" sub={`${fmt(d.precip, 1)} mm precipitation · ${fmt(d.sun, 1)} h sun`}
          spark={window14(d.i, 'temp')} color="#6B7280" badge={<Badge kind="real" />} />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <Card title="Mentions by channel" badge={<Badge kind="sim" />} right={<span className="text-xs text-mute">Click a bar for details</span>}>
          <div className="h-[340px]">
            <ResponsiveContainer>
              <BarChart data={bars} layout="vertical" margin={{ left: 0, right: 16 }}>
                <CartesianGrid horizontal={false} />
                <XAxis type="number" {...axisProps} />
                <YAxis type="category" dataKey="label" width={128} {...axisProps} />
                <Tooltip content={<Tip labelFmt={(l) => l} />} cursor={{ fill: '#F3F4F6' }} />
                <Bar dataKey="n" name="Mentions" radius={[0, 4, 4, 0]} barSize={18} className="cursor-pointer" onClick={(b) => nav(`/channels/${b?.payload?.id ?? b?.id}`)}>
                  {bars.map((b) => <Cell key={b.id} fill={CHANNEL_COLORS[b.id]} fillOpacity={0.85} stroke={CHANNEL_COLORS[b.id]} strokeDasharray="3 2" />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card title="Pedestrians vs. mentions vs. Google Trends" badge={<Badge kind="mixed" />} className="xl:col-span-2"
          right={<span className="text-xs text-mute hidden sm:block">Click the chart to select a day</span>}>
          <TimelineChart selected={day} onSelect={setDay} />
        </Card>
      </div>

      <Card title="Events on this day" badge={<span className="text-xs text-mute">± 3 days</span>}>
        {near.length === 0 ? <Empty>No events on this day or in the 3 days before and after.</Empty> : (
          <ul className="divide-y divide-line">
            {near.map((e) => {
              const on = day >= e.start && day <= e.end;
              return (
                <li key={e.id} className="flex items-start gap-3 py-3">
                  <CalendarDays size={16} className="mt-0.5 text-[#8A6212] shrink-0" />
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-ink">{e.name} {on && <span className="ml-2 rounded-full bg-[#FBF2DC] px-2 py-0.5 text-[11px] font-medium text-[#7A560F]">On this day</span>}</div>
                    <div className="text-xs text-mute">{e.start === e.end ? fmtDate(e.start) : `${fmtDate(e.start)} – ${fmtDate(e.end)}`} · {e.type} · {e.desc}</div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </div>
  );
}
