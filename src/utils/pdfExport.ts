import { jsPDF } from 'jspdf';
import type { SalaryCalculationResult, SalaryConfig } from '../types/payroll';
import { formatINR, getMonthLabel } from './payroll';

export function exportPayslipPDF(
  result: SalaryCalculationResult,
  config: SalaryConfig,
  periodLabel?: string,
) {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const label = periodLabel || getMonthLabel(result.monthKey);

  // Header band
  doc.setFillColor(6, 14, 22);
  doc.rect(0, 0, 595, 96, 'F');
  doc.setTextColor(0, 229, 153);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(22);
  doc.text('PayTrack', 42, 46);
  doc.setTextColor(210, 225, 238);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text('PERSONAL PAYROLL — SALARY STATEMENT', 42, 66);
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(12);
  doc.text(label, 553, 52, { align: 'right' });

  // Net Salary highlight card
  doc.setFillColor(10, 92, 72);
  doc.roundedRect(42, 118, 511, 72, 10, 10, 'F');
  doc.setTextColor(220, 252, 239);
  doc.setFontSize(11);
  doc.text('NET SALARY (IN-HAND PAY)', 62, 144);
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(24);
  doc.text(formatINR(result.netSalary).replace('₹', 'Rs.'), 62, 174);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text(
    `Present: ${result.attendance.presentDays}/${result.attendance.workingDays} days   |   Absent: ${result.attendance.absentDays} days`,
    533,
    166,
    { align: 'right' },
  );

  // Earnings & Deductions tables
  let y = 224;
  doc.setTextColor(12, 27, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('Earnings Breakdown', 42, y);
  doc.text('Deductions Breakdown', 318, y);

  y += 12;
  doc.setDrawColor(210, 222, 232);
  doc.line(42, y, 280, y);
  doc.line(318, y, 553, y);
  y += 20;

  const earningsRows: Array<[string, number]> =
    config.mode === 'basic'
      ? [
          ['Base Gross Salary', result.baseGross],
          ['Overtime Pay', result.overtimePay],
          ['Earned Gross (After Absence)', result.earnedGross],
        ]
      : [
          ['Basic Salary', config.basicSalary],
          ['HRA', config.hra],
          ['DA', config.da],
          ['Conveyance / Travel', config.conveyanceAllowance],
          ['Medical Allowance', config.medicalAllowance],
          ['LTA & Education', config.lta + config.childrenEducationAllowance],
          ['Special Allowance', config.specialAllowance],
          ['Bonus / Incentives / Arrears', config.bonus + config.incentives + config.commission + config.arrears],
          ['Overtime Pay', result.overtimePay],
        ];

  const deductionRows: Array<[string, number]> = [
    [`Employee PF ${result.pf.isFrozen ? '(Frozen)' : ''}`, result.pf.employeePF],
    ...(result.pf.vpfAmount > 0 ? [['Voluntary PF (VPF)', result.pf.vpfAmount] as [string, number]] : []),
    ['Absent / Unpaid Leave Deduction', result.absentDeduction],
    ...(config.mode === 'advanced'
      ? [
          ['Professional Tax', config.professionalTax] as [string, number],
          ['ESI', config.esi] as [string, number],
          ['TDS / Income Tax', config.tds] as [string, number],
          ['Loan / Advance Recovery', config.loanRecovery] as [string, number],
        ].filter(([, v]) => v > 0)
      : []),
  ];

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  const maxRows = Math.max(earningsRows.length, deductionRows.length);
  for (let i = 0; i < maxRows; i++) {
    if (earningsRows[i]) {
      doc.setTextColor(60, 78, 94);
      doc.text(earningsRows[i][0], 42, y);
      doc.setTextColor(12, 27, 42);
      doc.text(formatINR(earningsRows[i][1]).replace('₹', 'Rs.'), 280, y, { align: 'right' });
    }
    if (deductionRows[i]) {
      doc.setTextColor(60, 78, 94);
      doc.text(deductionRows[i][0], 318, y);
      doc.setTextColor(185, 65, 20);
      doc.text(formatINR(deductionRows[i][1]).replace('₹', 'Rs.'), 553, y, { align: 'right' });
    }
    y += 22;
  }

  // Summary totals
  y += 12;
  doc.line(42, y, 553, y);
  y += 24;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(12, 27, 42);
  doc.text('Total Gross Additions', 42, y);
  doc.text(formatINR(result.grossAdditions).replace('₹', 'Rs.'), 280, y, { align: 'right' });
  doc.text('Total Deductions', 318, y);
  doc.text(formatINR(result.totalDeductions).replace('₹', 'Rs.'), 553, y, { align: 'right' });

  y += 36;
  doc.setFillColor(242, 247, 250);
  doc.roundedRect(42, y, 511, 64, 8, 8, 'F');
  doc.setFontSize(10);
  doc.setTextColor(60, 78, 94);
  doc.text('PF Contribution Summary (Monthly)', 58, y + 24);
  doc.setTextColor(12, 27, 42);
  doc.text(
    `Employee PF: ${formatINR(result.pf.employeePF).replace('₹', 'Rs.')}   |   Employer PF: ${formatINR(result.pf.employerPF).replace('₹', 'Rs.')}   |   Combined PF: ${formatINR(result.pf.totalMonthlyPF).replace('₹', 'Rs.')}`,
    58,
    y + 46,
  );

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(130, 145, 160);
  doc.text('Generated locally by PayTrack Personal Payroll', 42, 800);

  doc.save(`PayTrack_Payslip_${result.monthKey}.pdf`);
}
