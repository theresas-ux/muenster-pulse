import { useEffect, useState, Suspense } from 'react';
import { NavLink, Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Command } from 'cmdk';
import { DayPicker } from 'react-day-picker';
import 'react-day-picker/style.css';
import { Toaster, toast } from 'sonner';
import { channels, dates, gaps, fmt, fmtDate, range, byDate, WEEKDAYS } from '../lib/data';
import { useApp, PRESETS } from '../lib/state';
import { PageSkeleton } from './blocks';
import { Popover, PopoverTrigger, PopoverContent, Switch, Sheet, SheetContent, Dialog, DialogContent, TooltipProvider, cn } from './ui';

const NAV = [
  { to: '/', label: 'Overview', end: true },
  { to: '/channels', label: 'Channels', children: true },
  { to: '/insights', label: 'Insights' },
  { to: '/compare', label: 'Compare' },
  { to: '/forecast', label: 'Forecast' },
  { to: '/recommendations', label: 'Recommendations' },
  { to: '/report', label: 'Weekly report' },
];
const CHANNEL_NAV = [{ id: 'trends', label: 'Google Trends' }, ...channels];
const DATE_PAGES = (p) => p === '/' || p.startsWith('/channels');
const SUBTITLES = {
  '/channels': 'Mentions and search interest across all channels, compared with footfall.',
  '/insights': 'What drives footfall on Ludgeristraße: weekdays, weather, events and online interest.',
  '/compare': 'Two days or two weeks side by side.',
  '/forecast': 'A simple 7-day outlook for pedestrian numbers.',
  '/recommendations': 'Marketing actions derived from the data.',
  '/report': 'A printable summary for one week.',
  '/methodology': 'Which data is real, which is simulated, and how it is processed.',
};

function crumbs(pathname) {
  const ch = CHANNEL_NAV.find((c) => pathname === `/channels/${c.id}`);
  if (ch) return [{ label: 'Channels', to: '/channels' }, { label: ch.label }];
  if (pathname === '/methodology') return [{ label: 'Data sources & methodology' }];
  const n = NAV.find((x) => (x.to === '/' ? pathname === '/' : pathname.startsWith(x.to)));
  return [{ label: n?.label ?? 'Overview' }];
}

const pill = 'inline-flex h-9 items-center whitespace-nowrap rounded-md px-2.5 text-[13px] sm:px-3 sm:text-sm backdrop-blur-md transition-colors';
const pillDark = 'bg-[rgba(24,24,24,0.5)] text-[#FDFDFD] hover:bg-[rgba(24,24,24,0.72)]';
const pillOn = 'bg-[#FDFDFD] text-[#181818]';

// ---------------------------------------------------------------------------- navigation pills
function NavPills({ onNav, vertical }) {
  const { pathname } = useLocation();
  const nav = useNavigate();
  return (
    <nav aria-label="Main" className={cn(vertical ? 'flex flex-col gap-1' : 'no-scrollbar flex gap-1.5 overflow-x-auto')}>
      {NAV.map((n) => n.children ? (
        vertical ? (
          <div key={n.to}>
            <NavLink to="/channels" end onClick={onNav} className={({ isActive }) => cn('block rounded-md px-3 py-2 text-[15px]', isActive ? 'bg-white/15 text-white' : 'text-white/80')}>Channels</NavLink>
            <div className="ml-3 border-l border-white/20 pl-2">
              {CHANNEL_NAV.map((c) => <NavLink key={c.id} to={`/channels/${c.id}`} onClick={onNav} className={({ isActive }) => cn('block rounded-md px-3 py-1.5 text-sm', isActive ? 'bg-white/15 text-white' : 'text-white/70')}>{c.label}</NavLink>)}
            </div>
          </div>
        ) : (
          <Popover key={n.to}>
            <PopoverTrigger asChild>
              <button type="button" className={cn(pill, pathname.startsWith('/channels') ? pillOn : pillDark)}>Channels</button>
            </PopoverTrigger>
            <PopoverContent align="start" className="w-56 p-1.5">
              {[{ id: '', label: 'All channels' }, ...CHANNEL_NAV].map((c) => (
                <button key={c.id} type="button" onClick={() => nav(c.id ? `/channels/${c.id}` : '/channels')}
                  className={cn('block w-full rounded px-3 py-2 text-left text-sm hover:bg-soft', pathname === (c.id ? `/channels/${c.id}` : '/channels') ? 'text-ink' : 'text-mute')}>{c.label}</button>
              ))}
            </PopoverContent>
          </Popover>
        )
      ) : (
        <NavLink key={n.to} to={n.to} end={n.end} onClick={onNav}
          className={({ isActive }) => vertical ? cn('block rounded-md px-3 py-2 text-[15px]', isActive ? 'bg-white/15 text-white' : 'text-white/80') : cn(pill, isActive ? pillOn : pillDark)}>
          {n.label}
        </NavLink>
      ))}
      {vertical && <NavLink to="/methodology" onClick={onNav} className={({ isActive }) => cn('mt-4 block rounded-md px-3 py-2 text-[15px]', isActive ? 'bg-white/15 text-white' : 'text-white/80')}>Data sources & methodology</NavLink>}
    </nav>
  );
}

// ---------------------------------------------------------------------------- date picker
const toD = (s) => new Date(s + 'T00:00:00');
const toS = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

function DatePicker() {
  const { sel, setRange, compare, setCompare } = useApp();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(undefined);
  const label = sel.from === sel.to ? fmtDate(sel.to, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) : `${fmtDate(sel.from, { day: 'numeric', month: 'short' })} – ${fmtDate(sel.to)}`;
  const preset = PRESETS.find((p) => { const [a, b] = p.range(); return a === sel.from && b === sel.to; });
  const apply = (a, b) => { setRange(a, b); setOpen(false); };
  return (
    <Popover open={open} onOpenChange={(o) => { setOpen(o); setDraft(undefined); }}>
      <PopoverTrigger asChild>
        <button type="button" className={cn(pill, 'border border-white/50 text-[#FDFDFD] hover:bg-white/10 tnum')} aria-label="Select date or period"><span className="sm:hidden">{sel.from === sel.to ? fmtDate(sel.to, { day: 'numeric', month: 'short' }) : `${fmtDate(sel.from, { day: 'numeric', month: 'short' })}–${fmtDate(sel.to, { day: 'numeric', month: 'short' })}`}</span><span className="hidden sm:inline">{label}</span></button>
      </PopoverTrigger>
      <PopoverContent className="flex flex-col sm:flex-row">
        <div className="flex gap-1 border-b border-line p-2 sm:w-40 sm:flex-col sm:border-b-0 sm:border-r">
          {PRESETS.map((p) => (
            <button key={p.id} type="button" onClick={() => apply(...p.range())}
              className={cn('rounded px-3 py-1.5 text-left text-[13px] hover:bg-soft', preset?.id === p.id ? 'bg-soft text-ink' : 'text-mute')}>{p.label}</button>
          ))}
        </div>
        <div className="p-3">
          <DayPicker mode="range" numberOfMonths={1} weekStartsOn={1}
            defaultMonth={toD(sel.to)} startMonth={toD(range.from)} endMonth={toD(range.to)}
            selected={draft ?? { from: toD(sel.from), to: toD(sel.to) }}
            onSelect={(r, picked) => {
              if (!draft) { setDraft({ from: picked, to: undefined }); return; }
              const a = toS(draft.from), b = toS(picked);
              apply(a <= b ? a : b, a <= b ? b : a);
            }}
            disabled={[{ before: toD(range.from) }, { after: toD(range.to) }, ...gaps.map(toD)]}
            className="mp-calendar" />
          <p className="px-1 text-[11px] text-mute">{draft ? 'Select the end day, or the same day again for a single day.' : 'Only days with real footfall data can be selected.'}</p>
          <label className="mt-3 flex items-center justify-between gap-3 border-t border-line px-1 pt-3 text-[13px] text-ink">
            Compare to previous period <Switch checked={compare} onCheckedChange={setCompare} />
          </label>
        </div>
      </PopoverContent>
    </Popover>
  );
}

// ---------------------------------------------------------------------------- command palette
function CommandPalette({ open, setOpen }) {
  const nav = useNavigate();
  const { setDay } = useApp();
  const go = (fn) => { fn(); setOpen(false); };
  const item = 'flex cursor-pointer items-center gap-2 rounded px-3 py-2 text-sm text-ink aria-selected:bg-soft';
  const group = 'text-xs text-mute [&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:py-1.5';
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent title="Search" className="overflow-hidden rounded-md p-0">
        <Command label="Command palette" className="flex flex-col">
          <Command.Input autoFocus placeholder="Search pages, channels or dates (e.g. 20 Dec)…" className="h-12 border-b border-line bg-transparent px-4 text-sm text-ink outline-none placeholder:text-mute" />
          <Command.List className="max-h-80 overflow-y-auto p-2">
            <Command.Empty className="py-6 text-center text-sm text-mute">No results.</Command.Empty>
            <Command.Group heading="Pages" className={group}>
              {[...NAV, { to: '/methodology', label: 'Data sources & methodology' }].map((n) => <Command.Item key={n.to} value={`page ${n.label}`} onSelect={() => go(() => nav(n.to))} className={item}>{n.label}</Command.Item>)}
            </Command.Group>
            <Command.Group heading="Channels" className={group}>
              {CHANNEL_NAV.map((c) => <Command.Item key={c.id} value={`channel ${c.label}`} onSelect={() => go(() => nav(`/channels/${c.id}`))} className={item}>{c.label}</Command.Item>)}
            </Command.Group>
            <Command.Group heading="Dates" className={group}>
              {[...dates].reverse().map((d) => (
                <Command.Item key={d} value={`date ${d} ${fmtDate(d, { weekday: 'long', day: 'numeric', month: 'short', year: 'numeric' })}`}
                  onSelect={() => go(() => { setDay(d); nav('/'); toast(`Showing ${fmtDate(d, { weekday: 'long', day: 'numeric', month: 'long' })}`); })} className={item}>
                  {fmtDate(d, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}
                </Command.Item>
              ))}
            </Command.Group>
          </Command.List>
          <div className="border-t border-line px-4 py-2 text-[11px] text-mute">Enter to open · Esc to close</div>
        </Command>
      </DialogContent>
    </Dialog>
  );
}

// ---------------------------------------------------------------------------- hero text
function HeroText({ pathname }) {
  const { single, day, agg, list, sel } = useApp();
  const bc = crumbs(pathname);
  if (pathname === '/') {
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

// ---------------------------------------------------------------------------- layout
export default function Layout() {
  const { pathname } = useLocation();
  const { dark, setDark } = useApp();
  const [mobile, setMobile] = useState(false);
  const [cmd, setCmd] = useState(false);
  useEffect(() => {
    const k = (e) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setCmd((o) => !o); } };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, []);
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  const isMac = typeof navigator !== 'undefined' && /Mac/.test(navigator.platform);
  const home = pathname === '/';

  return (
    <TooltipProvider>
      <div className="min-h-screen bg-page text-ink">
        <header className={cn('hero-photo relative text-[#FDFDFD]', home ? 'h-[520px] sm:h-[560px]' : 'h-[340px]')}>
          <div className="relative mx-auto flex max-w-[1280px] items-center gap-2 px-4 pt-5 sm:gap-3 sm:px-10 sm:pt-6">
            <Link to="/" className="mr-1 shrink-0 text-[17px] tracking-[-0.03em] sm:mr-2 sm:text-[20px]"><span className="font-medium">Münster</span> Pulse</Link>
            <div className="no-print hidden min-w-0 flex-1 lg:block"><NavPills /></div>
            <div className="no-print ml-auto flex shrink-0 items-center gap-1.5">
              <button type="button" onClick={() => setCmd(true)} className={cn(pill, pillDark, 'hidden sm:inline-flex')} aria-label="Open search">Search <span className="ml-2 text-xs text-white/60">{isMac ? '⌘K' : 'Ctrl K'}</span></button>
              {DATE_PAGES(pathname) && <DatePicker />}
              <button type="button" onClick={() => setDark(!dark)} className={cn(pill, pillDark, 'hidden sm:inline-flex')} aria-label="Toggle dark mode">{dark ? 'Light' : 'Dark'}</button>
              <button type="button" onClick={() => setMobile(true)} className={cn(pill, pillDark, 'lg:hidden')} aria-label="Open menu">Menu</button>
            </div>
          </div>
          <div className="absolute inset-x-0 bottom-10 sm:bottom-14">
            <div className="mx-auto max-w-[1280px] px-5 sm:px-10"><HeroText pathname={pathname} /></div>
          </div>
          <a href="https://commons.wikimedia.org/wiki/File:M%C3%BCnster,_Prinzipalmarkt_--_2017_--_6882.jpg" target="_blank" rel="noopener noreferrer"
            className="no-print absolute bottom-3 right-10 hidden text-[11px] text-white/60 hover:text-white sm:block">Photo: Prinzipalmarkt, Dietmar Rabich, Wikimedia Commons, CC BY-SA 4.0</a>
        </header>

        <Sheet open={mobile} onOpenChange={setMobile}>
          <SheetContent className="bg-[#181818] p-5 pt-14">
            <NavPills vertical onNav={() => setMobile(false)} />
            <div className="mt-6 flex gap-2">
              <button type="button" onClick={() => { setMobile(false); setCmd(true); }} className={cn(pill, pillDark)}>Search</button>
              <button type="button" onClick={() => setDark(!dark)} className={cn(pill, pillDark)}>{dark ? 'Light mode' : 'Dark mode'}</button>
            </div>
          </SheetContent>
        </Sheet>

        <main className="print-reset mx-auto max-w-[1280px] px-5 py-12 sm:px-10">
          <div key={pathname} className="animate-in fade-in-0 duration-150">
            <Suspense fallback={<PageSkeleton />}><Outlet /></Suspense>
          </div>
        </main>
        <footer className="no-print mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-4 border-t border-line px-5 py-8 text-sm text-mute sm:px-10">
          <span>Demo dashboard · Pedestrians, Google Trends and weather are real data. All channel mentions are simulated.</span>
          <Link to="/methodology" className="text-ink underline-offset-4 hover:underline">Data sources & methodology</Link>
          <a href="https://commons.wikimedia.org/wiki/File:M%C3%BCnster,_Prinzipalmarkt_--_2017_--_6882.jpg" target="_blank" rel="noopener noreferrer" className="w-full text-xs hover:text-ink sm:hidden">Header photo: Prinzipalmarkt, Dietmar Rabich, Wikimedia Commons, CC BY-SA 4.0</a>
        </footer>
        <CommandPalette open={cmd} setOpen={setCmd} />
        <Toaster position="bottom-right" theme={dark ? 'dark' : 'light'} toastOptions={{ className: 'text-sm' }} />
      </div>
    </TooltipProvider>
  );
}
