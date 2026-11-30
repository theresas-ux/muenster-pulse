import { createContext, useContext, useMemo, useState, useEffect } from 'react';
import { dates, days, byDate, aggregate, addDays } from './data';

const Ctx = createContext(null);
export const useApp = () => useContext(Ctx);

export const PRESETS = [
  { id: 'latest', label: 'Latest day', range: () => [dates.at(-1), dates.at(-1)] },
  { id: '7', label: 'Last 7 days', range: () => [dates.at(-7), dates.at(-1)] },
  { id: '30', label: 'Last 30 days', range: () => [dates.at(-30), dates.at(-1)] },
  { id: 'full', label: 'Full period', range: () => [dates[0], dates.at(-1)] },
];

export function AppProvider({ children }) {
  const [sel, setSel] = useState({ from: dates.at(-1), to: dates.at(-1) });
  const [compare, setCompare] = useState(true);
  const [dark, setDark] = useState(() => document.documentElement.classList.contains('dark'));
  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    try { localStorage.theme = dark ? 'dark' : 'light'; } catch { /* ignore */ }
  }, [dark]);

  const value = useMemo(() => {
    const list = days.filter((d) => d.date >= sel.from && d.date <= sel.to);
    const single = sel.from === sel.to;
    // comparison: single day -> same weekday one week earlier; range -> preceding period of equal length
    let prevList = [], prevLabel;
    if (single) {
      prevList = [byDate[addDays(sel.from, -7)]].filter(Boolean);
      prevLabel = 'vs. same day last week';
    } else {
      const n = list.length;
      prevList = days.filter((d) => d.date >= addDays(sel.from, -n) && d.date < sel.from);
      prevLabel = `vs. previous ${n} days`;
    }
    return {
      sel, single, day: sel.to, list, agg: aggregate(list),
      prev: prevList.length === list.length && prevList.length ? aggregate(prevList) : null, prevLabel,
      compare, setCompare, dark, setDark,
      setDay: (d) => byDate[d] && setSel({ from: d, to: d }),
      setRange: (from, to) => byDate[from] && byDate[to] && setSel(from <= to ? { from, to } : { from: to, to: from }),
    };
  }, [sel, compare, dark]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
