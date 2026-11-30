import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, ReferenceLine } from 'recharts';
import { Card, Badge, Tip, axisProps, LegendTop, Table, Th, Td } from '../components/ui';
import { channels, CHANNEL_COLORS, COLORS, corrWithPed, lagCorr, bestLag, weather, eventEffect, weekdayMean, days, mean, WD_ORDER, WD_SHORT, WEEKDAYS, anomalies, fmt, fmtPct, fmtDate } from '../lib/data';

const ALL = [{ id: 'trends', label: 'Google Trends', color: '#1F4FA8', real: true }, ...channels.map((c) => ({ ...c, color: CHANNEL_COLORS[c.id] }))];

export const LagChart = ({ height = 280 }) => {
  const rows = [0, 1, 2, 3, 4, 5, 6, 7].map((k) => Object.fromEntries([['lag', k], ...ALL.map((c) => [c.id, +lagCorr(c.id, k).toFixed(3)])]));
  return (
    <>
      <LegendTop items={ALL.map((c) => ({ label: c.label, color: c.color, dashed: !c.real }))} />
      <div style={{ height }}>
        <ResponsiveContainer>
          <LineChart data={rows} margin={{ top: 8, right: 8, left: 0, bottom: 16 }}>
            <CartesianGrid vertical={false} />
            <XAxis dataKey="lag" {...axisProps} label={{ value: 'Days that online activity leads pedestrian counts', position: 'insideBottom', offset: -10, style: { fontSize: 11, fill: '#6B7280' } }} />
            <YAxis {...axisProps} width={40} domain={[-1, 1]} label={{ value: 'Correlation r', angle: -90, position: 'insideLeft', style: { fontSize: 11, fill: '#6B7280' }, dx: 6 }} />
            <ReferenceLine y={0} stroke="#9CA3AF" />
            <Tooltip content={<Tip labelFmt={(l) => `Lead of ${l} days`} valueFmt={(v) => fmt(v, 2)} />} />
            {ALL.map((c) => <Line key={c.id} dataKey={c.id} name={c.label} stroke={c.color} strokeWidth={2} dot={{ r: 2 }} strokeDasharray={c.real ? undefined : '5 4'} isAnimationActive={false} />)}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </>
  );
};

export default function Insights() {
  const ranking = ALL.map((c) => ({ ...c, r: +corrWithPed(c.id).toFixed(3) })).sort((a, b) => b.r - a.r);
  const lags = ALL.map((c) => ({ ...c, ...bestLag(c.id), r0: lagCorr(c.id, 0) }));
  const leaders = lags.filter((l) => l.lag > 0 && l.r - l.r0 > 0.03);
  const tr = lags[0];
  const wd = WD_ORDER.map((w) => ({ wd: WD_SHORT[w], avg: Math.round(mean(days.filter((d) => d.dow === w).map((d) => d.pedestrians))) }));
  const rain = [{ k: 'Dry days', v: Math.round(weather.dryAvg), n: weather.nDry }, { k: 'Rainy days (≥1 mm)', v: Math.round(weather.wetAvg), n: weather.nWet }];
  const hours = Array.from({ length: 24 }, (_, h) => h).filter((h) => h >= 7 && h <= 22);
  const heat = WD_ORDER.map((w) => {
    const l = days.filter((d) => d.dow === w);
    return { w, vals: hours.map((h) => mean(l.map((d) => d.hourly[h]))) };
  });
  const hmax = Math.max(...heat.flatMap((r) => r.vals));

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <Card title="Correlation with pedestrians, by channel" badge={<Badge kind="mixed" />}>
          <div className="h-80">
            <ResponsiveContainer>
              <BarChart data={ranking} layout="vertical" margin={{ left: 0, right: 24 }}>
                <CartesianGrid horizontal={false} />
                <XAxis type="number" domain={[-1, 1]} {...axisProps} />
                <YAxis type="category" dataKey="label" width={136} {...axisProps} />
                <ReferenceLine x={0} stroke="#9CA3AF" />
                <Tooltip content={<Tip labelFmt={(l) => l} valueFmt={(v) => `r = ${fmt(v, 2)}`} />} cursor={{ fill: '#F3F4F6' }} />
                <Bar dataKey="r" name="Correlation" barSize={16} radius={[0, 4, 4, 0]}>
                  {ranking.map((c) => <Cell key={c.id} fill={c.color} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <p className="text-xs text-mute">Pearson r between daily values, same day. 1 = moves exactly with footfall, 0 = no relation.</p>
        </Card>
        <Card title="Lag analysis: does online activity lead visits?" badge={<Badge kind="mixed" />}>
          <div className="rounded-lg bg-[#EEF3FC] px-4 py-3 text-sm text-ink mb-4">
            <strong>Finding:</strong>{' '}
            {tr.lag > 0
              ? `Google search interest correlates best with pedestrian counts ${tr.lag} day${tr.lag > 1 ? 's' : ''} later (r = ${fmt(tr.r, 2)} vs. ${fmt(tr.r0, 2)} on the same day). ${tr.r < 0.4 ? 'The relation is weak, and lags of 6–7 days mostly repeat the weekly rhythm, so there is no reliable lead. ' : ''}`
              : `Google search interest does not lead pedestrian counts. It peaks on the same day (r = ${fmt(tr.r0, 2)}). `}
            {leaders.length > 1
              ? `Simulated channels that lead visits: ${leaders.filter((l) => l.id !== 'trends').map((l) => `${l.label} (${l.lag} d)`).join(', ')}.`
              : 'No simulated channel shows a clear lead.'}
          </div>
          <LagChart />
        </Card>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <Card title="Weather effect" badge={<Badge kind="real" />}>
          <p className="text-sm text-mute mb-3">Adjusted for weekday: rainy days have <strong className="text-ink">{fmt(Math.abs(weather.rainEffect * 100))}% {weather.rainEffect < 0 ? 'fewer' : 'more'}</strong> pedestrians than dry days. Public holidays excluded.</p>
          <div className="h-44">
            <ResponsiveContainer>
              <BarChart data={rain} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid vertical={false} />
                <XAxis dataKey="k" {...axisProps} />
                <YAxis {...axisProps} width={44} tickFormatter={(v) => `${Math.round(v / 1000)}k`} />
                <Tooltip content={<Tip labelFmt={(l) => l} />} cursor={{ fill: '#F3F4F6' }} />
                <Bar dataKey="v" name="Ø pedestrians" fill={COLORS.ped} radius={[4, 4, 0, 0]} barSize={40} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <Table>
            <thead><tr><Th>Temperature</Th><Th right>Ø pedestrians</Th><Th right>vs. weekday avg</Th><Th right>Days</Th></tr></thead>
            <tbody>{weather.bins.map((b) => <tr key={b.label}><Td>{b.label}</Td><Td right>{fmt(b.avg)}</Td><Td right>{fmt(b.idx * 100)}%</Td><Td right>{b.n}</Td></tr>)}</tbody>
          </Table>
        </Card>
        <Card title="Event effect" badge={<Badge kind="mixed" />}>
          <p className="text-sm text-mute mb-3">On {eventEffect.nEv} event days (Christmas markets, Black Friday, Advent Sundays), compared with normal days on the same weekday:</p>
          <div className="grid grid-cols-2 gap-4 mb-4">
            <div><div className="text-xs text-mute">Pedestrians</div><div className={`text-2xl font-semibold tnum ${eventEffect.pedUplift >= 0 ? 'text-up' : 'text-down'}`}>{fmtPct(eventEffect.pedUplift)}</div></div>
            <div><div className="text-xs text-mute">Mentions (simulated)</div><div className={`text-2xl font-semibold tnum ${eventEffect.menUplift >= 0 ? 'text-up' : 'text-down'}`}>{fmtPct(eventEffect.menUplift)}</div></div>
          </div>
          <p className="text-xs text-mute mb-2">Note: most event days fall in the pre-Christmas season, so the uplift also contains a seasonal effect.</p>
          <Table>
            <thead><tr><Th>Day</Th><Th right>Event</Th><Th right>Normal</Th><Th right>Δ</Th></tr></thead>
            <tbody>{eventEffect.rows.filter((r) => r.nEv && r.nBase).map((r) => (
              <tr key={r.dow}><Td>{WD_SHORT[r.dow]}</Td><Td right>{fmt(r.evPed)}</Td><Td right>{fmt(r.basePed)}</Td><Td right className={r.evPed >= r.basePed ? 'text-up' : 'text-down'}>{fmtPct(r.evPed / r.basePed - 1)}</Td></tr>
            ))}</tbody>
          </Table>
        </Card>
        <Card title="Weekday pattern of pedestrians" badge={<Badge kind="real" />}>
          <div className="h-72">
            <ResponsiveContainer>
              <BarChart data={wd} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid vertical={false} />
                <XAxis dataKey="wd" {...axisProps} />
                <YAxis {...axisProps} width={44} tickFormatter={(v) => `${Math.round(v / 1000)}k`} label={{ value: 'Ø pedestrians', angle: -90, position: 'insideLeft', style: { fontSize: 11, fill: '#6B7280' }, dx: 6 }} />
                <Tooltip content={<Tip labelFmt={(l) => l} />} cursor={{ fill: '#F3F4F6' }} />
                <Bar dataKey="avg" name="Ø pedestrians" fill={COLORS.ped} radius={[4, 4, 0, 0]} barSize={26} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <p className="text-xs text-mute">Saturday is {fmt(weekdayMean[6] / weekdayMean[2] * 100 - 100)}% above Tuesday (holidays excluded).</p>
        </Card>
      </div>

      <Card title="Hourly heatmap: weekday × hour" badge={<Badge kind="real" />}>
        <div className="overflow-x-auto">
          <table className="text-xs tnum">
            <thead><tr><th className="w-12" />{hours.map((h) => <th key={h} className="px-0.5 pb-1 font-normal text-mute w-10">{h}:00</th>)}</tr></thead>
            <tbody>
              {heat.map((r) => (
                <tr key={r.w}>
                  <td className="pr-2 text-mute">{WD_SHORT[r.w]}</td>
                  {r.vals.map((v, i) => {
                    const t = v / hmax;
                    return <td key={i} className="p-0.5"><div title={`${WEEKDAYS[r.w]} ${hours[i]}:00 · Ø ${fmt(v)} pedestrians`} className="h-8 w-10 rounded grid place-items-center" style={{ background: `rgba(14,124,134,${0.06 + t * 0.94})`, color: t > 0.5 ? '#fff' : '#111827' }}>{v >= 1000 ? `${(v / 1000).toFixed(1)}k` : fmt(v)}</div></td>;
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-xs text-mute">Average pedestrians per hour, 7:00–22:00, full period.</p>
      </Card>

      <Card title="Anomaly days" badge={<Badge kind="real" />} pad={false}>
        <p className="px-6 -mt-2 pb-3 text-sm text-mute">Days that deviate more than 2 standard deviations from the expected value (weekday average × rain factor).</p>
        <Table>
          <thead><tr><Th>Date</Th><Th right>Pedestrians</Th><Th right>Expected</Th><Th right>Deviation</Th><Th right>z</Th><Th>Possible explanation</Th></tr></thead>
          <tbody>{anomalies.map((a) => (
            <tr key={a.date}><Td>{fmtDate(a.date, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}</Td><Td right>{fmt(a.pedestrians)}</Td><Td right>{fmt(a.exp)}</Td>
              <Td right className={a.z > 0 ? 'text-up' : 'text-down'}>{fmtPct(a.pedestrians / a.exp - 1)}</Td><Td right>{fmt(a.z, 1)}</Td><Td>{a.explanation}</Td></tr>
          ))}</tbody>
        </Table>
      </Card>
    </div>
  );
}
