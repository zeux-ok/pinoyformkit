import { useMemo, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { formatPHP } from '../../utils/format';

type PayFrequency = 'monthly' | 'semi-monthly';
type MaternityType = 'normal' | 'solo' | 'miscarriage';

const SALARY_PRESETS = [18000, 25000, 35000, 50000, 80000];

const MATERNITY_DAYS: Record<MaternityType, { days: number; label: string }> = {
  normal: { days: 105, label: 'Normal / CS (105 days)' },
  solo: { days: 120, label: 'Solo Parent (120 days)' },
  miscarriage: { days: 60, label: 'Miscarriage / ETP (60 days)' },
};

function computeSssMsc(basicSalary: number): number {
  if (basicSalary <= 0) return 0;
  if (basicSalary < 5250) return 5000;
  if (basicSalary >= 34750) return 35000;
  return Math.floor((basicSalary + 250) / 500) * 500;
}

function computeTrainMonthlyTax(taxableIncome: number): { tax: number; bracketLabel: string } {
  if (taxableIncome <= 20833.33) {
    return { tax: 0, bracketLabel: '0% (Tax-exempt ≤ ₱20,833.33)' };
  }
  if (taxableIncome <= 33333.33) {
    return {
      tax: (taxableIncome - 20833.33) * 0.15,
      bracketLabel: '15% of excess over ₱20,833.33',
    };
  }
  if (taxableIncome <= 66666.67) {
    return {
      tax: 1875 + (taxableIncome - 33333.33) * 0.2,
      bracketLabel: '₱1,875 + 20% over ₱33,333.33',
    };
  }
  if (taxableIncome <= 166666.67) {
    return {
      tax: 8541.67 + (taxableIncome - 66666.67) * 0.25,
      bracketLabel: '₱8,541.67 + 25% over ₱66,666.67',
    };
  }
  if (taxableIncome <= 666666.67) {
    return {
      tax: 33541.67 + (taxableIncome - 166666.67) * 0.3,
      bracketLabel: '₱33,541.67 + 30% over ₱166,666.67',
    };
  }
  return {
    tax: 183541.67 + (taxableIncome - 666666.67) * 0.35,
    bracketLabel: '₱183,541.67 + 35% over ₱666,666.67',
  };
}

export function SalaryCalculatorTool() {
  const [salaryInput, setSalaryInput] = useState<string>('35000');
  const [allowanceInput, setAllowanceInput] = useState<string>('0');
  const [frequency, setFrequency] = useState<PayFrequency>('monthly');
  const [monthsWorked, setMonthsWorked] = useState<number>(12);
  const [maternityType, setMaternityType] = useState<MaternityType>('normal');
  const [copied, setCopied] = useState(false);

  const calc = useMemo(() => {
    const basic = Math.max(0, parseFloat(salaryInput) || 0);
    const allowance = Math.max(0, parseFloat(allowanceInput) || 0);

    // 2026–2027 SSS Employee Share (5% of MSC, ₱5,000 min – ₱35,000 max)
    const sssMsc = computeSssMsc(basic);
    const sssTotal = sssMsc * 0.05;
    const sssRegular = Math.min(sssMsc, 20000) * 0.05;
    const sssWisp = Math.max(0, sssMsc - 20000) * 0.05;

    // PhilHealth Employee Share (2.5% of basic, ₱10,000 floor – ₱100,000 ceiling)
    const philHealthBase = basic > 0 ? Math.min(100000, Math.max(10000, basic)) : 0;
    const philHealth = philHealthBase * 0.025;

    // Pag-IBIG Employee Share (2%, 1% if ≤ ₱1,500, capped at ₱200/month)
    const pagIbig =
      basic <= 0 ? 0 : basic <= 1500 ? basic * 0.01 : Math.min(200, basic * 0.02);

    const totalStatutory = sssTotal + philHealth + pagIbig;
    const taxableIncome = Math.max(0, basic - totalStatutory);
    const { tax: withholdingTax, bracketLabel } = computeTrainMonthlyTax(taxableIncome);
    const totalDeductions = totalStatutory + withholdingTax;

    const netMonthly = basic + allowance - totalDeductions;
    const divisor = frequency === 'semi-monthly' ? 2 : 1;

    // 13th Month Pay (pro-rated)
    const thirteenthMonth = (basic * monthsWorked) / 12;
    const thirteenthTaxable = Math.max(0, thirteenthMonth - 90000);

    // SSS Maternity Cash Benefit Estimator
    const matDays = MATERNITY_DAYS[maternityType].days;
    const adsc = sssMsc > 0 ? sssMsc / 30 : 0;
    const maternityBenefit = adsc * matDays;
    const estimatedSalaryDiff = Math.max(0, (basic / 30) * matDays - maternityBenefit);

    const grossTotal = basic + allowance;
    const takeHomePct = grossTotal > 0 ? Math.max(0, (netMonthly / grossTotal) * 100) : 0;
    const statutoryPct = grossTotal > 0 ? (totalStatutory / grossTotal) * 100 : 0;
    const taxPct = grossTotal > 0 ? (withholdingTax / grossTotal) * 100 : 0;

    return {
      basic,
      allowance,
      grossTotal,
      sssMsc,
      sssTotal,
      sssRegular,
      sssWisp,
      philHealthBase,
      philHealth,
      pagIbig,
      totalStatutory,
      taxableIncome,
      withholdingTax,
      bracketLabel,
      totalDeductions,
      netMonthly,
      divisor,
      thirteenthMonth,
      thirteenthTaxable,
      matDays,
      adsc,
      maternityBenefit,
      estimatedSalaryDiff,
      takeHomePct,
      statutoryPct,
      taxPct,
    };
  }, [salaryInput, allowanceInput, frequency, monthsWorked, maternityType]);

  const handleCopy = async () => {
    const label = frequency === 'semi-monthly' ? 'Semi-Monthly (per cutoff)' : 'Monthly';
    const d = calc.divisor;
    const lines = [
      `PinoyFormKit 2027 PH Salary Breakdown (${label})`,
      `Basic Salary: ${formatPHP(calc.basic / d)}`,
      calc.allowance > 0 ? `Non-Taxable Allowance: ${formatPHP(calc.allowance / d)}` : '',
      `SSS Employee (5% of ₱${calc.sssMsc.toLocaleString()} MSC): -${formatPHP(calc.sssTotal / d)}`,
      `PhilHealth (2.5%): -${formatPHP(calc.philHealth / d)}`,
      `Pag-IBIG (2%, cap ₱200/mo): -${formatPHP(calc.pagIbig / d)}`,
      `TRAIN Withholding Tax: -${formatPHP(calc.withholdingTax / d)}`,
      `Net Take-Home Pay: ${formatPHP(calc.netMonthly / d)}`,
      `Pro-Rated 13th Month (${monthsWorked} mos): ${formatPHP(calc.thirteenthMonth)}`,
      `SSS Maternity Est. (${calc.matDays} days): ${formatPHP(calc.maternityBenefit)}`,
    ].filter(Boolean);

    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  const d = calc.divisor;
  const periodLabel = frequency === 'semi-monthly' ? 'per cutoff' : 'per month';

  return (
    <section aria-label="2027 Philippines Salary Calculator" className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Inputs */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-5">
          <div>
            <label htmlFor="basic-salary" className="block text-sm font-semibold text-slate-900 mb-1.5">
              Monthly Basic Salary (₱)
            </label>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500 font-mono text-sm">
                ₱
              </span>
              <input
                id="basic-salary"
                type="number"
                min={0}
                step={500}
                value={salaryInput}
                onChange={(e) => setSalaryInput(e.target.value)}
                className="w-full pl-8 pr-3.5 py-2.5 font-mono text-base tabular-nums border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-civic focus:ring-2 focus:ring-civic/15"
                placeholder="35000"
              />
            </div>

            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {SALARY_PRESETS.map((amt) => {
                const active = Number(salaryInput) === amt;
                return (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => setSalaryInput(String(amt))}
                    className={`px-2.5 py-1 text-xs font-mono tabular-nums rounded-md border transition-colors cursor-pointer ${
                      active
                        ? 'bg-civic-soft border-civic text-civic font-semibold'
                        : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    ₱{(amt / 1000).toFixed(0)}k
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label htmlFor="non-tax-allowance" className="block text-sm font-medium text-slate-700 mb-1.5">
              Non-Taxable Allowances / De Minimis (₱/month)
            </label>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500 font-mono text-sm">
                ₱
              </span>
              <input
                id="non-tax-allowance"
                type="number"
                min={0}
                step={100}
                value={allowanceInput}
                onChange={(e) => setAllowanceInput(e.target.value)}
                className="w-full pl-8 pr-3.5 py-2.5 font-mono text-sm tabular-nums border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-civic focus:ring-2 focus:ring-civic/15"
                placeholder="0"
              />
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Rice subsidy, laundry, uniform, or medical cash allowance.
            </p>
          </div>

          <div className="pt-2 border-t border-slate-100 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm font-medium text-slate-700">Pay Frequency</span>
              <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                <button
                  type="button"
                  onClick={() => setFrequency('monthly')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    frequency === 'monthly'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Monthly
                </button>
                <button
                  type="button"
                  onClick={() => setFrequency('semi-monthly')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    frequency === 'semi-monthly'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Semi-Monthly
                </button>
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs text-slate-600 mb-1.5 tabular-nums">
                <label htmlFor="months-worked">Months Worked in Year (13th Month)</label>
                <span className="font-semibold text-slate-900">{monthsWorked} / 12 mos</span>
              </div>
              <input
                id="months-worked"
                type="range"
                min={1}
                max={12}
                step={1}
                value={monthsWorked}
                onChange={(e) => setMonthsWorked(parseInt(e.target.value, 10))}
                className="civic-slider w-full"
              />
            </div>

            <div>
              <label htmlFor="maternity-type" className="block text-sm font-medium text-slate-700 mb-1.5">
                SSS Maternity Leave Scenario
              </label>
              <select
                id="maternity-type"
                value={maternityType}
                onChange={(e) => setMaternityType(e.target.value as MaternityType)}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white text-slate-900 focus:outline-none focus:border-civic"
              >
                {(Object.keys(MATERNITY_DAYS) as MaternityType[]).map((key) => (
                  <option key={key} value={key}>
                    {MATERNITY_DAYS[key].label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Right: Results Ledger */}
        <div className="lg:col-span-7 space-y-6">
          {/* Primary Net Pay Card */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-slate-500">
                  Estimated Net Take-Home Pay ({periodLabel})
                </p>
                <p className="mt-1 font-mono text-3xl sm:text-4xl font-semibold text-slate-900 tabular-nums tracking-tight">
                  {formatPHP(calc.netMonthly / d)}
                </p>
                <p className="mt-1 text-xs text-slate-500 tabular-nums">
                  Annualized net pay: {formatPHP(calc.netMonthly * 12)} · Effective deduction rate:{' '}
                  {calc.grossTotal > 0
                    ? `${((calc.totalDeductions / calc.grossTotal) * 100).toFixed(1)}%`
                    : '0.0%'}
                </p>
              </div>
              <button
                type="button"
                onClick={handleCopy}
                className="px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 cursor-pointer inline-flex items-center gap-1.5 min-h-[38px] whitespace-nowrap"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Copied' : 'Copy Breakdown'}
              </button>
            </div>

            {/* Proportional Breakdown Bar */}
            <div className="mt-5">
              <div className="h-3 rounded-full bg-slate-100 overflow-hidden flex">
                <div
                  className="bg-civic h-full transition-all"
                  style={{ width: `${calc.takeHomePct}%` }}
                  title="Net Take-Home Pay"
                />
                <div
                  className="bg-sky-400 h-full transition-all"
                  style={{ width: `${calc.statutoryPct}%` }}
                  title="Statutory Contributions"
                />
                <div
                  className="bg-amber-500 h-full transition-all"
                  style={{ width: `${calc.taxPct}%` }}
                  title="Withholding Tax"
                />
              </div>
              <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-xs text-slate-600 tabular-nums">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-xs bg-civic inline-block" aria-hidden="true" />
                  Take-home {calc.takeHomePct.toFixed(1)}%
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-xs bg-sky-400 inline-block" aria-hidden="true" />
                  Gov contributions {calc.statutoryPct.toFixed(1)}%
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-xs bg-amber-500 inline-block" aria-hidden="true" />
                  Income tax {calc.taxPct.toFixed(1)}%
                </span>
              </div>
            </div>

            {/* Itemized Payslip Ledger */}
            <div className="mt-5 pt-4 border-t border-slate-100">
              <table className="w-full text-sm border-collapse">
                <tbody className="divide-y divide-slate-100">
                  <tr>
                    <td className="py-2.5 text-slate-700">Gross Basic Salary</td>
                    <td className="py-2.5 text-right font-mono tabular-nums text-slate-900 font-medium">
                      {formatPHP(calc.basic / d)}
                    </td>
                  </tr>
                  {calc.allowance > 0 && (
                    <tr>
                      <td className="py-2.5 text-slate-700">Non-Taxable Allowances</td>
                      <td className="py-2.5 text-right font-mono tabular-nums text-emerald-700">
                        +{formatPHP(calc.allowance / d)}
                      </td>
                    </tr>
                  )}
                  <tr>
                    <td className="py-2.5 text-slate-700">
                      <div>SSS Employee Share (5% of ₱{calc.sssMsc.toLocaleString()} MSC)</div>
                      {calc.sssWisp > 0 && (
                        <div className="text-xs text-slate-500 tabular-nums">
                          Regular SS {formatPHP(calc.sssRegular / d)} + WISP/MPF {formatPHP(calc.sssWisp / d)}
                        </div>
                      )}
                    </td>
                    <td className="py-2.5 text-right font-mono tabular-nums text-slate-700">
                      −{formatPHP(calc.sssTotal / d)}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2.5 text-slate-700">
                      <div>PhilHealth Employee Share (2.5%)</div>
                      <div className="text-xs text-slate-500 tabular-nums">
                        Base ₱{calc.philHealthBase.toLocaleString()} (₱10k floor – ₱100k cap)
                      </div>
                    </td>
                    <td className="py-2.5 text-right font-mono tabular-nums text-slate-700">
                      −{formatPHP(calc.philHealth / d)}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2.5 text-slate-700">
                      Pag-IBIG Employee Share (2%, cap ₱200/mo)
                    </td>
                    <td className="py-2.5 text-right font-mono tabular-nums text-slate-700">
                      −{formatPHP(calc.pagIbig / d)}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2.5 text-slate-700">
                      <div>Taxable Income</div>
                      <div className="text-xs text-slate-500">{calc.bracketLabel}</div>
                    </td>
                    <td className="py-2.5 text-right font-mono tabular-nums text-slate-500">
                      {formatPHP(calc.taxableIncome / d)}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2.5 text-slate-700 font-medium">TRAIN Law Withholding Tax</td>
                    <td className="py-2.5 text-right font-mono tabular-nums text-amber-800 font-medium">
                      −{formatPHP(calc.withholdingTax / d)}
                    </td>
                  </tr>
                  <tr className="bg-slate-50/70">
                    <td className="py-3 px-2 font-semibold text-slate-900">
                      Total Deductions ({periodLabel})
                    </td>
                    <td className="py-3 px-2 text-right font-mono tabular-nums font-semibold text-slate-900">
                      −{formatPHP(calc.totalDeductions / d)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* 13th Month Pay & SSS Maternity Estimator */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs font-medium text-slate-500">
                Pro-Rated 13th Month Pay ({monthsWorked} mos)
              </p>
              <p className="mt-1.5 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
                {formatPHP(calc.thirteenthMonth)}
              </p>
              <p className="mt-2 text-xs text-slate-500 leading-relaxed tabular-nums">
                {calc.thirteenthTaxable > 0
                  ? `₱90,000 is tax-exempt. Excess ${formatPHP(calc.thirteenthTaxable)} is subject to income tax.`
                  : 'Fully tax-exempt under the ₱90,000 annual TRAIN Law bonus threshold.'}
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs font-medium text-slate-500">
                SSS Maternity Cash Benefit ({calc.matDays} days)
              </p>
              <p className="mt-1.5 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
                {formatPHP(calc.maternityBenefit)}
              </p>
              <p className="mt-2 text-xs text-slate-500 leading-relaxed tabular-nums">
                ADSC {formatPHP(calc.adsc)}/day × {calc.matDays} days.
                {calc.estimatedSalaryDiff > 0
                  ? ` Est. employer salary diff: ${formatPHP(calc.estimatedSalaryDiff)}.`
                  : ' Estimate assumes steady MSC over qualifying period.'}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
