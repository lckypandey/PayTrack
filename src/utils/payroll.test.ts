import test from 'node:test';
import assert from 'node:assert/strict';
import {
  aggregatePeriodResults,
  calculateAttendanceSummary,
  calculateCompareScenario,
  calculateCustomTotalSalary,
  calculateMonthlySalary,
  calculatePFBreakdown,
  createDefaultSalaryConfig,
  createSeedData,
  DEFAULT_PF_SETTINGS,
  DEFAULT_SETTINGS,
} from './payroll';
import type { AppSettings } from '../types/payroll';

test('Statutory Ceiling Mode caps PF wage at ₹25,000 (₹6,000 max total at 12%+12%)', () => {
  const pf = calculatePFBreakdown({
    basePfWage: 40000,
    attendanceRatio: 1,
    pfSettings: { ...DEFAULT_PF_SETTINGS, ruleMode: 'statutory_ceiling', wageCeiling: 25000, employeeRate: 12, employerRate: 12 },
    pfFrozen: false,
  });
  assert.equal(pf.effectivePfWage, 25000);
  assert.equal(pf.employeePF, 3000);
  assert.equal(pf.employerPF, 3000);
  assert.equal(pf.totalMonthlyPF, 6000);
});

test('Full PF Wage Mode calculates 12% + 12% on full salary without cap', () => {
  const pf = calculatePFBreakdown({
    basePfWage: 40000,
    attendanceRatio: 1,
    pfSettings: { ...DEFAULT_PF_SETTINGS, ruleMode: 'full_wage', employeeRate: 12, employerRate: 12 },
    pfFrozen: false,
  });
  assert.equal(pf.effectivePfWage, 40000);
  assert.equal(pf.employeePF, 4800);
  assert.equal(pf.employerPF, 4800);
  assert.equal(pf.totalMonthlyPF, 9600);
});

test('Custom Voluntary Mode adds extra VPF on top of normal PF', () => {
  const pf = calculatePFBreakdown({
    basePfWage: 30000,
    attendanceRatio: 1,
    pfSettings: { ...DEFAULT_PF_SETTINGS, ruleMode: 'custom_voluntary', employeeRate: 12, employerRate: 12, vpfRate: 8 },
    pfFrozen: false,
  });
  assert.equal(pf.employeePF, 3600);
  assert.equal(pf.employerPF, 3600);
  assert.equal(pf.vpfAmount, 2400);
  assert.equal(pf.totalMonthlyPF, 9600);
});

test('Freeze PF keeps exact PF amount locked whether 1 absent day or 20 absent days', () => {
  const settings: AppSettings = { ...DEFAULT_SETTINGS, nonWorkingDays: [0] };
  const config = createDefaultSalaryConfig(60000);
  config.pfFrozen = true;
  config.frozenPfAmount = 3600;

  const oneAbsent = calculateMonthlySalary('2026-12', config, settings, {}, 1);
  const twentyAbsent = calculateMonthlySalary('2026-12', config, settings, {}, 20);

  assert.equal(oneAbsent.pf.employeePF, 3600);
  assert.equal(twentyAbsent.pf.employeePF, 3600);

  // Also test with ₹6,000 frozen amount
  config.frozenPfAmount = 6000;
  const twentyAbsent6k = calculateMonthlySalary('2026-12', config, settings, {}, 20);
  assert.equal(twentyAbsent6k.pf.employeePF, 6000);

  // When freeze is turned OFF, PF reduces proportionally with absent days
  config.pfFrozen = false;
  const unfrozenOne = calculateMonthlySalary('2026-12', config, settings, {}, 1);
  const unfrozenTwenty = calculateMonthlySalary('2026-12', config, settings, {}, 20);
  assert.ok(unfrozenTwenty.pf.employeePF < unfrozenOne.pf.employeePF);
});

test('Non-working days setting: empty array means zero monthly offs (all calendar days are working)', () => {
  const noOffs = calculateAttendanceSummary('2026-12', {}, []);
  assert.equal(noOffs.weeklyOffDays, 0);
  assert.equal(noOffs.workingDays, 31);
  assert.equal(noOffs.presentDays, 31);

  const sundayOff = calculateAttendanceSummary('2026-12', {}, [0]);
  assert.equal(sundayOff.weeklyOffDays, 4); // Dec 6, 13, 20, 27
  assert.equal(sundayOff.workingDays, 27);
});

test('Advanced mode computes Gross Earnings - Deductions = Net Salary & respects travel payer', () => {
  const config = createDefaultSalaryConfig(50000);
  config.mode = 'advanced';
  config.basicSalary = 25000;
  config.hra = 12000;
  config.da = 5000;
  config.conveyanceAllowance = 2000;
  config.medicalAllowance = 1500;
  config.lta = 1000;
  config.childrenEducationAllowance = 500;
  config.specialAllowance = 3000;
  config.bonus = 4000;
  config.incentives = 1000;
  config.commission = 500;
  config.arrears = 1500;
  config.professionalTax = 200;
  config.tds = 1500;
  config.pfFrozen = false;

  const employerPaysTravel: AppSettings = { ...DEFAULT_SETTINGS, travelExpensePaidBy: 'employer' };
  const employeePaysTravel: AppSettings = { ...DEFAULT_SETTINGS, travelExpensePaidBy: 'employee' };

  const resEmployer = calculateMonthlySalary('2026-12', config, employerPaysTravel, {}, 0);
  const resEmployee = calculateMonthlySalary('2026-12', config, employeePaysTravel, {}, 0);

  assert.equal(resEmployer.baseGross, 50000);
  assert.equal(resEmployer.grossAdditions, 57000); // 50k + 4k + 1k + 500 + 1500
  assert.equal(resEmployer.netSalary, resEmployer.earnedGross - resEmployer.totalDeductions);
  assert.equal(resEmployer.netSalary - resEmployee.netSalary, 2000);
});

test('Overtime auto-detected hourly rate and manual custom override work accurately', () => {
  const config = createDefaultSalaryConfig(48000);
  config.overtimeHours = 10;
  config.overtimeAutoRate = true;

  const autoRes = calculateMonthlySalary('2026-12', config, DEFAULT_SETTINGS, {}, 0);
  assert.ok(autoRes.overtimeHourlyRate > 0);
  assert.equal(autoRes.overtimePay, Math.round(10 * autoRes.overtimeHourlyRate));

  config.overtimeAutoRate = false;
  config.overtimeCustomRate = 350;
  const customRes = calculateMonthlySalary('2026-12', config, DEFAULT_SETTINGS, {}, 0);
  assert.equal(customRes.overtimeHourlyRate, 350);
  assert.equal(customRes.overtimePay, 3500);
});

test('Period aggregation and Total Salary checkbox filters calculate accurate totals', () => {
  const { monthlyRecords, attendanceLedger } = createSeedData();
  const keys2026 = Object.keys(monthlyRecords).filter((k) => k.startsWith('2026-'));
  const results = keys2026.map((k) =>
    calculateMonthlySalary(k, monthlyRecords[k].salaryConfig, DEFAULT_SETTINGS, attendanceLedger),
  );
  const agg = aggregatePeriodResults(results);
  assert.equal(agg.monthsCount, 12);
  assert.ok(agg.netSalary > 450000);
  assert.ok(agg.presentDays > 250);

  const paired = keys2026.map((k, idx) => ({
    config: monthlyRecords[k].salaryConfig,
    result: results[idx],
  }));

  const onlyBase = calculateCustomTotalSalary(paired, {
    includeBaseGross: true,
    includeOvertime: false,
    includeBonus: false,
    includeIncentivesCommission: false,
    includeArrears: false,
    includeEmployerPF: false,
    deductEmployeePF: false,
    deductAbsentDays: false,
  });

  const withBonusAndPF = calculateCustomTotalSalary(paired, {
    includeBaseGross: true,
    includeOvertime: true,
    includeBonus: true,
    includeIncentivesCommission: false,
    includeArrears: false,
    includeEmployerPF: true,
    deductEmployeePF: false,
    deductAbsentDays: false,
  });

  assert.ok(withBonusAndPF.total > onlyBase.total);
});

test('Compare scenario calculates monthly and yearly net and CTC accurately', () => {
  const { compareScenarios } = createSeedData();
  const s1 = calculateCompareScenario(compareScenarios[0], DEFAULT_SETTINGS);
  const s2 = calculateCompareScenario(compareScenarios[1], DEFAULT_SETTINGS);
  assert.ok(s2.monthlyNet > s1.monthlyNet);
  assert.equal(s2.yearlyNet, s2.monthlyNet * 12);
});
