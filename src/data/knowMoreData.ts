export interface KnowMoreArticle {
  id: string;
  term: string;
  category: string;
  readTime: string;
  shortInfo: string;
  formula?: string;
  paragraphs: string[];
  example: string;
}

export const KNOW_MORE_ARTICLES: KnowMoreArticle[] = [
  {
    id: 'gross-salary',
    term: 'Gross Salary',
    category: 'Core Earnings',
    readTime: '2 min read',
    shortInfo:
      'Total monthly earnings before any deductions like PF, Professional Tax, ESI, or TDS are subtracted.',
    formula: 'Gross Salary = Basic + HRA + DA + Conveyance + Medical + Special Allowances + Bonus/OT',
    paragraphs: [
      'Gross Salary represents the full compensation promised to you for a pay cycle before statutory and voluntary deductions. It includes your fixed base components (Basic, HRA, DA, Allowances) plus any variable pay such as overtime, incentives, commission, or arrears.',
      'In India, Gross Salary differs from CTC (Cost to Company) because CTC also includes employer-side contributions like Employer EPF (12%), Employer ESI, Gratuity, and medical insurance premiums that never pass directly through your monthly gross payout.',
    ],
    example:
      'If Basic = ₹24,000, HRA = ₹12,000, DA = ₹4,800, Conveyance = ₹2,400, Medical = ₹1,250, and Special Allowance = ₹3,550, your Monthly Gross Salary is ₹48,000.',
  },
  {
    id: 'net-salary',
    term: 'Net Salary (In-Hand Salary)',
    category: 'Take-Home Pay',
    readTime: '2 min read',
    shortInfo:
      'The actual take-home amount credited to your bank account after subtracting PF, taxes, unpaid leaves, and other deductions.',
    formula: 'Net / In-Hand Salary = Earned Gross Earnings − Total Deductions',
    paragraphs: [
      'Net Salary (commonly called In-Hand Salary) is the final rupee figure that lands in your bank account on payday. It starts from your Earned Gross (adjusted for absent days, unpaid holidays, and overtime) and subtracts all employee-side deductions.',
      'Monitoring your Net-to-Gross ratio helps you evaluate job offers realistically—two companies offering the same CTC can deliver very different monthly in-hand amounts depending on their Basic % and PF structure.',
    ],
    example:
      'With ₹44,308 earned gross after 2 absent days and ₹2,880 employee PF deduction, your In-Hand Salary is ₹41,428.',
  },
  {
    id: 'basic-salary',
    term: 'Basic Salary',
    category: 'Salary Structure',
    readTime: '3 min read',
    shortInfo:
      'The core fixed foundation of your pay (typically 40%–50% of Gross) used to calculate PF, HRA, Gratuity, and Bonus.',
    formula: 'Basic Salary ≈ 40% to 50% of Monthly Gross Salary',
    paragraphs: [
      'Basic Salary is the fixed core component of your compensation structure. It is 100% taxable and serves as the mathematical anchor for statutory benefits including Provident Fund (EPF), Gratuity, and Leave Encashment.',
      'A higher Basic percentage increases your long-term retirement savings (PF and Gratuity), while a slightly lower Basic percentage increases immediate monthly in-hand take-home pay.',
    ],
    example:
      'For a ₹48,000 Gross Salary with a 50% Basic structure, Basic Salary = ₹24,000 per month.',
  },
  {
    id: 'pf-deduction',
    term: 'PF Deduction & Calculation Rules',
    category: 'EPF & Retirement',
    readTime: '4 min read',
    shortInfo:
      'Employees’ Provident Fund (EPF) deducts a statutory percentage (default 12%) matched by your employer to build tax-advantaged retirement savings.',
    formula: 'Total Monthly PF = Employee PF (12%) + Employer PF (12%) + Optional VPF',
    paragraphs: [
      'PayTrack supports three Indian EPF calculation rules so you can mirror your exact employer payroll policy:',
      '1. Statutory Ceiling Mode (Govt. Rule): PF applies only up to the wage ceiling (default ₹25,000). At 12% employee + 12% employer, combined PF is capped at ₹6,000/month (₹3,000 + ₹3,000) even if your Basic exceeds ₹25,000.',
      '2. Full PF Wage Mode: 12% employee + 12% employer is computed on your full PF wage (Basic + DA) with no ceiling—higher salary means proportionally higher PF accumulation.',
      '3. Custom Voluntary Mode (VPF): Adds an extra Voluntary Provident Fund contribution percentage on top of your normal PF to compound at EPFO’s annual interest rate (8.25%).',
    ],
    example:
      'On ₹24,000 Basic at 12%, Employee PF is ₹2,880 and Employer PF is ₹2,880 (₹5,760/month combined).',
  },
  {
    id: 'pf-freeze',
    term: 'Freeze PF Option',
    category: 'EPF & Retirement',
    readTime: '2 min read',
    shortInfo:
      'When Freeze PF is turned ON, your monthly PF deduction stays fixed at the exact configured rupee amount regardless of absent days.',
    formula: 'Frozen PF = Constant Amount (even with 1 or 20 absent days)',
    paragraphs: [
      'Many employers lock your monthly PF deduction to a constant statutory figure (such as ₹3,600 or ₹6,000) rather than recalculating it downward when you take unpaid leave.',
      'When Freeze is ON in PayTrack, your PF amount never changes—whether you have 0, 1, or 20 absent days. When Freeze is OFF, PayTrack calculates PF proportionally based on your earned attendance-adjusted PF wage.',
    ],
    example:
      'If your frozen PF is ₹3,600, having 1 absent day or 20 absent days still deducts ₹3,600. Turning Freeze OFF scales PF down automatically with your attendance ratio.',
  },
  {
    id: 'hra-da',
    term: 'HRA, DA & Allowances',
    category: 'Salary Structure',
    readTime: '3 min read',
    shortInfo:
      'House Rent Allowance (HRA), Dearness Allowance (DA), Conveyance, Medical, and LTA make up the non-basic portion of Gross Pay.',
    formula: 'Allowances = HRA + DA + Conveyance + Medical + LTA + Children Education + Special',
    paragraphs: [
      'HRA (House Rent Allowance) helps offset residential rent and can qualify for partial tax exemption under Section 10(13A) in the old tax regime. DA (Dearness Allowance) offsets inflation and is included in PF wage calculations.',
      'Conveyance / Travel Allowance covers daily commuting. In PayTrack Settings, you can specify whether your Employer pays travel expenses or whether you bear them as an Employee.',
    ],
    example:
      'HRA at 25% of ₹48,000 gross equals ₹12,000/month, while Conveyance adds ₹2,400/month.',
  },
  {
    id: 'ctc',
    term: 'CTC (Cost to Company)',
    category: 'Offer Evaluation',
    readTime: '2 min read',
    shortInfo:
      'Total annual expenditure a company incurs for employing you, including Gross Salary, Employer PF, annual bonuses, and perks.',
    formula: 'Annual CTC = (Monthly Gross + Employer PF) × 12 + Annual Bonus & Perks',
    paragraphs: [
      'CTC is always higher than your Gross Salary and significantly higher than your Net In-Hand Salary. Always inspect the Employer PF, Gratuity, and variable performance bonus share inside an offer letter.',
      'Use PayTrack’s Compare tab to place up to 3 offers side by side and inspect the real monthly In-Hand difference.',
    ],
    example:
      'A ₹48,000 monthly gross with ₹2,880 employer PF equals ₹6,10,560 Annual CTC.',
  },
  {
    id: 'overtime-method',
    term: 'Calculation Method & Overtime',
    category: 'Attendance & Pay',
    readTime: '3 min read',
    shortInfo:
      'Choose Working Days (excludes weekly offs) or Calendar Days (28–31 days) to compute daily pay and auto-detected hourly overtime rates.',
    formula: 'Per-Day Rate = Gross ÷ Basis Days  |  Hourly OT Rate = Per-Day Rate ÷ 8',
    paragraphs: [
      'Under the Working Days method, your configured Non-Working Days (e.g., Sundays) are excluded from the denominator, yielding a higher per-day value (~26 days). Under the Calendar Days method, Gross is divided by the full month length (30 or 31 days).',
      'Overtime hours are multiplied by your auto-detected hourly rate (Per-Day Rate ÷ 8 hours), or you can switch to a custom hourly wage whenever your company pays 1.5× or 2× overtime.',
    ],
    example:
      'At ₹48,000 Gross over 26 working days, Per-Day = ₹1,846 and Auto Hourly Rate = ₹230.77/hr.',
  },
];

export function getKnowMoreArticle(id: string): KnowMoreArticle {
  return KNOW_MORE_ARTICLES.find((a) => a.id === id) || KNOW_MORE_ARTICLES[0];
}
