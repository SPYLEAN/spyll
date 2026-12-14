/**
 * Deterministic Exam Numerical Calculators preserved from the Semester V Study System:
 * - Research Methodology (22HSS203): 8 statistical calculators
 * - Data Modelling with NoSQL Databases (23CSEDE21): Quorum (R + W > N) calculator
 */

export interface CalculatorField {
  key: string;
  label: string;
  defaultValue: string;
  placeholder?: string;
}

export interface StudyCalculator {
  id: string;
  subjectShortCode: 'RM' | 'DMND';
  title: string;
  formula: string;
  fields: CalculatorField[];
  compute: (values: Record<string, string>) => string;
}

function parseNumberList(raw: string): number[] {
  const nums = raw
    .split(/[\s,]+/)
    .map((s) => s.trim())
    .filter(Boolean)
    .map(Number);
  if (nums.length === 0 || nums.some((n) => !Number.isFinite(n))) {
    throw new Error('Enter valid numbers separated by commas.');
  }
  return nums;
}

function num(values: Record<string, string>, key: string): number {
  const raw = values[key]?.trim();
  const v = Number(raw);
  if (!raw || !Number.isFinite(v)) throw new Error(`Enter a finite number for ${key}.`);
  return v;
}

export const STUDY_CALCULATORS: StudyCalculator[] = [
  {
    id: 'alpha',
    subjectShortCode: 'RM',
    title: "Cronbach's Alpha (Internal Consistency)",
    formula: 'α = [k / (k − 1)] × [1 − (Σσᵢ² / σₜ²)]',
    fields: [
      { key: 'k', label: 'Number of items (k)', defaultValue: '5' },
      { key: 'iv', label: 'Sum of item variances (Σσᵢ²)', defaultValue: '5.4' },
      { key: 'tv', label: 'Total score variance (σₜ²)', defaultValue: '12' },
    ],
    compute: (v) => {
      const k = num(v, 'k');
      const iv = num(v, 'iv');
      const tv = num(v, 'tv');
      if (!Number.isSafeInteger(k) || k <= 1 || tv <= 0 || iv < 0) throw new Error('Requires k > 1, total variance > 0, sum of item variances >= 0.');
      const alpha = (k / (k - 1)) * (1 - iv / tv);
      if (!Number.isFinite(alpha) || alpha > 1 + 1e-9) throw new Error('Inconsistent variance inputs: alpha cannot exceed 1. Check the supplied item and total variances.');
      const band = alpha < 0 ? 'Negative: check reverse coding and item covariance' : alpha >= 0.9 ? 'Excellent' : alpha >= 0.8 ? 'Good' : alpha >= 0.7 ? 'Acceptable' : 'Questionable / Low';
      return `Cronbach's α = ${alpha.toFixed(4)}\nInterpretation: ${band} internal consistency (validity must be assessed separately).`;
    },
  },
  {
    id: 'cvr',
    subjectShortCode: 'RM',
    title: 'Lawshe Content Validity Ratio (CVR)',
    formula: 'CVR = (nₑ − N/2) / (N/2)',
    fields: [
      { key: 'N', label: 'Total expert panellists (N)', defaultValue: '12' },
      { key: 'e', label: 'Experts marking Essential (nₑ)', defaultValue: '10' },
    ],
    compute: (v) => {
      const N = num(v, 'N');
      const e = num(v, 'e');
      if (!Number.isSafeInteger(N) || !Number.isSafeInteger(e) || N <= 0 || e < 0 || e > N) throw new Error('Requires N > 0 and 0 <= nₑ <= N.');
      const cvr = (e - N / 2) / (N / 2);
      return `CVR = ${cvr.toFixed(4)}\nCompare against Lawshe's critical value for N = ${N}.`;
    },
  },
  {
    id: 'sb',
    subjectShortCode: 'RM',
    title: 'Spearman–Brown Split-Half Reliability',
    formula: 'r_SB = 2r / (1 + r)',
    fields: [{ key: 'r', label: 'Half-test correlation (r)', defaultValue: '0.8' }],
    compute: (v) => {
      const r = num(v, 'r');
      if (r <= -1 || r > 1) throw new Error('r must satisfy -1 < r <= 1.');
      return `Full-length reliability r_SB = ${((2 * r) / (1 + r)).toFixed(4)}`;
    },
  },
  {
    id: 'sample',
    subjectShortCode: 'RM',
    title: 'Cochran Sample Size & Finite Correction',
    formula: 'n₀ = Z²p(1−p)/e², n = n₀ / [1 + (n₀−1)/N]',
    fields: [
      { key: 'N', label: 'Population size (N)', defaultValue: '5000' },
      { key: 'z', label: 'Z-value (95%→1.96, 90%→1.645)', defaultValue: '1.645' },
      { key: 'p', label: 'Estimated proportion (p)', defaultValue: '0.5' },
      { key: 'e', label: 'Margin of error (decimal e)', defaultValue: '0.05' },
      { key: 'rr', label: 'Expected response rate (decimal)', defaultValue: '0.6' },
    ],
    compute: (v) => {
      const N = num(v, 'N');
      const z = num(v, 'z');
      const p = num(v, 'p');
      const e = num(v, 'e');
      const rr = num(v, 'rr');
      if (!Number.isSafeInteger(N) || N <= 0 || z <= 0 || p <= 0 || p >= 1 || e <= 0 || e >= 1 || rr <= 0 || rr > 1) {
        throw new Error('Check ranges: N>0, z>0, 0<p<1, e>0, 0<rr<=1.');
      }
      const n0 = (z * z * p * (1 - p)) / (e * e);
      if (!Number.isFinite(n0) || n0 <= 0) throw new Error('Sample size exceeds the supported numerical range.');
      const n = Math.min(N, Math.max(1, Math.ceil(n0 / (1 + (n0 - 1) / N))));
      return [
        `Initial Cochran n₀ = ${n0.toFixed(3)}`,
        `Finite-population corrected n = ${n}`,
        `Systematic interval (N / n) = ${(N / n).toFixed(3)}`,
        `Forms to issue for ${(rr * 100).toFixed(0)}% response = ${Math.ceil(n / rr)}${Math.ceil(n / rr) > N ? ' (exceeds population: target response count may be infeasible without improving response rate)' : ''}`,
      ].join('\n');
    },
  },
  {
    id: 'partial',
    subjectShortCode: 'RM',
    title: 'Partial & Multiple Correlation',
    formula: 'r₁₂.₃ = (r₁₂ − r₁₃r₂₃) / √[(1−r₁₃²)(1−r₂₃²)]',
    fields: [
      { key: 'a', label: 'r₁₂', defaultValue: '0.70' },
      { key: 'b', label: 'r₁₃', defaultValue: '0.50' },
      { key: 'c', label: 'r₂₃', defaultValue: '0.40' },
    ],
    compute: (v) => {
      const a = num(v, 'a');
      const b = num(v, 'b');
      const c = num(v, 'c');
      if ([a, b, c].some((x) => Math.abs(x) >= 1) || 1 + 2 * a * b * c - a * a - b * b - c * c < -1e-9) {
        throw new Error('Invalid correlation matrix (each |r| < 1 and positive semi-definite).');
      }
      const r12_3 = (a - b * c) / Math.sqrt((1 - b * b) * (1 - c * c));
      const R2 = (a * a + b * b - 2 * a * b * c) / (1 - c * c);
      return `Partial r₁₂.₃ = ${r12_3.toFixed(4)}\nMultiple R₁.₂₃ = ${Math.sqrt(Math.max(0, R2)).toFixed(4)}\nCoefficient of determination R² = ${R2.toFixed(4)}`;
    },
  },
  {
    id: 'raw',
    subjectShortCode: 'RM',
    title: 'Raw Descriptive Statistics',
    formula: 'Mean, Median, Mode, Pop/Sample SD & Pearson Skewness',
    fields: [{ key: 'a', label: 'Values (comma-separated)', defaultValue: '5, 7, 7, 8, 9, 10, 7, 11' }],
    compute: (v) => {
      const a = parseNumberList(v.a ?? '');
      const n = a.length;
      const mean = a.reduce((s, x) => s + x, 0) / n;
      const sorted = [...a].sort((x, y) => x - y);
      const med = n % 2 === 1 ? sorted[(n - 1) / 2]! : (sorted[n / 2 - 1]! + sorted[n / 2]!) / 2;
      const freq = new Map<number, number>();
      for (const x of a) freq.set(x, (freq.get(x) ?? 0) + 1);
      const maxFreq = Math.max(...freq.values());
      const modes = [...freq.entries()].filter(([, c]) => c === maxFreq).map(([val]) => val);
      const popSd = Math.sqrt(a.reduce((s, x) => s + (x - mean) ** 2, 0) / n);
      const sampleSd = n > 1 ? popSd * Math.sqrt(n / (n - 1)) : null;
      const skew =
        popSd > 0 && modes.length === 1 && maxFreq > 1
          ? ((mean - modes[0]!) / popSd).toFixed(4)
          : popSd > 0
          ? `${((3 * (mean - med)) / popSd).toFixed(4)} (median-based)`
          : 'undefined';
      return [
        `Count n = ${n}`,
        `Mean = ${mean.toFixed(4)}`,
        `Median = ${med}`,
        `Mode = ${maxFreq === 1 ? 'No repeated value' : modes.join(', ')}`,
        `Population SD = ${popSd.toFixed(4)}`,
        `Sample SD = ${sampleSd !== null ? sampleSd.toFixed(4) : 'undefined'}`,
        `Pearson Skewness = ${skew}`,
      ].join('\n');
    },
  },
  {
    id: 'reg',
    subjectShortCode: 'RM',
    title: 'Linear Regression & Pearson r',
    formula: 'ŷ = a + bx;  b = Σdxdy / Σdx²;  a = ȳ − bx̄',
    fields: [
      { key: 'x', label: 'x values (comma-separated)', defaultValue: '1, 2, 3, 4, 5' },
      { key: 'y', label: 'y values (comma-separated)', defaultValue: '2, 4, 5, 4, 5' },
      { key: 'p', label: 'Predict ŷ at x =', defaultValue: '6' },
    ],
    compute: (v) => {
      const xs = parseNumberList(v.x ?? '');
      const ys = parseNumberList(v.y ?? '');
      const px = num(v, 'p');
      if (xs.length !== ys.length || xs.length < 2) throw new Error('Provide equal-length x and y lists (n >= 2).');
      const n = xs.length;
      const mx = xs.reduce((s, x) => s + x, 0) / n;
      const my = ys.reduce((s, y) => s + y, 0) / n;
      let xx = 0, yy = 0, xy = 0;
      for (let i = 0; i < n; i++) {
        const dx = xs[i]! - mx;
        const dy = ys[i]! - my;
        xx += dx * dx;
        yy += dy * dy;
        xy += dx * dy;
      }
      if (!xx || !yy) throw new Error('x and y must not be constant.');
      const slope = xy / xx;
      const intercept = my - slope * mx;
      const r = xy / Math.sqrt(xx * yy);
      const extrap = px < Math.min(...xs) || px > Math.max(...xs) ? '\nCaution: x lies outside observed range (extrapolation).' : '';
      return [
        `Equation: ŷ = ${intercept.toFixed(4)} + ${slope.toFixed(4)}x`,
        `Predicted ŷ(${px}) = ${(intercept + slope * px).toFixed(4)}`,
        `Pearson r = ${r.toFixed(4)}  (R² = ${(r * r).toFixed(4)})${extrap}`,
      ].join('\n');
    },
  },
  {
    id: 'group',
    subjectShortCode: 'RM',
    title: 'Grouped Frequency Mean, Median, Mode & SD',
    formula: 'x̄ = Σfx / Σf;  Median = L + [(N/2 − cf)/f]×h',
    fields: [
      { key: 'mids', label: 'Class midpoints (x)', defaultValue: '15, 25, 35, 45' },
      { key: 'freqs', label: 'Frequencies (f)', defaultValue: '4, 6, 6, 4' },
      { key: 'width', label: 'Class width (h)', defaultValue: '10' },
    ],
    compute: (v) => {
      const mids = parseNumberList(v.mids ?? '');
      const freqs = parseNumberList(v.freqs ?? '');
      const h = num(v, 'width');
      if (mids.length !== freqs.length || mids.length < 2 || h <= 0) {
        throw new Error('Provide matching midpoints & frequencies and width h > 0.');
      }
      if(freqs.some(f=>!Number.isSafeInteger(f)||f<0)) throw new Error('Frequencies must be non-negative whole numbers.');
      if(mids.some((x,i)=>i>0 && Math.abs((x-mids[i-1]!)-h)>1e-7*Math.max(1,h))) throw new Error('Midpoints must be increasing and separated by the stated class width.');
      const N = freqs.reduce((s, f) => s + f, 0);
      if (!Number.isSafeInteger(N) || N <= 0) throw new Error('Total frequency N must be > 0.');
      const mean = mids.reduce((s, x, i) => s + x * freqs[i]!, 0) / N;
      const variance = mids.reduce((s, x, i) => s + freqs[i]! * (x - mean) ** 2, 0) / N;
      const sd = Math.sqrt(variance);
      // Median class
      let cf = 0;
      let med = mean;
      for (let i = 0; i < mids.length; i++) {
        const prevCf = cf;
        cf += freqs[i]!;
        if (freqs[i]! > 0 && cf >= N / 2) {
          const L = mids[i]! - h / 2;
          med = L + ((N / 2 - prevCf) / freqs[i]!) * h;
          break;
        }
      }
      // Modal class
      const maxF = Math.max(...freqs);
      const modalClasses=freqs.map((f,i)=>f===maxF?i:-1).filter(i=>i>=0);
      const mi = freqs.indexOf(maxF);
      const f0 = mi > 0 ? freqs[mi - 1]! : 0;
      const f2 = mi < freqs.length - 1 ? freqs[mi + 1]! : 0;
      const denom = 2 * maxF - f0 - f2;
      const mode = denom !== 0 ? mids[mi]! - h / 2 + ((maxF - f0) / denom) * h : mids[mi]!;
      return [
        `Total N = ${N}`,
        `Grouped Mean = ${mean.toFixed(4)}`,
        `Grouped Median = ${med.toFixed(4)}`,
        `Grouped Mode = ${modalClasses.length===1?mode.toFixed(4):'No unique modal class (tied maximum frequencies)'}`,
        `Grouped SD = ${sd.toFixed(4)}`,
      ].join('\n');
    },
  },
  {
    id: 'quorum',
    subjectShortCode: 'DMND',
    title: 'NoSQL Quorum Consistency Checker (N, R, W)',
    formula: 'Read/write quorum overlap: R + W > N; write/write overlap: 2W > N',
    fields: [
      { key: 'N', label: 'Replication factor (N)', defaultValue: '3' },
      { key: 'R', label: 'Read quorum (R)', defaultValue: '2' },
      { key: 'W', label: 'Write quorum (W)', defaultValue: '2' },
    ],
    compute: (v) => {
      const N = num(v, 'N');
      const R = num(v, 'R');
      const W = num(v, 'W');
      if (![N,R,W].every(Number.isSafeInteger)) throw new Error('N, R and W must be whole numbers.');
      if (N < 1 || R < 1 || W < 1 || R > N || W > N) {
        throw new Error('Requires 1 <= R <= N and 1 <= W <= N.');
      }
      const strong = R + W > N;
      const writeSafe = W > N / 2;
      return [
        `R + W = ${R + W} vs N = ${N} → ${strong ? 'READ/WRITE OVERLAP (R + W > N)' : 'NO GUARANTEED READ/WRITE OVERLAP (R + W <= N)'}`,
        `Write/write quorum overlap (2W > N): ${writeSafe ? 'Guaranteed intersection' : 'No guaranteed intersection'}`,
        'Overlap alone does not guarantee linearizability; protocol, replica set, conflict resolution and failure assumptions matter.',
        `Tolerated node failures for reads: ${N - R} | for writes: ${N - W}`,
      ].join('\n');
    },
  },
];
