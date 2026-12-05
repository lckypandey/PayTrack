import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CalendarCheck,
  CalendarOff,
  CalendarX,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Layers,
  Lock,
  Sparkles,
  X,
} from 'lucide-react';
import type { AppSettings, AttendanceLedger, AttendanceStatus } from '../types/payroll';
import { t } from '../utils/i18n';
import {
  calculateAttendanceSummary,
  formatDateKey,
  formatMonthKey,
  getDaysInMonth,
  getMonthLabel,
  parseMonthKey,
} from '../utils/payroll';

interface AttendanceViewProps {
  monthKey: string;
  onSelectMonthKey: (key: string) => void;
  ledger: AttendanceLedger;
  onUpdateDayStatus: (monthKey: string, dateKey: string, status: AttendanceStatus | null) => void;
  onBulkUpdateMonth: (monthKey: string, updates: Record<string, AttendanceStatus>) => void;
  settings: AppSettings;
  onOpenSettings: () => void;
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const LONG_PRESS_MS = 3000;

export const AttendanceView: React.FC<AttendanceViewProps> = ({
  monthKey,
  onSelectMonthKey,
  ledger,
  onUpdateDayStatus,
  onBulkUpdateMonth,
  settings,
  onOpenSettings,
}) => {
  const lang = settings.language;
  const { year, month } = parseMonthKey(monthKey);
  const daysInMonth = getDaysInMonth(year, month);
  const firstDow = new Date(year, month, 1).getDay();

  const [selectedDateKey, setSelectedDateKey] = useState<string>(() =>
    formatDateKey(year, month, Math.min(15, daysInMonth)),
  );
  const [sheetDateKey, setSheetDateKey] = useState<string | null>(null);
  const [holdingDateKey, setHoldingDateKey] = useState<string | null>(null);
  const [holdProgress, setHoldProgress] = useState(0);
  const [bulkMode, setBulkMode] = useState(false);
  const [bulkSelected, setBulkSelected] = useState<string[]>([]);
  const [lockNotice, setLockNotice] = useState<string | null>(null);

  const holdTimerRef = useRef<number | null>(null);
  const holdRafRef = useRef<number | null>(null);
  const holdStartRef = useRef<number>(0);

  const summary = useMemo(
    () => calculateAttendanceSummary(monthKey, ledger, settings.nonWorkingDays),
    [monthKey, ledger, settings.nonWorkingDays],
  );

  const todayKey = useMemo(() => {
    const d = new Date();
    return formatDateKey(d.getFullYear(), d.getMonth(), d.getDate());
  }, []);

  const nonWorkingSet = useMemo(() => new Set(settings.nonWorkingDays), [settings.nonWorkingDays]);
  const monthEntries = ledger[monthKey] || {};

  useEffect(() => {
    setSelectedDateKey(formatDateKey(year, month, Math.min(15, daysInMonth)));
    setBulkSelected([]);
  }, [monthKey, year, month, daysInMonth]);

  const cancelHold = () => {
    if (holdTimerRef.current) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    if (holdRafRef.current) {
      window.cancelAnimationFrame(holdRafRef.current);
      holdRafRef.current = null;
    }
    setHoldingDateKey(null);
    setHoldProgress(0);
  };

  useEffect(() => () => cancelHold(), []);

  const isDateEditable = (dateKey: string) => {
    if (settings.advancedAttendanceMode) return true;
    return dateKey >= todayKey;
  };

  const openActionSheet = (dateKey: string) => {
    if (!isDateEditable(dateKey)) {
      setLockNotice(
        'Previous dates are locked. Enable "Advanced Attendance Mode" in Settings to edit past dates.',
      );
      window.setTimeout(() => setLockNotice(null), 3500);
      return;
    }
    setSelectedDateKey(dateKey);
    setSheetDateKey(dateKey);
  };

  const handlePointerDown = (dateKey: string) => {
    if (bulkMode) return;
    setSelectedDateKey(dateKey);
    if (!isDateEditable(dateKey)) {
      setLockNotice(
        'Previous dates are locked. Enable "Advanced Attendance Mode" in Settings to edit past dates.',
      );
      window.setTimeout(() => setLockNotice(null), 3500);
      return;
    }

    cancelHold();
    setHoldingDateKey(dateKey);
    holdStartRef.current = performance.now();

    const tick = (now: number) => {
      const pct = Math.min(100, ((now - holdStartRef.current) / LONG_PRESS_MS) * 100);
      setHoldProgress(pct);
      if (pct < 100) {
        holdRafRef.current = window.requestAnimationFrame(tick);
      }
    };
    holdRafRef.current = window.requestAnimationFrame(tick);

    holdTimerRef.current = window.setTimeout(() => {
      cancelHold();
      setSheetDateKey(dateKey);
    }, LONG_PRESS_MS);
  };

  const shiftMonth = (delta: number) => {
    const d = new Date(year, month + delta, 1);
    onSelectMonthKey(formatMonthKey(d.getFullYear(), d.getMonth()));
  };

  const toggleBulkDate = (dateKey: string) => {
    setBulkSelected((prev) =>
      prev.includes(dateKey) ? prev.filter((k) => k !== dateKey) : [...prev, dateKey],
    );
  };

  const applyBulkStatus = (status: AttendanceStatus) => {
    if (bulkSelected.length === 0) return;
    const next = { ...monthEntries };
    for (const dk of bulkSelected) {
      next[dk] = status;
    }
    onBulkUpdateMonth(monthKey, next);
    setBulkSelected([]);
  };

  const markEntireMonthPresent = () => {
    onBulkUpdateMonth(monthKey, {});
  };

  const getCellStatus = (day: number): AttendanceStatus | 'weekly_off' => {
    const dow = new Date(year, month, day).getDay();
    const dateKey = formatDateKey(year, month, day);
    const explicit = monthEntries[dateKey];
    if (explicit) return explicit;
    if (nonWorkingSet.has(dow)) return 'weekly_off';
    return 'present';
  };

  const statusStyles: Record<AttendanceStatus | 'weekly_off', { bg: string; text: string; short: string }> = {
    present: { bg: 'bg-emerald-500/15 border-emerald-500/35', text: 'text-[var(--pt-accent)]', short: 'P' },
    absent: { bg: 'bg-orange-500/20 border-orange-500/50', text: 'text-[var(--pt-orange)]', short: 'A' },
    paid_holiday: { bg: 'bg-blue-500/18 border-blue-500/45', text: 'text-[var(--pt-blue)]', short: 'PH' },
    unpaid_holiday: { bg: 'bg-slate-500/20 border-slate-400/40', text: 'text-[var(--pt-text-muted)]', short: 'UH' },
    weekly_off: { bg: 'bg-[var(--pt-surface-soft)]/70 border-transparent', text: 'text-[var(--pt-text-subtle)]', short: 'OFF' },
  };

  return (
    <div className="space-y-4 pb-6">
      {/* Header & Month Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-xl font-bold text-[var(--pt-text)]">
            {t(lang, 'navAttendance')}
          </h1>
          <p className="text-xs text-[var(--pt-text-muted)]">{t(lang, 'longPressHint')}</p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => shiftMonth(-1)}
            aria-label="Previous month"
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--pt-border)] bg-[var(--pt-surface)] text-[var(--pt-text)] hover:border-[var(--pt-accent)]"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="min-w-[132px] text-center text-sm font-bold text-[var(--pt-text)]">
            {getMonthLabel(monthKey, lang)}
          </span>
          <button
            type="button"
            onClick={() => shiftMonth(1)}
            aria-label="Next month"
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--pt-border)] bg-[var(--pt-surface)] text-[var(--pt-text)] hover:border-[var(--pt-accent)]"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Live Attendance KPI Strip */}
      <section className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <div className="pt-card rounded-2xl p-3">
          <p className="text-xs text-[var(--pt-text-muted)]">{t(lang, 'present')}</p>
          <p data-testid="att-present-count" className="font-num mt-0.5 text-xl font-bold text-[var(--pt-accent)]">
            {summary.presentDays}{' '}
            <span className="text-xs font-normal text-[var(--pt-text-muted)]">/ {summary.workingDays}</span>
          </p>
        </div>
        <div className="pt-card rounded-2xl p-3">
          <p className="text-xs text-[var(--pt-text-muted)]">{t(lang, 'absent')}</p>
          <p data-testid="att-absent-count" className="font-num mt-0.5 text-xl font-bold text-[var(--pt-orange)]">
            {summary.absentDays}
          </p>
        </div>
        <div className="pt-card rounded-2xl p-3">
          <p className="text-xs text-[var(--pt-text-muted)]">{t(lang, 'paidHoliday')}</p>
          <p className="font-num mt-0.5 text-xl font-bold text-[var(--pt-blue)]">
            {summary.paidHolidays}
          </p>
        </div>
        <div className="pt-card rounded-2xl p-3">
          <p className="text-xs text-[var(--pt-text-muted)]">{t(lang, 'unpaidHoliday')}</p>
          <p className="font-num mt-0.5 text-xl font-bold text-[var(--pt-text-muted)]">
            {summary.unpaidHolidays}
          </p>
        </div>
      </section>

      {lockNotice && (
        <div
          role="alert"
          className="flex items-center justify-between gap-2 rounded-xl border border-orange-500/40 bg-orange-500/15 px-3.5 py-2.5 text-xs font-medium text-[var(--pt-orange)]"
        >
          <span className="flex items-center gap-2">
            <Lock className="h-4 w-4 shrink-0" />
            {lockNotice}
          </span>
          <button
            type="button"
            onClick={onOpenSettings}
            className="shrink-0 font-bold underline"
          >
            Settings
          </button>
        </div>
      )}

      {/* Calendar Grid Card */}
      <section className="pt-card rounded-2xl p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs text-[var(--pt-text-muted)]">
            <Clock className="h-3.5 w-3.5 text-[var(--pt-accent)]" />
            <span>
              {holdingDateKey
                ? `Holding ${holdingDateKey}... (${Math.ceil(((100 - holdProgress) / 100) * 3)}s)`
                : 'Hold any date 3s to open options, or tap a date then click Edit Date'}
            </span>
          </div>

          {settings.advancedAttendanceMode && (
            <button
              type="button"
              onClick={() => {
                setBulkMode((b) => !b);
                setBulkSelected([]);
              }}
              className={`flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold transition-colors ${
                bulkMode
                  ? 'border-[var(--pt-accent)] bg-[var(--pt-accent)] text-[#041811]'
                  : 'border-[var(--pt-border)] bg-[var(--pt-surface-soft)] text-[var(--pt-text)]'
              }`}
            >
              <Layers className="h-3.5 w-3.5" />
              <span>{bulkMode ? 'Exit Bulk Edit' : 'Bulk Edit'}</span>
            </button>
          )}
        </div>

        {/* Weekday Headers */}
        <div className="mb-2 grid grid-cols-7 gap-1.5 text-center text-[11px] font-semibold text-[var(--pt-text-muted)]">
          {WEEKDAYS.map((wd, idx) => (
            <div
              key={wd}
              className={nonWorkingSet.has(idx) ? 'text-[var(--pt-orange)]' : ''}
            >
              {wd}
            </div>
          ))}
        </div>

        {/* Date Cells */}
        <div className="grid grid-cols-7 gap-1.5">
          {Array.from({ length: firstDow }).map((_, idx) => (
            <div key={`pad-${idx}`} className="h-14 sm:h-16" />
          ))}

          {Array.from({ length: daysInMonth }, (_, i) => i + 1).map((day) => {
            const dateKey = formatDateKey(year, month, day);
            const status = getCellStatus(day);
            const style = statusStyles[status];
            const isHolding = holdingDateKey === dateKey;
            const isSelected = selectedDateKey === dateKey;
            const isBulkChecked = bulkSelected.includes(dateKey);

            return (
              <button
                key={dateKey}
                type="button"
                aria-label={`${dateKey}, status ${status.replace('_', ' ')}`}
                onPointerDown={() => handlePointerDown(dateKey)}
                onPointerUp={cancelHold}
                onPointerLeave={cancelHold}
                onPointerCancel={cancelHold}
                onClick={() => {
                  if (bulkMode) {
                    toggleBulkDate(dateKey);
                  } else {
                    setSelectedDateKey(dateKey);
                  }
                }}
                onContextMenu={(e) => {
                  e.preventDefault();
                  openActionSheet(dateKey);
                }}
                className={`relative flex h-14 select-none flex-col items-center justify-center overflow-hidden rounded-xl border transition-all sm:h-16 ${
                  style.bg
                } ${
                  isSelected || isBulkChecked
                    ? 'ring-2 ring-[var(--pt-accent)] ring-offset-1 ring-offset-[var(--pt-surface)]'
                    : ''
                }`}
              >
                <span className="font-num text-sm font-bold text-[var(--pt-text)]">{day}</span>
                <span className={`text-[10px] font-bold ${style.text}`}>{style.short}</span>

                {/* 3-Second Long Press Progress Bar */}
                {isHolding && (
                  <span
                    aria-hidden="true"
                    style={{ width: `${holdProgress}%` }}
                    className="absolute bottom-0 left-0 h-1 bg-[var(--pt-accent)]"
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* Selected Date Quick Action Bar + Bulk Controls */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--pt-border)] pt-3.5">
          {bulkMode ? (
            <div className="flex w-full flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[var(--pt-text)]">
                {bulkSelected.length} date(s) selected
              </span>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => applyBulkStatus('present')}
                  disabled={bulkSelected.length === 0}
                  className="h-8 rounded-lg bg-emerald-500/20 px-2.5 text-xs font-semibold text-[var(--pt-accent)] disabled:opacity-40"
                >
                  Present
                </button>
                <button
                  type="button"
                  onClick={() => applyBulkStatus('absent')}
                  disabled={bulkSelected.length === 0}
                  className="h-8 rounded-lg bg-orange-500/20 px-2.5 text-xs font-semibold text-[var(--pt-orange)] disabled:opacity-40"
                >
                  Absent
                </button>
                <button
                  type="button"
                  onClick={() => applyBulkStatus('paid_holiday')}
                  disabled={bulkSelected.length === 0}
                  className="h-8 rounded-lg bg-blue-500/20 px-2.5 text-xs font-semibold text-[var(--pt-blue)] disabled:opacity-40"
                >
                  Paid Holiday
                </button>
                <button
                  type="button"
                  onClick={() => applyBulkStatus('unpaid_holiday')}
                  disabled={bulkSelected.length === 0}
                  className="h-8 rounded-lg bg-[var(--pt-surface-soft)] px-2.5 text-xs font-semibold text-[var(--pt-text-muted)] disabled:opacity-40"
                >
                  Unpaid Holiday
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="text-xs text-[var(--pt-text-muted)]">
                Selected: <strong className="font-num text-[var(--pt-text)]">{selectedDateKey}</strong>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => openActionSheet(selectedDateKey)}
                  className="h-9 rounded-xl bg-[var(--pt-accent)] px-3.5 text-xs font-bold text-[#041811]"
                >
                  Mark Status ({selectedDateKey.slice(-2)})
                </button>
                {settings.advancedAttendanceMode && (
                  <button
                    type="button"
                    onClick={markEntireMonthPresent}
                    className="h-9 rounded-xl border border-[var(--pt-border)] bg-[var(--pt-surface-soft)] px-3 text-xs font-semibold text-[var(--pt-text-muted)] hover:text-[var(--pt-text)]"
                  >
                    Reset Month
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      </section>

      {/* Non-Working Days Reminder */}
      <div className="flex items-center justify-between rounded-xl border border-[var(--pt-border)] bg-[var(--pt-surface)] px-4 py-3 text-xs text-[var(--pt-text-muted)]">
        <span className="flex items-center gap-2">
          <AlertCircle className="h-4 w-4 text-[var(--pt-accent)]" />
          {settings.nonWorkingDays.length === 0
            ? t(lang, 'noMonthlyOff')
            : `Weekly Off: ${settings.nonWorkingDays.map((i) => WEEKDAYS[i]).join(', ')} (${summary.weeklyOffDays} days this month)`}
        </span>
        <button
          type="button"
          onClick={onOpenSettings}
          className="font-semibold text-[var(--pt-accent)] hover:underline"
        >
          Configure
        </button>
      </div>

      {/* Date Status Action Sheet (triggered by 3s Long Press or Mark Status button) */}
      {sheetDateKey && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-4 sm:items-center"
          onClick={() => setSheetDateKey(null)}
        >
          <div
            role="dialog"
            aria-label={`Mark attendance for ${sheetDateKey}`}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-3xl border border-[var(--pt-border-strong)] bg-[var(--pt-surface)] p-5 shadow-2xl"
          >
            <div className="flex items-center justify-between pb-3">
              <div>
                <h3 className="font-display text-base font-bold text-[var(--pt-text)]">
                  Update Attendance
                </h3>
                <p className="font-num text-xs text-[var(--pt-text-muted)]">{sheetDateKey}</p>
              </div>
              <button
                type="button"
                onClick={() => setSheetDateKey(null)}
                aria-label="Close date options"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--pt-text-muted)] hover:bg-[var(--pt-surface-soft)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-2">
              {(
                [
                  {
                    status: 'present',
                    label: t(lang, 'markPresent'),
                    icon: CheckCircle2,
                    color: 'text-[var(--pt-accent)] bg-emerald-500/12 border-emerald-500/30',
                  },
                  {
                    status: 'absent',
                    label: t(lang, 'markAbsent'),
                    icon: CalendarX,
                    color: 'text-[var(--pt-orange)] bg-orange-500/12 border-orange-500/30',
                  },
                  {
                    status: 'paid_holiday',
                    label: t(lang, 'markPaidHoliday'),
                    icon: Sparkles,
                    color: 'text-[var(--pt-blue)] bg-blue-500/12 border-blue-500/30',
                  },
                  {
                    status: 'unpaid_holiday',
                    label: t(lang, 'markUnpaidHoliday'),
                    icon: CalendarOff,
                    color: 'text-[var(--pt-text-muted)] bg-[var(--pt-surface-soft)] border-[var(--pt-border)]',
                  },
                ] as const
              ).map((opt) => {
                const Icon = opt.icon;
                return (
                  <button
                    key={opt.status}
                    type="button"
                    onClick={() => {
                      onUpdateDayStatus(monthKey, sheetDateKey, opt.status);
                      setSheetDateKey(null);
                    }}
                    className={`flex h-12 w-full items-center gap-3 rounded-2xl border px-4 text-left text-sm font-semibold transition-transform active:scale-[0.99] ${opt.color}`}
                  >
                    <Icon className="h-5 w-5 shrink-0" />
                    <span>{opt.label}</span>
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => {
                  onUpdateDayStatus(monthKey, sheetDateKey, null);
                  setSheetDateKey(null);
                }}
                className="flex h-10 w-full items-center justify-center gap-1.5 rounded-xl text-xs font-semibold text-[var(--pt-text-muted)] hover:bg-[var(--pt-surface-soft)]"
              >
                <CalendarCheck className="h-3.5 w-3.5" />
                Reset to Default Schedule
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
