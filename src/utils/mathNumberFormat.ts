export type ResultDisplayMode = 'auto' | 'decimal' | 'fraction' | 'radical' | 'scientific' | 'all';

export interface MultiFormVariant {
  kind: 'decimal' | 'fraction' | 'mixed' | 'radical' | 'pi' | 'scientific' | 'dms' | 'radian';
  label: string;
  latex: string;
  exact: boolean;
}

export interface FormattedNumberBundle {
  raw: number;
  unit: string;
  isExactInt: boolean;
  decimalLatex: string;
  fraction: { p: number; q: number; exact: boolean; latex: string; mixedLatex?: string } | null;
  radical: { latex: string; exact: true } | null;
  piForm: { latex: string; exact: true } | null;
  scientificLatex: string;
  dmsLatex?: string;
  radianLatex?: string;
  variants: MultiFormVariant[];
}

function gcd(a: number, b: number): number {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y !== 0) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x || 1;
}

/** Decompose positive integer n into k^2 * r where r is square-free. */
function simplifySqrtInt(n: number): { k: number; r: number } {
  const num = Math.round(n);
  if (num <= 1) return { k: num, r: 1 };

  let k = 1;
  let r = 1;
  let temp = num;
  for (let d = 2; d * d <= temp; d += d === 2 ? 1 : 2) {
    let cnt = 0;
    while (temp % d === 0) {
      temp = Math.floor(temp / d);
      cnt++;
    }
    if (cnt >= 2) k *= Math.pow(d, Math.floor(cnt / 2));
    if (cnt % 2 === 1) r *= d;
  }
  if (temp > 1) r *= temp;
  return { k, r };
}

/** Continued-fraction rational approximation with denominator <= maxDen. */
function bestRational(x: number, maxDen: number): { p: number; q: number; err: number } {
  const sign = x < 0 ? -1 : 1;
  const ax = Math.abs(x);
  if (!Number.isFinite(ax)) return { p: 0, q: 1, err: Infinity };
  if (ax < 1e-12) return { p: 0, q: 1, err: 0 };

  let h1 = 1;
  let h2 = 0;
  let k1 = 0;
  let k2 = 1;
  let b = ax;

  for (let iter = 0; iter < 40; iter++) {
    const a = Math.floor(b);
    const h = a * h1 + h2;
    const k = a * k1 + k2;
    if (k > maxDen) {
      // Semiconvergent check
      const t = Math.floor((maxDen - k2) / k1);
      if (t >= 1) {
        const hs = t * h1 + h2;
        const ks = t * k1 + k2;
        if (Math.abs(ax - hs / ks) < Math.abs(ax - h1 / k1)) {
          h1 = hs;
          k1 = ks;
        }
      }
      break;
    }
    h2 = h1;
    k2 = k1;
    h1 = h;
    k1 = k;
    const frac = b - a;
    if (frac < 1e-12) break;
    b = 1 / frac;
  }

  const g = gcd(h1, k1);
  const p = sign * Math.round(h1 / g);
  const q = Math.round(k1 / g);
  return { p, q, err: Math.abs(x - p / q) };
}

function formatFractionLatex(p: number, q: number): string {
  if (q === 1) return `${p}`;
  const sign = p < 0 ? '-' : '';
  return `${sign}\\frac{${Math.abs(p)}}{${q}}`;
}

function formatMixedLatex(p: number, q: number): string | undefined {
  if (q <= 1) return undefined;
  const ap = Math.abs(p);
  if (ap <= q) return undefined;
  const whole = Math.floor(ap / q);
  const rem = ap % q;
  if (rem === 0) return undefined;
  const sign = p < 0 ? '-' : '';
  return `${sign}${whole}\\frac{${rem}}{${q}}`;
}

function buildRadicalLatex(sign: number, a: number, r: number, c: number): string {
  const s = sign < 0 ? '-' : '';
  let numStr = '';
  if (r === 1) {
    numStr = `${a}`;
  } else if (a === 1) {
    numStr = `\\sqrt{${r}}`;
  } else {
    numStr = `${a}\\sqrt{${r}}`;
  }
  if (c === 1) return `${s}${numStr}`;
  return `${s}\\frac{${numStr}}{${c}}`;
}

/** Recognize exact simplified radical (a * sqrt(r)) / c where r > 1 is square-free. */
function findExactRadical(
  x: number,
  highPrecision: boolean
): { a: number; r: number; c: number; sign: number; latex: string } | null {
  const ax = Math.abs(x);
  if (!Number.isFinite(ax) || ax < 1e-6 || ax > 1e5) return null;

  const sq = ax * ax;
  const maxSqDen = highPrecision ? 2500 : 144;
  const tol = highPrecision ? 1e-7 : 6e-4;

  const rat = bestRational(sq, maxSqDen);
  if (rat.p <= 0 || rat.q <= 0) return null;
  if (rat.err > tol * Math.max(1, sq)) return null;

  // Verify original value error as well
  const recon = Math.sqrt(rat.p / rat.q);
  const valTol = highPrecision ? 1e-7 : 2.5e-4;
  if (Math.abs(ax - recon) > valTol * Math.max(1, ax)) return null;

  const { k: kp, r: rp } = simplifySqrtInt(rat.p);
  const { k: kq, r: rq } = simplifySqrtInt(rat.q);

  // sqrt(P/Q) = (kp * sqrt(rp * rq)) / (kq * rq)
  const { k: kr, r: rFinal } = simplifySqrtInt(rp * rq);
  if (rFinal === 1) return null; // It's actually rational, not a radical

  let a = kp * kr;
  let c = kq * rq;
  const g = gcd(a, c);
  a = Math.round(a / g);
  c = Math.round(c / g);

  // Keep radicals readable and textbook-clean
  const maxR = highPrecision ? 600 : 120;
  const maxC = highPrecision ? 72 : 16;
  const maxA = highPrecision ? 600 : 120;
  if (rFinal > maxR || c > maxC || a > maxA) return null;

  const sign = x < 0 ? -1 : 1;
  return { a, r: rFinal, c, sign, latex: buildRadicalLatex(sign, a, rFinal, c) };
}

/** Recognize exact multiple of pi: (p/q) * pi or ((a*sqrt(r))/c) * pi. */
function findExactPiForm(x: number, highPrecision: boolean): { latex: string; exact: true } | null {
  const ax = Math.abs(x);
  if (!Number.isFinite(ax) || ax < 1e-5 || ax > 1e7) return null;

  const ratio = x / Math.PI;
  const maxDen = highPrecision ? 48 : 16;
  const tol = highPrecision ? 1e-7 : 3e-4;

  const rat = bestRational(ratio, maxDen);
  if (rat.p !== 0 && rat.err <= tol * Math.max(1, Math.abs(ratio))) {
    const sign = rat.p < 0 ? '-' : '';
    const ap = Math.abs(rat.p);
    if (rat.q === 1) {
      return { latex: ap === 1 ? `${sign}\\pi` : `${sign}${ap}\\pi`, exact: true };
    }
    const num = ap === 1 ? '\\pi' : `${ap}\\pi`;
    return { latex: `${sign}\\frac{${num}}{${rat.q}}`, exact: true };
  }

  // Also check (a*sqrt(r)/c)*pi (e.g. lateral area of cone with irrational slant height)
  if (highPrecision) {
    const rad = findExactRadical(ratio, true);
    if (rad && rad.r <= 60 && rad.c <= 12) {
      const s = rad.sign < 0 ? '-' : '';
      const num = rad.a === 1 ? `\\sqrt{${rad.r}}\\pi` : `${rad.a}\\sqrt{${rad.r}}\\pi`;
      const latex = rad.c === 1 ? `${s}${num}` : `${s}\\frac{${num}}{${rad.c}}`;
      return { latex, exact: true };
    }
  }

  return null;
}

export function formatDecimalStr(n: number, digits = 4): string {
  if (!Number.isFinite(n)) return '—';
  if (Math.abs(n) < 1e-11) return '0';
  const abs = Math.abs(n);
  if (abs >= 1e7 || (abs > 0 && abs < 1e-4)) {
    const expStr = n.toExponential(3);
    const [mant, exp] = expStr.split('e');
    const cleanMant = Number(mant).toString();
    const cleanExp = parseInt(exp, 10);
    return `${cleanMant}\\times 10^{${cleanExp}}`;
  }
  return Number(n.toFixed(digits)).toString();
}

export function formatScientificLatex(n: number): string {
  if (!Number.isFinite(n)) return '\\text{—}';
  if (Math.abs(n) < 1e-12) return '0';
  const expStr = n.toExponential(4);
  const [mant, exp] = expStr.split('e');
  const cleanMant = Number(mant).toString();
  const cleanExp = parseInt(exp, 10);
  if (cleanExp === 0) return cleanMant;
  return `${cleanMant}\\times 10^{${cleanExp}}`;
}

function formatDmsLatex(degVal: number): string {
  const sign = degVal < 0 ? '-' : '';
  const absDeg = Math.abs(degVal);
  let d = Math.floor(absDeg + 1e-9);
  const minFloat = (absDeg - d) * 60;
  let m = Math.floor(minFloat + 1e-9);
  let s = Math.round((minFloat - m) * 60);
  if (s >= 60) {
    s = 0;
    m += 1;
  }
  if (m >= 60) {
    m = 0;
    d += 1;
  }
  return `${sign}${d}^\\circ\\,${m}'\\,${s}''`;
}

function formatUnitLatex(unit: string): string {
  const u = unit.trim();
  if (!u) return '';
  if (u === '°') return '^\\circ';
  return `\\;\\text{${u.replace(/\\/g, '')}}`;
}

/**
 * Analyze a single number and generate all mathematical forms:
 * Decimal, Fraction (+ Mixed), Simplified Radical, Pi Multiple, Scientific, DMS/Radian (for angles).
 */
export function analyzeNumberForms(
  raw: number,
  unit = '',
  options?: { highPrecision?: boolean; isAngle?: boolean }
): FormattedNumberBundle {
  const highPrecision = options?.highPrecision ?? true;
  const isAngle = options?.isAngle ?? unit.trim() === '°';
  const isExactInt = Number.isFinite(raw) && Math.abs(raw - Math.round(raw)) < 1e-9 && Math.abs(raw) < 1e12;
  const decStr = isExactInt ? `${Math.round(raw)}` : formatDecimalStr(raw, 4);
  const sciLatex = formatScientificLatex(raw);

  // 1. Check exact rational fraction
  let fraction: FormattedNumberBundle['fraction'] = null;
  if (!isExactInt && Number.isFinite(raw) && Math.abs(raw) > 1e-6 && Math.abs(raw) < 1e7) {
    const exactMaxDen = highPrecision ? 1000 : 60;
    const exactTol = highPrecision ? 1e-8 : 2.5e-4;
    const exactRat = bestRational(raw, exactMaxDen);
    if (exactRat.q > 1 && exactRat.err <= exactTol * Math.max(1, Math.abs(raw))) {
      fraction = {
        p: exactRat.p,
        q: exactRat.q,
        exact: true,
        latex: formatFractionLatex(exactRat.p, exactRat.q),
        mixedLatex: formatMixedLatex(exactRat.p, exactRat.q)
      };
    } else {
      // Best close rational approximation (denominator <= 100) for explicit "Phân số" mode
      const approxRat = bestRational(raw, 100);
      if (approxRat.q > 1) {
        fraction = {
          p: approxRat.p,
          q: approxRat.q,
          exact: false,
          latex: formatFractionLatex(approxRat.p, approxRat.q),
          mixedLatex: formatMixedLatex(approxRat.p, approxRat.q)
        };
      }
    }
  }

  // 2. Check exact radical (only if not already an exact integer or exact fraction)
  let radical: FormattedNumberBundle['radical'] = null;
  if (!isExactInt && !(fraction && fraction.exact) && !isAngle) {
    const found = findExactRadical(raw, highPrecision);
    if (found) {
      radical = { latex: found.latex, exact: true };
    }
  }

  // 3. Check exact pi multiple (if not integer/exact fraction/angle)
  let piForm: FormattedNumberBundle['piForm'] = null;
  if (!isExactInt && !(fraction && fraction.exact) && !isAngle) {
    piForm = findExactPiForm(raw, highPrecision);
  }

  // 4. Angle-specific forms (DMS + Radian)
  let dmsLatex: string | undefined;
  let radianLatex: string | undefined;
  if (isAngle && Number.isFinite(raw)) {
    dmsLatex = formatDmsLatex(raw);
    const radVal = (raw * Math.PI) / 180;
    const piRad = findExactPiForm(radVal, highPrecision);
    radianLatex = piRad
      ? `${piRad.latex}\\;\\text{rad}`
      : `${formatDecimalStr(radVal, 4)}\\;\\text{rad}`;
  }

  const uLatex = formatUnitLatex(unit);
  const variants: MultiFormVariant[] = [];

  if (radical) {
    variants.push({
      kind: 'radical',
      label: 'Căn thức',
      latex: `${radical.latex}${uLatex}`,
      exact: true
    });
  }
  if (piForm) {
    variants.push({
      kind: 'pi',
      label: 'Dạng π',
      latex: `${piForm.latex}${uLatex}`,
      exact: true
    });
  }
  if (fraction) {
    variants.push({
      kind: 'fraction',
      label: fraction.exact ? 'Phân số' : 'Phân số ≈',
      latex: `${fraction.exact ? '' : '\\approx\\,'}${fraction.latex}${uLatex}`,
      exact: fraction.exact
    });
    if (fraction.mixedLatex && fraction.exact) {
      variants.push({
        kind: 'mixed',
        label: 'Hỗn số',
        latex: `${fraction.mixedLatex}${uLatex}`,
        exact: true
      });
    }
  }

  variants.push({
    kind: 'decimal',
    label: 'Thập phân',
    latex: `${decStr}${uLatex}`,
    exact: isExactInt || (!radical && !piForm && !(fraction && !fraction.exact))
  });

  if (dmsLatex) {
    variants.push({
      kind: 'dms',
      label: 'Độ-Phút-Giây',
      latex: dmsLatex,
      exact: false
    });
  }
  if (radianLatex) {
    variants.push({
      kind: 'radian',
      label: 'Radian',
      latex: radianLatex,
      exact: Boolean(radianLatex.includes('\\pi'))
    });
  }

  if (Math.abs(raw) >= 100 || (Math.abs(raw) > 0 && Math.abs(raw) < 0.01) || !isExactInt) {
    variants.push({
      kind: 'scientific',
      label: 'Khoa học',
      latex: `${sciLatex}${uLatex}`,
      exact: false
    });
  }

  return {
    raw,
    unit,
    isExactInt,
    decimalLatex: `${decStr}${uLatex}`,
    fraction,
    radical,
    piForm,
    scientificLatex: `${sciLatex}${uLatex}`,
    dmsLatex,
    radianLatex,
    variants
  };
}

/** Pick primary and optional secondary KaTeX expressions for a given display mode. */
export function selectDisplayForMode(
  bundle: FormattedNumberBundle,
  mode: ResultDisplayMode
): { primaryLatex: string; secondaryLatex?: string; badge?: string } {
  const uLatex = formatUnitLatex(bundle.unit);

  if (mode === 'decimal') {
    return { primaryLatex: bundle.decimalLatex };
  }

  if (mode === 'scientific') {
    return {
      primaryLatex: bundle.scientificLatex,
      secondaryLatex: bundle.scientificLatex !== bundle.decimalLatex ? `= ${bundle.decimalLatex}` : undefined
    };
  }

  if (mode === 'fraction') {
    if (bundle.isExactInt) {
      return { primaryLatex: bundle.decimalLatex };
    }
    if (bundle.fraction) {
      const prefix = bundle.fraction.exact ? '' : '\\approx\\,';
      return {
        primaryLatex: `${prefix}${bundle.fraction.latex}${uLatex}`,
        secondaryLatex: bundle.fraction.mixedLatex
          ? `= ${bundle.fraction.mixedLatex}${uLatex} \\;\\; (${bundle.decimalLatex})`
          : `\\approx ${bundle.decimalLatex}`,
        badge: bundle.fraction.exact ? 'Phân số đúng' : 'Xấp xỉ phân số'
      };
    }
    return { primaryLatex: bundle.decimalLatex };
  }

  if (mode === 'radical') {
    if (bundle.radical) {
      return {
        primaryLatex: `${bundle.radical.latex}${uLatex}`,
        secondaryLatex: `\\approx ${bundle.decimalLatex}`,
        badge: 'Căn thức đúng'
      };
    }
    if (bundle.piForm) {
      return {
        primaryLatex: `${bundle.piForm.latex}${uLatex}`,
        secondaryLatex: `\\approx ${bundle.decimalLatex}`,
        badge: 'Chính xác theo π'
      };
    }
    if (bundle.radianLatex && bundle.radianLatex.includes('\\pi')) {
      return {
        primaryLatex: bundle.radianLatex,
        secondaryLatex: `= ${bundle.decimalLatex}`,
        badge: 'Radian chuẩn π'
      };
    }
    if (bundle.fraction && bundle.fraction.exact) {
      return {
        primaryLatex: `${bundle.fraction.latex}${uLatex}`,
        secondaryLatex: `\\approx ${bundle.decimalLatex}`,
        badge: 'Phân số đúng'
      };
    }
    return { primaryLatex: bundle.decimalLatex };
  }

  // 'auto' mode: show the cleanest EXACT symbolic form as primary, with decimal below if symbolic
  if (bundle.radical) {
    return {
      primaryLatex: `${bundle.radical.latex}${uLatex}`,
      secondaryLatex: `\\approx ${bundle.decimalLatex}`
    };
  }
  if (bundle.piForm) {
    return {
      primaryLatex: `${bundle.piForm.latex}${uLatex}`,
      secondaryLatex: `\\approx ${bundle.decimalLatex}`
    };
  }
  if (bundle.fraction && bundle.fraction.exact && bundle.fraction.q <= 100) {
    return {
      primaryLatex: `${bundle.fraction.latex}${uLatex}`,
      secondaryLatex: `\\approx ${bundle.decimalLatex}`
    };
  }
  if (bundle.radianLatex && bundle.radianLatex.includes('\\pi')) {
    return {
      primaryLatex: bundle.decimalLatex,
      secondaryLatex: `= ${bundle.radianLatex}`
    };
  }
  return { primaryLatex: bundle.decimalLatex };
}

/**
 * Fallback parser for legacy formatted string values (e.g. "14.6969", "45°", "300 m/s", "1.633 / 3.5722", "3.31·10^-19 J").
 * Extracts a clean numeric value + unit if possible so every calculator benefits automatically.
 */
export function parseSingleFormattedValue(str: string): { num: number; unit: string; isAngle: boolean } | null {
  const trimmed = str.trim();
  // Skip compound strings with '/', '(', or descriptive text without leading number
  if (!trimmed || trimmed.includes(' / ') || trimmed.includes('(')) return null;

  // Match scientific notation like 3.31·10^-19 J
  const sciMatch = trimmed.match(/^(-?\d+(?:\.\d+)?)·10\^(-?\d+)\s*(.*)$/);
  if (sciMatch) {
    const mant = parseFloat(sciMatch[1]);
    const exp = parseInt(sciMatch[2], 10);
    if (Number.isFinite(mant) && Number.isFinite(exp)) {
      const unit = sciMatch[3].trim();
      return { num: mant * Math.pow(10, exp), unit, isAngle: unit === '°' };
    }
  }

  // Match standard number + optional unit (e.g., "14.6969", "36.87°", "12.5 m/s²")
  const stdMatch = trimmed.match(/^(-?\d+(?:\.\d+)?)\s*(°|[^\d\s].*)?$/);
  if (stdMatch) {
    const num = parseFloat(stdMatch[1]);
    if (Number.isFinite(num)) {
      const unit = (stdMatch[2] || '').trim();
      return { num, unit, isAngle: unit === '°' };
    }
  }

  return null;
}

/** Parse slash-separated pairs/triples like "1.633 / 3.5722" or "100 / 200 / 100 V". */
export function parseCompoundSlashValues(str: string): { nums: number[]; unit: string } | null {
  const trimmed = str.trim();
  if (!trimmed.includes(' / ') || trimmed.includes('(')) return null;
  const parts = trimmed.split(' / ').map(s => s.trim());
  if (parts.length < 2 || parts.length > 3) return null;

  const nums: number[] = [];
  let sharedUnit = '';
  for (let i = 0; i < parts.length; i++) {
    const parsed = parseSingleFormattedValue(parts[i]);
    if (!parsed) return null;
    nums.push(parsed.num);
    if (parsed.unit) sharedUnit = parsed.unit;
  }
  return { nums, unit: sharedUnit };
}
