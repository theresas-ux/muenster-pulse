// shadcn/ui-style primitives (Radix + Tailwind), adapted to the Münster Pulse palette.
import { forwardRef } from 'react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { cva } from 'class-variance-authority';
import * as PopoverP from '@radix-ui/react-popover';
import * as TooltipP from '@radix-ui/react-tooltip';
import * as HoverCardP from '@radix-ui/react-hover-card';
import * as DialogP from '@radix-ui/react-dialog';
import * as TabsP from '@radix-ui/react-tabs';
import * as ToggleGroupP from '@radix-ui/react-toggle-group';
import * as SwitchP from '@radix-ui/react-switch';
import { Slot } from '@radix-ui/react-slot';
import { ChevronRight, X } from 'lucide-react';

export const cn = (...a) => twMerge(clsx(a));

// Button
const buttonV = cva('inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-medium transition-colors disabled:pointer-events-none disabled:opacity-50', {
  variants: {
    variant: {
      default: 'bg-navy text-white hover:bg-[#1A2D55] dark:bg-[#2A3D66] dark:hover:bg-[#34497A]',
      outline: 'border border-line bg-card text-ink hover:bg-soft',
      ghost: 'text-mute hover:bg-soft hover:text-ink',
    },
    size: { default: 'h-9 px-4', sm: 'h-8 px-3 text-[13px]', icon: 'h-9 w-9' },
  },
  defaultVariants: { variant: 'default', size: 'default' },
});
export const Button = forwardRef(({ className, variant, size, asChild, ...p }, ref) => {
  const C = asChild ? Slot : 'button';
  return <C ref={ref} className={cn(buttonV({ variant, size }), className)} {...p} />;
});

// Card
export const Card = forwardRef(({ className, ...p }, ref) => <section ref={ref} className={cn('rounded-card border border-line bg-card', className)} {...p} />);
export const CardHeader = ({ className, ...p }) => <header className={cn('flex items-start justify-between gap-4 px-6 pt-5 pb-3', className)} {...p} />;
export const CardTitle = ({ className, ...p }) => <h2 className={cn('text-sm font-medium text-mute', className)} {...p} />;
export const CardContent = ({ className, ...p }) => <div className={cn('px-6 pb-6', className)} {...p} />;

// Badge
const badgeV = cva('inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium whitespace-nowrap', {
  variants: {
    variant: {
      real: 'bg-[#E7F3F4] text-[#0B5F66] dark:bg-[#0E3B40] dark:text-[#8FD6DC]',
      sim: 'border border-dashed border-gray-400 text-mute',
      mixed: 'border border-line text-mute',
      high: 'bg-[#FDECEC] text-[#9B1C1C] dark:bg-[#3B1517] dark:text-[#F4A4A4]',
      medium: 'bg-[#FBF2DC] text-[#7A560F] dark:bg-[#3A2D0E] dark:text-[#F0CD7A]',
      low: 'bg-soft text-mute',
      up: 'bg-[#E8F6EC] text-[#15803D] dark:bg-[#0F2E1B] dark:text-[#7BD99A]',
      down: 'bg-[#FDECEC] text-[#B91C1C] dark:bg-[#3B1517] dark:text-[#F4A4A4]',
      outline: 'border border-line text-mute',
    },
  },
  defaultVariants: { variant: 'outline' },
});
export const Badge = ({ className, variant, ...p }) => <span className={cn(badgeV({ variant }), className)} {...p} />;
export const SourceBadge = ({ kind }) => <Badge variant={kind}>{kind === 'real' ? 'Real data' : kind === 'sim' ? 'Simulated' : 'Real + simulated'}</Badge>;

// Tooltip
export const TooltipProvider = TooltipP.Provider;
export const Tip = ({ content, children, side = 'top', delay = 150 }) => (
  <TooltipP.Root delayDuration={delay}>
    <TooltipP.Trigger asChild>{children}</TooltipP.Trigger>
    <TooltipP.Portal>
      <TooltipP.Content side={side} sideOffset={6} className="z-50 max-w-xs rounded-lg border border-line bg-card px-3 py-2 text-xs text-ink shadow-tip animate-in fade-in-0 zoom-in-95">
        {content}
      </TooltipP.Content>
    </TooltipP.Portal>
  </TooltipP.Root>
);

// HoverCard
export const HoverCard = ({ trigger, children, side = 'top' }) => (
  <HoverCardP.Root openDelay={80} closeDelay={80}>
    <HoverCardP.Trigger asChild>{trigger}</HoverCardP.Trigger>
    <HoverCardP.Portal>
      <HoverCardP.Content side={side} sideOffset={8} className="z-50 w-64 rounded-card border border-line bg-card p-4 text-sm text-ink shadow-tip animate-in fade-in-0 zoom-in-95">
        {children}
      </HoverCardP.Content>
    </HoverCardP.Portal>
  </HoverCardP.Root>
);

// Popover
export const Popover = PopoverP.Root;
export const PopoverTrigger = PopoverP.Trigger;
export const PopoverContent = ({ className, align = 'end', ...p }) => (
  <PopoverP.Portal>
    <PopoverP.Content align={align} sideOffset={8} className={cn('z-50 rounded-card border border-line bg-card text-ink shadow-tip outline-none animate-in fade-in-0 zoom-in-95', className)} {...p} />
  </PopoverP.Portal>
);

// Dialog / Sheet
export const Dialog = DialogP.Root;
export const DialogContent = ({ className, children, title, ...p }) => (
  <DialogP.Portal>
    <DialogP.Overlay className="fixed inset-0 z-50 bg-black/40 animate-in fade-in-0" />
    <DialogP.Content className={cn('fixed left-1/2 top-[15%] z-50 w-[92vw] max-w-lg -translate-x-1/2 rounded-card border border-line bg-card shadow-tip animate-in fade-in-0 zoom-in-95', className)} {...p}>
      <DialogP.Title className="sr-only">{title}</DialogP.Title>
      <DialogP.Description className="sr-only">{title}</DialogP.Description>
      {children}
    </DialogP.Content>
  </DialogP.Portal>
);
export const Sheet = DialogP.Root;
export const SheetContent = ({ className, children, title = 'Menu' }) => (
  <DialogP.Portal>
    <DialogP.Overlay className="fixed inset-0 z-50 bg-black/40 animate-in fade-in-0" />
    <DialogP.Content className={cn('fixed inset-y-0 left-0 z-50 w-72 bg-side shadow-xl animate-in slide-in-from-left duration-200', className)}>
      <DialogP.Title className="sr-only">{title}</DialogP.Title>
      <DialogP.Description className="sr-only">{title}</DialogP.Description>
      <DialogP.Close className="absolute right-3 top-4 text-white/80 hover:text-white" aria-label="Close menu"><X size={20} /></DialogP.Close>
      {children}
    </DialogP.Content>
  </DialogP.Portal>
);

// Tabs
export const Tabs = TabsP.Root;
export const TabsList = ({ className, ...p }) => <TabsP.List className={cn('inline-flex h-9 items-center rounded-lg bg-soft p-1', className)} {...p} />;
export const TabsTrigger = ({ className, ...p }) => <TabsP.Trigger className={cn('inline-flex h-7 items-center rounded-md px-3 text-[13px] font-medium text-mute transition-all data-[state=active]:bg-card data-[state=active]:text-ink data-[state=active]:shadow-sm', className)} {...p} />;
export const TabsContent = TabsP.Content;

// Toggle group (chips)
export const ToggleGroup = ({ className, ...p }) => <ToggleGroupP.Root className={cn('flex flex-wrap gap-2', className)} {...p} />;
export const ToggleChip = ({ className, color, children, ...p }) => (
  <ToggleGroupP.Item className={cn('group inline-flex h-7 items-center gap-1.5 rounded-full border border-line bg-card px-3 text-xs font-medium text-mute transition-colors hover:text-ink data-[state=on]:border-transparent data-[state=on]:bg-soft data-[state=on]:text-ink', className)} {...p}>
    <span className="h-2 w-2 rounded-full opacity-40 group-data-[state=on]:opacity-100" style={{ background: color }} />
    {children}
  </ToggleGroupP.Item>
);

// Switch
export const Switch = ({ className, ...p }) => (
  <SwitchP.Root className={cn('peer inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent bg-line transition-colors data-[state=checked]:bg-men', className)} {...p}>
    <SwitchP.Thumb className="block h-4 w-4 rounded-full bg-white shadow transition-transform data-[state=checked]:translate-x-4 data-[state=unchecked]:translate-x-0" />
  </SwitchP.Root>
);

// Skeleton
export const Skeleton = ({ className }) => <div className={cn('animate-pulse rounded-md bg-soft', className)} />;

// Table
export const Table = ({ className, ...p }) => <div className="overflow-x-auto"><table className={cn('w-full text-sm', className)} {...p} /></div>;
export const TH = ({ className, right, ...p }) => <th className={cn('h-10 px-3 text-xs font-medium text-mute border-b border-line whitespace-nowrap', right ? 'text-right' : 'text-left', className)} {...p} />;
export const TD = ({ className, right, ...p }) => <td className={cn('px-3 py-2.5 border-b border-line/70', right && 'text-right tnum', className)} {...p} />;

// Breadcrumb
export const Breadcrumb = ({ items }) => (
  <nav aria-label="Breadcrumb" className="flex items-center gap-1 text-xs text-mute">
    {items.map((it, i) => (
      <span key={i} className="flex items-center gap-1">
        {i > 0 && <ChevronRight size={12} />}
        {it.to && i < items.length - 1 ? <a href={`#${it.to}`} className="hover:text-ink">{it.label}</a> : <span className={i === items.length - 1 ? 'text-ink' : ''}>{it.label}</span>}
      </span>
    ))}
  </nav>
);
