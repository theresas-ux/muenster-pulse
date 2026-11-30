import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { useDay } from '../components/Layout';
import { Card, Badge, KPI, Tip, axisProps, Table, Th, Td } from '../components/ui';
import { TimelineChart } from '../components/charts';
import { range, fmtDate, byDate, days, related, fmt, corrWithPed, bestLag, lagCorr, mean, WD_ORDER, WD_SHORT } from '../lib/data';

export default function TrendsDetail() {
  const { day, setDay } = useDay();
  const d = byDate[day], prev = days[d.i - 7];
  const lag = bestLag('trends');
  const wd = WD_ORDER.map((w) => ({ wd: WD_SHORT[w], avg: +mean(days.filter((x) => x.dow === w).map((x) => x.trends)).toFixed(1) }));
  const peak = days.reduce((a, b) => (b.trends > a.trends ? b : a));
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2"><span className="w-3 h-3 rounded-full bg-[#1F4FA8]" /><span className="text-sm text-mute">Search term "Münster", Germany, daily</span><Badge kind="real" /></div>
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-6">
        <KPI label="Search interest on selected day" value={fmt(d.trends)} unit="/ 100" delta={prev ? d.trends / prev.trends - 1 : null} deltaLabel="vs. last week" spark={days.slice(Math.max(0, d.i - 13), d.i + 1).map((x) => x.trends)} color="#1F4FA8" badge={<Badge kind="real" />} />
        <KPI label="Peak day" value={fmt(peak.trends)} unit="/ 100" sub={peak.date} />
        <KPI label="Correlation with pedestrians" value={fmt(corrWithPed('trends'), 2)} sub="Pearson r, same day" />
        <KPI label="Strongest lead" value={`${lag.lag} days`} sub={`r = ${fmt(lag.r, 2)} (0 days: ${fmt(lagCorr('trends', 0), 2)})`} />
      </div>
      <Card title="Search interest vs. pedestrians" badge={<Badge kind="real" />}>
        <TimelineChart selected={day} onSelect={setDay} series={['ped', 'trends']} height={300} />
      </Card>
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <Card title="Weekday pattern" badge={<Badge kind="real" />}>
          <div className="h-64">
            <ResponsiveContainer>
              <BarChart data={wd} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid vertical={false} />
                <XAxis dataKey="wd" {...axisProps} />
                <YAxis {...axisProps} width={36} domain={[0, 100]} />
                <Tooltip content={<Tip labelFmt={(l) => l} />} cursor={{ fill: '#F3F4F6' }} />
                <Bar dataKey="avg" name="Ø search interest" fill="#1F4FA8" radius={[4, 4, 0, 0]} barSize={24} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
        {[['Top related searches', related.top], ['Rising related searches', related.rising]].map(([t, list]) => (
          <Card key={t} title={t} badge={<Badge kind="real" />} pad={false}>
            <Table>
              <thead><tr><Th>Query</Th><Th right>{t.startsWith('Top') ? 'Index' : 'Growth'}</Th></tr></thead>
              <tbody>{list.slice(0, 10).map((q) => <tr key={q.q}><Td>{q.q}</Td><Td right>{q.v}</Td></tr>)}</tbody>
            </Table>
          </Card>
        ))}
      </div>
      <p className="text-xs text-mute">Source: Google Trends, retrieved once for {fmtDate(range.from)} – {fmtDate(range.to)} in a single window (under 9 months, so daily values need no stitching). Values are relative (100 = peak in the period).</p>
    </div>
  );
}
