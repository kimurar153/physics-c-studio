import { Suspense, useState } from 'react';
import { applyTheme, loadTheme, nextTheme, saveTheme, themeStorage, type Theme } from './theme';
import { Link, NavLink, Outlet } from 'react-router';

const navItems = [
  { to: '/', label: 'Home', end: true },
  { to: '/board', label: 'Board', end: false },
  { to: '/study', label: 'Study', end: false },
  { to: '/practice', label: 'Practice', end: false },
];

const THEME_LABEL: Record<Theme, string> = { system: 'Auto', light: 'Light', dark: 'Dark' };

/** Cycles Auto (follow the system), Light, and Dark, and remembers the choice. */
function ThemeButton() {
  const [theme, setTheme] = useState<Theme>(() => loadTheme(themeStorage()));
  const change = () => {
    const t = nextTheme(theme);
    setTheme(t);
    saveTheme(themeStorage(), t);
    applyTheme(t);
  };
  return (
    <button
      type="button"
      onClick={change}
      className="ml-auto rounded border border-slate-300 px-2.5 py-1 text-sm text-slate-600 hover:bg-slate-100"
      aria-label={`Theme: ${THEME_LABEL[theme]}. Change theme`}
      data-testid="theme-button"
    >
      Theme: {THEME_LABEL[theme]}
    </button>
  );
}

function NavBar() {
  return (
    <header className="border-b border-slate-200 bg-white">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:rounded focus:bg-white focus:px-3 focus:py-1">
        Skip to content
      </a>
      <nav className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
        <Link to="/" className="font-semibold tracking-tight">
          Physics C Studio
        </Link>
        <ul className="flex gap-1">
          {navItems.map((item) => (
            <li key={item.to}>
              <NavLink
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `rounded px-3 py-1.5 text-sm ${
                    isActive ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
                  }`
                }
              >
                {item.label}
              </NavLink>
            </li>
          ))}
        </ul>
        <ThemeButton />
      </nav>
    </header>
  );
}

export function HomePage() {
  return (
    <section className="space-y-3">
      <h1 className="text-2xl font-semibold">Physics C Studio</h1>
      <p className="text-slate-600">
        Study AP Physics C Mechanics and E&amp;M with an interactive circuit board at the core.
      </p>
      <div className="flex gap-3">
        <Link to="/board" className="rounded bg-slate-900 px-4 py-2 text-sm text-white">
          Open the circuit board
        </Link>
        <Link to="/study" className="rounded border border-slate-300 px-4 py-2 text-sm">
          Go to the study hub
        </Link>
      </div>
    </section>
  );
}

export function NotFoundPage() {
  return (
    <section className="space-y-2">
      <h1 className="text-xl font-semibold">Page not found</h1>
      <Link to="/" className="text-sm text-blue-700 underline">
        Back to home
      </Link>
    </section>
  );
}

export default function App() {
  return (
    <div className="min-h-screen">
      <NavBar />
      <main id="main" className="mx-auto max-w-6xl px-4 py-6">
        <Suspense fallback={<p className="text-sm text-slate-500">Loading…</p>}>
          <Outlet />
        </Suspense>
      </main>
    </div>
  );
}
