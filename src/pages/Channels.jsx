import { useNavigate } from 'react-router-dom';
import { useApp } from '../lib/state';
import { Panel, SortTable, Spark, WhatThisMeans } from '../components/blocks';
import { ShareBars } from '../components/charts';
import { SourceBadge, Tip } from '../components/ui';
import { byDate, days, channels, CHANNEL_COLORS, fmt, fmtPct, corrWithPed, fmtDate, channelStats } from '../lib/data';

const SentBar = ({ pos, neu, neg }) => {
  const t = pos + neu + neg || 1, p = (x) => Math.round((x / t) * 100);
  return (
    <Tip content={<span>Positive {p(pos)}% · neutral {p(neu)}% · negative {p(neg)}%</span>}>
      <div className="flex h-2 w-28 overflow-hidden rounded-full bg-soft">
        <div style={{ width: `${p(pos)}%` }} className="bg-up/80" /><div style={{ width: `${p(neu)}%` }} className="bg-gray-300 dark:bg-gray-600" /><div style={{ width: `${p(neg)}%` }} className="bg-down/80" />
      </div>
    </Tip>
  );
};

export default function Channels() {
  const { list, agg, prev, sel, single, day } = useApp();
  const nav = useNavigate();
  const end = byDate[day];
  const window30 = days.slice(Math.max(0, end.i - 29), end.i + 1);
  const sum = (id, l) => l.reduce((s, d) => s + (id === 'trends' ? d.trends : d.channels[id].n), 0);
  const sent = (id) => ['pos', 'neu', 'neg'].reduce((o, k) => ({ ...o, [k]: list.reduce((s, d) => s + d.channels[id][k], 0) }), {});
  const prevList = prev ? days.filter((d) => d.date < sel.from).slice(-list.length) : null;
  const rows = [
    { id: 'trends', label: 'Google Trends', color: 'var(--trend)', real: true, n: agg.trends, wow: prevList ? agg.trends / (sum('trends', prevList) / prevList.length) - 1 : null, r: corrWithPed('trends'), spark: window30.map((d) => d.trends) },
    ...channels.map((c) => ({ ...c, color: CHANNEL_COLORS[c.id], n: agg.channels[c.id], wow: prevList ? agg.channels[c.id] / sum(c.id, prevList) - 1 : null, r: corrWithPed(c.id), s: sent(c.id), spark: window30.map((d) => d.channels[c.id].n) })),
  ];
  const top = channelStats().sort((a, b) => b.r - a.r)[0];
  const columns = [
    { key: 'label', label: 'Channel', sort: (r) => r.label, render: (r) => <span className="flex items-center gap-2 whitespace-nowrap font-medium"><span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: r.color }} />{r.label}{r.real ? <SourceBadge kind="real" /> : <SourceBadge kind="sim" />}</span> },
    { key: 'n', label: single ? 'Mentions' : 'Mentions (sum)', right: true, sort: (r) => (r.real ? -1 : r.n), render: (r) => (r.real ? <span>{fmt(r.n, single ? 0 : 1)} <span className="text-xs text-mute">/ 100</span></span> : fmt(r.n)) },
    { key: 'wow', label: 'vs. previous period', right: true, sort: (r) => r.wow ?? -9, render: (r) => <span className={r.wow == null ? 'text-mute' : r.wow >= 0 ? 'text-up' : 'text-down'}>{fmtPct(r.wow, 1)}</span> },
    { key: 'trend', label: 'Last 30 days', render: (r) => <div className="w-28"><Spark data={r.spark} color={r.color} dashed={!r.real} height={28} /></div> },
    { key: 's', label: 'Sentiment', render: (r) => (r.s ? <SentBar {...r.s} /> : <span className="text-xs text-mute">Not available</span>) },
    { key: 'r', label: 'Correlation with pedestrians', right: true, sort: (r) => r.r, render: (r) => fmt(r.r, 2) },
  ];
  return (
    <div className="space-y-6">
      <WhatThisMeans>{top.label} moves most closely with footfall (r = {fmt(top.r, 2)}). All social and news channels are simulated demo data; only Google Trends is real.</WhatThisMeans>
      <Panel title={single ? `All channels on ${fmtDate(day)}` : `All channels, ${fmtDate(sel.from)} – ${fmtDate(sel.to)}`} source="mixed" bodyClass="px-3">
        <SortTable columns={columns} rows={rows} rowKey={(r) => r.id} onRowClick={(r) => nav(`/channels/${r.id}`)} initial={{ key: 'r', dir: 'desc' }} />
        <p className="px-3 pt-4 text-xs text-mute">Click a column header to sort, click a row to open the channel. Correlation: Pearson r between daily values and daily pedestrians over the full period ({days.length} days).</p>
      </Panel>
      <Panel title="Share of mentions" source="sim"><ShareBars totals={agg.channels} /></Panel>
    </div>
  );
}
