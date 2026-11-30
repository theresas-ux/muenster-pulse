// Calendar-based pickers (no dropdowns) and the inline search field.
import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { DayPicker } from 'react-day-picker';
import 'react-day-picker/style.css';
import { toast } from 'sonner';
import { dates, gaps, range, fmtDate, addDays, byDate, channels } from '../lib/data';
import { Popover, PopoverTrigger, PopoverContent, cn } from './ui';

export const toD = (s) => new Date(s + 'T00:00:00');
export const toS = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const mondayOf = (s) => addDays(s, -((toD(s).getDay() + 6) % 7));
const DISABLED = [{ before: toD(range.from) }, { after: toD(range.to) }, ...gaps.map(toD)];

export const triggerLight = 'inline-flex h-9 items-center gap-2 whitespace-nowrap rounded-md border border-line bg-card px-3 text-sm text-ink tnum hover:border-ink transition-colors';

/**
 * mode: 'day' | 'week' | 'range'
 * value: day -> 'YYYY-MM-DD'; week -> monday 'YYYY-MM-DD'; range -> { from, to }
 */
export function CalendarPicker({ mode = 'day', value, onChange, label, presets, footer, className, align = 'start', ariaLabel }) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(undefined);
  const [hover, setHover] = useState(null);
  const close = () => { setOpen(false); setDraft(undefined); };
  const text = label ?? (mode === 'day' ? fmtDate(value, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })
    : mode === 'week' ? `Week of ${fmtDate(value, { day: 'numeric', month: 'short', year: 'numeric' })}`
      : value.from === value.to ? fmtDate(value.to, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) : `${fmtDate(value.from, { day: 'numeric', month: 'short' })} – ${fmtDate(value.to)}`);

  let selected, dpMode = 'single', modifiers = {}, modifiersClassNames = {};
  if (mode === 'day') selected = toD(value);
  if (mode === 'range') { dpMode = 'range'; selected = draft ?? { from: toD(value.from), to: toD(value.to) }; }
  if (mode === 'week') {
    dpMode = 'range'; selected = { from: toD(value), to: toD(addDays(value, 6)) };
    if (hover) { modifiers = { hoverWeek: { from: toD(mondayOf(hover)), to: toD(addDays(mondayOf(hover), 6)) } }; modifiersClassNames = { hoverWeek: 'mp-hover-week' }; }
  }
  const defaultMonth = toD(mode === 'range' ? value.to : value);

  return (
    <Popover open={open} onOpenChange={(o) => (o ? setOpen(true) : close())}>
      <PopoverTrigger asChild>
        <button type="button" className={className ?? triggerLight} aria-label={ariaLabel ?? 'Choose date'}>{text}</button>
      </PopoverTrigger>
      <PopoverContent align={align} className="flex flex-col sm:flex-row">
        {presets && (
          <div className="flex flex-wrap gap-1 border-b border-line p-2 sm:w-40 sm:flex-col sm:border-b-0 sm:border-r">
            {presets.map((p) => {
              const [a, b] = p.range(), on = mode === 'range' && value.from === a && value.to === b;
              return <button key={p.id} type="button" onClick={() => { onChange({ from: a, to: b }); close(); }}
                className={cn('rounded px-3 py-1.5 text-left text-[13px] hover:bg-soft', on ? 'bg-soft text-ink' : 'text-mute')}>{p.label}</button>;
            })}
          </div>
        )}
        <div className="p-3">
          <DayPicker mode={dpMode} numberOfMonths={1} weekStartsOn={1} showWeekNumber={mode === 'week'}
            defaultMonth={defaultMonth} startMonth={toD(range.from)} endMonth={toD(range.to)}
            selected={selected} disabled={DISABLED} modifiers={modifiers} modifiersClassNames={modifiersClassNames}
            onDayMouseEnter={mode === 'week' ? (d) => setHover(toS(d)) : undefined}
            onDayMouseLeave={mode === 'week' ? () => setHover(null) : undefined}
            onSelect={(_, picked) => {
              const p = toS(picked);
              if (mode === 'day') { onChange(p); close(); return; }
              if (mode === 'week') { onChange(mondayOf(p)); close(); return; }
              if (!draft) { setDraft({ from: picked, to: undefined }); return; }
              const a = toS(draft.from);
              onChange(a <= p ? { from: a, to: p } : { from: p, to: a }); close();
            }}
            className="mp-calendar" />
          <p className="max-w-[260px] px-1 text-[11px] text-mute">
            {mode === 'week' ? 'Click any day to select its week (Monday to Sunday).' : mode === 'range' ? (draft ? 'Now click the last day of the period, or the same day again for a single day.' : 'Click the first day of the period.') : 'Only days with real footfall data can be selected.'}
          </p>
          {footer}
        </div>
      </PopoverContent>
    </Popover>
  );
}

// ---------------------------------------------------------------------------- inline search with ghost completion
const PAGES = [
  ['Overview', '/overview'], ['Channels', '/channels'], ['Insights', '/insights'], ['Compare', '/compare'], ['Forecast', '/forecast'],
  ['Recommendations', '/recommendations'], ['Report', '/report'], ['Weekly report', '/report'], ['Monthly report', '/report'],
  ['Data sources & methodology', '/methodology'], ['Methodology', '/methodology'], ['Start page', '/'],
];
const SUGGESTIONS = ['Insights', 'Instagram', '20 Dec 2025', 'Forecast', 'Google Trends', 'Recommendations'];

export function SearchField({ onPickDate, inputRef: extRef, className, dark }) {
  const nav = useNavigate();
  const [q, setQ] = useState('');
  const [focus, setFocus] = useState(false);
  const [hint, setHint] = useState(0);
  const ref = useRef(null);
  const inputRef = extRef ?? ref;
  useEffect(() => { if (!focus || q) return; const t = setInterval(() => setHint((h) => (h + 1) % SUGGESTIONS.length), 1800); return () => clearInterval(t); }, [focus, q]);

  const items = useMemo(() => [
    ...PAGES.map(([label, to]) => ({ label, go: () => nav(to) })),
    ...[{ id: 'trends', label: 'Google Trends' }, ...channels].map((c) => ({ label: c.label, go: () => nav(`/channels/${c.id}`) })),
    ...dates.map((d) => ({ label: fmtDate(d, { day: 'numeric', month: 'short', year: 'numeric' }), go: () => { onPickDate?.(d); nav('/overview'); toast(`Showing ${fmtDate(d, { weekday: 'long', day: 'numeric', month: 'long' })}`); } })),
    ...dates.map((d) => ({ label: d, go: () => { onPickDate?.(d); nav('/overview'); } })),
  ], [nav, onPickDate]);

  const t = q.trim().toLowerCase();
  const prefix = t ? items.find((i) => i.label.toLowerCase().startsWith(t)) : null;
  const word = !prefix && t ? items.find((i) => i.label.toLowerCase().split(/[\s&/]+/).some((w) => w.startsWith(t))) : null;
  const match = prefix || word;
  const ghost = prefix ? prefix.label.slice(q.trimStart().length) : word ? `  →  ${word.label}` : '';
  const accept = () => { if (!match) { if (t) toast('No match', { description: 'Try a page, a channel or a date like "20 Dec".' }); return; } match.go(); setQ(''); inputRef.current?.blur(); };

  return (
    <div className={cn('relative', className)}>
      <span aria-hidden className={cn('pointer-events-none absolute inset-0 flex items-center overflow-hidden whitespace-pre px-3 text-sm', dark ? 'text-white/45' : 'text-mute/60')}>
        {q ? <><span className="invisible">{q}</span>{ghost}</> : focus ? `Try: ${SUGGESTIONS[hint]}` : ''}
      </span>
      <input ref={inputRef} value={q} onChange={(e) => setQ(e.target.value)} onFocus={() => setFocus(true)} onBlur={() => setFocus(false)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') { e.preventDefault(); accept(); }
          if ((e.key === 'Tab' || e.key === 'ArrowRight') && prefix && ghost && e.currentTarget.selectionStart === q.length) { e.preventDefault(); setQ(prefix.label); }
          if (e.key === 'Escape') { setQ(''); e.currentTarget.blur(); }
        }}
        placeholder={focus ? '' : 'Search'} aria-label="Search pages, channels or dates" autoComplete="off" spellCheck={false}
        className={cn('h-9 w-full rounded-md bg-transparent px-3 text-sm outline-none', dark ? 'bg-[rgba(24,24,24,0.5)] text-[#FDFDFD] placeholder:text-white/80 backdrop-blur-md focus:bg-[rgba(24,24,24,0.7)]' : 'border border-line text-ink placeholder:text-mute focus:border-ink')} />
    </div>
  );
}
