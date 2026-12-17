export type PhysicsCategory = 'mechanics' | 'thermo' | 'electro' | 'wave-optics' | 'modern';
export type LawCategory = 'mechanics' | 'thermo' | 'electro' | 'optics-modern';
export type PhysicsTag = 'coban' | 'nangluong' | 'dinhluat' | 'hethuc';

export interface PhysicsFormulaItem {
  label: string;
  expr: string;
  latex: string;
  tag?: PhysicsTag;
  note?: string;
}

export interface PhysicsLegendItem {
  sym: string;
  desc: string;
}

export interface PhysicsTopic {
  id: string;
  name: string;
  shortName: string;
  category: PhysicsCategory;
  grade: 'Cấp 2' | 'Cấp 3' | 'Cấp 2 & 3';
  svgKey: string;
  accent: string;
  summary: string;
  sheetIntro: string;
  legend: PhysicsLegendItem[];
  formulas: PhysicsFormulaItem[];
}

export interface PhysicsLawItem {
  id: string;
  name: string;
  category: LawCategory;
  grade: 'Cấp 2' | 'Cấp 3' | 'Cấp 2 & 3';
  svgKey: string;
  accent: string;
  statement: string;
  conditions: string[];
  formulas: PhysicsFormulaItem[];
}

export interface PhysicsConstantItem {
  name: string;
  symLatex: string;
  valLatex: string;
  unit: string;
  note: string;
}

export interface PhysicsUnitDef {
  id: string;
  symbol: string;
  name: string;
  toBase: number;
}

export interface PhysicsUnitCategory {
  id: string;
  name: string;
  baseHint: string;
  ladderNote: string;
  isTemp?: boolean;
  units: PhysicsUnitDef[];
}

export const PHYSICS_TOPICS: PhysicsTopic[] = [
  // ==================== CƠ HỌC ====================
  {
    id: 'kinematics',
    name: 'Chuyển động thẳng đều, Biến đổi đều & Rơi tự do',
    shortName: 'Động học chất điểm',
    category: 'mechanics',
    grade: 'Cấp 2 & 3',
    svgKey: 'kinematics',
    accent: '#00e5ff',
    summary: 'Vận tốc, gia tốc, quãng đường, hệ thức độc lập thời gian, rơi tự do & ném ngang.',
    sheetIntro: 'Vật chuyển động thẳng với vận tốc đầu v₀, vận tốc sau v, gia tốc không đổi a trong thời gian t đi quãng đường s:',
    legend: [
      { sym: 'v_0,\\; v', desc: 'Vận tốc ban đầu và vận tốc tại thời điểm t (m/s)' },
      { sym: 'a', desc: 'Gia tốc của chuyển động thẳng biến đổi đều (m/s²)' },
      { sym: 's,\\; h', desc: 'Quãng đường đi được hoặc độ cao rơi (m)' },
      { sym: 't', desc: 'Thời gian chuyển động (s)' },
      { sym: 'g', desc: 'Gia tốc rơi tự do (g ≈ 9,8 m/s² hoặc 10 m/s²)' }
    ],
    formulas: [
      {
        label: 'Chuyển động thẳng đều & Vận tốc trung bình',
        tag: 'coban',
        expr: 'v = s / t ; v_tb = (s1 + s2) / (t1 + t2)',
        latex: 'v = \\frac{s}{t} \\qquad ; \\qquad v_{tb} = \\frac{s_1 + s_2 + \\dots}{t_1 + t_2 + \\dots}'
      },
      {
        label: 'Gia tốc & Vận tốc chuyển động thẳng biến đổi đều',
        tag: 'coban',
        expr: 'a = (v - v0) / t ; v = v0 + a t',
        latex: 'a = \\frac{v - v_0}{t} \\qquad \\iff \\qquad v = v_0 + a\\,t'
      },
      {
        label: 'Quãng đường & Phương trình tọa độ',
        tag: 'hethuc',
        expr: 's = v0 t + 1/2 a t^2 ; x = x0 + v0 t + 1/2 a t^2',
        latex: 's = v_0 t + \\frac{1}{2}\\,a\\,t^2 \\qquad ; \\qquad x = x_0 + v_0 t + \\frac{1}{2}\\,a\\,t^2'
      },
      {
        label: 'Hệ thức độc lập với thời gian',
        tag: 'hethuc',
        expr: 'v^2 - v0^2 = 2 a s',
        latex: 'v^2 - v_0^2 = 2\\,a\\,s \\qquad ; \\qquad s = \\frac{v_0 + v}{2}\\,t'
      },
      {
        label: 'Sự rơi tự do (v₀ = 0, a = g)',
        tag: 'dinhluat',
        expr: 'v = g t ; h = 1/2 g t^2 ; v = sqrt(2 g h)',
        latex: 'v = g\\,t \\quad ; \\quad h = \\frac{1}{2}\\,g\\,t^2 \\quad ; \\quad t = \\sqrt{\\frac{2h}{g}} \\quad ; \\quad v = \\sqrt{2gh}'
      },
      {
        label: 'Chuyển động ném ngang từ độ cao h (Lớp 10)',
        tag: 'hethuc',
        expr: 't = sqrt(2h/g) ; L = v0 sqrt(2h/g) ; v = sqrt(v0^2 + (gt)^2)',
        latex: 't = \\sqrt{\\frac{2h}{g}} \\quad ; \\quad L = v_0\\sqrt{\\frac{2h}{g}} \\quad ; \\quad v = \\sqrt{v_0^2 + (gt)^2}'
      }
    ]
  },
  {
    id: 'dynamics-circular',
    name: 'Động lực học Newton, Các lực cơ học & Tròn đều',
    shortName: 'Lực & Newton',
    category: 'mechanics',
    grade: 'Cấp 2 & 3',
    svgKey: 'newton',
    accent: '#38e89e',
    summary: 'Định luật II Newton, trọng lực, lực ma sát, đàn hồi, hấp dẫn & chuyển động tròn đều.',
    sheetIntro: 'Chất điểm khối lượng m chịu tác dụng của hợp lực F, trọng lực P, phản lực N và lực ma sát F_ms:',
    legend: [
      { sym: 'F,\\; m,\\; a', desc: 'Hợp lực (N), khối lượng vật (kg), gia tốc (m/s²)' },
      { sym: 'P,\\; N', desc: 'Trọng lượng (N) và áp lực/phản lực pháp tuyến (N)' },
      { sym: '\\mu,\\; k', desc: 'Hệ số ma sát trượt (μ) và độ cứng lò xo (N/m)' },
      { sym: 'v,\\; \\omega,\\; r', desc: 'Tốc độ dài (m/s), tốc độ góc (rad/s), bán kính quỹ đạo (m)' }
    ],
    formulas: [
      {
        label: 'Định luật II Newton & Trọng lực',
        tag: 'dinhluat',
        expr: 'F = m a ; P = m g',
        latex: '\\vec{F}_{hl} = m\\,\\vec{a} \\qquad ; \\qquad P = m\\,g'
      },
      {
        label: 'Lực ma sát trượt & Lực đàn hồi (Định luật Húc)',
        tag: 'dinhluat',
        expr: 'F_ms = mu N ; F_dh = k |Delta l|',
        latex: 'F_{ms} = \\mu\\,N \\qquad ; \\qquad F_{\\text{đh}} = k\\,|\\Delta l|'
      },
      {
        label: 'Định luật Vạn vật hấp dẫn',
        tag: 'dinhluat',
        expr: 'F_hd = G m1 m2 / r^2',
        latex: 'F_{hd} = G\\,\\frac{m_1 m_2}{r^2} \\qquad \\left(G = 6{,}67\\cdot 10^{-11}\\;\\text{N}\\cdot\\text{m}^2/\\text{kg}^2\\right)'
      },
      {
        label: 'Tốc độ dài, Tốc độ góc, Chu kỳ & Tần số (Tròn đều)',
        tag: 'coban',
        expr: 'v = omega r ; omega = 2 pi / T = 2 pi f',
        latex: 'v = \\omega\\,r \\qquad ; \\qquad \\omega = \\frac{2\\pi}{T} = 2\\pi f \\qquad ; \\qquad T = \\frac{1}{f}'
      },
      {
        label: 'Gia tốc hướng tâm & Lực hướng tâm',
        tag: 'hethuc',
        expr: 'a_ht = v^2 / r = omega^2 r ; F_ht = m v^2 / r',
        latex: 'a_{ht} = \\frac{v^2}{r} = \\omega^2 r \\qquad ; \\qquad F_{ht} = m\\,a_{ht} = \\frac{m\\,v^2}{r} = m\\,\\omega^2 r'
      },
      {
        label: 'Hợp lực của hai lực đồng quy hợp nhau góc α',
        tag: 'hethuc',
        expr: 'F = sqrt(F1^2 + F2^2 + 2 F1 F2 cos alpha)',
        latex: 'F = \\sqrt{F_1^2 + F_2^2 + 2\\,F_1 F_2\\cos\\alpha}'
      }
    ]
  },
  {
    id: 'work-energy',
    name: 'Công, Công suất, Động năng, Thế năng & Động lượng',
    shortName: 'Công & Năng lượng',
    category: 'mechanics',
    grade: 'Cấp 2 & 3',
    svgKey: 'energy',
    accent: '#ffd43b',
    summary: 'Công cơ học, công suất, hiệu suất, động năng, thế năng, bảo toàn cơ năng & động lượng.',
    sheetIntro: 'Lực F làm vật khối lượng m dịch chuyển quãng đường s hợp với lực góc α trong thời gian t ở độ cao h:',
    legend: [
      { sym: 'A,\\; \\mathcal{P}', desc: 'Công cơ học (J) và Công suất (W)' },
      { sym: 'W_{\\text{đ}},\\; W_t,\\; W', desc: 'Động năng, Thế năng và Cơ năng toàn phần (J)' },
      { sym: 'p', desc: 'Động lượng của vật (kg·m/s)' },
      { sym: 'H', desc: 'Hiệu suất của máy cơ / động cơ (%)' }
    ],
    formulas: [
      {
        label: 'Công cơ học (khi lực F hợp với hướng dịch chuyển góc α)',
        tag: 'coban',
        expr: 'A = F s cos alpha',
        latex: 'A = F \\cdot s \\cdot \\cos\\alpha'
      },
      {
        label: 'Công suất & Hiệu suất',
        tag: 'coban',
        expr: 'P = A / t = F v ; H = (A_ci / A_tp) * 100%',
        latex: '\\mathcal{P} = \\frac{A}{t} = F \\cdot v \\qquad ; \\qquad H = \\frac{A_{\\text{có ích}}}{A_{\\text{toàn phần}}} \\cdot 100\\%'
      },
      {
        label: 'Động năng & Định lý Động năng',
        tag: 'nangluong',
        expr: 'W_d = 1/2 m v^2 ; A_ngoai luc = W_d2 - W_d1',
        latex: 'W_{\\text{đ}} = \\frac{1}{2}\\,m\\,v^2 \\qquad ; \\qquad A_{\\text{ngoại lực}} = \\frac{1}{2}m v_2^2 - \\frac{1}{2}m v_1^2'
      },
      {
        label: 'Thế năng trọng trường & Thế năng đàn hồi',
        tag: 'nangluong',
        expr: 'W_t = m g h ; W_tdh = 1/2 k (Delta l)^2',
        latex: 'W_t = m\\,g\\,h \\qquad ; \\qquad W_{t\\text{đh}} = \\frac{1}{2}\\,k\\,(\\Delta l)^2'
      },
      {
        label: 'Cơ năng & Định luật Bảo toàn Cơ năng',
        tag: 'dinhluat',
        expr: 'W = W_d + W_t = 1/2 m v^2 + m g h = const',
        latex: 'W = W_{\\text{đ}} + W_t = \\frac{1}{2}\\,m\\,v^2 + m\\,g\\,h = \\text{hằng số}'
      },
      {
        label: 'Động lượng & Xung lượng của lực (Lớp 10)',
        tag: 'dinhluat',
        expr: 'p = m v ; Delta p = F Delta t',
        latex: '\\vec{p} = m\\,\\vec{v} \\qquad ; \\qquad \\Delta\\vec{p} = \\vec{F}\\,\\Delta t \\qquad ; \\qquad \\vec{p}_1 + \\vec{p}_2 = \\vec{p}_1\' + \\vec{p}_2\''
      }
    ]
  },
  {
    id: 'pressure-fluids',
    name: 'Áp suất, Lực đẩy Ác-si-mét, Khối lượng riêng & Mômen',
    shortName: 'Áp suất & Ác-si-mét',
    category: 'mechanics',
    grade: 'Cấp 2 & 3',
    svgKey: 'fluid',
    accent: '#3b82f6',
    summary: 'Áp suất chất rắn, chất lỏng, lực đẩy Ác-si-mét, máy thủy lực, khối lượng riêng & mômen.',
    sheetIntro: 'Vật chịu áp lực F trên diện tích S, hoặc nhúng chìm phần thể tích V trong chất lỏng có khối lượng riêng ρ ở độ sâu h:',
    legend: [
      { sym: 'p', desc: 'Áp suất (Pa = N/m²)' },
      { sym: 'F,\\; S', desc: 'Áp lực vuông góc (N) và diện tích bị ép (m²)' },
      { sym: 'F_A', desc: 'Lực đẩy Ác-si-mét (N)' },
      { sym: '\\rho,\\; d', desc: 'Khối lượng riêng (kg/m³) và trọng lượng riêng (N/m³)' },
      { sym: 'M', desc: 'Mômen lực (N·m) với cánh tay đòn d (m)' }
    ],
    formulas: [
      {
        label: 'Khối lượng riêng & Trọng lượng riêng',
        tag: 'coban',
        expr: 'D = rho = m / V ; d = P / V = rho g',
        latex: '\\rho = \\frac{m}{V} \\qquad ; \\qquad d = \\frac{P}{V} = \\rho\\,g'
      },
      {
        label: 'Áp suất chất rắn & Nguyên lý máy nén thủy lực',
        tag: 'coban',
        expr: 'p = F / S ; F1 / S1 = F2 / S2',
        latex: 'p = \\frac{F}{S} \\qquad ; \\qquad \\frac{F_1}{S_1} = \\frac{F_2}{S_2}'
      },
      {
        label: 'Áp suất chất lỏng ở độ sâu h',
        tag: 'dinhluat',
        expr: 'p = d h = rho g h',
        latex: 'p = d \\cdot h = \\rho\\,g\\,h'
      },
      {
        label: 'Lực đẩy Ác-si-mét (V là thể tích phần chất lỏng bị chiếm chỗ)',
        tag: 'dinhluat',
        expr: 'F_A = d V = rho g V',
        latex: 'F_A = d \\cdot V = \\rho\\,g\\,V',
        note: 'Vật chìm khi P > F_A ; lơ lửng khi P = F_A ; nổi lên khi P < F_A'
      },
      {
        label: 'Mômen lực & Quy tắc cân bằng đòn bẩy',
        tag: 'dinhluat',
        expr: 'M = F d ; F1 d1 = F2 d2',
        latex: 'M = F \\cdot d \\qquad ; \\qquad F_1\\,d_1 = F_2\\,d_2'
      }
    ]
  },

  // ==================== NHIỆT HỌC ====================
  {
    id: 'heat-thermo',
    name: 'Nhiệt lượng, Chuyển thể & Nguyên lý Nhiệt động lực học',
    shortName: 'Nhiệt lượng & NĐLH',
    category: 'thermo',
    grade: 'Cấp 2 & 3',
    svgKey: 'thermo',
    accent: '#ff8c32',
    summary: 'Nhiệt lượng thu/tỏa, cân bằng nhiệt, nóng chảy, hóa hơi, tỏa nhiệt nhiên liệu & ΔU = A + Q.',
    sheetIntro: 'Vật khối lượng m, nhiệt dung riêng c thay đổi nhiệt độ Δt = t₂ − t₁ hoặc chuyển trạng thái:',
    legend: [
      { sym: 'Q', desc: 'Nhiệt lượng thu vào hoặc tỏa ra (J)' },
      { sym: 'm,\\; c', desc: 'Khối lượng (kg) và nhiệt dung riêng (J/kg·K)' },
      { sym: '\\Delta t', desc: 'Độ biến thiên nhiệt độ (°C hoặc K)' },
      { sym: '\\lambda,\\; L,\\; q', desc: 'Nhiệt nóng chảy riêng, nhiệt hóa hơi riêng, năng suất tỏa nhiệt (J/kg)' },
      { sym: '\\Delta U', desc: 'Độ biến thiên nội năng (J)' }
    ],
    formulas: [
      {
        label: 'Nhiệt lượng thu vào / tỏa ra khi thay đổi nhiệt độ',
        tag: 'coban',
        expr: 'Q = m c Delta t = m c (t2 - t1)',
        latex: 'Q = m\\,c\\,\\Delta t = m\\,c\\,(t_2 - t_1)'
      },
      {
        label: 'Phương trình cân bằng nhiệt',
        tag: 'dinhluat',
        expr: 'Q_toa = Q_thu',
        latex: 'Q_{\\text{tỏa}} = Q_{\\text{thu}} \\iff m_1 c_1 (t_1 - t) = m_2 c_2 (t - t_2)'
      },
      {
        label: 'Nhiệt nóng chảy & Nhiệt hóa hơi (Lớp 12 mới)',
        tag: 'nangluong',
        expr: 'Q_nc = lambda m ; Q_hh = L m',
        latex: 'Q_{\\text{nóng chảy}} = \\lambda\\,m \\qquad ; \\qquad Q_{\\text{hóa hơi}} = L\\,m'
      },
      {
        label: 'Nhiệt lượng tỏa ra khi đốt cháy nhiên liệu',
        tag: 'nangluong',
        expr: 'Q = q m',
        latex: 'Q = q \\cdot m'
      },
      {
        label: 'Nguyên lý I Nhiệt động lực học & Hiệu suất động cơ nhiệt',
        tag: 'dinhluat',
        expr: 'Delta U = A + Q ; H = (Q1 - Q2) / Q1',
        latex: '\\Delta U = A + Q \\qquad ; \\qquad H = \\frac{A}{Q_1} = \\frac{Q_1 - Q_2}{Q_1} \\le 1 - \\frac{T_2}{T_1}'
      }
    ]
  },
  {
    id: 'ideal-gas',
    name: 'Chất khí lý tưởng & Phương trình Clapeyron',
    shortName: 'Khí lý tưởng',
    category: 'thermo',
    grade: 'Cấp 3',
    svgKey: 'gas',
    accent: '#ff3b6b',
    summary: 'Các đẳng quá trình Boyle, Charles, Gay-Lussac, phương trình trạng thái & Clapeyron.',
    sheetIntro: 'Khối khí lý tưởng số mol n = m/M ở áp suất p, thể tích V và nhiệt độ tuyệt đối T (Kelvin):',
    legend: [
      { sym: 'p,\\; V', desc: 'Áp suất khí (Pa hoặc atm) và thể tích (m³ hoặc lít)' },
      { sym: 'T', desc: 'Nhiệt độ tuyệt đối K: T(K) = t(°C) + 273' },
      { sym: 'n = \\frac{m}{M}', desc: 'Số mol khí (mol)' },
      { sym: 'R', desc: 'Hằng số khí lý tưởng R = 8,31 J/(mol·K) ≈ 0,082 atm·L/(mol·K)' }
    ],
    formulas: [
      {
        label: 'Đổi thang nhiệt độ Kelvin ↔ Celsius',
        tag: 'coban',
        expr: 'T(K) = t(C) + 273',
        latex: 'T\\,(\\text{K}) = t\\,(^\\circ\\text{C}) + 273'
      },
      {
        label: 'Đẳng nhiệt (Boyle), Đẳng áp (Charles), Đẳng tích (Gay-Lussac)',
        tag: 'dinhluat',
        expr: 'p1 V1 = p2 V2 ; V1/T1 = V2/T2 ; p1/T1 = p2/T2',
        latex: 'p_1 V_1 = p_2 V_2 \\quad ; \\quad \\frac{V_1}{T_1} = \\frac{V_2}{T_2} \\quad ; \\quad \\frac{p_1}{T_1} = \\frac{p_2}{T_2}'
      },
      {
        label: 'Phương trình trạng thái khí lý tưởng',
        tag: 'dinhluat',
        expr: 'p1 V1 / T1 = p2 V2 / T2',
        latex: '\\frac{p_1 V_1}{T_1} = \\frac{p_2 V_2}{T_2} = \\text{hằng số}'
      },
      {
        label: 'Phương trình Clapeyron – Men-đê-lê-ép',
        tag: 'dinhluat',
        expr: 'p V = n R T = (m / M) R T',
        latex: 'p\\,V = n\\,R\\,T = \\frac{m}{M}\\,R\\,T'
      },
      {
        label: 'Áp suất khí theo mô hình động học phân tử & Động năng tịnh tiến',
        tag: 'nangluong',
        expr: 'p = 1/3 mu m v^2 ; E_d = 3/2 k_B T',
        latex: 'p = \\frac{1}{3}\\,\\mu\\,m\\,\\overline{v^2} \\qquad ; \\qquad \\overline{E_{\\text{đ}}} = \\frac{3}{2}\\,k_B\\,T'
      }
    ]
  },

  // ==================== ĐIỆN & TỪ ====================
  {
    id: 'ohm-dc',
    name: 'Định luật Ôm, Ghép điện trở & Công suất dòng điện',
    shortName: 'Dòng điện & Ôm',
    category: 'electro',
    grade: 'Cấp 2 & 3',
    svgKey: 'ohm',
    accent: '#00e5ff',
    summary: 'Định luật Ôm đoạn mạch & toàn mạch, điện trở dây dẫn, ghép nối tiếp/song song, công suất & Jun–Len-xơ.',
    sheetIntro: 'Mạch điện một chiều có hiệu điện thế U, cường độ dòng điện I, điện trở R và nguồn điện (E, r):',
    legend: [
      { sym: 'U,\\; I,\\; R', desc: 'Hiệu điện thế (V), cường độ dòng điện (A), điện trở (Ω)' },
      { sym: '\\mathscr{E},\\; r', desc: 'Suất điện động (V) và điện trở trong của nguồn (Ω)' },
      { sym: '\\mathcal{P},\\; A,\\; Q', desc: 'Công suất điện (W), điện năng tiêu thụ (J), nhiệt lượng (J)' },
      { sym: '\\rho,\\; l,\\; S', desc: 'Điện trở suất (Ω·m), chiều dài (m), tiết diện dây (m²)' }
    ],
    formulas: [
      {
        label: 'Định luật Ôm cho đoạn mạch & Điện trở dây dẫn',
        tag: 'dinhluat',
        expr: 'I = U / R ; R = rho l / S',
        latex: 'I = \\frac{U}{R} \\qquad ; \\qquad R = \\rho\\,\\frac{l}{S}'
      },
      {
        label: 'Mắc nối tiếp & Mắc song song điện trở',
        tag: 'hethuc',
        expr: 'R_nt = R1 + R2 ; 1/R_ss = 1/R1 + 1/R2',
        latex: '\\text{Nối tiếp: } R_{t\\text{đ}} = R_1 + R_2 \\qquad ; \\qquad \\text{Song song: } \\frac{1}{R_{t\\text{đ}}} = \\frac{1}{R_1} + \\frac{1}{R_2}'
      },
      {
        label: 'Công suất điện & Điện năng tiêu thụ',
        tag: 'nangluong',
        expr: 'P = U I = I^2 R = U^2 / R ; A = U I t',
        latex: '\\mathcal{P} = U\\,I = I^2 R = \\frac{U^2}{R} \\qquad ; \\qquad A = U\\,I\\,t = \\mathcal{P}\\,t'
      },
      {
        label: 'Định luật Jun – Len-xơ (Nhiệt lượng tỏa ra trên điện trở)',
        tag: 'dinhluat',
        expr: 'Q = I^2 R t = U^2 / R * t',
        latex: 'Q = I^2 R\\,t = \\frac{U^2}{R}\\,t = U\\,I\\,t'
      },
      {
        label: 'Định luật Ôm cho toàn mạch & Hiệu suất nguồn (Lớp 11)',
        tag: 'dinhluat',
        expr: 'I = E / (R_N + r) ; U_N = E - I r ; H = R_N / (R_N + r)',
        latex: 'I = \\frac{\\mathscr{E}}{R_N + r} \\quad ; \\quad U_N = \\mathscr{E} - I\\,r \\quad ; \\quad H = \\frac{U_N}{\\mathscr{E}} = \\frac{R_N}{R_N + r}'
      }
    ]
  },
  {
    id: 'electrostatics',
    name: 'Tĩnh điện, Định luật Cu-lông, Điện trường & Tụ điện',
    shortName: 'Điện trường & Tụ',
    category: 'electro',
    grade: 'Cấp 3',
    svgKey: 'coulomb',
    accent: '#b35cff',
    summary: 'Lực tương tác Cu-lông, cường độ điện trường, công lực điện, hiệu điện thế & năng lượng tụ điện.',
    sheetIntro: 'Hai điện tích điểm q₁, q₂ đặt cách nhau khoảng r trong môi trường hằng số điện môi ε; và tụ điện điện dung C:',
    legend: [
      { sym: 'q_1,\\; q_2', desc: 'Các điện tích điểm (C)' },
      { sym: 'k', desc: 'Hằng số Cu-lông k = 9·10⁹ N·m²/C²' },
      { sym: 'E,\\; U', desc: 'Cường độ điện trường (V/m) và hiệu điện thế (V)' },
      { sym: 'C,\\; Q,\\; W', desc: 'Điện dung (F), điện tích (C) và năng lượng tụ (J)' }
    ],
    formulas: [
      {
        label: 'Định luật Cu-lông (Lực tương tác giữa 2 điện tích điểm)',
        tag: 'dinhluat',
        expr: 'F = k |q1 q2| / (eps r^2)',
        latex: 'F = k\\,\\frac{|q_1 q_2|}{\\varepsilon\\,r^2} \\qquad \\left(k = 9\\cdot 10^9\\;\\frac{\\text{N}\\cdot\\text{m}^2}{\\text{C}^2}\\right)'
      },
      {
        label: 'Cường độ điện trường của điện tích điểm Q',
        tag: 'coban',
        expr: 'E = F / |q| = k |Q| / (eps r^2)',
        latex: 'E = \\frac{F}{|q|} = k\\,\\frac{|Q|}{\\varepsilon\\,r^2}'
      },
      {
        label: 'Công của lực điện & Liên hệ E, U trong điện trường đều',
        tag: 'nangluong',
        expr: 'A_MN = q E d = q U_MN ; U = E d',
        latex: 'A_{MN} = q\\,E\\,d = q\\,U_{MN} \\qquad ; \\qquad E = \\frac{U}{d}'
      },
      {
        label: 'Điện tích & Điện dung tụ điện phẳng',
        tag: 'coban',
        expr: 'Q = C U ; C = eps S / (4 pi k d)',
        latex: 'Q = C\\,U \\qquad ; \\qquad C = \\frac{\\varepsilon\\,S}{4\\pi k\\,d}'
      },
      {
        label: 'Năng lượng điện trường trong tụ điện',
        tag: 'nangluong',
        expr: 'W = 1/2 C U^2 = 1/2 Q U = Q^2 / (2C)',
        latex: 'W = \\frac{1}{2}\\,C\\,U^2 = \\frac{1}{2}\\,Q\\,U = \\frac{Q^2}{2C}'
      }
    ]
  },
  {
    id: 'magnetism',
    name: 'Từ trường, Lực từ, Lo-ren-xơ & Cảm ứng điện từ',
    shortName: 'Từ trường & Cảm ứng',
    category: 'electro',
    grade: 'Cấp 2 & 3',
    svgKey: 'magnet',
    accent: '#ff4fd8',
    summary: 'Lực từ tác dụng lên dây dẫn, lực Lo-ren-xơ, từ thông, định luật Fa-ra-đây & máy biến áp.',
    sheetIntro: 'Đoạn dây dẫn dài l mang dòng I đặt trong từ trường đều B hợp góc α; khung dây N vòng diện tích S:',
    legend: [
      { sym: 'B', desc: 'Cảm ứng từ (Tesla — T)' },
      { sym: 'F,\\; f_L', desc: 'Lực từ lên dây dẫn và lực Lo-ren-xơ lên hạt điện tích (N)' },
      { sym: '\\Phi', desc: 'Từ thông qua khung dây (Wb)' },
      { sym: 'e_c', desc: 'Suất điện động cảm ứng (V)' }
    ],
    formulas: [
      {
        label: 'Lực từ tác dụng lên đoạn dây dẫn mang dòng điện',
        tag: 'dinhluat',
        expr: 'F = B I l sin alpha',
        latex: 'F = B\\,I\\,l\\,\\sin\\alpha'
      },
      {
        label: 'Lực Lo-ren-xơ tác dụng lên hạt mang điện chuyển động',
        tag: 'dinhluat',
        expr: 'f_L = |q| v B sin alpha',
        latex: 'f_L = |q|\\,v\\,B\\,\\sin\\alpha \\qquad ; \\qquad R_{\\text{quỹ đạo}} = \\frac{m\\,v}{|q|\\,B}'
      },
      {
        label: 'Cảm ứng từ của dây thẳng dài & Ống dây hình trụ',
        tag: 'hethuc',
        expr: 'B_thang = 2e-7 I / r ; B_ong = 4 pi e-7 (N/l) I',
        latex: 'B_{\\text{thẳng}} = 2\\cdot 10^{-7}\\,\\frac{I}{r} \\qquad ; \\qquad B_{\\text{ống}} = 4\\pi\\cdot 10^{-7}\\,\\frac{N}{l}\\,I'
      },
      {
        label: 'Từ thông & Định luật cảm ứng điện từ Fa-ra-đây',
        tag: 'dinhluat',
        expr: 'Phi = N B S cos alpha ; e_c = - Delta Phi / Delta t',
        latex: '\\Phi = N\\,B\\,S\\,\\cos\\alpha \\qquad ; \\qquad e_c = -\\frac{\\Delta\\Phi}{\\Delta t}'
      },
      {
        label: 'Công thức Máy biến áp lý tưởng (Cấp 2 & 3)',
        tag: 'hethuc',
        expr: 'U1 / U2 = N1 / N2 = I2 / I1',
        latex: '\\frac{U_1}{U_2} = \\frac{N_1}{N_2} = \\frac{I_2}{I_1}'
      }
    ]
  },
  {
    id: 'ac-rlc',
    name: 'Dòng điện xoay chiều & Mạch RLC nối tiếp',
    shortName: 'Xoay chiều RLC',
    category: 'electro',
    grade: 'Cấp 3',
    svgKey: 'ac-rlc',
    accent: '#ffd43b',
    summary: 'Giá trị hiệu dụng, cảm kháng, dung kháng, tổng trở Z, độ lệch pha φ, công suất & cộng hưởng.',
    sheetIntro: 'Mạch điện xoay chiều RLC mắc nối tiếp dưới điện áp u = U₀cos(ωt + φ_u) có giá trị hiệu dụng U:',
    legend: [
      { sym: 'U,\\; I', desc: 'Điện áp hiệu dụng (V) và dòng điện hiệu dụng (A)' },
      { sym: 'Z_L,\\; Z_C', desc: 'Cảm kháng của cuộn dây và dung kháng của tụ (Ω)' },
      { sym: 'Z', desc: 'Tổng trở toàn mạch RLC (Ω)' },
      { sym: '\\varphi,\\; \\cos\\varphi', desc: 'Độ lệch pha giữa u và i; hệ số công suất' }
    ],
    formulas: [
      {
        label: 'Giá trị hiệu dụng & Giá trị cực đại',
        tag: 'coban',
        expr: 'I = I0 / sqrt(2) ; U = U0 / sqrt(2)',
        latex: 'I = \\frac{I_0}{\\sqrt{2}} \\qquad ; \\qquad U = \\frac{U_0}{\\sqrt{2}}'
      },
      {
        label: 'Cảm kháng Z_L & Dung kháng Z_C',
        tag: 'coban',
        expr: 'Z_L = omega L ; Z_C = 1 / (omega C)',
        latex: 'Z_L = \\omega\\,L = 2\\pi f L \\qquad ; \\qquad Z_C = \\frac{1}{\\omega\\,C} = \\frac{1}{2\\pi f C}'
      },
      {
        label: 'Tổng trở Z & Định luật Ôm mạch xoay chiều RLC',
        tag: 'dinhluat',
        expr: 'Z = sqrt(R^2 + (Z_L - Z_C)^2) ; I = U / Z',
        latex: 'Z = \\sqrt{R^2 + (Z_L - Z_C)^2} \\qquad ; \\qquad I = \\frac{U}{Z} \\qquad ; \\qquad U = \\sqrt{U_R^2 + (U_L - U_C)^2}'
      },
      {
        label: 'Độ lệch pha φ & Công suất tiêu thụ xoay chiều',
        tag: 'nangluong',
        expr: 'tan phi = (Z_L - Z_C) / R ; P = U I cos phi = I^2 R',
        latex: '\\tan\\varphi = \\frac{Z_L - Z_C}{R} \\qquad ; \\qquad \\cos\\varphi = \\frac{R}{Z} \\qquad ; \\qquad \\mathcal{P} = U\\,I\\cos\\varphi = I^2 R'
      },
      {
        label: 'Điều kiện Cộng hưởng điện (I_max, P_max, φ = 0)',
        tag: 'hethuc',
        expr: 'Z_L = Z_C <=> omega = 1 / sqrt(L C)',
        latex: 'Z_L = Z_C \\iff \\omega = \\frac{1}{\\sqrt{LC}} \\iff f = \\frac{1}{2\\pi\\sqrt{LC}}'
      }
    ]
  },

  // ==================== DAO ĐỘNG · SÓNG · QUANG ====================
  {
    id: 'oscillation',
    name: 'Dao động điều hòa, Con lắc lò xo & Con lắc đơn',
    shortName: 'Dao động điều hòa',
    category: 'wave-optics',
    grade: 'Cấp 3',
    svgKey: 'oscillation',
    accent: '#38e89e',
    summary: 'Phương trình x, v, a, hệ thức độc lập thời gian, chu kỳ con lắc lò xo, con lắc đơn & năng lượng.',
    sheetIntro: 'Vật dao động điều hòa với biên độ A, tần số góc ω, chu kỳ T, tần số f và pha ban đầu φ:',
    legend: [
      { sym: 'A,\\; x', desc: 'Biên độ dao động và li độ tại thời điểm t (cm hoặc m)' },
      { sym: '\\omega,\\; T,\\; f', desc: 'Tần số góc (rad/s), chu kỳ (s) và tần số (Hz)' },
      { sym: 'v,\\; a', desc: 'Vận tốc và gia tốc tức thời' },
      { sym: 'k,\\; l', desc: 'Độ cứng lò xo (N/m) và chiều dài dây con lắc đơn (m)' }
    ],
    formulas: [
      {
        label: 'Phương trình li độ, vận tốc & gia tốc',
        tag: 'coban',
        expr: 'x = A cos(omega t + phi) ; v = -omega A sin(...) ; a = -omega^2 x',
        latex: 'x = A\\cos(\\omega t + \\varphi) \\quad ; \\quad v = -\\omega A\\sin(\\omega t + \\varphi) \\quad ; \\quad a = -\\omega^2 x'
      },
      {
        label: 'Liên hệ Chu kỳ T, Tần số f, Tần số góc ω & Giá trị cực đại',
        tag: 'coban',
        expr: 'omega = 2 pi / T = 2 pi f ; v_max = omega A ; a_max = omega^2 A',
        latex: '\\omega = \\frac{2\\pi}{T} = 2\\pi f \\qquad ; \\qquad v_{\\max} = \\omega A \\qquad ; \\qquad a_{\\max} = \\omega^2 A'
      },
      {
        label: 'Hệ thức độc lập với thời gian',
        tag: 'hethuc',
        expr: 'A^2 = x^2 + v^2 / omega^2 ; (v/v_max)^2 + (a/a_max)^2 = 1',
        latex: 'A^2 = x^2 + \\frac{v^2}{\\omega^2} \\qquad ; \\qquad \\left(\\frac{v}{\\omega A}\\right)^2 + \\left(\\frac{a}{\\omega^2 A}\\right)^2 = 1'
      },
      {
        label: 'Chu kỳ & Tần số Con lắc lò xo & Con lắc đơn',
        tag: 'dinhluat',
        expr: 'T_lx = 2 pi sqrt(m / k) ; T_don = 2 pi sqrt(l / g)',
        latex: 'T_{\\text{lò xo}} = 2\\pi\\sqrt{\\frac{m}{k}} = 2\\pi\\sqrt{\\frac{\\Delta l_0}{g}} \\qquad ; \\qquad T_{\\text{đơn}} = 2\\pi\\sqrt{\\frac{l}{g}}'
      },
      {
        label: 'Động năng, Thế năng & Cơ năng dao động điều hòa',
        tag: 'nangluong',
        expr: 'W = W_d + W_t = 1/2 k A^2 = 1/2 m omega^2 A^2',
        latex: 'W = W_{\\text{đ}} + W_t = \\frac{1}{2}\\,k\\,A^2 = \\frac{1}{2}\\,m\\,\\omega^2 A^2'
      }
    ]
  },
  {
    id: 'waves',
    name: 'Sóng cơ, Giao thoa sóng, Sóng dừng & Sóng âm',
    shortName: 'Sóng cơ & Âm',
    category: 'wave-optics',
    grade: 'Cấp 3',
    svgKey: 'wave',
    accent: '#00e5ff',
    summary: 'Bước sóng λ, độ lệch pha, điều kiện giao thoa cực đại/cực tiểu, sóng dừng & mức cường độ âm.',
    sheetIntro: 'Sóng truyền với tốc độ v, chu kỳ T, tần số f, bước sóng λ trong môi trường đàn hồi:',
    legend: [
      { sym: '\\lambda', desc: 'Bước sóng — quãng đường sóng truyền trong 1 chu kỳ (m)' },
      { sym: 'v,\\; f,\\; T', desc: 'Tốc độ truyền sóng (m/s), tần số (Hz), chu kỳ (s)' },
      { sym: 'd_1,\\; d_2', desc: 'Khoảng cách từ điểm xét đến 2 nguồn sóng kết hợp' },
      { sym: 'L,\\; I', desc: 'Mức cường độ âm (dB) và cường độ âm (W/m²)' }
    ],
    formulas: [
      {
        label: 'Bước sóng λ & Độ lệch pha giữa 2 điểm cách nhau d',
        tag: 'coban',
        expr: 'lambda = v T = v / f ; Delta phi = 2 pi d / lambda',
        latex: '\\lambda = v \\cdot T = \\frac{v}{f} \\qquad ; \\qquad \\Delta\\varphi = \\frac{2\\pi d}{\\lambda}'
      },
      {
        label: 'Giao thoa sóng (2 nguồn cùng pha): Cực đại & Cực tiểu',
        tag: 'dinhluat',
        expr: 'd2 - d1 = k lambda ; d2 - d1 = (k + 0.5) lambda',
        latex: '\\text{Cực đại: } d_2 - d_1 = k\\,\\lambda \\qquad ; \\qquad \\text{Cực tiểu: } d_2 - d_1 = \\left(k + \\frac{1}{2}\\right)\\lambda'
      },
      {
        label: 'Sóng dừng: 2 đầu cố định & 1 đầu cố định – 1 đầu tự do',
        tag: 'hethuc',
        expr: 'l = k lambda/2 ; l = (2k+1) lambda/4',
        latex: '\\text{2 đầu cố định: } l = k\\,\\frac{\\lambda}{2} \\qquad ; \\qquad \\text{1 cố định 1 tự do: } l = (2k + 1)\\,\\frac{\\lambda}{4}'
      },
      {
        label: 'Cường độ âm & Mức cường độ âm (dB)',
        tag: 'nangluong',
        expr: 'I = P / (4 pi r^2) ; L = 10 log(I / I0)',
        latex: 'I = \\frac{\\mathcal{P}}{4\\pi r^2} \\qquad ; \\qquad L\\,(\\text{dB}) = 10\\lg\\frac{I}{I_0} \\quad \\left(I_0 = 10^{-12}\\;\\text{W/m}^2\\right)'
      }
    ]
  },
  {
    id: 'optics',
    name: 'Khúc xạ ánh sáng, Thấu kính & Giao thoa Y-âng',
    shortName: 'Quang học & Thấu kính',
    category: 'wave-optics',
    grade: 'Cấp 2 & 3',
    svgKey: 'optics',
    accent: '#ff8c32',
    summary: 'Định luật khúc xạ, phản xạ toàn phần, công thức thấu kính hội tụ/phân kỳ & giao thoa khe Y-âng.',
    sheetIntro: 'Tia sáng truyền qua mặt phân cách chiết suất n₁, n₂; vật đặt cách thấu kính tiêu cự f một đoạn d:',
    legend: [
      { sym: 'n_1,\\; n_2', desc: 'Chiết suất môi trường tới và môi trường khúc xạ' },
      { sym: 'f,\\; D', desc: 'Tiêu cự thấu kính (m hoặc cm) và độ tụ D (điôp — dp)' },
      { sym: 'd,\\; d\'', desc: 'Khoảng cách từ vật và từ ảnh đến quang tâm thấu kính' },
      { sym: 'k', desc: 'Số phóng đại ảnh (k > 0: cùng chiều; k < 0: ngược chiều)' },
      { sym: 'i,\\; a,\\; D', desc: 'Khoảng vân, khoảng cách 2 khe và khoảng cách tới màn (Y-âng)' }
    ],
    formulas: [
      {
        label: 'Định luật khúc xạ ánh sáng & Góc giới hạn phản xạ toàn phần',
        tag: 'dinhluat',
        expr: 'n1 sin i = n2 sin r ; sin i_gh = n2 / n1',
        latex: 'n_1\\sin i = n_2\\sin r \\qquad ; \\qquad \\sin i_{gh} = \\frac{n_2}{n_1} \\quad (n_1 > n_2)'
      },
      {
        label: 'Công thức Thấu kính (Hội tụ f > 0, Phân kỳ f < 0)',
        tag: 'dinhluat',
        expr: '1/f = 1/d + 1/d\' ; D = 1/f',
        latex: '\\frac{1}{f} = \\frac{1}{d} + \\frac{1}{d\'} \\qquad ; \\qquad D = \\frac{1}{f} \\;\\; (f\\text{ tính bằng m})'
      },
      {
        label: 'Số phóng đại ảnh & Khoảng cách vật – ảnh',
        tag: 'hethuc',
        expr: 'k = -d\' / d = f / (f - d) ; L = |d + d\'|',
        latex: 'k = -\\frac{d\'}{d} = \\frac{f}{f - d} \\qquad ; \\qquad |k| = \\frac{A\'B\'}{AB}'
      },
      {
        label: 'Giao thoa ánh sáng khe Y-âng: Khoảng vân i',
        tag: 'coban',
        expr: 'i = lambda D / a',
        latex: 'i = \\frac{\\lambda\\,D}{a}'
      },
      {
        label: 'Vị trí vân sáng & Vị trí vân tối (Giao thoa Y-âng)',
        tag: 'hethuc',
        expr: 'x_s = k i ; x_t = (k + 0.5) i',
        latex: 'x_{\\text{sáng}} = k\\,i \\qquad ; \\qquad x_{\\text{tối}} = \\left(k + \\frac{1}{2}\\right)i \\quad (k \\in \\mathbb{Z})'
      }
    ]
  },

  // ==================== LƯỢNG TỬ & HẠT NHÂN ====================
  {
    id: 'quantum-nuclear',
    name: 'Lượng tử ánh sáng, Nguyên tử Bo & Vật lý Hạt nhân',
    shortName: 'Lượng tử & Hạt nhân',
    category: 'modern',
    grade: 'Cấp 3',
    svgKey: 'nuclear',
    accent: '#ff3b6b',
    summary: 'Năng lượng phôtôn, quang điện, tiên đề Bo, hệ thức E = mc², độ hụt khối, năng lượng liên kết & phóng xạ.',
    sheetIntro: 'Phôtôn ánh sáng bước sóng λ, tần số f; hạt nhân ^A_Z X khối lượng m_X và chất phóng xạ chu kỳ bán rã T:',
    legend: [
      { sym: '\\varepsilon,\\; h,\\; c', desc: 'Năng lượng phôtôn (J), hằng số Planck h, tốc độ ánh sáng c' },
      { sym: 'A,\\; \\lambda_0', desc: 'Công thoát êlectron (J) và giới hạn quang điện (m)' },
      { sym: '\\Delta m,\\; W_{lk}', desc: 'Độ hụt khối hạt nhân và năng lượng liên kết (MeV)' },
      { sym: 'T,\\; \\lambda', desc: 'Chu kỳ bán rã (s) và hằng số phóng xạ' }
    ],
    formulas: [
      {
        label: 'Năng lượng phôtôn & Giới hạn quang điện',
        tag: 'nangluong',
        expr: 'eps = h f = h c / lambda ; lambda0 = h c / A',
        latex: '\\varepsilon = h\\,f = \\frac{h\\,c}{\\lambda} \\qquad ; \\qquad \\lambda_0 = \\frac{h\\,c}{A}'
      },
      {
        label: 'Công thức Anh-xtanh về hiện tượng quang điện',
        tag: 'dinhluat',
        expr: 'h c / lambda = A + 1/2 m v0max^2',
        latex: '\\frac{h\\,c}{\\lambda} = A + \\frac{1}{2}\\,m_e\\,v_{0\\max}^2'
      },
      {
        label: 'Bán kính quỹ đạo dừng & Tiên đề bức xạ của Bo',
        tag: 'dinhluat',
        expr: 'r_n = n^2 r_0 ; eps = E_n - E_m = h f',
        latex: 'r_n = n^2 r_0 \\quad (r_0 = 5{,}3\\cdot 10^{-11}\\,\\text{m}) \\qquad ; \\qquad \\varepsilon = E_n - E_m = \\frac{hc}{\\lambda_{nm}}'
      },
      {
        label: 'Hệ thức Anh-xtanh, Độ hụt khối & Năng lượng liên kết',
        tag: 'nangluong',
        expr: 'E = m c^2 ; Delta m = Z m_p + (A-Z)m_n - m_X ; W_lk = Delta m c^2',
        latex: 'E = m\\,c^2 \\quad ; \\quad \\Delta m = Z m_p + (A - Z)m_n - m_X \\quad ; \\quad W_{lk} = \\Delta m\\,c^2'
      },
      {
        label: 'Định luật phóng xạ (Số hạt & Khối lượng còn lại sau thời gian t)',
        tag: 'dinhluat',
        expr: 'N = N0 2^(-t/T) = N0 e^(-lambda t) ; lambda = ln2 / T',
        latex: 'N = N_0\\,2^{-\\frac{t}{T}} = N_0\\,e^{-\\lambda t} \\qquad ; \\qquad m = m_0\\,2^{-\\frac{t}{T}} \\qquad ; \\qquad \\lambda = \\frac{\\ln 2}{T}'
      }
    ]
  }
];

export const PHYSICS_LAWS: PhysicsLawItem[] = [
  // ==================== CƠ HỌC ====================
  {
    id: 'law-newton-123',
    name: 'Ba Định luật Niu-tơn (Chuyển động cơ học)',
    category: 'mechanics',
    grade: 'Cấp 2 & 3',
    svgKey: 'newton',
    accent: '#38e89e',
    statement: 'Định luật I (Quán tính): Nếu một vật không chịu tác dụng của lực nào hoặc các lực tác dụng có hợp lực bằng 0 thì vật đang đứng yên tiếp tục đứng yên, đang chuyển động tiếp tục chuyển động thẳng đều. Định luật II: Gia tốc cùng hướng với hợp lực, độ lớn tỉ lệ thuận với hợp lực và tỉ lệ nghịch với khối lượng. Định luật III: Khi vật A tác dụng lên vật B một lực thì vật B cũng tác dụng lại vật A một lực cùng giá, cùng độ lớn nhưng ngược chiều.',
    conditions: [
      'Định luật I & II chỉ nghiệm đúng trong hệ quy chiếu quán tính.',
      'Khối lượng m là đại lượng vô hướng đặc trưng cho mức quán tính của vật.',
      'Cặp lực và phản lực trong Định luật III luôn xuất hiện đồng thời, đặt vào 2 vật khác nhau nên KHÔNG cân bằng nhau.'
    ],
    formulas: [
      { label: 'Định luật I Niu-tơn', expr: 'F_hl = 0 => a = 0', latex: '\\vec{F}_{hl} = \\vec{0} \\implies \\vec{v} = \\text{hằng số}' },
      { label: 'Định luật II Niu-tơn', expr: 'a = F / m', latex: '\\vec{a} = \\frac{\\vec{F}_{hl}}{m} \\iff \\vec{F}_{hl} = m\\,\\vec{a}' },
      { label: 'Định luật III Niu-tơn', expr: 'F_AB = -F_BA', latex: '\\vec{F}_{AB} = -\\vec{F}_{BA}' }
    ]
  },
  {
    id: 'law-gravitation',
    name: 'Định luật Vạn vật hấp dẫn (Niu-tơn)',
    category: 'mechanics',
    grade: 'Cấp 3',
    svgKey: 'kinematics',
    accent: '#00e5ff',
    statement: 'Lực hấp dẫn giữa hai chất điểm bất kỳ tỉ lệ thuận với tích hai khối lượng của chúng và tỉ lệ nghịch với bình phương khoảng cách giữa chúng.',
    conditions: [
      'Áp dụng cho hai chất điểm hoặc hai vật hình cầu đồng chất (r là khoảng cách giữa 2 tâm).',
      'Trọng lực chính là trường hợp riêng của lực hấp dẫn giữa Trái Đất và vật: g = G·M / (R + h)².'
    ],
    formulas: [
      { label: 'Lực hấp dẫn', expr: 'F_hd = G m1 m2 / r^2', latex: 'F_{hd} = G\\,\\frac{m_1 m_2}{r^2}' },
      { label: 'Gia tốc rơi tự do ở độ cao h', expr: 'g = G M / (R + h)^2', latex: 'g = \\frac{G\\,M}{(R + h)^2}' }
    ]
  },
  {
    id: 'law-hooke',
    name: 'Định luật Húc (Lực đàn hồi lò xo)',
    category: 'mechanics',
    grade: 'Cấp 2 & 3',
    svgKey: 'oscillation',
    accent: '#ffd43b',
    statement: 'Trong giới hạn đàn hồi, độ lớn của lực đàn hồi của lò xo tỉ lệ thuận với độ biến dạng của lò xo.',
    conditions: [
      'Chỉ đúng khi lò xo biến dạng trong giới hạn đàn hồi.',
      'Hướng của lực đàn hồi luôn ngược chiều với chiều biến dạng (luôn kéo lò xo về chiều dài tự nhiên l₀).'
    ],
    formulas: [
      { label: 'Độ lớn lực đàn hồi', expr: 'F_dh = k |l - l0|', latex: 'F_{\\text{đh}} = k\\,|\\Delta l| = k\\,|l - l_0|' }
    ]
  },
  {
    id: 'law-archimedes-pascal',
    name: 'Định luật Ác-si-mét & Định luật Pa-xcan',
    category: 'mechanics',
    grade: 'Cấp 2',
    svgKey: 'fluid',
    accent: '#3b82f6',
    statement: 'Định luật Ác-si-mét: Mọi vật nhúng vào chất lỏng (hoặc chất khí) đều bị chất lỏng đẩy thẳng đứng từ dưới lên với lực có độ lớn bằng trọng lượng phần chất lỏng mà vật chiếm chỗ. Định luật Pa-xcan: Áp suất tác dụng lên một chất lỏng (hoặc khí) đựng trong bình kín được truyền nguyên vẹn theo mọi hướng.',
    conditions: [
      'Thể tích V trong công thức F_A là thể tích PHẦN VẬT CHÌM trong chất lỏng, không phải lúc nào cũng là toàn bộ thể tích vật.',
      'Định luật Pa-xcan là nguyên lý chế tạo máy nén thủy lực giúp khuếch đại lực gấp S₂/S₁ lần.'
    ],
    formulas: [
      { label: 'Lực đẩy Ác-si-mét', expr: 'F_A = d V = rho g V', latex: 'F_A = d\\,V = \\rho\\,g\\,V' },
      { label: 'Nguyên lý Pa-xcan (Máy thủy lực)', expr: 'F1 / S1 = F2 / S2', latex: '\\frac{F_1}{S_1} = \\frac{F_2}{S_2}' }
    ]
  },
  {
    id: 'law-conservation-mech',
    name: 'Các Định luật Bảo toàn: Động lượng & Cơ năng',
    category: 'mechanics',
    grade: 'Cấp 2 & 3',
    svgKey: 'energy',
    accent: '#ff8c32',
    statement: 'Bảo toàn động lượng: Tổng động lượng của một hệ cô lập được bảo toàn. Bảo toàn cơ năng: Khi vật chuyển động trong trường trọng lực (hoặc lực đàn hồi) chỉ chịu tác dụng của các lực thế thì cơ năng của vật được bảo toàn.',
    conditions: [
      'Hệ cô lập (kín) là hệ không có ngoại lực tác dụng hoặc tổng ngoại lực bằng 0 (hoặc nội lực rất lớn so với ngoại lực trong va chạm).',
      'Khi có lực ma sát hay lực cản (lực không thế), cơ năng không bảo toàn mà biến thiên: W₂ − W₁ = A_cản.'
    ],
    formulas: [
      { label: 'Bảo toàn động lượng hệ 2 vật', expr: 'm1 v1 + m2 v2 = m1 v1\' + m2 v2\'', latex: 'm_1\\vec{v}_1 + m_2\\vec{v}_2 = m_1\\vec{v}_1\' + m_2\\vec{v}_2\'' },
      { label: 'Bảo toàn cơ năng', expr: '1/2 m v1^2 + m g h1 = 1/2 m v2^2 + m g h2', latex: '\\frac{1}{2}m v_1^2 + mgh_1 = \\frac{1}{2}m v_2^2 + mgh_2' }
    ]
  },

  // ==================== NHIỆT & KHÍ ====================
  {
    id: 'law-gas-processes',
    name: 'Định luật Bôi-lơ, Sác-lơ & Gay-Luy-xắc (Khí lý tưởng)',
    category: 'thermo',
    grade: 'Cấp 3',
    svgKey: 'gas',
    accent: '#ff3b6b',
    statement: 'Định luật Boyle (đẳng nhiệt): Với một lượng khí xác định ở nhiệt độ không đổi, áp suất tỉ lệ nghịch với thể tích. Định luật Charles (đẳng áp): Ở áp suất không đổi, thể tích tỉ lệ thuận với nhiệt độ tuyệt đối T. Định luật Gay-Lussac (đẳng tích): Ở thể tích không đổi, áp suất tỉ lệ thuận với nhiệt độ tuyệt đối T.',
    conditions: [
      'Áp dụng cho một khối lượng khí lý tưởng xác định (không rò rỉ khí).',
      'Nhiệt độ T bắt buộc phải đổi sang nhiệt độ tuyệt đối Kelvin: T(K) = t(°C) + 273.'
    ],
    formulas: [
      { label: 'Ba định luật đẳng quá trình', expr: 'pV = const ; V/T = const ; p/T = const', latex: 'p_1 V_1 = p_2 V_2 \\quad ; \\quad \\frac{V_1}{T_1} = \\frac{V_2}{T_2} \\quad ; \\quad \\frac{p_1}{T_1} = \\frac{p_2}{T_2}' }
    ]
  },
  {
    id: 'law-thermodynamics',
    name: 'Nguyên lý I & Nguyên lý II Nhiệt động lực học',
    category: 'thermo',
    grade: 'Cấp 3',
    svgKey: 'thermo',
    accent: '#ff8c32',
    statement: 'Nguyên lý I: Độ biến thiên nội năng của hệ bằng tổng công và nhiệt lượng mà hệ nhận được (ΔU = A + Q). Nguyên lý II: Nhiệt không thể tự truyền từ vật lạnh hơn sang vật nóng hơn; không thể chế tạo động cơ nhiệt hoạt động tuần hoàn có hiệu suất 100%.',
    conditions: [
      'Quy ước dấu Nguyên lý I: Q > 0 (hệ nhận nhiệt), Q < 0 (hệ truyền nhiệt); A > 0 (hệ nhận công), A < 0 (hệ thực hiện công).',
      'Động cơ nhiệt luôn cần 2 nguồn: nguồn nóng (T₁) và nguồn lạnh (T₂).'
    ],
    formulas: [
      { label: 'Nguyên lý I Nhiệt động lực học', expr: 'Delta U = A + Q', latex: '\\Delta U = A + Q' }
    ]
  },

  // ==================== ĐIỆN & TỪ ====================
  {
    id: 'law-coulomb',
    name: 'Định luật Cu-lông & Định luật Bảo toàn điện tích',
    category: 'electro',
    grade: 'Cấp 3',
    svgKey: 'coulomb',
    accent: '#b35cff',
    statement: 'Định luật Cu-lông: Lực hút hay đẩy giữa hai điện tích điểm đặt trong chân không có phương trùng đường thẳng nối hai điện tích, độ lớn tỉ lệ thuận với tích độ lớn hai điện tích và tỉ lệ nghịch với bình phương khoảng cách giữa chúng. Bảo toàn điện tích: Trong một hệ cô lập về điện, tổng đại số của các điện tích là không đổi.',
    conditions: [
      'Hai điện tích cùng dấu đẩy nhau, trái dấu hút nhau.',
      'Trong môi trường điện môi đồng chất hằng số ε, lực tương tác giảm đi ε lần so với trong chân không.'
    ],
    formulas: [
      { label: 'Lực Cu-lông', expr: 'F = k |q1 q2| / (eps r^2)', latex: 'F = k\\,\\frac{|q_1 q_2|}{\\varepsilon\\,r^2}' },
      { label: 'Bảo toàn điện tích khi chạm 2 quả cầu giống nhau', expr: 'q1\' = q2\' = (q1 + q2) / 2', latex: 'q_1\' = q_2\' = \\frac{q_1 + q_2}{2}' }
    ]
  },
  {
    id: 'law-ohm',
    name: 'Định luật Ôm (Đoạn mạch & Toàn mạch)',
    category: 'electro',
    grade: 'Cấp 2 & 3',
    svgKey: 'ohm',
    accent: '#00e5ff',
    statement: 'Cho đoạn mạch: Cường độ dòng điện chạy qua dây dẫn tỉ lệ thuận với hiệu điện thế đặt vào hai đầu dây và tỉ lệ nghịch với điện trở của dây. Cho toàn mạch: Cường độ dòng điện chạy trong mạch điện kín tỉ lệ thuận với suất điện động của nguồn và tỉ lệ nghịch với điện trở toàn phần của mạch.',
    conditions: [
      'Định luật Ôm đoạn mạch áp dụng cho vật dẫn kim loại ở nhiệt độ không đổi (điện trở thuần).',
      'Khi đoản mạch (R_N = 0), dòng điện đạt cực đại I = E / r rất lớn, dễ gây cháy nổ.'
    ],
    formulas: [
      { label: 'Đoạn mạch & Toàn mạch', expr: 'I = U / R ; I = E / (R_N + r)', latex: 'I = \\frac{U}{R} \\qquad ; \\qquad I = \\frac{\\mathscr{E}}{R_N + r}' }
    ]
  },
  {
    id: 'law-joule-lenz',
    name: 'Định luật Jun – Len-xơ',
    category: 'electro',
    grade: 'Cấp 2 & 3',
    svgKey: 'ohm',
    accent: '#ff8c32',
    statement: 'Nhiệt lượng tỏa ra ở dây dẫn khi có dòng điện chạy qua tỉ lệ thuận với bình phương cường độ dòng điện, với điện trở của dây dẫn và với thời gian dòng điện chạy qua.',
    conditions: [
      'Đơn vị: Q tính bằng Jun (J) khi I (A), R (Ω), t (s). Đổi sang calo: 1 J ≈ 0,24 cal.',
      'Nếu mạch chỉ chứa điện trở thuần thì toàn bộ điện năng chuyển hóa thành nhiệt năng (A = Q).'
    ],
    formulas: [
      { label: 'Biểu thức Jun – Len-xơ', expr: 'Q = I^2 R t', latex: 'Q = I^2\\,R\\,t \\;\\;(\\text{J}) \\qquad ; \\qquad Q = 0{,}24\\,I^2 R\\,t \\;\\;(\\text{cal})' }
    ]
  },
  {
    id: 'law-faraday-lenz',
    name: 'Định luật Fa-ra-đây & Định luật Len-xơ (Cảm ứng điện từ)',
    category: 'electro',
    grade: 'Cấp 2 & 3',
    svgKey: 'magnet',
    accent: '#ff4fd8',
    statement: 'Định luật Len-xơ: Dòng điện cảm ứng xuất hiện trong mạch kín có chiều sao cho từ trường cảm ứng có tác dụng chống lại sự biến thiên của từ thông ban đầu qua mạch kín. Định luật Fa-ra-đây: Độ lớn suất điện động cảm ứng xuất hiện trong mạch kín tỉ lệ với tốc độ biến thiên từ thông qua mạch kín đó.',
    conditions: [
      'Hiện tượng cảm ứng điện từ chỉ xuất hiện khi từ thông Φ qua mạch kín BIẾN THIÊN theo thời gian.',
      'Dấu trừ (−) trong công thức e_c = −ΔΦ/Δt thể hiện nội dung định luật Len-xơ.'
    ],
    formulas: [
      { label: 'Định luật Fa-ra-đây – Len-xơ', expr: 'e_c = - Delta Phi / Delta t', latex: 'e_c = -\\frac{\\Delta\\Phi}{\\Delta t} \\qquad ; \\qquad |e_c| = N\\left|\\frac{\\Delta\\Phi_1}{\\Delta t}\\right|' }
    ]
  },

  // ==================== QUANG & HẠT NHÂN ====================
  {
    id: 'law-reflection-refraction',
    name: 'Định luật Phản xạ & Định luật Khúc xạ ánh sáng',
    category: 'optics-modern',
    grade: 'Cấp 2 & 3',
    svgKey: 'optics',
    accent: '#ffd43b',
    statement: 'Phản xạ: Tia phản xạ nằm trong mặt phẳng tới và góc phản xạ bằng góc tới (i′ = i). Khúc xạ (Snell–Descartes): Tia khúc xạ nằm trong mặt phẳng tới, ở bên kia pháp tuyến so với tia tới; với hai môi trường trong suốt nhất định, tỉ số giữa sin góc tới và sin góc khúc xạ luôn không đổi.',
    conditions: [
      'Khi ánh sáng truyền từ môi trường chiết quang hơn (n₁ > n₂) sang chiết quang kém và góc tới i ≥ i_gh thì xảy ra phản xạ toàn phần.',
      'Ánh sáng truyền vuông góc với mặt phân cách (i = 0°) sẽ truyền thẳng (r = 0°).'
    ],
    formulas: [
      { label: 'Phản xạ & Khúc xạ ánh sáng', expr: 'i\' = i ; n1 sin i = n2 sin r', latex: 'i\' = i \\qquad ; \\qquad n_1\\sin i = n_2\\sin r \\iff \\frac{\\sin i}{\\sin r} = \\frac{n_2}{n_1}' }
    ]
  },
  {
    id: 'law-photoelectric',
    name: 'Định luật Quang điện & Thuyết lượng tử ánh sáng',
    category: 'optics-modern',
    grade: 'Cấp 3',
    svgKey: 'nuclear',
    accent: '#38e89e',
    statement: 'Ánh sáng được tạo thành bởi các hạt gọi là phôtôn; mỗi phôtôn có năng lượng ε = hf. Hiện tượng quang điện ngoài chỉ xảy ra khi bước sóng ánh sáng kích thích nhỏ hơn hoặc bằng giới hạn quang điện của kim loại (λ ≤ λ₀).',
    conditions: [
      'Phôtôn chỉ tồn tại ở trạng thái chuyển động với tốc độ c = 3·10⁸ m/s trong chân không, không có phôtôn đứng yên.',
      'Giới hạn quang điện λ₀ phụ thuộc hoàn toàn vào bản chất của kim loại làm catôt.'
    ],
    formulas: [
      { label: 'Điều kiện quang điện & Công thức Anh-xtanh', expr: 'lambda <= lambda0 = hc/A ; hc/lambda = A + 1/2 m v^2', latex: '\\lambda \\le \\lambda_0 = \\frac{hc}{A} \\qquad ; \\qquad \\frac{hc}{\\lambda} = A + \\frac{1}{2}m_e v_{0\\max}^2' }
    ]
  },
  {
    id: 'law-bohr',
    name: 'Hai Tiên đề Bo về cấu tạo nguyên tử',
    category: 'optics-modern',
    grade: 'Cấp 3',
    svgKey: 'nuclear',
    accent: '#00e5ff',
    statement: 'Tiên đề 1 (Trạng thái dừng): Nguyên tử chỉ tồn tại trong các trạng thái có năng lượng xác định gọi là trạng thái dừng; ở trạng thái dừng nguyên tử không bức xạ. Tiên đề 2 (Bức xạ & Hấp thụ): Khi chuyển từ trạng thái năng lượng cao E_n sang thấp E_m, nguyên tử phát ra 1 phôtôn có năng lượng đúng bằng hiệu E_n − E_m (và ngược lại khi hấp thụ).',
    conditions: [
      'Với nguyên tử Hiđrô, bán kính các quỹ đạo dừng tăng tỉ lệ với bình phương các số nguyên liên tiếp: r_n = n²·r₀ (K, L, M, N, O, P).',
      'Mức năng lượng nguyên tử Hiđrô: E_n = −13,6 / n² (eV).'
    ],
    formulas: [
      { label: 'Tiên đề Bo', expr: 'r_n = n^2 r0 ; E_n - E_m = hf', latex: 'r_n = n^2 r_0 \\qquad ; \\qquad \\varepsilon = hf = E_n - E_m \\qquad ; \\qquad E_n = -\\frac{13{,}6}{n^2}\\;(\\text{eV})' }
    ]
  },
  {
    id: 'law-nuclear-decay',
    name: 'Định luật Phóng xạ & Bảo toàn trong phản ứng hạt nhân',
    category: 'optics-modern',
    grade: 'Cấp 3',
    svgKey: 'nuclear',
    accent: '#ff3b6b',
    statement: 'Định luật phóng xạ: Trong quá trình phân rã, số hạt nhân phóng xạ giảm theo quy luật hàm số mũ theo thời gian. Trong mọi phản ứng hạt nhân luôn có 4 đại lượng bảo toàn: số nuclôn (số khối A), điện tích (Z), động lượng và năng lượng toàn phần.',
    conditions: [
      'Quá trình phóng xạ có tính tự phát và ngẫu nhiên, hoàn toàn KHÔNG phụ thuộc vào nhiệt độ, áp suất hay tác động bên ngoài.',
      'Chú ý: KHÔNG có định luật bảo toàn khối lượng nghỉ trong phản ứng hạt nhân.'
    ],
    formulas: [
      { label: 'Định luật phóng xạ', expr: 'N = N0 2^(-t/T) ; Delta N = N0 (1 - 2^(-t/T))', latex: 'N = N_0\\,2^{-\\frac{t}{T}} \\qquad ; \\qquad \\Delta N = N_0\\left(1 - 2^{-\\frac{t}{T}}\\right)' },
      { label: 'Bảo toàn số khối A & Điện tích Z', expr: 'A1 + A2 = A3 + A4 ; Z1 + Z2 = Z3 + Z4', latex: 'A_1 + A_2 = A_3 + A_4 \\qquad ; \\qquad Z_1 + Z_2 = Z_3 + Z_4' }
    ]
  }
];

export const PHYSICS_CONSTANTS: PhysicsConstantItem[] = [
  { name: 'Gia tốc rơi tự do chuẩn', symLatex: 'g', valLatex: '9{,}81 \\approx 10', unit: 'm/s²', note: 'Thường lấy 9,8 hoặc 10 m/s² trong bài tập' },
  { name: 'Hằng số hấp dẫn vũ trụ', symLatex: 'G', valLatex: '6{,}67 \\times 10^{-11}', unit: 'N·m²/kg²', note: 'Định luật vạn vật hấp dẫn Newton' },
  { name: 'Tốc độ ánh sáng trong chân không', symLatex: 'c', valLatex: '3 \\times 10^8', unit: 'm/s', note: 'Sóng điện từ, lượng tử, hạt nhân' },
  { name: 'Hằng số khí lý tưởng', symLatex: 'R', valLatex: '8{,}31', unit: 'J/(mol·K)', note: 'Hoặc 0,082 atm·L/(mol·K)' },
  { name: 'Số A-vô-ga-đrô', symLatex: 'N_A', valLatex: '6{,}022 \\times 10^{23}', unit: 'mol⁻¹', note: 'Số hạt trong 1 mol chất' },
  { name: 'Hằng số Bôn-xơ-man', symLatex: 'k_B', valLatex: '1{,}38 \\times 10^{-23}', unit: 'J/K', note: 'k_B = R / N_A (Động học chất khí)' },
  { name: 'Hằng số Cu-lông', symLatex: 'k', valLatex: '9 \\times 10^9', unit: 'N·m²/C²', note: 'Tương tác tĩnh điện trong chân không' },
  { name: 'Điện tích nguyên tố', symLatex: 'e', valLatex: '1{,}6 \\times 10^{-19}', unit: 'C', note: 'Độ lớn điện tích êlectron / prôtôn' },
  { name: 'Khối lượng êlectron', symLatex: 'm_e', valLatex: '9{,}1 \\times 10^{-31}', unit: 'kg', note: 'Quang điện, lực Lo-ren-xơ' },
  { name: 'Hằng số Plăng', symLatex: 'h', valLatex: '6{,}625 \\times 10^{-34}', unit: 'J·s', note: 'Năng lượng phôtôn ε = hf' },
  { name: 'Đơn vị năng lượng êlectron-vôn', symLatex: '1\\,\\text{eV}', valLatex: '1{,}6 \\times 10^{-19}', unit: 'J', note: '1 MeV = 10⁶ eV = 1,6·10⁻¹³ J' },
  { name: 'Đơn vị khối lượng nguyên tử', symLatex: '1\\,\\text{u}', valLatex: '931{,}5', unit: 'MeV/c²', note: '1 u ≈ 1,66055·10⁻²⁷ kg' },
  { name: 'Cường độ âm chuẩn', symLatex: 'I_0', valLatex: '10^{-12}', unit: 'W/m²', note: 'Mức cường độ âm 0 dB ở f = 1000 Hz' }
];

export const PHYSICS_UNIT_CATEGORIES: PhysicsUnitCategory[] = [
  {
    id: 'energy',
    name: 'Năng lượng & Công',
    baseHint: 'Đơn vị chuẩn SI: Jun (J) · 1 kWh = 3,6·10⁶ J',
    ladderNote: '1 cal = 4,186 J ; 1 kWh = 3 600 000 J ; 1 eV = 1,6·10⁻¹⁹ J ; 1 MeV = 10⁶ eV.',
    units: [
      { id: 'J', symbol: 'J', name: 'Jun (Joule)', toBase: 1 },
      { id: 'kJ', symbol: 'kJ', name: 'Kilôjun', toBase: 1000 },
      { id: 'MJ', symbol: 'MJ', name: 'Mêgajun', toBase: 1e6 },
      { id: 'cal', symbol: 'cal', name: 'Calo', toBase: 4.186 },
      { id: 'kcal', symbol: 'kcal', name: 'Kilôcalo', toBase: 4186 },
      { id: 'kWh', symbol: 'kWh', name: 'Kilôoát giờ (số điện)', toBase: 3.6e6 },
      { id: 'eV', symbol: 'eV', name: 'Êlectron-vôn', toBase: 1.6e-19 },
      { id: 'MeV', symbol: 'MeV', name: 'Mêga êlectron-vôn', toBase: 1.6e-13 }
    ]
  },
  {
    id: 'force',
    name: 'Lực',
    baseHint: 'Đơn vị chuẩn SI: Niu-tơn (N)',
    ladderNote: '1 kN = 1 000 N ; 1 kgf (kilôgam lực) ≈ 9,81 N ; 1 N = 10⁵ dyn.',
    units: [
      { id: 'N', symbol: 'N', name: 'Niu-tơn', toBase: 1 },
      { id: 'kN', symbol: 'kN', name: 'Kilô niu-tơn', toBase: 1000 },
      { id: 'MN', symbol: 'MN', name: 'Mêga niu-tơn', toBase: 1e6 },
      { id: 'mN', symbol: 'mN', name: 'Mili niu-tơn', toBase: 1e-3 },
      { id: 'kgf', symbol: 'kgf', name: 'Kilôgam lực', toBase: 9.80665 },
      { id: 'dyn', symbol: 'dyn', name: 'Đin (CGS)', toBase: 1e-5 }
    ]
  },
  {
    id: 'power',
    name: 'Công suất',
    baseHint: 'Đơn vị chuẩn SI: Oát (W = J/s)',
    ladderNote: '1 kW = 1 000 W ; 1 MW = 10⁶ W ; 1 HP (mã lực) ≈ 745,7 W.',
    units: [
      { id: 'W', symbol: 'W', name: 'Oát (Watt)', toBase: 1 },
      { id: 'mW', symbol: 'mW', name: 'Mili oát', toBase: 1e-3 },
      { id: 'kW', symbol: 'kW', name: 'Kilôoát', toBase: 1000 },
      { id: 'MW', symbol: 'MW', name: 'Mêgaoát', toBase: 1e6 },
      { id: 'HP', symbol: 'HP', name: 'Mã lực (Horsepower)', toBase: 745.7 }
    ]
  },
  {
    id: 'pressure',
    name: 'Áp suất',
    baseHint: 'Đơn vị chuẩn SI: Pa-xcan (Pa = N/m²)',
    ladderNote: '1 atm = 101 325 Pa = 760 mmHg ≈ 1,013 bar ; 1 bar = 10⁵ Pa.',
    units: [
      { id: 'Pa', symbol: 'Pa', name: 'Pa-xcan (N/m²)', toBase: 1 },
      { id: 'kPa', symbol: 'kPa', name: 'Kilô pa-xcan', toBase: 1000 },
      { id: 'MPa', symbol: 'MPa', name: 'Mêga pa-xcan', toBase: 1e6 },
      { id: 'atm', symbol: 'atm', name: 'Át-mốt-phe chuẩn', toBase: 101325 },
      { id: 'bar', symbol: 'bar', name: 'Bar', toBase: 1e5 },
      { id: 'mmHg', symbol: 'mmHg', name: 'Milimét thủy ngân (Torr)', toBase: 133.322368 }
    ]
  },
  {
    id: 'temperature',
    name: 'Nhiệt độ',
    baseHint: 'T(K) = t(°C) + 273,15 · t(°F) = 1,8·t(°C) + 32',
    ladderNote: 'Thang Kelvin là thang nhiệt độ tuyệt đối dùng trong các công thức chất khí lý tưởng.',
    isTemp: true,
    units: [
      { id: 'C', symbol: '°C', name: 'Độ C (Celsius)', toBase: 1 },
      { id: 'K', symbol: 'K', name: 'Độ K (Kelvin)', toBase: 1 },
      { id: 'F', symbol: '°F', name: 'Độ F (Fahrenheit)', toBase: 1 }
    ]
  },
  {
    id: 'frequency',
    name: 'Tần số & Bước sóng',
    baseHint: 'Đơn vị chuẩn SI: Héc (Hz = s⁻¹)',
    ladderNote: '1 kHz = 10³ Hz ; 1 MHz = 10⁶ Hz ; 1 GHz = 10⁹ Hz ; 1 vòng/phút (rpm) = 1/60 Hz.',
    units: [
      { id: 'Hz', symbol: 'Hz', name: 'Héc (Hertz)', toBase: 1 },
      { id: 'kHz', symbol: 'kHz', name: 'Kilôhéc', toBase: 1e3 },
      { id: 'MHz', symbol: 'MHz', name: 'Mêgahéc', toBase: 1e6 },
      { id: 'GHz', symbol: 'GHz', name: 'Gigahéc', toBase: 1e9 },
      { id: 'rpm', symbol: 'vòng/phút', name: 'Vòng trên phút (RPM)', toBase: 1 / 60 }
    ]
  }
];
