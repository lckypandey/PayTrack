import { useEffect, useMemo, useState } from 'react';
import { AppShell } from './components/AppShell';
import { AttendanceView } from './components/AttendanceView';
import { HomeView } from './components/HomeView';
import { KnowMoreView } from './components/KnowMoreView';
import { PFView } from './components/PFView';
import { SalaryView } from './components/SalaryView';
import { SettingsView } from './components/SettingsView';
import { TotalSalaryView } from './components/TotalSalaryView';
import type {
  AppSettings,
  AppTab,
  AttendanceLedger,
  AttendanceStatus,
  CompareScenario,
  MonthlyRecord,
  PeriodFilterMode,
  PFSettings,
  SalaryConfig,
  SubView,
  ThemeMode,
} from './types/payroll';
import {
  calculateMonthlySalary,
  createDefaultSalaryConfig,
  createSeedData,
  DEFAULT_SETTINGS,
} from './utils/payroll';
import { exportPayslipPDF } from './utils/pdfExport';

const STORAGE_KEY = 'paytrack_state_v1';

interface PersistedState {
  settings: AppSettings;
  monthlyRecords: Record<string, MonthlyRecord>;
  attendanceLedger: AttendanceLedger;
  compareScenarios: CompareScenario[];
  selectedMonthKey: string;
}

function loadInitialState(): PersistedState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      if (parsed.settings && parsed.monthlyRecords && parsed.attendanceLedger) {
        const seed = createSeedData();
        return {
          settings: {
            ...DEFAULT_SETTINGS,
            ...parsed.settings,
            pf: { ...DEFAULT_SETTINGS.pf, ...(parsed.settings.pf || {}) },
          },
          monthlyRecords: parsed.monthlyRecords,
          attendanceLedger: parsed.attendanceLedger,
          compareScenarios:
            Array.isArray(parsed.compareScenarios) && parsed.compareScenarios.length >= 2
              ? parsed.compareScenarios.slice(0, 3)
              : seed.compareScenarios,
          selectedMonthKey: parsed.selectedMonthKey || '2026-12',
        };
      }
    }
  } catch {
    // Fallback to clean seed data if storage is unavailable or corrupted
  }
  const seed = createSeedData();
  return {
    settings: DEFAULT_SETTINGS,
    monthlyRecords: seed.monthlyRecords,
    attendanceLedger: seed.attendanceLedger,
    compareScenarios: seed.compareScenarios,
    selectedMonthKey: '2026-12',
  };
}

export default function App() {
  const [state, setState] = useState<PersistedState>(() => loadInitialState());
  const [activeTab, setActiveTab] = useState<AppTab>('home');
  const [subView, setSubView] = useState<SubView>('none');
  const [knowMoreArticleId, setKnowMoreArticleId] = useState<string>('gross-salary');
  const [periodMode, setPeriodMode] = useState<PeriodFilterMode>('month');
  const [customStartMonth, setCustomStartMonth] = useState<string>('2026-07');
  const [customEndMonth, setCustomEndMonth] = useState<string>('2026-12');
  const [focusFeedback, setFocusFeedback] = useState<boolean>(false);
  const [toast, setToast] = useState<string | null>(null);
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );

  const showToast = (message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((curr) => (curr === message ? null : curr));
    }, 2600);
  };

  // Persist state to localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors in restricted frames
    }
  }, [state]);

  // Apply theme class (dark / warm / light) to <html> & theme-color meta
  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove('dark', 'warm');
    if (state.settings.theme === 'dark') {
      root.classList.add('dark');
    } else if (state.settings.theme === 'warm') {
      root.classList.add('warm');
    }
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute(
        'content',
        state.settings.theme === 'dark'
          ? '#060E16'
          : state.settings.theme === 'warm'
            ? '#F6F1E7'
            : '#F3F7F9',
      );
    }
  }, [state.settings.theme]);

  // Online / Offline connectivity indicator for PWA
  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  // Ensure selectedMonthKey always has a SalaryConfig record
  const activeSalaryConfig: SalaryConfig = useMemo(() => {
    const existing = state.monthlyRecords[state.selectedMonthKey];
    if (existing) return existing.salaryConfig;
    const latestKey = Object.keys(state.monthlyRecords).sort((a, b) => b.localeCompare(a))[0];
    return latestKey
      ? { ...state.monthlyRecords[latestKey].salaryConfig }
      : createDefaultSalaryConfig(48000);
  }, [state.monthlyRecords, state.selectedMonthKey]);

  const handleSelectMonthKey = (monthKey: string) => {
    setState((prev) => {
      if (prev.monthlyRecords[monthKey]) {
        return { ...prev, selectedMonthKey: monthKey };
      }
      const fallbackCfg =
        prev.monthlyRecords[prev.selectedMonthKey]?.salaryConfig || createDefaultSalaryConfig(48000);
      return {
        ...prev,
        selectedMonthKey: monthKey,
        monthlyRecords: {
          ...prev.monthlyRecords,
          [monthKey]: { monthKey, salaryConfig: { ...fallbackCfg } },
        },
      };
    });
  };

  const handleUpdateSalaryConfig = (nextConfig: SalaryConfig) => {
    setState((prev) => ({
      ...prev,
      monthlyRecords: {
        ...prev.monthlyRecords,
        [prev.selectedMonthKey]: {
          monthKey: prev.selectedMonthKey,
          salaryConfig: nextConfig,
        },
      },
    }));
  };

  const handleUpdateSettings = (nextSettings: AppSettings) => {
    setState((prev) => {
      // Sync defaultCalculationMethod into current month if changed
      const methodChanged =
        nextSettings.defaultCalculationMethod !== prev.settings.defaultCalculationMethod;
      const currRec = prev.monthlyRecords[prev.selectedMonthKey];
      const nextRecords =
        methodChanged && currRec
          ? {
              ...prev.monthlyRecords,
              [prev.selectedMonthKey]: {
                ...currRec,
                salaryConfig: {
                  ...currRec.salaryConfig,
                  calculationMethod: nextSettings.defaultCalculationMethod,
                },
              },
            }
          : prev.monthlyRecords;
      return {
        ...prev,
        settings: nextSettings,
        monthlyRecords: nextRecords,
      };
    });
  };

  const handleUpdatePFSettings = (nextPF: PFSettings) => {
    handleUpdateSettings({ ...state.settings, pf: nextPF });
  };

  const handleCycleTheme = () => {
    const order: ThemeMode[] = ['dark', 'warm', 'light'];
    const idx = order.indexOf(state.settings.theme);
    const nextTheme = order[(idx + 1) % order.length];
    handleUpdateSettings({ ...state.settings, theme: nextTheme });
  };

  const handleUpdateDayStatus = (
    monthKey: string,
    dateKey: string,
    status: AttendanceStatus | null,
  ) => {
    setState((prev) => {
      const monthMap = { ...(prev.attendanceLedger[monthKey] || {}) };
      if (status === null) {
        delete monthMap[dateKey];
      } else {
        monthMap[dateKey] = status;
      }
      return {
        ...prev,
        attendanceLedger: {
          ...prev.attendanceLedger,
          [monthKey]: monthMap,
        },
      };
    });
    showToast(status ? `Updated ${dateKey} → ${status.replace('_', ' ')}` : `Reset ${dateKey}`);
  };

  const handleBulkUpdateMonth = (monthKey: string, updates: Record<string, AttendanceStatus>) => {
    setState((prev) => ({
      ...prev,
      attendanceLedger: {
        ...prev.attendanceLedger,
        [monthKey]: updates,
      },
    }));
    showToast('Attendance updated for month');
  };

  const handleUpdateCompareScenarios = (next: CompareScenario[]) => {
    setState((prev) => ({ ...prev, compareScenarios: next.slice(0, 3) }));
  };

  const handleResetAllData = () => {
    const seed = createSeedData();
    const fresh: PersistedState = {
      settings: DEFAULT_SETTINGS,
      monthlyRecords: seed.monthlyRecords,
      attendanceLedger: seed.attendanceLedger,
      compareScenarios: seed.compareScenarios,
      selectedMonthKey: '2026-12',
    };
    setState(fresh);
    setPeriodMode('month');
    showToast('Demo payroll data restored');
  };

  const handleOpenKnowMore = (articleId: string) => {
    setKnowMoreArticleId(articleId);
    setSubView('know-more');
  };

  const handleExportPDF = () => {
    const calc = calculateMonthlySalary(
      state.selectedMonthKey,
      activeSalaryConfig,
      state.settings,
      state.attendanceLedger,
    );
    exportPayslipPDF(calc, activeSalaryConfig);
    showToast('PDF payslip downloaded');
  };

  return (
    <AppShell
      activeTab={activeTab}
      subView={subView}
      onSelectTab={(tab) => {
        setFocusFeedback(false);
        setActiveTab(tab);
      }}
      onOpenSubView={(view) => setSubView(view)}
      onJumpToFeedback={() => {
        setSubView('none');
        setActiveTab('settings');
        setFocusFeedback(true);
      }}
      onExportPDF={handleExportPDF}
      theme={state.settings.theme}
      onCycleTheme={handleCycleTheme}
      lang={state.settings.language}
    >
      {subView === 'know-more' ? (
        <KnowMoreView
          initialArticleId={knowMoreArticleId}
          lang={state.settings.language}
          onBack={() => setSubView('none')}
        />
      ) : subView === 'total-salary' ? (
        <TotalSalaryView
          currentMonthKey={state.selectedMonthKey}
          monthlyRecords={state.monthlyRecords}
          attendanceLedger={state.attendanceLedger}
          settings={state.settings}
          onBack={() => setSubView('none')}
        />
      ) : activeTab === 'home' ? (
        <HomeView
          selectedMonthKey={state.selectedMonthKey}
          onSelectMonthKey={handleSelectMonthKey}
          periodMode={periodMode}
          onChangePeriodMode={setPeriodMode}
          customStartMonth={customStartMonth}
          customEndMonth={customEndMonth}
          onChangeCustomRange={(s, e) => {
            setCustomStartMonth(s);
            setCustomEndMonth(e);
          }}
          monthlyRecords={state.monthlyRecords}
          attendanceLedger={state.attendanceLedger}
          settings={state.settings}
          onKnowMore={handleOpenKnowMore}
          onOpenTotalSalary={() => setSubView('total-salary')}
          onOpenSalaryTab={() => setActiveTab('salary')}
          onOpenAttendanceTab={() => setActiveTab('attendance')}
          onExportPDF={handleExportPDF}
        />
      ) : activeTab === 'salary' ? (
        <SalaryView
          monthKey={state.selectedMonthKey}
          config={activeSalaryConfig}
          onUpdateConfig={handleUpdateSalaryConfig}
          settings={state.settings}
          attendanceLedger={state.attendanceLedger}
          compareScenarios={state.compareScenarios}
          onUpdateCompareScenarios={handleUpdateCompareScenarios}
          onKnowMore={handleOpenKnowMore}
          onOpenTotalSalary={() => setSubView('total-salary')}
          onExportPDF={handleExportPDF}
        />
      ) : activeTab === 'attendance' ? (
        <AttendanceView
          monthKey={state.selectedMonthKey}
          onSelectMonthKey={handleSelectMonthKey}
          ledger={state.attendanceLedger}
          onUpdateDayStatus={handleUpdateDayStatus}
          onBulkUpdateMonth={handleBulkUpdateMonth}
          settings={state.settings}
          onOpenSettings={() => setActiveTab('settings')}
        />
      ) : activeTab === 'pf' ? (
        <PFView
          monthKey={state.selectedMonthKey}
          config={activeSalaryConfig}
          onUpdateConfig={handleUpdateSalaryConfig}
          settings={state.settings}
          onUpdatePFSettings={handleUpdatePFSettings}
          attendanceLedger={state.attendanceLedger}
          onKnowMore={handleOpenKnowMore}
        />
      ) : (
        <SettingsView
          settings={state.settings}
          onUpdateSettings={handleUpdateSettings}
          onResetAllData={handleResetAllData}
          focusFeedback={focusFeedback}
        />
      )}

      {/* Offline Banner */}
      {!isOnline && (
        <div
          role="status"
          className="fixed bottom-20 left-4 z-50 rounded-xl bg-amber-600 px-3.5 py-2 text-xs font-semibold text-white shadow-lg"
        >
          Offline Mode — Using cached local payroll data
        </div>
      )}

      {/* Lightweight Toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 right-4 z-50 rounded-xl border border-[var(--pt-accent)]/50 bg-[var(--pt-surface-elevated)] px-4 py-2.5 text-xs font-semibold text-[var(--pt-text)] shadow-2xl"
        >
          {toast}
        </div>
      )}
    </AppShell>
  );
}
