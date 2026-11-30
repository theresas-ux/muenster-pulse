import { useState, createContext, useContext, Suspense } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { LayoutDashboard, Radio, Lightbulb, GitCompare, TrendingUp, ListChecks, FileText, Info, ChevronDown, Menu, X } from 'lucide-react';
import { channels, dates, fmtDate, range } from '../lib/data';
import { PageSkeleton } from './ui';

const DateCtx = createContext(null);
export const useDay = () => useContext(DateCtx);

const TITLES = [
  ['/channels/trends', 'Google Trends'], ['/channels/', null], ['/channels', 'Channels'], ['/insights', 'Insights'], ['/compare', 'Compare'],
  ['/forecast', 'Forecast'], ['/recommendations', 'Recommendations'], ['/report', 'Weekly Report'], ['/methodology', 'Data sources & methodology'], ['/', 'Overview'],
];
const DATE_PAGES = ['/', '/channels'];

const link = ({ isActive }) =>
  `flex items-center gap-3 rounded-lg px-3 h-9 text-sm transition-colors ${isActive ? 'bg-white/15 text-white font-medium' : 'text-white/80 hover:bg-white/10 hover:text-white'}`;

function Sidebar({ onNav }) {
  const { pathname } = useLocation();
  const [open, setOpen] = useState(pathname.startsWith('/channels'));
  return (
    <nav className="flex flex-col h-full" aria-label="Main">
      <div className="px-5 h-16 flex items-center">
        <span className="text-white text-[17px] font-semibold tracking-tight">Münster<span className="font-normal text-white/70"> Pulse</span></span>
      </div>
      <div className="flex-1 overflow-y-auto px-3 space-y-1">
        <NavLink to="/" end className={link} onClick={onNav}><LayoutDashboard size={16} />Overview</NavLink>
        <div>
          <div className="flex items-center">
            <NavLink to="/channels" end className={(a) => link(a) + ' flex-1'} onClick={onNav}><Radio size={16} />Channels</NavLink>
            <button onClick={() => setOpen(!open)} aria-expanded={open} aria-label="Toggle channel list" className="h-9 w-9 grid place-items-center text-white/80 hover:text-white rounded-lg hover:bg-white/10">
              <ChevronDown size={16} className={`transition-transform ${open ? 'rotate-180' : ''}`} />
            </button>
          </div>
          {open && (
            <div className="ml-6 mt-1 space-y-0.5 border-l border-white/15 pl-2">
              {[{ id: 'trends', label: 'Google Trends' }, ...channels].map((c) => (
                <NavLink key={c.id} to={`/channels/${c.id}`} onClick={onNav}
                  className={({ isActive }) => `block rounded-md px-3 py-1.5 text-[13px] ${isActive ? 'bg-white/15 text-white font-medium' : 'text-white/75 hover:text-white hover:bg-white/10'}`}>
                  {c.label}
                </NavLink>
              ))}
            </div>
          )}
        </div>
        <NavLink to="/insights" className={link} onClick={onNav}><Lightbulb size={16} />Insights</NavLink>
        <NavLink to="/compare" className={link} onClick={onNav}><GitCompare size={16} />Compare</NavLink>
        <NavLink to="/forecast" className={link} onClick={onNav}><TrendingUp size={16} />Forecast</NavLink>
        <NavLink to="/recommendations" className={link} onClick={onNav}><ListChecks size={16} />Recommendations</NavLink>
        <NavLink to="/report" className={link} onClick={onNav}><FileText size={16} />Weekly Report</NavLink>
      </div>
      <div className="p-3 border-t border-white/10">
        <NavLink to="/methodology" className={link} onClick={onNav}><Info size={16} />Data sources & methodology</NavLink>
      </div>
    </nav>
  );
}

export default function Layout() {
  const [day, setDay] = useState(dates.at(-1));
  const [mobile, setMobile] = useState(false);
  const { pathname } = useLocation();
  const title = TITLES.find(([p]) => (p === '/' ? pathname === '/' : pathname.startsWith(p)))?.[1]
    ?? channels.find((c) => pathname.endsWith('/' + c.id))?.label ?? 'Channel';
  const showDate = DATE_PAGES.includes(pathname) || pathname.startsWith('/channels/');
  return (
    <DateCtx.Provider value={{ day, setDay }}>
      <div className="min-h-screen bg-page text-ink">
        <aside className="no-print hidden lg:block fixed inset-y-0 left-0 w-60 bg-navy z-30"><Sidebar /></aside>
        {mobile && (
          <div className="no-print lg:hidden fixed inset-0 z-40">
            <div className="absolute inset-0 bg-black/40" onClick={() => setMobile(false)} />
            <aside className="absolute inset-y-0 left-0 w-64 bg-navy">
              <button onClick={() => setMobile(false)} className="absolute right-3 top-4 text-white/80" aria-label="Close menu"><X size={20} /></button>
              <Sidebar onNav={() => setMobile(false)} />
            </aside>
          </div>
        )}
        <div className="lg:pl-60">
          <header className="no-print sticky top-0 z-20 bg-page/95 backdrop-blur border-b border-line">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 sm:px-8 py-3 min-h-16">
              <button className="lg:hidden text-ink" onClick={() => setMobile(true)} aria-label="Open menu"><Menu size={20} /></button>
              <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
              <div className="ml-auto flex flex-wrap items-center gap-3">
                <span className="text-xs text-mute">Demo data · {fmtDate(range.from)}–{fmtDate(range.to)}</span>
                {showDate && (
                  <label className="flex items-center gap-2 text-sm text-mute">
                    <span className="sr-only">Selected day</span>
                    <input type="date" value={day} min={range.from} max={range.to}
                      onChange={(e) => dates.includes(e.target.value) && setDay(e.target.value)} title="Only days with real footfall data can be selected"
                      className="h-9 rounded-lg border border-line bg-white px-3 text-sm text-ink tnum focus:outline-none focus:ring-2 focus:ring-men/40" />
                  </label>
                )}
              </div>
            </div>
          </header>
          <main className="px-4 sm:px-8 py-6 max-w-[1440px]">
            <Suspense fallback={<PageSkeleton />}><Outlet /></Suspense>
          </main>
        </div>
      </div>
    </DateCtx.Provider>
  );
}
