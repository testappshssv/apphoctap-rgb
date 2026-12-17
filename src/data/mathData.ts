export type GeometryCategory = '2d' | '3d' | 'coord';
export type LineCategory = 'triangle' | 'relation' | 'circle' | 'conic';
export type FormulaTag = 'chuvi' | 'dientich' | 'thetich' | 'hethuc';

export interface FormulaItem {
  label: string;
  expr: string; // plain-text search fallback
  latex: string; // KaTeX visual math expression
  tag?: FormulaTag;
  note?: string;
}

export interface LegendItem {
  sym: string; // KaTeX inline symbol
  desc: string;
}

export interface CalcField {
  key: string;
  label: string;
  defaultVal: number;
  unit?: string;
}

export interface CalcOutput {
  label: string;
  value: string;
  raw?: number;
  rawList?: number[];
  unit?: string;
  isAngle?: boolean;
}

export interface GeometryShape {
  id: string;
  name: string;
  shortName: string;
  category: GeometryCategory;
  grade: 'Cấp 2' | 'Cấp 3' | 'Cấp 2 & 3';
  svgKey: string;
  accent: string;
  summary: string;
  sheetIntro: string;
  legend: LegendItem[];
  formulas: FormulaItem[];
  calcFields?: CalcField[];
  compute?: (v: Record<string, number>) => CalcOutput[];
}

export interface MathLineItem {
  id: string;
  name: string;
  category: LineCategory;
  grade: 'Cấp 2' | 'Cấp 3' | 'Cấp 2 & 3';
  svgKey: string;
  accent: string;
  definition: string;
  properties: string[];
  keyFormulas?: FormulaItem[];
}

export interface UnitDef {
  id: string;
  symbol: string;
  name: string;
  toBase: number;
}

export interface UnitCategory {
  id: string;
  name: string;
  baseHint: string;
  ladderNote: string;
  units: UnitDef[];
}

const fmt = (n: number): string => {
  if (!Number.isFinite(n)) return '—';
  if (Math.abs(n) < 1e-12) return '0';
  return Number(n.toFixed(4)).toString();
};

export const GEOMETRY_SHAPES: GeometryShape[] = [
  // ==================== HÌNH PHẲNG 2D ====================
  {
    id: 'triangle-general',
    name: 'Tam giác ABC (Thường)',
    shortName: 'Tam giác ABC',
    category: '2d',
    grade: 'Cấp 2 & 3',
    svgKey: 'triangle',
    accent: '#00e5ff',
    summary: 'Chu vi, diện tích, Hê-rông, định lý Sin, Cosin và trung tuyến ΔABC.',
    sheetIntro: 'Tam giác ABC với đường cao AH ⊥ BC, trung tuyến AM (M là trung điểm BC):',
    legend: [
      { sym: 'P', desc: 'Chu vi ΔABC' },
      { sym: 'p', desc: 'Nửa chu vi ΔABC' },
      { sym: 'S_{\\Delta ABC}', desc: 'Diện tích ΔABC' },
      { sym: 'AH', desc: 'Đường cao hạ từ A vuông góc BC' },
      { sym: 'AM', desc: 'Đường trung tuyến ứng với cạnh BC' },
      { sym: 'R,\\; r', desc: 'Bán kính đường tròn ngoại tiếp và nội tiếp' }
    ],
    formulas: [
      {
        label: 'Chu vi tam giác ABC',
        tag: 'chuvi',
        expr: 'P = AB + BC + AC',
        latex: 'P = AB + BC + AC'
      },
      {
        label: 'Nửa chu vi tam giác ABC',
        tag: 'chuvi',
        expr: 'p = (AB + BC + AC) / 2',
        latex: 'p = \\frac{AB + BC + AC}{2}'
      },
      {
        label: 'Diện tích (theo cạnh đáy BC & đường cao AH)',
        tag: 'dientich',
        expr: 'S_ABC = 1/2 · BC · AH',
        latex: 'S_{\\Delta ABC} = \\frac{1}{2}\\,BC \\cdot AH',
        note: 'AH ⊥ BC'
      },
      {
        label: 'Diện tích (theo 2 cạnh & góc xen giữa)',
        tag: 'dientich',
        expr: 'S_ABC = 1/2 AB AC sinA = 1/2 AB BC sinB = 1/2 AC BC sinC',
        latex: 'S_{\\Delta ABC} = \\frac{1}{2}\\,AB \\cdot AC \\cdot \\sin\\widehat{A} = \\frac{1}{2}\\,AB \\cdot BC \\cdot \\sin\\widehat{B} = \\frac{1}{2}\\,AC \\cdot BC \\cdot \\sin\\widehat{C}'
      },
      {
        label: 'Diện tích theo công thức Hê-rông',
        tag: 'dientich',
        expr: 'S_ABC = sqrt(p(p-AB)(p-BC)(p-AC))',
        latex: 'S_{\\Delta ABC} = \\sqrt{p\\,(p - AB)(p - BC)(p - AC)}'
      },
      {
        label: 'Diện tích theo bán kính ngoại tiếp R & nội tiếp r',
        tag: 'dientich',
        expr: 'S_ABC = (AB · BC · AC) / (4R) = p · r',
        latex: 'S_{\\Delta ABC} = \\frac{AB \\cdot BC \\cdot AC}{4R} = p \\cdot r'
      },
      {
        label: 'Định lý Cosin (tính cạnh BC, AC, AB)',
        tag: 'hethuc',
        expr: 'BC^2 = AB^2 + AC^2 - 2 AB AC cosA',
        latex: 'BC^2 = AB^2 + AC^2 - 2\\,AB \\cdot AC \\cdot \\cos\\widehat{A}',
        note: 'Tương tự: AC² = AB² + BC² − 2·AB·BC·cosB̂ ; AB² = AC² + BC² − 2·AC·BC·cosĈ'
      },
      {
        label: 'Định lý Sin (Lớp 10)',
        tag: 'hethuc',
        expr: 'BC/sinA = AC/sinB = AB/sinC = 2R',
        latex: '\\frac{BC}{\\sin\\widehat{A}} = \\frac{AC}{\\sin\\widehat{B}} = \\frac{AB}{\\sin\\widehat{C}} = 2R'
      },
      {
        label: 'Độ dài đường trung tuyến AM',
        tag: 'hethuc',
        expr: 'AM = sqrt((2AB^2 + 2AC^2 - BC^2)/4)',
        latex: 'AM^2 = \\frac{2AB^2 + 2AC^2 - BC^2}{4} \\iff AM = \\frac{\\sqrt{2AB^2 + 2AC^2 - BC^2}}{2}'
      }
    ],
    calcFields: [
      { key: 'ab', label: 'Cạnh AB', defaultVal: 5 },
      { key: 'ac', label: 'Cạnh AC', defaultVal: 6 },
      { key: 'bc', label: 'Cạnh BC', defaultVal: 7 }
    ],
    compute: ({ ab, ac, bc }) => {
      if (ab <= 0 || ac <= 0 || bc <= 0 || ab + ac <= bc || ab + bc <= ac || ac + bc <= ab) {
        return [{ label: 'Lỗi', value: '3 cạnh AB, AC, BC không tạo thành ΔABC' }];
      }
      const p = (ab + ac + bc) / 2;
      const s = Math.sqrt(p * (p - ab) * (p - ac) * (p - bc));
      const r = s / p;
      const R = (ab * ac * bc) / (4 * s);
      const ah = (2 * s) / bc;
      const am = Math.sqrt((2 * ab * ab + 2 * ac * ac - bc * bc) / 4);
      return [
        { label: 'Chu vi P', value: fmt(ab + ac + bc) },
        { label: 'Diện tích S_ΔABC', value: fmt(s) },
        { label: 'Đường cao AH (⊥ BC)', value: fmt(ah) },
        { label: 'Trung tuyến AM', value: fmt(am) },
        { label: 'Nội tiếp r / Ngoại tiếp R', value: `${fmt(r)} / ${fmt(R)}` }
      ];
    }
  },
  {
    id: 'triangle-right',
    name: 'Tam giác ABC vuông tại A',
    shortName: 'Tam giác vuông',
    category: '2d',
    grade: 'Cấp 2',
    svgKey: 'right-triangle',
    accent: '#38e89e',
    summary: 'Định lý Pitago, chu vi, diện tích, hệ thức lượng đường cao AH & lượng giác.',
    sheetIntro: 'Tam giác ABC vuông tại A, cạnh huyền BC, đường cao AH ⊥ BC, hình chiếu BH và CH:',
    legend: [
      { sym: 'P', desc: 'Chu vi ΔABC vuông tại A' },
      { sym: 'S_{\\Delta ABC}', desc: 'Diện tích ΔABC vuông tại A' },
      { sym: 'AB,\\; AC', desc: 'Hai cạnh góc vuông' },
      { sym: 'BC', desc: 'Cạnh huyền đối diện góc vuông A' },
      { sym: 'AH', desc: 'Đường cao hạ từ đỉnh góc vuông A' },
      { sym: 'BH,\\; CH', desc: 'Hình chiếu của AB, AC trên cạnh huyền BC' }
    ],
    formulas: [
      {
        label: 'Chu vi tam giác vuông ABC',
        tag: 'chuvi',
        expr: 'P = AB + AC + BC',
        latex: 'P = AB + AC + BC'
      },
      {
        label: 'Định lý Pitago',
        tag: 'hethuc',
        expr: 'BC^2 = AB^2 + AC^2',
        latex: 'BC^2 = AB^2 + AC^2 \\iff BC = \\sqrt{AB^2 + AC^2}'
      },
      {
        label: 'Diện tích tam giác vuông ABC',
        tag: 'dientich',
        expr: 'S = 1/2 AB AC = 1/2 BC AH',
        latex: 'S_{\\Delta ABC} = \\frac{1}{2}\\,AB \\cdot AC = \\frac{1}{2}\\,BC \\cdot AH'
      },
      {
        label: 'Hệ thức nghịch đảo đường cao AH',
        tag: 'hethuc',
        expr: '1/AH^2 = 1/AB^2 + 1/AC^2',
        latex: '\\frac{1}{AH^2} = \\frac{1}{AB^2} + \\frac{1}{AC^2}'
      },
      {
        label: 'Hệ thức cạnh góc vuông & hình chiếu',
        tag: 'hethuc',
        expr: 'AB^2 = BC · BH ; AC^2 = BC · CH',
        latex: 'AB^2 = BC \\cdot BH \\qquad ; \\qquad AC^2 = BC \\cdot CH'
      },
      {
        label: 'Hệ thức đường cao AH & tích 2 cạnh góc vuông',
        tag: 'hethuc',
        expr: 'AH^2 = BH · CH ; AB · AC = BC · AH',
        latex: 'AH^2 = BH \\cdot CH \\qquad ; \\qquad AB \\cdot AC = BC \\cdot AH'
      },
      {
        label: 'Tỉ số lượng giác góc nhọn B',
        tag: 'hethuc',
        expr: 'sinB = AC/BC ; cosB = AB/BC ; tanB = AC/AB ; cotB = AB/AC',
        latex: '\\sin\\widehat{B} = \\frac{AC}{BC},\\; \\cos\\widehat{B} = \\frac{AB}{BC},\\; \\tan\\widehat{B} = \\frac{AC}{AB},\\; \\cot\\widehat{B} = \\frac{AB}{AC}'
      },
      {
        label: 'Trung tuyến AM & Bán kính ngoại tiếp R, nội tiếp r',
        tag: 'hethuc',
        expr: 'AM = R = BC/2 ; r = (AB + AC - BC)/2',
        latex: 'AM = R = \\frac{BC}{2} \\qquad ; \\qquad r = \\frac{AB + AC - BC}{2}'
      }
    ],
    calcFields: [
      { key: 'ab', label: 'Cạnh góc vuông AB', defaultVal: 3 },
      { key: 'ac', label: 'Cạnh góc vuông AC', defaultVal: 4 }
    ],
    compute: ({ ab, ac }) => {
      if (ab <= 0 || ac <= 0) return [{ label: 'Lỗi', value: 'AB và AC phải > 0' }];
      const bc = Math.hypot(ab, ac);
      const s = 0.5 * ab * ac;
      const ah = (ab * ac) / bc;
      const bh = (ab * ab) / bc;
      const ch = (ac * ac) / bc;
      return [
        { label: 'Cạnh huyền BC', value: fmt(bc) },
        { label: 'Chu vi P', value: fmt(ab + ac + bc) },
        { label: 'Diện tích S_ΔABC', value: fmt(s) },
        { label: 'Đường cao AH', value: fmt(ah) },
        { label: 'Hình chiếu BH / CH', value: `${fmt(bh)} / ${fmt(ch)}` },
        { label: 'Trung tuyến AM = R', value: fmt(bc / 2) }
      ];
    }
  },
  {
    id: 'triangle-equilateral',
    name: 'Tam giác ABC đều & Tam giác cân tại A',
    shortName: 'Tam giác đều & cân',
    category: '2d',
    grade: 'Cấp 2 & 3',
    svgKey: 'equilateral',
    accent: '#ffd43b',
    summary: 'Công thức nhanh chu vi, đường cao AH, diện tích, R, r cho ΔABC đều & cân.',
    sheetIntro: 'Xét ΔABC đều (AB = BC = AC) hoặc ΔABC cân tại A (AB = AC, đáy BC), đường cao AH ⊥ BC:',
    legend: [
      { sym: 'P', desc: 'Chu vi tam giác ABC' },
      { sym: 'S_{\\Delta ABC}', desc: 'Diện tích tam giác ABC' },
      { sym: 'AH', desc: 'Đường cao hạ từ đỉnh A (đồng thời là trung tuyến)' },
      { sym: 'R,\\; r', desc: 'Bán kính ngoại tiếp và nội tiếp ΔABC đều' }
    ],
    formulas: [
      {
        label: 'Chu vi tam giác ABC đều (AB = BC = AC)',
        tag: 'chuvi',
        expr: 'P = 3 · AB',
        latex: 'P_{\\Delta ABC} = 3 \\cdot AB'
      },
      {
        label: 'Đường cao AH của tam giác ABC đều',
        tag: 'hethuc',
        expr: 'AH = (AB · sqrt(3)) / 2',
        latex: 'AH = \\frac{AB\\sqrt{3}}{2}'
      },
      {
        label: 'Diện tích tam giác ABC đều',
        tag: 'dientich',
        expr: 'S_ABC = (AB^2 · sqrt(3)) / 4',
        latex: 'S_{\\Delta ABC} = \\frac{AB^2\\sqrt{3}}{4}'
      },
      {
        label: 'Bán kính ngoại tiếp R & nội tiếp r (ΔABC đều)',
        tag: 'hethuc',
        expr: 'R = (AB sqrt(3))/3 = 2/3 AH ; r = (AB sqrt(3))/6 = 1/3 AH',
        latex: 'R = \\frac{AB\\sqrt{3}}{3} = \\frac{2}{3}AH \\qquad ; \\qquad r = \\frac{AB\\sqrt{3}}{6} = \\frac{1}{3}AH'
      },
      {
        label: 'Chu vi & Diện tích ΔABC cân tại A (AB = AC, đáy BC)',
        tag: 'dientich',
        expr: 'P = 2AB + BC ; AH = sqrt(AB^2 - BC^2/4) ; S = 1/2 BC AH',
        latex: 'P = 2AB + BC \\quad ; \\quad AH = \\sqrt{AB^2 - \\frac{BC^2}{4}} \\quad ; \\quad S_{\\Delta ABC} = \\frac{1}{2}\\,BC \\cdot AH'
      },
      {
        label: 'Chu vi & Diện tích ΔABC vuông cân tại A (AB = AC)',
        tag: 'dientich',
        expr: 'BC = AB sqrt(2) ; P = (2 + sqrt(2))AB ; S = AB^2 / 2',
        latex: 'BC = AB\\sqrt{2} \\quad ; \\quad P = 2AB + BC \\quad ; \\quad S_{\\Delta ABC} = \\frac{AB^2}{2}'
      }
    ],
    calcFields: [{ key: 'ab', label: 'Cạnh AB (ΔABC đều)', defaultVal: 6 }],
    compute: ({ ab }) => {
      if (ab <= 0) return [{ label: 'Lỗi', value: 'Cạnh AB phải > 0' }];
      return [
        { label: 'Chu vi P', value: fmt(3 * ab) },
        { label: 'Đường cao AH', value: fmt((ab * Math.sqrt(3)) / 2) },
        { label: 'Diện tích S_ΔABC', value: fmt((ab * ab * Math.sqrt(3)) / 4) },
        { label: 'Ngoại tiếp R / Nội tiếp r', value: `${fmt((ab * Math.sqrt(3)) / 3)} / ${fmt((ab * Math.sqrt(3)) / 6)}` }
      ];
    }
  },
  {
    id: 'square-rect',
    name: 'Hình vuông ABCD & Hình chữ nhật ABCD',
    shortName: 'Hình vuông & HCN',
    category: '2d',
    grade: 'Cấp 2',
    svgKey: 'square',
    accent: '#3b82f6',
    summary: 'Chu vi, diện tích, đường chéo AC = BD và bán kính R, r của tứ giác ABCD.',
    sheetIntro: 'Tứ giác ABCD có 4 góc vuông, 2 đường chéo AC = BD cắt nhau tại trung điểm O:',
    legend: [
      { sym: 'P_{ABCD}', desc: 'Chu vi tứ giác ABCD' },
      { sym: 'S_{ABCD}', desc: 'Diện tích tứ giác ABCD' },
      { sym: 'AB,\\; BC', desc: 'Chiều dài AB và chiều rộng BC' },
      { sym: 'AC,\\; BD', desc: 'Hai đường chéo bằng nhau của ABCD' },
      { sym: 'R,\\; r', desc: 'Bán kính đường tròn ngoại tiếp và nội tiếp' }
    ],
    formulas: [
      {
        label: 'Chu vi hình vuông ABCD (AB = BC = CD = DA)',
        tag: 'chuvi',
        expr: 'P_ABCD = 4 · AB',
        latex: 'P_{ABCD} = 4 \\cdot AB'
      },
      {
        label: 'Diện tích hình vuông ABCD',
        tag: 'dientich',
        expr: 'S_ABCD = AB^2 = AC^2 / 2',
        latex: 'S_{ABCD} = AB^2 = \\frac{AC^2}{2}'
      },
      {
        label: 'Đường chéo & Bán kính (Hình vuông ABCD)',
        tag: 'hethuc',
        expr: 'AC = BD = AB sqrt(2) ; R = AB sqrt(2)/2 ; r = AB/2',
        latex: 'AC = BD = AB\\sqrt{2} \\quad ; \\quad R = \\frac{AB\\sqrt{2}}{2} \\quad ; \\quad r = \\frac{AB}{2}'
      },
      {
        label: 'Chu vi hình chữ nhật ABCD (cạnh AB, BC)',
        tag: 'chuvi',
        expr: 'P_ABCD = 2(AB + BC)',
        latex: 'P_{ABCD} = 2\\,(AB + BC)'
      },
      {
        label: 'Diện tích hình chữ nhật ABCD',
        tag: 'dientich',
        expr: 'S_ABCD = AB · BC',
        latex: 'S_{ABCD} = AB \\cdot BC'
      },
      {
        label: 'Đường chéo & Bán kính ngoại tiếp (HCN ABCD)',
        tag: 'hethuc',
        expr: 'AC = BD = sqrt(AB^2 + BC^2) ; R = AC/2',
        latex: 'AC = BD = \\sqrt{AB^2 + BC^2} \\qquad ; \\qquad R = OA = \\frac{AC}{2}'
      }
    ],
    calcFields: [
      { key: 'ab', label: 'Cạnh dài AB', defaultVal: 8 },
      { key: 'bc', label: 'Cạnh rộng BC', defaultVal: 5 }
    ],
    compute: ({ ab, bc }) => {
      if (ab <= 0 || bc <= 0) return [{ label: 'Lỗi', value: 'AB và BC phải > 0' }];
      const ac = Math.hypot(ab, bc);
      return [
        { label: 'Chu vi P_ABCD', value: fmt(2 * (ab + bc)), raw: 2 * (ab + bc) },
        { label: 'Diện tích S_ABCD', value: fmt(ab * bc), raw: ab * bc },
        { label: 'Đường chéo AC = BD', value: fmt(ac), raw: ac },
        { label: 'Bán kính ngoại tiếp R', value: fmt(ac / 2), raw: ac / 2 }
      ];
    }
  },
  {
    id: 'parallelogram-rhombus',
    name: 'Hình bình hành ABCD & Hình thoi ABCD',
    shortName: 'HBH & Hình thoi',
    category: '2d',
    grade: 'Cấp 2',
    svgKey: 'rhombus',
    accent: '#ff4fd8',
    summary: 'Chu vi, diện tích theo đáy·cao hoặc 2 đường chéo AC, BD và quan hệ cạnh.',
    sheetIntro: 'Tứ giác ABCD có AB // CD, AD // BC; đường cao AH ⊥ CD; hai đường chéo AC và BD:',
    legend: [
      { sym: 'P_{ABCD}', desc: 'Chu vi tứ giác ABCD' },
      { sym: 'S_{ABCD}', desc: 'Diện tích tứ giác ABCD' },
      { sym: 'AH', desc: 'Đường cao hạ từ đỉnh A vuông góc cạnh đáy CD' },
      { sym: 'AC,\\; BD', desc: 'Hai đường chéo (với hình thoi thì AC ⊥ BD)' }
    ],
    formulas: [
      {
        label: 'Chu vi hình bình hành ABCD',
        tag: 'chuvi',
        expr: 'P_ABCD = 2(AB + AD)',
        latex: 'P_{ABCD} = 2\\,(AB + AD)'
      },
      {
        label: 'Diện tích hình bình hành ABCD',
        tag: 'dientich',
        expr: 'S_ABCD = CD · AH = AB · AD · sinA',
        latex: 'S_{ABCD} = CD \\cdot AH = AB \\cdot AD \\cdot \\sin\\widehat{A}'
      },
      {
        label: 'Tổng bình phương 2 đường chéo (HBH ABCD)',
        tag: 'hethuc',
        expr: 'AC^2 + BD^2 = 2(AB^2 + AD^2)',
        latex: 'AC^2 + BD^2 = 2\\,(AB^2 + AD^2)'
      },
      {
        label: 'Chu vi hình thoi ABCD (4 cạnh bằng nhau)',
        tag: 'chuvi',
        expr: 'P_ABCD = 4 · AB',
        latex: 'P_{ABCD} = 4 \\cdot AB'
      },
      {
        label: 'Diện tích hình thoi ABCD (AC ⊥ BD)',
        tag: 'dientich',
        expr: 'S_ABCD = 1/2 AC BD = AB^2 sinA = CD · AH',
        latex: 'S_{ABCD} = \\frac{1}{2}\\,AC \\cdot BD = AB^2 \\cdot \\sin\\widehat{A} = CD \\cdot AH'
      },
      {
        label: 'Liên hệ cạnh AB & 2 đường chéo hình thoi',
        tag: 'hethuc',
        expr: 'AB = sqrt(AC^2 + BD^2)/2',
        latex: '4AB^2 = AC^2 + BD^2 \\iff AB = \\frac{\\sqrt{AC^2 + BD^2}}{2}'
      }
    ],
    calcFields: [
      { key: 'ac', label: 'Đường chéo AC (Hình thoi)', defaultVal: 8 },
      { key: 'bd', label: 'Đường chéo BD (Hình thoi)', defaultVal: 6 }
    ],
    compute: ({ ac, bd }) => {
      if (ac <= 0 || bd <= 0) return [{ label: 'Lỗi', value: 'AC và BD phải > 0' }];
      const ab = Math.hypot(ac / 2, bd / 2);
      return [
        { label: 'Cạnh hình thoi AB', value: fmt(ab) },
        { label: 'Chu vi P_ABCD', value: fmt(4 * ab) },
        { label: 'Diện tích S_ABCD', value: fmt(0.5 * ac * bd) }
      ];
    }
  },
  {
    id: 'trapezoid-quad',
    name: 'Hình thang ABCD & Tứ giác ABCD nội tiếp',
    shortName: 'Hình thang & Tứ giác',
    category: '2d',
    grade: 'Cấp 2 & 3',
    svgKey: 'trapezoid',
    accent: '#ff8c32',
    summary: 'Chu vi, diện tích hình thang, đường trung bình MN, Ptoleme & Brahmagupta.',
    sheetIntro: 'Hình thang ABCD (đáy AB // CD), đường cao AH ⊥ CD, đường trung bình MN; và tứ giác ABCD:',
    legend: [
      { sym: 'P_{ABCD}', desc: 'Chu vi hình thang / tứ giác ABCD' },
      { sym: 'S_{ABCD}', desc: 'Diện tích hình thang / tứ giác ABCD' },
      { sym: 'AB,\\; CD', desc: 'Hai cạnh đáy song song của hình thang' },
      { sym: 'AH', desc: 'Đường cao nối vuông góc hai đáy' },
      { sym: 'MN', desc: 'Đường trung bình nối trung điểm AD và BC' },
      { sym: 'p', desc: 'Nửa chu vi tứ giác ABCD' }
    ],
    formulas: [
      {
        label: 'Chu vi hình thang & tứ giác ABCD',
        tag: 'chuvi',
        expr: 'P_ABCD = AB + BC + CD + DA',
        latex: 'P_{ABCD} = AB + BC + CD + DA \\qquad ; \\qquad p = \\frac{AB + BC + CD + DA}{2}'
      },
      {
        label: 'Đường trung bình MN của hình thang ABCD',
        tag: 'hethuc',
        expr: 'MN = (AB + CD) / 2',
        latex: 'MN = \\frac{AB + CD}{2}',
        note: 'M, N là trung điểm hai cạnh bên AD, BC và MN // AB // CD'
      },
      {
        label: 'Diện tích hình thang ABCD',
        tag: 'dientich',
        expr: 'S_ABCD = 1/2 (AB + CD) AH = MN · AH',
        latex: 'S_{ABCD} = \\frac{(AB + CD) \\cdot AH}{2} = MN \\cdot AH'
      },
      {
        label: 'Diện tích tứ giác ABCD bất kỳ (theo 2 đường chéo)',
        tag: 'dientich',
        expr: 'S_ABCD = 1/2 AC BD sin(phi)',
        latex: 'S_{ABCD} = \\frac{1}{2}\\,AC \\cdot BD \\cdot \\sin\\varphi',
        note: 'φ là góc tạo bởi hai đường chéo AC và BD (nếu AC ⊥ BD thì S = ½·AC·BD)'
      },
      {
        label: 'Tính chất góc & Định lý Ptoleme (ABCD nội tiếp)',
        tag: 'hethuc',
        expr: 'A + C = B + D = 180 ; AC · BD = AB · CD + AD · BC',
        latex: '\\widehat{A} + \\widehat{C} = \\widehat{B} + \\widehat{D} = 180^\\circ \\quad ; \\quad AC \\cdot BD = AB \\cdot CD + AD \\cdot BC'
      },
      {
        label: 'Diện tích tứ giác ABCD nội tiếp (Brahmagupta)',
        tag: 'dientich',
        expr: 'S_ABCD = sqrt((p-AB)(p-BC)(p-CD)(p-DA))',
        latex: 'S_{ABCD} = \\sqrt{(p - AB)(p - BC)(p - CD)(p - DA)}'
      }
    ],
    calcFields: [
      { key: 'cd', label: 'Đáy lớn CD', defaultVal: 10 },
      { key: 'ab', label: 'Đáy nhỏ AB', defaultVal: 6 },
      { key: 'ah', label: 'Đường cao AH', defaultVal: 4 }
    ],
    compute: ({ cd, ab, ah }) => {
      if (cd <= 0 || ab <= 0 || ah <= 0) return [{ label: 'Lỗi', value: 'CD, AB, AH phải > 0' }];
      return [
        { label: 'Đường trung bình MN', value: fmt((ab + cd) / 2), raw: (ab + cd) / 2 },
        { label: 'Diện tích S_ABCD', value: fmt(0.5 * (ab + cd) * ah), raw: 0.5 * (ab + cd) * ah }
      ];
    }
  },
  {
    id: 'polygon-regular',
    name: 'Đa giác đều (n cạnh) & Lục giác đều ABCDEF',
    shortName: 'Đa giác đều',
    category: '2d',
    grade: 'Cấp 2',
    svgKey: 'polygon',
    accent: '#b35cff',
    summary: 'Chu vi, diện tích đa giác đều n cạnh, tổng góc, số đường chéo & lục giác đều.',
    sheetIntro: 'Đa giác đều có n cạnh bằng AB (n ≥ 3), tâm O; trường hợp đặc biệt là lục giác đều ABCDEF:',
    legend: [
      { sym: 'P', desc: 'Chu vi đa giác đều n cạnh' },
      { sym: 'S', desc: 'Diện tích đa giác đều' },
      { sym: 'AB', desc: 'Độ dài mỗi cạnh của đa giác đều' },
      { sym: 'R,\\; r', desc: 'Bán kính ngoại tiếp OA và nội tiếp (trung đoạn)' }
    ],
    formulas: [
      {
        label: 'Chu vi đa giác đều n cạnh (cạnh AB)',
        tag: 'chuvi',
        expr: 'P = n · AB',
        latex: 'P = n \\cdot AB \\qquad (\\text{Lục giác đều } ABCDEF: P = 6 \\cdot AB)'
      },
      {
        label: 'Tổng các góc trong & Mỗi góc trong đa giác đều',
        tag: 'hethuc',
        expr: 'Tong = (n-2)180 ; alpha = (n-2)180/n',
        latex: '\\Sigma = (n - 2)\\cdot 180^\\circ \\qquad ; \\qquad \\alpha = \\frac{(n - 2)\\cdot 180^\\circ}{n}'
      },
      {
        label: 'Số đường chéo của đa giác n cạnh',
        tag: 'hethuc',
        expr: 'D = n(n-3)/2',
        latex: 'D = \\frac{n(n - 3)}{2}'
      },
      {
        label: 'Diện tích đa giác đều n cạnh (cạnh AB)',
        tag: 'dientich',
        expr: 'S = n AB^2 / (4 tan(180/n)) = 1/2 P r',
        latex: 'S = \\frac{n \\cdot AB^2}{4\\tan\\left(\\frac{180^\\circ}{n}\\right)} = \\frac{1}{2}\\,P \\cdot r'
      },
      {
        label: 'Diện tích & Bán kính lục giác đều ABCDEF',
        tag: 'dientich',
        expr: 'S_ABCDEF = 3 sqrt(3)/2 AB^2 ; R = OA = AB ; r = AB sqrt(3)/2',
        latex: 'S_{ABCDEF} = \\frac{3\\sqrt{3}}{2}\\,AB^2 \\quad ; \\quad R = OA = AB \\quad ; \\quad r = \\frac{AB\\sqrt{3}}{2}'
      }
    ],
    calcFields: [
      { key: 'n', label: 'Số cạnh n (≥ 3)', defaultVal: 6 },
      { key: 'ab', label: 'Độ dài cạnh AB', defaultVal: 4 }
    ],
    compute: ({ n, ab }) => {
      const ni = Math.floor(n);
      if (ni < 3 || ab <= 0) return [{ label: 'Lỗi', value: 'Cần n ≥ 3 và AB > 0' }];
      const angle = ((ni - 2) * 180) / ni;
      const diag = (ni * (ni - 3)) / 2;
      const area = (ni * ab * ab) / (4 * Math.tan(Math.PI / ni));
      return [
        { label: 'Mỗi góc trong', value: `${fmt(angle)}°`, raw: angle, unit: '°', isAngle: true },
        { label: 'Số đường chéo', value: fmt(diag), raw: diag },
        { label: 'Chu vi P', value: fmt(ni * ab), raw: ni * ab },
        { label: 'Diện tích S', value: fmt(area), raw: area }
      ];
    }
  },
  {
    id: 'circle-sector',
    name: 'Đường tròn (O; OA), Cung AB & Hình quạt OAB',
    shortName: 'Đường tròn & Quạt',
    category: '2d',
    grade: 'Cấp 2 & 3',
    svgKey: 'circle',
    accent: '#ff3b6b',
    summary: 'Chu vi, diện tích đường tròn, độ dài cung AB, hình quạt OAB & vành khăn.',
    sheetIntro: 'Đường tròn tâm O, bán kính OA = R, đường kính d = 2·OA, cung AB chắn góc ở tâm n° (α rad):',
    legend: [
      { sym: 'C', desc: 'Chu vi đường tròn tâm O' },
      { sym: 'S', desc: 'Diện tích hình tròn tâm O' },
      { sym: 'OA = R', desc: 'Bán kính đường tròn' },
      { sym: 'l_{AB}', desc: 'Độ dài cung tròn AB' },
      { sym: 'S_{OAB}', desc: 'Diện tích hình quạt tròn OAB' }
    ],
    formulas: [
      {
        label: 'Chu vi đường tròn (O; OA)',
        tag: 'chuvi',
        expr: 'C = 2 pi OA = pi d',
        latex: 'C = 2\\pi \\cdot OA = \\pi \\cdot d \\qquad (d = 2\\,OA)'
      },
      {
        label: 'Diện tích hình tròn (O; OA)',
        tag: 'dientich',
        expr: 'S = pi OA^2',
        latex: 'S = \\pi \\cdot OA^2 = \\frac{\\pi \\cdot d^2}{4}'
      },
      {
        label: 'Độ dài cung AB & Chu vi hình quạt OAB',
        tag: 'chuvi',
        expr: 'l_AB = pi OA n / 180 = OA alpha ; P_OAB = 2 OA + l_AB',
        latex: 'l_{AB} = \\frac{\\pi \\cdot OA \\cdot n}{180} = OA \\cdot \\alpha \\qquad ; \\qquad P_{\\text{quạt }OAB} = 2\\,OA + l_{AB}'
      },
      {
        label: 'Diện tích hình quạt tròn OAB',
        tag: 'dientich',
        expr: 'S_OAB = pi OA^2 n / 360 = 1/2 l_AB OA',
        latex: 'S_{\\text{quạt }OAB} = \\frac{\\pi \\cdot OA^2 \\cdot n}{360} = \\frac{l_{AB} \\cdot OA}{2} = \\frac{1}{2}\\,OA^2 \\cdot \\alpha'
      },
      {
        label: 'Diện tích hình viên phân (cung AB)',
        tag: 'dientich',
        expr: 'S_vp = S_quat OAB - S_OAB = 1/2 OA^2 (alpha - sin alpha)',
        latex: 'S_{\\text{viên phân}} = S_{\\text{quạt }OAB} - S_{\\Delta OAB} = \\frac{1}{2}\\,OA^2\\,(\\alpha - \\sin\\alpha)'
      },
      {
        label: 'Diện tích hình vành khăn (2 đường tròn đồng tâm R > r)',
        tag: 'dientich',
        expr: 'S_vk = pi (R^2 - r^2)',
        latex: 'S_{\\text{vành khăn}} = \\pi\\,(R^2 - r^2)'
      }
    ],
    calcFields: [
      { key: 'R', label: 'Bán kính OA = R', defaultVal: 5 },
      { key: 'deg', label: 'Góc ở tâm AOB (°)', defaultVal: 60 }
    ],
    compute: ({ R, deg }) => {
      if (R <= 0 || deg <= 0) return [{ label: 'Lỗi', value: 'OA và góc AOB phải > 0' }];
      const rad = (deg * Math.PI) / 180;
      const l = R * rad;
      return [
        { label: 'Chu vi đường tròn C', value: fmt(2 * Math.PI * R), raw: 2 * Math.PI * R },
        { label: 'Diện tích hình tròn S', value: fmt(Math.PI * R * R), raw: Math.PI * R * R },
        { label: 'Độ dài cung AB', value: fmt(l), raw: l },
        { label: 'Chu vi quạt OAB', value: fmt(2 * R + l), raw: 2 * R + l },
        { label: 'Diện tích quạt OAB', value: fmt(0.5 * R * R * rad), raw: 0.5 * R * R * rad }
      ];
    }
  },

  // ==================== HÌNH KHÔNG GIAN 3D ====================
  {
    id: 'box-cube',
    name: 'Hình hộp CN & Lập phương ABCD.A′B′C′D′',
    shortName: 'Hộp CN & Lập phương',
    category: '3d',
    grade: 'Cấp 2 & 3',
    svgKey: 'cube',
    accent: '#00e5ff',
    summary: 'Chu vi đáy, diện tích xung quanh, toàn phần, thể tích & đường chéo AC′.',
    sheetIntro: 'Hình hộp chữ nhật ABCD.A′B′C′D′ có đáy ABCD (cạnh AB, AD), cạnh bên AA′, đường chéo AC′:',
    legend: [
      { sym: 'P_{\\text{đáy}}', desc: 'Chu vi mặt đáy ABCD' },
      { sym: 'S_{xq},\\; S_{tp}', desc: 'Diện tích xung quanh và diện tích toàn phần' },
      { sym: 'V', desc: 'Thể tích khối hộp / khối lập phương' },
      { sym: "AC'", desc: 'Đường chéo không gian nối A và C′' }
    ],
    formulas: [
      {
        label: 'Chu vi đáy ABCD & Diện tích xung quanh (Hộp CN)',
        tag: 'chuvi',
        expr: 'P_day = 2(AB + AD) ; S_xq = 2(AB + AD) AA\'',
        latex: "P_{ABCD} = 2\\,(AB + AD) \\qquad ; \\qquad S_{xq} = 2\\,(AB + AD)\\cdot AA'"
      },
      {
        label: 'Diện tích toàn phần hình hộp chữ nhật',
        tag: 'dientich',
        expr: 'S_tp = 2(AB AD + AD AA\' + AA\' AB)',
        latex: "S_{tp} = 2\\,(AB \\cdot AD + AD \\cdot AA' + AA' \\cdot AB)"
      },
      {
        label: 'Thể tích & Đường chéo AC′ (Hộp CN)',
        tag: 'thetich',
        expr: 'V = AB · AD · AA\' ; AC\' = sqrt(AB^2 + AD^2 + AA\'^2)',
        latex: "V = AB \\cdot AD \\cdot AA' \\qquad ; \\qquad AC' = \\sqrt{AB^2 + AD^2 + AA'^2}"
      },
      {
        label: 'Chu vi đáy, S_xq, S_tp hình lập phương ABCD.A′B′C′D′',
        tag: 'dientich',
        expr: 'P_day = 4AB ; S_xq = 4AB^2 ; S_tp = 6AB^2',
        latex: 'P_{ABCD} = 4AB \\quad ; \\quad S_{xq} = 4AB^2 \\quad ; \\quad S_{tp} = 6AB^2'
      },
      {
        label: 'Thể tích, Đường chéo & Mặt cầu ngoại tiếp (Lập phương)',
        tag: 'thetich',
        expr: 'V = AB^3 ; AC\' = AB sqrt(3) ; R_cau = AB sqrt(3)/2',
        latex: "V = AB^3 \\quad ; \\quad AC' = AB\\sqrt{3} \\quad ; \\quad R_{\\text{cầu}} = \\frac{AC'}{2} = \\frac{AB\\sqrt{3}}{2}"
      }
    ],
    calcFields: [
      { key: 'ab', label: 'Cạnh đáy AB', defaultVal: 6 },
      { key: 'ad', label: 'Cạnh đáy AD', defaultVal: 4 },
      { key: 'aa', label: 'Cạnh bên AA′', defaultVal: 3 }
    ],
    compute: ({ ab, ad, aa }) => {
      if (ab <= 0 || ad <= 0 || aa <= 0) return [{ label: 'Lỗi', value: 'AB, AD, AA′ phải > 0' }];
      const diag3d = Math.hypot(ab, ad, aa);
      return [
        { label: 'Chu vi đáy ABCD', value: fmt(2 * (ab + ad)), raw: 2 * (ab + ad) },
        { label: 'Diện tích xung quanh S_xq', value: fmt(2 * (ab + ad) * aa), raw: 2 * (ab + ad) * aa },
        { label: 'Diện tích toàn phần S_tp', value: fmt(2 * (ab * ad + ad * aa + aa * ab)), raw: 2 * (ab * ad + ad * aa + aa * ab) },
        { label: 'Thể tích V', value: fmt(ab * ad * aa), raw: ab * ad * aa },
        { label: 'Đường chéo AC′', value: fmt(diag3d), raw: diag3d }
      ];
    }
  },
  {
    id: 'prism-3d',
    name: 'Hình lăng trụ ABC.A′B′C′',
    shortName: 'Hình lăng trụ',
    category: '3d',
    grade: 'Cấp 2 & 3',
    svgKey: 'prism',
    accent: '#38e89e',
    summary: 'Chu vi đáy ΔABC, diện tích xung quanh, toàn phần, thể tích & mặt cầu ngoại tiếp.',
    sheetIntro: 'Hình lăng trụ tam giác ABC.A′B′C′ có đáy ΔABC, chiều cao A′H ⊥ (ABC) (lăng trụ đứng có A′H = AA′):',
    legend: [
      { sym: 'P_{\\Delta ABC}', desc: 'Chu vi đáy ΔABC' },
      { sym: 'S_{\\Delta ABC}', desc: 'Diện tích đáy ΔABC' },
      { sym: 'S_{xq},\\; S_{tp}', desc: 'Diện tích xung quanh và toàn phần' },
      { sym: "A'H,\\; AA'", desc: 'Chiều cao lăng trụ và độ dài cạnh bên' }
    ],
    formulas: [
      {
        label: 'Chu vi đáy ΔABC',
        tag: 'chuvi',
        expr: 'P_ABC = AB + BC + AC',
        latex: 'P_{\\Delta ABC} = AB + BC + AC'
      },
      {
        label: 'Diện tích xung quanh lăng trụ đứng',
        tag: 'dientich',
        expr: 'S_xq = (AB + BC + AC) · AA\'',
        latex: "S_{xq} = P_{\\Delta ABC} \\cdot AA' = (AB + BC + AC) \\cdot AA'"
      },
      {
        label: 'Diện tích toàn phần lăng trụ',
        tag: 'dientich',
        expr: 'S_tp = S_xq + 2 S_ABC',
        latex: 'S_{tp} = S_{xq} + 2\\,S_{\\Delta ABC}'
      },
      {
        label: 'Thể tích lăng trụ bất kỳ & lăng trụ đứng',
        tag: 'thetich',
        expr: 'V = S_ABC · A\'H ; V_dung = S_ABC · AA\'',
        latex: "V = S_{\\Delta ABC} \\cdot A'H \\qquad (\\text{Lăng trụ đứng: } V = S_{\\Delta ABC} \\cdot AA')"
      },
      {
        label: 'Bán kính mặt cầu ngoại tiếp lăng trụ đứng',
        tag: 'hethuc',
        expr: 'R_cau = sqrt(R_ABC^2 + AA\'^2 / 4)',
        latex: "R_{\\text{cầu}} = \\sqrt{R_{\\Delta ABC}^2 + \\left(\\frac{AA'}{2}\\right)^2}"
      }
    ]
  },
  {
    id: 'pyramid-tetrahedron',
    name: 'Hình chóp S.ABCD, S.ABC & Tứ diện đều ABCD',
    shortName: 'Hình chóp & Tứ diện',
    category: '3d',
    grade: 'Cấp 2 & 3',
    svgKey: 'pyramid',
    accent: '#ffd43b',
    summary: 'Chu vi đáy, S_xq, S_tp, thể tích chóp, chóp cụt, tỉ số Simson & tứ diện đều.',
    sheetIntro: 'Hình chóp đỉnh S có đường cao SH ⊥ mặt đáy, trung đoạn SM (chóp đều) và tứ diện đều ABCD:',
    legend: [
      { sym: 'P_{ABCD}', desc: 'Chu vi đáy hình chóp S.ABCD' },
      { sym: 'S_{xq},\\; S_{tp}', desc: 'Diện tích xung quanh và diện tích toàn phần' },
      { sym: 'SH', desc: 'Chiều cao hình chóp hạ vuông góc xuống đáy' },
      { sym: 'SM', desc: 'Trung đoạn (đường cao mặt bên chóp đều)' }
    ],
    formulas: [
      {
        label: 'Chu vi đáy & Diện tích xung quanh chóp đều S.ABCD',
        tag: 'chuvi',
        expr: 'P_ABCD = AB + BC + CD + DA ; S_xq = 1/2 P_ABCD SM',
        latex: 'P_{ABCD} = AB + BC + CD + DA \\qquad ; \\qquad S_{xq} = \\frac{1}{2}\\,P_{ABCD} \\cdot SM'
      },
      {
        label: 'Diện tích toàn phần hình chóp S.ABCD',
        tag: 'dientich',
        expr: 'S_tp = S_xq + S_ABCD',
        latex: 'S_{tp} = S_{xq} + S_{ABCD}'
      },
      {
        label: 'Thể tích hình chóp S.ABCD & S.ABC',
        tag: 'thetich',
        expr: 'V_S.ABCD = 1/3 S_ABCD SH ; V_S.ABC = 1/3 S_ABC SH',
        latex: 'V_{S.ABCD} = \\frac{1}{3}\\,S_{ABCD} \\cdot SH \\qquad ; \\qquad V_{S.ABC} = \\frac{1}{3}\\,S_{\\Delta ABC} \\cdot SH'
      },
      {
        label: 'Thể tích hình chóp cụt ABCD.A′B′C′D′',
        tag: 'thetich',
        expr: 'V = OO\'/3 (S1 + S2 + sqrt(S1 S2))',
        latex: "V = \\frac{OO'}{3}\\left(S_{ABCD} + S_{A'B'C'D'} + \\sqrt{S_{ABCD} \\cdot S_{A'B'C'D'}}\\right)"
      },
      {
        label: 'Công thức tỉ số thể tích Simson (Chóp S.ABC)',
        tag: 'thetich',
        expr: 'V(S.A\'B\'C\') / V(S.ABC) = (SA\'/SA)(SB\'/SB)(SC\'/SC)',
        latex: "\\frac{V_{S.A'B'C'}}{V_{S.ABC}} = \\frac{SA'}{SA} \\cdot \\frac{SB'}{SB} \\cdot \\frac{SC'}{SC}"
      },
      {
        label: 'Tứ diện đều ABCD (6 cạnh bằng AB): S_tp, Cao, Thể tích, R',
        tag: 'thetich',
        expr: 'S_tp = AB^2 sqrt(3) ; DH = AB sqrt(6)/3 ; V = AB^3 sqrt(2)/12 ; R = AB sqrt(6)/4',
        latex: 'S_{tp} = AB^2\\sqrt{3} \\; ; \\; DH = \\frac{AB\\sqrt{6}}{3} \\; ; \\; V_{ABCD} = \\frac{AB^3\\sqrt{2}}{12} \\; ; \\; R_{\\text{cầu}} = \\frac{AB\\sqrt{6}}{4}'
      },
      {
        label: 'Mặt cầu ngoại tiếp chóp (SA ⊥ đáy / Chóp đều)',
        tag: 'hethuc',
        expr: 'R = sqrt(R_day^2 + SA^2/4) ; R_deu = SA^2 / (2 SO)',
        latex: 'SA \\perp (ABC) \\Rightarrow R = \\sqrt{R_{\\Delta ABC}^2 + \\frac{SA^2}{4}} \\quad ; \\quad \\text{Chóp đều: } R = \\frac{SA^2}{2\\,SO}'
      }
    ],
    calcFields: [
      { key: 'sday', label: 'Diện tích đáy S_ABCD', defaultVal: 24 },
      { key: 'sh', label: 'Chiều cao SH', defaultVal: 9 }
    ],
    compute: ({ sday, sh }) => {
      if (sday <= 0 || sh <= 0) return [{ label: 'Lỗi', value: 'S_ABCD và SH phải > 0' }];
      return [{ label: 'Thể tích V_S.ABCD', value: fmt((sday * sh) / 3), raw: (sday * sh) / 3 }];
    }
  },
  {
    id: 'cylinder-3d',
    name: 'Hình trụ tròn xoay (Trục OO′, bán kính OA)',
    shortName: 'Hình trụ',
    category: '3d',
    grade: 'Cấp 2 & 3',
    svgKey: 'cylinder',
    accent: '#3b82f6',
    summary: 'Chu vi đáy, diện tích đáy, S_xq, S_tp và thể tích khối trụ.',
    sheetIntro: 'Hình trụ có 2 đáy tâm O, O′, bán kính đáy OA = R, chiều cao OO′ = đường sinh AA′:',
    legend: [
      { sym: 'C_{\\text{đáy}}', desc: 'Chu vi đường tròn đáy' },
      { sym: 'S_{\\text{đáy}}', desc: 'Diện tích một mặt đáy' },
      { sym: 'S_{xq},\\; S_{tp}', desc: 'Diện tích xung quanh và toàn phần' },
      { sym: "OA,\\; OO'", desc: 'Bán kính đáy OA và chiều cao OO′' }
    ],
    formulas: [
      {
        label: 'Chu vi đáy & Diện tích một mặt đáy',
        tag: 'chuvi',
        expr: 'C_day = 2 pi OA ; S_day = pi OA^2',
        latex: 'C_{\\text{đáy}} = 2\\pi \\cdot OA \\qquad ; \\qquad S_{\\text{đáy}} = \\pi \\cdot OA^2'
      },
      {
        label: 'Diện tích xung quanh hình trụ',
        tag: 'dientich',
        expr: 'S_xq = 2 pi OA OO\'',
        latex: "S_{xq} = 2\\pi \\cdot OA \\cdot OO'"
      },
      {
        label: 'Diện tích toàn phần hình trụ',
        tag: 'dientich',
        expr: 'S_tp = 2 pi OA OO\' + 2 pi OA^2',
        latex: "S_{tp} = S_{xq} + 2S_{\\text{đáy}} = 2\\pi \\cdot OA\\,(OO' + OA)"
      },
      {
        label: 'Thể tích khối trụ',
        tag: 'thetich',
        expr: 'V = pi OA^2 OO\'',
        latex: "V = \\pi \\cdot OA^2 \\cdot OO'"
      }
    ],
    calcFields: [
      { key: 'oa', label: 'Bán kính đáy OA', defaultVal: 4 },
      { key: 'oo', label: 'Chiều cao OO′', defaultVal: 10 }
    ],
    compute: ({ oa, oo }) => {
      if (oa <= 0 || oo <= 0) return [{ label: 'Lỗi', value: 'OA và OO′ phải > 0' }];
      const c = 2 * Math.PI * oa;
      const sxq = c * oo;
      const stp = sxq + 2 * Math.PI * oa * oa;
      const v = Math.PI * oa * oa * oo;
      return [
        { label: 'Chu vi đáy C', value: fmt(c), raw: c },
        { label: 'Diện tích xung quanh S_xq', value: fmt(sxq), raw: sxq },
        { label: 'Diện tích toàn phần S_tp', value: fmt(stp), raw: stp },
        { label: 'Thể tích V', value: fmt(v), raw: v }
      ];
    }
  },
  {
    id: 'cone-frustum',
    name: 'Hình nón (Đỉnh S, đáy tâm O) & Nón cụt',
    shortName: 'Hình nón & Nón cụt',
    category: '3d',
    grade: 'Cấp 2 & 3',
    svgKey: 'cone',
    accent: '#ff4fd8',
    summary: 'Chu vi đáy, đường sinh SA, S_xq, S_tp, thể tích hình nón & hình nón cụt.',
    sheetIntro: 'Hình nón đỉnh S, tâm đáy O, điểm A thuộc đường tròn đáy: chiều cao SO, bán kính OA, đường sinh SA:',
    legend: [
      { sym: 'C_{\\text{đáy}}', desc: 'Chu vi đường tròn đáy' },
      { sym: 'OA,\\; SO,\\; SA', desc: 'Bán kính đáy, chiều cao và đường sinh' },
      { sym: 'S_{xq},\\; S_{tp}', desc: 'Diện tích xung quanh và toàn phần' },
      { sym: 'V', desc: 'Thể tích khối nón / khối nón cụt' }
    ],
    formulas: [
      {
        label: 'Chu vi đáy & Diện tích đáy hình nón',
        tag: 'chuvi',
        expr: 'C_day = 2 pi OA ; S_day = pi OA^2',
        latex: 'C_{\\text{đáy}} = 2\\pi \\cdot OA \\qquad ; \\qquad S_{\\text{đáy}} = \\pi \\cdot OA^2'
      },
      {
        label: 'Đường sinh SA (ΔSOA vuông tại O)',
        tag: 'hethuc',
        expr: 'SA = sqrt(OA^2 + SO^2)',
        latex: 'SA = \\sqrt{OA^2 + SO^2}'
      },
      {
        label: 'Diện tích xung quanh & Toàn phần hình nón',
        tag: 'dientich',
        expr: 'S_xq = pi OA SA ; S_tp = pi OA SA + pi OA^2',
        latex: 'S_{xq} = \\pi \\cdot OA \\cdot SA \\qquad ; \\qquad S_{tp} = \\pi \\cdot OA\\,(SA + OA)'
      },
      {
        label: 'Thể tích khối nón',
        tag: 'thetich',
        expr: 'V = 1/3 pi OA^2 SO',
        latex: 'V = \\frac{1}{3}\\,\\pi \\cdot OA^2 \\cdot SO'
      },
      {
        label: 'Hình nón cụt: Đường sinh AA′, S_xq & S_tp',
        tag: 'dientich',
        expr: 'AA\' = sqrt(OO\'^2 + (OA - O\'A\')^2) ; S_xq = pi (OA + O\'A\') AA\'',
        latex: "AA' = \\sqrt{OO'^2 + (OA - O'A')^2} \\quad ; \\quad S_{xq} = \\pi(OA + O'A')AA' \\quad ; \\quad S_{tp} = S_{xq} + \\pi(OA^2 + O'A'^2)"
      },
      {
        label: 'Thể tích hình nón cụt',
        tag: 'thetich',
        expr: 'V = (pi OO\' / 3)(OA^2 + O\'A\'^2 + OA O\'A\')',
        latex: "V = \\frac{\\pi \\cdot OO'}{3}\\left(OA^2 + O'A'^2 + OA \\cdot O'A'\\right)"
      }
    ],
    calcFields: [
      { key: 'oa', label: 'Bán kính đáy OA', defaultVal: 3 },
      { key: 'so', label: 'Chiều cao SO', defaultVal: 4 }
    ],
    compute: ({ oa, so }) => {
      if (oa <= 0 || so <= 0) return [{ label: 'Lỗi', value: 'OA và SO phải > 0' }];
      const sa = Math.hypot(oa, so);
      return [
        { label: 'Chu vi đáy C', value: fmt(2 * Math.PI * oa), raw: 2 * Math.PI * oa },
        { label: 'Đường sinh SA', value: fmt(sa), raw: sa },
        { label: 'Diện tích xung quanh S_xq', value: fmt(Math.PI * oa * sa), raw: Math.PI * oa * sa },
        { label: 'Diện tích toàn phần S_tp', value: fmt(Math.PI * oa * (sa + oa)), raw: Math.PI * oa * (sa + oa) },
        { label: 'Thể tích V', value: fmt((Math.PI * oa * oa * so) / 3), raw: (Math.PI * oa * oa * so) / 3 }
      ];
    }
  },
  {
    id: 'sphere-3d',
    name: 'Mặt cầu & Khối cầu (O; OA)',
    shortName: 'Mặt cầu & Khối cầu',
    category: '3d',
    grade: 'Cấp 2 & 3',
    svgKey: 'sphere',
    accent: '#38e89e',
    summary: 'Chu vi đường tròn lớn, diện tích mặt cầu, thể tích khối cầu & thiết diện.',
    sheetIntro: 'Mặt cầu tâm O, bán kính OA = R, đường kính AB = 2·OA; mặt phẳng (P) cách O một đoạn OH:',
    legend: [
      { sym: 'C_{\\text{lớn}}', desc: 'Chu vi đường tròn lớn đi qua tâm O' },
      { sym: 'S', desc: 'Diện tích mặt cầu tâm O' },
      { sym: 'V', desc: 'Thể tích khối cầu tâm O' },
      { sym: 'HA', desc: 'Bán kính đường tròn thiết diện khi cắt bởi (P)' }
    ],
    formulas: [
      {
        label: 'Chu vi đường tròn lớn (đi qua tâm O)',
        tag: 'chuvi',
        expr: 'C = 2 pi OA = pi AB',
        latex: 'C_{\\text{lớn}} = 2\\pi \\cdot OA = \\pi \\cdot AB'
      },
      {
        label: 'Diện tích mặt cầu (O; OA)',
        tag: 'dientich',
        expr: 'S = 4 pi OA^2 = pi AB^2',
        latex: 'S = 4\\pi \\cdot OA^2 = \\pi \\cdot AB^2'
      },
      {
        label: 'Thể tích khối cầu (O; OA)',
        tag: 'thetich',
        expr: 'V = 4/3 pi OA^3',
        latex: 'V = \\frac{4}{3}\\,\\pi \\cdot OA^3'
      },
      {
        label: 'Bán kính đường tròn giao tuyến HA (OH ⊥ (P))',
        tag: 'hethuc',
        expr: 'HA = sqrt(OA^2 - OH^2)',
        latex: 'HA = \\sqrt{OA^2 - OH^2}'
      }
    ],
    calcFields: [{ key: 'oa', label: 'Bán kính OA = R', defaultVal: 5 }],
    compute: ({ oa }) => {
      if (oa <= 0) return [{ label: 'Lỗi', value: 'OA phải > 0' }];
      return [
        { label: 'Chu vi đường tròn lớn', value: fmt(2 * Math.PI * oa), raw: 2 * Math.PI * oa },
        { label: 'Diện tích mặt cầu S', value: fmt(4 * Math.PI * oa * oa), raw: 4 * Math.PI * oa * oa },
        { label: 'Thể tích khối cầu V', value: fmt((4 / 3) * Math.PI * oa * oa * oa), raw: (4 / 3) * Math.PI * oa * oa * oa }
      ];
    }
  },

  // ==================== HÌNH HỌC TỌA ĐỘ OXY & OXYZ ====================
  {
    id: 'coord-oxy',
    name: 'Tọa độ mặt phẳng Oxy (ΔABC)',
    shortName: 'Tọa độ Oxy',
    category: 'coord',
    grade: 'Cấp 3',
    svgKey: 'oxy',
    accent: '#00e5ff',
    summary: 'Độ dài AB, trung điểm M, trọng tâm G, diện tích ΔABC, đường thẳng Δ & đường tròn.',
    sheetIntro: 'Trong mặt phẳng tọa độ Oxy xét các điểm A(x_A; y_A), B(x_B; y_B), C(x_C; y_C) và đường thẳng Δ:',
    legend: [
      { sym: 'AB', desc: 'Khoảng cách giữa hai điểm A và B' },
      { sym: 'M,\\; G', desc: 'Trung điểm đoạn AB và trọng tâm ΔABC' },
      { sym: 'S_{\\Delta ABC}', desc: 'Diện tích ΔABC theo tọa độ' },
      { sym: 'd(A, \\Delta)', desc: 'Khoảng cách từ điểm A đến đường thẳng Δ' }
    ],
    formulas: [
      {
        label: 'Độ dài đoạn AB & Chu vi ΔABC',
        tag: 'chuvi',
        expr: 'AB = sqrt((xB - xA)^2 + (yB - yA)^2) ; P = AB + BC + AC',
        latex: 'AB = \\sqrt{(x_B - x_A)^2 + (y_B - y_A)^2} \\qquad ; \\qquad P_{\\Delta ABC} = AB + BC + AC'
      },
      {
        label: 'Diện tích ΔABC theo tọa độ (Oxy)',
        tag: 'dientich',
        expr: 'S_ABC = 1/2 |(xB - xA)(yC - yA) - (xC - xA)(yB - yA)|',
        latex: 'S_{\\Delta ABC} = \\frac{1}{2}\\,\\left|(x_B - x_A)(y_C - y_A) - (x_C - x_A)(y_B - y_A)\\right|'
      },
      {
        label: 'Tọa độ trung điểm M của AB',
        tag: 'hethuc',
        expr: 'xM = (xA + xB)/2 ; yM = (yA + yB)/2',
        latex: 'x_M = \\frac{x_A + x_B}{2} \\qquad ; \\qquad y_M = \\frac{y_A + y_B}{2}'
      },
      {
        label: 'Tọa độ trọng tâm G của ΔABC',
        tag: 'hethuc',
        expr: 'xG = (xA + xB + xC)/3 ; yG = (yA + yB + yC)/3',
        latex: 'x_G = \\frac{x_A + x_B + x_C}{3} \\qquad ; \\qquad y_G = \\frac{y_A + y_B + y_C}{3}'
      },
      {
        label: 'Góc A của ΔABC qua tích vô hướng',
        tag: 'hethuc',
        expr: 'cosA = (AB · AC) / (|AB| |AC|)',
        latex: '\\cos\\widehat{A} = \\frac{\\overrightarrow{AB} \\cdot \\overrightarrow{AC}}{AB \\cdot AC}'
      },
      {
        label: 'Khoảng cách từ A(x_A; y_A) đến đường thẳng Δ: ax + by + c = 0',
        tag: 'hethuc',
        expr: 'd(A, Delta) = |a xA + b yA + c| / sqrt(a^2 + b^2)',
        latex: 'd(A, \\Delta) = \\frac{|a\\,x_A + b\\,y_A + c|}{\\sqrt{a^2 + b^2}}'
      },
      {
        label: 'Phương trình đường tròn tâm I(x_I; y_I), bán kính IA',
        tag: 'hethuc',
        expr: '(x - xI)^2 + (y - yI)^2 = IA^2',
        latex: '(x - x_I)^2 + (y - y_I)^2 = IA^2'
      }
    ]
  },
  {
    id: 'coord-oxyz',
    name: 'Tọa độ không gian Oxyz (ABCD)',
    shortName: 'Tọa độ Oxyz',
    category: 'coord',
    grade: 'Cấp 3',
    svgKey: 'oxyz',
    accent: '#b35cff',
    summary: 'Tích có hướng, diện tích ΔABC, thể tích tứ diện ABCD, mặt phẳng, khoảng cách & mặt cầu.',
    sheetIntro: 'Trong không gian Oxyz xét ΔABC, tứ diện ABCD, mặt phẳng (P): Ax + By + Cz + D = 0 và đường thẳng d:',
    legend: [
      { sym: '[\\overrightarrow{AB}, \\overrightarrow{AC}]', desc: 'Tích có hướng của hai vectơ AB và AC' },
      { sym: 'S_{\\Delta ABC}', desc: 'Diện tích tam giác ABC trong Oxyz' },
      { sym: 'V_{ABCD}', desc: 'Thể tích khối tứ diện ABCD' },
      { sym: '\\vec{n}_P,\\; \\vec{u}_d', desc: 'Vectơ pháp tuyến của (P) và chỉ phương của d' }
    ],
    formulas: [
      {
        label: 'Độ dài đoạn AB & Chu vi ΔABC trong Oxyz',
        tag: 'chuvi',
        expr: 'AB = sqrt((xB-xA)^2 + (yB-yA)^2 + (zB-zA)^2) ; P = AB + BC + AC',
        latex: 'AB = \\sqrt{(x_B - x_A)^2 + (y_B - y_A)^2 + (z_B - z_A)^2} \\quad ; \\quad P_{\\Delta ABC} = AB + BC + AC'
      },
      {
        label: 'Diện tích ΔABC & Thể tích tứ diện ABCD',
        tag: 'dientich',
        expr: 'S_ABC = 1/2 |[AB, AC]| ; V_ABCD = 1/6 |[AB, AC] · AD|',
        latex: 'S_{\\Delta ABC} = \\frac{1}{2}\\left|[\\overrightarrow{AB}, \\overrightarrow{AC}]\\right| \\qquad ; \\qquad V_{ABCD} = \\frac{1}{6}\\left|[\\overrightarrow{AB}, \\overrightarrow{AC}] \\cdot \\overrightarrow{AD}\\right|'
      },
      {
        label: 'Thể tích khối hộp ABCD.A′B′C′D′',
        tag: 'thetich',
        expr: 'V = |[AB, AD] · AA\'|',
        latex: "V_{ABCD.A'B'C'D'} = \\left|[\\overrightarrow{AB}, \\overrightarrow{AD}] \\cdot \\overrightarrow{AA'}\\right|"
      },
      {
        label: 'Khoảng cách từ M(x_M; y_M; z_M) đến mặt phẳng (P)',
        tag: 'hethuc',
        expr: 'd(M, (P)) = |AxM + ByM + CzM + D| / sqrt(A^2 + B^2 + C^2)',
        latex: 'd\\big(M, (P)\\big) = \\frac{|A\\,x_M + B\\,y_M + C\\,z_M + D|}{\\sqrt{A^2 + B^2 + C^2}}'
      },
      {
        label: 'Khoảng cách từ M đến đường thẳng d (qua A) & 2 đường chéo nhau',
        tag: 'hethuc',
        expr: 'd(M, d) = |[AM, ud]| / |ud| ; d(d1, d2) = |[u1, u2] · AB| / |[u1, u2]|',
        latex: 'd(M, d) = \\frac{\\left|[\\overrightarrow{AM}, \\vec{u}_d]\\right|}{|\\vec{u}_d|} \\qquad ; \\qquad d(d_1, d_2) = \\frac{\\left|[\\vec{u}_1, \\vec{u}_2] \\cdot \\overrightarrow{AB}\\right|}{\\left|[\\vec{u}_1, \\vec{u}_2]\\right|}'
      },
      {
        label: 'Phương trình mặt cầu tâm I(x_I; y_I; z_I), bán kính R',
        tag: 'hethuc',
        expr: '(x-xI)^2 + (y-yI)^2 + (z-zI)^2 = R^2',
        latex: '(x - x_I)^2 + (y - y_I)^2 + (z - z_I)^2 = R^2'
      },
      {
        label: 'Góc giữa đường thẳng d và mặt phẳng (P)',
        tag: 'hethuc',
        expr: 'sin(d, (P)) = |ud · nP| / (|ud| |nP|)',
        latex: '\\sin\\big(d, (P)\\big) = \\frac{|\\vec{u}_d \\cdot \\vec{n}_P|}{|\\vec{u}_d| \\cdot |\\vec{n}_P|}'
      }
    ]
  }
];

export const MATH_LINES: MathLineItem[] = [
  // ==================== CÁC ĐƯỜNG TRONG TAM GIÁC ABC ====================
  {
    id: 'line-median',
    name: 'Đường trung tuyến AM & Trọng tâm G (ΔABC)',
    category: 'triangle',
    grade: 'Cấp 2 & 3',
    svgKey: 'median',
    accent: '#00e5ff',
    definition: 'Đoạn thẳng AM nối đỉnh A của ΔABC với trung điểm M của cạnh đối diện BC.',
    properties: [
      'Ba đường trung tuyến AM, BN, CP của ΔABC đồng quy tại một điểm gọi là trọng tâm G.',
      'Trọng tâm G chia mỗi đường trung tuyến theo tỉ lệ 2/3 tính từ đỉnh: GA = (2/3)·AM, GM = (1/3)·AM, GA = 2·GM.',
      'Đường trung tuyến AM chia ΔABC thành hai tam giác ΔABM và ΔACM có diện tích bằng nhau (S_ABM = S_ACM = ½·S_ABC).',
      'Trong ΔABC vuông tại A, đường trung tuyến AM ứng với cạnh huyền BC bằng nửa cạnh huyền: AM = BC / 2 = MB = MC.',
      'Tính chất vectơ (Lớp 10): vectơ GA + GB + GC = 0 và vectơ OA + OB + OC = 3·OG với mọi điểm O.'
    ],
    keyFormulas: [
      {
        label: 'Độ dài trung tuyến AM của ΔABC',
        expr: 'AM^2 = (2AB^2 + 2AC^2 - BC^2) / 4',
        latex: 'AM^2 = \\frac{2AB^2 + 2AC^2 - BC^2}{4} \\iff AM = \\frac{\\sqrt{2AB^2 + 2AC^2 - BC^2}}{2}'
      },
      {
        label: 'Tỉ lệ trọng tâm G & Tọa độ trọng tâm ΔABC',
        expr: 'GA = 2/3 AM ; xG = (xA + xB + xC)/3',
        latex: 'GA = \\frac{2}{3}AM \\qquad ; \\qquad x_G = \\frac{x_A + x_B + x_C}{3},\\; y_G = \\frac{y_A + y_B + y_C}{3}'
      }
    ]
  },
  {
    id: 'line-bisector',
    name: 'Đường phân giác AD & Tâm nội tiếp I (ΔABC)',
    category: 'triangle',
    grade: 'Cấp 2 & 3',
    svgKey: 'bisector',
    accent: '#ff4fd8',
    definition: 'Tia/đoạn AD xuất phát từ đỉnh A chia góc BAC thành hai góc bằng nhau (góc BAD = góc CAD); AE là phân giác ngoài tại A.',
    properties: [
      'Mọi điểm nằm trên tia phân giác của góc BAC đều cách đều hai cạnh AB và AC (và ngược lại).',
      'Ba đường phân giác trong của ΔABC đồng quy tại tâm I của đường tròn nội tiếp ΔABC (I cách đều 3 cạnh AB, BC, AC một khoảng r).',
      'Định lý đường phân giác (Lớp 8): Phân giác trong AD (D ∈ BC) và phân giác ngoài AE (E ∈ BC) chia cạnh BC theo tỉ lệ hai cạnh kề: DB / DC = EB / EC = AB / AC.',
      'Đường phân giác trong AD và phân giác ngoài AE tại cùng đỉnh A luôn vuông góc nhau (AD ⊥ AE).',
      'Hai phân giác ngoài tại B, C và phân giác trong tại A đồng quy tại tâm đường tròn bàng tiếp góc A.'
    ],
    keyFormulas: [
      {
        label: 'Định lý tỉ lệ đường phân giác trong AD & ngoài AE',
        expr: 'DB/DC = EB/EC = AB/AC',
        latex: '\\frac{DB}{DC} = \\frac{EB}{EC} = \\frac{AB}{AC}'
      },
      {
        label: 'Độ dài phân giác trong AD của ΔABC',
        expr: 'AD = 2 AB AC cos(A/2) / (AB + AC)',
        latex: 'AD = \\frac{2\\,AB \\cdot AC \\cdot \\cos\\frac{\\widehat{A}}{2}}{AB + AC}'
      }
    ]
  },
  {
    id: 'line-perp-bisector',
    name: 'Đường trung trực & Tâm ngoại tiếp O (ΔABC)',
    category: 'triangle',
    grade: 'Cấp 2 & 3',
    svgKey: 'perp-bisector',
    accent: '#ffd43b',
    definition: 'Đường thẳng vuông góc với cạnh BC tại trung điểm M của BC (tương tự với cạnh AB, AC).',
    properties: [
      'Mọi điểm P nằm trên đường trung trực của đoạn BC đều cách đều hai đầu mút B và C (PB = PC).',
      'Ba đường trung trực của ΔABC đồng quy tại tâm O của đường tròn ngoại tiếp ΔABC (OA = OB = OC = R).',
      'ΔABC nhọn: O nằm trong tam giác; ΔABC vuông tại A: O là trung điểm cạnh huyền BC; ΔABC tù: O nằm ngoài tam giác.',
      'Trong không gian (Lớp 11): Mặt phẳng trung trực của đoạn AB là tập hợp mọi điểm M thỏa mãn MA = MB.'
    ],
    keyFormulas: [
      {
        label: 'Tính chất tâm đường tròn ngoại tiếp O',
        expr: 'OA = OB = OC = R',
        latex: 'OA = OB = OC = R = \\frac{AB \\cdot BC \\cdot AC}{4\\,S_{\\Delta ABC}}'
      }
    ]
  },
  {
    id: 'line-altitude',
    name: 'Đường cao AH & Trực tâm H (ΔABC)',
    category: 'triangle',
    grade: 'Cấp 2 & 3',
    svgKey: 'altitude',
    accent: '#ff3b6b',
    definition: 'Đoạn vuông góc AH hạ từ đỉnh A xuống đường thẳng chứa cạnh đối diện BC (AH ⊥ BC).',
    properties: [
      'Ba đường cao AH, BK, CI của ΔABC đồng quy tại một điểm gọi là trực tâm H.',
      'ΔABC nhọn: H nằm trong ΔABC; ΔABC vuông tại A: H trùng đỉnh A; ΔABC tù: H nằm ngoài ΔABC.',
      'Trong ΔABC cân tại A, đường cao AH đồng thời là đường trung tuyến, đường phân giác và đường trung trực của BC.',
      'Trong ΔABC đều, bốn tâm O, G, H, I trùng nhau thành một điểm duy nhất.',
      'Đường thẳng Ơle (Euler): Trong ΔABC không đều, ba điểm O, G, H thẳng hàng và GH = 2·GO.'
    ],
    keyFormulas: [
      {
        label: 'Hệ thức 3 đường cao AH, BK, CI của ΔABC',
        expr: 'BC · AH = AC · BK = AB · CI = 2 S_ABC',
        latex: 'BC \\cdot AH = AC \\cdot BK = AB \\cdot CI = 2\\,S_{\\Delta ABC}'
      },
      {
        label: 'Hệ thức đường thẳng Ơle (M là trung điểm BC)',
        expr: 'vecto AH = 2 OM ; vecto HG = 2 GO',
        latex: '\\overrightarrow{AH} = 2\\,\\overrightarrow{OM} \\qquad ; \\qquad \\overrightarrow{HG} = 2\\,\\overrightarrow{GO}'
      }
    ]
  },
  {
    id: 'line-midsegment',
    name: 'Đường trung bình MN (ΔABC & Hình thang ABCD)',
    category: 'triangle',
    grade: 'Cấp 2',
    svgKey: 'midsegment',
    accent: '#38e89e',
    definition: 'Đoạn MN nối trung điểm M của AB với trung điểm N của AC (trong ΔABC), hoặc nối trung điểm 2 cạnh bên AD, BC (trong hình thang ABCD).',
    properties: [
      'Trong ΔABC: Đường trung bình MN song song với cạnh đáy BC và bằng nửa BC (MN // BC và MN = BC / 2).',
      'Đường thẳng đi qua trung điểm M của AB và song song BC thì đi qua trung điểm N của AC.',
      'Trong hình thang ABCD (AB // CD): Đường trung bình MN song song hai đáy và bằng nửa tổng hai đáy.',
      'Ba đường trung bình chia ΔABC thành 4 tam giác nhỏ bằng nhau, mỗi tam giác có diện tích bằng ¼·S_ABC.'
    ],
    keyFormulas: [
      {
        label: 'Đường trung bình trong ΔABC',
        expr: 'MN // BC ; MN = BC / 2',
        latex: 'MN \\parallel BC \\qquad ; \\qquad MN = \\frac{BC}{2}'
      },
      {
        label: 'Đường trung bình trong Hình thang ABCD (AB // CD)',
        expr: 'MN // AB // CD ; MN = (AB + CD) / 2',
        latex: 'MN \\parallel AB \\parallel CD \\qquad ; \\qquad MN = \\frac{AB + CD}{2}'
      }
    ]
  },

  // ==================== QUAN HỆ GIỮA CÁC ĐƯỜNG THẲNG ====================
  {
    id: 'line-parallel',
    name: 'Đường thẳng song song & Định lý Talet (ΔABC)',
    category: 'relation',
    grade: 'Cấp 2 & 3',
    svgKey: 'parallel',
    accent: '#00e5ff',
    definition: 'Hai đường thẳng đồng phẳng không có điểm chung (ký hiệu AB // CD hoặc MN // BC).',
    properties: [
      'Tiên đề Ơclit: Qua một điểm A ngoài đường thẳng d, chỉ có duy nhất một đường thẳng đi qua A và song song với d.',
      'Khi đường thẳng cắt 2 đường song song: các góc so le trong bằng nhau, góc đồng vị bằng nhau, góc trong cùng phía bù nhau (tổng 180°).',
      'Định lý Talet trong ΔABC: Nếu MN // BC (M ∈ AB, N ∈ AC) thì các đoạn tương ứng tỉ lệ.',
      'Định lý Talet đảo: Nếu AM/MB = AN/NC (M ∈ AB, N ∈ AC) thì suy ra MN // BC.',
      'Trong không gian (Lớp 11): Hai đường cùng song song đường thứ 3 thì song song nhau; giao tuyến 3 mặt phẳng đôi một cắt nhau hoặc song song hoặc đồng quy.'
    ],
    keyFormulas: [
      {
        label: 'Tỉ lệ Định lý Talet (MN // BC trong ΔABC)',
        expr: 'AM/AB = AN/AC = MN/BC ; AM/MB = AN/NC',
        latex: '\\frac{AM}{AB} = \\frac{AN}{AC} = \\frac{MN}{BC} \\qquad ; \\qquad \\frac{AM}{MB} = \\frac{AN}{NC}'
      }
    ]
  },
  {
    id: 'line-perpendicular',
    name: 'Đường vuông góc & Định lý 3 đường vuông góc',
    category: 'relation',
    grade: 'Cấp 2 & 3',
    svgKey: 'perpendicular',
    accent: '#38e89e',
    definition: 'Hai đường thẳng cắt nhau tạo góc 90°, hoặc đường thẳng SA vuông góc với mọi đường thẳng nằm trong mặt phẳng (ABC).',
    properties: [
      'Trong mặt phẳng: Hai đường thẳng cùng vuông góc đường thẳng thứ ba thì song song với nhau (AB ⊥ d, CD ⊥ d ⇒ AB // CD).',
      'Dấu hiệu SA ⊥ (ABC) (Lớp 11): SA vuông góc với hai đường thẳng cắt nhau AB và AC nằm trong (ABC).',
      'Nếu SA ⊥ (ABC) thì SA vuông góc với mọi đường thẳng nằm trong (ABC) (như SA ⊥ BC).',
      'Định lý ba đường vuông góc: Cho SH ⊥ (ABC) và đường thẳng d ⊂ (ABC). Khi đó d ⊥ SA ⇔ d ⊥ HA.',
      'Hai mặt phẳng (P) ⊥ (Q): Đường thẳng nằm trong (P) và vuông góc giao tuyến của (P), (Q) thì vuông góc với (Q).'
    ],
    keyFormulas: [
      {
        label: 'Định lý 3 đường vuông góc (SH ⊥ (ABC), d ⊂ (ABC))',
        expr: 'd vuông SA <=> d vuông HA',
        latex: 'd \\perp SA \\iff d \\perp HA'
      }
    ]
  },
  {
    id: 'line-skew',
    name: 'Hai đường thẳng chéo nhau (Không gian)',
    category: 'relation',
    grade: 'Cấp 3',
    svgKey: 'skew',
    accent: '#ff4fd8',
    definition: 'Hai đường thẳng (ví dụ SA và BC trong tứ diện S.ABC) không đồng phẳng và không có điểm chung.',
    properties: [
      'Luôn tồn tại duy nhất một đoạn vuông góc chung MN cắt và vuông góc với cả hai đường chéo nhau (MN ⊥ d₁ và MN ⊥ d₂).',
      'Độ dài đoạn vuông góc chung MN chính là khoảng cách ngắn nhất giữa hai đường thẳng chéo nhau d₁, d₂.',
      'Khoảng cách d(d₁, d₂) bằng khoảng cách từ d₁ đến mặt phẳng (P) chứa d₂ và song song với d₁.',
      'Góc giữa 2 đường thẳng chéo nhau (0° ≤ φ ≤ 90°) bằng góc giữa 2 đường thẳng cắt nhau lần lượt song song với chúng.'
    ],
    keyFormulas: [
      {
        label: 'Khoảng cách 2 đường thẳng chéo nhau (Oxyz)',
        expr: 'd(d1, d2) = MN = |[u1, u2] · AB| / |[u1, u2]|',
        latex: 'd(d_1, d_2) = MN = \\frac{\\left|[\\vec{u}_1, \\vec{u}_2] \\cdot \\overrightarrow{AB}\\right|}{\\left|[\\vec{u}_1, \\vec{u}_2]\\right|}'
      }
    ]
  },

  // ==================== ĐƯỜNG TRÒN & TIẾP TUYẾN ====================
  {
    id: 'line-chord-diameter',
    name: 'Đường kính CD, Dây cung AB & Góc với (O; OA)',
    category: 'circle',
    grade: 'Cấp 2',
    svgKey: 'chord',
    accent: '#ffd43b',
    definition: 'Dây cung AB nối 2 điểm A, B trên đường tròn (O; OA); đường kính CD là dây cung đi qua tâm O.',
    properties: [
      'Trong các dây của đường tròn (O; OA), đường kính là dây lớn nhất: AB ≤ CD = 2·OA.',
      'Đường kính CD vuông góc với dây AB tại H thì H là trung điểm của dây AB (HA = HB) và đi qua trung điểm cung AB.',
      'Đường kính CD đi qua trung điểm H của dây AB (không qua tâm) thì vuông góc với dây AB (CD ⊥ AB).',
      'Hai dây bằng nhau khi và chỉ khi cách đều tâm O (AB = EF ⇔ OH = OK); dây lớn hơn thì gần tâm hơn.',
      'Góc nội tiếp ACB bằng nửa góc ở tâm AOB cùng chắn cung AB; góc nội tiếp chắn nửa đường tròn (đường kính AB) bằng 90°.'
    ],
    keyFormulas: [
      {
        label: 'Liên hệ bán kính OA, dây AB & khoảng cách OH',
        expr: 'OH^2 + (AB/2)^2 = OA^2',
        latex: 'OH^2 + \\left(\\frac{AB}{2}\\right)^2 = OA^2 \\iff AB = 2\\sqrt{OA^2 - OH^2}'
      }
    ]
  },
  {
    id: 'line-tangent',
    name: 'Tiếp tuyến MA, MB & Cát tuyến MCD của (O; OA)',
    category: 'circle',
    grade: 'Cấp 2 & 3',
    svgKey: 'tangent',
    accent: '#ff8c32',
    definition: 'Tiếp tuyến MA có đúng 1 điểm chung A với đường tròn (O; OA); cát tuyến MCD cắt đường tròn tại 2 điểm C, D.',
    properties: [
      'Tiếp tuyến MA luôn vuông góc với bán kính OA tại tiếp điểm A (MA ⊥ OA và d(O, MA) = OA).',
      'Tính chất 2 tiếp tuyến MA, MB cắt nhau tại M: MA = MB; MO là phân giác góc AMB; OM là phân giác góc AOB và OM ⊥ AB tại trung điểm AB.',
      'Góc tạo bởi tia tiếp tuyến MA và dây cung AB bằng nửa số đo cung AB (bằng góc nội tiếp ACB chắn cung AB).',
      'Phương tích điểm M ngoài (O): Với tiếp tuyến MA và cát tuyến MCD, luôn có MA² = MC · MD = MO² − OA².'
    ],
    keyFormulas: [
      {
        label: 'Phương tích (Tiếp tuyến MA & Cát tuyến MCD)',
        expr: 'MA^2 = MC · MD = MO^2 - OA^2',
        latex: 'MA^2 = MC \\cdot MD = MO^2 - OA^2'
      },
      {
        label: 'Điều kiện tiếp xúc tại A',
        expr: 'MA vuông OA <=> d(O, MA) = OA',
        latex: 'MA \\perp OA \\iff d(O, MA) = OA'
      }
    ]
  },

  // ==================== BA ĐƯỜNG CONIC & TIỆM CẬN ====================
  {
    id: 'line-ellipse',
    name: 'Đường Elip (E)',
    category: 'conic',
    grade: 'Cấp 3',
    svgKey: 'ellipse',
    accent: '#00e5ff',
    definition: 'Tập hợp các điểm M trong mặt phẳng sao cho tổng khoảng cách đến 2 tiêu điểm F₁, F₂ bằng hằng số: MF₁ + MF₂ = 2a > F₁F₂.',
    properties: [
      'Phương trình chính tắc: x²/a² + y²/b² = 1 với a > b > 0 và c² = a² − b².',
      'Hai tiêu điểm F₁(−c; 0), F₂(c; 0); tiêu cự F₁F₂ = 2c.',
      'Độ dài trục lớn A₁A₂ = 2a; độ dài trục nhỏ B₁B₂ = 2b; hình chữ nhật cơ sở kích thước A₁A₂ × B₁B₂.',
      'Bán kính qua tiêu: MF₁ = a + (c/a)x ; MF₂ = a − (c/a)x và luôn có MF₁ + MF₂ = 2a.',
      'Tâm sai e = c/a (0 < e < 1); có trục đối xứng Ox, Oy và tâm đối xứng O(0; 0).'
    ],
    keyFormulas: [
      {
        label: 'Phương trình chính tắc Elip (E)',
        expr: 'x^2/a^2 + y^2/b^2 = 1',
        latex: '\\frac{x^2}{a^2} + \\frac{y^2}{b^2} = 1 \\qquad (MF_1 + MF_2 = 2a,\\; c = \\sqrt{a^2 - b^2})'
      },
      {
        label: 'Diện tích Elip',
        expr: 'S = pi · OA1 · OB1 = pi · a · b',
        latex: 'S_{(E)} = \\pi \\cdot OA_1 \\cdot OB_1 = \\pi a b'
      }
    ]
  },
  {
    id: 'line-hyperbola',
    name: 'Đường Hypebol (H)',
    category: 'conic',
    grade: 'Cấp 3',
    svgKey: 'hyperbola',
    accent: '#ff4fd8',
    definition: 'Tập hợp các điểm M sao cho giá trị tuyệt đối hiệu khoảng cách tới 2 tiêu điểm bằng hằng số: |MF₁ − MF₂| = 2a < F₁F₂.',
    properties: [
      'Phương trình chính tắc: x²/a² − y²/b² = 1 với a > 0, b > 0 và c² = a² + b².',
      'Hai tiêu điểm F₁(−c; 0), F₂(c; 0); hai đỉnh A₁(−a; 0), A₂(a; 0); trục thực A₁A₂ = 2a, trục ảo B₁B₂ = 2b.',
      'Có hai đường tiệm cận là y = (b/a)x và y = −(b/a)x đi qua gốc tọa độ O.',
      'Tâm sai e = c/a > 1; đồ thị gồm hai nhánh đối xứng nhau qua trục Ox, Oy và gốc O.'
    ],
    keyFormulas: [
      {
        label: 'Phương trình chính tắc & Đường tiệm cận (H)',
        expr: 'x^2/a^2 - y^2/b^2 = 1 ; y = +- (b/a)x',
        latex: '\\frac{x^2}{a^2} - \\frac{y^2}{b^2} = 1 \\qquad ; \\qquad y = \\pm\\frac{b}{a}x \\qquad (c = \\sqrt{a^2 + b^2})'
      }
    ]
  },
  {
    id: 'line-parabola',
    name: 'Đường Parabol (P)',
    category: 'conic',
    grade: 'Cấp 2 & 3',
    svgKey: 'parabola',
    accent: '#38e89e',
    definition: 'Tập hợp các điểm M cách đều tiêu điểm F cố định và đường chuẩn Δ cố định: MF = d(M, Δ).',
    properties: [
      'Dạng hàm bậc 2 (Lớp 9–10): y = ax² + bx + c (a ≠ 0) có đỉnh I(−b/2a ; −Δ/4a) và trục đối xứng x = −b/2a.',
      'Nếu a > 0 bề lõm quay lên trên (có GTNN tại đỉnh I); nếu a < 0 bề lõm quay xuống dưới (có GTLN tại đỉnh I).',
      'Dạng chính tắc (Lớp 10): y² = 2px (p > 0) có tiêu điểm F(p/2; 0), đường chuẩn Δ: x = −p/2, trục đối xứng Ox.',
      'Mọi điểm M(x; y) thuộc Parabol chính tắc đều thỏa mãn MF = d(M, Δ) = x + p/2.'
    ],
    keyFormulas: [
      {
        label: 'Đỉnh I của Parabol bậc 2 (y = ax² + bx + c)',
        expr: 'I(-b/2a ; -Delta/4a)',
        latex: 'I\\left(-\\frac{b}{2a}\\,;\\,-\\frac{\\Delta}{4a}\\right) \\qquad (\\Delta = b^2 - 4ac)'
      },
      {
        label: 'Parabol chính tắc',
        expr: 'y^2 = 2px ; F(p/2; 0) ; Delta: x = -p/2',
        latex: 'y^2 = 2px \\quad ; \\quad F\\left(\\frac{p}{2}; 0\\right) \\quad ; \\quad \\Delta: x = -\\frac{p}{2}'
      }
    ]
  },
  {
    id: 'line-asymptote',
    name: 'Đường tiệm cận của đồ thị hàm số',
    category: 'conic',
    grade: 'Cấp 3',
    svgKey: 'asymptote',
    accent: '#b35cff',
    definition: 'Đường thẳng mà khoảng cách từ điểm M(x; f(x)) trên đồ thị đến nó tiến tới 0 khi M chạy ra vô cực (Lớp 12).',
    properties: [
      'Tiệm cận đứng x = x₀: Khi ít nhất một giới hạn một bên tiến tới ±∞ khi x → x₀.',
      'Tiệm cận ngang y = y₀: Khi giới hạn của f(x) tiến tới y₀ khi x → +∞ hoặc x → −∞ (tối đa 2 tiệm cận ngang).',
      'Tiệm cận xiên y = ax + b (a ≠ 0): Khi lim [f(x) − (ax + b)] = 0 khi x → ±∞.',
      'Hàm phân thức y = (ax + b)/(cx + d) có TCĐ x = −d/c và TCN y = a/c; tâm đối xứng I(−d/c ; a/c).'
    ],
    keyFormulas: [
      {
        label: 'Hệ số tiệm cận xiên y = ax + b',
        expr: 'a = lim f(x)/x ; b = lim (f(x) - ax)',
        latex: 'a = \\lim_{x \\to \\pm\\infty}\\frac{f(x)}{x} \\qquad ; \\qquad b = \\lim_{x \\to \\pm\\infty}\\big[f(x) - ax\\big]'
      },
      {
        label: 'Tiệm cận hàm phân thức bậc 1/1',
        expr: 'x = -d/c ; y = a/c',
        latex: 'y = \\frac{ax + b}{cx + d} \\implies \\text{TCĐ: } x = -\\frac{d}{c} \\; ; \\; \\text{TCN: } y = \\frac{a}{c}'
      }
    ]
  }
];

export const UNIT_CATEGORIES: UnitCategory[] = [
  {
    id: 'length',
    name: 'Độ dài',
    baseHint: 'Đơn vị chuẩn SI: mét (m)',
    ladderNote: 'Thang hệ mét liền kề gấp/kém nhau 10 lần: km → hm → dam → m → dm → cm → mm.',
    units: [
      { id: 'km', symbol: 'km', name: 'Kilômét', toBase: 1000 },
      { id: 'hm', symbol: 'hm', name: 'Héctômét', toBase: 100 },
      { id: 'dam', symbol: 'dam', name: 'Đềcamét', toBase: 10 },
      { id: 'm', symbol: 'm', name: 'Mét', toBase: 1 },
      { id: 'dm', symbol: 'dm', name: 'Đềximét', toBase: 0.1 },
      { id: 'cm', symbol: 'cm', name: 'Xăngtimét', toBase: 0.01 },
      { id: 'mm', symbol: 'mm', name: 'Milimét', toBase: 0.001 },
      { id: 'um', symbol: 'µm', name: 'Micrômét', toBase: 1e-6 },
      { id: 'nm', symbol: 'nm', name: 'Nanômét', toBase: 1e-9 },
      { id: 'in', symbol: 'inch', name: 'Inch (Anh/Mỹ)', toBase: 0.0254 },
      { id: 'ft', symbol: 'ft', name: 'Foot', toBase: 0.3048 },
      { id: 'mi', symbol: 'mi', name: 'Dặm (Mile)', toBase: 1609.344 }
    ]
  },
  {
    id: 'area',
    name: 'Diện tích',
    baseHint: 'Đơn vị chuẩn SI: mét vuông (m²)',
    ladderNote: 'Thang diện tích liền kề gấp/kém nhau 100 lần (10²): 1 km² = 100 ha = 10⁶ m² ; 1 ha = 10 000 m².',
    units: [
      { id: 'km2', symbol: 'km²', name: 'Kilômét vuông', toBase: 1e6 },
      { id: 'ha', symbol: 'ha (hm²)', name: 'Héc-ta', toBase: 1e4 },
      { id: 'a', symbol: 'a (dam²)', name: 'A (Đềcamét vuông)', toBase: 100 },
      { id: 'm2', symbol: 'm²', name: 'Mét vuông', toBase: 1 },
      { id: 'dm2', symbol: 'dm²', name: 'Đềximét vuông', toBase: 0.01 },
      { id: 'cm2', symbol: 'cm²', name: 'Xăngtimét vuông', toBase: 1e-4 },
      { id: 'mm2', symbol: 'mm²', name: 'Milimét vuông', toBase: 1e-6 }
    ]
  },
  {
    id: 'volume',
    name: 'Thể tích & Dung tích',
    baseHint: 'Đơn vị chuẩn SI: mét khối (m³) · 1 dm³ = 1 lít · 1 cm³ = 1 ml',
    ladderNote: 'Thang thể tích liền kề gấp/kém nhau 1 000 lần (10³): 1 m³ = 1 000 dm³ (lít) = 1 000 000 cm³ (ml).',
    units: [
      { id: 'km3', symbol: 'km³', name: 'Kilômét khối', toBase: 1e9 },
      { id: 'm3', symbol: 'm³', name: 'Mét khối', toBase: 1 },
      { id: 'hl', symbol: 'hl', name: 'Héctôlít', toBase: 0.1 },
      { id: 'dm3', symbol: 'dm³ (lít)', name: 'Đềximét khối / Lít', toBase: 1e-3 },
      { id: 'dl', symbol: 'dl', name: 'Đềxilít', toBase: 1e-4 },
      { id: 'cm3', symbol: 'cm³ (ml)', name: 'Xăngtimét khối / Mililít', toBase: 1e-6 },
      { id: 'mm3', symbol: 'mm³', name: 'Milimét khối', toBase: 1e-9 }
    ]
  },
  {
    id: 'angle',
    name: 'Góc (Lượng giác)',
    baseHint: '180° = π rad · 1° = 60′ = 3 600″',
    ladderNote: 'Đổi độ → radian: α(rad) = n° · π/180. Đổi radian → độ: n° = α(rad) · 180/π.',
    units: [
      { id: 'deg', symbol: '°', name: 'Độ (Degree)', toBase: 1 },
      { id: 'rad', symbol: 'rad', name: 'Radian', toBase: 180 / Math.PI },
      { id: 'arcmin', symbol: '′', name: 'Phút góc', toBase: 1 / 60 },
      { id: 'arcsec', symbol: '″', name: 'Giây góc', toBase: 1 / 3600 },
      { id: 'grad', symbol: 'gon', name: 'Grad (400 gon = 360°)', toBase: 0.9 },
      { id: 'turn', symbol: 'vòng', name: 'Vòng tròn đầy đủ', toBase: 360 }
    ]
  },
  {
    id: 'mass',
    name: 'Khối lượng',
    baseHint: 'Đơn vị chuẩn SI: kilôgam (kg)',
    ladderNote: '1 tấn = 10 tạ = 100 yến = 1 000 kg ; 1 kg = 10 hg (lạng) = 1 000 g = 10⁶ mg.',
    units: [
      { id: 'tan', symbol: 'tấn', name: 'Tấn', toBase: 1000 },
      { id: 'ta', symbol: 'tạ', name: 'Tạ', toBase: 100 },
      { id: 'yen', symbol: 'yến', name: 'Yến', toBase: 10 },
      { id: 'kg', symbol: 'kg', name: 'Kilôgam', toBase: 1 },
      { id: 'hg', symbol: 'hg (lạng)', name: 'Héctôgam / Lạng', toBase: 0.1 },
      { id: 'dag', symbol: 'dag', name: 'Đềcagam', toBase: 0.01 },
      { id: 'g', symbol: 'g', name: 'Gam', toBase: 0.001 },
      { id: 'mg', symbol: 'mg', name: 'Miligam', toBase: 1e-6 },
      { id: 'lb', symbol: 'lb', name: 'Pound', toBase: 0.45359237 }
    ]
  },
  {
    id: 'time',
    name: 'Thời gian',
    baseHint: 'Đơn vị chuẩn SI: giây (s)',
    ladderNote: '1 giờ = 60 phút = 3 600 giây ; 1 ngày = 24 giờ = 86 400 giây ; 1 tuần = 7 ngày.',
    units: [
      { id: 'yr', symbol: 'năm', name: 'Năm thường (365 ngày)', toBase: 31536000 },
      { id: 'wk', symbol: 'tuần', name: 'Tuần', toBase: 604800 },
      { id: 'day', symbol: 'ngày', name: 'Ngày', toBase: 86400 },
      { id: 'hr', symbol: 'giờ (h)', name: 'Giờ', toBase: 3600 },
      { id: 'min', symbol: 'phút', name: 'Phút', toBase: 60 },
      { id: 's', symbol: 's', name: 'Giây', toBase: 1 },
      { id: 'ms', symbol: 'ms', name: 'Mili giây', toBase: 0.001 }
    ]
  },
  {
    id: 'speed',
    name: 'Vận tốc',
    baseHint: 'Đơn vị chuẩn SI: m/s · 1 m/s = 3,6 km/h',
    ladderNote: 'Đổi km/h → m/s: chia cho 3,6. Đổi m/s → km/h: nhân với 3,6.',
    units: [
      { id: 'ms', symbol: 'm/s', name: 'Mét trên giây', toBase: 1 },
      { id: 'kmh', symbol: 'km/h', name: 'Kilômét trên giờ', toBase: 1 / 3.6 },
      { id: 'cms', symbol: 'cm/s', name: 'Xăngtimét trên giây', toBase: 0.01 },
      { id: 'mph', symbol: 'mph', name: 'Dặm trên giờ', toBase: 0.44704 },
      { id: 'knot', symbol: 'hải lý/h', name: 'Hải lý trên giờ (Knot)', toBase: 1852 / 3600 }
    ]
  }
];

export const SPECIAL_ANGLES = [
  { deg: '0°', rad: '0', sin: '0', cos: '1', tan: '0' },
  { deg: '30°', rad: '\\frac{\\pi}{6}', sin: '\\frac{1}{2}', cos: '\\frac{\\sqrt{3}}{2}', tan: '\\frac{\\sqrt{3}}{3}' },
  { deg: '45°', rad: '\\frac{\\pi}{4}', sin: '\\frac{\\sqrt{2}}{2}', cos: '\\frac{\\sqrt{2}}{2}', tan: '1' },
  { deg: '60°', rad: '\\frac{\\pi}{3}', sin: '\\frac{\\sqrt{3}}{2}', cos: '\\frac{1}{2}', tan: '\\sqrt{3}' },
  { deg: '90°', rad: '\\frac{\\pi}{2}', sin: '1', cos: '0', tan: '\\text{—}' },
  { deg: '120°', rad: '\\frac{2\\pi}{3}', sin: '\\frac{\\sqrt{3}}{2}', cos: '-\\frac{1}{2}', tan: '-\\sqrt{3}' },
  { deg: '180°', rad: '\\pi', sin: '0', cos: '-1', tan: '0' },
  { deg: '360°', rad: '2\\pi', sin: '0', cos: '1', tan: '0' }
];
