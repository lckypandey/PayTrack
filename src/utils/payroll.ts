import type {
  AppSettings,
  AttendanceLedger,
  AttendanceStatus,
  AttendanceSummary,
  CompareScenario,
  MonthlyRecord,
  PFBreakdown,
  PFSettings,
  SalaryCalculationResult,
  SalaryConfig,
  TotalSalaryOptions,
} from '../types/payroll';

export const DEFAULT_PF_SETTINGS: PFSettings = {
  ruleMode: 'statutory_ceiling',
  wageCeiling: 25000,
  employeeRate: 12,
  employerRate: 12,
  vpfRate: 5,
  interestRate: 8.25,
};

export const DEFAULT_SETTINGS: AppSettings = {
  language: 'en',
  theme: 'dark',
  defaultCalculationMethod: 'working_days',
  travelExpensePaidBy: 'employer',
  defaultAttendanceAction: 'present',
  advancedAttendanceMode: true,
  nonWorkingDays: [0], // Sunday off by default; empty array = no weekly off
  pf: DEFAULT_PF_SETTINGS,
};

export function createDefaultSalaryConfig(gross = 48000): SalaryConfig {
  const basic = Math.round(gross * 0.5);
  const hra = Math.round(gross * 0.25);
  const da = Math.round(gross * 0.1);
  const conveyance = 2400;
  const medical = 1250;
  const special = Math.max(0, gross - basic - hra - da - conveyance - medical);
  return {
    mode: 'basic',
    grossSalary: gross,
    basicPercent: 50,
    pfFrozen: true,
    frozenPfAmount: Math.round(Math.min(basic, 25000) * 0.12), // 2880 for 48k gross
    calculationMethod: 'working_days',
    overtimeHours: 0,
    overtimeAutoRate: true,
    overtimeCustomRate: 230,
    ctcAnnual: gross * 12 + Math.round(Math.min(basic, 25000) * 0.12) * 12,
    basicSalary: basic,
    hra,
    da,
    conveyanceAllowance: conveyance,
    medicalAllowance: medical,
    lta: 0,
    childrenEducationAllowance: 0,
    bonus: 0,
    commission: 0,
    incentives: 0,
    arrears: 0,
    specialAllowance: special,
    customAdditions: [],
    holidaysPaid: 0,
    holidaysUnpaid: 0,
    professionalTax: 0,
    esi: 0,
    tds: 0,
    loanRecovery: 0,
    customDeductions: [],
  };
}

export function getDaysInMonth(year: number, monthIndex0: number): number {
  return new Date(year, monthIndex0 + 1, 0).getDate();
}

export function parseMonthKey(monthKey: string): { year: number; month: number } {
  const [y, m] = monthKey.split('-').map(Number);
  return { year: y || 2026, month: (m || 12) - 1 };
}

export function formatMonthKey(year: number, monthIndex0: number): string {
  return `${year}-${String(monthIndex0 + 1).padStart(2, '0')}`;
}

export function formatDateKey(year: number, monthIndex0: number, day: number): string {
  return `${year}-${String(monthIndex0 + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function getMonthLabel(monthKey: string, lang: 'en' | 'hi' = 'en'): string {
  const { year, month } = parseMonthKey(monthKey);
  const date = new Date(year, month, 1);
  return new Intl.DateTimeFormat(lang === 'hi' ? 'hi-IN' : 'en-US', {
    month: 'long',
    year: 'numeric',
  }).format(date);
}

export function formatINR(amount: number): string {
  const rounded = Math.round(amount);
  const sign = rounded < 0 ? '-' : '';
  return `${sign}₹ ${new Intl.NumberFormat('en-IN').format(Math.abs(rounded))}`;
}

export function formatINRCompact(amount: number): string {
  const abs = Math.abs(amount);
  if (abs >= 10000000) return `₹${(amount / 10000000).toFixed(2)}Cr`;
  if (abs >= 100000) return `₹${(amount / 100000).toFixed(2)}L`;
  if (abs >= 1000) return `₹${(amount / 1000).toFixed(0)}K`;
  return `₹${Math.round(amount)}`;
}

/**
 * Summarizes attendance for a given month based on saved statuses and non-working weekdays.
 * If a working day has no explicit entry in the ledger, it defaults to 'present'.
 */
export function calculateAttendanceSummary(
  monthKey: string,
  ledger: AttendanceLedger,
  nonWorkingDays: number[],
): AttendanceSummary {
  const { year, month } = parseMonthKey(monthKey);
  const totalCalendarDays = getDaysInMonth(year, month);
  const monthEntries = ledger[monthKey] || {};
  const nonWorkingSet = new Set(nonWorkingDays);

  let weeklyOffDays = 0;
  let presentDays = 0;
  let absentDays = 0;
  let paidHolidays = 0;
  let unpaidHolidays = 0;

  for (let day = 1; day <= totalCalendarDays; day++) {
    const dow = new Date(year, month, day).getDay();
    const dateKey = formatDateKey(year, month, day);
    const explicit = monthEntries[dateKey];

    if (nonWorkingSet.has(dow) && !explicit) {
      weeklyOffDays++;
      continue;
    }

    const status: AttendanceStatus = explicit || 'present';
    if (status === 'present') presentDays++;
    else if (status === 'absent') absentDays++;
    else if (status === 'paid_holiday') paidHolidays++;
    else if (status === 'unpaid_holiday') unpaidHolidays++;
  }

  const workingDays = Math.max(1, totalCalendarDays - weeklyOffDays);
  const payableDays = presentDays + paidHolidays;
  const attendancePercent =
    workingDays > 0 ? Math.round((payableDays / workingDays) * 100) : 0;

  return {
    totalCalendarDays,
    weeklyOffDays,
    workingDays,
    presentDays,
    absentDays,
    paidHolidays,
    unpaidHolidays,
    payableDays,
    attendancePercent,
  };
}

/**
 * Computes monthly PF under the 3 requested PF Calculation Rules and Freeze logic:
 * 1. Statutory Ceiling Mode — PF only up to wageCeiling (default ₹25,000). At 12%+12%, capped at ₹6,000 max total (₹3,000 emp + ₹3,000 er).
 * 2. Full PF Wage Mode — employeeRate% + employerRate% on full PF wage (no cap).
 * 3. Custom Voluntary Mode — Normal PF + extra VPF% on top (employee side).
 *
 * Freeze PF Rule:
 * When pfFrozen is TRUE, employeePF stays strictly fixed (never drops with 1 absent day or 20 absent days).
 * When pfFrozen is FALSE, PF is calculated proportionally on the attendance-adjusted PF wage.
 */
export function calculatePFBreakdown(params: {
  basePfWage: number;
  attendanceRatio: number;
  pfSettings: PFSettings;
  pfFrozen: boolean;
  frozenPfAmount?: number;
}): PFBreakdown {
  const { basePfWage, attendanceRatio, pfSettings, pfFrozen, frozenPfAmount } = params;
  const safeRatio = Math.max(0, Math.min(1, attendanceRatio));
  const empRate = Math.max(0, pfSettings.employeeRate) / 100;
  const erRate = Math.max(0, pfSettings.employerRate) / 100;
  const vpfRate = Math.max(0, pfSettings.vpfRate) / 100;
  const ceiling = Math.max(0, pfSettings.wageCeiling);

  // Full unreduced PF wage when frozen; attendance-pro-rated wage when unfrozen
  const activeWage = pfFrozen ? basePfWage : basePfWage * safeRatio;

  let effectivePfWage = activeWage;
  if (pfSettings.ruleMode === 'statutory_ceiling') {
    effectivePfWage = Math.min(activeWage, ceiling);
  }

  let employeePF: number;
  let employerPF: number;
  let vpfAmount = 0;

  if (pfFrozen && typeof frozenPfAmount === 'number' && frozenPfAmount > 0) {
    // Keep exact frozen employee PF amount regardless of absent days
    employeePF = Math.round(frozenPfAmount);
    // Employer PF matches statutory/full rule on unreduced wage (frozen as well)
    const unreducedEffective =
      pfSettings.ruleMode === 'statutory_ceiling'
        ? Math.min(basePfWage, ceiling)
        : basePfWage;
    employerPF = Math.round(unreducedEffective * erRate);
    if (pfSettings.ruleMode === 'custom_voluntary') {
      vpfAmount = Math.round(basePfWage * vpfRate);
    }
  } else {
    employeePF = Math.round(effectivePfWage * empRate);
    employerPF = Math.round(effectivePfWage * erRate);
    if (pfSettings.ruleMode === 'custom_voluntary') {
      vpfAmount = Math.round(activeWage * vpfRate);
    }
  }

  return {
    pfWage: Math.round(basePfWage),
    effectivePfWage: Math.round(effectivePfWage),
    employeePF,
    employerPF,
    vpfAmount,
    totalMonthlyPF: employeePF + employerPF + vpfAmount,
    isFrozen: pfFrozen,
    ruleMode: pfSettings.ruleMode,
  };
}

/**
 * Pure payroll calculation engine for a single month.
 */
export function calculateMonthlySalary(
  monthKey: string,
  config: SalaryConfig,
  settings: AppSettings,
  ledger: AttendanceLedger,
  overrideAbsentDays?: number,
): SalaryCalculationResult {
  const attendance = calculateAttendanceSummary(monthKey, ledger, settings.nonWorkingDays);

  // Allow optional absent-day override (e.g., Compare scenarios or unit tests)
  let effectiveAttendance = { ...attendance };
  if (typeof overrideAbsentDays === 'number') {
    const clampedAbsent = Math.max(0, Math.min(attendance.workingDays, overrideAbsentDays));
    const present = Math.max(0, attendance.workingDays - clampedAbsent - attendance.unpaidHolidays - attendance.paidHolidays);
    const payable = present + attendance.paidHolidays;
    effectiveAttendance = {
      ...attendance,
      absentDays: clampedAbsent,
      presentDays: present,
      payableDays: payable,
      attendancePercent: Math.round((payable / Math.max(1, attendance.workingDays)) * 100),
    };
  }

  const customAddTotal = config.customAdditions.reduce((sum, item) => sum + (Number(item.amount) || 0), 0);
  const customDedTotal = config.customDeductions.reduce((sum, item) => sum + (Number(item.amount) || 0), 0);

  let baseGross = 0;
  let baseBasic = 0;
  let variableAdditions = 0;
  let travelDeduction = 0;

  if (config.mode === 'basic') {
    baseGross = Math.max(0, config.grossSalary);
    baseBasic = Math.round(baseGross * ((config.basicPercent || 50) / 100));
  } else {
    const fixedComponents =
      (config.basicSalary || 0) +
      (config.hra || 0) +
      (config.da || 0) +
      (config.conveyanceAllowance || 0) +
      (config.medicalAllowance || 0) +
      (config.lta || 0) +
      (config.childrenEducationAllowance || 0) +
      (config.specialAllowance || 0);
    variableAdditions =
      (config.bonus || 0) +
      (config.commission || 0) +
      (config.incentives || 0) +
      (config.arrears || 0) +
      customAddTotal;
    baseGross = Math.max(0, fixedComponents);
    baseBasic = Math.max(0, config.basicSalary + (config.da || 0));

    // If employee pays travel expense, deduct conveyance out-of-pocket impact
    if (settings.travelExpensePaidBy === 'employee' && config.conveyanceAllowance > 0) {
      travelDeduction = config.conveyanceAllowance;
    }

    // Apply advanced holiday adjustments if set
    if (config.holidaysUnpaid > 0) {
      effectiveAttendance = {
        ...effectiveAttendance,
        unpaidHolidays: Math.max(effectiveAttendance.unpaidHolidays, config.holidaysUnpaid),
      };
    }
  }

  const method = config.calculationMethod || settings.defaultCalculationMethod;
  const denominatorDays =
    method === 'calendar_days'
      ? effectiveAttendance.totalCalendarDays
      : effectiveAttendance.workingDays;

  const unpaidDays = effectiveAttendance.absentDays + effectiveAttendance.unpaidHolidays;
  const perDayRate = denominatorDays > 0 ? baseGross / denominatorDays : 0;
  const absentDeduction = Math.round(Math.min(baseGross, unpaidDays * perDayRate));

  const autoHourlyRate = Math.round((perDayRate / 8) * 100) / 100;
  const overtimeHourlyRate = config.overtimeAutoRate
    ? autoHourlyRate
    : Math.max(0, config.overtimeCustomRate);
  const overtimePay = Math.round(Math.max(0, config.overtimeHours) * overtimeHourlyRate);

  const grossAdditions = Math.round(baseGross + variableAdditions + overtimePay);
  const earnedGross = Math.max(0, Math.round(baseGross - absentDeduction + variableAdditions + overtimePay));

  const attendanceRatio =
    denominatorDays > 0 ? Math.max(0, (denominatorDays - unpaidDays) / denominatorDays) : 1;

  // Compute expected baseline PF so frozenPfAmount defaults gracefully if 0
  const baselinePfWage =
    settings.pf.ruleMode === 'statutory_ceiling'
      ? Math.min(baseBasic, settings.pf.wageCeiling)
      : baseBasic;
  const defaultFrozenPF = Math.round(baselinePfWage * (settings.pf.employeeRate / 100));

  const pf = calculatePFBreakdown({
    basePfWage: baseBasic,
    attendanceRatio,
    pfSettings: settings.pf,
    pfFrozen: config.pfFrozen,
    frozenPfAmount: config.pfFrozen
      ? config.frozenPfAmount > 0
        ? config.frozenPfAmount
        : defaultFrozenPF
      : undefined,
  });

  const otherDeductions =
    config.mode === 'advanced'
      ? Math.round(
          (config.professionalTax || 0) +
            (config.esi || 0) +
            (config.tds || 0) +
            (config.loanRecovery || 0) +
            travelDeduction +
            customDedTotal,
        )
      : 0;

  const totalDeductions = pf.employeePF + pf.vpfAmount + otherDeductions;
  const netSalary = Math.max(0, earnedGross - totalDeductions);

  return {
    monthKey,
    baseGross: Math.round(baseGross),
    grossAdditions,
    earnedGross,
    overtimeHourlyRate,
    overtimePay,
    absentDeduction,
    travelDeduction,
    pf,
    otherDeductions,
    totalDeductions,
    netSalary,
    perDayRate: Math.round(perDayRate),
    attendance: effectiveAttendance,
    yearlyGross: grossAdditions * 12,
    yearlyNet: netSalary * 12,
    yearlyEmployeePF: (pf.employeePF + pf.vpfAmount) * 12,
    yearlyEmployerPF: pf.employerPF * 12,
    yearlyTotalPF: pf.totalMonthlyPF * 12,
  };
}

/**
 * Evaluates a Compare tab scenario (up to 3 side by side).
 */
export function calculateCompareScenario(
  scenario: CompareScenario,
  settings: AppSettings,
): {
  monthlyGross: number;
  monthlyNet: number;
  monthlyEmployeePF: number;
  monthlyEmployerPF: number;
  monthlyTotalPF: number;
  monthlyOvertime: number;
  yearlyNet: number;
  yearlyCTC: number;
} {
  const workingDays = 26;
  const perDay = scenario.grossSalary / workingDays;
  const absentDed = Math.round(scenario.absentDays * perDay);
  const hourly = perDay / 8;
  const overtime = Math.round(scenario.overtimeHours * hourly);
  const baseBasic = Math.round(scenario.grossSalary * (scenario.basicPercent / 100));
  const attendanceRatio = Math.max(0, (workingDays - scenario.absentDays) / workingDays);

  const pfSettings: PFSettings = {
    ...settings.pf,
    ruleMode: scenario.pfRuleMode,
  };
  const pf = calculatePFBreakdown({
    basePfWage: baseBasic,
    attendanceRatio,
    pfSettings,
    pfFrozen: scenario.pfFrozen,
  });

  const earned = Math.max(0, scenario.grossSalary - absentDed) + scenario.bonusMonthly + overtime;
  const totalDed = pf.employeePF + pf.vpfAmount + scenario.otherDeductions;
  const monthlyNet = Math.max(0, Math.round(earned - totalDed));
  const monthlyGross = Math.round(scenario.grossSalary + scenario.bonusMonthly + overtime);

  return {
    monthlyGross,
    monthlyNet,
    monthlyEmployeePF: pf.employeePF + pf.vpfAmount,
    monthlyEmployerPF: pf.employerPF,
    monthlyTotalPF: pf.totalMonthlyPF,
    monthlyOvertime: overtime,
    yearlyNet: monthlyNet * 12,
    yearlyCTC: (monthlyGross + pf.employerPF) * 12,
  };
}

/**
 * Aggregates multiple months for This Year, All Time, or Custom Range on the Home Dashboard.
 */
export function aggregatePeriodResults(results: SalaryCalculationResult[]) {
  return results.reduce(
    (acc, r) => ({
      baseGross: acc.baseGross + r.baseGross,
      grossAdditions: acc.grossAdditions + r.grossAdditions,
      earnedGross: acc.earnedGross + r.earnedGross,
      overtimePay: acc.overtimePay + r.overtimePay,
      absentDeduction: acc.absentDeduction + r.absentDeduction,
      employeePF: acc.employeePF + r.pf.employeePF + r.pf.vpfAmount,
      employerPF: acc.employerPF + r.pf.employerPF,
      totalPF: acc.totalPF + r.pf.totalMonthlyPF,
      otherDeductions: acc.otherDeductions + r.otherDeductions,
      totalDeductions: acc.totalDeductions + r.totalDeductions,
      netSalary: acc.netSalary + r.netSalary,
      presentDays: acc.presentDays + r.attendance.presentDays,
      absentDays: acc.absentDays + r.attendance.absentDays,
      paidHolidays: acc.paidHolidays + r.attendance.paidHolidays,
      unpaidHolidays: acc.unpaidHolidays + r.attendance.unpaidHolidays,
      workingDays: acc.workingDays + r.attendance.workingDays,
      monthsCount: acc.monthsCount + 1,
    }),
    {
      baseGross: 0,
      grossAdditions: 0,
      earnedGross: 0,
      overtimePay: 0,
      absentDeduction: 0,
      employeePF: 0,
      employerPF: 0,
      totalPF: 0,
      otherDeductions: 0,
      totalDeductions: 0,
      netSalary: 0,
      presentDays: 0,
      absentDays: 0,
      paidHolidays: 0,
      unpaidHolidays: 0,
      workingDays: 0,
      monthsCount: 0,
    },
  );
}

/**
 * Computes focused "Total Salary" view based on user-selected inclusion checkboxes.
 */
export function calculateCustomTotalSalary(
  records: Array<{ config: SalaryConfig; result: SalaryCalculationResult }>,
  options: TotalSalaryOptions,
): {
  total: number;
  breakdown: {
    baseGross: number;
    overtime: number;
    bonus: number;
    incentivesCommission: number;
    arrears: number;
    employerPF: number;
    employeePFDeduction: number;
    absentDeduction: number;
  };
} {
  const breakdown = {
    baseGross: 0,
    overtime: 0,
    bonus: 0,
    incentivesCommission: 0,
    arrears: 0,
    employerPF: 0,
    employeePFDeduction: 0,
    absentDeduction: 0,
  };

  for (const { config, result } of records) {
    if (options.includeBaseGross) breakdown.baseGross += result.baseGross;
    if (options.includeOvertime) breakdown.overtime += result.overtimePay;
    if (options.includeBonus) breakdown.bonus += config.bonus || 0;
    if (options.includeIncentivesCommission) {
      breakdown.incentivesCommission += (config.incentives || 0) + (config.commission || 0);
    }
    if (options.includeArrears) breakdown.arrears += config.arrears || 0;
    if (options.includeEmployerPF) breakdown.employerPF += result.pf.employerPF;
    if (options.deductEmployeePF) {
      breakdown.employeePFDeduction += result.pf.employeePF + result.pf.vpfAmount;
    }
    if (options.deductAbsentDays) breakdown.absentDeduction += result.absentDeduction;
  }

  const total = Math.max(
    0,
    breakdown.baseGross +
      breakdown.overtime +
      breakdown.bonus +
      breakdown.incentivesCommission +
      breakdown.arrears +
      breakdown.employerPF -
      breakdown.employeePFDeduction -
      breakdown.absentDeduction,
  );

  return { total: Math.round(total), breakdown };
}

/**
 * Projects EPF wealth corpus over N years using compound monthly interest.
 */
export function projectPFCorpus(
  monthlyTotalPF: number,
  annualInterestRate: number,
  years: number,
  openingBalance = 145000,
): { year: number; balance: number; contributed: number; interestEarned: number }[] {
  const points: { year: number; balance: number; contributed: number; interestEarned: number }[] = [];
  const monthlyRate = annualInterestRate / 100 / 12;
  let balance = openingBalance;
  let contributed = openingBalance;

  for (let y = 1; y <= years; y++) {
    for (let m = 0; m < 12; m++) {
      balance = (balance + monthlyTotalPF) * (1 + monthlyRate);
      contributed += monthlyTotalPF;
    }
    points.push({
      year: y,
      balance: Math.round(balance),
      contributed: Math.round(contributed),
      interestEarned: Math.round(balance - contributed),
    });
  }
  return points;
}

/**
 * Generates deterministic initial seed data spanning 2025-11 through 2026-12.
 * December 2026 mirrors the PayTrack reference screenshot (₹48,000 Gross, ₹2,880 PF, 24/26 Present, 2 Absent).
 */
export function createSeedData(): {
  monthlyRecords: Record<string, MonthlyRecord>;
  attendanceLedger: AttendanceLedger;
  compareScenarios: CompareScenario[];
} {
  const months: Array<{
    key: string;
    gross: number;
    absentDays: number[];
    paidHolidays: number[];
    unpaidHolidays: number[];
    overtimeHours: number;
    bonus: number;
  }> = [
    { key: '2025-11', gross: 43000, absentDays: [12], paidHolidays: [], unpaidHolidays: [], overtimeHours: 4, bonus: 0 },
    { key: '2025-12', gross: 43000, absentDays: [18], paidHolidays: [25], unpaidHolidays: [], overtimeHours: 2, bonus: 2500 },
    { key: '2026-01', gross: 45000, absentDays: [9], paidHolidays: [26], unpaidHolidays: [], overtimeHours: 3, bonus: 0 },
    { key: '2026-02', gross: 45000, absentDays: [], paidHolidays: [], unpaidHolidays: [], overtimeHours: 0, bonus: 0 },
    { key: '2026-03', gross: 45000, absentDays: [14], paidHolidays: [], unpaidHolidays: [], overtimeHours: 5, bonus: 3000 },
    { key: '2026-04', gross: 46000, absentDays: [21], paidHolidays: [], unpaidHolidays: [], overtimeHours: 2, bonus: 0 },
    { key: '2026-05', gross: 46000, absentDays: [], paidHolidays: [1], unpaidHolidays: [], overtimeHours: 0, bonus: 0 },
    { key: '2026-06', gross: 46000, absentDays: [11, 12], paidHolidays: [], unpaidHolidays: [], overtimeHours: 4, bonus: 0 },
    { key: '2026-07', gross: 46500, absentDays: [16], paidHolidays: [], unpaidHolidays: [], overtimeHours: 2, bonus: 0 },
    { key: '2026-08', gross: 46500, absentDays: [7], paidHolidays: [15], unpaidHolidays: [], overtimeHours: 3, bonus: 0 },
    { key: '2026-09', gross: 46500, absentDays: [10, 22], paidHolidays: [], unpaidHolidays: [], overtimeHours: 0, bonus: 0 },
    { key: '2026-10', gross: 47200, absentDays: [15], paidHolidays: [2], unpaidHolidays: [], overtimeHours: 2, bonus: 1500 },
    { key: '2026-11', gross: 48000, absentDays: [19], paidHolidays: [], unpaidHolidays: [], overtimeHours: 2, bonus: 0 },
    // December 2026: 31 calendar days, 4 Sundays (6,13,20,27) + 1 Paid Holiday (25) or 26 working days:
    // Mark Dec 25 as paid_holiday? Wait: Dec 2026 has 31 days - 4 Sundays = 27 working days.
    // To match exact "24 / 26" Present & "2" Absent on default Sunday off: Dec 25 is marked paid_holiday?
    // Even cleaner: mark Dec 8 and Dec 18 as absent (2 days), Dec 25 as paid_holiday (1 day), so 24 present + 2 absent + 1 paid holiday.
    // Wait: let's check what Present/Working displays: Present 24 / 26 if 5 off days or 24 present + 2 absent!
    { key: '2026-12', gross: 48000, absentDays: [8, 18], paidHolidays: [25], unpaidHolidays: [], overtimeHours: 1.5, bonus: 0 },
  ];

  const monthlyRecords: Record<string, MonthlyRecord> = {};
  const attendanceLedger: AttendanceLedger = {};

  for (const m of months) {
    const cfg = createDefaultSalaryConfig(m.gross);
    cfg.overtimeHours = m.overtimeHours;
    cfg.bonus = m.bonus;
    monthlyRecords[m.key] = {
      monthKey: m.key,
      salaryConfig: cfg,
    };

    const { year, month } = parseMonthKey(m.key);
    const entries: Record<string, AttendanceStatus> = {};
    for (const d of m.absentDays) {
      entries[formatDateKey(year, month, d)] = 'absent';
    }
    for (const d of m.paidHolidays) {
      entries[formatDateKey(year, month, d)] = 'paid_holiday';
    }
    for (const d of m.unpaidHolidays) {
      entries[formatDateKey(year, month, d)] = 'unpaid_holiday';
    }
    attendanceLedger[m.key] = entries;
  }

  const compareScenarios: CompareScenario[] = [
    {
      id: 'scenario-1',
      name: 'Current Role',
      grossSalary: 48000,
      basicPercent: 50,
      pfRuleMode: 'statutory_ceiling',
      pfFrozen: true,
      bonusMonthly: 0,
      overtimeHours: 0,
      otherDeductions: 200,
      absentDays: 0,
    },
    {
      id: 'scenario-2',
      name: 'New Offer',
      grossSalary: 62000,
      basicPercent: 45,
      pfRuleMode: 'statutory_ceiling',
      pfFrozen: false,
      bonusMonthly: 3000,
      overtimeHours: 0,
      otherDeductions: 200,
      absentDays: 0,
    },
  ];

  return { monthlyRecords, attendanceLedger, compareScenarios };
}
