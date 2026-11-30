import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { useDay } from '../components/Layout';
import { Card, Badge, Table, Th, Td } from '../components/ui';
import { byDate, days, channels, CHANNEL_COLORS, fmt, fmtPct, corrWithPed, fmtDate } from '../lib/data';

const SentBar = ({ pos, neu, neg }) => {
  const t = pos + neu + neg || 1;
  return (
    <div className="flex items-center gap-2 min-w-[180px]">
      <div className="flex h-2 w-24 overflow-hidden rounded-full bg-gray-100" role="img" aria-label={`Positive ${Math.round(pos / t * 100)}%, neutral ${Math.round(neu / t * 100)}%, negative ${Math.round(neg / t * 100)}%`}>
        <div style={{ width: `${pos / t * 100}%` }} className="bg-up/80" />
        <div style={{ width: `${neu / t * 100}%` }} className="bg-gray-300" />
        <div style={{ width: `${neg / t * 100}%` }} className="bg-down/80" />
      </div>
      <span className="text-xs text-mute tnum">{Math.round(pos / t * 100)} / {Math.round(neu / t * 100)} / {Math.round(neg / t * 100)}</span>
    </div>
  );
};

export default function Channels() {
  const { day } = useDay();
  const d = byDate[day], prev = days[d.i - 7];
  const rows = channels.map((c) => {
    const x = d.channels[c.id];
    return { ...c, ...x, wow: prev ? x.n / prev.channels[c.id].n - 1 : null, r: corrWithPed(c.id) };
  });
  return (
    <div className="space-y-6">
      <Card title={`All channels on ${fmtDate(day)}`} badge={<Badge kind="sim" />} pad={false}>
        <Table>
          <thead><tr><Th>Channel</Th><Th right>Mentions</Th><Th right>vs. last week</Th><Th>Sentiment (pos / neu / neg %)</Th><Th right>Correlation with pedestrians</Th><Th /></tr></thead>
          <tbody>
            <tr className="hover:bg-gray-50">
              <Td><Link to="/channels/trends" className="flex items-center gap-2 font-medium text-ink hover:underline"><span className="w-2.5 h-2.5 rounded-full bg-[#1F4FA8]" />Google Trends <Badge kind="real" /></Link></Td>
              <Td right>{fmt(d.trends)} <span className="text-mute text-xs">/ 100</span></Td>
              <Td right className={prev && d.trends >= prev.trends ? 'text-up' : 'text-down'}>{prev ? fmtPct(d.trends / prev.trends - 1, 1) : '–'}</Td>
              <Td><span className="text-xs text-mute">Not available</span></Td>
              <Td right>{fmt(corrWithPed('trends'), 2)}</Td>
              <Td><Link to="/channels/trends" aria-label="Open Google Trends"><ChevronRight size={16} className="text-mute" /></Link></Td>
            </tr>
            {rows.map((r) => (
              <tr key={r.id} className="hover:bg-gray-50">
                <Td><Link to={`/channels/${r.id}`} className="flex items-center gap-2 font-medium text-ink hover:underline"><span className="w-2.5 h-2.5 rounded-full" style={{ background: CHANNEL_COLORS[r.id] }} />{r.label}</Link></Td>
                <Td right>{fmt(r.n)}</Td>
                <Td right className={r.wow >= 0 ? 'text-up' : 'text-down'}>{fmtPct(r.wow, 1)}</Td>
                <Td><SentBar {...r} /></Td>
                <Td right>{fmt(r.r, 2)}</Td>
                <Td><Link to={`/channels/${r.id}`} aria-label={`Open ${r.label}`}><ChevronRight size={16} className="text-mute" /></Link></Td>
              </tr>
            ))}
          </tbody>
        </Table>
        <p className="px-6 py-4 text-xs text-mute">Correlation: Pearson r between daily mentions and daily pedestrians over the full period ({days.length} days). Sentiment for simulated channels is simulated.</p>
      </Card>
    </div>
  );
}
