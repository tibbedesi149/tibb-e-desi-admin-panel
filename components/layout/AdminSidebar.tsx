'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  BookOpen, ExternalLink, LayoutDashboard, LogOut, Mail, Menu, MessageSquare, Package, Settings,
  ShoppingCart, Tag, TicketPercent, Users, X, type LucideIcon,
} from 'lucide-react';
import { logout } from '@/app/actions/auth';
import { LogoMark } from '@/components/Logo';
import { TopBar } from '@/components/layout/TopBar';
import { ThemeButton } from '@/components/ThemeButton';

type Item = { href: string; label: string; icon: LucideIcon };

const DAILY: Item[] = [
  { href: '/', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/orders', label: 'Orders', icon: ShoppingCart },
  { href: '/customers', label: 'Customers', icon: Users },
  { href: '/inquiries', label: 'Messages', icon: MessageSquare },
];
const GROUPS: { title: string; items: Item[] }[] = [
  {
    title: 'Selling',
    items: [
      { href: '/products', label: 'Products and stock', icon: Package },
      { href: '/labels', label: 'Labels', icon: Tag },
      { href: '/coupons', label: 'Coupons', icon: TicketPercent },
    ],
  },
  {
    title: 'Website',
    items: [
      { href: '/journal', label: 'Journal', icon: BookOpen },
      { href: '/subscribers', label: 'Subscribers', icon: Mail },
      { href: '/settings', label: 'Store settings', icon: Settings },
    ],
  },
];

export function AdminSidebar({ site, counts }: { site: string | null; counts: Record<string, number> }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const isActive = (href: string) => (href === '/' ? pathname === '/' : pathname.startsWith(href));

  const row = ({ href, label, icon: Icon }: Item) => (
    <Link
      key={href}
      href={href}
      // Loads the page before it is clicked.
      prefetch
      onClick={() => setOpen(false)}
      aria-current={isActive(href) ? 'page' : undefined}
      className="group flex min-h-11 items-center relative gap-3 rounded-lg px-3 text-slate-600 transition-colors before:absolute before:inset-y-2 before:left-0 before:w-1 before:origin-center before:scale-y-0 before:rounded-full before:bg-emerald-600 before:transition-transform hover:bg-slate-100 hover:text-slate-900 aria-[current=page]:bg-emerald-50 aria-[current=page]:font-semibold aria-[current=page]:text-emerald-700 aria-[current=page]:before:scale-y-100"
    >
      <Icon className="size-[18px] shrink-0" /> {label}
      {counts[href] > 0 && (
        <span className="ml-auto min-w-6 rounded-full bg-haldi px-1.5 text-center text-sm font-bold tabular-nums text-velvet">
          {counts[href]}<span className="sr-only"> waiting</span>
        </span>
      )}
    </Link>
  );

  const page = [...DAILY, ...GROUPS.flatMap((g) => g.items)].find((i) => isActive(i.href))?.label ?? 'Dashboard';

  return (
    <>
      <aside className="bar sticky top-0 z-40 border-b border-slate-200 lg:fixed lg:inset-y-0 lg:left-0 lg:flex lg:w-64 lg:flex-col lg:border-b-0 lg:border-r print:hidden">
        <div className="flex h-16 shrink-0 items-center justify-between px-5 lg:h-24">
          <Link href="/" onClick={() => setOpen(false)} className="flex items-center gap-3">
            <LogoMark className="h-10 w-auto text-haldi lg:h-12" />
            <span className="text-xl font-bold tracking-tight [word-spacing:0.12em]">Tibb-e-Desi</span>
          </Link>
          <div className="lg:hidden"><ThemeButton /></div>
        </div>
        <div
          id="menu"
          className={`${open ? 'flex' : 'hidden'} h-[calc(100dvh-4rem)] flex-1 flex-col justify-between overflow-y-auto px-3 pb-24 lg:flex lg:h-auto lg:pb-4`}
        >
          <nav aria-label="Main">
            <div className="hidden lg:block">
              <p className="eyebrow mb-2 px-3">Every day</p>
              {DAILY.map(row)}
            </div>
            {GROUPS.map((g) => (
              <div key={g.title} className="mt-6">
                <p className="eyebrow mb-2 px-3">{g.title}</p>
                {g.items.map(row)}
              </div>
            ))}
          </nav>
          <div className="mt-6 border-t border-slate-200 pt-3">
            {site && (
              <a href={site} target="_blank" rel="noopener noreferrer" className="flex min-h-11 items-center gap-3 rounded-lg px-3 text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900">
                <ExternalLink className="size-[18px]" /> Open website
              </a>
            )}
            <form action={logout}>
              <button className="flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900">
                <LogOut className="size-[18px]" /> Sign out
              </button>
            </form>
          </div>
        </div>
      </aside>
      <TopBar page={page} site={site} messages={counts['/inquiries'] ?? 0} />

      {/* On a phone the daily pages stay within reach of the thumb. */}
      <nav
        aria-label="Quick links"
        className="fixed inset-x-0 bottom-0 z-50 grid grid-cols-5 bar border-t border-slate-200 pb-[env(safe-area-inset-bottom)] lg:hidden print:hidden"
      >
        {DAILY.map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            onClick={() => setOpen(false)}
            aria-current={!open && isActive(href) ? 'page' : undefined}
            className="relative flex h-16 flex-col items-center justify-center gap-1 text-[13px] text-slate-500 aria-[current=page]:font-bold aria-[current=page]:text-emerald-700"
          >
            <Icon className="size-5" />
            {label === 'Dashboard' ? 'Home' : label}
            {counts[href] > 0 && (
              <span className="absolute left-1/2 top-1.5 ml-1.5 min-w-5 rounded-full bg-haldi px-1 text-center text-xs font-bold leading-5 text-velvet">
                {counts[href]}<span className="sr-only"> waiting</span>
              </span>
            )}
          </Link>
        ))}
        <button
          type="button"
          aria-expanded={open}
          aria-controls="menu"
          onClick={() => setOpen(!open)}
          className="flex h-16 flex-col items-center justify-center gap-1 text-[13px] text-slate-500 aria-expanded:font-bold aria-expanded:text-emerald-700"
        >
          {open ? <X className="size-5" /> : <Menu className="size-5" />} More
        </button>
      </nav>
    </>
  );
}
