export type AppTab = 'home' | 'salary' | 'attendance' | 'pf' | 'settings';
export type SubView = 'none' | 'total-salary' | 'know-more';

export type ThemeMode = 'dark' | 'warm' | 'light';
export type Language = 'en' | 'hi';

export type CalculationMethod = 'working_days' | 'calendar_days';
export type TravelPayer = 'employer' | 'employee';
export type PFRuleMode = 'statutory_ceiling' | 'full_wage' | 'custom_voluntary';

export type AttendanceStatus = 'present' | 'absent' | 'paid_holiday' | 'unpaid_holiday';

export type PeriodFilterMode = 'month' | 'this_year' | 'all_time' | 'custom';

export interface CustomLineItem {
  id: string;
  label: string;
  amount: number;
}

export interface SalaryConfig {
  mode: 'basic' | 'advanced';
  // Basic mode fields
  grossSalary: number;
  basicPercent: number; // default 50% of gross
  pfFrozen: boolean;
  frozenPfAmount: number; // locked employee PF when freeze is ON
  calculationMethod: CalculationMethod;
  overtimeHours: number;
  overtimeAutoRate: boolean;
  overtimeCustomRate: number;

  // Advanced mode — Additions
  ctcAnnual: number;
  basicSalary: number;
  hra: number;
  da: number;
  conveyanceAllowance: number;
  medicalAllowance: number;
  lta: number;
  childrenEducationAllowance: number;
  bonus: number;
  commission: number;
  incentives: number;
  arrears: number;
  specialAllowance: number;
  customAdditions: CustomLineItem[];

  // Holidays override in advanced mode
  holidaysPaid: number;
  holidaysUnpaid: number;

  // Advanced mode — Deductions
  professionalTax: number;
  esi: number;
  tds: number;
  loanRecovery: number;
  customDeductions: CustomLineItem[];
}

export interface PFSettings {
  ruleMode: PFRuleMode;
  wageCeiling: number; // default 25000
  employeeRate: number; // default 12
  employerRate: number; // default 12
  vpfRate: number; // extra voluntary PF % when custom_voluntary
  interestRate: number; // default 8.25%
}

export interface AppSettings {
  language: Language;
  theme: ThemeMode;
  defaultCalculationMethod: CalculationMethod;
  travelExpensePaidBy: TravelPayer;
  defaultAttendanceAction: AttendanceStatus;
  advancedAttendanceMode: boolean; // Allow previous-date and bulk edits
  /** Day indexes 0=Sun, 1=Mon, 2=Tue, 3=Wed, 4=Thu, 5=Fri, 6=Sat */
  nonWorkingDays: number[];
  pf: PFSettings;
}

/** Map of YYYY-MM -> { "YYYY-MM-DD": AttendanceStatus } */
export type AttendanceLedger = Record<string, Record<string, AttendanceStatus>>;

/** Per-month saved salary snapshot overrides */
export interface MonthlyRecord {
  monthKey: string; // e.g. "2026-12"
  salaryConfig: SalaryConfig;
}

export interface CompareScenario {
  id: string;
  name: string;
  grossSalary: number;
  basicPercent: number;
  pfRuleMode: PFRuleMode;
  pfFrozen: boolean;
  bonusMonthly: number;
  overtimeHours: number;
  otherDeductions: number;
  absentDays: number;
}

export interface AttendanceSummary {
  totalCalendarDays: number;
  weeklyOffDays: number;
  workingDays: number;
  presentDays: number;
  absentDays: number;
  paidHolidays: number;
  unpaidHolidays: number;
  payableDays: number;
  attendancePercent: number;
}

export interface PFBreakdown {
  pfWage: number;
  effectivePfWage: number;
  employeePF: number;
  employerPF: number;
  vpfAmount: number;
  totalMonthlyPF: number;
  isFrozen: boolean;
  ruleMode: PFRuleMode;
}

export interface SalaryCalculationResult {
  monthKey: string;
  baseGross: number;
  grossAdditions: number;
  earnedGross: number;
  overtimeHourlyRate: number;
  overtimePay: number;
  absentDeduction: number;
  travelDeduction: number;
  pf: PFBreakdown;
  otherDeductions: number;
  totalDeductions: number;
  netSalary: number;
  perDayRate: number;
  attendance: AttendanceSummary;
  yearlyGross: number;
  yearlyNet: number;
  yearlyEmployeePF: number;
  yearlyEmployerPF: number;
  yearlyTotalPF: number;
}

export interface TotalSalaryOptions {
  includeBaseGross: boolean;
  includeOvertime: boolean;
  includeBonus: boolean;
  includeIncentivesCommission: boolean;
  includeArrears: boolean;
  includeEmployerPF: boolean;
  deductEmployeePF: boolean;
  deductAbsentDays: boolean;
}

export type FeedbackType =
  | 'Feature Request'
  | 'Bug Report'
  | 'General Feedback'
  | 'Personal Note';
