import React, { useMemo, useState } from 'react';
import { ArrowLeft, Calculator, CalendarRange, CheckSquare } from 'lucide-react';
import type {
  AppSettings,
  AttendanceLedger,
  MonthlyRecord,
  TotalSalaryOptions,
} from '../types/payroll';
import { t } from '../utils/i18n';
import {
  calculateCustomTotalSalary,
  calculateMonthlySalary,
  formatINR,
  getMonthLabel,
} from '../utils/payroll';

interface TotalSalaryViewProps {
  currentMonthKey: string;
  monthlyRecords: Record<string, MonthlyRecord>;
  attendanceLedger: AttendanceLedger;
  settings: AppSettings;
  onBack: () => void;
}

type TotalFilter = 'this_month' | 'select_month' | 'this_year' | 'custom_date';

export const TotalSalaryView: React.FC<TotalSalaryViewProps> = ({
  currentMonthKey,
  monthlyRecords,
  attendanceLedger,
  settings,
  onBack,
}) => {
  const lang = settings.language;
  const sortedKeys = useMemo(
    () => Object.keys(monthlyRecords).sort((a, b) => b.localeCompare(a)),
    [monthlyRecords],
  );

  const [filterMode, setFilterMode] = useState<TotalFilter>('this_month');
  const [pickedMonth, setPickedMonth] = useState(currentMonthKey);
  const [customStartDate, setCustomStartDate] = useState('2026-07-01');
  const [customEndDate, setCustomEndDate] = useState('2026-12-31');

  const [options, setOptions] = useState<TotalSalaryOptions>({
    includeBaseGross: true,
    includeOvertime: true,
    includeBonus: true,
    includeIncentivesCommission: true,
    includeArrears: true,
    includeEmployerPF: false,
    deductEmployeePF: true,
    deductAbsentDays: true,
  });

  const filteredKeys = useMemo(() => {
    if (filterMode === 'this_month') return [currentMonthKey];
    if (filterMode === 'select_month') return [pickedMonth];
    if (filterMode === 'this_year') {
      const yr = currentMonthKey.slice(0, 4);
      return sortedKeys.filter((k) => k.startsWith(yr));
    }
    const startMk = customStartDate.slice(0, 7);
    const endMk = customEndDate.slice(0, 7);
    const lo = startMk <= endMk ? startMk : endMk;
    const hi = startMk <= endMk ? endMk : startMk;
    return sortedKeys.filter((k) => k >= lo && k <= hi);
  }, [filterMode, currentMonthKey, pickedMonth, sortedKeys, customStartDate, customEndDate]);

  const summary = useMemo(() => {
    const paired = filteredKeys
      .filter((k) => Boolean(monthlyRecords[k]))
      .map((k) => ({
        config: monthlyRecords[k].salaryConfig,
        result: calculateMonthlySalary(k, monthlyRecords[k].salaryConfig, settings, attendanceLedger),
      }));
    return {
      count: paired.length,
      ...calculateCustomTotalSalary(paired, options),
    };
  }, [filteredKeys, monthlyRecords, settings, attendanceLedger, options]);

  const toggle = (key: keyof TotalSalaryOptions) => {
    setOptions((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div className="space-y-4 pb-6">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[var(--pt-border)] bg-[var(--pt-surface)] px-3 text-xs font-semibold text-[var(--pt-text)] hover:border-[var(--pt-accent)]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>{t(lang, 'back')}</span>
        </button>
        <div>
          <h1 className="font-display text-xl font-bold text-[var(--pt-text)]">
            {t(lang, 'totalSalary')}
          </h1>
          <p className="text-xs text-[var(--pt-text-muted)]">
            Choose exact salary components & date range
          </p>
        </div>
      </div>

      {/* Period Filter Tabs */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {(
          [
            { id: 'this_month', label: 'This Month' },
            { id: 'select_month', label: 'Select Month' },
            { id: 'this_year', label: t(lang, 'thisYear') },
            { id: 'custom_date', label: 'Custom Date' },
          ] as Array<{ id: TotalFilter; label: string }>
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilterMode(tab.id)}
            className={`h-10 rounded-xl border text-xs font-semibold transition-colors ${
              filterMode === tab.id
                ? 'border-[var(--pt-accent)] bg-[var(--pt-accent)] text-[#041811]'
                : 'border-[var(--pt-border)] bg-[var(--pt-surface)] text-[var(--pt-text-muted)] hover:text-[var(--pt-text)]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Contextual Pickers */}
      {filterMode === 'select_month' && (
        <div className="pt-card flex items-center gap-3 rounded-2xl p-3.5">
          <CalendarRange className="h-4 w-4 text-[var(--pt-accent)]" />
          <label className="text-xs font-semibold text-[var(--pt-text-muted)]">Month:</label>
          <select
            aria-label="Choose month for total salary"
            value={pickedMonth}
            onChange={(e) => setPickedMonth(e.target.value)}
            className="pt-input h-9 flex-1 rounded-xl px-3 text-sm font-semibold"
          >
            {sortedKeys.map((mk) => (
              <option key={mk} value={mk}>
                {getMonthLabel(mk, lang)}
              </option>
            ))}
          </select>
        </div>
      )}

      {filterMode === 'custom_date' && (
        <div className="pt-card grid grid-cols-1 gap-3 rounded-2xl p-3.5 sm:grid-cols-2">
          <label className="text-xs font-semibold text-[var(--pt-text-muted)]">
            From Date
            <input
              type="date"
              value={customStartDate}
              onChange={(e) => setCustomStartDate(e.target.value)}
              className="pt-input mt-1 h-10 w-full rounded-xl px-3 text-sm font-semibold"
            />
          </label>
          <label className="text-xs font-semibold text-[var(--pt-text-muted)]">
            To Date
            <input
              type="date"
              value={customEndDate}
              onChange={(e) => setCustomEndDate(e.target.value)}
              className="pt-input mt-1 h-10 w-full rounded-xl px-3 text-sm font-semibold"
            />
          </label>
        </div>
      )}

      {/* Big Focused Total Salary Banner */}
      <section
        style={{ background: 'var(--pt-hero-grad)', borderColor: 'var(--pt-hero-border)' }}
        className="rounded-2xl border-[1.5px] p-6 text-white shadow-xl"
      >
        <div className="flex items-center gap-2 text-xs font-semibold text-emerald-100/90">
          <Calculator className="h-4 w-4" />
          <span>
            {t(lang, 'totalSalary')} ({summary.count} {summary.count === 1 ? 'month' : 'months'})
          </span>
        </div>
        <p
          data-testid="total-salary-figure"
          className="font-display font-num mt-2 text-4xl font-extrabold tracking-tight sm:text-5xl"
        >
          {formatINR(summary.total)}
        </p>
      </section>

      {/* Component Checkboxes + Breakdown */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <section className="pt-card rounded-2xl p-4 sm:p-5">
          <div className="mb-3 flex items-center gap-2">
            <CheckSquare className="h-4 w-4 text-[var(--pt-accent)]" />
            <h2 className="font-display text-base font-bold text-[var(--pt-text)]">
              Include in Total Salary
            </h2>
          </div>

          <div className="space-y-2.5 text-sm">
            {(
              [
                { key: 'includeBaseGross', label: 'Base / Gross Salary', type: 'add' },
                { key: 'includeOvertime', label: 'Overtime (OT)', type: 'add' },
                { key: 'includeBonus', label: 'Bonus', type: 'add' },
                { key: 'includeIncentivesCommission', label: 'Incentives & Commission', type: 'add' },
                { key: 'includeArrears', label: 'Arrears / Outstanding', type: 'add' },
                { key: 'includeEmployerPF', label: 'Employer PF Contribution', type: 'add' },
                { key: 'deductEmployeePF', label: 'Subtract Employee PF Deduction', type: 'sub' },
                { key: 'deductAbsentDays', label: 'Subtract Absent Days Deduction', type: 'sub' },
              ] as Array<{ key: keyof TotalSalaryOptions; label: string; type: 'add' | 'sub' }>
            ).map((item) => (
              <label
                key={item.key}
                className="flex cursor-pointer items-center justify-between rounded-xl border border-[var(--pt-border)] bg-[var(--pt-surface-soft)]/50 px-3.5 py-2.5"
              >
                <span className="flex items-center gap-2.5 font-medium text-[var(--pt-text)]">
                  <input
                    type="checkbox"
                    checked={options[item.key]}
                    onChange={() => toggle(item.key)}
                    className="h-4 w-4 accent-[#00E599]"
                  />
                  <span>{item.label}</span>
                </span>
                <span
                  className={`text-xs font-bold ${
                    item.type === 'add' ? 'text-[var(--pt-accent)]' : 'text-[var(--pt-orange)]'
                  }`}
                >
                  {item.type === 'add' ? '+ Add' : '− Deduct'}
                </span>
              </label>
            ))}
          </div>
        </section>

        <section className="pt-card rounded-2xl p-4 sm:p-5">
          <h2 className="font-display mb-3 text-base font-bold text-[var(--pt-text)]">
            Selected Components Breakdown
          </h2>
          <dl className="divide-y divide-[var(--pt-border)] text-sm">
            <div className="flex justify-between py-2.5">
              <dt className="text-[var(--pt-text-muted)]">Base Gross</dt>
              <dd className="font-num font-semibold">{formatINR(summary.breakdown.baseGross)}</dd>
            </div>
            <div className="flex justify-between py-2.5">
              <dt className="text-[var(--pt-text-muted)]">Overtime (OT)</dt>
              <dd className="font-num font-semibold text-[var(--pt-accent)]">
                +{formatINR(summary.breakdown.overtime)}
              </dd>
            </div>
            <div className="flex justify-between py-2.5">
              <dt className="text-[var(--pt-text-muted)]">Bonus</dt>
              <dd className="font-num font-semibold text-[var(--pt-accent)]">
                +{formatINR(summary.breakdown.bonus)}
              </dd>
            </div>
            <div className="flex justify-between py-2.5">
              <dt className="text-[var(--pt-text-muted)]">Incentives & Commission</dt>
              <dd className="font-num font-semibold text-[var(--pt-accent)]">
                +{formatINR(summary.breakdown.incentivesCommission)}
              </dd>
            </div>
            <div className="flex justify-between py-2.5">
              <dt className="text-[var(--pt-text-muted)]">Arrears</dt>
              <dd className="font-num font-semibold text-[var(--pt-accent)]">
                +{formatINR(summary.breakdown.arrears)}
              </dd>
            </div>
            <div className="flex justify-between py-2.5">
              <dt className="text-[var(--pt-text-muted)]">Employer PF</dt>
              <dd className="font-num font-semibold text-[var(--pt-blue)]">
                +{formatINR(summary.breakdown.employerPF)}
              </dd>
            </div>
            <div className="flex justify-between py-2.5">
              <dt className="text-[var(--pt-text-muted)]">Employee PF Deduction</dt>
              <dd className="font-num font-semibold text-[var(--pt-orange)]">
                -{formatINR(summary.breakdown.employeePFDeduction)}
              </dd>
            </div>
            <div className="flex justify-between py-2.5">
              <dt className="text-[var(--pt-text-muted)]">Absent Days Deduction</dt>
              <dd className="font-num font-semibold text-[var(--pt-orange)]">
                -{formatINR(summary.breakdown.absentDeduction)}
              </dd>
            </div>
          </dl>
        </section>
      </div>
    </div>
  );
};
