import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  Calculator,
  Calendar,
  CalendarCheck2,
  ChevronDown,
  ChevronRight,
  FileDown,
  History,
  ShieldCheck,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-react';
import type {
  AppSettings,
  AttendanceLedger,
  MonthlyRecord,
  PeriodFilterMode,
  SalaryCalculationResult,
} from '../types/payroll';
import { t } from '../utils/i18n';
import {
  aggregatePeriodResults,
  calculateMonthlySalary,
  formatINR,
  getMonthLabel,
} from '../utils/payroll';
import { HeroGraphic } from './HeroGraphic';
import { InfoButton } from './InfoTooltip';
import { AttendanceDonutChart, SalaryOverviewChart } from './PayrollCharts';

interface HomeViewProps {
  selectedMonthKey: string;
  onSelectMonthKey: (key: string) => void;
  periodMode: PeriodFilterMode;
  onChangePeriodMode: (mode: PeriodFilterMode) => void;
  customStartMonth: string;
  customEndMonth: string;
  onChangeCustomRange: (start: string, end: string) => void;
  monthlyRecords: Record<string, MonthlyRecord>;
  attendanceLedger: AttendanceLedger;
  settings: AppSettings;
  onKnowMore: (articleId: string) => void;
  onOpenTotalSalary: () => void;
  onOpenSalaryTab: () => void;
  onOpenAttendanceTab: () => void;
  onExportPDF: () => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  selectedMonthKey,
  onSelectMonthKey,
  periodMode,
  onChangePeriodMode,
  customStartMonth,
  customEndMonth,
  onChangeCustomRange,
  monthlyRecords,
  attendanceLedger,
  settings,
  onKnowMore,
  onOpenTotalSalary,
  onOpenSalaryTab,
  onOpenAttendanceTab,
  onExportPDF,
}) => {
  const [now, setNow] = useState<Date>(() => new Date());
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [chartScope, setChartScope] = useState<'monthly' | 'yearly'>('monthly');
  const dropdownRef = useRef<HTMLDivElement>(null);
  const lang = settings.language;

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 30000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (!dropdownOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [dropdownOpen]);

  const sortedMonthKeys = useMemo(
    () => Object.keys(monthlyRecords).sort((a, b) => b.localeCompare(a)),
    [monthlyRecords],
  );

  // Calculate all months once for aggregation & history trends
  const allMonthResults = useMemo(() => {
    const map: Record<string, SalaryCalculationResult> = {};
    for (const key of sortedMonthKeys) {
      map[key] = calculateMonthlySalary(
        key,
        monthlyRecords[key].salaryConfig,
        settings,
        attendanceLedger,
      );
    }
    return map;
  }, [sortedMonthKeys, monthlyRecords, settings, attendanceLedger]);

  // Filter keys based on active period mode (Single Month, This Year, All Time, Custom)
  const activeResults = useMemo(() => {
    if (periodMode === 'month') {
      const r = allMonthResults[selectedMonthKey];
      return r ? [r] : [];
    }
    if (periodMode === 'this_year') {
      const targetYear = selectedMonthKey.slice(0, 4);
      return sortedMonthKeys
        .filter((k) => k.startsWith(targetYear))
        .map((k) => allMonthResults[k]);
    }
    if (periodMode === 'all_time') {
      return sortedMonthKeys.map((k) => allMonthResults[k]);
    }
    // Custom month range
    const start = customStartMonth <= customEndMonth ? customStartMonth : customEndMonth;
    const end = customStartMonth <= customEndMonth ? customEndMonth : customStartMonth;
    return sortedMonthKeys
      .filter((k) => k >= start && k <= end)
      .map((k) => allMonthResults[k]);
  }, [periodMode, selectedMonthKey, sortedMonthKeys, allMonthResults, customStartMonth, customEndMonth]);

  const aggregated = useMemo(() => aggregatePeriodResults(activeResults), [activeResults]);

  const periodButtonLabel = useMemo(() => {
    if (periodMode === 'month') return getMonthLabel(selectedMonthKey, lang);
    if (periodMode === 'this_year') return `${t(lang, 'thisYear')} (${selectedMonthKey.slice(0, 4)})`;
    if (periodMode === 'all_time') return t(lang, 'allTime');
    return `${customStartMonth} → ${customEndMonth}`;
  }, [periodMode, selectedMonthKey, lang, customStartMonth, customEndMonth]);

  // Overview bar chart values (supports Monthly vs Yearly toggle when viewing single month)
  const chartMultiplier = periodMode === 'month' && chartScope === 'yearly' ? 12 : 1;
  const chartGross = aggregated.baseGross * chartMultiplier;
  const chartNet = aggregated.netSalary * chartMultiplier;
  const chartPF = aggregated.employeePF * chartMultiplier;

  // Attendance breakdown percentages
  const attendanceTotal = Math.max(
    1,
    aggregated.presentDays + aggregated.absentDays + aggregated.unpaidHolidays,
  );
  const presentPct = Math.round((aggregated.presentDays / attendanceTotal) * 100);
  const absentPct = Math.round((aggregated.absentDays / attendanceTotal) * 100);
  const unpaidPct = Math.round((aggregated.unpaidHolidays / attendanceTotal) * 100);

  // Recent 3 months history relative to selected month
  const historyRows = useMemo(() => {
    const idx = sortedMonthKeys.indexOf(selectedMonthKey);
    const startIdx = idx >= 0 ? idx + 1 : 0;
    const slice = sortedMonthKeys.slice(startIdx, startIdx + 3);
    const displayKeys = slice.length > 0 ? slice : sortedMonthKeys.slice(0, 3);

    return displayKeys.map((k) => {
      const curr = allMonthResults[k];
      const pos = sortedMonthKeys.indexOf(k);
      const prevKey = sortedMonthKeys[pos + 1];
      const prev = prevKey ? allMonthResults[prevKey] : null;
      const pctChange =
        prev && prev.netSalary > 0
          ? ((curr.netSalary - prev.netSalary) / prev.netSalary) * 100
          : 0;
      return {
        monthKey: k,
        label: getMonthLabel(k, lang),
        netSalary: curr.netSalary,
        pctChange: Math.round(pctChange * 10) / 10,
      };
    });
  }, [sortedMonthKeys, selectedMonthKey, allMonthResults, lang]);

  // Format live time & date matching reference screenshot
  const timeParts = useMemo(() => {
    const formatted = new Intl.DateTimeFormat('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    }).format(now);
    const [hm, ampm] = formatted.split(' ');
    return { hm, ampm: ampm || 'AM' };
  }, [now]);

  const dateLine = useMemo(() => {
    return new Intl.DateTimeFormat(lang === 'hi' ? 'hi-IN' : 'en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }).format(now);
  }, [now, lang]);

  return (
    <div className="space-y-4 pb-6">
      {/* Top Hero Row: Clock + Date + Period Dropdown + Custom Vector Illustration */}
      <section className="relative pt-1">
        <div className="flex items-start justify-between gap-2">
          <div className="relative z-10 min-w-0 flex-1">
            <div className="flex items-baseline gap-1.5 sm:gap-2">
              <span
                className="font-display font-num text-[2.25rem] font-bold leading-none tracking-tight text-[var(--pt-text)] sm:text-5xl"
                data-testid="live-clock"
              >
                {timeParts.hm}
              </span>
              <span className="font-display text-base font-semibold text-[var(--pt-text-muted)] sm:text-lg">
                {timeParts.ampm}
              </span>
            </div>

            <div className="mt-2 flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--pt-text-muted)] sm:text-sm">
                <Calendar className="h-3.5 w-3.5 shrink-0 text-[var(--pt-text-subtle)] sm:h-4 sm:w-4" />
                <span className="whitespace-nowrap">{dateLine}</span>
              </div>

              {/* Period Dropdown Selector (Months + This Year + All Time + Custom) */}
              <div ref={dropdownRef} className="relative">
                <button
                  type="button"
                  onClick={() => setDropdownOpen((o) => !o)}
                  aria-expanded={dropdownOpen}
                  aria-label="Select payroll period"
                  className="flex h-8 items-center gap-1.5 rounded-full border border-[var(--pt-accent)]/60 bg-[var(--pt-surface)] px-3 text-xs font-semibold text-[var(--pt-text)] shadow-sm transition-colors hover:border-[var(--pt-accent)] whitespace-nowrap sm:h-9 sm:px-3.5"
                >
                  <Calendar className="h-3.5 w-3.5 text-[var(--pt-accent)]" />
                  <span>{periodButtonLabel}</span>
                  <ChevronDown className="h-3.5 w-3.5 text-[var(--pt-text-muted)]" />
                </button>

                {dropdownOpen && (
                  <div
                    role="listbox"
                    aria-label="Payroll period options"
                    className="absolute left-0 top-10 z-40 max-h-80 w-60 overflow-y-auto rounded-2xl border border-[var(--pt-border-strong)] bg-[var(--pt-surface-elevated)] p-1.5 shadow-2xl"
                  >
                    <p className="px-2.5 py-1 text-[11px] font-semibold text-[var(--pt-text-subtle)]">
                      Select Month
                    </p>
                    {sortedMonthKeys.map((mk) => {
                      const active = periodMode === 'month' && selectedMonthKey === mk;
                      return (
                        <button
                          key={mk}
                          type="button"
                          onClick={() => {
                            onSelectMonthKey(mk);
                            onChangePeriodMode('month');
                            setDropdownOpen(false);
                          }}
                          className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-medium transition-colors ${
                            active
                              ? 'bg-[var(--pt-accent-soft)] text-[var(--pt-accent)] font-semibold'
                              : 'text-[var(--pt-text)] hover:bg-[var(--pt-surface-soft)]'
                          }`}
                        >
                          <span>{getMonthLabel(mk, lang)}</span>
                          <span className="font-num text-[11px] text-[var(--pt-text-muted)]">
                            {formatINR(allMonthResults[mk]?.netSalary || 0)}
                          </span>
                        </button>
                      );
                    })}

                    <div className="my-1.5 border-t border-[var(--pt-border)]" />
                    <p className="px-2.5 py-1 text-[11px] font-semibold text-[var(--pt-text-subtle)]">
                      Aggregated Views
                    </p>

                    {(
                      [
                        { id: 'this_year', label: t(lang, 'thisYear') },
                        { id: 'all_time', label: t(lang, 'allTime') },
                        { id: 'custom', label: t(lang, 'customRange') },
                      ] as Array<{ id: PeriodFilterMode; label: string }>
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          onChangePeriodMode(opt.id);
                          setDropdownOpen(false);
                        }}
                        className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-semibold transition-colors ${
                          periodMode === opt.id
                            ? 'bg-[var(--pt-accent)] text-[#041811]'
                            : 'text-[var(--pt-text)] hover:bg-[var(--pt-surface-soft)]'
                        }`}
                      >
                        <span>{opt.label}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Hero Calendar + Coins + Wallet + Clock SVG Graphic tucked beside clock */}
          <div className="pointer-events-none shrink-0 -mr-1 -mt-1 sm:mr-0 sm:mt-0">
            <HeroGraphic className="h-[74px] w-[166px] sm:h-[102px] sm:w-[236px]" />
          </div>
        </div>

        {/* Custom Date Range Pickers when "Custom" period is active */}
        {periodMode === 'custom' && (
          <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-[var(--pt-border)] bg-[var(--pt-surface)] p-2.5 text-xs">
            <label className="flex items-center gap-1.5 text-[var(--pt-text-muted)]">
              <span>From</span>
              <select
                aria-label="Custom start month"
                value={customStartMonth}
                onChange={(e) => onChangeCustomRange(e.target.value, customEndMonth)}
                className="pt-input rounded-lg px-2 py-1 text-xs font-medium"
              >
                {[...sortedMonthKeys].reverse().map((mk) => (
                  <option key={mk} value={mk}>
                    {getMonthLabel(mk, lang)}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex items-center gap-1.5 text-[var(--pt-text-muted)]">
              <span>To</span>
              <select
                aria-label="Custom end month"
                value={customEndMonth}
                onChange={(e) => onChangeCustomRange(customStartMonth, e.target.value)}
                className="pt-input rounded-lg px-2 py-1 text-xs font-medium"
              >
                {[...sortedMonthKeys].reverse().map((mk) => (
                  <option key={mk} value={mk}>
                    {getMonthLabel(mk, lang)}
                  </option>
                ))}
              </select>
            </label>
          </div>
        )}
      </section>

      {/* Main Responsive Dashboard Grid */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-start">
        {/* LEFT COLUMN (7 cols on desktop): Net Salary Hero Box + 2x2 KPI Grid + Salary History */}
        <div className="space-y-4 lg:col-span-7">
          {/* Top-Center Emerald Highlight Box: Net Salary (In-Hand Salary) */}
          <section
            aria-label="Net Salary Summary"
            style={{
              background: 'var(--pt-hero-grad)',
              borderColor: 'var(--pt-hero-border)',
            }}
            className="relative overflow-hidden rounded-2xl border-[1.5px] p-4 shadow-[0_12px_32px_-10px_rgba(0,229,153,0.3)] sm:p-5"
          >
            <div className="relative z-10 flex items-center gap-3.5 sm:gap-4">
              {/* Glowing Wallet Badge */}
              <div className="relative flex h-13 w-13 shrink-0 items-center justify-center rounded-full bg-emerald-400/25 ring-2 ring-emerald-300/40 sm:h-16 sm:w-16">
                <Wallet className="h-6 w-6 text-white sm:h-8 sm:w-8" />
                <span className="absolute -bottom-0.5 -right-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-[#00E599] text-[10px] font-extrabold text-[#042419] ring-2 ring-[#074437]">
                  ✓
                </span>
              </div>

              <div className="h-11 w-px shrink-0 bg-white/25 sm:h-12" aria-hidden="true" />

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <p className="truncate text-xs font-medium text-emerald-50/90 sm:text-sm">
                    {t(lang, 'netSalaryInHand')}
                  </p>
                  <InfoButton
                    articleId="net-salary"
                    onKnowMore={onKnowMore}
                    lang={lang}
                    className="[&_button]:text-emerald-100 [&_button:hover]:bg-white/15"
                  />
                </div>
                <p
                  data-testid="home-net-salary"
                  className="font-display font-num mt-0.5 whitespace-nowrap text-[1.75rem] font-extrabold tracking-tight text-white sm:text-4xl"
                >
                  {formatINR(aggregated.netSalary)}
                </p>
                {periodMode !== 'month' && (
                  <p className="mt-0.5 text-xs text-emerald-100/80">
                    {aggregated.monthsCount} months combined · Avg{' '}
                    {formatINR(aggregated.netSalary / Math.max(1, aggregated.monthsCount))}/mo
                  </p>
                )}
              </div>

              {/* Stylized Rising Trend Bars graphic (matching reference right side) */}
              <div className="hidden shrink-0 items-end gap-1.5 opacity-35 sm:flex" aria-hidden="true">
                <TrendingUp className="h-14 w-14 text-emerald-200 stroke-[2]" />
              </div>
            </div>
          </section>

          {/* 2x2 Summary KPI Cards matching screenshot */}
          <section className="grid grid-cols-2 gap-3 sm:gap-4" aria-label="Payroll metrics">
            {/* Gross Salary */}
            <div
              style={{ background: 'var(--pt-tile-gross)' }}
              className="relative rounded-2xl border border-[var(--pt-border)] p-3 pr-8 transition-colors hover:border-[var(--pt-accent)]/50 sm:p-4 sm:pr-10"
            >
              <div className="absolute right-2 top-2">
                <InfoButton articleId="gross-salary" onKnowMore={onKnowMore} lang={lang} />
              </div>
              <div className="flex items-center gap-2.5 sm:gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-[#00E599] sm:h-11 sm:w-11">
                  <span className="font-display text-base font-extrabold sm:text-lg">₹</span>
                </div>
                <div className="min-w-0">
                  <p className="truncate text-xs font-medium text-[var(--pt-text-muted)] sm:text-sm">
                    {t(lang, 'grossSalary')}
                  </p>
                  <p
                    data-testid="home-gross-salary"
                    className="font-num mt-0.5 whitespace-nowrap text-base font-bold text-[var(--pt-text)] sm:text-2xl"
                  >
                    {formatINR(aggregated.baseGross)}
                  </p>
                </div>
              </div>
            </div>

            {/* PF Deduction */}
            <div
              style={{ background: 'var(--pt-tile-pf)' }}
              className="relative rounded-2xl border border-[var(--pt-border)] p-3 pr-8 transition-colors hover:border-[var(--pt-blue)]/50 sm:p-4 sm:pr-10"
            >
              <div className="absolute right-2 top-2">
                <InfoButton articleId="pf-deduction" onKnowMore={onKnowMore} lang={lang} />
              </div>
              <div className="flex items-center gap-2.5 sm:gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-500/15 text-[#3B82F6] sm:h-11 sm:w-11">
                  <ShieldCheck className="h-5 w-5 sm:h-6 sm:w-6" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-xs font-medium text-[var(--pt-text-muted)] sm:text-sm">
                    {t(lang, 'pfDeduction')}
                  </p>
                  <p
                    data-testid="home-pf-deduction"
                    className="font-num mt-0.5 whitespace-nowrap text-base font-bold text-[var(--pt-text)] sm:text-2xl"
                  >
                    {formatINR(aggregated.employeePF)}
                  </p>
                </div>
              </div>
            </div>

            {/* Present Days */}
            <button
              type="button"
              onClick={onOpenAttendanceTab}
              aria-label={`Present Days: ${aggregated.presentDays} out of ${aggregated.workingDays}`}
              style={{ background: 'var(--pt-tile-present)' }}
              className="flex items-center gap-2.5 rounded-2xl border border-[var(--pt-border)] p-3 text-left transition-colors hover:border-[var(--pt-accent)]/50 sm:gap-3 sm:p-4"
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-[#00E599] sm:h-11 sm:w-11">
                <CalendarCheck2 className="h-5 w-5 sm:h-6 sm:w-6" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-xs font-medium text-[var(--pt-text-muted)] sm:text-sm">
                  {t(lang, 'presentDays')}
                </p>
                <p
                  data-testid="home-present-days"
                  className="font-num mt-0.5 whitespace-nowrap text-base font-bold text-[var(--pt-text)] sm:text-2xl"
                >
                  {aggregated.presentDays}{' '}
                  <span className="text-xs font-semibold text-[var(--pt-text-muted)] sm:text-base">
                    / {aggregated.workingDays}
                  </span>
                </p>
              </div>
            </button>

            {/* Absent Days */}
            <button
              type="button"
              onClick={onOpenAttendanceTab}
              aria-label={`Absent Days: ${aggregated.absentDays}`}
              style={{ background: 'var(--pt-tile-absent)' }}
              className="flex items-center gap-2.5 rounded-2xl border border-[var(--pt-border)] p-3 text-left transition-colors hover:border-[var(--pt-orange)]/50 sm:gap-3 sm:p-4"
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-orange-500/15 text-[#FF8A2B] sm:h-11 sm:w-11">
                <AlertTriangle className="h-5 w-5 sm:h-6 sm:w-6" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-xs font-medium text-[var(--pt-text-muted)] sm:text-sm">
                  {t(lang, 'absentDays')}
                </p>
                <p
                  data-testid="home-absent-days"
                  className="font-num mt-0.5 whitespace-nowrap text-base font-bold text-[var(--pt-text)] sm:text-2xl"
                >
                  {aggregated.absentDays}
                </p>
              </div>
            </button>
          </section>

          {/* Desktop-only Quick Tools Bar (mobile accesses via drawer & View All) */}
          <section className="hidden grid-cols-3 gap-3 lg:grid">
            <button
              type="button"
              onClick={onOpenTotalSalary}
              className="pt-card flex items-center justify-between rounded-2xl px-4 py-3 text-left text-sm font-semibold text-[var(--pt-text)] transition-colors hover:border-[var(--pt-accent)]"
            >
              <span className="flex items-center gap-2">
                <Calculator className="h-4 w-4 text-[var(--pt-accent)]" />
                {t(lang, 'totalSalary')}
              </span>
              <ChevronRight className="h-4 w-4 text-[var(--pt-text-muted)]" />
            </button>

            <button
              type="button"
              onClick={onOpenSalaryTab}
              className="pt-card flex items-center justify-between rounded-2xl px-4 py-3 text-left text-sm font-semibold text-[var(--pt-text)] transition-colors hover:border-[var(--pt-accent)]"
            >
              <span className="flex items-center gap-2">
                <Wallet className="h-4 w-4 text-[var(--pt-accent)]" />
                {t(lang, 'salaryOptions')}
              </span>
              <ChevronRight className="h-4 w-4 text-[var(--pt-text-muted)]" />
            </button>

            <button
              type="button"
              onClick={onExportPDF}
              className="pt-card flex items-center justify-between rounded-2xl px-4 py-3 text-left text-sm font-semibold text-[var(--pt-text)] transition-colors hover:border-[var(--pt-accent)]"
            >
              <span className="flex items-center gap-2">
                <FileDown className="h-4 w-4 text-[var(--pt-orange)]" />
                {t(lang, 'exportPdf')}
              </span>
              <ChevronRight className="h-4 w-4 text-[var(--pt-text-muted)]" />
            </button>
          </section>

          {/* Salary History Card (shows below charts on mobile via CSS order, right here on desktop) */}
          <section className="pt-card hidden rounded-2xl p-4 lg:block">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <History className="h-5 w-5 text-[var(--pt-text)]" />
                <h2 className="font-display text-base font-bold text-[var(--pt-text)]">
                  {t(lang, 'salaryHistory')}
                </h2>
              </div>
              <button
                type="button"
                onClick={onOpenTotalSalary}
                className="flex items-center gap-1 text-xs font-semibold text-[var(--pt-text-muted)] transition-colors hover:text-[var(--pt-accent)]"
              >
                <span>{t(lang, 'viewAll')}</span>
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            <div className="divide-y divide-[var(--pt-border)]">
              {historyRows.map((row) => (
                <button
                  key={row.monthKey}
                  type="button"
                  onClick={() => {
                    onSelectMonthKey(row.monthKey);
                    onChangePeriodMode('month');
                  }}
                  className="flex w-full items-center justify-between py-3 text-left transition-colors hover:bg-[var(--pt-surface-soft)]/50"
                >
                  <span className="text-sm font-medium text-[var(--pt-text)]">{row.label}</span>
                  <div className="flex items-center gap-4">
                    <span className="font-num text-sm font-bold text-[var(--pt-text)]">
                      {formatINR(row.netSalary)}
                    </span>
                    <span
                      className={`font-num flex w-16 items-center justify-end gap-1 text-xs font-semibold ${
                        row.pctChange >= 0 ? 'text-[var(--pt-accent)]' : 'text-[var(--pt-orange)]'
                      }`}
                    >
                      <span>{row.pctChange >= 0 ? '▲' : '▼'}</span>
                      <span>
                        {row.pctChange >= 0 ? '+' : ''}
                        {row.pctChange}%
                      </span>
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </section>
        </div>

        {/* RIGHT COLUMN (5 cols on desktop): Salary Overview Bar Chart + Attendance Donut + Mobile Salary History */}
        <div className="space-y-4 lg:col-span-5">
          {/* Salary Overview Bar Chart Card */}
          <section className="pt-card rounded-2xl p-4">
            <div className="mb-2 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <BarChart3 className="h-5 w-5 text-[var(--pt-accent)]" />
                <h2 className="font-display text-base font-bold text-[var(--pt-text)]">
                  {t(lang, 'salaryOverview')}
                </h2>
              </div>
              {periodMode === 'month' && (
                <select
                  aria-label="Salary overview timeframe"
                  value={chartScope}
                  onChange={(e) => setChartScope(e.target.value as 'monthly' | 'yearly')}
                  className="pt-input h-8 rounded-full px-3 text-xs font-semibold"
                >
                  <option value="monthly">{t(lang, 'monthly')}</option>
                  <option value="yearly">{t(lang, 'yearly')}</option>
                </select>
              )}
            </div>

            <SalaryOverviewChart
              gross={chartGross}
              inHand={chartNet}
              pf={chartPF}
              labels={[t(lang, 'grossSalary'), 'In-Hand Salary', 'PF']}
              theme={settings.theme}
            />
          </section>

          {/* Attendance Chart Donut Card */}
          <section className="pt-card rounded-2xl p-4">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Users className="h-5 w-5 text-[var(--pt-accent)]" />
                <h2 className="font-display text-base font-bold text-[var(--pt-text)]">
                  {t(lang, 'attendanceChart')}
                </h2>
              </div>
              <button
                type="button"
                onClick={onOpenAttendanceTab}
                className="text-xs font-semibold text-[var(--pt-accent)] hover:underline"
              >
                Calendar
              </button>
            </div>

            <div className="flex items-center justify-between gap-4 sm:gap-6">
              <AttendanceDonutChart
                present={aggregated.presentDays}
                absent={aggregated.absentDays}
                unpaidHoliday={aggregated.unpaidHolidays}
                totalDays={aggregated.workingDays}
                daysLabel={t(lang, 'days')}
                theme={settings.theme}
              />

              <div className="flex-1 space-y-2.5 text-sm">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-[var(--pt-text)]">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#00E599]" />
                    {t(lang, 'present')}
                  </span>
                  <span className="font-num font-bold text-[var(--pt-text)]">
                    {aggregated.presentDays}{' '}
                    <span className="font-normal text-[var(--pt-text-muted)]">({presentPct}%)</span>
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-[var(--pt-text)]">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#FF8A2B]" />
                    {t(lang, 'absent')}
                  </span>
                  <span className="font-num font-bold text-[var(--pt-text)]">
                    {aggregated.absentDays}{' '}
                    <span className="font-normal text-[var(--pt-text-muted)]">({absentPct}%)</span>
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-[var(--pt-text)]">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#94A3B8]" />
                    {t(lang, 'unpaidHoliday')}
                  </span>
                  <span className="font-num font-bold text-[var(--pt-text)]">
                    {aggregated.unpaidHolidays}{' '}
                    <span className="font-normal text-[var(--pt-text-muted)]">({unpaidPct}%)</span>
                  </span>
                </div>
              </div>
            </div>
          </section>

          {/* Mobile Salary History Card (exact order matching reference screenshot) */}
          <section className="pt-card rounded-2xl p-4 lg:hidden">
            <div className="mb-2 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <History className="h-5 w-5 text-[var(--pt-text)]" />
                <h2 className="font-display text-base font-bold text-[var(--pt-text)]">
                  {t(lang, 'salaryHistory')}
                </h2>
              </div>
              <button
                type="button"
                onClick={onOpenTotalSalary}
                className="flex items-center gap-1 text-xs font-semibold text-[var(--pt-text-muted)] hover:text-[var(--pt-accent)]"
              >
                <span>{t(lang, 'viewAll')}</span>
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            <div className="divide-y divide-[var(--pt-border)]">
              {historyRows.map((row) => (
                <button
                  key={row.monthKey}
                  type="button"
                  onClick={() => {
                    onSelectMonthKey(row.monthKey);
                    onChangePeriodMode('month');
                  }}
                  className="flex w-full items-center justify-between py-2.5 text-left"
                >
                  <span className="text-sm font-medium text-[var(--pt-text)]">{row.label}</span>
                  <div className="flex items-center gap-3">
                    <span className="font-num text-sm font-bold text-[var(--pt-text)]">
                      {formatINR(row.netSalary)}
                    </span>
                    <span
                      className={`font-num flex w-14 items-center justify-end gap-0.5 text-xs font-semibold ${
                        row.pctChange >= 0 ? 'text-[var(--pt-accent)]' : 'text-[var(--pt-orange)]'
                      }`}
                    >
                      <span>{row.pctChange >= 0 ? '▲' : '▼'}</span>
                      <span>
                        {row.pctChange >= 0 ? '+' : ''}
                        {row.pctChange}%
                      </span>
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
