export interface SmartCalcField {
  key: string;
  label: string;
  unit?: string;
  placeholder?: string;
}

export interface SmartCalcPreset {
  label: string;
  values: Record<string, string>;
}

export interface SmartCalcResultItem {
  label: string;
  value: string;
  raw?: number;
  rawList?: number[];
  unit?: string;
  isAngle?: boolean;
  isSolved?: boolean;
  highlight?: 'side' | 'angle' | 'metric';
}

export interface SmartCalcStep {
  title: string;
  latex: string;
}

export interface SmartCalcOutput {
  status: 'ok' | 'need-more' | 'error';
  message?: string;
  warning?: string;
  results: SmartCalcResultItem[];
  steps: SmartCalcStep[];
}

export interface SmartSolverConfig {
  hint: string;
  fields: SmartCalcField[];
  presets: SmartCalcPreset[];
  solve: (raw: Record<string, string>) => SmartCalcOutput;
}

const DEG = Math.PI / 180;
const RAD = 180 / Math.PI;
const EPS = 1e-6;

const fmt = (n: number, digits = 4): string => {
  if (!Number.isFinite(n)) return '—';
  if (Math.abs(n) < 1e-9) return '0';
  return Number(n.toFixed(digits)).toString();
};

const fmtDeg = (n: number): string => `${fmt(n, 2)}°`;

const parseOpt = (s: string | undefined): number | null => {
  if (!s || !s.trim()) return null;
  const v = parseFloat(s.replace(',', '.'));
  return Number.isFinite(v) ? v : null;
};

const clampUnit = (x: number): number => Math.max(-1, Math.min(1, x));

// =====================================================================
// 1. SOLVER CHO TAM GIÁC ABC THƯỜNG (AB, AC, BC, AH, Góc A, Góc B, Góc C)
// =====================================================================
function solveGeneralTriangle(raw: Record<string, string>): SmartCalcOutput {
  let ab = parseOpt(raw.ab);
  let ac = parseOpt(raw.ac);
  let bc = parseOpt(raw.bc);
  let ah = parseOpt(raw.ah);
  let A = parseOpt(raw.angA);
  let B = parseOpt(raw.angB);
  let C = parseOpt(raw.angC);

  const given = {
    ab: ab !== null,
    ac: ac !== null,
    bc: bc !== null,
    ah: ah !== null,
    A: A !== null,
    B: B !== null,
    C: C !== null
  };

  // Basic domain validation
  for (const [name, val] of [
    ['AB', ab],
    ['AC', ac],
    ['BC', bc],
    ['AH', ah]
  ] as const) {
    if (val !== null && val <= 0) {
      return { status: 'error', message: `Độ dài ${name} phải lớn hơn 0.`, results: [], steps: [] };
    }
  }
  for (const [name, val] of [
    ['Góc Â', A],
    ['Góc B̂', B],
    ['Góc Ĉ', C]
  ] as const) {
    if (val !== null && (val <= 0 || val >= 180)) {
      return { status: 'error', message: `${name} phải nằm trong khoảng (0°; 180°).`, results: [], steps: [] };
    }
  }

  const inputCount = Object.values(given).filter(Boolean).length;
  if (inputCount === 0) {
    return {
      status: 'need-more',
      message: 'Hãy nhập ít nhất 3 dữ kiện bất kỳ (cạnh AB, AC, BC, đường cao AH hoặc các góc Â, B̂, Ĉ) — để trống các ô chưa biết.',
      results: [],
      steps: []
    };
  }

  const steps: SmartCalcStep[] = [];
  const addedStepKeys = new Set<string>();
  const addStep = (key: string, title: string, latex: string) => {
    if (!addedStepKeys.has(key)) {
      addedStepKeys.add(key);
      steps.push({ title, latex });
    }
  };

  let warning: string | undefined;

  // Iterative deductive solver
  for (let iter = 0; iter < 12; iter++) {
    let progressed = false;

    // 1. Angle sum = 180°
    if (A !== null && B !== null && C === null) {
      C = 180 - A - B;
      if (C <= EPS) return { status: 'error', message: 'Tổng góc Â + B̂ phải nhỏ hơn 180°.', results: [], steps: [] };
      addStep('sumC', 'Tổng 3 góc trong ΔABC = 180°', `\\widehat{C} = 180^\\circ - ${fmt(A, 2)}^\\circ - ${fmt(B, 2)}^\\circ = ${fmt(C, 2)}^\\circ`);
      progressed = true;
    } else if (A !== null && C !== null && B === null) {
      B = 180 - A - C;
      if (B <= EPS) return { status: 'error', message: 'Tổng góc Â + Ĉ phải nhỏ hơn 180°.', results: [], steps: [] };
      addStep('sumB', 'Tổng 3 góc trong ΔABC = 180°', `\\widehat{B} = 180^\\circ - ${fmt(A, 2)}^\\circ - ${fmt(C, 2)}^\\circ = ${fmt(B, 2)}^\\circ`);
      progressed = true;
    } else if (B !== null && C !== null && A === null) {
      A = 180 - B - C;
      if (A <= EPS) return { status: 'error', message: 'Tổng góc B̂ + Ĉ phải nhỏ hơn 180°.', results: [], steps: [] };
      addStep('sumA', 'Tổng 3 góc trong ΔABC = 180°', `\\widehat{A} = 180^\\circ - ${fmt(B, 2)}^\\circ - ${fmt(C, 2)}^\\circ = ${fmt(A, 2)}^\\circ`);
      progressed = true;
    }

    // 2. Altitude AH relations in right triangles AHB & AHC
    if (ah !== null) {
      // AH & B -> AB
      if (B !== null && ab === null) {
        ab = ah / Math.sin(B * DEG);
        addStep('ah-B-ab', 'Tam giác vuông AHB (AH ⊥ BC)', `AB = \\frac{AH}{\\sin\\widehat{B}} = \\frac{${fmt(ah)}}{\\sin ${fmt(B, 2)}^\\circ} = ${fmt(ab)}`);
        progressed = true;
      }
      // AH & C -> AC
      if (C !== null && ac === null) {
        ac = ah / Math.sin(C * DEG);
        addStep('ah-C-ac', 'Tam giác vuông AHC (AH ⊥ BC)', `AC = \\frac{AH}{\\sin\\widehat{C}} = \\frac{${fmt(ah)}}{\\sin ${fmt(C, 2)}^\\circ} = ${fmt(ac)}`);
        progressed = true;
      }
      // AH & AB -> B
      if (ab !== null && B === null) {
        if (ah > ab + EPS) {
          return { status: 'error', message: 'Đường cao AH không thể lớn hơn cạnh AB (AH ≤ AB).', results: [], steps: [] };
        }
        const sinB = clampUnit(ah / ab);
        const acuteB = Math.asin(sinB) * RAD;
        // Check if C & A force obtuse B, or BC forces obtuse B
        let chosenB = acuteB;
        if (ac !== null && bc !== null) {
          const cosB = clampUnit((ab * ab + bc * bc - ac * ac) / (2 * ab * bc));
          chosenB = Math.acos(cosB) * RAD;
        } else if (C !== null && A !== null) {
          chosenB = 180 - A - C;
        } else if (A !== null && acuteB + A >= 180 - EPS) {
          return { status: 'error', message: 'Không tồn tại ΔABC với AH, AB và góc Â đã nhập.', results: [], steps: [] };
        }
        B = chosenB;
        addStep('ah-ab-B', 'Hệ thức lượng tam giác vuông AHB', `\\sin\\widehat{B} = \\frac{AH}{AB} = \\frac{${fmt(ah)}}{${fmt(ab)}} \\implies \\widehat{B} = ${fmt(B, 2)}^\\circ`);
        progressed = true;
      }
      // AH & AC -> C
      if (ac !== null && C === null) {
        if (ah > ac + EPS) {
          return { status: 'error', message: 'Đường cao AH không thể lớn hơn cạnh AC (AH ≤ AC).', results: [], steps: [] };
        }
        const sinC = clampUnit(ah / ac);
        const acuteC = Math.asin(sinC) * RAD;
        let chosenC = acuteC;
        if (ab !== null && bc !== null) {
          const cosC = clampUnit((ac * ac + bc * bc - ab * ab) / (2 * ac * bc));
          chosenC = Math.acos(cosC) * RAD;
        } else if (B !== null && A !== null) {
          chosenC = 180 - A - B;
        }
        C = chosenC;
        addStep('ah-ac-C', 'Hệ thức lượng tam giác vuông AHC', `\\sin\\widehat{C} = \\frac{AH}{AC} = \\frac{${fmt(ah)}}{${fmt(ac)}} \\implies \\widehat{C} = ${fmt(C, 2)}^\\circ`);
        progressed = true;
      }
      // AH & B & C -> BC = AH*(cot B + cot C)
      if (B !== null && C !== null && bc === null) {
        const bh = ah / Math.tan(B * DEG);
        const ch = ah / Math.tan(C * DEG);
        bc = bh + ch;
        if (bc <= EPS) {
          return { status: 'error', message: 'Các góc B̂, Ĉ không tạo thành tam giác hợp lệ với đường cao AH.', results: [], steps: [] };
        }
        addStep('ah-BC', 'Tính cạnh đáy BC từ đường cao AH', `BC = AH\\,(\\cot\\widehat{B} + \\cot\\widehat{C}) = ${fmt(bc)}`);
        progressed = true;
      }
      // AH & AB & AC (without BC or angles yet) -> BH = sqrt(AB^2-AH^2), CH = sqrt(AC^2-AH^2)
      if (ab !== null && ac !== null && bc === null) {
        if (ah > ab + EPS || ah > ac + EPS) {
          return { status: 'error', message: 'Đường cao AH không được lớn hơn cạnh AB hoặc AC.', results: [], steps: [] };
        }
        const bh = Math.sqrt(Math.max(0, ab * ab - ah * ah));
        const ch = Math.sqrt(Math.max(0, ac * ac - ah * ah));
        bc = bh + ch;
        const altBc = Math.abs(bh - ch);
        addStep('ah-ab-ac-bc', 'Định lý Pitago cho ΔAHB và ΔAHC', `BC = BH + CH = \\sqrt{AB^2 - AH^2} + \\sqrt{AC^2 - AH^2} = ${fmt(bc)}`);
        if (altBc > EPS && Math.abs(altBc - bc) > 1e-3 && !given.B && !given.C && !given.A) {
          warning = `Trường hợp H nằm ngoài đoạn BC (có 1 góc tù ở đáy) cho thêm nghiệm thứ hai: BC₂ = |BH − CH| = ${fmt(altBc)}.`;
        }
        progressed = true;
      }
      // AH & BC & A -> Classic S = 1/2 BC·AH = 1/2 AB·AC·sinA + Law of Cosines
      if (bc !== null && A !== null && ab === null && ac === null) {
        const prod = (bc * ah) / Math.sin(A * DEG); // AB * AC
        const sumSq = bc * bc + 2 * prod * Math.cos(A * DEG); // AB^2 + AC^2
        const plusSq = sumSq + 2 * prod; // (AB + AC)^2
        const minusSq = sumSq - 2 * prod; // (AB - AC)^2
        if (minusSq < -1e-5) {
          return {
            status: 'error',
            message: `Đường cao AH = ${fmt(ah)} quá lớn so với cạnh BC = ${fmt(bc)} và góc Â = ${fmt(A, 2)}° (tối đa AH ≤ ${fmt((bc / 2) / Math.tan((A * DEG) / 2))}).`,
            results: [],
            steps: []
          };
        }
        const sPlus = Math.sqrt(Math.max(0, plusSq));
        const sMinus = Math.sqrt(Math.max(0, minusSq));
        ab = (sPlus + sMinus) / 2;
        ac = (sPlus - sMinus) / 2;
        addStep(
          'ah-bc-A',
          'Kết hợp công thức diện tích & Định lý Cosin',
          `AB \\cdot AC = \\frac{BC \\cdot AH}{\\sin\\widehat{A}} = ${fmt(prod)} \\implies AB = ${fmt(ab)},\\; AC = ${fmt(ac)}`
        );
        progressed = true;
      }
    }

    // 3. Law of Sines (when at least 1 side-opposite-angle pair is known)
    const twoR =
      bc !== null && A !== null
        ? bc / Math.sin(A * DEG)
        : ac !== null && B !== null
        ? ac / Math.sin(B * DEG)
        : ab !== null && C !== null
        ? ab / Math.sin(C * DEG)
        : null;

    if (twoR !== null) {
      if (bc === null && A !== null) {
        bc = twoR * Math.sin(A * DEG);
        addStep('sin-bc', 'Định lý Sin tìm cạnh BC', `BC = 2R\\sin\\widehat{A} = ${fmt(bc)}`);
        progressed = true;
      }
      if (ac === null && B !== null) {
        ac = twoR * Math.sin(B * DEG);
        addStep('sin-ac', 'Định lý Sin tìm cạnh AC', `AC = 2R\\sin\\widehat{B} = ${fmt(ac)}`);
        progressed = true;
      }
      if (ab === null && C !== null) {
        ab = twoR * Math.sin(C * DEG);
        addStep('sin-ab', 'Định lý Sin tìm cạnh AB', `AB = 2R\\sin\\widehat{C} = ${fmt(ab)}`);
        progressed = true;
      }
      // SSA: find another angle from side + 2R
      if (A === null && bc !== null) {
        const s = bc / twoR;
        if (s > 1 + 1e-4) return { status: 'error', message: 'Không tồn tại ΔABC thỏa mãn dữ kiện (sin Â > 1).', results: [], steps: [] };
        const a1 = Math.asin(clampUnit(s)) * RAD;
        const knownAng = B ?? C ?? 0;
        const a2 = 180 - a1;
        if (a1 + knownAng >= 180 - EPS) {
          return { status: 'error', message: 'Không tồn tại ΔABC với các cạnh và góc đã nhập.', results: [], steps: [] };
        }
        A = a1;
        if (Math.abs(a2 - a1) > 0.1 && a2 + knownAng < 180 - EPS) {
          warning = `Bài toán SSA có 2 nghiệm tam giác: đang hiển thị nghiệm góc nhọn Â = ${fmtDeg(a1)} (nghiệm thứ hai có Â₂ = ${fmtDeg(a2)}).`;
        }
        addStep('sin-A', 'Định lý Sin tìm góc Â', `\\sin\\widehat{A} = \\frac{BC}{2R} \\implies \\widehat{A} = ${fmt(A, 2)}^\\circ`);
        progressed = true;
      } else if (B === null && ac !== null) {
        const s = ac / twoR;
        if (s > 1 + 1e-4) return { status: 'error', message: 'Không tồn tại ΔABC thỏa mãn dữ kiện (sin B̂ > 1).', results: [], steps: [] };
        const b1 = Math.asin(clampUnit(s)) * RAD;
        const knownAng = A ?? C ?? 0;
        const b2 = 180 - b1;
        if (b1 + knownAng >= 180 - EPS) {
          return { status: 'error', message: 'Không tồn tại ΔABC với các cạnh và góc đã nhập.', results: [], steps: [] };
        }
        B = b1;
        if (Math.abs(b2 - b1) > 0.1 && b2 + knownAng < 180 - EPS) {
          warning = `Bài toán SSA có 2 nghiệm tam giác: đang hiển thị nghiệm góc nhọn B̂ = ${fmtDeg(b1)} (nghiệm thứ hai có B̂₂ = ${fmtDeg(b2)}).`;
        }
        addStep('sin-B', 'Định lý Sin tìm góc B̂', `\\sin\\widehat{B} = \\frac{AC}{2R} \\implies \\widehat{B} = ${fmt(B, 2)}^\\circ`);
        progressed = true;
      } else if (C === null && ab !== null) {
        const s = ab / twoR;
        if (s > 1 + 1e-4) return { status: 'error', message: 'Không tồn tại ΔABC thỏa mãn dữ kiện (sin Ĉ > 1).', results: [], steps: [] };
        const c1 = Math.asin(clampUnit(s)) * RAD;
        const knownAng = A ?? B ?? 0;
        const c2 = 180 - c1;
        if (c1 + knownAng >= 180 - EPS) {
          return { status: 'error', message: 'Không tồn tại ΔABC với các cạnh và góc đã nhập.', results: [], steps: [] };
        }
        C = c1;
        if (Math.abs(c2 - c1) > 0.1 && c2 + knownAng < 180 - EPS) {
          warning = `Bài toán SSA có 2 nghiệm tam giác: đang hiển thị nghiệm góc nhọn Ĉ = ${fmtDeg(c1)} (nghiệm thứ hai có Ĉ₂ = ${fmtDeg(c2)}).`;
        }
        addStep('sin-C', 'Định lý Sin tìm góc Ĉ', `\\sin\\widehat{C} = \\frac{AB}{2R} \\implies \\widehat{C} = ${fmt(C, 2)}^\\circ`);
        progressed = true;
      }
    }

    // 4. Law of Cosines (SAS -> 3rd side)
    if (ab !== null && ac !== null && A !== null && bc === null) {
      bc = Math.sqrt(Math.max(0, ab * ab + ac * ac - 2 * ab * ac * Math.cos(A * DEG)));
      addStep('cos-bc', 'Định lý Cosin tìm cạnh BC', `BC = \\sqrt{AB^2 + AC^2 - 2\\,AB \\cdot AC \\cdot \\cos\\widehat{A}} = ${fmt(bc)}`);
      progressed = true;
    }
    if (ab !== null && bc !== null && B !== null && ac === null) {
      ac = Math.sqrt(Math.max(0, ab * ab + bc * bc - 2 * ab * bc * Math.cos(B * DEG)));
      addStep('cos-ac', 'Định lý Cosin tìm cạnh AC', `AC = \\sqrt{AB^2 + BC^2 - 2\\,AB \\cdot BC \\cdot \\cos\\widehat{B}} = ${fmt(ac)}`);
      progressed = true;
    }
    if (ac !== null && bc !== null && C !== null && ab === null) {
      ab = Math.sqrt(Math.max(0, ac * ac + bc * bc - 2 * ac * bc * Math.cos(C * DEG)));
      addStep('cos-ab', 'Định lý Cosin tìm cạnh AB', `AB = \\sqrt{AC^2 + BC^2 - 2\\,AC \\cdot BC \\cdot \\cos\\widehat{C}} = ${fmt(ab)}`);
      progressed = true;
    }

    // 5. Law of Cosines (SSS -> angles)
    if (ab !== null && ac !== null && bc !== null) {
      if (ab + ac <= bc + EPS || ab + bc <= ac + EPS || ac + bc <= ab + EPS) {
        return {
          status: 'error',
          message: 'Ba cạnh AB, AC, BC không thỏa mãn bất đẳng thức tam giác (tổng 2 cạnh phải lớn hơn cạnh còn lại).',
          results: [],
          steps: []
        };
      }
      if (A === null) {
        A = Math.acos(clampUnit((ab * ab + ac * ac - bc * bc) / (2 * ab * ac))) * RAD;
        addStep('cos-A', 'Định lý Cosin tìm góc Â', `\\cos\\widehat{A} = \\frac{AB^2 + AC^2 - BC^2}{2\\,AB \\cdot AC} \\implies \\widehat{A} = ${fmt(A, 2)}^\\circ`);
        progressed = true;
      }
      if (B === null) {
        B = Math.acos(clampUnit((ab * ab + bc * bc - ac * ac) / (2 * ab * bc))) * RAD;
        addStep('cos-B', 'Định lý Cosin tìm góc B̂', `\\cos\\widehat{B} = \\frac{AB^2 + BC^2 - AC^2}{2\\,AB \\cdot BC} \\implies \\widehat{B} = ${fmt(B, 2)}^\\circ`);
        progressed = true;
      }
      if (C === null) {
        C = 180 - A - B;
        addStep('cos-C', 'Tổng 3 góc trong ΔABC = 180°', `\\widehat{C} = 180^\\circ - \\widehat{A} - \\widehat{B} = ${fmt(C, 2)}^\\circ`);
        progressed = true;
      }
    }

    if (!progressed) break;
  }

  // Check if solved completely
  if (ab === null || ac === null || bc === null || A === null || B === null || C === null) {
    const onlyAngles = !given.ab && !given.ac && !given.bc && !given.ah;
    return {
      status: 'need-more',
      message: onlyAngles
        ? 'Cần nhập thêm ít nhất 1 độ dài (cạnh AB, AC, BC hoặc đường cao AH) để xác định kích thước tam giác.'
        : 'Chưa đủ dữ kiện để giải toàn bộ ΔABC. Hãy nhập thêm 1 cạnh, đường cao AH hoặc 1 góc nữa.',
      results: [],
      steps: []
    };
  }

  // Consistency check if user over-specified inputs
  const p = (ab + ac + bc) / 2;
  const s = Math.sqrt(Math.max(0, p * (p - ab) * (p - ac) * (p - bc)));
  const computedAh = (2 * s) / bc;
  const computedA = Math.acos(clampUnit((ab * ab + ac * ac - bc * bc) / (2 * ab * ac))) * RAD;
  const computedB = Math.acos(clampUnit((ab * ab + bc * bc - ac * ac) / (2 * ab * bc))) * RAD;
  const computedC = 180 - computedA - computedB;

  if (given.ah && ah !== null && Math.abs(ah - computedAh) > 0.05) {
    return {
      status: 'error',
      message: `Dữ kiện mâu thuẫn: với 3 cạnh này đường cao AH phải bằng ${fmt(computedAh)} (khác ${fmt(ah)} bạn nhập). Hãy xóa bớt 1 ô dư.`,
      results: [],
      steps: []
    };
  }
  if (
    (given.A && Math.abs(A - computedA) > 0.35) ||
    (given.B && Math.abs(B - computedB) > 0.35) ||
    (given.C && Math.abs(C - computedC) > 0.35)
  ) {
    return {
      status: 'error',
      message: 'Các góc và cạnh bạn nhập đang mâu thuẫn với nhau. Hãy chỉ nhập đúng 3 dữ kiện độc lập rồi để trống các ô còn lại.',
      results: [],
      steps: []
    };
  }

  ah = computedAh;
  const bk = (2 * s) / ac;
  const ci = (2 * s) / ab;
  const am = Math.sqrt(Math.max(0, (2 * ab * ab + 2 * ac * ac - bc * bc) / 4));
  const r = s / p;
  const R = (ab * ac * bc) / (4 * s);

  if (!given.ah) {
    addStep('calc-ah', 'Tính đường cao AH từ diện tích', `AH = \\frac{2\\,S_{\\Delta ABC}}{BC} = \\frac{2 \\cdot ${fmt(s)}}{${fmt(bc)}} = ${fmt(ah)}`);
  }

  return {
    status: 'ok',
    warning,
    results: [
      { label: 'Cạnh AB', value: fmt(ab), raw: ab, isSolved: !given.ab, highlight: 'side' },
      { label: 'Cạnh AC', value: fmt(ac), raw: ac, isSolved: !given.ac, highlight: 'side' },
      { label: 'Cạnh BC', value: fmt(bc), raw: bc, isSolved: !given.bc, highlight: 'side' },
      { label: 'Góc Â', value: fmtDeg(computedA), raw: computedA, unit: '°', isAngle: true, isSolved: !given.A, highlight: 'angle' },
      { label: 'Góc B̂', value: fmtDeg(computedB), raw: computedB, unit: '°', isAngle: true, isSolved: !given.B, highlight: 'angle' },
      { label: 'Góc Ĉ', value: fmtDeg(computedC), raw: computedC, unit: '°', isAngle: true, isSolved: !given.C, highlight: 'angle' },
      { label: 'Đường cao AH (⊥ BC)', value: fmt(ah), raw: ah, isSolved: !given.ah, highlight: 'metric' },
      { label: 'Đường cao BK / CI', value: `${fmt(bk)} / ${fmt(ci)}`, rawList: [bk, ci], isSolved: true, highlight: 'metric' },
      { label: 'Chu vi P', value: fmt(ab + ac + bc), raw: ab + ac + bc, isSolved: true, highlight: 'metric' },
      { label: 'Diện tích S_ΔABC', value: fmt(s), raw: s, isSolved: true, highlight: 'metric' },
      { label: 'Trung tuyến AM', value: fmt(am), raw: am, isSolved: true, highlight: 'metric' },
      { label: 'Nội tiếp r / Ngoại tiếp R', value: `${fmt(r)} / ${fmt(R)}`, rawList: [r, R], isSolved: true, highlight: 'metric' }
    ],
    steps
  };
}

// =====================================================================
// 2. SOLVER CHO TAM GIÁC ABC VUÔNG TẠI A (AB, AC, BC, AH, BH, CH, B̂, Ĉ)
// =====================================================================
function solveRightTriangle(raw: Record<string, string>): SmartCalcOutput {
  let ab = parseOpt(raw.ab);
  let ac = parseOpt(raw.ac);
  let bc = parseOpt(raw.bc);
  let ah = parseOpt(raw.ah);
  let bh = parseOpt(raw.bh);
  let ch = parseOpt(raw.ch);
  let B = parseOpt(raw.angB);
  let C = parseOpt(raw.angC);

  const given = {
    ab: ab !== null,
    ac: ac !== null,
    bc: bc !== null,
    ah: ah !== null,
    bh: bh !== null,
    ch: ch !== null,
    B: B !== null,
    C: C !== null
  };

  for (const [name, val] of [
    ['AB', ab],
    ['AC', ac],
    ['BC', bc],
    ['AH', ah],
    ['BH', bh],
    ['CH', ch]
  ] as const) {
    if (val !== null && val <= 0) {
      return { status: 'error', message: `Độ dài ${name} phải lớn hơn 0.`, results: [], steps: [] };
    }
  }
  if ((B !== null && (B <= 0 || B >= 90)) || (C !== null && (C <= 0 || C >= 90))) {
    return { status: 'error', message: 'Hai góc nhọn B̂, Ĉ của tam giác vuông phải nằm trong khoảng (0°; 90°).', results: [], steps: [] };
  }

  const count = Object.values(given).filter(Boolean).length;
  if (count === 0) {
    return {
      status: 'need-more',
      message: 'Hãy nhập bất kỳ 2 dữ kiện (vd: AB & AC, hoặc AH & góc B̂, hoặc AH & BH, hoặc BC & góc Ĉ) — để trống các ô chưa biết.',
      results: [],
      steps: []
    };
  }

  const steps: SmartCalcStep[] = [];
  const seen = new Set<string>();
  const addStep = (key: string, title: string, latex: string) => {
    if (!seen.has(key)) {
      seen.add(key);
      steps.push({ title, latex });
    }
  };

  for (let iter = 0; iter < 15; iter++) {
    let progressed = false;

    // Angles B + C = 90
    if (B !== null && C === null) {
      C = 90 - B;
      addStep('angC', 'Hai góc nhọn phụ nhau (Â = 90°)', `\\widehat{C} = 90^\\circ - \\widehat{B} = ${fmt(C, 2)}^\\circ`);
      progressed = true;
    } else if (C !== null && B === null) {
      B = 90 - C;
      addStep('angB', 'Hai góc nhọn phụ nhau (Â = 90°)', `\\widehat{B} = 90^\\circ - \\widehat{C} = ${fmt(B, 2)}^\\circ`);
      progressed = true;
    }

    // BC = BH + CH
    if (bh !== null && ch !== null && bc === null) {
      bc = bh + ch;
      addStep('bc-bhch', 'Cạnh huyền bằng tổng 2 hình chiếu', `BC = BH + CH = ${fmt(bh)} + ${fmt(ch)} = ${fmt(bc)}`);
      progressed = true;
    } else if (bc !== null && bh !== null && ch === null) {
      if (bh >= bc - EPS) return { status: 'error', message: 'Hình chiếu BH phải nhỏ hơn cạnh huyền BC.', results: [], steps: [] };
      ch = bc - bh;
      addStep('ch-bcbh', 'Tính hình chiếu CH', `CH = BC - BH = ${fmt(ch)}`);
      progressed = true;
    } else if (bc !== null && ch !== null && bh === null) {
      if (ch >= bc - EPS) return { status: 'error', message: 'Hình chiếu CH phải nhỏ hơn cạnh huyền BC.', results: [], steps: [] };
      bh = bc - ch;
      addStep('bh-bcch', 'Tính hình chiếu BH', `BH = BC - CH = ${fmt(bh)}`);
      progressed = true;
    }

    // AH^2 = BH * CH
    if (bh !== null && ch !== null && ah === null) {
      ah = Math.sqrt(bh * ch);
      addStep('ah-bhch', 'Hệ thức đường cao AH', `AH = \\sqrt{BH \\cdot CH} = \\sqrt{${fmt(bh)} \\cdot ${fmt(ch)}} = ${fmt(ah)}`);
      progressed = true;
    } else if (ah !== null && bh !== null && ch === null) {
      ch = (ah * ah) / bh;
      addStep('ch-ahbh', 'Hệ thức AH² = BH · CH', `CH = \\frac{AH^2}{BH} = ${fmt(ch)}`);
      progressed = true;
    } else if (ah !== null && ch !== null && bh === null) {
      bh = (ah * ah) / ch;
      addStep('bh-ahch', 'Hệ thức AH² = BH · CH', `BH = \\frac{AH^2}{CH} = ${fmt(bh)}`);
      progressed = true;
    }

    // AH & BC -> BH, CH (since BH + CH = BC and BH*CH = AH^2)
    if (ah !== null && bc !== null && bh === null && ch === null) {
      const disc = bc * bc - 4 * ah * ah;
      if (disc < -1e-5) {
        return {
          status: 'error',
          message: `Đường cao AH không thể lớn hơn nửa cạnh huyền BC/2 = ${fmt(bc / 2)}.`,
          results: [],
          steps: []
        };
      }
      const d = Math.sqrt(Math.max(0, disc));
      bh = (bc - d) / 2;
      ch = (bc + d) / 2;
      addStep('ah-bc-bhch', 'Giải hệ BH + CH = BC và BH·CH = AH²', `BH = ${fmt(bh)},\\; CH = ${fmt(ch)}`);
      progressed = true;
    }

    // 1/AH^2 = 1/AB^2 + 1/AC^2
    if (ab !== null && ac !== null && ah === null) {
      ah = (ab * ac) / Math.hypot(ab, ac);
      addStep('ah-abac', 'Hệ thức nghịch đảo đường cao AH', `\\frac{1}{AH^2} = \\frac{1}{AB^2} + \\frac{1}{AC^2} \\implies AH = ${fmt(ah)}`);
      progressed = true;
    } else if (ah !== null && ab !== null && ac === null) {
      if (ah >= ab - EPS) return { status: 'error', message: 'Đường cao AH phải nhỏ hơn cạnh góc vuông AB.', results: [], steps: [] };
      ac = 1 / Math.sqrt(1 / (ah * ah) - 1 / (ab * ab));
      addStep('ac-ahab', 'Hệ thức nghịch đảo đường cao AH', `\\frac{1}{AC^2} = \\frac{1}{AH^2} - \\frac{1}{AB^2} \\implies AC = ${fmt(ac)}`);
      progressed = true;
    } else if (ah !== null && ac !== null && ab === null) {
      if (ah >= ac - EPS) return { status: 'error', message: 'Đường cao AH phải nhỏ hơn cạnh góc vuông AC.', results: [], steps: [] };
      ab = 1 / Math.sqrt(1 / (ah * ah) - 1 / (ac * ac));
      addStep('ab-ahac', 'Hệ thức nghịch đảo đường cao AH', `\\frac{1}{AB^2} = \\frac{1}{AH^2} - \\frac{1}{AC^2} \\implies AB = ${fmt(ab)}`);
      progressed = true;
    }

    // Pitago in ΔABC: BC^2 = AB^2 + AC^2
    if (ab !== null && ac !== null && bc === null) {
      bc = Math.hypot(ab, ac);
      addStep('pitago-bc', 'Định lý Pitago trong ΔABC', `BC = \\sqrt{AB^2 + AC^2} = ${fmt(bc)}`);
      progressed = true;
    } else if (bc !== null && ab !== null && ac === null) {
      if (ab >= bc - EPS) return { status: 'error', message: 'Cạnh góc vuông AB phải nhỏ hơn cạnh huyền BC.', results: [], steps: [] };
      ac = Math.sqrt(bc * bc - ab * ab);
      addStep('pitago-ac', 'Định lý Pitago tìm AC', `AC = \\sqrt{BC^2 - AB^2} = ${fmt(ac)}`);
      progressed = true;
    } else if (bc !== null && ac !== null && ab === null) {
      if (ac >= bc - EPS) return { status: 'error', message: 'Cạnh góc vuông AC phải nhỏ hơn cạnh huyền BC.', results: [], steps: [] };
      ab = Math.sqrt(bc * bc - ac * ac);
      addStep('pitago-ab', 'Định lý Pitago tìm AB', `AB = \\sqrt{BC^2 - AC^2} = ${fmt(ab)}`);
      progressed = true;
    }

    // AB^2 = BC * BH & AC^2 = BC * CH
    if (bc !== null && bh !== null && ab === null) {
      ab = Math.sqrt(bc * bh);
      addStep('ab-bcbh', 'Hệ thức cạnh góc vuông & hình chiếu', `AB = \\sqrt{BC \\cdot BH} = ${fmt(ab)}`);
      progressed = true;
    } else if (ab !== null && bh !== null && bc === null) {
      if (bh >= ab - EPS) return { status: 'error', message: 'Hình chiếu BH phải nhỏ hơn cạnh góc vuông AB.', results: [], steps: [] };
      bc = (ab * ab) / bh;
      addStep('bc-abbh', 'Hệ thức AB² = BC · BH', `BC = \\frac{AB^2}{BH} = ${fmt(bc)}`);
      progressed = true;
    } else if (ab !== null && bc !== null && bh === null) {
      bh = (ab * ab) / bc;
      addStep('bh-abbc', 'Hệ thức AB² = BC · BH', `BH = \\frac{AB^2}{BC} = ${fmt(bh)}`);
      progressed = true;
    }

    if (bc !== null && ch !== null && ac === null) {
      ac = Math.sqrt(bc * ch);
      addStep('ac-bcch', 'Hệ thức cạnh góc vuông & hình chiếu', `AC = \\sqrt{BC \\cdot CH} = ${fmt(ac)}`);
      progressed = true;
    } else if (ac !== null && ch !== null && bc === null) {
      if (ch >= ac - EPS) return { status: 'error', message: 'Hình chiếu CH phải nhỏ hơn cạnh góc vuông AC.', results: [], steps: [] };
      bc = (ac * ac) / ch;
      addStep('bc-acch', 'Hệ thức AC² = BC · CH', `BC = \\frac{AC^2}{CH} = ${fmt(bc)}`);
      progressed = true;
    } else if (ac !== null && bc !== null && ch === null) {
      ch = (ac * ac) / bc;
      addStep('ch-acbc', 'Hệ thức AC² = BC · CH', `CH = \\frac{AC^2}{BC} = ${fmt(ch)}`);
      progressed = true;
    }

    // Trig with Angle B (and C)
    if (B !== null) {
      const sB = Math.sin(B * DEG);
      const cB = Math.cos(B * DEG);
      const tB = Math.tan(B * DEG);

      if (bc !== null && ab === null) {
        ab = bc * cB;
        addStep('trig-ab-bc', 'Tỉ số lượng giác góc B̂', `AB = BC \\cdot \\cos\\widehat{B} = ${fmt(ab)}`);
        progressed = true;
      }
      if (bc !== null && ac === null) {
        ac = bc * sB;
        addStep('trig-ac-bc', 'Tỉ số lượng giác góc B̂', `AC = BC \\cdot \\sin\\widehat{B} = ${fmt(ac)}`);
        progressed = true;
      }
      if (ab !== null && bc === null) {
        bc = ab / cB;
        addStep('trig-bc-ab', 'Tỉ số lượng giác góc B̂', `BC = \\frac{AB}{\\cos\\widehat{B}} = ${fmt(bc)}`);
        progressed = true;
      }
      if (ac !== null && bc === null) {
        bc = ac / sB;
        addStep('trig-bc-ac', 'Tỉ số lượng giác góc B̂', `BC = \\frac{AC}{\\sin\\widehat{B}} = ${fmt(bc)}`);
        progressed = true;
      }
      if (ah !== null && ab === null) {
        ab = ah / sB;
        addStep('trig-ab-ah', 'Tam giác vuông AHB (AH ⊥ BC)', `AB = \\frac{AH}{\\sin\\widehat{B}} = ${fmt(ab)}`);
        progressed = true;
      }
      if (bh !== null && ab === null) {
        ab = bh / cB;
        addStep('trig-ab-bh', 'Tam giác vuông AHB', `AB = \\frac{BH}{\\cos\\widehat{B}} = ${fmt(ab)}`);
        progressed = true;
      }
      if (ch !== null && ah === null) {
        ah = ch * tB;
        addStep('trig-ah-ch', 'Tam giác vuông AHC (góc CAH = B̂)', `AH = CH \\cdot \\tan\\widehat{B} = ${fmt(ah)}`);
        progressed = true;
      }
    }

    // Compute B from sides if not yet known
    if (B === null) {
      if (ab !== null && ac !== null) {
        B = Math.atan(ac / ab) * RAD;
        addStep('atan-B', 'Tỉ số lượng giác tìm góc B̂', `\\tan\\widehat{B} = \\frac{AC}{AB} \\implies \\widehat{B} = ${fmt(B, 2)}^\\circ`);
        progressed = true;
      } else if (ac !== null && bc !== null) {
        B = Math.asin(clampUnit(ac / bc)) * RAD;
        addStep('asin-B', 'Tỉ số lượng giác tìm góc B̂', `\\sin\\widehat{B} = \\frac{AC}{BC} \\implies \\widehat{B} = ${fmt(B, 2)}^\\circ`);
        progressed = true;
      } else if (ab !== null && bc !== null) {
        B = Math.acos(clampUnit(ab / bc)) * RAD;
        addStep('acos-B', 'Tỉ số lượng giác tìm góc B̂', `\\cos\\widehat{B} = \\frac{AB}{BC} \\implies \\widehat{B} = ${fmt(B, 2)}^\\circ`);
        progressed = true;
      } else if (ah !== null && ab !== null) {
        B = Math.asin(clampUnit(ah / ab)) * RAD;
        addStep('asin-ah-B', 'Tam giác vuông AHB tìm góc B̂', `\\sin\\widehat{B} = \\frac{AH}{AB} \\implies \\widehat{B} = ${fmt(B, 2)}^\\circ`);
        progressed = true;
      }
    }

    if (!progressed) break;
  }

  if (ab === null || ac === null || bc === null || ah === null || bh === null || ch === null || B === null || C === null) {
    const onlyAngles = !given.ab && !given.ac && !given.bc && !given.ah && !given.bh && !given.ch;
    return {
      status: 'need-more',
      message: onlyAngles
        ? 'Cần nhập thêm ít nhất 1 độ dài (cạnh AB, AC, BC, đường cao AH hoặc hình chiếu BH, CH).'
        : 'Hãy nhập thêm 1 dữ kiện nữa (tổng cộng 2 dữ kiện độc lập) để tính toàn bộ tam giác vuông ABC.',
      results: [],
      steps: []
    };
  }

  // Consistency check
  if (Math.abs(ab * ab + ac * ac - bc * bc) > Math.max(0.08, 0.015 * bc * bc)) {
    return {
      status: 'error',
      message: 'Các dữ kiện nhập vào đang mâu thuẫn với định lý Pitago / hệ thức lượng. Hãy chỉ nhập đúng 2 dữ kiện độc lập.',
      results: [],
      steps: []
    };
  }

  const s = 0.5 * ab * ac;
  const p = ab + ac + bc;
  const r = (ab + ac - bc) / 2;

  return {
    status: 'ok',
    results: [
      { label: 'Cạnh góc vuông AB', value: fmt(ab), raw: ab, isSolved: !given.ab, highlight: 'side' },
      { label: 'Cạnh góc vuông AC', value: fmt(ac), raw: ac, isSolved: !given.ac, highlight: 'side' },
      { label: 'Cạnh huyền BC', value: fmt(bc), raw: bc, isSolved: !given.bc, highlight: 'side' },
      { label: 'Góc B̂ / Góc Ĉ', value: `${fmtDeg(B)} / ${fmtDeg(C)}`, rawList: [B, C], unit: '°', isAngle: true, isSolved: !given.B || !given.C, highlight: 'angle' },
      { label: 'Đường cao AH (⊥ BC)', value: fmt(ah), raw: ah, isSolved: !given.ah, highlight: 'metric' },
      { label: 'Hình chiếu BH / CH', value: `${fmt(bh)} / ${fmt(ch)}`, rawList: [bh, ch], isSolved: !given.bh || !given.ch, highlight: 'metric' },
      { label: 'Chu vi P', value: fmt(p), raw: p, isSolved: true, highlight: 'metric' },
      { label: 'Diện tích S_ΔABC', value: fmt(s), raw: s, isSolved: true, highlight: 'metric' },
      { label: 'Trung tuyến AM = R', value: fmt(bc / 2), raw: bc / 2, isSolved: true, highlight: 'metric' },
      { label: 'Bán kính nội tiếp r', value: fmt(r), raw: r, isSolved: true, highlight: 'metric' }
    ],
    steps
  };
}

// =====================================================================
// 3. SOLVER CHO TAM GIÁC ABC CÂN TẠI A (AB = AC, ĐÁY BC, AH, GÓC Â, B̂)
// =====================================================================
function solveIsoscelesTriangle(raw: Record<string, string>): SmartCalcOutput {
  let ab = parseOpt(raw.ab);
  let bc = parseOpt(raw.bc);
  let ah = parseOpt(raw.ah);
  let A = parseOpt(raw.angA);
  let B = parseOpt(raw.angB);

  const given = {
    ab: ab !== null,
    bc: bc !== null,
    ah: ah !== null,
    A: A !== null,
    B: B !== null
  };

  for (const [name, val] of [
    ['AB (= AC)', ab],
    ['Đáy BC', bc],
    ['Đường cao AH', ah]
  ] as const) {
    if (val !== null && val <= 0) {
      return { status: 'error', message: `${name} phải lớn hơn 0.`, results: [], steps: [] };
    }
  }
  if (A !== null && (A <= 0 || A >= 180)) {
    return { status: 'error', message: 'Góc ở đỉnh Â phải nằm trong (0°; 180°).', results: [], steps: [] };
  }
  if (B !== null && (B <= 0 || B >= 90)) {
    return { status: 'error', message: 'Góc ở đáy B̂ (= Ĉ) của tam giác cân phải nhỏ hơn 90°.', results: [], steps: [] };
  }

  const count = Object.values(given).filter(Boolean).length;
  if (count === 0) {
    return {
      status: 'need-more',
      message: 'Nhập 2 dữ kiện cho ΔABC cân tại A (hoặc nhập 1 cạnh + Â = 60° cho ΔABC đều).',
      results: [],
      steps: []
    };
  }

  const steps: SmartCalcStep[] = [];
  const seen = new Set<string>();
  const addStep = (key: string, title: string, latex: string) => {
    if (!seen.has(key)) {
      seen.add(key);
      steps.push({ title, latex });
    }
  };

  // Special shortcut: if user enters ONLY 1 length (AB or AH) -> treat as Equilateral ΔABC (A=60°) with clear note!
  let equilateralAuto = false;
  if (count === 1 && (ab !== null || ah !== null || bc !== null)) {
    A = 60;
    B = 60;
    equilateralAuto = true;
    addStep('eq-auto', 'Mặc định 1 dữ kiện: xét ΔABC đều (Â = B̂ = Ĉ = 60°)', `\\widehat{A} = \\widehat{B} = \\widehat{C} = 60^\\circ`);
  }

  for (let iter = 0; iter < 10; iter++) {
    let progressed = false;

    if (A !== null && B === null) {
      B = (180 - A) / 2;
      addStep('iso-B', 'Tính góc ở đáy ΔABC cân tại A', `\\widehat{B} = \\widehat{C} = \\frac{180^\\circ - \\widehat{A}}{2} = ${fmt(B, 2)}^\\circ`);
      progressed = true;
    } else if (B !== null && A === null) {
      A = 180 - 2 * B;
      addStep('iso-A', 'Tính góc ở đỉnh ΔABC cân tại A', `\\widehat{A} = 180^\\circ - 2\\widehat{B} = ${fmt(A, 2)}^\\circ`);
      progressed = true;
    }

    // Right triangle AHB: hypotenuse AB, legs AH and BH = BC/2
    if (ab !== null && bc !== null && ah === null) {
      if (bc >= 2 * ab - EPS) return { status: 'error', message: 'Đáy BC phải nhỏ hơn 2·AB để tạo thành tam giác cân.', results: [], steps: [] };
      ah = Math.sqrt(ab * ab - (bc * bc) / 4);
      addStep('iso-ah', 'Pitago trong ΔAHB vuông tại H', `AH = \\sqrt{AB^2 - \\left(\\frac{BC}{2}\\right)^2} = ${fmt(ah)}`);
      progressed = true;
    } else if (ab !== null && ah !== null && bc === null) {
      if (ah >= ab - EPS) return { status: 'error', message: 'Đường cao AH phải nhỏ hơn cạnh bên AB.', results: [], steps: [] };
      bc = 2 * Math.sqrt(ab * ab - ah * ah);
      addStep('iso-bc', 'Pitago trong ΔAHB tìm đáy BC', `BC = 2\\sqrt{AB^2 - AH^2} = ${fmt(bc)}`);
      progressed = true;
    } else if (bc !== null && ah !== null && ab === null) {
      ab = Math.hypot(ah, bc / 2);
      addStep('iso-ab', 'Pitago trong ΔAHB tìm cạnh bên AB = AC', `AB = AC = \\sqrt{AH^2 + \\left(\\frac{BC}{2}\\right)^2} = ${fmt(ab)}`);
      progressed = true;
    }

    if (B !== null) {
      const sB = Math.sin(B * DEG);
      const cB = Math.cos(B * DEG);
      const tB = Math.tan(B * DEG);

      if (ab !== null && ah === null) {
        ah = ab * sB;
        addStep('iso-trig-ah', 'Tỉ số lượng giác trong ΔAHB', `AH = AB \\cdot \\sin\\widehat{B} = ${fmt(ah)}`);
        progressed = true;
      }
      if (ab !== null && bc === null) {
        bc = 2 * ab * cB;
        addStep('iso-trig-bc', 'Tỉ số lượng giác tìm đáy BC', `BC = 2\\,AB \\cdot \\cos\\widehat{B} = ${fmt(bc)}`);
        progressed = true;
      }
      if (ah !== null && ab === null) {
        ab = ah / sB;
        addStep('iso-trig-ab', 'Tỉ số lượng giác tìm cạnh bên AB', `AB = AC = \\frac{AH}{\\sin\\widehat{B}} = ${fmt(ab)}`);
        progressed = true;
      }
      if (bc !== null && ah === null) {
        ah = (bc / 2) * tB;
        addStep('iso-trig-ah2', 'Tỉ số lượng giác tìm đường cao AH', `AH = \\frac{BC}{2}\\cdot \\tan\\widehat{B} = ${fmt(ah)}`);
        progressed = true;
      }
    }

    if (B === null && ab !== null && ah !== null) {
      B = Math.asin(clampUnit(ah / ab)) * RAD;
      addStep('iso-asin-B', 'Tìm góc ở đáy B̂', `\\sin\\widehat{B} = \\frac{AH}{AB} \\implies \\widehat{B} = ${fmt(B, 2)}^\\circ`);
      progressed = true;
    }

    if (!progressed) break;
  }

  if (ab === null || bc === null || ah === null || A === null || B === null) {
    return {
      status: 'need-more',
      message: 'Cần nhập thêm ít nhất 1 độ dài (AB, BC hoặc AH) để tính đầy đủ ΔABC.',
      results: [],
      steps: []
    };
  }

  const p = 2 * ab + bc;
  const s = 0.5 * bc * ah;
  const r = s / (p / 2);
  const R = (ab * ab * bc) / (4 * s);

  return {
    status: 'ok',
    warning: equilateralAuto ? 'Đang tính theo ΔABC đều (do bạn mới nhập 1 độ dài). Nhập thêm 1 góc hoặc 1 cạnh khác để tính ΔABC cân bất kỳ.' : undefined,
    results: [
      { label: 'Cạnh bên AB = AC', value: fmt(ab), raw: ab, isSolved: !given.ab, highlight: 'side' },
      { label: 'Cạnh đáy BC', value: fmt(bc), raw: bc, isSolved: !given.bc, highlight: 'side' },
      { label: 'Đường cao AH (⊥ BC)', value: fmt(ah), raw: ah, isSolved: !given.ah, highlight: 'metric' },
      { label: 'Góc ở đỉnh Â', value: fmtDeg(A), raw: A, unit: '°', isAngle: true, isSolved: !given.A, highlight: 'angle' },
      { label: 'Góc ở đáy B̂ = Ĉ', value: fmtDeg(B), raw: B, unit: '°', isAngle: true, isSolved: !given.B, highlight: 'angle' },
      { label: 'Chu vi P', value: fmt(p), raw: p, isSolved: true, highlight: 'metric' },
      { label: 'Diện tích S_ΔABC', value: fmt(s), raw: s, isSolved: true, highlight: 'metric' },
      { label: 'Nội tiếp r / Ngoại tiếp R', value: `${fmt(r)} / ${fmt(R)}`, rawList: [r, R], isSolved: true, highlight: 'metric' }
    ],
    steps
  };
}

// =====================================================================
// 4. SOLVER CHO HÌNH BÌNH HÀNH & HÌNH THOI ABCD (AB, AD, AH, Â, AC, BD)
// =====================================================================
function solveParallelogramRhombus(raw: Record<string, string>): SmartCalcOutput {
  let ab = parseOpt(raw.ab);
  let ad = parseOpt(raw.ad);
  let ah = parseOpt(raw.ah);
  let A = parseOpt(raw.angA);
  let ac = parseOpt(raw.ac);
  let bd = parseOpt(raw.bd);

  const given = {
    ab: ab !== null,
    ad: ad !== null,
    ah: ah !== null,
    A: A !== null,
    ac: ac !== null,
    bd: bd !== null
  };

  for (const [name, val] of [
    ['AB', ab],
    ['AD', ad],
    ['AH', ah],
    ['AC', ac],
    ['BD', bd]
  ] as const) {
    if (val !== null && val <= 0) {
      return { status: 'error', message: `Độ dài ${name} phải lớn hơn 0.`, results: [], steps: [] };
    }
  }
  if (A !== null && (A <= 0 || A >= 180)) {
    return { status: 'error', message: 'Góc Â phải nằm trong (0°; 180°).', results: [], steps: [] };
  }

  const steps: SmartCalcStep[] = [];
  const seen = new Set<string>();
  const addStep = (key: string, title: string, latex: string) => {
    if (!seen.has(key)) {
      seen.add(key);
      steps.push({ title, latex });
    }
  };

  // Case A: Rhombus given 2 diagonals AC, BD (when AB, AD not given)
  if (ac !== null && bd !== null && ab === null && ad === null) {
    ab = Math.hypot(ac / 2, bd / 2);
    ad = ab;
    const radA = 2 * Math.atan(bd / ac);
    A = radA * RAD;
    ah = ad * Math.sin(radA);
    addStep('rhom-ab', 'Hình thoi ABCD (AC ⊥ BD): tìm cạnh AB = AD', `AB = \\frac{\\sqrt{AC^2 + BD^2}}{2} = ${fmt(ab)}`);
    addStep('rhom-A', 'Tính góc Â và đường cao AH', `\\tan\\frac{\\widehat{A}}{2} = \\frac{BD}{AC} \\implies \\widehat{A} = ${fmt(A, 2)}^\\circ,\\; AH = AB\\sin\\widehat{A} = ${fmt(ah)}`);
  }

  // Case B: General parallelogram with AH, AD, A
  if (ah !== null && A !== null && ad === null) {
    ad = ah / Math.sin(A * DEG);
    addStep('hbh-ad', 'Tam giác vuông AHD (AH ⊥ CD)', `AD = \\frac{AH}{\\sin\\widehat{A}} = ${fmt(ad)}`);
  }
  if (ah !== null && ad !== null && A === null) {
    if (ah > ad + EPS) return { status: 'error', message: 'Đường cao AH không thể lớn hơn cạnh bên AD.', results: [], steps: [] };
    A = Math.asin(clampUnit(ah / ad)) * RAD;
    addStep('hbh-A', 'Tam giác vuông AHD tìm góc Â', `\\sin\\widehat{A} = \\frac{AH}{AD} \\implies \\widehat{A} = ${fmt(A, 2)}^\\circ`);
  }
  if (ad !== null && A !== null && ah === null) {
    ah = ad * Math.sin(A * DEG);
    addStep('hbh-ah', 'Tính đường cao AH ⊥ CD', `AH = AD \\cdot \\sin\\widehat{A} = ${fmt(ah)}`);
  }

  if (ab !== null && ad !== null && A !== null) {
    const B = 180 - A;
    if (bd === null) {
      bd = Math.sqrt(Math.max(0, ab * ab + ad * ad - 2 * ab * ad * Math.cos(A * DEG)));
      addStep('hbh-bd', 'Định lý Cosin trong ΔABD tìm BD', `BD = \\sqrt{AB^2 + AD^2 - 2\\,AB\\cdot AD\\cos\\widehat{A}} = ${fmt(bd)}`);
    }
    if (ac === null) {
      ac = Math.sqrt(Math.max(0, ab * ab + ad * ad - 2 * ab * ad * Math.cos(B * DEG)));
      addStep('hbh-ac', 'Định lý Cosin trong ΔABC (B̂ = 180° − Â) tìm AC', `AC = \\sqrt{AB^2 + AD^2 + 2\\,AB\\cdot AD\\cos\\widehat{A}} = ${fmt(ac)}`);
    }
    const s = ab * (ah ?? ad * Math.sin(A * DEG));
    const p = 2 * (ab + ad);
    return {
      status: 'ok',
      results: [
        { label: 'Cạnh AB = CD', value: fmt(ab), raw: ab, isSolved: !given.ab, highlight: 'side' },
        { label: 'Cạnh AD = BC', value: fmt(ad), raw: ad, isSolved: !given.ad, highlight: 'side' },
        { label: 'Đường cao AH (⊥ CD)', value: fmt(ah ?? 0), raw: ah ?? 0, isSolved: !given.ah, highlight: 'metric' },
        { label: 'Góc Â (= Ĉ) / B̂ (= D̂)', value: `${fmtDeg(A)} / ${fmtDeg(B)}`, rawList: [A, B], unit: '°', isAngle: true, isSolved: !given.A, highlight: 'angle' },
        { label: 'Đường chéo AC / BD', value: `${fmt(ac)} / ${fmt(bd)}`, rawList: [ac, bd], isSolved: !given.ac || !given.bd, highlight: 'side' },
        { label: 'Chu vi P_ABCD', value: fmt(p), raw: p, isSolved: true, highlight: 'metric' },
        { label: 'Diện tích S_ABCD', value: fmt(s), raw: s, isSolved: true, highlight: 'metric' }
      ],
      steps
    };
  }

  return {
    status: 'need-more',
    message: 'Nhập (AC & BD cho hình thoi) hoặc nhập (AB, AD và góc Â hoặc đường cao AH) cho hình bình hành ABCD.',
    results: [],
    steps: []
  };
}

export const SMART_SOLVERS: Record<string, SmartSolverConfig> = {
  'triangle-general': {
    hint: 'Nhập bất kỳ 3 dữ kiện đã biết (cạnh, đường cao AH hoặc góc) và để trống các ô còn lại — hệ thống tự giải bằng Định lý Sin, Cosin và hệ thức đường cao AH.',
    fields: [
      { key: 'ab', label: 'Cạnh AB', placeholder: 'Để trống...' },
      { key: 'ac', label: 'Cạnh AC', placeholder: 'Để trống...' },
      { key: 'bc', label: 'Cạnh BC', placeholder: 'Để trống...' },
      { key: 'ah', label: 'Đường cao AH (⊥ BC)', placeholder: 'Để trống...' },
      { key: 'angA', label: 'Góc Â (°)', placeholder: 'Để trống...' },
      { key: 'angB', label: 'Góc B̂ (°)', placeholder: 'Để trống...' },
      { key: 'angC', label: 'Góc Ĉ (°)', placeholder: 'Để trống...' }
    ],
    presets: [
      { label: '3 cạnh AB, AC, BC', values: { ab: '5', ac: '6', bc: '7' } },
      { label: '2 cạnh + Góc Â', values: { ab: '6', ac: '8', angA: '60' } },
      { label: 'AH + Góc B̂, Ĉ', values: { ah: '4', angB: '45', angC: '60' } },
      { label: 'AH + Cạnh AB, AC', values: { ah: '4', ab: '5', ac: '6' } },
      { label: 'Cạnh BC + Góc B̂, Ĉ', values: { bc: '10', angB: '50', angC: '70' } }
    ],
    solve: solveGeneralTriangle
  },
  'triangle-right': {
    hint: 'Tam giác ABC vuông tại A: chỉ cần nhập 2 dữ kiện bất kỳ (cạnh, đường cao AH, hình chiếu BH/CH hoặc góc nhọn B̂/Ĉ) và để trống các ô chưa biết.',
    fields: [
      { key: 'ab', label: 'Cạnh góc vuông AB', placeholder: 'Để trống...' },
      { key: 'ac', label: 'Cạnh góc vuông AC', placeholder: 'Để trống...' },
      { key: 'bc', label: 'Cạnh huyền BC', placeholder: 'Để trống...' },
      { key: 'ah', label: 'Đường cao AH', placeholder: 'Để trống...' },
      { key: 'bh', label: 'Hình chiếu BH', placeholder: 'Để trống...' },
      { key: 'ch', label: 'Hình chiếu CH', placeholder: 'Để trống...' },
      { key: 'angB', label: 'Góc nhọn B̂ (°)', placeholder: 'Để trống...' },
      { key: 'angC', label: 'Góc nhọn Ĉ (°)', placeholder: 'Để trống...' }
    ],
    presets: [
      { label: 'AB = 3, AC = 4', values: { ab: '3', ac: '4' } },
      { label: 'AH = 4.8, Góc B̂ = 53.13°', values: { ah: '4.8', angB: '53.13' } },
      { label: 'AH = 6, BH = 4', values: { ah: '6', bh: '4' } },
      { label: 'BC = 10, Góc Ĉ = 30°', values: { bc: '10', angC: '30' } }
    ],
    solve: solveRightTriangle
  },
  'triangle-equilateral': {
    hint: 'Nhập 1 độ dài (mặc định ΔABC đều) hoặc nhập 2 dữ kiện (cạnh, đường cao AH, góc Â hoặc góc B̂) để giải ΔABC cân tại A.',
    fields: [
      { key: 'ab', label: 'Cạnh bên AB (= AC)', placeholder: 'Để trống...' },
      { key: 'bc', label: 'Cạnh đáy BC', placeholder: 'Để trống...' },
      { key: 'ah', label: 'Đường cao AH', placeholder: 'Để trống...' },
      { key: 'angA', label: 'Góc ở đỉnh Â (°)', placeholder: 'Để trống...' },
      { key: 'angB', label: 'Góc ở đáy B̂ = Ĉ (°)', placeholder: 'Để trống...' }
    ],
    presets: [
      { label: 'ΔABC đều cạnh AB = 6', values: { ab: '6' } },
      { label: 'ΔABC cân: AH = 5, B̂ = 55°', values: { ah: '5', angB: '55' } },
      { label: 'ΔABC cân: AB = 8, Â = 40°', values: { ab: '8', angA: '40' } }
    ],
    solve: solveIsoscelesTriangle
  },
  'parallelogram-rhombus': {
    hint: 'Nhập 2 đường chéo AC, BD (hình thoi) hoặc nhập AB, AD kèm góc Â / đường cao AH (hình bình hành) để giải toàn bộ cạnh, góc, đường chéo.',
    fields: [
      { key: 'ab', label: 'Cạnh đáy AB (= CD)', placeholder: 'Để trống...' },
      { key: 'ad', label: 'Cạnh bên AD (= BC)', placeholder: 'Để trống...' },
      { key: 'ah', label: 'Đường cao AH (⊥ CD)', placeholder: 'Để trống...' },
      { key: 'angA', label: 'Góc Â (°)', placeholder: 'Để trống...' },
      { key: 'ac', label: 'Đường chéo AC', placeholder: 'Để trống...' },
      { key: 'bd', label: 'Đường chéo BD', placeholder: 'Để trống...' }
    ],
    presets: [
      { label: 'Hình thoi AC = 8, BD = 6', values: { ac: '8', bd: '6' } },
      { label: 'HBH AB = 8, AD = 5, Â = 60°', values: { ab: '8', ad: '5', angA: '60' } },
      { label: 'HBH AB = 10, AH = 4, Â = 50°', values: { ab: '10', ah: '4', angA: '50' } }
    ],
    solve: solveParallelogramRhombus
  }
};
