'use client';

import { Moon, Sun } from 'lucide-react';

function swapTheme(button: HTMLElement) {
  const root = document.documentElement;
  const theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
  const swap = () => {
    root.dataset.theme = theme;
    window.TibbApp?.setDark(theme === 'dark');
  };
  // The layout reads this cookie, so the choice is there on the next visit.
  document.cookie = `theme=${theme}; path=/; max-age=31536000; samesite=lax`;

  if (!document.startViewTransition) return swap();
  const box = button.getBoundingClientRect();
  const x = box.left + box.width / 2;
  const y = box.top + box.height / 2;
  root.style.setProperty('--x', `${x}px`);
  root.style.setProperty('--y', `${y}px`);
  root.style.setProperty('--r', `${Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))}px`);
  document.startViewTransition(swap);
}

export function ThemeButton() {
  return (
    <button
      type="button"
      title="White or black mode"
      onClick={(e) => swapTheme(e.currentTarget)}
      className="grid size-10 place-items-center rounded-lg text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 active:scale-90"
    >
      <Moon className="size-5 dark:hidden" />
      <Sun className="hidden size-5 dark:block" />
      <span className="sr-only">Switch between white and black mode</span>
    </button>
  );
}
