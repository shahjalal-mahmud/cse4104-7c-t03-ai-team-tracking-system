import { useEffect, useRef, useState } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar.jsx';

export default function AppShell() {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButtonRef = useRef(null);
  const contentRef = useRef(null);
  const mainRef = useRef(null);

  // While the mobile drawer is open: lock scroll, disable the page behind it,
  // close on Escape or when the screen grows to desktop size.
  useEffect(() => {
    if (!menuOpen) return undefined;

    const content = contentRef.current;
    const menuButton = menuButtonRef.current;
    const desktop = window.matchMedia('(min-width: 768px)');
    const previousOverflow = document.body.style.overflow;

    const onKey = (e) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    const onResize = (e) => {
      if (e.matches) setMenuOpen(false);
    };

    document.body.style.overflow = 'hidden';
    content?.setAttribute('inert', '');
    document.addEventListener('keydown', onKey);
    desktop.addEventListener('change', onResize);

    return () => {
      document.body.style.overflow = previousOverflow;
      content?.removeAttribute('inert');
      document.removeEventListener('keydown', onKey);
      desktop.removeEventListener('change', onResize);
      menuButton?.focus();
    };
  }, [menuOpen]);

  return (
    <div className="flex min-h-screen bg-slate-100 text-slate-900">
      <a
        href="#main-content"
        onClick={(e) => {
          e.preventDefault();
          mainRef.current?.focus();
        }}
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3
                   focus:z-50 focus:rounded-lg focus:border focus:border-slate-300
                   focus:bg-white focus:px-4 focus:py-2.5 focus:text-sm
                   focus:font-medium focus:text-slate-900 focus:shadow-lg"
      >
        Skip to main content
      </a>

      <Sidebar open={menuOpen} onClose={() => setMenuOpen(false)} />

      <div ref={contentRef} className="flex min-w-0 flex-1 flex-col">
        {/* Phones only: a slim bar to open the sidebar */}
        <div className="sticky top-0 z-20 flex h-14 items-center gap-2 border-b
                        border-slate-200 bg-white/90 px-3 backdrop-blur md:hidden">
          <button
            ref={menuButtonRef}
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-label="Open menu"
            aria-expanded={menuOpen}
            aria-controls="app-sidebar"
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl
                       text-[#0B1F3A] transition hover:bg-slate-100 active:scale-95
                       focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
              strokeLinecap="round" className="h-5 w-5" aria-hidden="true">
              <path d="M4 7h16M4 12h10M4 17h16" />
            </svg>
          </button>
          <span className="text-base font-semibold tracking-tight text-[#0B1F3A]">
            CourseLens
          </span>
        </div>

        <main
          id="main-content"
          ref={mainRef}
          tabIndex={-1}
          className="flex-1 outline-none"
        >
          <div className="mx-auto w-full max-w-6xl px-4 py-6 md:px-8 md:py-8">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}