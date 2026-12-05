import React, { useMemo, useState } from 'react';
import { Lock, ShieldCheck, TrendingUp, Unlock } from 'lucide-react';
import type {
  AppSettings,
  AttendanceLedger,
  PFRuleMode,
  PFSettings,
  SalaryConfig,
} from '../types/payroll';
import { t } from '../utils/i18n';
import {
  calculateMonthlySalary,
  formatINR,
  getMonthLabel,
  projectPFCorpus,
} from '../utils/payroll';
import { InfoButton } from './InfoTooltip';
import { PFProjectionChart } from './PayrollCharts';

interface PFViewProps {
  monthKey: string;
  config: SalaryConfig;
  onUpdateConfig: (next: SalaryConfig) => void;
  settings: AppSettings;
  onUpdatePFSettings: (next: PFSettings) => void;
  attendanceLedger: AttendanceLedger;
  onKnowMore: (articleId: string) => void;
}

export const PFView: React.FC<PFViewProps> = ({
  monthKey,
  config,
  onUpdateConfig,
  settings,
  onUpdatePFSettings,
  attendanceLedger,
  onKnowMore,
}) => {
  const lang = settings.language;
  const [horizonYears, setHorizonYears] = useState<number>(10);
  const [openingBalance, setOpeningBalance] = useState<number>(145000);

  const result = useMemo(
    () => calculateMonthlySalary(monthKey, config, settings, attendanceLedger),
    [monthKey, config, settings, attendanceLedger],
  );

  const projection = useMemo(
    () =>
      projectPFCorpus(
        result.pf.totalMonthlyPF,
        settings.pf.interestRate,
        horizonYears,
        openingBalance,
      ),
    [result.pf.totalMonthlyPF, settings.pf.interestRate, horizonYears, openingBalance],
  );

  const finalPoint = projection[projection.length - 1];

  const rules: Array<{ id: PFRuleMode; title: string; desc: string }> = [
    {
      id: 'statutory_ceiling',
      title: '1. Statutory Ceiling Mode (Govt. Rule)',
      desc: `PF applies only up to ₹${settings.pf.wageCeiling.toLocaleString('en-IN')}. Above that, capped at ₹${Math.round(
        settings.pf.wageCeiling * ((settings.pf.employeeRate + settings.pf.employerRate) / 100),
      ).toLocaleString('en-IN')} max/mo combined.`,
    },
    {
      id: 'full_wage',
      title: '2. Full PF Wage Mode',
      desc: `${settings.pf.employeeRate}% + ${settings.pf.employerRate}% on full PF wage with no cap. Higher salary = higher PF.`,
    },
    {
      id: 'custom_voluntary',
      title: '3. Custom Voluntary Mode (VPF)',
      desc: `Normal PF + extra ${settings.pf.vpfRate}% voluntary contribution (VPF) on top.`,
    },
  ];

  const patchPF = (partial: Partial<PFSettings>) => {
    onUpdatePFSettings({ ...settings.pf, ...partial });
  };

  return (
    <div className="space-y-4 pb-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="font-display text-xl font-bold text-[var(--pt-text)]">
              EPF & PF Planner
            </h1>
            <InfoButton articleId="pf-deduction" onKnowMore={onKnowMore} lang={lang} />
          </div>
          <p className="text-xs text-[var(--pt-text-muted)]">
            {getMonthLabel(monthKey, lang)} · Active PF Wage: {formatINR(result.pf.pfWage)}
          </p>
        </div>

        {/* Quick Freeze Status Button */}
        <button
          type="button"
          onClick={() => onUpdateConfig({ ...config, pfFrozen: !config.pfFrozen })}
          className={`flex h-9 items-center gap-1.5 rounded-xl px-3 text-xs font-bold transition-colors ${
            config.pfFrozen
              ? 'bg-[var(--pt-blue)] text-white'
              : 'border border-[var(--pt-border-strong)] bg-[var(--pt-surface)] text-[var(--pt-text-muted)]'
          }`}
        >
          {config.pfFrozen ? <Lock className="h-3.5 w-3.5" /> : <Unlock className="h-3.5 w-3.5" />}
          <span>PF Freeze: {config.pfFrozen ? 'ON' : 'OFF'}</span>
        </button>
      </div>

      {/* PF Summary Hero Cards */}
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="pt-card rounded-2xl p-4">
          <p className="text-xs text-[var(--pt-text-muted)]">Employee PF / mo</p>
          <p data-testid="pf-employee-monthly" className="font-num mt-1 text-xl font-extrabold text-[var(--pt-orange)]">
            {formatINR(result.pf.employeePF)}
          </p>
          <p className="mt-0.5 text-[11px] text-[var(--pt-text-subtle)]">
            {result.pf.isFrozen ? 'Frozen fixed amount' : `${settings.pf.employeeRate}% rate`}
          </p>
        </div>

        <div className="pt-card rounded-2xl p-4">
          <p className="text-xs text-[var(--pt-text-muted)]">Employer PF / mo</p>
          <p className="font-num mt-1 text-xl font-extrabold text-[var(--pt-blue)]">
            {formatINR(result.pf.employerPF)}
          </p>
          <p className="mt-0.5 text-[11px] text-[var(--pt-text-subtle)]">
            {settings.pf.employerRate}% company match
          </p>
        </div>

        <div className="pt-card rounded-2xl p-4">
          <p className="text-xs text-[var(--pt-text-muted)]">Voluntary PF (VPF)</p>
          <p className="font-num mt-1 text-xl font-extrabold text-[var(--pt-accent)]">
            {formatINR(result.pf.vpfAmount)}
          </p>
          <p className="mt-0.5 text-[11px] text-[var(--pt-text-subtle)]">
            {settings.pf.ruleMode === 'custom_voluntary' ? `${settings.pf.vpfRate}% extra` : 'Inactive'}
          </p>
        </div>

        <div
          style={{ background: 'var(--pt-hero-grad)', borderColor: 'var(--pt-hero-border)' }}
          className="rounded-2xl border p-4 text-white"
        >
          <p className="text-xs text-emerald-100/90">Total Monthly PF</p>
          <p data-testid="pf-total-monthly" className="font-num mt-1 text-xl font-extrabold">
            {formatINR(result.pf.totalMonthlyPF)}
          </p>
          <p className="mt-0.5 text-[11px] text-emerald-100/80">
            {formatINR(result.yearlyTotalPF)} / year
          </p>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* PF Calculation Rule Selector + Sliders */}
        <section className="pt-card space-y-4 rounded-2xl p-4 sm:p-5 lg:col-span-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-[var(--pt-blue)]" />
              <h2 className="font-display text-base font-bold text-[var(--pt-text)]">
                {t(lang, 'pfCalculationRule')}
              </h2>
            </div>
            <InfoButton articleId="pf-deduction" onKnowMore={onKnowMore} lang={lang} />
          </div>

          <div className="space-y-2.5">
            {rules.map((r) => {
              const active = settings.pf.ruleMode === r.id;
              return (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => patchPF({ ruleMode: r.id })}
                  className={`w-full rounded-2xl border p-3.5 text-left transition-colors ${
                    active
                      ? 'border-[var(--pt-accent)] bg-[var(--pt-accent-soft)]'
                      : 'border-[var(--pt-border)] bg-[var(--pt-surface-soft)]/50 hover:border-[var(--pt-border-strong)]'
                  }`}
                >
                  <p className="text-sm font-bold text-[var(--pt-text)]">{r.title}</p>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--pt-text-muted)]">
                    {r.desc}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Interactive Sliders & Editable Parameters */}
          <div className="space-y-3 border-t border-[var(--pt-border)] pt-3.5 text-xs">
            <div>
              <div className="flex items-center justify-between">
                <label htmlFor="pf-ceiling" className="font-semibold text-[var(--pt-text-muted)]">
                  {t(lang, 'wageCeilingAmount')}
                </label>
                <span className="font-num font-bold text-[var(--pt-text)]">
                  {formatINR(settings.pf.wageCeiling)}
                </span>
              </div>
              <input
                id="pf-ceiling"
                type="number"
                min={0}
                step={500}
                value={settings.pf.wageCeiling}
                onChange={(e) => patchPF({ wageCeiling: Math.max(0, Number(e.target.value) || 0) })}
                className="pt-input font-num mt-1.5 h-10 w-full rounded-xl px-3 text-sm font-bold"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <div className="flex justify-between">
                  <label htmlFor="pf-emp-rate" className="text-[var(--pt-text-muted)]">
                    Employee %
                  </label>
                  <span className="font-num font-bold text-[var(--pt-text)]">
                    {settings.pf.employeeRate}%
                  </span>
                </div>
                <input
                  id="pf-emp-rate"
                  type="range"
                  min={0}
                  max={25}
                  step={0.5}
                  value={settings.pf.employeeRate}
                  onChange={(e) => patchPF({ employeeRate: Number(e.target.value) })}
                  className="pt-slider mt-2 w-full"
                />
              </div>

              <div>
                <div className="flex justify-between">
                  <label htmlFor="pf-er-rate" className="text-[var(--pt-text-muted)]">
                    Employer %
                  </label>
                  <span className="font-num font-bold text-[var(--pt-text)]">
                    {settings.pf.employerRate}%
                  </span>
                </div>
                <input
                  id="pf-er-rate"
                  type="range"
                  min={0}
                  max={25}
                  step={0.5}
                  value={settings.pf.employerRate}
                  onChange={(e) => patchPF({ employerRate: Number(e.target.value) })}
                  className="pt-slider mt-2 w-full"
                />
              </div>
            </div>

            {settings.pf.ruleMode === 'custom_voluntary' && (
              <div>
                <div className="flex justify-between">
                  <label htmlFor="pf-vpf-rate" className="font-semibold text-[var(--pt-accent)]">
                    Extra Voluntary PF (VPF %)
                  </label>
                  <span className="font-num font-bold text-[var(--pt-accent)]">
                    +{settings.pf.vpfRate}%
                  </span>
                </div>
                <input
                  id="pf-vpf-rate"
                  type="range"
                  min={0}
                  max={50}
                  step={1}
                  value={settings.pf.vpfRate}
                  onChange={(e) => patchPF({ vpfRate: Number(e.target.value) })}
                  className="pt-slider mt-2 w-full"
                />
              </div>
            )}
          </div>
        </section>

        {/* Corpus Growth Projection */}
        <section className="pt-card space-y-4 rounded-2xl p-4 sm:p-5 lg:col-span-6">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-[var(--pt-accent)]" />
              <h2 className="font-display text-base font-bold text-[var(--pt-text)]">
                EPF Wealth Projection
              </h2>
            </div>

            <div className="flex gap-1">
              {[5, 10, 20].map((yr) => (
                <button
                  key={yr}
                  type="button"
                  onClick={() => setHorizonYears(yr)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-bold ${
                    horizonYears === yr
                      ? 'bg-[var(--pt-accent)] text-[#041811]'
                      : 'bg-[var(--pt-surface-soft)] text-[var(--pt-text-muted)]'
                  }`}
                >
                  {yr}Y
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <label className="block">
              <span className="text-[var(--pt-text-muted)]">Current PF Balance (₹)</span>
              <input
                type="number"
                min={0}
                step={5000}
                value={openingBalance}
                onChange={(e) => setOpeningBalance(Math.max(0, Number(e.target.value) || 0))}
                className="pt-input font-num mt-1 h-9 w-full rounded-xl px-3 text-sm font-semibold"
              />
            </label>
            <label className="block">
              <span className="text-[var(--pt-text-muted)]">EPFO Interest Rate (%)</span>
              <input
                type="number"
                min={1}
                max={15}
                step={0.05}
                value={settings.pf.interestRate}
                onChange={(e) =>
                  patchPF({ interestRate: Math.max(0, Number(e.target.value) || 8.25) })
                }
                className="pt-input font-num mt-1 h-9 w-full rounded-xl px-3 text-sm font-semibold"
              />
            </label>
          </div>

          <PFProjectionChart points={projection} theme={settings.theme} />

          {finalPoint && (
            <div className="grid grid-cols-3 gap-2 rounded-xl bg-[var(--pt-surface-soft)] p-3 text-xs">
              <div>
                <p className="text-[var(--pt-text-muted)]">After {horizonYears} Years</p>
                <p className="font-num mt-0.5 text-sm font-extrabold text-[var(--pt-accent)]">
                  {formatINR(finalPoint.balance)}
                </p>
              </div>
              <div>
                <p className="text-[var(--pt-text-muted)]">Contributed</p>
                <p className="font-num mt-0.5 text-sm font-bold text-[var(--pt-text)]">
                  {formatINR(finalPoint.contributed)}
                </p>
              </div>
              <div>
                <p className="text-[var(--pt-text-muted)]">Interest Earned</p>
                <p className="font-num mt-0.5 text-sm font-bold text-[var(--pt-blue)]">
                  +{formatINR(finalPoint.interestEarned)}
                </p>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
