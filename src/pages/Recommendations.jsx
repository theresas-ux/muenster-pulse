import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Newspaper, Camera, Users, AtSign, Music2, PlayCircle, MessagesSquare, Star, Search, FilterX } from 'lucide-react';
import { Card, Badge, Tabs, TabsList, TabsTrigger } from '../components/ui';
import { EmptyState, WhatThisMeans } from '../components/blocks';
import { MiniLine, MiniBars } from '../components/charts';
import { recommendations, PRIORITY_ORDER } from '../lib/recs';
import { channelById, CHANNEL_COLORS, days, weather, weekdayMean, lagCorr, bestLag, channelStats, eventEffect, WD_ORDER, WD_SHORT } from '../lib/data';

export const CHANNEL_ICONS = { news: Newspaper, instagram: Camera, facebook: Users, x: AtSign, tiktok: Music2, youtube: PlayCircle, reddit: MessagesSquare, reviews: Star, trends: Search };

function miniData(id) {
  const ped = 'var(--ped)';
  switch (id) {
    case 'rain': return { type: 'bars', color: ped, data: [{ k: 'Dry', v: weather.dryAvg }, { k: 'Rain', v: weather.wetAvg, hl: true }], caption: 'Ø pedestrians: dry vs. rainy days' };
    case 'weekday': { const min = Math.min(...[1, 2, 3, 4, 5, 6].map((w) => weekdayMean[w])); return { type: 'bars', color: ped, data: WD_ORDER.map((w) => ({ k: WD_SHORT[w], v: weekdayMean[w], hl: weekdayMean[w] === min })), caption: 'Ø pedestrians by weekday' }; }
    case 'lag': { const b = bestLag('trends').lag; return { type: 'bars', color: 'var(--trend)', data: [0, 1, 2, 3, 4, 5, 6, 7].map((k) => ({ k, v: Math.max(0, lagCorr('trends', k)), hl: k === b })), caption: 'Search vs. footfall correlation, lead 0–7 days' }; }
    case 'channel': { const cs = channelStats().sort((a, b) => b.r - a.r); return { type: 'bars', color: CHANNEL_COLORS[cs[0].id], data: cs.map((c, i) => ({ k: c.label, v: c.r, hl: i === 0 })), caption: 'Correlation with footfall by channel' }; }
    case 'events': return { type: 'bars', color: 'var(--evt)', data: [{ k: 'Normal', v: 1 }, { k: 'Event', v: 1 + eventEffect.pedUplift, hl: true }], caption: 'Footfall index: normal vs. event days' };
    case 'cold': return { type: 'bars', color: ped, data: weather.bins.map((b, i) => ({ k: b.label, v: b.idx || 0, hl: i === 0 })), caption: 'Footfall vs. weekday average by temperature' };
    case 'reviews': return { type: 'line', color: CHANNEL_COLORS.reviews, dashed: true, data: days.map((d) => ({ v: d.channels.reviews.n })), caption: 'Review mentions per day (simulated)' };
    case 'skulptur': return { type: 'line', color: CHANNEL_COLORS.youtube, dashed: true, data: days.map((d) => ({ v: d.channels.youtube.n })), caption: 'YouTube mentions per day (simulated)' };
    default: return { type: 'line', color: ped, data: days.map((d) => ({ v: d.pedestrians })), caption: 'Pedestrians per day' };
  }
}

export const RecCard = ({ r, compact }) => {
  const I = CHANNEL_ICONS[r.channel] || Search, m = miniData(r.id);
  return (
    <Card className="flex h-full flex-col p-5 transition-shadow hover:shadow-lift">
      <div className="mb-3 flex items-start justify-between gap-3">
        <h3 className="text-[15px] font-semibold">{r.title}</h3>
        <Badge variant={r.priority.toLowerCase()}>{r.priority}</Badge>
      </div>
      {!compact && (
        <div className="mb-3 rounded-lg bg-soft px-3 pt-2 pb-1">
          {m.type === 'bars' ? <MiniBars data={m.data} color={m.color} /> : <MiniLine data={m.data} color={m.color} dashed={m.dashed} />}
          <div className="pb-1 text-[11px] text-mute">{m.caption}</div>
        </div>
      )}
      <dl className="space-y-3 text-sm">
        <div><dt className="text-xs font-medium text-mute">Data basis</dt><dd>{r.basis}</dd></div>
        <div><dt className="text-xs font-medium text-mute">Recommendation</dt><dd>{r.rec}</dd></div>
        {!compact && <div><dt className="text-xs font-medium text-mute">Expected effect</dt><dd>{r.effect}</dd></div>}
      </dl>
      <div className="mt-auto flex items-center gap-2 border-t border-line pt-3 text-xs text-mute" style={{ marginTop: 16 }}>
        <I size={14} />Channel: <Link to={`/channels/${r.channel}`} className="text-ink hover:underline">{channelById[r.channel].label}</Link>
      </div>
    </Card>
  );
};

export default function Recommendations() {
  const [pri, setPri] = useState('all');
  const [ch, setCh] = useState('all');
  const list = recommendations.filter((r) => (pri === 'all' || r.priority === pri) && (ch === 'all' || r.channel === ch)).sort((a, b) => PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority]);
  const used = [...new Set(recommendations.map((r) => r.channel))];
  return (
    <div className="space-y-6">
      <WhatThisMeans>Each recommendation is calculated from the dashboard data. The figures update automatically when the data changes. Start with the high-priority items.</WhatThisMeans>
      <div className="flex flex-wrap items-center gap-4 rounded-card border border-line bg-card px-5 py-4">
        <Tabs value={pri} onValueChange={setPri}><TabsList>{['all', 'High', 'Medium', 'Low'].map((p) => <TabsTrigger key={p} value={p}>{p === 'all' ? 'All priorities' : p}</TabsTrigger>)}</TabsList></Tabs>
        <label className="flex items-center gap-2 text-sm text-mute">Channel
          <select value={ch} onChange={(e) => setCh(e.target.value)} className="h-9 rounded-lg border border-line bg-card px-3 text-sm text-ink">
            <option value="all">All channels</option>{used.map((c) => <option key={c} value={c}>{channelById[c].label}</option>)}
          </select>
        </label>
        <span className="ml-auto text-xs text-mute">{list.length} of {recommendations.length} recommendations</span>
      </div>
      {list.length === 0 ? <Card><EmptyState icon={FilterX}>No recommendations match these filters.</EmptyState></Card> : (
        <motion.div layout className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <AnimatePresence>{list.map((r) => <motion.div key={r.id} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }}><RecCard r={r} /></motion.div>)}</AnimatePresence>
        </motion.div>
      )}
    </div>
  );
}
