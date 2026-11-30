import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Card, Select, Empty } from '../components/ui';
import { recommendations, PRIORITY_ORDER } from '../lib/recs';
import { channelById, CHANNEL_COLORS } from '../lib/data';

const PRI = { High: 'bg-[#FDECEC] text-[#9B1C1C]', Medium: 'bg-[#FBF2DC] text-[#7A560F]', Low: 'bg-gray-100 text-mute' };

export const RecCard = ({ r, compact }) => (
  <Card className="flex flex-col">
    <div className="flex items-start justify-between gap-3 mb-3">
      <h3 className="text-[15px] font-semibold text-ink">{r.title}</h3>
      <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium ${PRI[r.priority]}`}>{r.priority}</span>
    </div>
    <dl className="space-y-3 text-sm">
      <div><dt className="text-xs font-medium text-mute">Data basis</dt><dd className="text-ink">{r.basis}</dd></div>
      <div><dt className="text-xs font-medium text-mute">Recommendation</dt><dd className="text-ink">{r.rec}</dd></div>
      {!compact && <div><dt className="text-xs font-medium text-mute">Expected effect</dt><dd className="text-ink">{r.effect}</dd></div>}
    </dl>
    <div className="mt-4 pt-3 border-t border-line flex items-center gap-2 text-xs text-mute">
      <span className="w-2 h-2 rounded-full" style={{ background: CHANNEL_COLORS[r.channel] }} />
      Channel: <Link to={`/channels/${r.channel}`} className="text-ink hover:underline no-print">{channelById[r.channel].label}</Link>
    </div>
  </Card>
);

export default function Recommendations() {
  const [pri, setPri] = useState('all');
  const [ch, setCh] = useState('all');
  const list = recommendations
    .filter((r) => (pri === 'all' || r.priority === pri) && (ch === 'all' || r.channel === ch))
    .sort((a, b) => PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority]);
  const used = [...new Set(recommendations.map((r) => r.channel))];
  return (
    <div className="space-y-6">
      <Card>
        <div className="flex flex-wrap items-center gap-4">
          <Select label="Priority" value={pri} onChange={setPri} options={[{ value: 'all', label: 'All' }, ...['High', 'Medium', 'Low'].map((p) => ({ value: p, label: p }))]} />
          <Select label="Channel" value={ch} onChange={setCh} options={[{ value: 'all', label: 'All channels' }, ...used.map((c) => ({ value: c, label: channelById[c].label }))]} />
          <span className="ml-auto text-xs text-mute">{list.length} of {recommendations.length} recommendations · figures are calculated from the dashboard data</span>
        </div>
      </Card>
      {list.length === 0 ? <Card><Empty>No recommendations match these filters.</Empty></Card> : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">{list.map((r) => <RecCard key={r.id} r={r} />)}</div>
      )}
    </div>
  );
}
