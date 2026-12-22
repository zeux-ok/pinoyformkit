import { useEffect, useMemo, useState } from 'react';
import { Award, Check, Copy, Plus, RotateCcw, Trash2, AlertCircle } from 'lucide-react';

interface SubjectRow {
  id: string;
  name: string;
  grade: string;
  units: string;
  included: boolean;
}

type SchoolScale = 'UP' | 'PUP_SUC' | 'UST_FEU';

const STORAGE_KEY = 'pinoyformkit_gwa_rows_v1';

const STANDARD_PH_GRADES = [
  '1.00',
  '1.25',
  '1.50',
  '1.75',
  '2.00',
  '2.25',
  '2.50',
  '2.75',
  '3.00',
  '4.00',
  '5.00',
];

const SAMPLE_ROWS: SubjectRow[] = [
  { id: 'r1', name: 'Purposive Communication', grade: '1.25', units: '3', included: true },
  { id: 'r2', name: 'Differential Calculus', grade: '1.50', units: '4', included: true },
  { id: 'r3', name: 'Readings in Philippine History', grade: '1.25', units: '3', included: true },
  { id: 'r4', name: 'General Chemistry', grade: '1.75', units: '4', included: true },
  { id: 'r5', name: 'Understanding the Self', grade: '1.00', units: '3', included: true },
  { id: 'r6', name: 'NSTP 1 (CWTS)', grade: '1.25', units: '3', included: false },
  { id: 'r7', name: 'Physical Education 1', grade: '1.00', units: '2', included: false },
];

const SCHOOL_INFO: Record<SchoolScale, { label: string; note: string }> = {
  UP: {
    label: 'UP System',
    note: 'Summa ≤ 1.20 · Magna ≤ 1.45 · Cum Laude ≤ 1.75 · PE & NSTP excluded',
  },
  PUP_SUC: {
    label: 'PUP / State U',
    note: 'Summa ≤ 1.20 · Magna ≤ 1.45 · Cum Laude ≤ 1.75 · Verify registrar residency rules',
  },
  UST_FEU: {
    label: 'UST / FEU / General PH',
    note: 'Reverse 1.00–5.00 scale · Check handbook for no-grade-below cutoffs',
  },
};

function convertPhGradeToPercent(gwa: number): number {
  const table: Array<[number, number]> = [
    [1.0, 98.5],
    [1.25, 95.5],
    [1.5, 92.5],
    [1.75, 89.5],
    [2.0, 86.5],
    [2.25, 83.5],
    [2.5, 80.5],
    [2.75, 77.5],
    [3.0, 75.0],
    [4.0, 70.0],
    [5.0, 65.0],
  ];
  if (gwa <= table[0][0]) return table[0][1];
  if (gwa >= table[table.length - 1][0]) return table[table.length - 1][1];
  for (let i = 0; i < table.length - 1; i++) {
    const [g1, p1] = table[i];
    const [g2, p2] = table[i + 1];
    if (gwa >= g1 && gwa <= g2) {
      const ratio = (gwa - g1) / (g2 - g1);
      return p1 + ratio * (p2 - p1);
    }
  }
  return 75.0;
}

function convertPhGradeToUsGpa(gwa: number): number {
  const table: Array<[number, number]> = [
    [1.0, 4.0],
    [1.25, 3.75],
    [1.5, 3.5],
    [1.75, 3.25],
    [2.0, 3.0],
    [2.25, 2.75],
    [2.5, 2.5],
    [2.75, 2.25],
    [3.0, 2.0],
    [4.0, 1.0],
    [5.0, 0.0],
  ];
  if (gwa <= 1.0) return 4.0;
  if (gwa >= 5.0) return 0.0;
  for (let i = 0; i < table.length - 1; i++) {
    const [g1, u1] = table[i];
    const [g2, u2] = table[i + 1];
    if (gwa >= g1 && gwa <= g2) {
      const ratio = (gwa - g1) / (g2 - g1);
      return u1 + ratio * (u2 - u1);
    }
  }
  return 0.0;
}

function getStanding(gwa: number, hasFailing: boolean, totalUnits: number) {
  if (totalUnits <= 0) {
    return { title: 'Add subjects', detail: 'Enter grades & units below', tone: 'neutral' as const };
  }
  if (hasFailing) {
    return {
      title: 'With Failing / Conditional',
      detail: 'Grade > 3.00 usually disqualifies Latin Honors',
      tone: 'warn' as const,
    };
  }
  if (gwa <= 1.2) {
    return { title: 'Summa Cum Laude', detail: '≤ 1.2000 standing', tone: 'honors' as const };
  }
  if (gwa <= 1.45) {
    return { title: 'Magna Cum Laude', detail: '1.2001 – 1.4500 standing', tone: 'honors' as const };
  }
  if (gwa <= 1.75) {
    return { title: 'Cum Laude', detail: '1.4501 – 1.7500 standing', tone: 'honors' as const };
  }
  if (gwa <= 3.0) {
    return { title: 'Good Standing', detail: 'Passing (≤ 3.0000)', tone: 'pass' as const };
  }
  return { title: 'Below Passing', detail: 'Needs grade above 3.00', tone: 'warn' as const };
}

function loadSavedRows(): SubjectRow[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return SAMPLE_ROWS;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) return parsed;
  } catch {
    // ignore storage errors
  }
  return SAMPLE_ROWS;
}

export function GwaCalculatorTool() {
  const [school, setSchool] = useState<SchoolScale>('UP');
  const [rows, setRows] = useState<SubjectRow[]>(() => loadSavedRows());
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(rows));
    } catch {
      // ignore storage errors
    }
  }, [rows]);

  const summary = useMemo(() => {
    let includedUnits = 0;
    let totalPoints = 0;
    let hasFailing = false;
    let validCount = 0;
    let allUnits = 0;

    for (const row of rows) {
      const g = parseFloat(row.grade);
      const u = parseFloat(row.units);
      if (Number.isNaN(u) || u <= 0) continue;
      allUnits += u;
      if (!row.included) continue;
      if (Number.isNaN(g) || g < 1 || g > 5) continue;
      validCount += 1;
      includedUnits += u;
      totalPoints += g * u;
      if (g > 3.0) hasFailing = true;
    }

    const gwa = includedUnits > 0 ? totalPoints / includedUnits : 0;
    const percent = includedUnits > 0 ? convertPhGradeToPercent(gwa) : 0;
    const usGpa = includedUnits > 0 ? convertPhGradeToUsGpa(gwa) : 0;
    const standing = getStanding(gwa, hasFailing, includedUnits);

    return {
      includedUnits,
      allUnits,
      totalPoints,
      validCount,
      hasFailing,
      gwa,
      percent,
      usGpa,
      standing,
    };
  }, [rows]);

  const addRow = () => {
    setRows((prev) => [
      ...prev,
      {
        id: `r-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: '',
        grade: '1.75',
        units: '3',
        included: true,
      },
    ]);
  };

  const updateRow = (id: string, patch: Partial<SubjectRow>) => {
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  };

  const removeRow = (id: string) => {
    setRows((prev) => prev.filter((r) => r.id !== id));
  };

  const handleCopySummary = async () => {
    const lines = [
      `PinoyFormKit GWA Summary (${SCHOOL_INFO[school].label})`,
      `GWA: ${summary.includedUnits > 0 ? summary.gwa.toFixed(4) : '—'}`,
      `Standing: ${summary.standing.title}`,
      `Equivalent Percentage: ${summary.includedUnits > 0 ? `${summary.percent.toFixed(1)}%` : '—'}`,
      `US 4.0 GPA Equivalent: ${summary.includedUnits > 0 ? summary.usGpa.toFixed(2) : '—'}`,
      `Credited Units: ${summary.includedUnits.toFixed(1)} | Total Quality Points: ${summary.totalPoints.toFixed(2)}`,
      '',
      'Subjects:',
      ...rows
        .filter((r) => parseFloat(r.units) > 0)
        .map(
          (r) =>
            `- ${r.name.trim() || 'Untitled Subject'}: ${r.grade} (${r.units} units)${
              r.included ? '' : ' [Excluded]'
            }`
        ),
    ];

    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback ignored silently if clipboard blocked
    }
  };

  // Position on the 1.00 (left=0%) to 3.00+ visual ruler
  const scalePercent = useMemo(() => {
    if (summary.includedUnits <= 0) return 0;
    const clamped = Math.min(3.5, Math.max(1.0, summary.gwa));
    return ((clamped - 1.0) / 2.5) * 100;
  }, [summary]);

  return (
    <section aria-label="Philippine College GWA Calculator" className="space-y-6">
      {/* University Scale Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start">
          {(Object.keys(SCHOOL_INFO) as SchoolScale[]).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setSchool(key)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap min-h-[36px] ${
                school === key
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {SCHOOL_INFO[key].label}
            </button>
          ))}
        </div>
        <p className="text-xs text-slate-500">{SCHOOL_INFO[school].note}</p>
      </div>

      {/* Results Strip */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 lg:divide-x lg:divide-slate-100">
          <div>
            <p className="text-xs font-medium text-slate-500">Exact GWA (1.00–5.00)</p>
            <p className="mt-1.5 font-mono text-3xl sm:text-4xl font-semibold text-slate-900 tabular-nums tracking-tight">
              {summary.includedUnits > 0 ? summary.gwa.toFixed(4) : '—'}
            </p>
            <p className="mt-1 text-xs text-slate-500 tabular-nums">
              {summary.includedUnits.toFixed(1)} credited units · {summary.totalPoints.toFixed(2)} pts
            </p>
          </div>

          <div className="lg:pl-6">
            <p className="text-xs font-medium text-slate-500">Latin Honors Standing</p>
            <div className="mt-2 flex items-start gap-2">
              {summary.standing.tone === 'honors' ? (
                <Award className="w-5 h-5 text-civic shrink-0 mt-0.5" />
              ) : summary.standing.tone === 'warn' ? (
                <AlertCircle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
              ) : null}
              <div>
                <p
                  className={`text-lg font-semibold leading-tight ${
                    summary.standing.tone === 'honors'
                      ? 'text-civic'
                      : summary.standing.tone === 'warn'
                        ? 'text-amber-800'
                        : 'text-slate-900'
                  }`}
                >
                  {summary.standing.title}
                </p>
                <p className="mt-1 text-xs text-slate-500">{summary.standing.detail}</p>
              </div>
            </div>
          </div>

          <div className="lg:pl-6">
            <p className="text-xs font-medium text-slate-500">Equivalent Percentage</p>
            <p className="mt-1.5 font-mono text-3xl font-semibold text-slate-900 tabular-nums">
              {summary.includedUnits > 0 ? `${summary.percent.toFixed(1)}%` : '—'}
            </p>
            <p className="mt-1 text-xs text-slate-500">1.00 = 97–100% · 3.00 = 75%</p>
          </div>

          <div className="lg:pl-6">
            <p className="text-xs font-medium text-slate-500">US 4.0 GPA Equivalent</p>
            <p className="mt-1.5 font-mono text-3xl font-semibold text-slate-900 tabular-nums">
              {summary.includedUnits > 0 ? summary.usGpa.toFixed(2) : '—'}
            </p>
            <p className="mt-1 text-xs text-slate-500">4.00 scale estimate</p>
          </div>
        </div>

        {/* Visual Latin Honors Scale Ruler */}
        <div className="mt-6 pt-5 border-t border-slate-100">
          <div className="relative h-2.5 rounded-full bg-slate-100 overflow-hidden flex">
            <div className="bg-civic h-full" style={{ width: '8%' }} title="Summa Cum Laude ≤ 1.20" />
            <div className="bg-civic/70 h-full" style={{ width: '10%' }} title="Magna Cum Laude ≤ 1.45" />
            <div className="bg-civic/40 h-full" style={{ width: '12%' }} title="Cum Laude ≤ 1.75" />
            <div className="bg-emerald-500/45 h-full" style={{ width: '50%' }} title="Passing ≤ 3.00" />
            <div className="bg-amber-400/50 h-full" style={{ width: '20%' }} title="Conditional / Failing" />
          </div>
          <div className="relative h-0">
            {summary.includedUnits > 0 && (
              <div
                className="absolute -top-3.5 -translate-x-1/2 w-3.5 h-3.5 rounded-full bg-slate-900 border-2 border-white shadow-sm transition-transform"
                style={{ left: `${scalePercent}%` }}
                aria-hidden="true"
              />
            )}
          </div>
          <div className="mt-2.5 flex justify-between text-[11px] text-slate-500 font-mono tabular-nums">
            <span>1.00</span>
            <span className="hidden sm:inline">1.20 Summa</span>
            <span>1.45 Magna</span>
            <span>1.75 Cum Laude</span>
            <span>3.00 Pass</span>
          </div>
        </div>
      </div>

      {/* Dynamic Subject Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Subjects &amp; Units</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Uncheck PE or NSTP if excluded from your university’s official GWA.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleCopySummary}
              className="px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 cursor-pointer inline-flex items-center gap-1.5 min-h-[38px] whitespace-nowrap"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'Copied summary' : 'Copy Summary'}
            </button>
            <button
              type="button"
              onClick={() => setRows(SAMPLE_ROWS)}
              className="px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 cursor-pointer inline-flex items-center gap-1.5 min-h-[38px] whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Sample
            </button>
            <button
              type="button"
              onClick={() => setRows([])}
              className="px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 bg-white text-slate-600 hover:text-red-700 hover:border-red-200 cursor-pointer min-h-[38px] whitespace-nowrap"
            >
              Clear All
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[600px]">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                <th className="py-2.5 pl-5 pr-2 w-12 text-center">Incl.</th>
                <th className="py-2.5 px-3">Subject Name (optional)</th>
                <th className="py-2.5 px-3 w-36">Grade (1.00–5.00)</th>
                <th className="py-2.5 px-3 w-28">Units</th>
                <th className="py-2.5 px-3 w-28 text-right">Points</th>
                <th className="py-2.5 pl-2 pr-4 w-12" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center">
                    <p className="text-sm text-slate-600">No subjects added yet.</p>
                    <button
                      type="button"
                      onClick={addRow}
                      className="mt-3 px-4 py-2 text-sm font-medium rounded-lg bg-civic text-white hover:bg-civic-dark cursor-pointer inline-flex items-center gap-1.5"
                    >
                      <Plus className="w-4 h-4" />
                      Add First Subject
                    </button>
                  </td>
                </tr>
              ) : (
                rows.map((row) => {
                  const g = parseFloat(row.grade);
                  const u = parseFloat(row.units);
                  const valid = !Number.isNaN(g) && g >= 1 && g <= 5 && !Number.isNaN(u) && u > 0;
                  const pts = valid && row.included ? (g * u).toFixed(2) : '—';
                  const isFail = valid && g > 3.0;

                  return (
                    <tr
                      key={row.id}
                      className={`hover:bg-slate-50/60 transition-colors ${!row.included ? 'opacity-60' : ''}`}
                    >
                      <td className="py-2.5 pl-5 pr-2 text-center">
                        <input
                          type="checkbox"
                          checked={row.included}
                          onChange={(e) => updateRow(row.id, { included: e.target.checked })}
                          aria-label={`Include ${row.name || 'subject'} in GWA`}
                          className="w-4 h-4 accent-civic cursor-pointer rounded"
                        />
                      </td>
                      <td className="py-2.5 px-3">
                        <input
                          type="text"
                          value={row.name}
                          onChange={(e) => updateRow(row.id, { name: e.target.value })}
                          placeholder="e.g., Calculus I"
                          className="w-full px-2.5 py-1.5 text-sm border border-transparent hover:border-slate-200 focus:border-civic focus:bg-white rounded-md bg-transparent text-slate-900 placeholder:text-slate-400 focus:outline-none"
                        />
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="flex items-center gap-1">
                          <input
                            type="number"
                            min={1}
                            max={5}
                            step={0.01}
                            list="ph-grade-options"
                            value={row.grade}
                            onChange={(e) => updateRow(row.id, { grade: e.target.value })}
                            aria-label="Grade"
                            className={`w-full px-2.5 py-1.5 text-sm font-mono tabular-nums border rounded-md focus:outline-none focus:border-civic ${
                              isFail
                                ? 'border-amber-300 bg-amber-50 text-amber-900'
                                : 'border-slate-200 bg-white text-slate-900'
                            }`}
                          />
                        </div>
                      </td>
                      <td className="py-2.5 px-3">
                        <input
                          type="number"
                          min={0.5}
                          max={12}
                          step={0.5}
                          value={row.units}
                          onChange={(e) => updateRow(row.id, { units: e.target.value })}
                          aria-label="Units"
                          className="w-full px-2.5 py-1.5 text-sm font-mono tabular-nums border border-slate-200 rounded-md bg-white text-slate-900 focus:outline-none focus:border-civic"
                        />
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-sm tabular-nums text-slate-700">
                        {pts}
                      </td>
                      <td className="py-2.5 pl-2 pr-4 text-right">
                        <button
                          type="button"
                          onClick={() => removeRow(row.id)}
                          aria-label={`Remove ${row.name || 'subject'}`}
                          className="p-1.5 text-slate-400 hover:text-red-600 rounded-md cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>

          <datalist id="ph-grade-options">
            {STANDARD_PH_GRADES.map((g) => (
              <option key={g} value={g} />
            ))}
          </datalist>
        </div>

        <div className="px-5 py-3.5 border-t border-slate-100 bg-slate-50/40 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={addRow}
            className="px-4 py-2 text-sm font-semibold rounded-lg bg-civic text-white hover:bg-civic-dark transition-colors cursor-pointer inline-flex items-center gap-1.5 min-h-[40px]"
          >
            <Plus className="w-4 h-4" />
            Add Subject
          </button>
          <p className="text-xs text-slate-500 tabular-nums">
            Total enrolled: {summary.allUnits.toFixed(1)} units · Credited for GWA: {summary.includedUnits.toFixed(1)} units
          </p>
        </div>
      </div>
    </section>
  );
}
