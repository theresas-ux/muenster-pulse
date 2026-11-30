import { useEffect, useState, Suspense } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Command } from 'cmdk';
import { DayPicker } from 'react-day-picker';
import 'react-day-picker/style.css';
import { Toaster, toast } from 'sonner';
import {
  LayoutDashboard, Radio, Lightbulb, GitCompare, TrendingUp, ListChecks, FileText, Info, ChevronDown, Menu, Moon, Sun,
  PanelLeftClose, PanelLeftOpen, Search, CalendarDays, Hash, CornerDownLeft,
} from 'lucide-react';
import { channels, dates, gaps, fmtDate, range, byDate } from '../lib/data';
import { useApp, PRESETS } from '../lib/state';
import { PageSkeleton } from './blocks';
import { Button, Popover, PopoverTrigger, PopoverContent, Switch, Tip, Sheet, SheetContent, Dialog, DialogContent, Breadcrumb, TooltipProvider, cn } from './ui';

const NAV = [
  { to: '/', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/channels', label: 'Channels', icon: Radio, children: true },
  { to: '/insights', label: 'Insights', icon: Lightbulb },
  { to: '/compare', label: 'Compare', icon: GitCompare },
  { to: '/forecast', label: 'Forecast', icon: TrendingUp },
  { to: '/recommendations', label: 'Recommendations', icon: ListChecks },
  { to: '/report', label: 'Weekly Report', icon: FileText },
];
const CHANNEL_NAV = [{ id: 'trends', label: 'Google Trends' }, ...channels];
const DATE_PAGES = (p) => p === '/' || p.startsWith('/channels');

function crumbs(pathname) {
  const ch = CHANNEL_NAV.find((c) => pathname === `/channels/${c.id}`);
  if (ch) return [{ label: 'Channels', to: '/channels' }, { label: ch.label }];
  if (pathname === '/methodology') return [{ label: 'Data sources & methodology' }];
  const n = NAV.find((x) => (x.to === '/' ? pathname === '/' : pathname.startsWith(x.to)));
  return [{ label: n?.label ?? 'Overview' }];
}

// ---------------------------------------------------------------------------- sidebar
function NavItem({ item, collapsed, onNav }) {
  const I = item.icon;
  const link = (
    <NavLink to={item.to} end={item.end} onClick={onNav}
      className={({ isActive }) => cn('relative flex h-9 items-center gap-3 rounded-lg px-3 text-sm transition-colors',
        isActive ? 'bg-white/10 text-white font-medium before:absolute before:-left-3 before:top-1.5 before:bottom-1.5 before:w-[3px] before:rounded-r before:bg-[#2BB3BF]' : 'text-white/75 hover:bg-white/10 hover:text-white',
        collapsed && 'justify-center px-0')}>
      <I size={17} className="shrink-0" />{!collapsed && <span className="truncate">{item.label}</span>}
    </NavLink>
  );
  return collapsed ? <Tip content={item.label} side="right">{link}</Tip> : link;
}

function Sidebar({ collapsed, onNav, onToggle }) {
  const { pathname } = useLocation();
  const [open, setOpen] = useState(pathname.startsWith('/channels'));
  useEffect(() => { if (pathname.startsWith('/channels')) setOpen(true); }, [pathname]);
  return (
    <nav className="flex h-full flex-col" aria-label="Main">
      <div className={cn('flex h-16 items-center px-5', collapsed && 'justify-center px-0')}>
        {collapsed ? <span className="text-lg font-semibold text-white">M</span>
          : <span className="text-[17px] font-semibold tracking-tight text-white">Münster<span className="font-normal text-white/70"> Pulse</span></span>}
      </div>
      <div className="flex-1 space-y-1 overflow-y-auto px-3">
        {NAV.map((n) => n.children ? (
          <div key={n.to}>
            <div className="flex items-center">
              <div className="flex-1"><NavItem item={n} collapsed={collapsed} onNav={onNav} /></div>
              {!collapsed && (
                <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-label="Show channels"
                  className="grid h-9 w-8 place-items-center rounded-lg text-white/70 hover:bg-white/10 hover:text-white">
                  <ChevronDown size={15} className={cn('transition-transform', open && 'rotate-180')} />
                </button>
              )}
            </div>
            {open && !collapsed && (
              <div className="ml-5 mt-1 space-y-0.5 border-l border-white/15 pl-2">
                {CHANNEL_NAV.map((c) => (
                  <NavLink key={c.id} to={`/channels/${c.id}`} onClick={onNav}
                    className={({ isActive }) => cn('block rounded-md px-3 py-1.5 text-[13px]', isActive ? 'bg-white/10 font-medium text-white' : 'text-white/70 hover:bg-white/10 hover:text-white')}>
                    {c.label}
                  </NavLink>
                ))}
              </div>
            )}
          </div>
        ) : <NavItem key={n.to} item={n} collapsed={collapsed} onNav={onNav} />)}
      </div>
      <div className="space-y-1 border-t border-white/10 p-3">
        <NavItem item={{ to: '/methodology', label: 'Data sources & methodology', icon: Info }} collapsed={collapsed} onNav={onNav} />
        {onToggle && (
          <button type="button" onClick={onToggle} className={cn('flex h-9 w-full items-center gap-3 rounded-lg px-3 text-sm text-white/60 hover:bg-white/10 hover:text-white', collapsed && 'justify-center px-0')}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}>
            {collapsed ? <PanelLeftOpen size={17} /> : <><PanelLeftClose size={17} />Collapse</>}
          </button>
        )}
      </div>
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
        <Button variant="outline" size="sm" className="gap-2 font-normal" aria-label="Select date or period">
          <CalendarDays size={15} className="text-mute" /><span className="tnum">{label}</span><ChevronDown size={14} className="text-mute" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="flex flex-col sm:flex-row">
        <div className="flex gap-1 border-b border-line p-2 sm:w-40 sm:flex-col sm:border-b-0 sm:border-r">
          {PRESETS.map((p) => (
            <button key={p.id} type="button" onClick={() => apply(...p.range())}
              className={cn('rounded-md px-3 py-1.5 text-left text-[13px] hover:bg-soft', preset?.id === p.id ? 'bg-soft font-medium text-ink' : 'text-mute')}>{p.label}</button>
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
            onDayClick={() => {}}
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
  const item = 'flex cursor-pointer items-center gap-2 rounded-md px-3 py-2 text-sm text-ink aria-selected:bg-soft';
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent title="Search" className="overflow-hidden p-0">
        <Command label="Command palette" className="flex flex-col">
          <div className="flex items-center gap-2 border-b border-line px-3">
            <Search size={16} className="text-mute" />
            <Command.Input autoFocus placeholder="Search pages, channels or dates (e.g. 20 Dec)…" className="h-12 flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-mute" />
          </div>
          <Command.List className="max-h-80 overflow-y-auto p-2">
            <Command.Empty className="py-6 text-center text-sm text-mute">No results.</Command.Empty>
            <Command.Group heading="Pages" className="text-xs text-mute [&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:py-1.5">
              {[...NAV, { to: '/methodology', label: 'Data sources & methodology', icon: Info }].map((n) => (
                <Command.Item key={n.to} value={`page ${n.label}`} onSelect={() => go(() => nav(n.to))} className={item}><n.icon size={15} className="text-mute" />{n.label}</Command.Item>
              ))}
            </Command.Group>
            <Command.Group heading="Channels" className="text-xs text-mute [&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:py-1.5">
              {CHANNEL_NAV.map((c) => (
                <Command.Item key={c.id} value={`channel ${c.label}`} onSelect={() => go(() => nav(`/channels/${c.id}`))} className={item}><Hash size={15} className="text-mute" />{c.label}</Command.Item>
              ))}
            </Command.Group>
            <Command.Group heading="Dates" className="text-xs text-mute [&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:py-1.5">
              {[...dates].reverse().map((d) => (
                <Command.Item key={d} value={`date ${d} ${fmtDate(d, { weekday: 'long', day: 'numeric', month: 'short', year: 'numeric' })}`}
                  onSelect={() => go(() => { setDay(d); nav('/'); toast(`Showing ${fmtDate(d, { weekday: 'long', day: 'numeric', month: 'long' })}`); })} className={item}>
                  <CalendarDays size={15} className="text-mute" />{fmtDate(d, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}
                </Command.Item>
              ))}
            </Command.Group>
          </Command.List>
          <div className="flex items-center gap-2 border-t border-line px-3 py-2 text-[11px] text-mute"><CornerDownLeft size={12} />to open · Esc to close</div>
        </Command>
      </DialogContent>
    </Dialog>
  );
}

// ---------------------------------------------------------------------------- layout
export default function Layout() {
  const { pathname } = useLocation();
  const { dark, setDark } = useApp();
  const [collapsed, setCollapsed] = useState(() => { try { return localStorage.sidebar === '1'; } catch { return false; } });
  const [mobile, setMobile] = useState(false);
  const [cmd, setCmd] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => { try { localStorage.sidebar = collapsed ? '1' : '0'; } catch { /* ignore */ } }, [collapsed]);
  useEffect(() => {
    const k = (e) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setCmd((o) => !o); } };
    const s = () => setScrolled(window.scrollY > 4);
    window.addEventListener('keydown', k); window.addEventListener('scroll', s);
    return () => { window.removeEventListener('keydown', k); window.removeEventListener('scroll', s); };
  }, []);
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  const bc = crumbs(pathname);
  const isMac = typeof navigator !== 'undefined' && /Mac/.test(navigator.platform);

  return (
    <TooltipProvider>
      <div className="min-h-screen bg-page text-ink">
        <aside className={cn('no-print fixed inset-y-0 left-0 z-30 hidden bg-side transition-[width] duration-200 lg:block', collapsed ? 'w-[68px]' : 'w-60')}>
          <Sidebar collapsed={collapsed} onToggle={() => setCollapsed(!collapsed)} />
        </aside>
        <Sheet open={mobile} onOpenChange={setMobile}><SheetContent><Sidebar onNav={() => setMobile(false)} /></SheetContent></Sheet>
        <div className={cn('print-reset transition-[padding] duration-200', collapsed ? 'lg:pl-[68px]' : 'lg:pl-60')}>
          <header className={cn('no-print sticky top-0 z-20 border-b bg-page/80 backdrop-blur-md transition-colors', scrolled ? 'border-line' : 'border-transparent')}>
            <div className="flex min-h-16 flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 sm:px-8">
              <button type="button" className="text-ink lg:hidden" onClick={() => setMobile(true)} aria-label="Open menu"><Menu size={20} /></button>
              <div className="min-w-0">
                <Breadcrumb items={[{ label: 'Münster Pulse', to: '/' }, ...bc]} />
                <h1 className="truncate text-2xl font-semibold tracking-tight">{bc.at(-1).label}</h1>
              </div>
              <div className="ml-auto flex flex-wrap items-center gap-2">
                <span className="hidden text-xs text-mute xl:inline">Demo data · {fmtDate(range.from)}–{fmtDate(range.to)}</span>
                <Button variant="outline" size="sm" onClick={() => setCmd(true)} className="gap-2 font-normal text-mute" aria-label="Open search">
                  <Search size={14} /><span className="hidden sm:inline">Search</span>
                  <kbd className="rounded border border-line bg-soft px-1.5 text-[10px] font-medium">{isMac ? '⌘K' : 'Ctrl K'}</kbd>
                </Button>
                {DATE_PAGES(pathname) && <DatePicker />}
                <Tip content={dark ? 'Light mode' : 'Dark mode'}>
                  <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => setDark(!dark)} aria-label="Toggle dark mode">{dark ? <Sun size={15} /> : <Moon size={15} />}</Button>
                </Tip>
              </div>
            </div>
          </header>
          <main className="max-w-[1440px] px-4 py-6 sm:px-8">
            <div key={pathname} className="animate-in fade-in-0 duration-150">
              <Suspense fallback={<PageSkeleton />}><Outlet /></Suspense>
            </div>
          </main>
        </div>
        <CommandPalette open={cmd} setOpen={setCmd} />
        <Toaster position="bottom-right" theme={dark ? 'dark' : 'light'} toastOptions={{ className: 'text-sm' }} />
      </div>
    </TooltipProvider>
  );
}
export { byDate };
