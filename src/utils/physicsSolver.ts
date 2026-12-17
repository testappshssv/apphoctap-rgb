import type {
  SmartCalcOutput,
  SmartCalcResultItem,
  SmartCalcStep,
  SmartSolverConfig
} from './geometrySolver';

const DEG = Math.PI / 180;
const RAD = 180 / Math.PI;
const G_STD = 9.81;
const R_GAS = 8.31;
const K_COULOMB = 9e9;
const H_PLANCK = 6.625e-34;
const C_LIGHT = 3e8;
const EV_TO_J = 1.6e-19;
const EPS = 1e-9;

function parseOpt(s: string | undefined): number | null {
  if (!s || !s.trim()) return null;
  const v = parseFloat(s.replace(',', '.'));
  return Number.isFinite(v) ? v : null;
}

function fmt(n: number, digits = 4): string {
  if (!Number.isFinite(n)) return '—';
  if (Math.abs(n) < 1e-12) return '0';
  const abs = Math.abs(n);
  if (abs >= 1e6 || (abs > 0 && abs < 1e-3)) {
    const expStr = n.toExponential(3);
    const [mant, exp] = expStr.split('e');
    const cleanMant = Number(mant).toString();
    const cleanExp = parseInt(exp, 10);
    return `${cleanMant}·10^${cleanExp}`;
  }
  return Number(n.toFixed(digits)).toString();
}

function fmtLatex(n: number, digits = 4): string {
  if (!Number.isFinite(n)) return '\\text{—}';
  if (Math.abs(n) < 1e-12) return '0';
  const abs = Math.abs(n);
  if (abs >= 1e6 || (abs > 0 && abs < 1e-3)) {
    const expStr = n.toExponential(3);
    const [mant, exp] = expStr.split('e');
    const cleanMant = Number(mant).toString();
    const cleanExp = parseInt(exp, 10);
    return `${cleanMant}\\times 10^{${cleanExp}}`;
  }
  return Number(n.toFixed(digits)).toString();
}

function checkMismatch(given: number | null, calc: number, label: string, tol = 0.02): string | null {
  if (given === null) return null;
  const scale = Math.max(1, Math.abs(given), Math.abs(calc));
  if (Math.abs(given - calc) / scale > tol) {
    return `Giá trị nhập ${label} = ${fmt(given)} lệch với kết quả tính từ các đại lượng khác (${fmt(calc)}).`;
  }
  return null;
}

// =====================================================================
// 1. ĐỘNG HỌC CHẤT ĐIỂM (v0, v, a, t, s)
// =====================================================================
const kinematicsSolver: SmartSolverConfig = {
  hint: 'Nhập bất kỳ 3 đại lượng trong (v₀, v, a, t, s) và để trống các ô chưa biết — AI tự chọn hệ thức phù hợp (v = v₀ + at, s = v₀t + ½at², v² − v₀² = 2as) để giải đủ 5 đại lượng.',
  fields: [
    { key: 'v0', label: 'Vận tốc đầu v₀ (m/s)', placeholder: 'vd: 0' },
    { key: 'v', label: 'Vận tốc sau v (m/s)', placeholder: 'Để trống...' },
    { key: 'a', label: 'Gia tốc a (m/s²)', placeholder: 'vd: 9.8 hoặc 2' },
    { key: 't', label: 'Thời gian t (s)', placeholder: 'vd: 5' },
    { key: 's', label: 'Quãng đường s (m)', placeholder: 'Để trống...' }
  ],
  presets: [
    { label: 'Nhanh dần đều (v₀, a, t)', values: { v0: '4', a: '2', t: '5' } },
    { label: 'Rơi tự do từ 45 m (v₀=0, a=10, s)', values: { v0: '0', a: '10', s: '45' } },
    { label: 'Hãm phanh dừng lại (v₀, v=0, s)', values: { v0: '20', v: '0', s: '50' } },
    { label: 'Biết v₀, v, t', values: { v0: '6', v: '18', t: '4' } }
  ],
  solve(raw): SmartCalcOutput {
    const inV0 = parseOpt(raw.v0);
    const inV = parseOpt(raw.v);
    const inA = parseOpt(raw.a);
    const inT = parseOpt(raw.t);
    const inS = parseOpt(raw.s);

    let v0 = inV0;
    let v = inV;
    let a = inA;
    let t = inT;
    let s = inS;

    if (t !== null && t < 0) {
      return { status: 'error', message: 'Thời gian t phải lớn hơn hoặc bằng 0.', results: [], steps: [] };
    }

    const steps: SmartCalcStep[] = [];
    const warnings: string[] = [];

    for (let pass = 0; pass < 4; pass++) {
      let changed = false;

      // v = v0 + a*t
      if (v === null && v0 !== null && a !== null && t !== null) {
        v = v0 + a * t;
        steps.push({
          title: 'Tính vận tốc sau v từ phương trình vận tốc',
          latex: `v = v_0 + a\\,t = ${fmtLatex(v0)} + (${fmtLatex(a)})\\cdot ${fmtLatex(t)} = ${fmtLatex(v)}\\;\\text{m/s}`
        });
        changed = true;
      }
      if (v0 === null && v !== null && a !== null && t !== null) {
        v0 = v - a * t;
        steps.push({
          title: 'Suy ra vận tốc ban đầu v₀',
          latex: `v_0 = v - a\\,t = ${fmtLatex(v)} - (${fmtLatex(a)})\\cdot ${fmtLatex(t)} = ${fmtLatex(v0)}\\;\\text{m/s}`
        });
        changed = true;
      }
      if (a === null && v !== null && v0 !== null && t !== null && Math.abs(t) > EPS) {
        a = (v - v0) / t;
        steps.push({
          title: 'Tính gia tốc a',
          latex: `a = \\frac{v - v_0}{t} = \\frac{${fmtLatex(v)} - ${fmtLatex(v0)}}{${fmtLatex(t)}} = ${fmtLatex(a)}\\;\\text{m/s}^2`
        });
        changed = true;
      }
      if (t === null && v !== null && v0 !== null && a !== null && Math.abs(a) > EPS) {
        t = (v - v0) / a;
        if (t < -EPS) {
          return {
            status: 'error',
            message: 'Dữ liệu mâu thuẫn: Thời gian tính được bị âm (t < 0). Kiểm tra lại dấu của gia tốc a.',
            results: [],
            steps: []
          };
        }
        t = Math.max(0, t);
        steps.push({
          title: 'Tính thời gian t',
          latex: `t = \\frac{v - v_0}{a} = \\frac{${fmtLatex(v)} - ${fmtLatex(v0)}}{${fmtLatex(a)}} = ${fmtLatex(t)}\\;\\text{s}`
        });
        changed = true;
      }

      // s = v0*t + 0.5*a*t^2
      if (s === null && v0 !== null && a !== null && t !== null) {
        s = v0 * t + 0.5 * a * t * t;
        steps.push({
          title: 'Tính quãng đường s',
          latex: `s = v_0 t + \\frac{1}{2}at^2 = ${fmtLatex(v0)}\\cdot ${fmtLatex(t)} + \\frac{1}{2}(${fmtLatex(a)})\\cdot ${fmtLatex(t)}^2 = ${fmtLatex(s)}\\;\\text{m}`
        });
        changed = true;
      }
      if (s === null && v0 !== null && v !== null && t !== null) {
        s = ((v0 + v) / 2) * t;
        steps.push({
          title: 'Tính quãng đường s theo vận tốc trung bình',
          latex: `s = \\frac{v_0 + v}{2}\\,t = \\frac{${fmtLatex(v0)} + ${fmtLatex(v)}}{2}\\cdot ${fmtLatex(t)} = ${fmtLatex(s)}\\;\\text{m}`
        });
        changed = true;
      }
      if (t === null && s !== null && v0 !== null && v !== null && Math.abs(v0 + v) > EPS) {
        t = (2 * s) / (v0 + v);
        if (t < -EPS) {
          return {
            status: 'error',
            message: 'Thời gian t tính được âm — kiểm tra lại chiều của s, v₀ và v.',
            results: [],
            steps: []
          };
        }
        t = Math.max(0, t);
        steps.push({
          title: 'Tính thời gian t từ công thức quãng đường',
          latex: `t = \\frac{2s}{v_0 + v} = \\frac{2\\cdot ${fmtLatex(s)}}{${fmtLatex(v0)} + ${fmtLatex(v)}} = ${fmtLatex(t)}\\;\\text{s}`
        });
        changed = true;
      }

      // v^2 - v0^2 = 2 a s
      if (a === null && v !== null && v0 !== null && s !== null && Math.abs(s) > EPS) {
        a = (v * v - v0 * v0) / (2 * s);
        steps.push({
          title: 'Tính gia tốc a bằng hệ thức độc lập thời gian',
          latex: `a = \\frac{v^2 - v_0^2}{2s} = \\frac{${fmtLatex(v)}^2 - ${fmtLatex(v0)}^2}{2\\cdot ${fmtLatex(s)}} = ${fmtLatex(a)}\\;\\text{m/s}^2`
        });
        changed = true;
      }
      if (s === null && v !== null && v0 !== null && a !== null && Math.abs(a) > EPS) {
        s = (v * v - v0 * v0) / (2 * a);
        steps.push({
          title: 'Tính quãng đường s bằng hệ thức độc lập thời gian',
          latex: `s = \\frac{v^2 - v_0^2}{2a} = \\frac{${fmtLatex(v)}^2 - ${fmtLatex(v0)}^2}{2\\cdot (${fmtLatex(a)})} = ${fmtLatex(s)}\\;\\text{m}`
        });
        changed = true;
      }
      if (v === null && v0 !== null && a !== null && s !== null) {
        const v2 = v0 * v0 + 2 * a * s;
        if (v2 < -EPS) {
          return {
            status: 'error',
            message: 'Vô nghiệm: v₀² + 2as < 0 (vật không đi hết được quãng đường s với gia tốc này).',
            results: [],
            steps: []
          };
        }
        v = Math.sqrt(Math.max(0, v2));
        steps.push({
          title: 'Tính vận tốc sau v bằng hệ thức độc lập thời gian',
          latex: `v = \\sqrt{v_0^2 + 2as} = \\sqrt{${fmtLatex(v0)}^2 + 2(${fmtLatex(a)})(${fmtLatex(s)})} = ${fmtLatex(v)}\\;\\text{m/s}`
        });
        changed = true;
      }
      if (v0 === null && v !== null && a !== null && s !== null) {
        const v02 = v * v - 2 * a * s;
        if (v02 < -EPS) {
          return {
            status: 'error',
            message: 'Vô nghiệm: v² − 2as < 0.',
            results: [],
            steps: []
          };
        }
        v0 = Math.sqrt(Math.max(0, v02));
        steps.push({
          title: 'Tính vận tốc đầu v₀ từ hệ thức độc lập',
          latex: `v_0 = \\sqrt{v^2 - 2as} = ${fmtLatex(v0)}\\;\\text{m/s}`
        });
        changed = true;
      }
      // Given v0, s, t -> a = 2(s - v0*t)/t^2
      if (a === null && s !== null && v0 !== null && t !== null && Math.abs(t) > EPS) {
        a = (2 * (s - v0 * t)) / (t * t);
        steps.push({
          title: 'Tính gia tốc a từ phương trình quãng đường',
          latex: `a = \\frac{2(s - v_0 t)}{t^2} = \\frac{2(${fmtLatex(s)} - ${fmtLatex(v0)}\\cdot ${fmtLatex(t)})}{${fmtLatex(t)}^2} = ${fmtLatex(a)}\\;\\text{m/s}^2`
        });
        changed = true;
      }
      // Given v, s, t -> v0 = 2s/t - v
      if (v0 === null && s !== null && v !== null && t !== null && Math.abs(t) > EPS) {
        v0 = (2 * s) / t - v;
        steps.push({
          title: 'Tính vận tốc đầu v₀',
          latex: `v_0 = \\frac{2s}{t} - v = \\frac{2\\cdot ${fmtLatex(s)}}{${fmtLatex(t)}} - ${fmtLatex(v)} = ${fmtLatex(v0)}\\;\\text{m/s}`
        });
        changed = true;
      }
      // Given a, s, t -> v0 = (s - 0.5 a t^2)/t
      if (v0 === null && s !== null && a !== null && t !== null && Math.abs(t) > EPS) {
        v0 = (s - 0.5 * a * t * t) / t;
        steps.push({
          title: 'Tính vận tốc đầu v₀ từ s = v₀t + ½at²',
          latex: `v_0 = \\frac{s - \\frac{1}{2}at^2}{t} = ${fmtLatex(v0)}\\;\\text{m/s}`
        });
        changed = true;
      }

      if (!changed) break;
    }

    if (v0 === null || v === null || a === null || t === null || s === null) {
      return {
        status: 'need-more',
        message: 'Hãy nhập đủ ít nhất 3 trong 5 đại lượng (v₀, v, a, t, s) để AI giải toàn bộ chuyển động.',
        results: [],
        steps: []
      };
    }

    // Consistency check when 4+ inputs given
    const w1 = checkMismatch(inV, v0 + a * t, 'v');
    const w2 = checkMismatch(inS, v0 * t + 0.5 * a * t * t, 's');
    if (w1) warnings.push(w1);
    if (w2) warnings.push(w2);

    const vtb = t > EPS ? s / t : (v0 + v) / 2;
    const motionType =
      Math.abs(a) < 1e-6
        ? 'Chuyển động thẳng đều'
        : a * v0 >= 0
          ? 'Nhanh dần đều'
          : 'Chậm dần đều';

    const results: SmartCalcResultItem[] = [
      { label: 'Vận tốc đầu v₀', value: `${fmt(v0)} m/s`, raw: v0, unit: 'm/s', isSolved: inV0 === null, highlight: 'side' },
      { label: 'Vận tốc sau v', value: `${fmt(v)} m/s`, raw: v, unit: 'm/s', isSolved: inV === null, highlight: 'side' },
      { label: 'Gia tốc a', value: `${fmt(a)} m/s²`, raw: a, unit: 'm/s²', isSolved: inA === null, highlight: 'angle' },
      { label: 'Thời gian t', value: `${fmt(t)} s`, raw: t, unit: 's', isSolved: inT === null, highlight: 'side' },
      { label: 'Quãng đường s', value: `${fmt(s)} m`, raw: s, unit: 'm', isSolved: inS === null, highlight: 'metric' },
      { label: 'Vận tốc TB v_tb', value: `${fmt(vtb)} m/s`, raw: vtb, unit: 'm/s', isSolved: true, highlight: 'metric' },
      { label: 'Tính chất', value: motionType, isSolved: true, highlight: 'angle' }
    ];

    return {
      status: 'ok',
      warning: warnings[0],
      results,
      steps
    };
  }
};

// =====================================================================
// 2. ĐỘNG LỰC HỌC & CHUYỂN ĐỘNG TRÒN ĐỀU
// =====================================================================
const dynamicsSolver: SmartSolverConfig = {
  hint: 'Nhập bất kỳ tổ hợp hợp lệ nào trong (m, a, F, μ, v, r) — AI tự tính hợp lực F = ma, trọng lượng P = mg, lực ma sát trượt F_ms và gia tốc/lực hướng tâm.',
  fields: [
    { key: 'm', label: 'Khối lượng m (kg)', placeholder: 'vd: 5' },
    { key: 'a', label: 'Gia tốc a (m/s²)', placeholder: 'vd: 2' },
    { key: 'F', label: 'Hợp lực F (N)', placeholder: 'Để trống...' },
    { key: 'mu', label: 'Hệ số ma sát μ', placeholder: 'vd: 0.2' },
    { key: 'v', label: 'Tốc độ tròn v (m/s)', placeholder: 'vd: 6' },
    { key: 'r', label: 'Bán kính quỹ đạo r (m)', placeholder: 'vd: 3' }
  ],
  presets: [
    { label: 'Định luật II Newton & Ma sát', values: { m: '5', a: '2', mu: '0.2' } },
    { label: 'Tìm gia tốc từ F, m', values: { m: '4', F: '18', mu: '0.15' } },
    { label: 'Chuyển động tròn đều (m, v, r)', values: { m: '2', v: '6', r: '3' } }
  ],
  solve(raw): SmartCalcOutput {
    const inM = parseOpt(raw.m);
    const inA = parseOpt(raw.a);
    const inF = parseOpt(raw.F);
    const inMu = parseOpt(raw.mu);
    const inV = parseOpt(raw.v);
    const inR = parseOpt(raw.r);

    let m = inM;
    let a = inA;
    let F = inF;

    if ((m !== null && m <= 0) || (inR !== null && inR <= 0) || (inMu !== null && inMu < 0)) {
      return { status: 'error', message: 'Khối lượng m > 0, bán kính r > 0 và hệ số ma sát μ ≥ 0.', results: [], steps: [] };
    }

    const steps: SmartCalcStep[] = [];
    const results: SmartCalcResultItem[] = [];

    // Newton 2nd law
    if (F === null && m !== null && a !== null) {
      F = m * a;
      steps.push({
        title: 'Tính hợp lực tác dụng theo Định luật II Newton',
        latex: `F = m\\,a = ${fmtLatex(m)}\\cdot ${fmtLatex(a)} = ${fmtLatex(F)}\\;\\text{N}`
      });
    } else if (a === null && F !== null && m !== null) {
      a = F / m;
      steps.push({
        title: 'Tính gia tốc a theo Định luật II Newton',
        latex: `a = \\frac{F}{m} = \\frac{${fmtLatex(F)}}{${fmtLatex(m)}} = ${fmtLatex(a)}\\;\\text{m/s}^2`
      });
    } else if (m === null && F !== null && a !== null && Math.abs(a) > EPS) {
      m = F / a;
      if (m <= 0) return { status: 'error', message: 'Khối lượng m tính được phải dương (F và a cùng dấu).', results: [], steps: [] };
      steps.push({
        title: 'Tính khối lượng m của vật',
        latex: `m = \\frac{F}{a} = \\frac{${fmtLatex(F)}}{${fmtLatex(a)}} = ${fmtLatex(m)}\\;\\text{kg}`
      });
    }

    if (m !== null) {
      const P = m * G_STD;
      results.push({ label: 'Khối lượng m', value: `${fmt(m)} kg`, isSolved: inM === null, highlight: 'side' });
      results.push({ label: 'Trọng lượng P (g=9,81)', value: `${fmt(P)} N`, isSolved: true, highlight: 'metric' });
      steps.push({
        title: 'Tính trọng lượng P của vật trên mặt đất',
        latex: `P = m\\,g = ${fmtLatex(m)}\\cdot 9{,}81 = ${fmtLatex(P)}\\;\\text{N}`
      });

      if (inMu !== null) {
        const Fms = inMu * P;
        results.push({ label: 'Lực ma sát trượt F_ms', value: `${fmt(Fms)} N`, isSolved: true, highlight: 'angle' });
        steps.push({
          title: 'Tính lực ma sát trượt trên mặt phẳng ngang (N = P)',
          latex: `F_{ms} = \\mu\\,N = \\mu\\,m\\,g = ${fmtLatex(inMu)}\\cdot ${fmtLatex(P)} = ${fmtLatex(Fms)}\\;\\text{N}`
        });
        if (F !== null) {
          const Fkeo = F + Fms;
          results.push({ label: 'Lực kéo cần thiết F_k', value: `${fmt(Fkeo)} N`, isSolved: true, highlight: 'metric' });
          steps.push({
            title: 'Lực kéo ngang thắng ma sát để tạo hợp lực F',
            latex: `F_k = F + F_{ms} = ${fmtLatex(F)} + ${fmtLatex(Fms)} = ${fmtLatex(Fkeo)}\\;\\text{N}`
          });
        }
      }
    }

    if (a !== null) results.push({ label: 'Gia tốc a', value: `${fmt(a)} m/s²`, isSolved: inA === null, highlight: 'side' });
    if (F !== null) results.push({ label: 'Hợp lực F', value: `${fmt(F)} N`, isSolved: inF === null, highlight: 'metric' });

    if (inV !== null && inR !== null) {
      const omega = inV / inR;
      const aht = (inV * inV) / inR;
      const T = omega > EPS ? (2 * Math.PI) / omega : Infinity;
      results.push({ label: 'Tốc độ góc ω', value: `${fmt(omega)} rad/s`, isSolved: true, highlight: 'angle' });
      results.push({ label: 'Gia tốc hướng tâm a_ht', value: `${fmt(aht)} m/s²`, isSolved: true, highlight: 'side' });
      if (Number.isFinite(T)) {
        results.push({ label: 'Chu kỳ quay T', value: `${fmt(T)} s`, isSolved: true, highlight: 'metric' });
      }
      steps.push({
        title: 'Tính tốc độ góc ω và gia tốc hướng tâm a_ht',
        latex: `\\omega = \\frac{v}{r} = ${fmtLatex(omega)}\\;\\text{rad/s} \\quad ; \\quad a_{ht} = \\frac{v^2}{r} = \\frac{${fmtLatex(inV)}^2}{${fmtLatex(inR)}} = ${fmtLatex(aht)}\\;\\text{m/s}^2`
      });
      if (m !== null) {
        const Fht = m * aht;
        results.push({ label: 'Lực hướng tâm F_ht', value: `${fmt(Fht)} N`, isSolved: true, highlight: 'metric' });
        steps.push({
          title: 'Tính lực hướng tâm F_ht',
          latex: `F_{ht} = m\\,a_{ht} = ${fmtLatex(m)}\\cdot ${fmtLatex(aht)} = ${fmtLatex(Fht)}\\;\\text{N}`
        });
      }
    }

    if (results.length === 0) {
      return {
        status: 'need-more',
        message: 'Nhập ít nhất 2 đại lượng (vd: m và a, hoặc F và m, hoặc v và r) để AI tính toán.',
        results: [],
        steps: []
      };
    }

    return {
      status: 'ok',
      warning: m !== null && a !== null ? checkMismatch(inF, m * a, 'F') || undefined : undefined,
      results,
      steps
    };
  }
};

// =====================================================================
// 3. CÔNG, CÔNG SUẤT, ĐỘNG NĂNG, THẾ NĂNG & ĐỘNG LƯỢNG
// =====================================================================
const workEnergySolver: SmartSolverConfig = {
  hint: 'Nhập lực F, quãng đường s, góc α, thời gian t để tính Công & Công suất — hoặc nhập m, v, h để tính Động năng, Thế năng, Cơ năng & Động lượng.',
  fields: [
    { key: 'F', label: 'Lực tác dụng F (N)', placeholder: 'vd: 100' },
    { key: 's', label: 'Quãng đường s (m)', placeholder: 'vd: 12' },
    { key: 'alpha', label: 'Góc hợp α (°)', placeholder: 'Mặc định 0°' },
    { key: 't', label: 'Thời gian t (s)', placeholder: 'vd: 4' },
    { key: 'm', label: 'Khối lượng m (kg)', placeholder: 'vd: 2' },
    { key: 'v', label: 'Vận tốc v (m/s)', placeholder: 'vd: 10' },
    { key: 'h', label: 'Độ cao h (m)', placeholder: 'vd: 5' }
  ],
  presets: [
    { label: 'Tính Công & Công suất (F, s, α=60°, t)', values: { F: '100', s: '12', alpha: '60', t: '4' } },
    { label: 'Tính Cơ năng & Động lượng (m, v, h)', values: { m: '2', v: '10', h: '5' } },
    { label: 'Kéo thẳng không góc (F, s, t)', values: { F: '250', s: '20', alpha: '0', t: '10' } }
  ],
  solve(raw): SmartCalcOutput {
    const F = parseOpt(raw.F);
    const s = parseOpt(raw.s);
    const alpha = parseOpt(raw.alpha) ?? 0;
    const t = parseOpt(raw.t);
    const m = parseOpt(raw.m);
    const v = parseOpt(raw.v);
    const h = parseOpt(raw.h);

    if ((t !== null && t <= 0) || (m !== null && m <= 0)) {
      return { status: 'error', message: 'Thời gian t > 0 và khối lượng m > 0.', results: [], steps: [] };
    }

    const steps: SmartCalcStep[] = [];
    const results: SmartCalcResultItem[] = [];

    if (F !== null && s !== null) {
      const A = F * s * Math.cos(alpha * DEG);
      results.push({ label: 'Công cơ học A', value: `${fmt(A)} J`, isSolved: true, highlight: 'metric' });
      steps.push({
        title: 'Tính công cơ học A',
        latex: `A = F\\,s\\cos\\alpha = ${fmtLatex(F)}\\cdot ${fmtLatex(s)}\\cdot \\cos(${fmtLatex(alpha)}^\\circ) = ${fmtLatex(A)}\\;\\text{J}`
      });
      if (t !== null) {
        const P = A / t;
        results.push({ label: 'Công suất P', value: `${fmt(P)} W`, isSolved: true, highlight: 'angle' });
        steps.push({
          title: 'Tính công suất trung bình 𝒫',
          latex: `\\mathcal{P} = \\frac{A}{t} = \\frac{${fmtLatex(A)}}{${fmtLatex(t)}} = ${fmtLatex(P)}\\;\\text{W}`
        });
      }
    }

    let Wd: number | null = null;
    let Wt: number | null = null;

    if (m !== null && v !== null) {
      Wd = 0.5 * m * v * v;
      const p = m * v;
      results.push({ label: 'Động năng W_đ', value: `${fmt(Wd)} J`, isSolved: true, highlight: 'side' });
      results.push({ label: 'Động lượng p', value: `${fmt(p)} kg·m/s`, isSolved: true, highlight: 'angle' });
      steps.push({
        title: 'Tính động năng W_đ và động lượng p',
        latex: `W_{\\text{đ}} = \\frac{1}{2}mv^2 = \\frac{1}{2}\\cdot ${fmtLatex(m)}\\cdot ${fmtLatex(v)}^2 = ${fmtLatex(Wd)}\\;\\text{J} \\quad ; \\quad p = m\\,v = ${fmtLatex(p)}\\;\\text{kg}\\cdot\\text{m/s}`
      });
    }

    if (m !== null && h !== null) {
      Wt = m * G_STD * h;
      results.push({ label: 'Thế năng trọng trường W_t', value: `${fmt(Wt)} J`, isSolved: true, highlight: 'side' });
      steps.push({
        title: 'Tính thế năng trọng trường (g = 9,81 m/s²)',
        latex: `W_t = m\\,g\\,h = ${fmtLatex(m)}\\cdot 9{,}81\\cdot ${fmtLatex(h)} = ${fmtLatex(Wt)}\\;\\text{J}`
      });
    }

    if (Wd !== null && Wt !== null) {
      const W = Wd + Wt;
      const hMax = W / (m! * G_STD);
      const vMax = Math.sqrt((2 * W) / m!);
      results.push({ label: 'Cơ năng toàn phần W', value: `${fmt(W)} J`, isSolved: true, highlight: 'metric' });
      results.push({ label: 'Độ cao cực đại h_max', value: `${fmt(hMax)} m`, isSolved: true, highlight: 'metric' });
      results.push({ label: 'Vận tốc chạm đất v_max', value: `${fmt(vMax)} m/s`, isSolved: true, highlight: 'side' });
      steps.push({
        title: 'Áp dụng bảo toàn cơ năng (bỏ qua ma sát)',
        latex: `W = W_{\\text{đ}} + W_t = ${fmtLatex(W)}\\;\\text{J} \\implies h_{\\max} = \\frac{W}{mg} = ${fmtLatex(hMax)}\\;\\text{m},\\quad v_{\\max} = \\sqrt{\\frac{2W}{m}} = ${fmtLatex(vMax)}\\;\\text{m/s}`
      });
    }

    if (results.length === 0) {
      return {
        status: 'need-more',
        message: 'Hãy nhập (F, s) để tính công hoặc (m, v, h) để tính động năng, thế năng, cơ năng.',
        results: [],
        steps: []
      };
    }

    return { status: 'ok', results, steps };
  }
};

// =====================================================================
// 4. KHỐI LƯỢNG RIÊNG, ÁP SUẤT & LỰC ĐẨY ÁC-SI-MÉT
// =====================================================================
const fluidsSolver: SmartSolverConfig = {
  hint: 'Nhập (F, S) hoặc (p, S) để giải áp suất chất rắn; nhập (ρ, h) để tính áp suất chất lỏng; nhập (ρ, V) để tính lực đẩy Ác-si-mét.',
  fields: [
    { key: 'F', label: 'Áp lực F (N)', placeholder: 'vd: 600' },
    { key: 'S', label: 'Diện tích ép S (m²)', placeholder: 'vd: 0.03' },
    { key: 'p', label: 'Áp suất p (Pa)', placeholder: 'Để trống...' },
    { key: 'rho', label: 'Khối lượng riêng ρ (kg/m³)', placeholder: 'Nước: 1000' },
    { key: 'h', label: 'Độ sâu chất lỏng h (m)', placeholder: 'vd: 2.5' },
    { key: 'V', label: 'Thể tích chìm V (m³)', placeholder: 'vd: 0.02' }
  ],
  presets: [
    { label: 'Áp suất chất rắn (F, S)', values: { F: '600', S: '0.03' } },
    { label: 'Lặn dưới nước (ρ=1000, h=10m)', values: { rho: '1000', h: '10' } },
    { label: 'Lực đẩy Ác-si-mét (ρ=1000, V=0.05)', values: { rho: '1000', V: '0.05' } }
  ],
  solve(raw): SmartCalcOutput {
    const inF = parseOpt(raw.F);
    const inS = parseOpt(raw.S);
    const inP = parseOpt(raw.p);
    const rho = parseOpt(raw.rho);
    const h = parseOpt(raw.h);
    const V = parseOpt(raw.V);

    if ((inS !== null && inS <= 0) || (rho !== null && rho <= 0) || (h !== null && h < 0) || (V !== null && V < 0)) {
      return { status: 'error', message: 'S > 0, ρ > 0, độ sâu h ≥ 0 và thể tích V ≥ 0.', results: [], steps: [] };
    }

    const steps: SmartCalcStep[] = [];
    const results: SmartCalcResultItem[] = [];

    let F = inF;
    let S = inS;
    let p = inP;

    if (p === null && F !== null && S !== null) {
      p = F / S;
      steps.push({
        title: 'Tính áp suất chất rắn p',
        latex: `p = \\frac{F}{S} = \\frac{${fmtLatex(F)}}{${fmtLatex(S)}} = ${fmtLatex(p)}\\;\\text{Pa}`
      });
    } else if (F === null && p !== null && S !== null) {
      F = p * S;
      steps.push({
        title: 'Tính áp lực F từ áp suất và diện tích',
        latex: `F = p\\,S = ${fmtLatex(p)}\\cdot ${fmtLatex(S)} = ${fmtLatex(F)}\\;\\text{N}`
      });
    } else if (S === null && F !== null && p !== null && Math.abs(p) > EPS) {
      S = F / p;
      steps.push({
        title: 'Tính diện tích bị ép S',
        latex: `S = \\frac{F}{p} = \\frac{${fmtLatex(F)}}{${fmtLatex(p)}} = ${fmtLatex(S)}\\;\\text{m}^2`
      });
    }

    if (p !== null) results.push({ label: 'Áp suất p', value: `${fmt(p)} Pa (${fmt(p / 1000)} kPa)`, isSolved: inP === null, highlight: 'metric' });
    if (F !== null) results.push({ label: 'Áp lực F', value: `${fmt(F)} N`, isSolved: inF === null, highlight: 'side' });
    if (S !== null) results.push({ label: 'Diện tích ép S', value: `${fmt(S)} m²`, isSolved: inS === null, highlight: 'side' });

    if (rho !== null) {
      const d = rho * G_STD;
      results.push({ label: 'Trọng lượng riêng d', value: `${fmt(d)} N/m³`, isSolved: true, highlight: 'angle' });
      if (h !== null) {
        const pLiq = rho * G_STD * h;
        results.push({ label: 'Áp suất chất lỏng p_lỏng', value: `${fmt(pLiq)} Pa (${fmt(pLiq / 101325)} atm)`, isSolved: true, highlight: 'metric' });
        steps.push({
          title: 'Tính áp suất chất lỏng ở độ sâu h',
          latex: `p_{\\text{lỏng}} = \\rho\\,g\\,h = ${fmtLatex(rho)}\\cdot 9{,}81\\cdot ${fmtLatex(h)} = ${fmtLatex(pLiq)}\\;\\text{Pa}`
        });
      }
      if (V !== null) {
        const FA = rho * G_STD * V;
        const mDisplaced = rho * V;
        results.push({ label: 'Lực đẩy Ác-si-mét F_A', value: `${fmt(FA)} N`, isSolved: true, highlight: 'metric' });
        results.push({ label: 'Khối lượng chất lỏng chiếm chỗ', value: `${fmt(mDisplaced)} kg`, isSolved: true, highlight: 'side' });
        steps.push({
          title: 'Tính lực đẩy Ác-si-mét F_A',
          latex: `F_A = \\rho\\,g\\,V = ${fmtLatex(rho)}\\cdot 9{,}81\\cdot ${fmtLatex(V)} = ${fmtLatex(FA)}\\;\\text{N}`
        });
      }
    }

    if (results.length === 0) {
      return {
        status: 'need-more',
        message: 'Nhập ít nhất 2 đại lượng liên quan (F & S, hoặc ρ & h, hoặc ρ & V) để AI giải.',
        results: [],
        steps: []
      };
    }

    return { status: 'ok', results, steps };
  }
};

// =====================================================================
// 5. NHIỆT HỌC & NHIỆT LƯỢNG (Q = m c Δt)
// =====================================================================
const heatThermoSolver: SmartSolverConfig = {
  hint: 'Nhập bất kỳ 3 trong 4 đại lượng (Q, m, c, Δt) — AI tự suy đại lượng còn thiếu từ Q = m·c·Δt và đổi sang kJ, kcal.',
  fields: [
    { key: 'Q', label: 'Nhiệt lượng Q (J)', placeholder: 'Để trống...' },
    { key: 'm', label: 'Khối lượng m (kg)', placeholder: 'vd: 2' },
    { key: 'c', label: 'Nhiệt dung riêng c (J/kg·K)', placeholder: 'Nước: 4200' },
    { key: 'dt', label: 'Độ tăng nhiệt Δt (°C hoặc K)', placeholder: 'vd: 75' }
  ],
  presets: [
    { label: 'Đun sôi 2 kg nước (25°C → 100°C)', values: { m: '2', c: '4200', dt: '75' } },
    { label: 'Tìm nhiệt dung riêng c', values: { Q: '35200', m: '1', dt: '40' } },
    { label: 'Tìm độ tăng nhiệt độ Δt', values: { Q: '84000', m: '0.5', c: '4200' } }
  ],
  solve(raw): SmartCalcOutput {
    const inQ = parseOpt(raw.Q);
    const inM = parseOpt(raw.m);
    const inC = parseOpt(raw.c);
    const inDt = parseOpt(raw.dt);

    let Q = inQ;
    let m = inM;
    let c = inC;
    let dt = inDt;

    if ((m !== null && m <= 0) || (c !== null && c <= 0)) {
      return { status: 'error', message: 'Khối lượng m và nhiệt dung riêng c phải lớn hơn 0.', results: [], steps: [] };
    }

    const steps: SmartCalcStep[] = [];

    if (Q === null && m !== null && c !== null && dt !== null) {
      Q = m * c * dt;
      steps.push({
        title: 'Tính nhiệt lượng thu vào / tỏa ra',
        latex: `Q = m\\,c\\,\\Delta t = ${fmtLatex(m)}\\cdot ${fmtLatex(c)}\\cdot ${fmtLatex(dt)} = ${fmtLatex(Q)}\\;\\text{J}`
      });
    } else if (m === null && Q !== null && c !== null && dt !== null && Math.abs(dt) > EPS) {
      m = Q / (c * dt);
      steps.push({
        title: 'Tính khối lượng vật m',
        latex: `m = \\frac{Q}{c\\,\\Delta t} = \\frac{${fmtLatex(Q)}}{${fmtLatex(c)}\\cdot ${fmtLatex(dt)}} = ${fmtLatex(m)}\\;\\text{kg}`
      });
    } else if (c === null && Q !== null && m !== null && dt !== null && Math.abs(dt) > EPS) {
      c = Q / (m * dt);
      steps.push({
        title: 'Tính nhiệt dung riêng c',
        latex: `c = \\frac{Q}{m\\,\\Delta t} = \\frac{${fmtLatex(Q)}}{${fmtLatex(m)}\\cdot ${fmtLatex(dt)}} = ${fmtLatex(c)}\\;\\text{J/(kg}\\cdot\\text{K)}`
      });
    } else if (dt === null && Q !== null && m !== null && c !== null) {
      dt = Q / (m * c);
      steps.push({
        title: 'Tính độ biến thiên nhiệt độ Δt',
        latex: `\\Delta t = \\frac{Q}{m\\,c} = \\frac{${fmtLatex(Q)}}{${fmtLatex(m)}\\cdot ${fmtLatex(c)}} = ${fmtLatex(dt)}\\;^\\circ\\text{C}`
      });
    } else if (Q === null || m === null || c === null || dt === null) {
      return {
        status: 'need-more',
        message: 'Nhập đủ 3 trong 4 đại lượng (Q, m, c, Δt) để AI tính đại lượng còn lại.',
        results: [],
        steps: []
      };
    }

    return {
      status: 'ok',
      warning: checkMismatch(inQ, m * c * dt, 'Q') || undefined,
      results: [
        { label: 'Nhiệt lượng Q', value: `${fmt(Q)} J (${fmt(Q / 1000)} kJ)`, isSolved: inQ === null, highlight: 'metric' },
        { label: 'Quy đổi kcal', value: `${fmt(Q / 4186)} kcal`, isSolved: true, highlight: 'angle' },
        { label: 'Khối lượng m', value: `${fmt(m)} kg`, isSolved: inM === null, highlight: 'side' },
        { label: 'Nhiệt dung riêng c', value: `${fmt(c)} J/(kg·K)`, isSolved: inC === null, highlight: 'side' },
        { label: 'Độ chênh nhiệt Δt', value: `${fmt(dt)} °C`, isSolved: inDt === null, highlight: 'side' }
      ],
      steps
    };
  }
};

// =====================================================================
// 6. PHƯƠNG TRÌNH TRẠNG THÁI KHÍ LÝ TƯỞNG (pV = nRT)
// =====================================================================
const idealGasSolver: SmartSolverConfig = {
  hint: 'Nhập bất kỳ 3 trong 4 đại lượng (p, V, n, T) — AI giải phương trình Clapeyron pV = nRT (R = 8,31 J/mol·K) và quy đổi atm, °C.',
  fields: [
    { key: 'p', label: 'Áp suất p (Pa)', placeholder: '1 atm = 101325' },
    { key: 'V', label: 'Thể tích V (m³)', placeholder: '1 L = 0.001' },
    { key: 'n', label: 'Số mol khí n (mol)', placeholder: 'vd: 1' },
    { key: 'T', label: 'Nhiệt độ tuyệt đối T (K)', placeholder: '27°C = 300 K' }
  ],
  presets: [
    { label: '1 mol khí ở 27°C, 1 atm → tìm V', values: { p: '101325', n: '1', T: '300' } },
    { label: 'Tìm áp suất p (V=0.02 m³, n=2, T=350K)', values: { V: '0.02', n: '2', T: '350' } },
    { label: 'Tìm nhiệt độ T (p=200000, V=0.015, n=1)', values: { p: '200000', V: '0.015', n: '1' } }
  ],
  solve(raw): SmartCalcOutput {
    const inP = parseOpt(raw.p);
    const inV = parseOpt(raw.V);
    const inN = parseOpt(raw.n);
    const inT = parseOpt(raw.T);

    let p = inP;
    let V = inV;
    let n = inN;
    let T = inT;

    if ((p !== null && p <= 0) || (V !== null && V <= 0) || (n !== null && n <= 0) || (T !== null && T <= 0)) {
      return { status: 'error', message: 'Các đại lượng p, V, n, T (Kelvin) đều phải lớn hơn 0.', results: [], steps: [] };
    }

    const steps: SmartCalcStep[] = [];
    if (p === null && V !== null && n !== null && T !== null) {
      p = (n * R_GAS * T) / V;
      steps.push({
        title: 'Tính áp suất p theo phương trình Clapeyron',
        latex: `p = \\frac{nRT}{V} = \\frac{${fmtLatex(n)}\\cdot 8{,}31\\cdot ${fmtLatex(T)}}{${fmtLatex(V)}} = ${fmtLatex(p)}\\;\\text{Pa}`
      });
    } else if (V === null && p !== null && n !== null && T !== null) {
      V = (n * R_GAS * T) / p;
      steps.push({
        title: 'Tính thể tích V của khối khí',
        latex: `V = \\frac{nRT}{p} = \\frac{${fmtLatex(n)}\\cdot 8{,}31\\cdot ${fmtLatex(T)}}{${fmtLatex(p)}} = ${fmtLatex(V)}\\;\\text{m}^3`
      });
    } else if (n === null && p !== null && V !== null && T !== null) {
      n = (p * V) / (R_GAS * T);
      steps.push({
        title: 'Tính số mol khí n',
        latex: `n = \\frac{pV}{RT} = \\frac{${fmtLatex(p)}\\cdot ${fmtLatex(V)}}{8{,}31\\cdot ${fmtLatex(T)}} = ${fmtLatex(n)}\\;\\text{mol}`
      });
    } else if (T === null && p !== null && V !== null && n !== null) {
      T = (p * V) / (n * R_GAS);
      steps.push({
        title: 'Tính nhiệt độ tuyệt đối T',
        latex: `T = \\frac{pV}{nR} = \\frac{${fmtLatex(p)}\\cdot ${fmtLatex(V)}}{${fmtLatex(n)}\\cdot 8{,}31} = ${fmtLatex(T)}\\;\\text{K}`
      });
    } else if (p === null || V === null || n === null || T === null) {
      return {
        status: 'need-more',
        message: 'Nhập đủ 3 trong 4 đại lượng (p, V, n, T) để AI giải trạng thái khí lý tưởng.',
        results: [],
        steps: []
      };
    }

    const tC = T - 273.15;
    const Ed = 1.5 * 1.38e-23 * T;

    return {
      status: 'ok',
      warning: checkMismatch(inP, (n * R_GAS * T) / V, 'p') || undefined,
      results: [
        { label: 'Áp suất p', value: `${fmt(p)} Pa (${fmt(p / 101325)} atm)`, isSolved: inP === null, highlight: 'metric' },
        { label: 'Thể tích V', value: `${fmt(V)} m³ (${fmt(V * 1000)} lít)`, isSolved: inV === null, highlight: 'side' },
        { label: 'Số mol khí n', value: `${fmt(n)} mol`, isSolved: inN === null, highlight: 'side' },
        { label: 'Nhiệt độ T', value: `${fmt(T)} K (${fmt(tC, 2)} °C)`, isSolved: inT === null, highlight: 'angle' },
        { label: 'Động năng TB phân tử', value: `${fmt(Ed)} J`, isSolved: true, highlight: 'metric' }
      ],
      steps
    };
  }
};

// =====================================================================
// 7. ĐỊNH LUẬT ÔM, CÔNG SUẤT & JUN-LEN-XƠ (U, I, R, P, t)
// =====================================================================
const ohmDcSolver: SmartSolverConfig = {
  hint: 'Nhập bất kỳ 2 trong 4 đại lượng (U, I, R, 𝒫) và tùy chọn thời gian t — AI tự tính đủ điện áp, dòng điện, điện trở, công suất và nhiệt lượng tỏa ra Q.',
  fields: [
    { key: 'U', label: 'Hiệu điện thế U (V)', placeholder: 'vd: 220' },
    { key: 'I', label: 'Cường độ dòng I (A)', placeholder: 'Để trống...' },
    { key: 'R', label: 'Điện trở R (Ω)', placeholder: 'vd: 44' },
    { key: 'P', label: 'Công suất 𝒫 (W)', placeholder: 'Để trống...' },
    { key: 't', label: 'Thời gian t (s) [tùy chọn]', placeholder: 'vd: 600' }
  ],
  presets: [
    { label: 'Bếp điện 220V – 44Ω trong 10 phút', values: { U: '220', R: '44', t: '600' } },
    { label: 'Bóng đèn 220V – 100W → tìm I, R', values: { U: '220', P: '100', t: '3600' } },
    { label: 'Biết I = 2 A, R = 15 Ω', values: { I: '2', R: '15', t: '120' } }
  ],
  solve(raw): SmartCalcOutput {
    const inU = parseOpt(raw.U);
    const inI = parseOpt(raw.I);
    const inR = parseOpt(raw.R);
    const inP = parseOpt(raw.P);
    const t = parseOpt(raw.t);

    let U = inU;
    let I = inI;
    let R = inR;
    let P = inP;

    if ((U !== null && U < 0) || (I !== null && I < 0) || (R !== null && R <= 0) || (P !== null && P < 0) || (t !== null && t < 0)) {
      return { status: 'error', message: 'U, I, 𝒫, t không âm và điện trở R > 0.', results: [], steps: [] };
    }

    const steps: SmartCalcStep[] = [];

    if (U !== null && R !== null) {
      if (I === null) {
        I = U / R;
        steps.push({ title: 'Áp dụng Định luật Ôm tìm I', latex: `I = \\frac{U}{R} = \\frac{${fmtLatex(U)}}{${fmtLatex(R)}} = ${fmtLatex(I)}\\;\\text{A}` });
      }
      if (P === null) {
        P = (U * U) / R;
        steps.push({ title: 'Tính công suất điện 𝒫', latex: `\\mathcal{P} = \\frac{U^2}{R} = \\frac{${fmtLatex(U)}^2}{${fmtLatex(R)}} = ${fmtLatex(P)}\\;\\text{W}` });
      }
    } else if (I !== null && R !== null) {
      if (U === null) {
        U = I * R;
        steps.push({ title: 'Tính hiệu điện thế U', latex: `U = I\\,R = ${fmtLatex(I)}\\cdot ${fmtLatex(R)} = ${fmtLatex(U)}\\;\\text{V}` });
      }
      if (P === null) {
        P = I * I * R;
        steps.push({ title: 'Tính công suất tỏa nhiệt 𝒫', latex: `\\mathcal{P} = I^2 R = ${fmtLatex(I)}^2\\cdot ${fmtLatex(R)} = ${fmtLatex(P)}\\;\\text{W}` });
      }
    } else if (U !== null && I !== null && I > EPS) {
      if (R === null) {
        R = U / I;
        steps.push({ title: 'Tính điện trở R', latex: `R = \\frac{U}{I} = \\frac{${fmtLatex(U)}}{${fmtLatex(I)}} = ${fmtLatex(R)}\\;\\Omega` });
      }
      if (P === null) {
        P = U * I;
        steps.push({ title: 'Tính công suất điện 𝒫', latex: `\\mathcal{P} = U\\,I = ${fmtLatex(U)}\\cdot ${fmtLatex(I)} = ${fmtLatex(P)}\\;\\text{W}` });
      }
    } else if (U !== null && P !== null && U > EPS && P > EPS) {
      if (I === null) {
        I = P / U;
        steps.push({ title: 'Tính cường độ dòng điện I', latex: `I = \\frac{\\mathcal{P}}{U} = \\frac{${fmtLatex(P)}}{${fmtLatex(U)}} = ${fmtLatex(I)}\\;\\text{A}` });
      }
      if (R === null) {
        R = (U * U) / P;
        steps.push({ title: 'Tính điện trở R', latex: `R = \\frac{U^2}{\\mathcal{P}} = \\frac{${fmtLatex(U)}^2}{${fmtLatex(P)}} = ${fmtLatex(R)}\\;\\Omega` });
      }
    } else if (I !== null && P !== null && I > EPS) {
      if (U === null) {
        U = P / I;
        steps.push({ title: 'Tính hiệu điện thế U', latex: `U = \\frac{\\mathcal{P}}{I} = \\frac{${fmtLatex(P)}}{${fmtLatex(I)}} = ${fmtLatex(U)}\\;\\text{V}` });
      }
      if (R === null) {
        R = P / (I * I);
        steps.push({ title: 'Tính điện trở R', latex: `R = \\frac{\\mathcal{P}}{I^2} = \\frac{${fmtLatex(P)}}{${fmtLatex(I)}^2} = ${fmtLatex(R)}\\;\\Omega` });
      }
    } else if (R !== null && P !== null) {
      if (I === null) {
        I = Math.sqrt(P / R);
        steps.push({ title: 'Tính cường độ dòng điện I', latex: `I = \\sqrt{\\frac{\\mathcal{P}}{R}} = \\sqrt{\\frac{${fmtLatex(P)}}{${fmtLatex(R)}}} = ${fmtLatex(I)}\\;\\text{A}` });
      }
      if (U === null) {
        U = Math.sqrt(P * R);
        steps.push({ title: 'Tính hiệu điện thế U', latex: `U = \\sqrt{\\mathcal{P}\\,R} = \\sqrt{${fmtLatex(P)}\\cdot ${fmtLatex(R)}} = ${fmtLatex(U)}\\;\\text{V}` });
      }
    } else {
      return {
        status: 'need-more',
        message: 'Nhập đủ 2 trong 4 đại lượng (U, I, R, 𝒫) để AI tự động giải toàn bộ mạch điện.',
        results: [],
        steps: []
      };
    }

    const results: SmartCalcResultItem[] = [
      { label: 'Hiệu điện thế U', value: `${fmt(U!)} V`, raw: U!, unit: 'V', isSolved: inU === null, highlight: 'side' },
      { label: 'Cường độ dòng I', value: `${fmt(I!)} A`, raw: I!, unit: 'A', isSolved: inI === null, highlight: 'side' },
      { label: 'Điện trở R', value: `${fmt(R!)} Ω`, raw: R!, unit: 'Ω', isSolved: inR === null, highlight: 'angle' },
      { label: 'Công suất 𝒫', value: `${fmt(P!)} W`, raw: P!, unit: 'W', isSolved: inP === null, highlight: 'metric' }
    ];

    if (t !== null) {
      const A = P! * t;
      const kWh = A / 3.6e6;
      results.push({ label: 'Điện năng / Nhiệt lượng Q', value: `${fmt(A)} J`, raw: A, unit: 'J', isSolved: true, highlight: 'metric' });
      results.push({ label: 'Số điện tiêu thụ', value: `${fmt(kWh)} kWh`, raw: kWh, unit: 'kWh', isSolved: true, highlight: 'angle' });
      steps.push({
        title: 'Định luật Jun–Len-xơ: Điện năng & Nhiệt lượng tỏa ra',
        latex: `Q = A = \\mathcal{P}\\,t = I^2 R\\,t = ${fmtLatex(P!)}\\cdot ${fmtLatex(t)} = ${fmtLatex(A)}\\;\\text{J} = ${fmtLatex(kWh)}\\;\\text{kWh}`
      });
    }

    return { status: 'ok', results, steps };
  }
};

// =====================================================================
// 8. TĨNH ĐIỆN HỌC & TỤ ĐIỆN
// =====================================================================
const electrostaticsSolver: SmartSolverConfig = {
  hint: 'Nhập (q₁, q₂, r, ε) để tính lực Cu-lông & cường độ điện trường E₁; hoặc nhập tụ điện (C, U) để tính điện tích Q và năng lượng W.',
  fields: [
    { key: 'q1', label: 'Điện tích q₁ (µC)', placeholder: 'vd: 2' },
    { key: 'q2', label: 'Điện tích q₂ (µC)', placeholder: 'vd: -4' },
    { key: 'r', label: 'Khoảng cách r (m)', placeholder: 'vd: 0.2' },
    { key: 'eps', label: 'Hằng số điện môi ε', placeholder: 'Chân không: 1' },
    { key: 'C', label: 'Điện dung tụ C (µF)', placeholder: 'vd: 10' },
    { key: 'U', label: 'Hiệu điện thế tụ U (V)', placeholder: 'vd: 50' }
  ],
  presets: [
    { label: 'Lực Cu-lông (q₁=2µC, q₂=-4µC, r=0.2m)', values: { q1: '2', q2: '-4', r: '0.2', eps: '1' } },
    { label: 'Tụ điện (C=10µF, U=50V)', values: { C: '10', U: '50' } },
    { label: 'Cường độ điện trường E₁', values: { q1: '5', r: '0.3', eps: '2' } }
  ],
  solve(raw): SmartCalcOutput {
    const q1u = parseOpt(raw.q1);
    const q2u = parseOpt(raw.q2);
    const r = parseOpt(raw.r);
    const eps = parseOpt(raw.eps) ?? 1;
    const Cu = parseOpt(raw.C);
    const U = parseOpt(raw.U);

    if ((r !== null && r <= 0) || eps < 1 || (Cu !== null && Cu <= 0)) {
      return { status: 'error', message: 'Khoảng cách r > 0, hằng số điện môi ε ≥ 1 và điện dung C > 0.', results: [], steps: [] };
    }

    const steps: SmartCalcStep[] = [];
    const results: SmartCalcResultItem[] = [];

    if (q1u !== null && r !== null) {
      const q1 = q1u * 1e-6;
      const E1 = (K_COULOMB * Math.abs(q1)) / (eps * r * r);
      results.push({ label: 'Điện trường E₁ do q₁ gây ra', value: `${fmt(E1)} V/m`, isSolved: true, highlight: 'side' });
      steps.push({
        title: 'Tính cường độ điện trường E₁ do q₁ gây ra tại khoảng cách r',
        latex: `E_1 = k\\frac{|q_1|}{\\varepsilon r^2} = 9\\times 10^9\\cdot\\frac{${fmtLatex(Math.abs(q1))}}{${fmtLatex(eps)}\\cdot ${fmtLatex(r)}^2} = ${fmtLatex(E1)}\\;\\text{V/m}`
      });

      if (q2u !== null) {
        const q2 = q2u * 1e-6;
        const F = (K_COULOMB * Math.abs(q1 * q2)) / (eps * r * r);
        const nature = q1 * q2 < 0 ? 'Lực hút (trái dấu)' : q1 * q2 > 0 ? 'Lực đẩy (cùng dấu)' : 'Không tương tác';
        results.push({ label: 'Lực tĩnh điện Cu-lông F', value: `${fmt(F)} N`, isSolved: true, highlight: 'metric' });
        results.push({ label: 'Tính chất tương tác', value: nature, isSolved: true, highlight: 'angle' });
        steps.push({
          title: 'Áp dụng Định luật Cu-lông',
          latex: `F = k\\frac{|q_1 q_2|}{\\varepsilon r^2} = ${fmtLatex(F)}\\;\\text{N}\\;\\text{(${nature})}`
        });
      }
    }

    if (Cu !== null && U !== null) {
      const C = Cu * 1e-6;
      const Q = C * U;
      const W = 0.5 * C * U * U;
      results.push({ label: 'Điện tích tụ Q', value: `${fmt(Q * 1e6)} µC (${fmt(Q)} C)`, isSolved: true, highlight: 'side' });
      results.push({ label: 'Năng lượng điện trường W', value: `${fmt(W)} J (${fmt(W * 1000)} mJ)`, isSolved: true, highlight: 'metric' });
      steps.push({
        title: 'Tính điện tích Q và năng lượng tụ điện W',
        latex: `Q = C\\,U = ${fmtLatex(Q)}\\;\\text{C} \\quad ; \\quad W = \\frac{1}{2}CU^2 = ${fmtLatex(W)}\\;\\text{J}`
      });
    }

    if (results.length === 0) {
      return {
        status: 'need-more',
        message: 'Nhập (q₁, q₂, r) để tính lực Cu-lông, hoặc nhập (C, U) để tính tụ điện.',
        results: [],
        steps: []
      };
    }

    return { status: 'ok', results, steps };
  }
};

// =====================================================================
// 9. TỪ TRƯỜNG & LỰC TỪ (F = B I l sin α)
// =====================================================================
const magnetismSolver: SmartSolverConfig = {
  hint: 'Nhập bất kỳ 3 trong 4 đại lượng (F, B, I, l) và góc α (mặc định 90°) — AI tự suy đại lượng còn thiếu từ công thức lực Am-pe F = B·I·l·sin α.',
  fields: [
    { key: 'F', label: 'Lực từ F (N)', placeholder: 'Để trống...' },
    { key: 'B', label: 'Cảm ứng từ B (T)', placeholder: 'vd: 0.4' },
    { key: 'I', label: 'Dòng điện I (A)', placeholder: 'vd: 5' },
    { key: 'l', label: 'Chiều dài dây l (m)', placeholder: 'vd: 0.5' },
    { key: 'alpha', label: 'Góc α hợp với B (°)', placeholder: 'Mặc định 90°' }
  ],
  presets: [
    { label: 'Tính lực từ F (B=0.4T, I=5A, l=0.5m, α=30°)', values: { B: '0.4', I: '5', l: '0.5', alpha: '30' } },
    { label: 'Tìm cảm ứng từ B (F=0.6N, I=3A, l=0.4m)', values: { F: '0.6', I: '3', l: '0.4', alpha: '90' } },
    { label: 'Tìm dòng điện I (F=1.2N, B=0.5T, l=0.8m)', values: { F: '1.2', B: '0.5', l: '0.8', alpha: '90' } }
  ],
  solve(raw): SmartCalcOutput {
    const inF = parseOpt(raw.F);
    const inB = parseOpt(raw.B);
    const inI = parseOpt(raw.I);
    const inL = parseOpt(raw.l);
    const alpha = parseOpt(raw.alpha) ?? 90;
    const sinA = Math.sin(alpha * DEG);

    let F = inF;
    let B = inB;
    let I = inI;
    let l = inL;

    if ((F !== null && F < 0) || (B !== null && B < 0) || (I !== null && I < 0) || (l !== null && l <= 0)) {
      return { status: 'error', message: 'F, B, I không âm và chiều dài dây l > 0.', results: [], steps: [] };
    }

    const steps: SmartCalcStep[] = [];
    if (F === null && B !== null && I !== null && l !== null) {
      F = B * I * l * Math.abs(sinA);
      steps.push({
        title: 'Tính độ lớn lực từ Am-pe tác dụng lên đoạn dây',
        latex: `F = B\\,I\\,l\\sin\\alpha = ${fmtLatex(B)}\\cdot ${fmtLatex(I)}\\cdot ${fmtLatex(l)}\\cdot\\sin(${fmtLatex(alpha)}^\\circ) = ${fmtLatex(F)}\\;\\text{N}`
      });
    } else if (B === null && F !== null && I !== null && l !== null && Math.abs(I * l * sinA) > EPS) {
      B = F / (I * l * Math.abs(sinA));
      steps.push({
        title: 'Tính cảm ứng từ B',
        latex: `B = \\frac{F}{I\\,l\\sin\\alpha} = \\frac{${fmtLatex(F)}}{${fmtLatex(I)}\\cdot ${fmtLatex(l)}\\cdot\\sin(${fmtLatex(alpha)}^\\circ)} = ${fmtLatex(B)}\\;\\text{T}`
      });
    } else if (I === null && F !== null && B !== null && l !== null && Math.abs(B * l * sinA) > EPS) {
      I = F / (B * l * Math.abs(sinA));
      steps.push({
        title: 'Tính cường độ dòng điện I',
        latex: `I = \\frac{F}{B\\,l\\sin\\alpha} = ${fmtLatex(I)}\\;\\text{A}`
      });
    } else if (l === null && F !== null && B !== null && I !== null && Math.abs(B * I * sinA) > EPS) {
      l = F / (B * I * Math.abs(sinA));
      steps.push({
        title: 'Tính chiều dài đoạn dây dẫn l',
        latex: `l = \\frac{F}{B\\,I\\sin\\alpha} = ${fmtLatex(l)}\\;\\text{m}`
      });
    } else if (F === null || B === null || I === null || l === null) {
      return {
        status: 'need-more',
        message: 'Nhập đủ 3 trong 4 đại lượng (F, B, I, l) với góc α ≠ 0°, 180° để AI tính.',
        results: [],
        steps: []
      };
    }

    return {
      status: 'ok',
      results: [
        { label: 'Lực từ Am-pe F', value: `${fmt(F)} N`, isSolved: inF === null, highlight: 'metric' },
        { label: 'Cảm ứng từ B', value: `${fmt(B)} T`, isSolved: inB === null, highlight: 'side' },
        { label: 'Cường độ dòng I', value: `${fmt(I)} A`, isSolved: inI === null, highlight: 'side' },
        { label: 'Chiều dài l', value: `${fmt(l)} m`, isSolved: inL === null, highlight: 'side' },
        { label: 'Góc α', value: `${fmt(alpha, 2)}°`, isSolved: raw.alpha === undefined || raw.alpha.trim() === '', highlight: 'angle' }
      ],
      steps
    };
  }
};

// =====================================================================
// 10. DÒNG ĐIỆN XOAY CHIỀU & MẠCH RLC NỐI TIẾP
// =====================================================================
const acRlcSolver: SmartSolverConfig = {
  hint: 'Nhập R, Z_L, Z_C và U (hoặc I) — AI tự tính Tổng trở Z, dòng điện I, độ lệch pha φ, hệ số công suất cos φ, công suất tiêu thụ 𝒫 và các điện áp U_R, U_L, U_C.',
  fields: [
    { key: 'R', label: 'Điện trở R (Ω)', placeholder: 'vd: 100' },
    { key: 'ZL', label: 'Cảm kháng Z_L (Ω)', placeholder: 'vd: 200' },
    { key: 'ZC', label: 'Dung kháng Z_C (Ω)', placeholder: 'vd: 100' },
    { key: 'U', label: 'Điện áp hiệu dụng U (V)', placeholder: 'vd: 200' },
    { key: 'I', label: 'Dòng hiệu dụng I (A)', placeholder: 'Để trống...' }
  ],
  presets: [
    { label: 'Mạch RLC chuẩn (R=100, ZL=200, ZC=100, U=200V)', values: { R: '100', ZL: '200', ZC: '100', U: '200' } },
    { label: 'Cộng hưởng điện (ZL = ZC = 120Ω)', values: { R: '60', ZL: '120', ZC: '120', U: '120' } },
    { label: 'Biết R, ZL, ZC và dòng I = 2A', values: { R: '40', ZL: '50', ZC: '80', I: '2' } }
  ],
  solve(raw): SmartCalcOutput {
    const R = parseOpt(raw.R) ?? 0;
    const ZL = parseOpt(raw.ZL) ?? 0;
    const ZC = parseOpt(raw.ZC) ?? 0;
    const inU = parseOpt(raw.U);
    const inI = parseOpt(raw.I);

    if (R < 0 || ZL < 0 || ZC < 0 || (inU !== null && inU < 0) || (inI !== null && inI < 0)) {
      return { status: 'error', message: 'R, Z_L, Z_C, U, I phải không âm.', results: [], steps: [] };
    }

    const Z = Math.sqrt(R * R + (ZL - ZC) * (ZL - ZC));
    if (Z <= EPS) {
      return {
        status: 'need-more',
        message: 'Hãy nhập ít nhất một phần tử (R, Z_L hoặc Z_C > 0) để tính tổng trở Z.',
        results: [],
        steps: []
      };
    }

    const steps: SmartCalcStep[] = [
      {
        title: 'Tính tổng trở toàn mạch Z',
        latex: `Z = \\sqrt{R^2 + (Z_L - Z_C)^2} = \\sqrt{${fmtLatex(R)}^2 + (${fmtLatex(ZL)} - ${fmtLatex(ZC)})^2} = ${fmtLatex(Z)}\\;\\Omega`
      }
    ];

    const cosPhi = R / Z;
    const phiRad = Math.atan2(ZL - ZC, R);
    const phiDeg = phiRad * RAD;
    steps.push({
      title: 'Tính hệ số công suất cos φ và độ lệch pha φ',
      latex: `\\cos\\varphi = \\frac{R}{Z} = ${fmtLatex(cosPhi)} \\quad ; \\quad \\varphi = \\arctan\\left(\\frac{Z_L - Z_C}{R}\\right) = ${fmtLatex(phiDeg, 2)}^\\circ`
    });

    let U = inU;
    let I = inI;
    if (I === null && U !== null) {
      I = U / Z;
      steps.push({
        title: 'Tính cường độ dòng điện hiệu dụng I',
        latex: `I = \\frac{U}{Z} = \\frac{${fmtLatex(U)}}{${fmtLatex(Z)}} = ${fmtLatex(I)}\\;\\text{A}`
      });
    } else if (U === null && I !== null) {
      U = I * Z;
      steps.push({
        title: 'Tính điện áp hiệu dụng hai đầu mạch U',
        latex: `U = I\\,Z = ${fmtLatex(I)}\\cdot ${fmtLatex(Z)} = ${fmtLatex(U)}\\;\\text{V}`
      });
    }

    const results: SmartCalcResultItem[] = [
      { label: 'Tổng trở Z', value: `${fmt(Z)} Ω`, raw: Z, unit: 'Ω', isSolved: true, highlight: 'metric' },
      { label: 'Hệ số công suất cos φ', value: fmt(cosPhi), raw: cosPhi, isSolved: true, highlight: 'angle' },
      { label: 'Độ lệch pha φ (u so với i)', value: `${fmt(phiDeg, 2)}°`, raw: phiDeg, unit: '°', isAngle: true, isSolved: true, highlight: 'angle' }
    ];

    if (U !== null && I !== null) {
      const P = U * I * cosPhi;
      results.push({ label: 'Điện áp hiệu dụng U', value: `${fmt(U)} V`, raw: U, unit: 'V', isSolved: inU === null, highlight: 'side' });
      results.push({ label: 'Dòng điện hiệu dụng I', value: `${fmt(I)} A`, raw: I, unit: 'A', isSolved: inI === null, highlight: 'side' });
      results.push({ label: 'Công suất tiêu thụ 𝒫', value: `${fmt(P)} W`, raw: P, unit: 'W', isSolved: true, highlight: 'metric' });
      results.push({ label: 'Điện áp U_R / U_L / U_C', value: `${fmt(I * R)} / ${fmt(I * ZL)} / ${fmt(I * ZC)} V`, rawList: [I * R, I * ZL, I * ZC], unit: 'V', isSolved: true, highlight: 'side' });
      steps.push({
        title: 'Tính công suất tiêu thụ 𝒫 và các điện áp thành phần',
        latex: `\\mathcal{P} = U\\,I\\cos\\varphi = ${fmtLatex(P)}\\;\\text{W} \\quad ; \\quad U_R = ${fmtLatex(I * R)}\\;\\text{V},\\; U_L = ${fmtLatex(I * ZL)}\\;\\text{V},\\; U_C = ${fmtLatex(I * ZC)}\\;\\text{V}`
      });
    }

    return {
      status: 'ok',
      warning: Math.abs(ZL - ZC) < 1e-6 && ZL > 0 ? 'Mạch đang xảy ra CỘNG HƯỞNG ĐIỆN (Z_L = Z_C ⇒ Z_min = R, cos φ = 1, 𝒫 đạt cực đại)!' : undefined,
      results,
      steps
    };
  }
};

// =====================================================================
// 11. DAO ĐỘNG ĐIỀU HÒA (A, T, f, ω, x, v)
// =====================================================================
const oscillationSolver: SmartSolverConfig = {
  hint: 'Nhập bất kỳ 1 trong (T, f, ω) và biên độ A (hoặc nhập li độ x và vận tốc v để dùng hệ thức độc lập A² = x² + v²/ω²)!',
  fields: [
    { key: 'A', label: 'Biên độ A (cm)', placeholder: 'vd: 10' },
    { key: 'T', label: 'Chu kỳ T (s)', placeholder: 'vd: 0.5' },
    { key: 'f', label: 'Tần số f (Hz)', placeholder: 'Để trống...' },
    { key: 'w', label: 'Tần số góc ω (rad/s)', placeholder: 'Để trống...' },
    { key: 'x', label: 'Li độ x (cm) [tùy chọn]', placeholder: 'vd: 6' },
    { key: 'v', label: 'Vận tốc v (cm/s) [tùy chọn]', placeholder: 'Để trống...' }
  ],
  presets: [
    { label: 'Biết A = 10 cm, T = 0.5 s, x = 6 cm', values: { A: '10', T: '0.5', x: '6' } },
    { label: 'Hệ thức độc lập (ω=10, x=3cm, v=40cm/s)', values: { w: '10', x: '3', v: '40' } },
    { label: 'Biết A = 8 cm, f = 2 Hz', values: { A: '8', f: '2' } }
  ],
  solve(raw): SmartCalcOutput {
    const inA = parseOpt(raw.A);
    const inT = parseOpt(raw.T);
    const inF = parseOpt(raw.f);
    const inW = parseOpt(raw.w);
    const inX = parseOpt(raw.x);
    const inV = parseOpt(raw.v);

    let A = inA;
    let T = inT;
    let f = inF;
    let w = inW;
    let x = inX;
    let v = inV;

    if ((A !== null && A <= 0) || (T !== null && T <= 0) || (f !== null && f <= 0) || (w !== null && w <= 0)) {
      return { status: 'error', message: 'A, T, f, ω phải lớn hơn 0.', results: [], steps: [] };
    }

    const steps: SmartCalcStep[] = [];

    // Resolve T, f, w
    if (w !== null) {
      if (T === null) T = (2 * Math.PI) / w;
      if (f === null) f = w / (2 * Math.PI);
      steps.push({
        title: 'Tính chu kỳ T và tần số f từ ω',
        latex: `T = \\frac{2\\pi}{\\omega} = ${fmtLatex(T)}\\;\\text{s} \\quad ; \\quad f = \\frac{\\omega}{2\\pi} = ${fmtLatex(f)}\\;\\text{Hz}`
      });
    } else if (T !== null) {
      f = 1 / T;
      w = (2 * Math.PI) / T;
      steps.push({
        title: 'Tính tần số f và tần số góc ω từ T',
        latex: `f = \\frac{1}{T} = ${fmtLatex(f)}\\;\\text{Hz} \\quad ; \\quad \\omega = \\frac{2\\pi}{T} = ${fmtLatex(w)}\\;\\text{rad/s}`
      });
    } else if (f !== null) {
      T = 1 / f;
      w = 2 * Math.PI * f;
      steps.push({
        title: 'Tính chu kỳ T và tần số góc ω từ f',
        latex: `T = \\frac{1}{f} = ${fmtLatex(T)}\\;\\text{s} \\quad ; \\quad \\omega = 2\\pi f = ${fmtLatex(w)}\\;\\text{rad/s}`
      });
    }

    // Independent relation A^2 = x^2 + (v/w)^2
    if (w !== null) {
      if (A === null && x !== null && v !== null) {
        A = Math.sqrt(x * x + (v / w) * (v / w));
        steps.push({
          title: 'Tìm biên độ A từ hệ thức độc lập thời gian',
          latex: `A = \\sqrt{x^2 + \\frac{v^2}{\\omega^2}} = \\sqrt{${fmtLatex(x)}^2 + \\frac{${fmtLatex(v)}^2}{${fmtLatex(w)}^2}} = ${fmtLatex(A)}\\;\\text{cm}`
        });
      } else if (v === null && A !== null && x !== null) {
        if (Math.abs(x) > A + EPS) {
          return { status: 'error', message: 'Li độ |x| không thể lớn hơn biên độ A.', results: [], steps: [] };
        }
        v = w * Math.sqrt(Math.max(0, A * A - x * x));
        steps.push({
          title: 'Tính tốc độ |v| tại li độ x bằng hệ thức độc lập',
          latex: `|v| = \\omega\\sqrt{A^2 - x^2} = ${fmtLatex(w)}\\sqrt{${fmtLatex(A)}^2 - ${fmtLatex(x)}^2} = ${fmtLatex(v)}\\;\\text{cm/s}`
        });
      } else if (x === null && A !== null && v !== null) {
        const vmax = w * A;
        if (Math.abs(v) > vmax + EPS) {
          return { status: 'error', message: `Vận tốc |v| vượt quá vận tốc cực đại v_max = ωA = ${fmt(vmax)} cm/s.`, results: [], steps: [] };
        }
        x = Math.sqrt(Math.max(0, A * A - (v / w) * (v / w)));
        steps.push({
          title: 'Tính độ lớn li độ |x| tại vận tốc v',
          latex: `|x| = \\sqrt{A^2 - \\frac{v^2}{\\omega^2}} = ${fmtLatex(x)}\\;\\text{cm}`
        });
      }
    }

    if (w === null) {
      return {
        status: 'need-more',
        message: 'Hãy nhập ít nhất một đại lượng đặc trưng thời gian (T, f hoặc ω).',
        results: [],
        steps: []
      };
    }

    const results: SmartCalcResultItem[] = [
      { label: 'Chu kỳ T', value: `${fmt(T!)} s`, raw: T!, unit: 's', isSolved: inT === null, highlight: 'side' },
      { label: 'Tần số f', value: `${fmt(f!)} Hz`, raw: f!, unit: 'Hz', isSolved: inF === null, highlight: 'side' },
      { label: 'Tần số góc ω', value: `${fmt(w)} rad/s`, raw: w, unit: 'rad/s', isSolved: inW === null, highlight: 'angle' }
    ];

    if (A !== null) {
      const vmax = w * A;
      const amax = w * w * A;
      results.push({ label: 'Biên độ A', value: `${fmt(A)} cm`, raw: A, unit: 'cm', isSolved: inA === null, highlight: 'metric' });
      results.push({ label: 'Vận tốc cực đại v_max', value: `${fmt(vmax)} cm/s`, raw: vmax, unit: 'cm/s', isSolved: true, highlight: 'metric' });
      results.push({ label: 'Gia tốc cực đại a_max', value: `${fmt(amax)} cm/s²`, raw: amax, unit: 'cm/s²', isSolved: true, highlight: 'metric' });
      steps.push({
        title: 'Tính vận tốc cực đại và gia tốc cực đại',
        latex: `v_{\\max} = \\omega A = ${fmtLatex(vmax)}\\;\\text{cm/s} \\quad ; \\quad a_{\\max} = \\omega^2 A = ${fmtLatex(amax)}\\;\\text{cm/s}^2`
      });
    }

    if (x !== null) {
      const aInst = -w * w * x;
      results.push({ label: 'Li độ x', value: `${fmt(x)} cm`, raw: x, unit: 'cm', isSolved: inX === null, highlight: 'side' });
      results.push({ label: 'Gia tốc tức thời a = −ω²x', value: `${fmt(aInst)} cm/s²`, raw: aInst, unit: 'cm/s²', isSolved: true, highlight: 'angle' });
    }
    if (v !== null) {
      results.push({ label: 'Tốc độ |v| tại x', value: `${fmt(Math.abs(v))} cm/s`, raw: Math.abs(v), unit: 'cm/s', isSolved: inV === null, highlight: 'side' });
    }

    return { status: 'ok', results, steps };
  }
};

// =====================================================================
// 12. SÓNG CƠ & SÓNG DỪNG (λ, v, f, T)
// =====================================================================
const wavesSolver: SmartSolverConfig = {
  hint: 'Nhập bất kỳ 2 đại lượng độc lập trong (λ, v, f, T) — AI tự tính toàn bộ thông số sóng và khoảng cách nút/bụng sóng dừng.',
  fields: [
    { key: 'lam', label: 'Bước sóng λ (m)', placeholder: 'Để trống...' },
    { key: 'v', label: 'Tốc độ truyền sóng v (m/s)', placeholder: 'vd: 340' },
    { key: 'f', label: 'Tần số sóng f (Hz)', placeholder: 'vd: 500' },
    { key: 'T', label: 'Chu kỳ sóng T (s)', placeholder: 'Để trống...' }
  ],
  presets: [
    { label: 'Sóng âm trong không khí (v=340 m/s, f=500 Hz)', values: { v: '340', f: '500' } },
    { label: 'Sóng nước (λ=0.04 m, f=25 Hz)', values: { lam: '0.04', f: '25' } },
    { label: 'Tìm tần số f (λ=2 m, v=10 m/s)', values: { lam: '2', v: '10' } }
  ],
  solve(raw): SmartCalcOutput {
    const inLam = parseOpt(raw.lam);
    const inV = parseOpt(raw.v);
    const inF = parseOpt(raw.f);
    const inT = parseOpt(raw.T);

    let lam = inLam;
    let v = inV;
    let f = inF;
    let T = inT;

    if ((lam !== null && lam <= 0) || (v !== null && v <= 0) || (f !== null && f <= 0) || (T !== null && T <= 0)) {
      return { status: 'error', message: 'Các đại lượng λ, v, f, T đều phải lớn hơn 0.', results: [], steps: [] };
    }

    const steps: SmartCalcStep[] = [];
    if (f === null && T !== null) {
      f = 1 / T;
      steps.push({ title: 'Tính tần số f từ chu kỳ T', latex: `f = \\frac{1}{T} = ${fmtLatex(f)}\\;\\text{Hz}` });
    } else if (T === null && f !== null) {
      T = 1 / f;
      steps.push({ title: 'Tính chu kỳ T từ tần số f', latex: `T = \\frac{1}{f} = ${fmtLatex(T)}\\;\\text{s}` });
    }

    if (lam === null && v !== null && f !== null) {
      lam = v / f;
      steps.push({ title: 'Tính bước sóng λ', latex: `\\lambda = \\frac{v}{f} = \\frac{${fmtLatex(v)}}{${fmtLatex(f)}} = ${fmtLatex(lam)}\\;\\text{m}` });
    } else if (v === null && lam !== null && f !== null) {
      v = lam * f;
      steps.push({ title: 'Tính tốc độ truyền sóng v', latex: `v = \\lambda\\,f = ${fmtLatex(lam)}\\cdot ${fmtLatex(f)} = ${fmtLatex(v)}\\;\\text{m/s}` });
    } else if (f === null && v !== null && lam !== null) {
      f = v / lam;
      T = 1 / f;
      steps.push({
        title: 'Tính tần số f và chu kỳ T',
        latex: `f = \\frac{v}{\\lambda} = \\frac{${fmtLatex(v)}}{${fmtLatex(lam)}} = ${fmtLatex(f)}\\;\\text{Hz} \\quad ; \\quad T = \\frac{1}{f} = ${fmtLatex(T)}\\;\\text{s}`
      });
    }

    if (lam === null || v === null || f === null || T === null) {
      return {
        status: 'need-more',
        message: 'Nhập ít nhất 2 đại lượng độc lập (vd: v & f, hoặc λ & v, hoặc λ & T) để AI giải sóng.',
        results: [],
        steps: []
      };
    }

    return {
      status: 'ok',
      results: [
        { label: 'Bước sóng λ', value: `${fmt(lam)} m`, raw: lam, unit: 'm', isSolved: inLam === null, highlight: 'metric' },
        { label: 'Tốc độ truyền sóng v', value: `${fmt(v)} m/s`, raw: v, unit: 'm/s', isSolved: inV === null, highlight: 'side' },
        { label: 'Tần số sóng f', value: `${fmt(f)} Hz`, raw: f, unit: 'Hz', isSolved: inF === null, highlight: 'side' },
        { label: 'Chu kỳ sóng T', value: `${fmt(T)} s`, raw: T, unit: 's', isSolved: inT === null, highlight: 'side' },
        { label: 'Khoảng cách 2 nút sóng dừng (λ/2)', value: `${fmt(lam / 2)} m`, raw: lam / 2, unit: 'm', isSolved: true, highlight: 'angle' },
        { label: 'Nút – bụng gần nhất (λ/4)', value: `${fmt(lam / 4)} m`, raw: lam / 4, unit: 'm', isSolved: true, highlight: 'angle' }
      ],
      steps
    };
  }
};

// =====================================================================
// 13. QUANG HÌNH HỌC — THẤU KÍNH MỎNG (1/f = 1/d + 1/d')
// =====================================================================
const opticsSolver: SmartSolverConfig = {
  hint: 'Nhập bất kỳ 2 trong 3 đại lượng (f, d, d′) — lưu ý: thấu kính hội tụ f > 0, phân kì f < 0; ảnh thật d′ > 0, ảnh ảo d′ < 0. AI tự phân loại tính chất ảnh!',
  fields: [
    { key: 'f', label: 'Tiêu cự f (cm)', placeholder: 'Hội tụ > 0, phân kì < 0' },
    { key: 'd', label: 'Khoảng cách vật d (cm)', placeholder: 'vd: 30' },
    { key: 'dp', label: 'Khoảng cách ảnh d′ (cm)', placeholder: 'Để trống...' }
  ],
  presets: [
    { label: 'TK Hội tụ tạo ảnh thật (f=20, d=30)', values: { f: '20', d: '30' } },
    { label: 'TK Hội tụ tạo ảnh ảo (f=20, d=12)', values: { f: '20', d: '12' } },
    { label: 'TK Phân kì (f=-15, d=30)', values: { f: '-15', d: '30' } },
    { label: 'Tìm tiêu cự f từ d=24, d′=48', values: { d: '24', dp: '48' } }
  ],
  solve(raw): SmartCalcOutput {
    const inF = parseOpt(raw.f);
    const inD = parseOpt(raw.d);
    const inDp = parseOpt(raw.dp);

    let f = inF;
    let d = inD;
    let dp = inDp;

    if (f !== null && Math.abs(f) < EPS) {
      return { status: 'error', message: 'Tiêu cự f phải khác 0.', results: [], steps: [] };
    }
    if (d !== null && d <= 0) {
      return { status: 'error', message: 'Khoảng cách vật thật d phải lớn hơn 0.', results: [], steps: [] };
    }

    const steps: SmartCalcStep[] = [];

    if (dp === null && f !== null && d !== null) {
      if (Math.abs(d - f) < EPS) {
        return {
          status: 'ok',
          warning: 'Vật đặt đúng tiêu điểm chính (d = f) ⇒ ảnh ở vô cực (d′ = ∞)!',
          results: [
            { label: 'Tiêu cự f', value: `${fmt(f)} cm`, isSolved: false, highlight: 'side' },
            { label: 'Vị trí ảnh d′', value: '∞ (ở vô cực)', isSolved: true, highlight: 'metric' },
            { label: 'Độ tụ D', value: `${fmt(100 / f)} dp`, isSolved: true, highlight: 'angle' }
          ],
          steps: [{ title: 'Trường hợp đặc biệt d = f', latex: 'd = f \\implies \\frac{1}{d\'} = 0 \\implies d\' = \\infty' }]
        };
      }
      dp = (d * f) / (d - f);
      steps.push({
        title: 'Áp dụng công thức thấu kính mỏng tìm vị trí ảnh d′',
        latex: `d' = \\frac{d\\,f}{d - f} = \\frac{${fmtLatex(d)}\\cdot (${fmtLatex(f)})}{${fmtLatex(d)} - (${fmtLatex(f)})} = ${fmtLatex(dp)}\\;\\text{cm}`
      });
    } else if (d === null && f !== null && dp !== null) {
      if (Math.abs(dp - f) < EPS) {
        return { status: 'error', message: 'Không thể giải vì d′ = f (vật ở vô cực).', results: [], steps: [] };
      }
      d = (dp * f) / (dp - f);
      steps.push({
        title: 'Tính khoảng cách vật d',
        latex: `d = \\frac{d'\\,f}{d' - f} = ${fmtLatex(d)}\\;\\text{cm}`
      });
    } else if (f === null && d !== null && dp !== null) {
      if (Math.abs(d + dp) < EPS) {
        return { status: 'error', message: 'd + d′ = 0 (tiêu cự vô cực).', results: [], steps: [] };
      }
      f = (d * dp) / (d + dp);
      steps.push({
        title: 'Tính tiêu cự f của thấu kính',
        latex: `f = \\frac{d\\,d'}{d + d'} = \\frac{${fmtLatex(d)}\\cdot (${fmtLatex(dp)})}{${fmtLatex(d)} + (${fmtLatex(dp)})} = ${fmtLatex(f)}\\;\\text{cm}`
      });
    } else if (f === null || d === null || dp === null) {
      return {
        status: 'need-more',
        message: 'Nhập 2 trong 3 đại lượng (f, d, d′) để AI giải bài toán thấu kính.',
        results: [],
        steps: []
      };
    }

    const k = -dp / d;
    const D = 100 / f; // since f is in cm
    const lensType = f > 0 ? 'Thấu kính Hội tụ' : 'Thấu kính Phân kì';
    const imgNature = `${dp > 0 ? 'Ảnh thật' : 'Ảnh ảo'}, ${k < 0 ? 'ngược chiều' : 'cùng chiều'}, ${
      Math.abs(Math.abs(k) - 1) < 1e-4 ? 'bằng vật' : Math.abs(k) > 1 ? `lớn hơn vật (${fmt(Math.abs(k))} lần)` : `nhỏ hơn vật (${fmt(Math.abs(k))} lần)`
    }`;

    steps.push({
      title: 'Tính số phóng đại k và độ tụ D',
      latex: `k = -\\frac{d'}{d} = ${fmtLatex(k)} \\quad ; \\quad D = \\frac{1}{f\\,(\\text{m})} = ${fmtLatex(D)}\\;\\text{dp}`
    });

    return {
      status: 'ok',
      results: [
        { label: 'Loại thấu kính', value: lensType, isSolved: true, highlight: 'angle' },
        { label: 'Tiêu cự f', value: `${fmt(f)} cm`, raw: f, unit: 'cm', isSolved: inF === null, highlight: 'side' },
        { label: 'Khoảng cách vật d', value: `${fmt(d)} cm`, raw: d, unit: 'cm', isSolved: inD === null, highlight: 'side' },
        { label: 'Khoảng cách ảnh d′', value: `${fmt(dp)} cm`, raw: dp, unit: 'cm', isSolved: inDp === null, highlight: 'metric' },
        { label: 'Số phóng đại k', value: fmt(k), raw: k, isSolved: true, highlight: 'angle' },
        { label: 'Độ tụ D', value: `${fmt(D)} dp`, raw: D, unit: 'dp', isSolved: true, highlight: 'metric' },
        { label: 'Tính chất ảnh', value: imgNature, isSolved: true, highlight: 'metric' }
      ],
      steps
    };
  }
};

// =====================================================================
// 14. LƯỢNG TỬ ÁNH SÁNG & PHÓNG XẠ HẠT NHÂN
// =====================================================================
const quantumNuclearSolver: SmartSolverConfig = {
  hint: 'Nhập bước sóng λ (nm) hoặc tần số f để tính năng lượng phôtôn (J và eV) — hoặc nhập (m₀, t, T) để tính lượng chất phóng xạ còn lại & đã phân rã.',
  fields: [
    { key: 'lamNm', label: 'Bước sóng λ (nm)', placeholder: 'Ánh sáng lục: 550' },
    { key: 'm0', label: 'Khối lượng ban đầu m₀ (g)', placeholder: 'vd: 100' },
    { key: 't', label: 'Thời gian t (cùng đơn vị T)', placeholder: 'vd: 276' },
    { key: 'T', label: 'Chu kỳ bán rã T', placeholder: 'vd: 138' }
  ],
  presets: [
    { label: 'Phôtôn ánh sáng lục λ = 550 nm', values: { lamNm: '550' } },
    { label: 'Phóng xạ Po-210 (m₀=100g, t=276 ngày, T=138 ngày)', values: { m0: '100', t: '276', T: '138' } },
    { label: 'Tia tử ngoại λ = 250 nm + Phóng xạ', values: { lamNm: '250', m0: '80', t: '15', T: '5' } }
  ],
  solve(raw): SmartCalcOutput {
    const lamNm = parseOpt(raw.lamNm);
    const m0 = parseOpt(raw.m0);
    const t = parseOpt(raw.t);
    const T = parseOpt(raw.T);

    if ((lamNm !== null && lamNm <= 0) || (m0 !== null && m0 <= 0) || (t !== null && t < 0) || (T !== null && T <= 0)) {
      return { status: 'error', message: 'λ > 0, m₀ > 0, t ≥ 0 và chu kỳ bán rã T > 0.', results: [], steps: [] };
    }

    const steps: SmartCalcStep[] = [];
    const results: SmartCalcResultItem[] = [];

    if (lamNm !== null) {
      const lamM = lamNm * 1e-9;
      const f = C_LIGHT / lamM;
      const epsJ = (H_PLANCK * C_LIGHT) / lamM;
      const epsEv = epsJ / EV_TO_J;
      const band =
        lamNm < 10
          ? 'Tia X / Gamma'
          : lamNm < 380
            ? 'Tia Tử ngoại (UV)'
            : lamNm <= 760
              ? 'Ánh sáng nhìn thấy'
              : 'Tia Hồng ngoại (IR)';

      results.push({ label: 'Năng lượng phôtôn ε (J)', value: `${fmt(epsJ)} J`, raw: epsJ, unit: 'J', isSolved: true, highlight: 'metric' });
      results.push({ label: 'Năng lượng phôtôn ε (eV)', value: `${fmt(epsEv)} eV`, raw: epsEv, unit: 'eV', isSolved: true, highlight: 'metric' });
      results.push({ label: 'Tần số sóng điện từ f', value: `${fmt(f)} Hz`, raw: f, unit: 'Hz', isSolved: true, highlight: 'side' });
      results.push({ label: 'Vùng bức xạ', value: band, isSolved: true, highlight: 'angle' });
      steps.push({
        title: 'Tính năng lượng lượng tử phôtôn ε = hc/λ',
        latex: `\\varepsilon = \\frac{hc}{\\lambda} = \\frac{6{,}625\\times 10^{-34}\\cdot 3\\times 10^8}{${fmtLatex(lamM)}} = ${fmtLatex(epsJ)}\\;\\text{J} \\approx ${fmtLatex(epsEv)}\\;\\text{eV}`
      });
    }

    if (m0 !== null && t !== null && T !== null) {
      const ratio = t / T;
      const mRem = m0 * Math.pow(2, -ratio);
      const dm = m0 - mRem;
      const pctRem = (mRem / m0) * 100;

      results.push({ label: 'Khối lượng còn lại m', value: `${fmt(mRem)} g`, raw: mRem, unit: 'g', isSolved: true, highlight: 'metric' });
      results.push({ label: 'Khối lượng đã phân rã Δm', value: `${fmt(dm)} g`, raw: dm, unit: 'g', isSolved: true, highlight: 'side' });
      results.push({ label: 'Tỉ lệ còn lại', value: `${fmt(pctRem, 2)}%`, raw: pctRem, unit: '%', isSolved: true, highlight: 'angle' });
      results.push({ label: 'Số chu kỳ đã qua t/T', value: fmt(ratio), raw: ratio, isSolved: true, highlight: 'angle' });
      steps.push({
        title: 'Áp dụng Định luật phóng xạ',
        latex: `m = m_0\\,2^{-\\frac{t}{T}} = ${fmtLatex(m0)}\\cdot 2^{-${fmtLatex(ratio)}} = ${fmtLatex(mRem)}\\;\\text{g} \\quad ; \\quad \\Delta m = m_0 - m = ${fmtLatex(dm)}\\;\\text{g}`
      });
    }

    if (results.length === 0) {
      return {
        status: 'need-more',
        message: 'Nhập bước sóng λ (nm) để tính phôtôn, hoặc nhập đủ (m₀, t, T) để tính phóng xạ.',
        results: [],
        steps: []
      };
    }

    return { status: 'ok', results, steps };
  }
};

export const PHYSICS_SOLVERS: Record<string, SmartSolverConfig> = {
  kinematics: kinematicsSolver,
  'dynamics-circular': dynamicsSolver,
  'work-energy': workEnergySolver,
  'pressure-fluids': fluidsSolver,
  'heat-thermo': heatThermoSolver,
  'ideal-gas': idealGasSolver,
  'ohm-dc': ohmDcSolver,
  electrostatics: electrostaticsSolver,
  magnetism: magnetismSolver,
  'ac-rlc': acRlcSolver,
  oscillation: oscillationSolver,
  waves: wavesSolver,
  optics: opticsSolver,
  'quantum-nuclear': quantumNuclearSolver
};
