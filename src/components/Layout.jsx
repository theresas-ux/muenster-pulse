import { useEffect, useRef, useState, Suspense } from 'react';
import { NavLink, Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Toaster } from 'sonner';
import { channels, fmt, fmtDate, range, byDate, WEEKDAYS } from '../lib/data';
import { useApp, PRESETS } from '../lib/state';
import { PageSkeleton } from './blocks';
import { CalendarPicker, SearchField } from './pickers';
import { Popover, PopoverTrigger, PopoverContent, Switch, Sheet, SheetContent, TooltipProvider, cn } from './ui';

export const NAV = [
  { to: '/overview', label: 'Overview' },
  { to: '/channels', label: 'Channels', children: true },
  { to: '/insights', label: 'Insights' },
  { to: '/compare', label: 'Compare' },
  { to: '/forecast', label: 'Forecast' },
  { to: '/recommendations', label: 'Recommendations' },
  { to: '/report', label: 'Report' },
];
const CHANNEL_NAV = [{ id: 'trends', label: 'Google Trends' }, ...channels];
const DATE_PAGES = (p) => p === '/overview' || p.startsWith('/channels');
const SUBTITLES = {
  '/channels': 'Mentions and search interest across all channels, compared with footfall.',
  '/insights': 'What drives footfall on Ludgeristraße, explained in plain language.',
  '/compare': 'Two days or two weeks side by side.',
  '/forecast': 'A simple 7-day outlook for pedestrian numbers.',
  '/recommendations': 'Marketing actions derived from the data.',
  '/report': 'A printable summary for a week, a month or a year.',
  '/methodology': 'Which data is real, which is simulated, and how it is processed.',
};

function crumbs(pathname) {
  const ch = CHANNEL_NAV.find((c) => pathname === `/channels/${c.id}`);
  if (ch) return [{ label: 'Channels', to: '/channels' }, { label: ch.label }];
  if (pathname === '/methodology') return [{ label: 'Data sources & methodology' }];
  const n = NAV.find((x) => pathname.startsWith(x.to));
  return [{ label: n?.label ?? 'Overview' }];
}

const pill = 'inline-flex h-9 items-center whitespace-nowrap rounded-md px-2.5 text-[13px] sm:px-3 sm:text-sm backdrop-blur-md transition-colors';
const pillDark = 'bg-[rgba(24,24,24,0.5)] text-[#FDFDFD] hover:bg-[rgba(24,24,24,0.72)]';
const pillOn = 'bg-[#FDFDFD] text-[#181818]';

function NavPills({ onNav, vertical }) {
  const { pathname } = useLocation();
  const nav = useNavigate();
  const v = (isActive) => cn('block rounded-md px-3 py-2 text-[15px]', isActive ? 'bg-white/15 text-white' : 'text-white/80');
  return (
    <nav aria-label="Main" className={cn(vertical ? 'flex flex-col gap-1' : 'no-scrollbar flex gap-1.5 overflow-x-auto')}>
      {vertical && <NavLink to="/" end onClick={onNav} className={({ isActive }) => v(isActive)}>Start page</NavLink>}
      {NAV.map((n) => n.children ? (
        vertical ? (
          <div key={n.to}>
            <NavLink to="/channels" end onClick={onNav} className={({ isActive }) => v(isActive)}>Channels</NavLink>
            <div className="ml-3 border-l border-white/20 pl-2">
              {CHANNEL_NAV.map((c) => <NavLink key={c.id} to={`/channels/${c.id}`} onClick={onNav} className={({ isActive }) => cn('block rounded-md px-3 py-1.5 text-sm', isActive ? 'bg-white/15 text-white' : 'text-white/70')}>{c.label}</NavLink>)}
            </div>
          </div>
        ) : (
          <Popover key={n.to}>
            <PopoverTrigger asChild><button type="button" className={cn(pill, pathname.startsWith('/channels') ? pillOn : pillDark)}>Channels</button></PopoverTrigger>
            <PopoverContent align="start" className="w-56 p-1.5">
              {[{ id: '', label: 'All channels' }, ...CHANNEL_NAV].map((c) => (
                <button key={c.id} type="button" onClick={() => nav(c.id ? `/channels/${c.id}` : '/channels')}
                  className={cn('block w-full rounded px-3 py-2 text-left text-sm hover:bg-soft', pathname === (c.id ? `/channels/${c.id}` : '/channels') ? 'text-ink' : 'text-mute')}>{c.label}</button>
              ))}
            </PopoverContent>
          </Popover>
        )
      ) : (
        <NavLink key={n.to} to={n.to} onClick={onNav} className={({ isActive }) => (vertical ? v(isActive) : cn(pill, isActive ? pillOn : pillDark))}>{n.label}</NavLink>
      ))}
      {vertical && <NavLink to="/methodology" onClick={onNav} className={({ isActive }) => cn(v(isActive), 'mt-4')}>Data sources & methodology</NavLink>}
    </nav>
  );
}

function FilterBar() {
  const { sel, setRange, compare, setCompare, list, prevLabel } = useApp();
  const single = sel.from === sel.to;
  return (
    <div className="no-print sticky top-0 z-20 border-b border-line bg-page/90 backdrop-blur">
      <div className="mx-auto flex max-w-[1280px] flex-wrap items-center gap-3 px-5 py-3 sm:px-10">
        <span className="text-sm text-mute">{single ? 'Day' : 'Period'}</span>
        <CalendarPicker mode="range" value={sel} onChange={(r) => setRange(r.from, r.to)} presets={PRESETS} ariaLabel="Select date or period"
          footer={<label className="mt-3 flex items-center justify-between gap-3 border-t border-line px-1 pt-3 text-[13px] text-ink">Compare to previous period <Switch checked={compare} onCheckedChange={setCompare} /></label>} />
        <div className="flex flex-wrap gap-1">
          {PRESETS.map((p) => { const [a, b] = p.range(), on = sel.from === a && sel.to === b; return (
            <button key={p.id} type="button" onClick={() => setRange(a, b)} className={cn('h-8 rounded-md border px-3 text-[13px] transition-colors', on ? 'border-ink bg-ink text-page' : 'border-line text-mute hover:text-ink')}>{p.label}</button>
          ); })}
        </div>
        <label className="ml-auto flex items-center gap-2 text-[13px] text-mute">
          <Switch checked={compare} onCheckedChange={setCompare} aria-label="Compare to previous period" />
          {compare ? `Changes shown ${prevLabel}` : 'Comparison off'}
        </label>
        <span className="sr-only">{list.length} days selected</span>
      </div>
    </div>
  );
}

function HeaderDate() {
  const { sel, setRange, compare, setCompare } = useApp();
  const short = sel.from === sel.to ? fmtDate(sel.to, { day: 'numeric', month: 'short' }) : `${fmtDate(sel.from, { day: 'numeric', month: 'short' })}–${fmtDate(sel.to, { day: 'numeric', month: 'short' })}`;
  const long = sel.from === sel.to ? fmtDate(sel.to, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) : `${fmtDate(sel.from, { day: 'numeric', month: 'short' })} – ${fmtDate(sel.to)}`;
  return (
    <CalendarPicker mode="range" value={sel} onChange={(r) => setRange(r.from, r.to)} presets={PRESETS} align="end" ariaLabel="Select date or period"
      className={cn(pill, 'border border-white/50 text-[#FDFDFD] hover:bg-white/10 tnum')}
      label={<><span className="sm:hidden">{short}</span><span className="hidden sm:inline">{long}</span></>}
      footer={<label className="mt-3 flex items-center justify-between gap-3 border-t border-line px-1 pt-3 text-[13px] text-ink">Compare to previous period <Switch checked={compare} onCheckedChange={setCompare} /></label>} />
  );
}

function HeroText({ pathname }) {
  const { single, day, agg, list, sel } = useApp();
  const bc = crumbs(pathname);
  if (pathname === '/overview') {
    const d = byDate[day];
    return (
      <>
        <div className="mb-5 text-sm text-white/85">++ Ludgeristraße, Münster · pedestrian count · {fmtDate(range.from)} – {fmtDate(range.to)}</div>
        <h1 className="display max-w-4xl text-[40px] sm:text-[64px]">
          {single ? `${fmt(d.pedestrians)} people walked down Ludgeristraße on ${WEEKDAYS[d.dow]}.` : `${fmt(agg.pedestrians)} people walked down Ludgeristraße in ${list.length} days.`}
        </h1>
        <div className="mt-4 text-sm text-white/80">{single ? fmtDate(day, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) : `${fmtDate(sel.from)} – ${fmtDate(sel.to)}`}</div>
      </>
    );
  }
  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-2 text-sm text-white/80" aria-label="Breadcrumb">
        <Link to="/" className="hover:text-white">Münster Pulse</Link>
        {bc.map((b, i) => <span key={i} className="flex items-center gap-2"><span className="text-white/50">/</span>{b.to ? <Link to={b.to} className="hover:text-white">{b.label}</Link> : <span className="text-white">{b.label}</span>}</span>)}
      </div>
      <h1 className="display text-[40px] sm:text-[56px]">{bc.at(-1).label}</h1>
      {SUBTITLES[pathname] && <p className="mt-3 max-w-2xl text-[17px] text-white/85">{SUBTITLES[pathname]}</p>}
    </>
  );
}

export default function Layout() {
  const { pathname } = useLocation();
  const { dark, setDark, setDay } = useApp();
  const [mobile, setMobile] = useState(false);
  const searchRef = useRef(null);
  useEffect(() => {
    const k = (e) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); searchRef.current?.focus(); } };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, []);
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  const hub = pathname === '/', home = pathname === '/overview';

  const topBar = (
    <div className="relative mx-auto flex max-w-[1280px] items-center gap-2 px-4 pt-5 sm:gap-3 sm:px-10 sm:pt-6">
      <Link to="/" className="mr-1 shrink-0 text-[17px] tracking-[-0.03em] sm:mr-2 sm:text-[20px]" title="Start page"><span className="font-medium">Münster</span> Pulse</Link>
      <div className="no-print hidden min-w-0 flex-1 lg:block">{!hub && <NavPills />}</div>
      <div className="no-print ml-auto flex shrink-0 items-center gap-1.5">
        <SearchField dark inputRef={searchRef} onPickDate={setDay} className="hidden w-48 sm:block xl:w-56" />
        <button type="button" onClick={() => setDark(!dark)} className={cn(pill, pillDark, 'hidden sm:inline-flex')} aria-label="Toggle dark mode">{dark ? 'Light' : 'Dark'}</button>
        <button type="button" onClick={() => setMobile(true)} className={cn(pill, pillDark, 'lg:hidden')} aria-label="Open menu">Menu</button>
      </div>
    </div>
  );
  const credit = (
    <a href="https://commons.wikimedia.org/wiki/File:M%C3%BCnster,_Prinzipalmarkt_--_2017_--_6882.jpg" target="_blank" rel="noopener noreferrer"
      className="no-print absolute bottom-3 right-10 hidden text-[11px] text-white/60 hover:text-white sm:block">Photo: Prinzipalmarkt, Dietmar Rabich, Wikimedia Commons, CC BY-SA 4.0</a>
  );

  return (
    <TooltipProvider>
      <div className="min-h-screen bg-page text-ink">
        {hub ? (
          <div className="hero-photo relative min-h-screen pb-16 text-[#FDFDFD]">
            {topBar}
            <div className="relative"><Suspense fallback={null}><Outlet /></Suspense></div>
            {credit}
          </div>
        ) : (
          <header className={cn('hero-photo relative text-[#FDFDFD]', home ? 'h-[520px] sm:h-[560px]' : 'h-[340px]')}>
            {topBar}
            <div className="absolute inset-x-0 bottom-10 sm:bottom-14"><div className="mx-auto max-w-[1280px] px-5 sm:px-10"><HeroText pathname={pathname} /></div></div>
            {credit}
          </header>
        )}

        <Sheet open={mobile} onOpenChange={setMobile}>
          <SheetContent className="bg-[#181818] p-5 pt-14">
            <SearchField dark onPickDate={(d) => { setDay(d); setMobile(false); }} className="mb-5" />
            <NavPills vertical onNav={() => setMobile(false)} />
            <button type="button" onClick={() => setDark(!dark)} className={cn(pill, pillDark, 'mt-6')}>{dark ? 'Light mode' : 'Dark mode'}</button>
          </SheetContent>
        </Sheet>

        {!hub && DATE_PAGES(pathname) && <FilterBar />}
        {!hub && (
          <main className="print-reset mx-auto max-w-[1280px] px-5 py-12 sm:px-10">
            <div key={pathname} className="animate-in fade-in-0 duration-150">
              <Suspense fallback={<PageSkeleton />}><Outlet /></Suspense>
            </div>
          </main>
        )}
        <footer className="no-print mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-4 border-t border-line px-5 py-8 text-sm text-mute sm:px-10">
          <span>Demo dashboard · Pedestrians, Google Trends and weather are real data. All channel mentions are simulated.</span>
          <Link to="/methodology" className="text-ink underline-offset-4 hover:underline">Data sources & methodology</Link>
          <a href="https://commons.wikimedia.org/wiki/File:M%C3%BCnster,_Prinzipalmarkt_--_2017_--_6882.jpg" target="_blank" rel="noopener noreferrer" className="w-full text-xs hover:text-ink sm:hidden">Header photo: Prinzipalmarkt, Dietmar Rabich, Wikimedia Commons, CC BY-SA 4.0</a>
        </footer>
        <Toaster position="bottom-right" theme={dark ? 'dark' : 'light'} toastOptions={{ className: 'text-sm' }} />
      </div>
    </TooltipProvider>
  );
}
