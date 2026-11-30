import { Card, Badge, Table, Th, Td } from '../components/ui';
import { events, notInPeriod, fmtDate, range, days, channels, CHANNEL_COLORS } from '../lib/data';

const SRC = [
  ['Pedestrians (Ludgeristraße)', 'real', 'Sensor export "04 Ludgeristr..csv", 1.9 million individual passages, aggregated to days and hours.'],
  ['Google search interest', 'real', 'Google Trends, search term "Münster", Germany, daily. Retrieved once in a single window (71 days, under the 9-month limit for daily data).'],
  ['Related searches', 'real', 'Google Trends related queries (top and rising) for the same period.'],
  ['Weather', 'real', 'Open-Meteo Historical Weather API, Münster (51.96 N, 7.63 E): mean/min/max temperature, precipitation, sunshine duration.'],
  ['Events', 'real', 'Real dates: Christmas markets (stadt-muenster.de), NRW school holidays, public holidays, University of Münster semester calendar.'],
  ['News, Instagram, Facebook, X, TikTok, YouTube, Reddit, review portals', 'sim', 'Simulated demo data, see below.'],
];

export default function Methodology() {
  return (
    <div className="space-y-6 max-w-5xl">
      <Card title="What is real and what is simulated">
        <Table>
          <thead><tr><Th>Data</Th><Th>Status</Th><Th>Source</Th></tr></thead>
          <tbody>{SRC.map(([k, s, t]) => <tr key={k}><Td className="font-medium">{k}</Td><Td><Badge kind={s} /></Td><Td className="text-mute">{t}</Td></tr>)}</tbody>
        </Table>
        <p className="mt-4 text-sm text-mute">Period: {fmtDate(range.from)} – {fmtDate(range.to)} ({days.length} days). All data was retrieved or generated once and is stored as JSON in the project. The app makes no API calls at runtime.</p>
      </Card>
      <Card title="How the simulated channels are generated" badge={<Badge kind="sim" />}>
        <ul className="list-disc pl-5 space-y-2 text-sm text-ink">
          <li>Each channel has a base volume and its own weekday profile (e.g. Instagram and TikTok peak at weekends, news and X on weekdays).</li>
          <li>Rain changes volume per channel (fewer photo posts, more complaints on X).</li>
          <li>Events raise mentions. Some channels react before the event (news 2 days, Facebook 3 days), review portals react after.</li>
          <li>Visual channels are partly linked to the real pedestrian counts, so their correlation is higher.</li>
          <li>Sentiment shifts positive on event days and negative on rainy days. Random noise is added with a fixed seed so results are reproducible.</li>
          <li>Topics, example posts and headlines were written for the demo and are not real.</li>
        </ul>
        <div className="mt-4 flex flex-wrap gap-3">{channels.map((c) => <span key={c.id} className="flex items-center gap-1.5 text-xs text-mute"><span className="w-2.5 h-2.5 rounded-full" style={{ background: CHANNEL_COLORS[c.id] }} />{c.label}</span>)}</div>
      </Card>
      <Card title="Methods">
        <ul className="list-disc pl-5 space-y-2 text-sm text-ink">
          <li><strong>Correlation:</strong> Pearson r between daily series.</li>
          <li><strong>Lag analysis:</strong> correlation between channel values on day t and pedestrians on day t + k, for k = 0 to 7.</li>
          <li><strong>Expected value:</strong> weekday average (excluding Christmas Eve, Christmas, Boxing Day, New Year's Eve and New Year's Day) multiplied by a rain factor. Anomalies deviate by more than 2 standard deviations of the residuals.</li>
          <li><strong>Forecast:</strong> weekday average × seasonal level of the last 14 days, with a 95% range from the residual spread.</li>
          <li><strong>Rainy day:</strong> at least 1 mm precipitation.</li>
        </ul>
      </Card>
      <Card title="Events in the data period" pad={false}>
        <Table>
          <thead><tr><Th>Event</Th><Th>Dates</Th><Th>Type</Th></tr></thead>
          <tbody>{events.map((e) => <tr key={e.id}><Td className="font-medium">{e.name}</Td><Td className="tnum">{e.start === e.end ? fmtDate(e.start) : `${fmtDate(e.start)} – ${fmtDate(e.end)}`}</Td><Td className="text-mute">{e.type}</Td></tr>)}</tbody>
        </Table>
        <div className="p-6 pt-4">
          <div className="text-xs font-medium text-mute mb-1">Not in the data period</div>
          <ul className="list-disc pl-5 text-sm text-mute space-y-1">{notInPeriod.map((n) => <li key={n}>{n}</li>)}</ul>
        </div>
      </Card>
    </div>
  );
}
