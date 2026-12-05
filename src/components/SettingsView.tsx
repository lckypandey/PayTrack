import React, { useEffect, useState } from 'react';
import {
  CalendarOff,
  Download,
  Globe,
  Mail,
  MessageSquarePlus,
  RotateCcw,
  Shield,
  Sliders,
} from 'lucide-react';
import type {
  AppSettings,
  AttendanceStatus,
  FeedbackType,
  Language,
  PFRuleMode,
  ThemeMode,
} from '../types/payroll';
import { t } from '../utils/i18n';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface SettingsViewProps {
  settings: AppSettings;
  onUpdateSettings: (next: AppSettings) => void;
  onResetAllData: () => void;
  focusFeedback?: boolean;
}

const FEEDBACK_EMAIL = 'lalitmohanpanday1234@gmail.com';
const FEEDBACK_TYPES: FeedbackType[] = [
  'Feature Request',
  'Bug Report',
  'General Feedback',
  'Personal Note',
];

// Requested order: M, T, W, T, F, S, S mapped to JS Date.getDay() indexes
const DAY_CHECKBOXES: Array<{ dow: number; short: string; full: string }> = [
  { dow: 1, short: 'M', full: 'Monday' },
  { dow: 2, short: 'T', full: 'Tuesday' },
  { dow: 3, short: 'W', full: 'Wednesday' },
  { dow: 4, short: 'T', full: 'Thursday' },
  { dow: 5, short: 'F', full: 'Friday' },
  { dow: 6, short: 'S', full: 'Saturday' },
  { dow: 0, short: 'S', full: 'Sunday' },
];

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  onUpdateSettings,
  onResetAllData,
  focusFeedback = false,
}) => {
  const lang = settings.language;
  const { isInstallable, isInstalled, install } = usePWAInstall();

  const [feedbackType, setFeedbackType] = useState<FeedbackType>('Feature Request');
  const [feedbackTitle, setFeedbackTitle] = useState('');
  const [feedbackBody, setFeedbackBody] = useState('User mail for Feature Request:\n');
  const [resetConfirm, setResetConfirm] = useState(false);

  useEffect(() => {
    if (focusFeedback) {
      document.getElementById('feedback-section')?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [focusFeedback]);

  const handleFeedbackTypeChange = (nextType: FeedbackType) => {
    setFeedbackType(nextType);
    // Replace or prepend the automatic first-line prefix while preserving user's own lines
    const lines = feedbackBody.split('\n');
    const rest =
      lines[0]?.startsWith('User mail for ') ? lines.slice(1).join('\n') : feedbackBody;
    setFeedbackBody(`User mail for ${nextType}:\n${rest}`);
  };

  const patch = (partial: Partial<AppSettings>) => {
    onUpdateSettings({ ...settings, ...partial });
  };

  const toggleNonWorkingDay = (dow: number) => {
    const exists = settings.nonWorkingDays.includes(dow);
    const next = exists
      ? settings.nonWorkingDays.filter((d) => d !== dow)
      : [...settings.nonWorkingDays, dow];
    patch({ nonWorkingDays: next });
  };

  const subject = encodeURIComponent(
    `[PayTrack - ${feedbackType}] ${feedbackTitle.trim() || 'User Message'}`,
  );
  const body = encodeURIComponent(feedbackBody);
  const gmailUrl = `https://mail.google.com/mail/?view=cm&fs=1&to=${FEEDBACK_EMAIL}&su=${subject}&body=${body}`;
  const mailtoUrl = `mailto:${FEEDBACK_EMAIL}?subject=${subject}&body=${body}`;

  return (
    <div className="space-y-4 pb-8">
      <div>
        <h1 className="font-display text-xl font-bold text-[var(--pt-text)]">
          {t(lang, 'settingsTitle')}
        </h1>
        <p className="text-xs text-[var(--pt-text-muted)]">
          Customize PayTrack appearance, payroll defaults, attendance rules, and PF policy
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* 1. Appearance & Language */}
        <section className="pt-card space-y-4 rounded-2xl p-4 sm:p-5">
          <div className="flex items-center gap-2">
            <Globe className="h-4 w-4 text-[var(--pt-accent)]" />
            <h2 className="font-display text-base font-bold text-[var(--pt-text)]">
              {t(lang, 'appearanceLanguage')}
            </h2>
          </div>

          <div>
            <span className="text-xs font-semibold text-[var(--pt-text-muted)]">
              {t(lang, 'language')}
            </span>
            <div className="mt-1.5 grid grid-cols-2 gap-2">
              {(
                [
                  { id: 'en', label: 'English' },
                  { id: 'hi', label: 'हिन्दी (Hindi)' },
                ] as Array<{ id: Language; label: string }>
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => patch({ language: opt.id })}
                  className={`h-10 rounded-xl border text-xs font-bold transition-colors ${
                    settings.language === opt.id
                      ? 'border-[var(--pt-accent)] bg-[var(--pt-accent-soft)] text-[var(--pt-accent)]'
                      : 'border-[var(--pt-border)] bg-[var(--pt-input-bg)] text-[var(--pt-text-muted)]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="text-xs font-semibold text-[var(--pt-text-muted)]">
              {t(lang, 'theme')}
            </span>
            <div className="mt-1.5 grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'dark', label: t(lang, 'darkMode') },
                  { id: 'warm', label: t(lang, 'warmMode') },
                  { id: 'light', label: t(lang, 'lightMode') },
                ] as Array<{ id: ThemeMode; label: string }>
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => patch({ theme: opt.id })}
                  className={`h-10 rounded-xl border text-xs font-bold transition-colors ${
                    settings.theme === opt.id
                      ? 'border-[var(--pt-accent)] bg-[var(--pt-accent)] text-[#041811]'
                      : 'border-[var(--pt-border)] bg-[var(--pt-input-bg)] text-[var(--pt-text-muted)]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* 2. Salary Defaults */}
        <section className="pt-card space-y-4 rounded-2xl p-4 sm:p-5">
          <div className="flex items-center gap-2">
            <Sliders className="h-4 w-4 text-[var(--pt-accent)]" />
            <h2 className="font-display text-base font-bold text-[var(--pt-text)]">
              {t(lang, 'salaryDefaults')}
            </h2>
          </div>

          <div>
            <span className="text-xs font-semibold text-[var(--pt-text-muted)]">
              {t(lang, 'calculationMethod')}
            </span>
            <div className="mt-1.5 grid grid-cols-2 gap-2">
              {(
                [
                  { id: 'calendar_days', label: t(lang, 'calendarDays') },
                  { id: 'working_days', label: t(lang, 'workingDays') },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => patch({ defaultCalculationMethod: opt.id })}
                  className={`h-10 rounded-xl border text-xs font-bold transition-colors ${
                    settings.defaultCalculationMethod === opt.id
                      ? 'border-[var(--pt-accent)] bg-[var(--pt-accent-soft)] text-[var(--pt-accent)]'
                      : 'border-[var(--pt-border)] bg-[var(--pt-input-bg)] text-[var(--pt-text-muted)]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="text-xs font-semibold text-[var(--pt-text-muted)]">
              {t(lang, 'travelExpenseWhoPay')}
            </span>
            <div className="mt-1.5 grid grid-cols-2 gap-2">
              {(
                [
                  { id: 'employer', label: t(lang, 'employer') },
                  { id: 'employee', label: t(lang, 'employee') },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => patch({ travelExpensePaidBy: opt.id })}
                  className={`h-10 rounded-xl border text-xs font-bold transition-colors ${
                    settings.travelExpensePaidBy === opt.id
                      ? 'border-[var(--pt-accent)] bg-[var(--pt-accent-soft)] text-[var(--pt-accent)]'
                      : 'border-[var(--pt-border)] bg-[var(--pt-input-bg)] text-[var(--pt-text-muted)]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* 3. Attendance Rules & Non-Working Days {M, T, W, T, F, S, S} */}
        <section className="pt-card space-y-4 rounded-2xl p-4 sm:p-5">
          <div className="flex items-center gap-2">
            <CalendarOff className="h-4 w-4 text-[var(--pt-orange)]" />
            <h2 className="font-display text-base font-bold text-[var(--pt-text)]">
              {t(lang, 'attendanceRules')}
            </h2>
          </div>

          <div>
            <label htmlFor="default-att-rule" className="text-xs font-semibold text-[var(--pt-text-muted)]">
              Default Quick-Mark Action
            </label>
            <select
              id="default-att-rule"
              value={settings.defaultAttendanceAction}
              onChange={(e) =>
                patch({ defaultAttendanceAction: e.target.value as AttendanceStatus })
              }
              className="pt-input mt-1.5 h-10 w-full rounded-xl px-3 text-sm font-semibold"
            >
              <option value="present">{t(lang, 'markPresent')}</option>
              <option value="absent">{t(lang, 'markAbsent')}</option>
              <option value="paid_holiday">{t(lang, 'markPaidHoliday')}</option>
              <option value="unpaid_holiday">{t(lang, 'markUnpaidHoliday')}</option>
            </select>
          </div>

          {/* Advanced Attendance Mode ON/OFF */}
          <div className="flex items-center justify-between gap-3 rounded-xl border border-[var(--pt-border)] bg-[var(--pt-surface-soft)]/50 px-3.5 py-3">
            <div>
              <p className="text-sm font-semibold text-[var(--pt-text)]">
                {t(lang, 'advancedAttendanceMode')}
              </p>
              <p className="text-xs text-[var(--pt-text-muted)]">
                {t(lang, 'advancedAttendanceDesc')}
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.advancedAttendanceMode}
              aria-label="Toggle Advanced Attendance Mode"
              onClick={() => patch({ advancedAttendanceMode: !settings.advancedAttendanceMode })}
              className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${
                settings.advancedAttendanceMode ? 'bg-[var(--pt-accent)]' : 'bg-[var(--pt-border-strong)]'
              }`}
            >
              <span
                className={`block h-5 w-5 rounded-full bg-white shadow transition-transform ${
                  settings.advancedAttendanceMode ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          {/* Non-Working Days Checkboxes: M, T, W, T, F, S, S */}
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[var(--pt-text)]">
                {t(lang, 'nonWorkingDays')} *
              </span>
              {settings.nonWorkingDays.length > 0 && (
                <button
                  type="button"
                  onClick={() => patch({ nonWorkingDays: [] })}
                  className="text-[11px] font-semibold text-[var(--pt-accent)] hover:underline"
                >
                  No Weekly Off
                </button>
              )}
            </div>
            <p className="mt-0.5 text-[11px] text-[var(--pt-text-muted)]">
              {t(lang, 'nonWorkingDaysDesc')}
            </p>

            <div className="mt-2.5 grid grid-cols-7 gap-1.5">
              {DAY_CHECKBOXES.map((day) => {
                const checked = settings.nonWorkingDays.includes(day.dow);
                return (
                  <label
                    key={day.full}
                    className={`flex h-11 cursor-pointer flex-col items-center justify-center rounded-xl border text-xs font-bold transition-colors ${
                      checked
                        ? 'border-[var(--pt-orange)] bg-[var(--pt-orange-soft)] text-[var(--pt-orange)]'
                        : 'border-[var(--pt-border)] bg-[var(--pt-input-bg)] text-[var(--pt-text-muted)]'
                    }`}
                  >
                    <input
                      type="checkbox"
                      aria-label={`Non-working day ${day.full}`}
                      checked={checked}
                      onChange={() => toggleNonWorkingDay(day.dow)}
                      className="sr-only"
                    />
                    <span>{day.short}</span>
                    <span className="text-[9px] font-medium">{checked ? 'Off' : 'Work'}</span>
                  </label>
                );
              })}
            </div>

            {settings.nonWorkingDays.length === 0 && (
              <p
                data-testid="no-monthly-off-msg"
                className="mt-2 text-xs font-semibold text-[var(--pt-accent)]"
              >
                {t(lang, 'noMonthlyOff')}
              </p>
            )}
          </div>
        </section>

        {/* 4. PF Defaults */}
        <section className="pt-card space-y-4 rounded-2xl p-4 sm:p-5">
          <div className="flex items-center gap-2">
            <Shield className="h-4 w-4 text-[var(--pt-blue)]" />
            <h2 className="font-display text-base font-bold text-[var(--pt-text)]">
              {t(lang, 'pfDefaults')}
            </h2>
          </div>

          <div>
            <label htmlFor="settings-pf-rule" className="text-xs font-semibold text-[var(--pt-text-muted)]">
              {t(lang, 'pfCalculationRule')} *
            </label>
            <select
              id="settings-pf-rule"
              value={settings.pf.ruleMode}
              onChange={(e) =>
                patch({
                  pf: { ...settings.pf, ruleMode: e.target.value as PFRuleMode },
                })
              }
              className="pt-input mt-1.5 h-10 w-full rounded-xl px-3 text-sm font-semibold"
            >
              <option value="statutory_ceiling">Govt. Rule (Statutory Ceiling Mode)</option>
              <option value="full_wage">Full PF Wage Mode (12% + 12% No Cap)</option>
              <option value="custom_voluntary">Custom Voluntary Mode (PF + VPF)</option>
            </select>
          </div>

          <div>
            <label htmlFor="settings-pf-ceiling" className="text-xs font-semibold text-[var(--pt-text-muted)]">
              {t(lang, 'wageCeilingAmount')} (Default ₹25,000)
            </label>
            <input
              id="settings-pf-ceiling"
              type="number"
              min={0}
              step={500}
              value={settings.pf.wageCeiling}
              onChange={(e) =>
                patch({
                  pf: { ...settings.pf, wageCeiling: Math.max(0, Number(e.target.value) || 0) },
                })
              }
              className="pt-input font-num mt-1.5 h-10 w-full rounded-xl px-3 text-sm font-bold"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="settings-emp-rate" className="text-xs font-semibold text-[var(--pt-text-muted)]">
                {t(lang, 'employeeRate')}
              </label>
              <input
                id="settings-emp-rate"
                type="number"
                min={0}
                max={100}
                step={0.5}
                value={settings.pf.employeeRate}
                onChange={(e) =>
                  patch({
                    pf: { ...settings.pf, employeeRate: Math.max(0, Number(e.target.value) || 0) },
                  })
                }
                className="pt-input font-num mt-1.5 h-10 w-full rounded-xl px-3 text-sm font-bold"
              />
            </div>

            <div>
              <label htmlFor="settings-er-rate" className="text-xs font-semibold text-[var(--pt-text-muted)]">
                {t(lang, 'employerRate')}
              </label>
              <input
                id="settings-er-rate"
                type="number"
                min={0}
                max={100}
                step={0.5}
                value={settings.pf.employerRate}
                onChange={(e) =>
                  patch({
                    pf: { ...settings.pf, employerRate: Math.max(0, Number(e.target.value) || 0) },
                  })
                }
                className="pt-input font-num mt-1.5 h-10 w-full rounded-xl px-3 text-sm font-bold"
              />
            </div>
          </div>

          {settings.pf.ruleMode === 'custom_voluntary' && (
            <div>
              <label htmlFor="settings-vpf-rate" className="text-xs font-semibold text-[var(--pt-text-muted)]">
                {t(lang, 'vpfRate')}
              </label>
              <input
                id="settings-vpf-rate"
                type="number"
                min={0}
                max={88}
                step={1}
                value={settings.pf.vpfRate}
                onChange={(e) =>
                  patch({
                    pf: { ...settings.pf, vpfRate: Math.max(0, Number(e.target.value) || 0) },
                  })
                }
                className="pt-input font-num mt-1.5 h-10 w-full rounded-xl px-3 text-sm font-bold"
              />
            </div>
          )}
        </section>
      </div>

      {/* 5. Suggestions & Feedback (with automatic type prefix + Open in Gmail) */}
      <section id="feedback-section" className="pt-card space-y-4 rounded-2xl p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <MessageSquarePlus className="h-5 w-5 text-[var(--pt-accent)]" />
            <h2 className="font-display text-base font-bold text-[var(--pt-text)]">
              {t(lang, 'suggestionsFeedback')}
            </h2>
          </div>
          <span className="text-xs text-[var(--pt-text-muted)]">{FEEDBACK_EMAIL}</span>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="feedback-type" className="text-xs font-semibold text-[var(--pt-text-muted)]">
              {t(lang, 'feedbackType')}
            </label>
            <select
              id="feedback-type"
              value={feedbackType}
              onChange={(e) => handleFeedbackTypeChange(e.target.value as FeedbackType)}
              className="pt-input mt-1.5 h-10 w-full rounded-xl px-3 text-sm font-semibold"
            >
              {FEEDBACK_TYPES.map((ft) => (
                <option key={ft} value={ft}>
                  {ft}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="feedback-title" className="text-xs font-semibold text-[var(--pt-text-muted)]">
              {t(lang, 'feedbackTitle')}
            </label>
            <input
              id="feedback-title"
              type="text"
              placeholder="Short summary..."
              value={feedbackTitle}
              onChange={(e) => setFeedbackTitle(e.target.value)}
              className="pt-input mt-1.5 h-10 w-full rounded-xl px-3 text-sm"
            />
          </div>
        </div>

        <div>
          <label htmlFor="feedback-desc" className="text-xs font-semibold text-[var(--pt-text-muted)]">
            {t(lang, 'feedbackDesc')}
          </label>
          <textarea
            id="feedback-desc"
            rows={4}
            value={feedbackBody}
            onChange={(e) => setFeedbackBody(e.target.value)}
            className="pt-input mt-1.5 w-full rounded-xl p-3 text-sm leading-relaxed"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <a
            href={gmailUrl}
            target="_blank"
            rel="noopener noreferrer"
            data-testid="open-in-gmail-btn"
            className="inline-flex h-11 items-center gap-2 rounded-xl bg-[var(--pt-accent)] px-5 text-sm font-bold text-[#041811] shadow-sm transition-transform active:scale-[0.99]"
          >
            <Mail className="h-4 w-4" />
            <span>{t(lang, 'openInGmail')}</span>
          </a>

          <a
            href={mailtoUrl}
            className="inline-flex h-11 items-center gap-2 rounded-xl border border-[var(--pt-border-strong)] bg-[var(--pt-surface-soft)] px-4 text-xs font-semibold text-[var(--pt-text)] hover:border-[var(--pt-accent)]"
          >
            Default Mail App (mailto)
          </a>
        </div>
      </section>

      {/* PWA Install & Reset Controls */}
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--pt-border)] bg-[var(--pt-surface)] p-4">
        <div className="flex flex-wrap items-center gap-2">
          {!isInstalled && isInstallable && (
            <button
              type="button"
              onClick={install}
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-[var(--pt-blue)] px-4 text-xs font-bold text-white"
            >
              <Download className="h-4 w-4" />
              <span>Install PayTrack PWA</span>
            </button>
          )}
          <span className="text-xs text-[var(--pt-text-muted)]">
            All payroll records are saved privately in your browser’s localStorage.
          </span>
        </div>

        {resetConfirm ? (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onResetAllData();
                setResetConfirm(false);
              }}
              className="h-9 rounded-xl bg-red-600 px-3 text-xs font-bold text-white"
            >
              Confirm Reset
            </button>
            <button
              type="button"
              onClick={() => setResetConfirm(false)}
              className="h-9 rounded-xl border border-[var(--pt-border)] px-3 text-xs font-semibold text-[var(--pt-text-muted)]"
            >
              Cancel
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setResetConfirm(true)}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[var(--pt-border)] px-3 text-xs font-semibold text-[var(--pt-text-muted)] hover:border-red-500/50 hover:text-red-400"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset Demo Data</span>
          </button>
        )}
      </section>
    </div>
  );
};
