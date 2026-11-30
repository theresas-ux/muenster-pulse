import { useApp } from '../lib/state';
import { KpiCard, Panel, WhatThisMeans, SortTable } from '../components/blocks';
import { MainChart, WeekdayBars, LagBars, ScatterTrend } from '../components/charts';
import { range, fmtDate, byDate, days, related, fmt, corrWithPed, bestLag, lagCorr } from '../lib/data';

export default function TrendsDetail() {
  const { day, agg, prev, prevLabel, compare, single } = useApp();
  const end = byDate[day];
  const lag = bestLag('trends'), r0 = lagCorr('trends', 0);
  const peak = days.reduce((a, b) => (b.trends > a.trends ? b : a));
  const qcols = (unit) => [
    { key: 'q', label: 'Query', sort: (r) => r.q },
    { key: 'v', label: unit, right: true },
  ];
  return (
    <div className="space-y-16">
      <WhatThisMeans>Search interest for “Münster” is real Google data. It rises and falls with footfall only weakly (r = {fmt(r0, 2)} on the same day), so it is a rough mood indicator, not a reliable predictor of visits.</WhatThisMeans>
      <div className="grid grid-cols-1 gap-x-10 gap-y-8 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label={single ? 'Search interest on selected day' : 'Ø search interest in selection'} value={agg.trends} format={(v) => fmt(v, single ? 0 : 1)} unit="/ 100" source="real"
          info="Google Trends index for “Münster” in Germany. 100 = highest day in the period."
          delta={compare && prev ? agg.trends / prev.trends - 1 : null} deltaLabel={prevLabel}
          spark={days.slice(Math.max(0, end.i - 13), end.i + 1).map((x) => x.trends)} color="var(--trend)" />
        <KpiCard label="Peak day" value={peak.trends} format={(v) => fmt(v)} unit="/ 100" sub={fmtDate(peak.date, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })} info="Day with the highest search interest in the period." />
        <KpiCard label="Correlation with pedestrians" value={corrWithPed('trends')} format={(v) => fmt(v, 2)} sub="Pearson r, same day" info="How closely daily search interest moves with daily pedestrian counts." />
        <KpiCard label="Strongest lead" value={lag.lag} format={(v) => `${Math.round(v)} days`} sub={`r = ${fmt(lag.r, 2)} (same day: ${fmt(r0, 2)})`} info="Lead (0–7 days) at which search interest correlates most with later footfall." />
      </div>
      <Panel title="Search interest vs. pedestrians" source="real">
        <MainChart defaultOn={['trends']} height={300} />
      </Panel>
      <div className="grid grid-cols-1 gap-x-16 gap-y-16 xl:grid-cols-2">
        <Panel title="Pedestrians vs. search interest, one dot per day" source="real"><ScatterTrend height={280} /></Panel>
        <Panel title="Lead over footfall (0–7 days)" source="real"><LagBars id="trends" height={280} /></Panel>
      </div>
      <div className="grid grid-cols-1 gap-x-16 gap-y-16 xl:grid-cols-3">
        <Panel title="Weekday pattern" source="real"><WeekdayBars value={(d) => d.trends} color="var(--trend)" name="Ø search interest" height={240} /></Panel>
        <Panel title="Top related searches" source="real"><SortTable columns={qcols('Index')} rows={related.top.slice(0, 10)} rowKey={(r) => r.q} /></Panel>
        <Panel title="Rising related searches" source="real"><SortTable columns={qcols('Growth')} rows={related.rising.slice(0, 10)} rowKey={(r) => r.q} /></Panel>
      </div>
      <p className="text-xs text-mute">Source: Google Trends, retrieved once for {fmtDate(range.from)} – {fmtDate(range.to)} in a single window (under 9 months, so daily values need no stitching). Values are relative (100 = peak in the period).</p>
    </div>
  );
}
