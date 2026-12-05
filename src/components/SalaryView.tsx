import React, { useMemo, useState } from 'react';
import {
  ArrowRightLeft,
  Calculator,
  Check,
  FileDown,
  Lock,
  Plus,
  Snowflake,
  Trash2,
  Unlock,
} from 'lucide-react';
import type {
  AppSettings,
  AttendanceLedger,
  CompareScenario,
  PFRuleMode,
  SalaryConfig,
} from '../types/payroll';
import { t } from '../utils/i18n';
import {
  calculateCompareScenario,
  calculateMonthlySalary,
  formatINR,
  getMonthLabel,
} from '../utils/payroll';
import { InfoButton } from './InfoTooltip';

interface SalaryViewProps {
  monthKey: string;
  config: SalaryConfig;
  onUpdateConfig: (next: SalaryConfig) => void;
  settings: AppSettings;
  attendanceLedger: AttendanceLedger;
  compareScenarios: CompareScenario[];
  onUpdateCompareScenarios: (next: CompareScenario[]) => void;
  onKnowMore: (articleId: string) => void;
  onOpenTotalSalary: () => void;
  onExportPDF: () => void;
}

type SalarySectionTab = 'basic' | 'advanced' | 'compare';

export const SalaryView: React.FC<SalaryViewProps> = ({
  monthKey,
  config,
  onUpdateConfig,
  settings,
  attendanceLedger,
  compareScenarios,
  onUpdateCompareScenarios,
  onKnowMore,
  onOpenTotalSalary,
  onExportPDF,
}) => {
  const [activeOption, setActiveOption] = useState<SalarySectionTab>(config.mode || 'basic');
  const [outputTab, setOutputTab] = useState<'month' | 'year'>('month');
  const [calculatedNotice, setCalculatedNotice] = useState(false);
  const [activeCompareIdx, setActiveCompareIdx] = useState(0);
  const [newAddLabel, setNewAddLabel] = useState('');
  const [newAddAmt, setNewAddAmt] = useState('');
  const [newDedLabel, setNewDedLabel] = useState('');
  const [newDedAmt, setNewDedAmt] = useState('');

  const lang = settings.language;

  const result = useMemo(
    () => calculateMonthlySalary(monthKey, config, settings, attendanceLedger),
    [monthKey, config, settings, attendanceLedger],
  );

  const handleOptionSwitch = (opt: SalarySectionTab) => {
    setActiveOption(opt);
    if (opt === 'basic' || opt === 'advanced') {
      if (config.mode !== opt) {
        onUpdateConfig({ ...config, mode: opt });
      }
    }
  };

  const patch = (partial: Partial<SalaryConfig>) => {
    onUpdateConfig({ ...config, ...partial });
  };

  const handleCalculate = () => {
    onUpdateConfig({ ...config });
    setCalculatedNotice(true);
    window.setTimeout(() => setCalculatedNotice(false), 2200);
  };

  // Compare handlers (default 2, max 3)
  const addCompareScenario = () => {
    if (compareScenarios.length >= 3) return;
    const nextIdx = compareScenarios.length + 1;
    const next: CompareScenario = {
      id: `scenario-${Date.now()}`,
      name: `Offer ${String.fromCharCode(64 + nextIdx)}`,
      grossSalary: 75000,
      basicPercent: 45,
      pfRuleMode: settings.pf.ruleMode,
      pfFrozen: false,
      bonusMonthly: 4000,
      overtimeHours: 0,
      otherDeductions: 200,
      absentDays: 0,
    };
    onUpdateCompareScenarios([...compareScenarios, next]);
    setActiveCompareIdx(compareScenarios.length);
  };

  const removeCompareScenario = (id: string) => {
    if (compareScenarios.length <= 2) return;
    const next = compareScenarios.filter((s) => s.id !== id);
    onUpdateCompareScenarios(next);
    setActiveCompareIdx((prev) => Math.min(prev, next.length - 1));
  };

  const updateCompareScenario = (id: string, partial: Partial<CompareScenario>) => {
    onUpdateCompareScenarios(
      compareScenarios.map((s) => (s.id === id ? { ...s, ...partial } : s)),
    );
  };

  const comparedResults = useMemo(
    () =>
      compareScenarios.map((sc) => ({
        scenario: sc,
        calc: calculateCompareScenario(sc, settings),
      })),
    [compareScenarios, settings],
  );

  const bestNet = Math.max(...comparedResults.map((c) => c.calc.monthlyNet), 0);

  const addCustomAddition = () => {
    const label = newAddLabel.trim();
    const amount = Number(newAddAmt);
    if (!label || !Number.isFinite(amount) || amount <= 0) return;
    patch({
      customAdditions: [
        ...config.customAdditions,
        { id: `add-${Date.now()}`, label, amount: Math.round(amount) },
      ],
    });
    setNewAddLabel('');
    setNewAddAmt('');
  };

  const addCustomDeduction = () => {
    const label = newDedLabel.trim();
    const amount = Number(newDedAmt);
    if (!label || !Number.isFinite(amount) || amount <= 0) return;
    patch({
      customDeductions: [
        ...config.customDeductions,
        { id: `ded-${Date.now()}`, label, amount: Math.round(amount) },
      ],
    });
    setNewDedLabel('');
    setNewDedAmt('');
  };

  const mult = outputTab === 'year' ? 12 : 1;

  return (
    <div className="space-y-4 pb-6">
      {/* Top Bar: Salary Options (Basic | Advanced | Compare) + Total Salary shortcut */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-xl font-bold text-[var(--pt-text)]">
            {t(lang, 'salaryOptions')}
          </h1>
          <p className="text-xs text-[var(--pt-text-muted)]">
            {getMonthLabel(monthKey, lang)} · {result.attendance.presentDays}/{result.attendance.workingDays} present ·{' '}
            {result.attendance.absentDays} absent
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenTotalSalary}
          className="flex h-10 items-center gap-2 rounded-xl border border-[var(--pt-border-strong)] bg-[var(--pt-surface)] px-3.5 text-xs font-semibold text-[var(--pt-text)] transition-colors hover:border-[var(--pt-accent)] whitespace-nowrap"
        >
          <Calculator className="h-4 w-4 text-[var(--pt-accent)]" />
          <span>{t(lang, 'totalSalary')}</span>
        </button>
      </div>

      {/* Mode Switcher: Basic (default) / Advanced / Compare */}
      <div
        role="tablist"
        aria-label="Salary options modes"
        className="grid grid-cols-3 gap-1.5 rounded-2xl border border-[var(--pt-border)] bg-[var(--pt-surface)] p-1.5"
      >
        {(
          [
            { id: 'basic', label: t(lang, 'basicMode') },
            { id: 'advanced', label: t(lang, 'advancedMode') },
            { id: 'compare', label: t(lang, 'compareMode') },
          ] as Array<{ id: SalarySectionTab; label: string }>
        ).map((tab) => {
          const active = activeOption === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => handleOptionSwitch(tab.id)}
              className={`h-10 rounded-xl text-sm font-semibold transition-all whitespace-nowrap ${
                active
                  ? 'bg-[var(--pt-accent)] text-[#041811] shadow-sm'
                  : 'text-[var(--pt-text-muted)] hover:bg-[var(--pt-surface-soft)] hover:text-[var(--pt-text)]'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* COMPARE TAB */}
      {activeOption === 'compare' ? (
        <div className="space-y-4">
          {/* Scenario Tabs Bar (2 by default + "+" button up to max 3) */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              {compareScenarios.map((sc, idx) => (
                <div key={sc.id} className="flex items-center">
                  <button
                    type="button"
                    onClick={() => setActiveCompareIdx(idx)}
                    className={`flex h-10 items-center gap-2 rounded-xl border px-3.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                      activeCompareIdx === idx
                        ? 'border-[var(--pt-accent)] bg-[var(--pt-accent-soft)] text-[var(--pt-accent)]'
                        : 'border-[var(--pt-border)] bg-[var(--pt-surface)] text-[var(--pt-text-muted)] hover:text-[var(--pt-text)]'
                    }`}
                  >
                    <span>{sc.name || `Plan ${idx + 1}`}</span>
                  </button>
                  {compareScenarios.length > 2 && (
                    <button
                      type="button"
                      onClick={() => removeCompareScenario(sc.id)}
                      aria-label={`Remove ${sc.name}`}
                      className="ml-1 inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--pt-text-muted)] hover:bg-red-500/15 hover:text-red-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              ))}

              <button
                type="button"
                onClick={addCompareScenario}
                disabled={compareScenarios.length >= 3}
                aria-label="Add comparison plan"
                className="flex h-10 items-center gap-1.5 rounded-xl border border-dashed border-[var(--pt-border-strong)] px-3 text-xs font-semibold text-[var(--pt-text)] transition-colors hover:border-[var(--pt-accent)] hover:text-[var(--pt-accent)] disabled:cursor-not-allowed disabled:opacity-45"
              >
                <Plus className="h-4 w-4" />
                <span>{compareScenarios.length >= 3 ? 'Max 3' : t(lang, 'addScenario')}</span>
              </button>
            </div>
            <span className="text-xs text-[var(--pt-text-muted)]">{t(lang, 'compareLimitNote')}</span>
          </div>

          {/* Scenario Editor Cards (side-by-side on desktop, active tab on mobile) */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            {compareScenarios.map((sc, idx) => {
              const calc = comparedResults[idx].calc;
              const isBest = calc.monthlyNet === bestNet && bestNet > 0;
              return (
                <div
                  key={sc.id}
                  className={`pt-card rounded-2xl p-4 ${
                    idx !== activeCompareIdx ? 'hidden lg:block' : 'block'
                  } ${isBest ? 'border-[var(--pt-accent)]/60' : ''}`}
                >
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <input
                      type="text"
                      aria-label={`Scenario ${idx + 1} name`}
                      value={sc.name}
                      onChange={(e) => updateCompareScenario(sc.id, { name: e.target.value })}
                      className="pt-input w-full rounded-lg px-2.5 py-1.5 text-sm font-bold"
                    />
                    {isBest && (
                      <span className="shrink-0 text-xs font-bold text-[var(--pt-accent)]">
                        Best Net
                      </span>
                    )}
                  </div>

                  <div className="space-y-3 text-xs">
                    <label className="block">
                      <span className="text-[var(--pt-text-muted)]">Monthly Gross (₹)</span>
                      <input
                        type="number"
                        min={0}
                        value={sc.grossSalary}
                        onChange={(e) =>
                          updateCompareScenario(sc.id, { grossSalary: Number(e.target.value) || 0 })
                        }
                        className="pt-input font-num mt-1 w-full rounded-xl px-3 py-2 text-sm font-semibold"
                      />
                    </label>

                    <div className="grid grid-cols-2 gap-2.5">
                      <label className="block">
                        <span className="text-[var(--pt-text-muted)]">Basic %</span>
                        <input
                          type="number"
                          min={10}
                          max={100}
                          value={sc.basicPercent}
                          onChange={(e) =>
                            updateCompareScenario(sc.id, {
                              basicPercent: Number(e.target.value) || 40,
                            })
                          }
                          className="pt-input font-num mt-1 w-full rounded-xl px-3 py-2 text-sm font-semibold"
                        />
                      </label>
                      <label className="block">
                        <span className="text-[var(--pt-text-muted)]">Monthly Bonus (₹)</span>
                        <input
                          type="number"
                          min={0}
                          value={sc.bonusMonthly}
                          onChange={(e) =>
                            updateCompareScenario(sc.id, {
                              bonusMonthly: Number(e.target.value) || 0,
                            })
                          }
                          className="pt-input font-num mt-1 w-full rounded-xl px-3 py-2 text-sm font-semibold"
                        />
                      </label>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <label className="block">
                        <span className="text-[var(--pt-text-muted)]">PF Rule</span>
                        <select
                          value={sc.pfRuleMode}
                          onChange={(e) =>
                            updateCompareScenario(sc.id, {
                              pfRuleMode: e.target.value as PFRuleMode,
                            })
                          }
                          className="pt-input mt-1 w-full rounded-xl px-2.5 py-2 text-xs font-semibold"
                        >
                          <option value="statutory_ceiling">Govt. Ceiling</option>
                          <option value="full_wage">Full Wage</option>
                          <option value="custom_voluntary">Custom VPF</option>
                        </select>
                      </label>

                      <label className="block">
                        <span className="text-[var(--pt-text-muted)]">Other Ded. (₹)</span>
                        <input
                          type="number"
                          min={0}
                          value={sc.otherDeductions}
                          onChange={(e) =>
                            updateCompareScenario(sc.id, {
                              otherDeductions: Number(e.target.value) || 0,
                            })
                          }
                          className="pt-input font-num mt-1 w-full rounded-xl px-3 py-2 text-sm font-semibold"
                        />
                      </label>
                    </div>

                    <div className="flex items-center justify-between rounded-xl bg-[var(--pt-surface-soft)] px-3 py-2">
                      <span className="font-medium text-[var(--pt-text)]">Freeze PF</span>
                      <button
                        type="button"
                        onClick={() => updateCompareScenario(sc.id, { pfFrozen: !sc.pfFrozen })}
                        className={`flex h-7 items-center gap-1 rounded-lg px-2.5 text-xs font-semibold ${
                          sc.pfFrozen
                            ? 'bg-[var(--pt-blue)] text-white'
                            : 'bg-[var(--pt-surface)] text-[var(--pt-text-muted)]'
                        }`}
                      >
                        <Snowflake className="h-3.5 w-3.5" />
                        {sc.pfFrozen ? 'Frozen' : 'Off'}
                      </button>
                    </div>

                    <div className="border-t border-[var(--pt-border)] pt-3">
                      <div className="flex items-center justify-between">
                        <span className="text-[var(--pt-text-muted)]">Monthly In-Hand</span>
                        <span className="font-num text-base font-extrabold text-[var(--pt-accent)]">
                          {formatINR(calc.monthlyNet)}
                        </span>
                      </div>
                      <div className="mt-1 flex items-center justify-between text-[var(--pt-text-muted)]">
                        <span>Yearly In-Hand</span>
                        <span className="font-num font-semibold text-[var(--pt-text)]">
                          {formatINR(calc.yearlyNet)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Side-by-Side Comparison Summary Matrix */}
          <section className="pt-card overflow-x-auto rounded-2xl p-4">
            <div className="mb-3 flex items-center gap-2">
              <ArrowRightLeft className="h-4 w-4 text-[var(--pt-accent)]" />
              <h2 className="font-display text-base font-bold text-[var(--pt-text)]">
                Side-by-Side Comparison ({compareScenarios.length} Plans)
              </h2>
            </div>

            <table className="w-full min-w-[460px] text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-[var(--pt-border)] text-[var(--pt-text-muted)]">
                  <th className="py-2.5 font-semibold">Metric</th>
                  {comparedResults.map(({ scenario }) => (
                    <th key={scenario.id} className="py-2.5 text-right font-bold text-[var(--pt-text)]">
                      {scenario.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--pt-border)] font-num">
                <tr>
                  <td className="py-2.5 font-sans text-[var(--pt-text-muted)]">Monthly Gross</td>
                  {comparedResults.map(({ scenario, calc }) => (
                    <td key={scenario.id} className="py-2.5 text-right font-semibold">
                      {formatINR(calc.monthlyGross)}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-2.5 font-sans text-[var(--pt-text-muted)]">Employee PF / mo</td>
                  {comparedResults.map(({ scenario, calc }) => (
                    <td key={scenario.id} className="py-2.5 text-right text-[var(--pt-orange)]">
                      {formatINR(calc.monthlyEmployeePF)}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-2.5 font-sans text-[var(--pt-text-muted)]">Employer PF / mo</td>
                  {comparedResults.map(({ scenario, calc }) => (
                    <td key={scenario.id} className="py-2.5 text-right text-[var(--pt-blue)]">
                      {formatINR(calc.monthlyEmployerPF)}
                    </td>
                  ))}
                </tr>
                <tr className="bg-[var(--pt-accent-soft)]/50">
                  <td className="py-3 font-sans font-bold text-[var(--pt-text)]">Monthly In-Hand</td>
                  {comparedResults.map(({ scenario, calc }) => (
                    <td
                      key={scenario.id}
                      className="py-3 text-right font-extrabold text-[var(--pt-accent)]"
                    >
                      {formatINR(calc.monthlyNet)}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-2.5 font-sans text-[var(--pt-text-muted)]">Yearly In-Hand</td>
                  {comparedResults.map(({ scenario, calc }) => (
                    <td key={scenario.id} className="py-2.5 text-right font-bold">
                      {formatINR(calc.yearlyNet)}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-2.5 font-sans text-[var(--pt-text-muted)]">Estimated Annual CTC</td>
                  {comparedResults.map(({ scenario, calc }) => (
                    <td key={scenario.id} className="py-2.5 text-right font-semibold">
                      {formatINR(calc.yearlyCTC)}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </section>
        </div>
      ) : (
        /* BASIC & ADVANCED MODES + SALARY OUTPUT */
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-start">
          {/* LEFT: Inputs (Basic or Advanced 2-part Additions + Deductions) */}
          <div className="space-y-4 lg:col-span-7">
            {activeOption === 'basic' ? (
              <section className="pt-card space-y-4 rounded-2xl p-4 sm:p-5">
                {/* Total Salary (Gross Salary) */}
                <div>
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="basic-gross"
                      className="text-sm font-semibold text-[var(--pt-text)]"
                    >
                      Total Salary ({t(lang, 'grossSalary')})
                    </label>
                    <InfoButton articleId="gross-salary" onKnowMore={onKnowMore} lang={lang} />
                  </div>
                  <div className="relative mt-1.5">
                    <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-[var(--pt-text-muted)]">
                      ₹
                    </span>
                    <input
                      id="basic-gross"
                      type="number"
                      min={0}
                      value={config.grossSalary}
                      onChange={(e) => {
                        const val = Number(e.target.value) || 0;
                        patch({
                          grossSalary: val,
                          basicSalary: Math.round(val * (config.basicPercent / 100)),
                        });
                      }}
                      className="pt-input font-num h-12 w-full rounded-xl pl-8 pr-4 text-base font-bold"
                    />
                  </div>
                </div>

                {/* In-Hand Salary Live Preview */}
                <div className="flex items-center justify-between rounded-xl border border-[var(--pt-accent)]/35 bg-[var(--pt-accent-soft)] px-4 py-3">
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-semibold text-[var(--pt-text-muted)]">
                        {t(lang, 'netSalaryInHand')}
                      </span>
                      <InfoButton articleId="net-salary" onKnowMore={onKnowMore} lang={lang} />
                    </div>
                    <p
                      data-testid="basic-inhand-preview"
                      className="font-num text-2xl font-extrabold text-[var(--pt-accent)]"
                    >
                      {formatINR(result.netSalary)}
                    </p>
                  </div>
                  <div className="text-right text-xs text-[var(--pt-text-muted)]">
                    <p>Basic ({config.basicPercent}%)</p>
                    <p className="font-num font-semibold text-[var(--pt-text)]">
                      {formatINR(result.pf.pfWage)}
                    </p>
                  </div>
                </div>

                {/* Monthly PF Deduction + FREEZE toggle right next to it */}
                <div className="rounded-xl border border-[var(--pt-border)] bg-[var(--pt-surface-soft)]/60 p-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <span className="text-sm font-semibold text-[var(--pt-text)]">
                        Monthly PF Deduction
                      </span>
                      <InfoButton articleId="pf-freeze" onKnowMore={onKnowMore} lang={lang} />
                    </div>

                    <button
                      type="button"
                      role="switch"
                      aria-checked={config.pfFrozen}
                      aria-label="Freeze monthly PF deduction"
                      onClick={() => {
                        const nextFrozen = !config.pfFrozen;
                        patch({
                          pfFrozen: nextFrozen,
                          frozenPfAmount:
                            nextFrozen && config.frozenPfAmount <= 0
                              ? result.pf.employeePF || 2880
                              : config.frozenPfAmount,
                        });
                      }}
                      className={`flex h-9 items-center gap-1.5 rounded-xl px-3 text-xs font-bold transition-colors ${
                        config.pfFrozen
                          ? 'bg-[var(--pt-blue)] text-white shadow-sm'
                          : 'border border-[var(--pt-border-strong)] bg-[var(--pt-surface)] text-[var(--pt-text-muted)] hover:text-[var(--pt-text)]'
                      }`}
                    >
                      {config.pfFrozen ? (
                        <Lock className="h-3.5 w-3.5" />
                      ) : (
                        <Unlock className="h-3.5 w-3.5" />
                      )}
                      <span>
                        {t(lang, 'freeze')}: {config.pfFrozen ? 'ON' : 'OFF'}
                      </span>
                    </button>
                  </div>

                  {config.pfFrozen ? (
                    <div className="mt-2.5 space-y-1.5">
                      <label className="block text-xs text-[var(--pt-text-muted)]">
                        Frozen PF Amount (₹) — stays fixed even with 1 or 20 absent days
                      </label>
                      <input
                        type="number"
                        aria-label="Frozen PF amount"
                        min={0}
                        value={config.frozenPfAmount}
                        onChange={(e) =>
                          patch({ frozenPfAmount: Math.max(0, Number(e.target.value) || 0) })
                        }
                        className="pt-input font-num h-10 w-full rounded-xl px-3 text-sm font-bold"
                      />
                    </div>
                  ) : (
                    <p className="mt-2 text-xs text-[var(--pt-text-muted)]">
                      Auto-calculated ({settings.pf.employeeRate}% on earned PF wage) ={' '}
                      <strong className="font-num text-[var(--pt-text)]">
                        {formatINR(result.pf.employeePF)}
                      </strong>
                    </p>
                  )}
                </div>

                {/* Calculation Method */}
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-[var(--pt-text)]">
                      {t(lang, 'calculationMethod')}
                    </span>
                    <InfoButton articleId="overtime-method" onKnowMore={onKnowMore} lang={lang} />
                  </div>
                  <div className="mt-1.5 grid grid-cols-2 gap-2">
                    {(
                      [
                        { id: 'working_days', label: t(lang, 'workingDays') },
                        { id: 'calendar_days', label: t(lang, 'calendarDays') },
                      ] as const
                    ).map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => patch({ calculationMethod: m.id })}
                        className={`h-10 rounded-xl border text-xs font-semibold transition-colors ${
                          config.calculationMethod === m.id
                            ? 'border-[var(--pt-accent)] bg-[var(--pt-accent-soft)] text-[var(--pt-accent)]'
                            : 'border-[var(--pt-border)] bg-[var(--pt-input-bg)] text-[var(--pt-text-muted)]'
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Overtime: Hours + Auto-detected / Editable Per-Hour Wage */}
                <div className="space-y-3 rounded-xl border border-[var(--pt-border)] bg-[var(--pt-surface-soft)]/50 p-3.5">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-[var(--pt-text)]">
                      {t(lang, 'overtime')}
                    </span>
                    <span className="font-num text-xs font-bold text-[var(--pt-accent)]">
                      +{formatINR(result.overtimePay)}
                    </span>
                  </div>

                  <div>
                    <div className="flex items-center justify-between text-xs text-[var(--pt-text-muted)]">
                      <label htmlFor="ot-hours">{t(lang, 'hours')}</label>
                      <span className="font-num font-bold text-[var(--pt-text)]">
                        {config.overtimeHours} hrs
                      </span>
                    </div>
                    <div className="mt-1.5 flex items-center gap-3">
                      <input
                        type="range"
                        min={0}
                        max={80}
                        step={0.5}
                        aria-label="Overtime hours slider"
                        value={config.overtimeHours}
                        onChange={(e) => patch({ overtimeHours: Number(e.target.value) })}
                        className="pt-slider flex-1"
                      />
                      <input
                        id="ot-hours"
                        type="number"
                        min={0}
                        step={0.5}
                        value={config.overtimeHours}
                        onChange={(e) =>
                          patch({ overtimeHours: Math.max(0, Number(e.target.value) || 0) })
                        }
                        className="pt-input font-num h-9 w-20 rounded-lg px-2.5 text-center text-sm font-semibold"
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between text-xs">
                      <label htmlFor="ot-rate" className="text-[var(--pt-text-muted)]">
                        {t(lang, 'perHourWage')} (₹/hr)
                      </label>
                      <label className="flex cursor-pointer items-center gap-1.5 text-[var(--pt-text-muted)]">
                        <input
                          type="checkbox"
                          checked={config.overtimeAutoRate}
                          onChange={(e) =>
                            patch({
                              overtimeAutoRate: e.target.checked,
                              overtimeCustomRate: result.overtimeHourlyRate,
                            })
                          }
                          className="accent-[#00E599]"
                        />
                        <span>{t(lang, 'autoDetected')}</span>
                      </label>
                    </div>
                    <input
                      id="ot-rate"
                      type="number"
                      min={0}
                      step={1}
                      value={
                        config.overtimeAutoRate
                          ? result.overtimeHourlyRate
                          : config.overtimeCustomRate
                      }
                      onChange={(e) =>
                        patch({
                          overtimeAutoRate: false,
                          overtimeCustomRate: Math.max(0, Number(e.target.value) || 0),
                        })
                      }
                      className="pt-input font-num mt-1.5 h-10 w-full rounded-xl px-3 text-sm font-semibold"
                    />
                  </div>
                </div>

                {/* Primary Calculate CTA */}
                <button
                  type="button"
                  onClick={handleCalculate}
                  className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[var(--pt-accent)] text-sm font-bold text-[#041811] shadow-md transition-transform active:scale-[0.99]"
                >
                  {calculatedNotice ? (
                    <>
                      <Check className="h-4 w-4" />
                      <span>Calculated & Saved</span>
                    </>
                  ) : (
                    <>
                      <Calculator className="h-4 w-4" />
                      <span>{t(lang, 'calculate')}</span>
                    </>
                  )}
                </button>
              </section>
            ) : (
              /* ADVANCED MODE — 2-Part Salary Configuration: Additions + Deductions */
              <div className="space-y-4">
                <div className="rounded-xl border border-[var(--pt-border)] bg-[var(--pt-surface-soft)] px-4 py-2.5 text-xs font-medium text-[var(--pt-text-muted)]">
                  Gross Earnings (<strong className="font-num text-[var(--pt-text)]">{formatINR(result.earnedGross)}</strong>) − Deductions (<strong className="font-num text-[var(--pt-orange)]">{formatINR(result.totalDeductions)}</strong>) = Net In-Hand (<strong className="font-num text-[var(--pt-accent)]">{formatINR(result.netSalary)}</strong>)
                </div>

                {/* Part 1: Additions */}
                <section className="pt-card space-y-3 rounded-2xl p-4 sm:p-5">
                  <div className="flex items-center justify-between border-b border-[var(--pt-border)] pb-2.5">
                    <h2 className="font-display text-base font-bold text-[var(--pt-accent)]">
                      1. {t(lang, 'additions')}
                    </h2>
                    <InfoButton articleId="hra-da" onKnowMore={onKnowMore} lang={lang} />
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {(
                      [
                        { key: 'ctcAnnual', label: 'CTC (Annual)', info: 'ctc' },
                        { key: 'basicSalary', label: 'Basic Salary', info: 'basic-salary' },
                        { key: 'hra', label: 'HRA (House Rent)', info: 'hra-da' },
                        { key: 'da', label: 'DA (Dearness Allowance)', info: 'hra-da' },
                        {
                          key: 'conveyanceAllowance',
                          label: `Conveyance / Travel (${settings.travelExpensePaidBy === 'employer' ? 'Employer pays' : 'Employee pays'})`,
                        },
                        { key: 'medicalAllowance', label: 'Medical Allowance' },
                        { key: 'lta', label: 'LTA (Leave Travel)' },
                        { key: 'childrenEducationAllowance', label: 'Children Education Allowance' },
                        { key: 'specialAllowance', label: 'Special Allowance' },
                        { key: 'bonus', label: 'Bonus' },
                        { key: 'commission', label: 'Commission' },
                        { key: 'incentives', label: 'Incentives' },
                        { key: 'arrears', label: 'Arrears / Amount Outstanding' },
                      ] as Array<{ key: keyof SalaryConfig; label: string; info?: string }>
                    ).map((field) => (
                      <div key={field.key}>
                        <div className="flex items-center justify-between">
                          <label className="text-xs font-medium text-[var(--pt-text-muted)]">
                            {field.label}
                          </label>
                          {field.info && (
                            <InfoButton articleId={field.info} onKnowMore={onKnowMore} lang={lang} />
                          )}
                        </div>
                        <input
                          type="number"
                          min={0}
                          value={Number(config[field.key] || 0)}
                          onChange={(e) =>
                            patch({ [field.key]: Math.max(0, Number(e.target.value) || 0) } as Partial<SalaryConfig>)
                          }
                          className="pt-input font-num mt-1 h-10 w-full rounded-xl px-3 text-sm font-semibold"
                        />
                      </div>
                    ))}

                    {/* Holidays Paid vs Unpaid */}
                    <div>
                      <label className="text-xs font-medium text-[var(--pt-text-muted)]">
                        Paid Holidays (Days)
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={31}
                        value={config.holidaysPaid}
                        onChange={(e) =>
                          patch({ holidaysPaid: Math.max(0, Number(e.target.value) || 0) })
                        }
                        className="pt-input font-num mt-1 h-10 w-full rounded-xl px-3 text-sm font-semibold"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-medium text-[var(--pt-text-muted)]">
                        Unpaid Holidays (Days)
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={31}
                        value={config.holidaysUnpaid}
                        onChange={(e) =>
                          patch({ holidaysUnpaid: Math.max(0, Number(e.target.value) || 0) })
                        }
                        className="pt-input font-num mt-1 h-10 w-full rounded-xl px-3 text-sm font-semibold"
                      />
                    </div>
                  </div>

                  {/* Custom Additions */}
                  {config.customAdditions.length > 0 && (
                    <div className="space-y-1.5 pt-2">
                      {config.customAdditions.map((item) => (
                        <div
                          key={item.id}
                          className="flex items-center justify-between rounded-xl bg-[var(--pt-surface-soft)] px-3 py-2 text-xs"
                        >
                          <span className="font-medium text-[var(--pt-text)]">{item.label}</span>
                          <div className="flex items-center gap-2">
                            <span className="font-num font-bold text-[var(--pt-accent)]">
                              +{formatINR(item.amount)}
                            </span>
                            <button
                              type="button"
                              aria-label={`Remove ${item.label}`}
                              onClick={() =>
                                patch({
                                  customAdditions: config.customAdditions.filter(
                                    (c) => c.id !== item.id,
                                  ),
                                })
                              }
                              className="text-[var(--pt-text-muted)] hover:text-red-400"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="flex flex-wrap gap-2 pt-2">
                    <input
                      type="text"
                      placeholder="Custom addition label"
                      value={newAddLabel}
                      onChange={(e) => setNewAddLabel(e.target.value)}
                      className="pt-input h-9 flex-1 rounded-xl px-3 text-xs"
                    />
                    <input
                      type="number"
                      placeholder="₹ Amount"
                      value={newAddAmt}
                      onChange={(e) => setNewAddAmt(e.target.value)}
                      className="pt-input font-num h-9 w-28 rounded-xl px-3 text-xs"
                    />
                    <button
                      type="button"
                      onClick={addCustomAddition}
                      className="flex h-9 items-center gap-1 rounded-xl bg-[var(--pt-surface-soft)] px-3 text-xs font-semibold text-[var(--pt-accent)] hover:bg-[var(--pt-accent-soft)]"
                    >
                      <Plus className="h-3.5 w-3.5" /> Add
                    </button>
                  </div>
                </section>

                {/* Part 2: Deductions */}
                <section className="pt-card space-y-3 rounded-2xl p-4 sm:p-5">
                  <div className="flex items-center justify-between border-b border-[var(--pt-border)] pb-2.5">
                    <h2 className="font-display text-base font-bold text-[var(--pt-orange)]">
                      2. {t(lang, 'deductions')}
                    </h2>
                    <InfoButton articleId="pf-deduction" onKnowMore={onKnowMore} lang={lang} />
                  </div>

                  {/* Monthly PF Deduction with Freeze right next to it */}
                  <div className="rounded-xl border border-[var(--pt-border)] bg-[var(--pt-surface-soft)]/60 p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-semibold text-[var(--pt-text)]">
                          Monthly PF Deduction
                        </span>
                        <InfoButton articleId="pf-freeze" onKnowMore={onKnowMore} lang={lang} />
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={config.pfFrozen}
                        onClick={() => patch({ pfFrozen: !config.pfFrozen })}
                        className={`flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-bold ${
                          config.pfFrozen
                            ? 'bg-[var(--pt-blue)] text-white'
                            : 'border border-[var(--pt-border-strong)] bg-[var(--pt-surface)] text-[var(--pt-text-muted)]'
                        }`}
                      >
                        <Snowflake className="h-3.5 w-3.5" />
                        {t(lang, 'freeze')}: {config.pfFrozen ? 'ON' : 'OFF'}
                      </button>
                    </div>
                    {config.pfFrozen ? (
                      <input
                        type="number"
                        aria-label="Advanced frozen PF amount"
                        min={0}
                        value={config.frozenPfAmount}
                        onChange={(e) =>
                          patch({ frozenPfAmount: Math.max(0, Number(e.target.value) || 0) })
                        }
                        className="pt-input font-num mt-2 h-10 w-full rounded-xl px-3 text-sm font-bold"
                      />
                    ) : (
                      <p className="mt-1.5 text-xs text-[var(--pt-text-muted)]">
                        Pro-rata PF ({settings.pf.employeeRate}%):{' '}
                        <strong className="font-num text-[var(--pt-text)]">
                          {formatINR(result.pf.employeePF)}
                        </strong>
                      </p>
                    )}
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {(
                      [
                        { key: 'professionalTax', label: 'Professional Tax (PT)' },
                        { key: 'esi', label: 'ESI Contribution' },
                        { key: 'tds', label: 'Income Tax / TDS' },
                        { key: 'loanRecovery', label: 'Loan / Advance Recovery' },
                      ] as Array<{ key: keyof SalaryConfig; label: string }>
                    ).map((field) => (
                      <div key={field.key}>
                        <label className="text-xs font-medium text-[var(--pt-text-muted)]">
                          {field.label}
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={Number(config[field.key] || 0)}
                          onChange={(e) =>
                            patch({ [field.key]: Math.max(0, Number(e.target.value) || 0) } as Partial<SalaryConfig>)
                          }
                          className="pt-input font-num mt-1 h-10 w-full rounded-xl px-3 text-sm font-semibold"
                        />
                      </div>
                    ))}
                  </div>

                  {config.customDeductions.length > 0 && (
                    <div className="space-y-1.5 pt-2">
                      {config.customDeductions.map((item) => (
                        <div
                          key={item.id}
                          className="flex items-center justify-between rounded-xl bg-[var(--pt-surface-soft)] px-3 py-2 text-xs"
                        >
                          <span className="font-medium text-[var(--pt-text)]">{item.label}</span>
                          <div className="flex items-center gap-2">
                            <span className="font-num font-bold text-[var(--pt-orange)]">
                              -{formatINR(item.amount)}
                            </span>
                            <button
                              type="button"
                              aria-label={`Remove ${item.label}`}
                              onClick={() =>
                                patch({
                                  customDeductions: config.customDeductions.filter(
                                    (c) => c.id !== item.id,
                                  ),
                                })
                              }
                              className="text-[var(--pt-text-muted)] hover:text-red-400"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="flex flex-wrap gap-2 pt-2">
                    <input
                      type="text"
                      placeholder="Custom deduction label"
                      value={newDedLabel}
                      onChange={(e) => setNewDedLabel(e.target.value)}
                      className="pt-input h-9 flex-1 rounded-xl px-3 text-xs"
                    />
                    <input
                      type="number"
                      placeholder="₹ Amount"
                      value={newDedAmt}
                      onChange={(e) => setNewDedAmt(e.target.value)}
                      className="pt-input font-num h-9 w-28 rounded-xl px-3 text-xs"
                    />
                    <button
                      type="button"
                      onClick={addCustomDeduction}
                      className="flex h-9 items-center gap-1 rounded-xl bg-[var(--pt-orange-soft)] px-3 text-xs font-semibold text-[var(--pt-orange)]"
                    >
                      <Plus className="h-3.5 w-3.5" /> Add
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={handleCalculate}
                    className="mt-2 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[var(--pt-accent)] text-sm font-bold text-[#041811] shadow-md transition-transform active:scale-[0.99]"
                  >
                    {calculatedNotice ? (
                      <>
                        <Check className="h-4 w-4" />
                        <span>Calculated & Saved</span>
                      </>
                    ) : (
                      <>
                        <Calculator className="h-4 w-4" />
                        <span>{t(lang, 'calculate')}</span>
                      </>
                    )}
                  </button>
                </section>
              </div>
            )}
          </div>

          {/* RIGHT: Salary Output Panel with Month & Year tabs */}
          <aside className="space-y-4 lg:sticky lg:top-20 lg:col-span-5">
            <section className="pt-card rounded-2xl p-4 sm:p-5" aria-label="Salary Output">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-base font-bold text-[var(--pt-text)]">
                  {t(lang, 'salaryOutput')}
                </h2>

                {/* Month / Year Output Switcher */}
                <div
                  role="tablist"
                  aria-label="Salary output period"
                  className="flex rounded-xl border border-[var(--pt-border)] bg-[var(--pt-input-bg)] p-1"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={outputTab === 'month'}
                    onClick={() => setOutputTab('month')}
                    className={`rounded-lg px-3 py-1 text-xs font-bold transition-colors ${
                      outputTab === 'month'
                        ? 'bg-[var(--pt-accent)] text-[#041811]'
                        : 'text-[var(--pt-text-muted)]'
                    }`}
                  >
                    {t(lang, 'monthTab')}
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={outputTab === 'year'}
                    onClick={() => setOutputTab('year')}
                    className={`rounded-lg px-3 py-1 text-xs font-bold transition-colors ${
                      outputTab === 'year'
                        ? 'bg-[var(--pt-accent)] text-[#041811]'
                        : 'text-[var(--pt-text-muted)]'
                    }`}
                  >
                    {t(lang, 'yearTab')}
                  </button>
                </div>
              </div>

              {/* Estimated Net Output Hero */}
              <div
                style={{ background: 'var(--pt-hero-grad)', borderColor: 'var(--pt-hero-border)' }}
                className="mt-4 rounded-2xl border p-4 text-white"
              >
                <p className="text-xs font-medium text-emerald-100/90">
                  {outputTab === 'month' ? 'Estimated Monthly In-Hand' : 'Estimated Yearly In-Hand'}
                </p>
                <p
                  data-testid="salary-output-net"
                  className="font-display font-num mt-1 text-3xl font-extrabold"
                >
                  {formatINR(result.netSalary * mult)}
                </p>
                <p className="mt-1 text-xs text-emerald-100/80">
                  Per-day rate: {formatINR(result.perDayRate)} · Overtime: {formatINR(result.overtimeHourlyRate)}/hr
                </p>
              </div>

              {/* Detailed Output Rows */}
              <dl className="mt-4 divide-y divide-[var(--pt-border)] text-sm">
                <div className="flex items-center justify-between py-2.5">
                  <dt className="text-[var(--pt-text-muted)]">Base Gross</dt>
                  <dd className="font-num font-semibold text-[var(--pt-text)]">
                    {formatINR(result.baseGross * mult)}
                  </dd>
                </div>
                {result.overtimePay > 0 && (
                  <div className="flex items-center justify-between py-2.5">
                    <dt className="text-[var(--pt-text-muted)]">Overtime Pay</dt>
                    <dd className="font-num font-semibold text-[var(--pt-accent)]">
                      +{formatINR(result.overtimePay * mult)}
                    </dd>
                  </div>
                )}
                {result.absentDeduction > 0 && (
                  <div className="flex items-center justify-between py-2.5">
                    <dt className="text-[var(--pt-text-muted)]">
                      Absent / Unpaid Leave ({result.attendance.absentDays + result.attendance.unpaidHolidays}d)
                    </dt>
                    <dd className="font-num font-semibold text-[var(--pt-orange)]">
                      -{formatINR(result.absentDeduction * mult)}
                    </dd>
                  </div>
                )}
                <div className="flex items-center justify-between py-2.5">
                  <dt className="flex items-center gap-1.5 text-[var(--pt-text-muted)]">
                    <span>Employee PF</span>
                    <span className="text-[11px] font-semibold text-[var(--pt-blue)]">
                      ({result.pf.isFrozen ? t(lang, 'frozen') : 'Pro-Rata'})
                    </span>
                  </dt>
                  <dd
                    data-testid="salary-output-pf"
                    className="font-num font-semibold text-[var(--pt-orange)]"
                  >
                    -{formatINR((result.pf.employeePF + result.pf.vpfAmount) * mult)}
                  </dd>
                </div>
                {result.otherDeductions > 0 && (
                  <div className="flex items-center justify-between py-2.5">
                    <dt className="text-[var(--pt-text-muted)]">Other Deductions</dt>
                    <dd className="font-num font-semibold text-[var(--pt-orange)]">
                      -{formatINR(result.otherDeductions * mult)}
                    </dd>
                  </div>
                )}
                <div className="flex items-center justify-between py-2.5">
                  <dt className="text-[var(--pt-text-muted)]">Employer PF Contribution</dt>
                  <dd className="font-num font-semibold text-[var(--pt-blue)]">
                    {formatINR(result.pf.employerPF * mult)}
                  </dd>
                </div>
              </dl>

              <button
                type="button"
                onClick={onExportPDF}
                className="mt-4 flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-[var(--pt-border-strong)] bg-[var(--pt-surface-soft)] text-xs font-bold text-[var(--pt-text)] transition-colors hover:border-[var(--pt-accent)] hover:text-[var(--pt-accent)]"
              >
                <FileDown className="h-4 w-4" />
                <span>{t(lang, 'exportPdf')}</span>
              </button>
            </section>
          </aside>
        </div>
      )}
    </div>
  );
};
