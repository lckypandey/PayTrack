import React, { useState } from 'react';
import {
  BookOpen,
  Calculator,
  CalendarDays,
  Download,
  FileText,
  Home,
  Menu,
  MessageSquarePlus,
  Settings,
  Shield,
  Wallet,
  X,
} from 'lucide-react';
import type { AppTab, Language, SubView, ThemeMode } from '../types/payroll';
import { t } from '../utils/i18n';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface AppShellProps {
  activeTab: AppTab;
  subView: SubView;
  onSelectTab: (tab: AppTab) => void;
  onOpenSubView: (view: SubView) => void;
  onJumpToFeedback: () => void;
  onExportPDF: () => void;
  theme: ThemeMode;
  onCycleTheme: () => void;
  lang: Language;
  children: React.ReactNode;
}

export const AppShell: React.FC<AppShellProps> = ({
  activeTab,
  subView,
  onSelectTab,
  onOpenSubView,
  onJumpToFeedback,
  onExportPDF,
  theme,
  onCycleTheme,
  lang,
  children,
}) => {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();

  const themeLabel =
    theme === 'dark'
      ? t(lang, 'darkMode')
      : theme === 'warm'
        ? t(lang, 'warmMode')
        : t(lang, 'lightMode');

  const navItems: Array<{ id: AppTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'home', label: t(lang, 'navHome'), icon: Home },
    { id: 'salary', label: t(lang, 'navSalary'), icon: Wallet },
    { id: 'attendance', label: t(lang, 'navAttendance'), icon: CalendarDays },
    { id: 'pf', label: t(lang, 'navPF'), icon: Shield },
    { id: 'settings', label: t(lang, 'navSettings'), icon: Settings },
  ];

  return (
    <div className="min-h-dvh pb-24 lg:pb-24">
      {/* Top Header Bar matching PayTrack reference */}
      <header className="sticky top-0 z-30 border-b border-[var(--pt-border)]/70 bg-[var(--pt-nav-bg)] backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          {/* Brand Logo */}
          <button
            type="button"
            onClick={() => {
              onOpenSubView('none');
              onSelectTab('home');
            }}
            className="flex shrink-0 items-center gap-2.5 text-left focus-visible:outline-2 focus-visible:outline-[var(--pt-accent)]"
          >
            <svg width="28" height="28" viewBox="0 0 36 36" fill="none" aria-hidden="true">
              <path
                d="M7 5h12.5C25.3 5 29.5 8.8 29.5 14.3S25.3 23.6 19.5 23.6H14V31a3 3 0 0 1-3 3h-1a3 3 0 0 1-3-3V5zm7 6v6.6h5.2c2.3 0 3.8-1.3 3.8-3.3s-1.5-3.3-3.8-3.3H14z"
                fill="#00E599"
              />
            </svg>
            <span className="font-display text-lg font-bold tracking-tight text-[var(--pt-text)] whitespace-nowrap shrink-0">
              {t(lang, 'appName')}
            </span>
          </button>

          {/* Desktop Quick Nav Links (5 core tabs) */}
          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-1 lg:flex"
          >
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = subView === 'none' && activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onOpenSubView('none');
                    onSelectTab(item.id);
                  }}
                  className={`flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'bg-[var(--pt-accent-soft)] text-[var(--pt-accent)]'
                      : 'text-[var(--pt-text-muted)] hover:bg-[var(--pt-surface-soft)] hover:text-[var(--pt-text)]'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Right controls: Theme Toggle + Hamburger Menu */}
          <div className="flex shrink-0 items-center gap-2.5">
            <button
              type="button"
              onClick={onCycleTheme}
              aria-label={`Switch theme (current: ${themeLabel})`}
              className="flex h-9 items-center gap-2 rounded-xl border border-[var(--pt-border-strong)] bg-[var(--pt-surface)] px-3 text-xs font-semibold text-[var(--pt-text)] transition-colors hover:border-[var(--pt-accent)] whitespace-nowrap shrink-0"
            >
              <span
                aria-hidden="true"
                className="relative inline-flex h-4 w-4 items-center justify-center overflow-hidden rounded-full border border-[var(--pt-text)]"
              >
                <span className="absolute left-0 top-0 h-full w-1/2 bg-[var(--pt-text)]" />
              </span>
              <span>{themeLabel}</span>
            </button>

            <span aria-hidden="true" className="h-5 w-px bg-[var(--pt-border)]" />

            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open menu"
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-[var(--pt-text)] transition-colors hover:bg-[var(--pt-surface-soft)]"
            >
              <Menu className="h-5 w-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-6xl px-4 pt-4 sm:px-6">{children}</main>

      {/* Slide-over Navigation Drawer */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-xs"
          onClick={() => setDrawerOpen(false)}
        >
          <aside
            aria-label="Menu drawer"
            onClick={(e) => e.stopPropagation()}
            className="flex h-full w-72 max-w-[85vw] flex-col border-l border-[var(--pt-border)] bg-[var(--pt-surface)] p-5 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[var(--pt-border)] pb-4">
              <div>
                <p className="font-display text-base font-bold text-[var(--pt-text)]">
                  {t(lang, 'appName')}
                </p>
                <p className="text-xs text-[var(--pt-text-muted)]">{t(lang, 'appTagline')}</p>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close menu"
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-[var(--pt-text-muted)] hover:bg-[var(--pt-surface-soft)] hover:text-[var(--pt-text)]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 flex flex-1 flex-col gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setDrawerOpen(false);
                  onOpenSubView('total-salary');
                }}
                className="flex items-center gap-3 rounded-xl px-3.5 py-3 text-left text-sm font-medium text-[var(--pt-text)] transition-colors hover:bg-[var(--pt-surface-soft)]"
              >
                <Calculator className="h-4 w-4 text-[var(--pt-accent)]" />
                <span>{t(lang, 'totalSalary')}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setDrawerOpen(false);
                  onOpenSubView('know-more');
                }}
                className="flex items-center gap-3 rounded-xl px-3.5 py-3 text-left text-sm font-medium text-[var(--pt-text)] transition-colors hover:bg-[var(--pt-surface-soft)]"
              >
                <BookOpen className="h-4 w-4 text-[var(--pt-blue)]" />
                <span>{t(lang, 'knowMoreTitle')}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setDrawerOpen(false);
                  onExportPDF();
                }}
                className="flex items-center gap-3 rounded-xl px-3.5 py-3 text-left text-sm font-medium text-[var(--pt-text)] transition-colors hover:bg-[var(--pt-surface-soft)]"
              >
                <FileText className="h-4 w-4 text-[var(--pt-orange)]" />
                <span>{t(lang, 'exportPdf')}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setDrawerOpen(false);
                  onJumpToFeedback();
                }}
                className="flex items-center gap-3 rounded-xl px-3.5 py-3 text-left text-sm font-medium text-[var(--pt-text)] transition-colors hover:bg-[var(--pt-surface-soft)]"
              >
                <MessageSquarePlus className="h-4 w-4 text-[var(--pt-accent)]" />
                <span>{t(lang, 'suggestionsFeedback')}</span>
              </button>

              {!isInstalled && (isInstallable || isIOS) && (
                <button
                  type="button"
                  onClick={() => {
                    if (isInstallable) {
                      install();
                    } else if (isIOS) {
                      setShowIOSGuide(true);
                    }
                    setDrawerOpen(false);
                  }}
                  className="mt-2 flex items-center gap-3 rounded-xl bg-[var(--pt-accent)] px-3.5 py-3 text-left text-sm font-semibold text-[#041811]"
                >
                  <Download className="h-4 w-4" />
                  <span>{isIOS ? 'Install on iOS' : 'Install PayTrack App'}</span>
                </button>
              )}
            </div>

            <div className="border-t border-[var(--pt-border)] pt-3 text-xs text-[var(--pt-text-muted)]">
              Local-first payroll storage · INR (₹)
            </div>
          </aside>
        </div>
      )}

      {/* iOS Install Guide Dialog */}
      {showIOSGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          onClick={() => setShowIOSGuide(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-2xl border border-[var(--pt-border)] bg-[var(--pt-surface)] p-5 shadow-2xl"
          >
            <h3 className="text-base font-bold text-[var(--pt-text)]">Install PayTrack on iOS</h3>
            <p className="mt-2 text-sm text-[var(--pt-text-muted)]">
              1. Tap the <strong>Share</strong> icon in Safari.<br />
              2. Scroll down and select <strong>Add to Home Screen</strong>.
            </p>
            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="mt-4 w-full rounded-xl bg-[var(--pt-accent)] py-2.5 text-sm font-semibold text-[#041811]"
            >
              Got it
            </button>
          </div>
        </div>
      )}

      {/* Fixed Bottom Navigation Bar (exact match to PayTrack reference) */}
      <nav
        aria-label="Bottom navigation"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-[var(--pt-border)] bg-[var(--pt-nav-bg)] backdrop-blur-md lg:hidden"
      >
        <div className="mx-auto grid h-[68px] max-w-lg grid-cols-5 items-center px-2">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = subView === 'none' && activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onOpenSubView('none');
                  onSelectTab(item.id);
                }}
                aria-current={isActive ? 'page' : undefined}
                className={`relative flex h-full flex-col items-center justify-center gap-1 transition-colors ${
                  isActive
                    ? 'text-[var(--pt-accent)]'
                    : 'text-[var(--pt-text-muted)] hover:text-[var(--pt-text)]'
                }`}
              >
                <Icon
                  className={`h-[22px] w-[22px] ${
                    isActive ? 'stroke-[2.4]' : 'stroke-[1.8]'
                  }`}
                />
                <span className="text-[11px] font-semibold tracking-tight whitespace-nowrap">
                  {item.label}
                </span>
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-0 h-[3px] w-12 rounded-t-full bg-[var(--pt-accent)] shadow-[0_0_10px_rgba(0,229,153,0.75)]"
                  />
                )}
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
};
