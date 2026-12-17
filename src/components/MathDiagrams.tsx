interface MathDiagramProps {
  svgKey: string;
  size?: 'card' | 'hero';
}

export function MathDiagram({ svgKey, size = 'card' }: MathDiagramProps) {
  const cls = `math-svg-diagram is-${size}`;

  switch (svgKey) {
    case 'triangle':
      return (
        <svg className={cls} viewBox="0 0 120 76" fill="none" aria-hidden="true">
          <polygon points="20,58 102,58 54,14" stroke="#00e5ff" strokeWidth="1.9" fill="rgba(0,229,255,0.1)" />
          <line x1="54" y1="14" x2="54" y2="58" stroke="#ffd43b" strokeWidth="1.35" strokeDasharray="3 2.5" />
          <line x1="54" y1="14" x2="61" y2="58" stroke="#38e89e" strokeWidth="1.15" strokeDasharray="2 2.5" opacity="0.85" />
          <rect x="54" y="52" width="6" height="6" stroke="#ffd43b" strokeWidth="1.1" />
          <circle cx="54" cy="14" r="1.8" fill="#f8fafc" />
          <circle cx="20" cy="58" r="1.8" fill="#f8fafc" />
          <circle cx="102" cy="58" r="1.8" fill="#f8fafc" />
          <text x="51" y="10" fill="#f8fafc" fontSize="9" fontWeight="700" fontFamily="JetBrains Mono">A</text>
          <text x="10" y="64" fill="#f8fafc" fontSize="9" fontWeight="700" fontFamily="JetBrains Mono">B</text>
          <text x="105" y="64" fill="#f8fafc" fontSize="9" fontWeight="700" fontFamily="JetBrains Mono">C</text>
          <text x="48" y="70" fill="#ffd43b" fontSize="8.5" fontWeight="700" fontFamily="JetBrains Mono">H</text>
          <text x="61" y="70" fill="#38e89e" fontSize="8.5" fontWeight="700" fontFamily="JetBrains Mono">M</text>
        </svg>
      );
    case 'right-triangle':
      return (
        <svg className={cls} viewBox="0 0 120 76" fill="none" aria-hidden="true">
          <polygon points="24,58 100,58 24,14" stroke="#38e89e" strokeWidth="1.9" fill="rgba(56,232,158,0.1)" />
          <rect x="24" y="50" width="8" height="8" stroke="#00e5ff" strokeWidth="1.25" />
          <line x1="24" y1="58" x2="43.1" y2="25.1" stroke="#ffd43b" strokeWidth="1.4" strokeDasharray="3 2.5" />
          <path d="M40.3 29.8 L45.0 32.5 L47.7 27.8" stroke="#ffd43b" strokeWidth="1.1" />
          <circle cx="24" cy="58" r="1.8" fill="#f8fafc" />
          <circle cx="24" cy="14" r="1.8" fill="#f8fafc" />
          <circle cx="100" cy="58" r="1.8" fill="#f8fafc" />
          <circle cx="43.1" cy="25.1" r="1.6" fill="#ffd43b" />
          <text x="13" y="64" fill="#f8fafc" fontSize="9" fontWeight="700" fontFamily="JetBrains Mono">A</text>
          <text x="14" y="15" fill="#f8fafc" fontSize="9" fontWeight="700" fontFamily="JetBrains Mono">B</text>
          <text x="103" y="64" fill="#f8fafc" fontSize="9" fontWeight="700" fontFamily="JetBrains Mono">C</text>
          <text x="46" y="23" fill="#ffd43b" fontSize="8.5" fontWeight="700" fontFamily="JetBrains Mono">H</text>
        </svg>
      );
    case 'equilateral':
      return (
        <svg className={cls} viewBox="0 0 120 76" fill="none" aria-hidden="true">
          <polygon points="60,12 26,58 94,58" stroke="#ffd43b" strokeWidth="1.9" fill="rgba(255,212,59,0.1)" />
          <line x1="60" y1="12" x2="60" y2="58" stroke="#00e5ff" strokeWidth="1.35" strokeDasharray="3 2.5" />
          <rect x="60" y="52" width="6" height="6" stroke="#00e5ff" strokeWidth="1.1" />
          <circle cx="60" cy="12" r="1.8" fill="#f8fafc" />
          <circle cx="26" cy="58" r="1.8" fill="#f8fafc" />
          <circle cx="94" cy="58" r="1.8" fill="#f8fafc" />
          <text x="57" y="9" fill="#f8fafc" fontSize="9" fontWeight="700" fontFamily="JetBrains Mono">A</text>
          <text x="16" y="64" fill="#f8fafc" fontSize="9" fontWeight="700" fontFamily="JetBrains Mono">B</text>
          <text x="97" y="64" fill="#f8fafc" fontSize="9" fontWeight="700" fontFamily="JetBrains Mono">C</text>
          <text x="57" y="70" fill="#00e5ff" fontSize="8.5" fontWeight="700" fontFamily="JetBrains Mono">H</text>
        </svg>
      );
    case 'square':
      return (
        <svg className={cls} viewBox="0 0 120 76" fill="none" aria-hidden="true">
          <rect x="26" y="16" width="68" height="44" stroke="#3b82f6" strokeWidth="1.9" fill="rgba(59,130,246,0.12)" />
          <line x1="26" y1="16" x2="94" y2="60" stroke="#ffd43b" strokeWidth="1.35" strokeDasharray="4 3" />
          <line x1="94" y1="16" x2="26" y2="60" stroke="#00e5ff" strokeWidth="1.1" strokeDasharray="3 3" opacity="0.65" />
          <rect x="26" y="52" width="8" height="8" stroke="#38e89e" strokeWidth="1.2" />
          <circle cx="60" cy="38" r="2" fill="#ffd43b" />
          <text x="15" y="17" fill="#f8fafc" fontSize="9" fontWeight="700" fontFamily="JetBrains Mono">A</text>
          <text x="97" y="17" fill="#f8fafc" fontSize="9" fontWeight="700" fontFamily="JetBrains Mono">B</text>
          <text x="97" y="66" fill="#f8fafc" fontSize="9" fontWeight="700" fontFamily="JetBrains Mono">C</text>
          <text x="15" y="66" fill="#f8fafc" fontSize="9" fontWeight="700" fontFamily="JetBrains Mono">D</text>
          <text x="57" y="33" fill="#ffd43b" fontSize="8" fontWeight="700" fontFamily="JetBrains Mono">O</text>
        </svg>
      );
    case 'rhombus':
      return (
        <svg className={cls} viewBox="0 0 120 76" fill="none" aria-hidden="true">
          <polygon points="60,12 98,38 60,64 22,38" stroke="#ff4fd8" strokeWidth="1.9" fill="rgba(255,79,216,0.1)" />
          <line x1="22" y1="38" x2="98" y2="38" stroke="#00e5ff" strokeWidth="1.3" strokeDasharray="3 3" />
          <line x1="60" y1="12" x2="60" y2="64" stroke="#ffd43b" strokeWidth="1.3" strokeDasharray="3 3" />
          <rect x="60" y="32" width="6" height="6" stroke="#38e89e" strokeWidth="1.1" />
          <text x="57" y="9" fill="#f8fafc" fontSize="9" fontWeight="700" fontFamily="JetBrains Mono">A</text>
          <text x="101" y="41" fill="#f8fafc" fontSize="9" fontWeight="700" fontFamily="JetBrains Mono">B</text>
          <text x="57" y="74" fill="#f8fafc" fontSize="9" fontWeight="700" fontFamily="JetBrains Mono">C</text>
          <text x="12" y="41" fill="#f8fafc" fontSize="9" fontWeight="700" fontFamily="JetBrains Mono">D</text>
        </svg>
      );
    case 'trapezoid':
      return (
        <svg className={cls} viewBox="0 0 120 76" fill="none" aria-hidden="true">
          <polygon points="36,16 84,16 102,58 18,58" stroke="#ff8c32" strokeWidth="1.9" fill="rgba(255,140,50,0.1)" />
          <line x1="27" y1="37" x2="93" y2="37" stroke="#38e89e" strokeWidth="1.5" strokeDasharray="4 2.5" />
          <line x1="36" y1="16" x2="36" y2="58" stroke="#ffd43b" strokeWidth="1.25" strokeDasharray="2.5 2.5" />
          <rect x="36" y="52" width="6" height="6" stroke="#ffd43b" strokeWidth="1.1" />
          <text x="27" y="13" fill="#f8fafc" fontSize="9" fontWeight="700" fontFamily="JetBrains Mono">A</text>
          <text x="86" y="13" fill="#f8fafc" fontSize="9" fontWeight="700" fontFamily="JetBrains Mono">B</text>
          <text x="105" y="63" fill="#f8fafc" fontSize="9" fontWeight="700" fontFamily="JetBrains Mono">C</text>
          <text x="9" y="63" fill="#f8fafc" fontSize="9" fontWeight="700" fontFamily="JetBrains Mono">D</text>
          <text x="33" y="70" fill="#ffd43b" fontSize="8.5" fontWeight="700" fontFamily="JetBrains Mono">H</text>
          <text x="16" y="39" fill="#38e89e" fontSize="8" fontWeight="700" fontFamily="JetBrains Mono">M</text>
          <text x="96" y="39" fill="#38e89e" fontSize="8" fontWeight="700" fontFamily="JetBrains Mono">N</text>
        </svg>
      );
    case 'polygon':
      return (
        <svg className={cls} viewBox="0 0 120 76" fill="none" aria-hidden="true">
          <polygon points="60,11 87,24 87,52 60,65 33,52 33,24" stroke="#b35cff" strokeWidth="1.9" fill="rgba(179,92,255,0.12)" />
          <circle cx="60" cy="38" r="2.4" fill="#ffd43b" />
          <line x1="60" y1="38" x2="87" y2="24" stroke="#ffd43b" strokeWidth="1.3" strokeDasharray="3 2.5" />
          <text x="57" y="8" fill="#f8fafc" fontSize="8.5" fontWeight="700" fontFamily="JetBrains Mono">A</text>
          <text x="91" y="26" fill="#f8fafc" fontSize="8.5" fontWeight="700" fontFamily="JetBrains Mono">B</text>
          <text x="91" y="56" fill="#f8fafc" fontSize="8.5" fontWeight="700" fontFamily="JetBrains Mono">C</text>
          <text x="57" y="74" fill="#f8fafc" fontSize="8.5" fontWeight="700" fontFamily="JetBrains Mono">D</text>
          <text x="23" y="56" fill="#f8fafc" fontSize="8.5" fontWeight="700" fontFamily="JetBrains Mono">E</text>
          <text x="23" y="26" fill="#f8fafc" fontSize="8.5" fontWeight="700" fontFamily="JetBrains Mono">F</text>
          <text x="50" y="42" fill="#ffd43b" fontSize="8" fontWeight="700" fontFamily="JetBrains Mono">O</text>
        </svg>
      );
    case 'circle':
      return (
        <svg className={cls} viewBox="0 0 120 76" fill="none" aria-hidden="true">
          <circle cx="60" cy="38" r="25" stroke="#ff3b6b" strokeWidth="1.9" fill="rgba(255,59,107,0.08)" />
          <path d="M60 38 L85 38 A25 25 0 0 0 72.5 16.3 Z" fill="rgba(255,212,59,0.24)" stroke="#ffd43b" strokeWidth="1.45" />
          <circle cx="60" cy="38" r="2.5" fill="#fff" />
          <text x="49" y="43" fill="#f8fafc" fontSize="8.5" fontWeight="700" fontFamily="JetBrains Mono">O</text>
          <text x="88" y="41" fill="#ffd43b" fontSize="8.5" fontWeight="700" fontFamily="JetBrains Mono">A</text>
          <text x="74" y="13" fill="#ffd43b" fontSize="8.5" fontWeight="700" fontFamily="JetBrains Mono">B</text>
        </svg>
      );
    case 'cube':
      return (
        <svg className={cls} viewBox="0 0 120 76" fill="none" aria-hidden="true">
          <rect x="28" y="25" width="44" height="35" stroke="#00e5ff" strokeWidth="1.75" fill="rgba(0,229,255,0.08)" />
          <polygon points="28,25 48,13 92,13 72,25" stroke="#00e5ff" strokeWidth="1.75" fill="rgba(0,229,255,0.14)" />
          <polygon points="72,25 92,13 92,48 72,60" stroke="#00e5ff" strokeWidth="1.75" fill="rgba(0,229,255,0.06)" />
          <line x1="28" y1="60" x2="92" y2="13" stroke="#ffd43b" strokeWidth="1.35" strokeDasharray="3 2.5" />
          <text x="18" y="64" fill="#f8fafc" fontSize="8.5" fontWeight="700" fontFamily="JetBrains Mono">A</text>
          <text x="72" y="69" fill="#f8fafc" fontSize="8.5" fontWeight="700" fontFamily="JetBrains Mono">B</text>
          <text x="95" y="51" fill="#f8fafc" fontSize="8.5" fontWeight="700" fontFamily="JetBrains Mono">C</text>
          <text x="95" y="15" fill="#ffd43b" fontSize="8.5" fontWeight="700" fontFamily="JetBrains Mono">C′</text>
          <text x="14" y="26" fill="#f8fafc" fontSize="8.5" fontWeight="700" fontFamily="JetBrains Mono">A′</text>
        </svg>
      );
    case 'prism':
      return (
        <svg className={cls} viewBox="0 0 120 76" fill="none" aria-hidden="true">
          <polygon points="36,18 84,12 68,27" stroke="#38e89e" strokeWidth="1.75" fill="rgba(56,232,158,0.14)" />
          <line x1="36" y1="18" x2="36" y2="56" stroke="#38e89e" strokeWidth="1.75" />
          <line x1="84" y1="12" x2="84" y2="50" stroke="#38e89e" strokeWidth="1.75" />
          <line x1="68" y1="27" x2="68" y2="65" stroke="#38e89e" strokeWidth="1.75" />
          <polyline points="36,56 68,65 84,50" stroke="#38e89e" strokeWidth="1.75" />
          <line x1="36" y1="56" x2="84" y2="50" stroke="#38e89e" strokeWidth="1.15" strokeDasharray="3 3" />
          <text x="24" y="59" fill="#f8fafc" fontSize="8.5" fontWeight="700" fontFamily="JetBrains Mono">A</text>
          <text x="69" y="73" fill="#f8fafc" fontSize="8.5" fontWeight="700" fontFamily="JetBrains Mono">B</text>
          <text x="87" y="54" fill="#f8fafc" fontSize="8.5" fontWeight="700" fontFamily="JetBrains Mono">C</text>
          <text x="21" y="20" fill="#ffd43b" fontSize="8.5" fontWeight="700" fontFamily="JetBrains Mono">A′</text>
          <text x="87" y="15" fill="#ffd43b" fontSize="8.5" fontWeight="700" fontFamily="JetBrains Mono">C′</text>
        </svg>
      );
    case 'pyramid':
      return (
        <svg className={cls} viewBox="0 0 120 76" fill="none" aria-hidden="true">
          <polygon points="60,12 24,56 68,64 98,48" stroke="#ffd43b" strokeWidth="1.75" fill="rgba(255,212,59,0.08)" />
          <line x1="60" y1="12" x2="68" y2="64" stroke="#ffd43b" strokeWidth="1.75" />
          <line x1="24" y1="56" x2="98" y2="48" stroke="#ffd43b" strokeWidth="1.15" strokeDasharray="3 3" />
          <line x1="60" y1="12" x2="60" y2="52" stroke="#00e5ff" strokeWidth="1.4" strokeDasharray="3 2" />
          <rect x="60" y="46" width="5.5" height="5.5" stroke="#00e5ff" strokeWidth="1.05" />
          <text x="57" y="9" fill="#ffd43b" fontSize="9" fontWeight="700" fontFamily="JetBrains Mono">S</text>
          <text x="14" y="60" fill="#f8fafc" fontSize="8.5" fontWeight="700" fontFamily="JetBrains Mono">A</text>
          <text x="68" y="73" fill="#f8fafc" fontSize="8.5" fontWeight="700" fontFamily="JetBrains Mono">B</text>
          <text x="101" y="51" fill="#f8fafc" fontSize="8.5" fontWeight="700" fontFamily="JetBrains Mono">C</text>
          <text x="50" y="52" fill="#00e5ff" fontSize="8" fontWeight="700" fontFamily="JetBrains Mono">H</text>
        </svg>
      );
    case 'cylinder':
      return (
        <svg className={cls} viewBox="0 0 120 76" fill="none" aria-hidden="true">
          <ellipse cx="60" cy="18" rx="27" ry="8" stroke="#3b82f6" strokeWidth="1.75" fill="rgba(59,130,246,0.14)" />
          <line x1="33" y1="18" x2="33" y2="56" stroke="#3b82f6" strokeWidth="1.75" />
          <line x1="87" y1="18" x2="87" y2="56" stroke="#3b82f6" strokeWidth="1.75" />
          <path d="M33 56 A27 8 0 0 0 87 56" stroke="#3b82f6" strokeWidth="1.75" />
          <path d="M33 56 A27 8 0 0 1 87 56" stroke="#3b82f6" strokeWidth="1.15" strokeDasharray="3 3" />
          <line x1="60" y1="18" x2="60" y2="56" stroke="#ffd43b" strokeWidth="1.35" strokeDasharray="3 2.5" />
          <line x1="60" y1="56" x2="87" y2="56" stroke="#38e89e" strokeWidth="1.4" />
          <text x="54" y="13" fill="#ffd43b" fontSize="8.5" fontWeight="700" fontFamily="JetBrains Mono">O′</text>
          <text x="51" y="60" fill="#ffd43b" fontSize="8.5" fontWeight="700" fontFamily="JetBrains Mono">O</text>
          <text x="90" y="59" fill="#f8fafc" fontSize="8.5" fontWeight="700" fontFamily="JetBrains Mono">A</text>
          <text x="90" y="21" fill="#f8fafc" fontSize="8.5" fontWeight="700" fontFamily="JetBrains Mono">A′</text>
        </svg>
      );
    case 'cone':
      return (
        <svg className={cls} viewBox="0 0 120 76" fill="none" aria-hidden="true">
          <line x1="60" y1="12" x2="28" y2="56" stroke="#ff4fd8" strokeWidth="1.75" />
          <line x1="60" y1="12" x2="92" y2="56" stroke="#ff4fd8" strokeWidth="1.75" />
          <path d="M28 56 A32 9 0 0 0 92 56" stroke="#ff4fd8" strokeWidth="1.75" />
          <path d="M28 56 A32 9 0 0 1 92 56" stroke="#ff4fd8" strokeWidth="1.15" strokeDasharray="3 3" />
          <line x1="60" y1="12" x2="60" y2="56" stroke="#ffd43b" strokeWidth="1.35" strokeDasharray="3 2.5" />
          <line x1="60" y1="56" x2="92" y2="56" stroke="#00e5ff" strokeWidth="1.4" />
          <rect x="60" y="50" width="6" height="6" stroke="#00e5ff" strokeWidth="1.1" />
          <text x="57" y="9" fill="#ffd43b" fontSize="9" fontWeight="700" fontFamily="JetBrains Mono">S</text>
          <text x="50" y="60" fill="#ffd43b" fontSize="8.5" fontWeight="700" fontFamily="JetBrains Mono">O</text>
          <text x="95" y="59" fill="#f8fafc" fontSize="8.5" fontWeight="700" fontFamily="JetBrains Mono">A</text>
        </svg>
      );
    case 'sphere':
      return (
        <svg className={cls} viewBox="0 0 120 76" fill="none" aria-hidden="true">
          <circle cx="60" cy="38" r="25" stroke="#38e89e" strokeWidth="1.8" fill="rgba(56,232,158,0.1)" />
          <ellipse cx="60" cy="38" rx="25" ry="8.5" stroke="#38e89e" strokeWidth="1.15" strokeDasharray="3 3" />
          <circle cx="60" cy="38" r="2.5" fill="#ffd43b" />
          <line x1="60" y1="38" x2="82" y2="25" stroke="#ffd43b" strokeWidth="1.6" />
          <text x="50" y="44" fill="#ffd43b" fontSize="8.5" fontWeight="700" fontFamily="JetBrains Mono">O</text>
          <text x="85" y="24" fill="#f8fafc" fontSize="8.5" fontWeight="700" fontFamily="JetBrains Mono">A</text>
        </svg>
      );
    case 'oxy':
      return (
        <svg className={cls} viewBox="0 0 120 76" fill="none" aria-hidden="true">
          <line x1="16" y1="58" x2="108" y2="58" stroke="#94a3b8" strokeWidth="1.3" />
          <line x1="34" y1="10" x2="34" y2="68" stroke="#94a3b8" strokeWidth="1.3" />
          <line x1="22" y1="50" x2="98" y2="16" stroke="#00e5ff" strokeWidth="1.95" />
          <circle cx="52" cy="37" r="2.8" fill="#ffd43b" />
          <circle cx="82" cy="23" r="2.8" fill="#38e89e" />
          <text x="48" y="30" fill="#ffd43b" fontSize="8.5" fontWeight="700" fontFamily="JetBrains Mono">A</text>
          <text x="81" y="17" fill="#38e89e" fontSize="8.5" fontWeight="700" fontFamily="JetBrains Mono">B</text>
          <text x="100" y="68" fill="#94a3b8" fontSize="8.5" fontFamily="JetBrains Mono">x</text>
          <text x="24" y="16" fill="#94a3b8" fontSize="8.5" fontFamily="JetBrains Mono">y</text>
        </svg>
      );
    case 'oxyz':
      return (
        <svg className={cls} viewBox="0 0 120 76" fill="none" aria-hidden="true">
          <line x1="56" y1="44" x2="56" y2="10" stroke="#94a3b8" strokeWidth="1.4" />
          <line x1="56" y1="44" x2="104" y2="44" stroke="#94a3b8" strokeWidth="1.4" />
          <line x1="56" y1="44" x2="26" y2="65" stroke="#94a3b8" strokeWidth="1.4" />
          <line x1="56" y1="44" x2="86" y2="22" stroke="#b35cff" strokeWidth="1.95" />
          <circle cx="86" cy="22" r="3" fill="#ffd43b" />
          <text x="90" y="20" fill="#ffd43b" fontSize="8.5" fontWeight="700" fontFamily="JetBrains Mono">M</text>
          <text x="60" y="15" fill="#cbd5e1" fontSize="8" fontFamily="JetBrains Mono">z</text>
          <text x="100" y="55" fill="#cbd5e1" fontSize="8" fontFamily="JetBrains Mono">y</text>
          <text x="18" y="69" fill="#cbd5e1" fontSize="8" fontFamily="JetBrains Mono">x</text>
        </svg>
      );
    case 'median':
      return (
        <svg className={cls} viewBox="0 0 120 76" fill="none" aria-hidden="true">
          <polygon points="58,12 20,58 98,58" stroke="#94a3b8" strokeWidth="1.5" fill="rgba(0,229,255,0.06)" />
          <line x1="58" y1="12" x2="59" y2="58" stroke="#00e5ff" strokeWidth="1.9" />
          <line x1="20" y1="58" x2="78" y2="35" stroke="#00e5ff" strokeWidth="1.3" opacity="0.65" />
          <line x1="98" y1="58" x2="39" y2="35" stroke="#00e5ff" strokeWidth="1.3" opacity="0.65" />
          <circle cx="59" cy="43" r="3.2" fill="#ffd43b" />
          <text x="55" y="9" fill="#f8fafc" fontSize="8.5" fontWeight="700" fontFamily="JetBrains Mono">A</text>
          <text x="10" y="63" fill="#f8fafc" fontSize="8.5" fontWeight="700" fontFamily="JetBrains Mono">B</text>
          <text x="101" y="63" fill="#f8fafc" fontSize="8.5" fontWeight="700" fontFamily="JetBrains Mono">C</text>
          <text x="56" y="70" fill="#00e5ff" fontSize="8.5" fontWeight="700" fontFamily="JetBrains Mono">M</text>
          <text x="64" y="45" fill="#ffd43b" fontSize="8.5" fontWeight="700" fontFamily="JetBrains Mono">G</text>
        </svg>
      );
    case 'bisector':
      return (
        <svg className={cls} viewBox="0 0 120 76" fill="none" aria-hidden="true">
          <polygon points="60,12 20,58 100,58" stroke="#94a3b8" strokeWidth="1.5" fill="rgba(255,79,216,0.06)" />
          <circle cx="60" cy="43" r="15" stroke="#38e89e" strokeWidth="1.3" strokeDasharray="3 2" />
          <line x1="60" y1="12" x2="60" y2="58" stroke="#ff4fd8" strokeWidth="1.9" />
          <circle cx="60" cy="43" r="3" fill="#ff4fd8" />
          <text x="57" y="9" fill="#f8fafc" fontSize="8.5" fontWeight="700" fontFamily="JetBrains Mono">A</text>
          <text x="10" y="63" fill="#f8fafc" fontSize="8.5" fontWeight="700" fontFamily="JetBrains Mono">B</text>
          <text x="103" y="63" fill="#f8fafc" fontSize="8.5" fontWeight="700" fontFamily="JetBrains Mono">C</text>
          <text x="57" y="70" fill="#ff4fd8" fontSize="8.5" fontWeight="700" fontFamily="JetBrains Mono">D</text>
          <text x="65" y="45" fill="#ff4fd8" fontSize="8.5" fontWeight="700" fontFamily="JetBrains Mono">I</text>
        </svg>
      );
    case 'perp-bisector':
      return (
        <svg className={cls} viewBox="0 0 120 76" fill="none" aria-hidden="true">
          <circle cx="60" cy="38" r="25" stroke="#00e5ff" strokeWidth="1.25" strokeDasharray="3 3" />
          <polygon points="60,13 36,48 84,48" stroke="#cbd5e1" strokeWidth="1.5" fill="rgba(255,212,59,0.06)" />
          <line x1="60" y1="22" x2="60" y2="66" stroke="#ffd43b" strokeWidth="1.8" />
          <circle cx="60" cy="38" r="3" fill="#ffd43b" />
          <text x="57" y="9" fill="#f8fafc" fontSize="8.5" fontWeight="700" fontFamily="JetBrains Mono">A</text>
          <text x="26" y="53" fill="#f8fafc" fontSize="8.5" fontWeight="700" fontFamily="JetBrains Mono">B</text>
          <text x="87" y="53" fill="#f8fafc" fontSize="8.5" fontWeight="700" fontFamily="JetBrains Mono">C</text>
          <text x="65" y="36" fill="#ffd43b" fontSize="8.5" fontWeight="700" fontFamily="JetBrains Mono">O</text>
        </svg>
      );
    case 'altitude':
      return (
        <svg className={cls} viewBox="0 0 120 76" fill="none" aria-hidden="true">
          <polygon points="52,12 18,58 100,58" stroke="#94a3b8" strokeWidth="1.5" fill="rgba(255,59,107,0.06)" />
          <line x1="52" y1="12" x2="52" y2="58" stroke="#ff3b6b" strokeWidth="1.9" />
          <rect x="52" y="51" width="7" height="7" stroke="#ff3b6b" strokeWidth="1.2" />
          <line x1="18" y1="58" x2="74" y2="33" stroke="#ff3b6b" strokeWidth="1.35" opacity="0.65" />
          <circle cx="52" cy="43" r="3" fill="#ffd43b" />
          <text x="49" y="9" fill="#f8fafc" fontSize="8.5" fontWeight="700" fontFamily="JetBrains Mono">A</text>
          <text x="9" y="63" fill="#f8fafc" fontSize="8.5" fontWeight="700" fontFamily="JetBrains Mono">B</text>
          <text x="103" y="63" fill="#f8fafc" fontSize="8.5" fontWeight="700" fontFamily="JetBrains Mono">C</text>
          <text x="57" y="42" fill="#ffd43b" fontSize="8.5" fontWeight="700" fontFamily="JetBrains Mono">H</text>
        </svg>
      );
    case 'midsegment':
      return (
        <svg className={cls} viewBox="0 0 120 76" fill="none" aria-hidden="true">
          <polygon points="60,12 20,58 100,58" stroke="#94a3b8" strokeWidth="1.5" fill="rgba(56,232,158,0.06)" />
          <line x1="40" y1="35" x2="80" y2="35" stroke="#38e89e" strokeWidth="2.1" />
          <circle cx="40" cy="35" r="2.8" fill="#38e89e" />
          <circle cx="80" cy="35" r="2.8" fill="#38e89e" />
          <text x="57" y="9" fill="#f8fafc" fontSize="8.5" fontWeight="700" fontFamily="JetBrains Mono">A</text>
          <text x="10" y="63" fill="#f8fafc" fontSize="8.5" fontWeight="700" fontFamily="JetBrains Mono">B</text>
          <text x="103" y="63" fill="#f8fafc" fontSize="8.5" fontWeight="700" fontFamily="JetBrains Mono">C</text>
          <text x="27" y="36" fill="#38e89e" fontSize="8.5" fontWeight="700" fontFamily="JetBrains Mono">M</text>
          <text x="85" y="36" fill="#38e89e" fontSize="8.5" fontWeight="700" fontFamily="JetBrains Mono">N</text>
        </svg>
      );
    case 'parallel':
      return (
        <svg className={cls} viewBox="0 0 120 76" fill="none" aria-hidden="true">
          <line x1="16" y1="25" x2="104" y2="25" stroke="#00e5ff" strokeWidth="1.95" />
          <line x1="16" y1="52" x2="104" y2="52" stroke="#00e5ff" strokeWidth="1.95" />
          <line x1="38" y1="8" x2="82" y2="68" stroke="#ffd43b" strokeWidth="1.75" />
          <text x="18" y="20" fill="#00e5ff" fontSize="8.5" fontWeight="700" fontFamily="JetBrains Mono">AB</text>
          <text x="18" y="64" fill="#00e5ff" fontSize="8.5" fontWeight="700" fontFamily="JetBrains Mono">CD</text>
        </svg>
      );
    case 'perpendicular':
      return (
        <svg className={cls} viewBox="0 0 120 76" fill="none" aria-hidden="true">
          <polygon points="18,58 96,58 108,37 30,37" stroke="#94a3b8" strokeWidth="1.35" fill="rgba(148,163,184,0.09)" />
          <line x1="60" y1="12" x2="60" y2="49" stroke="#38e89e" strokeWidth="2.1" />
          <rect x="60" y="41" width="8" height="8" stroke="#ffd43b" strokeWidth="1.25" />
          <text x="64" y="15" fill="#38e89e" fontSize="8.5" fontWeight="700" fontFamily="JetBrains Mono">S</text>
          <text x="50" y="54" fill="#ffd43b" fontSize="8.5" fontWeight="700" fontFamily="JetBrains Mono">H</text>
        </svg>
      );
    case 'skew':
      return (
        <svg className={cls} viewBox="0 0 120 76" fill="none" aria-hidden="true">
          <line x1="16" y1="52" x2="104" y2="52" stroke="#00e5ff" strokeWidth="1.95" />
          <line x1="30" y1="14" x2="94" y2="33" stroke="#ff4fd8" strokeWidth="1.95" />
          <line x1="60" y1="23" x2="60" y2="52" stroke="#ffd43b" strokeWidth="1.45" strokeDasharray="3 2" />
          <text x="63" y="21" fill="#ffd43b" fontSize="8.5" fontWeight="700" fontFamily="JetBrains Mono">M</text>
          <text x="63" y="64" fill="#ffd43b" fontSize="8.5" fontWeight="700" fontFamily="JetBrains Mono">N</text>
        </svg>
      );
    case 'chord':
      return (
        <svg className={cls} viewBox="0 0 120 76" fill="none" aria-hidden="true">
          <circle cx="60" cy="38" r="25" stroke="#00e5ff" strokeWidth="1.75" fill="rgba(0,229,255,0.05)" />
          <line x1="35" y1="38" x2="85" y2="38" stroke="#38e89e" strokeWidth="1.5" />
          <line x1="42" y1="22" x2="78" y2="22" stroke="#ffd43b" strokeWidth="1.95" />
          <line x1="60" y1="13" x2="60" y2="38" stroke="#94a3b8" strokeWidth="1.15" strokeDasharray="2 2" />
          <text x="33" y="22" fill="#ffd43b" fontSize="8.5" fontWeight="700" fontFamily="JetBrains Mono">A</text>
          <text x="81" y="22" fill="#ffd43b" fontSize="8.5" fontWeight="700" fontFamily="JetBrains Mono">B</text>
          <text x="51" y="48" fill="#38e89e" fontSize="8.5" fontWeight="700" fontFamily="JetBrains Mono">O</text>
        </svg>
      );
    case 'tangent':
      return (
        <svg className={cls} viewBox="0 0 120 76" fill="none" aria-hidden="true">
          <circle cx="48" cy="38" r="22" stroke="#00e5ff" strokeWidth="1.75" fill="rgba(0,229,255,0.05)" />
          <line x1="104" y1="38" x2="54" y2="16" stroke="#ffd43b" strokeWidth="1.75" />
          <line x1="104" y1="38" x2="54" y2="60" stroke="#ffd43b" strokeWidth="1.75" />
          <line x1="48" y1="38" x2="54" y2="16" stroke="#38e89e" strokeWidth="1.25" strokeDasharray="3 2" />
          <circle cx="104" cy="38" r="2.8" fill="#ff3b6b" />
          <text x="41" y="41" fill="#38e89e" fontSize="8.5" fontWeight="700" fontFamily="JetBrains Mono">O</text>
          <text x="51" y="12" fill="#f8fafc" fontSize="8.5" fontWeight="700" fontFamily="JetBrains Mono">A</text>
          <text x="51" y="71" fill="#f8fafc" fontSize="8.5" fontWeight="700" fontFamily="JetBrains Mono">B</text>
          <text x="108" y="41" fill="#ff3b6b" fontSize="8.5" fontWeight="700" fontFamily="JetBrains Mono">M</text>
        </svg>
      );
    case 'ellipse':
      return (
        <svg className={cls} viewBox="0 0 120 76" fill="none" aria-hidden="true">
          <line x1="10" y1="38" x2="110" y2="38" stroke="#64748b" strokeWidth="1" />
          <line x1="60" y1="8" x2="60" y2="68" stroke="#64748b" strokeWidth="1" />
          <ellipse cx="60" cy="38" rx="39" ry="21" stroke="#00e5ff" strokeWidth="1.95" fill="rgba(0,229,255,0.08)" />
          <circle cx="38" cy="38" r="2.6" fill="#ffd43b" />
          <circle cx="82" cy="38" r="2.6" fill="#ffd43b" />
          <text x="33" y="51" fill="#ffd43b" fontSize="8" fontFamily="JetBrains Mono">F₁</text>
          <text x="77" y="51" fill="#ffd43b" fontSize="8" fontFamily="JetBrains Mono">F₂</text>
        </svg>
      );
    case 'hyperbola':
      return (
        <svg className={cls} viewBox="0 0 120 76" fill="none" aria-hidden="true">
          <line x1="18" y1="12" x2="102" y2="64" stroke="#64748b" strokeWidth="1.15" strokeDasharray="3 3" />
          <line x1="18" y1="64" x2="102" y2="12" stroke="#64748b" strokeWidth="1.15" strokeDasharray="3 3" />
          <path d="M22 14 Q48 38 22 62" stroke="#ff4fd8" strokeWidth="2" />
          <path d="M98 14 Q72 38 98 62" stroke="#ff4fd8" strokeWidth="2" />
        </svg>
      );
    case 'parabola':
      return (
        <svg className={cls} viewBox="0 0 120 76" fill="none" aria-hidden="true">
          <line x1="14" y1="58" x2="106" y2="58" stroke="#64748b" strokeWidth="1.15" />
          <line x1="60" y1="8" x2="60" y2="68" stroke="#ffd43b" strokeWidth="1.15" strokeDasharray="3 3" />
          <path d="M20 14 Q60 94 100 14" stroke="#38e89e" strokeWidth="2.1" />
          <circle cx="60" cy="54" r="2.8" fill="#ffd43b" />
          <text x="65" y="56" fill="#ffd43b" fontSize="8.5" fontWeight="700" fontFamily="JetBrains Mono">I</text>
        </svg>
      );
    case 'asymptote':
    default:
      return (
        <svg className={cls} viewBox="0 0 120 76" fill="none" aria-hidden="true">
          <line x1="60" y1="8" x2="60" y2="68" stroke="#ff3b6b" strokeWidth="1.35" strokeDasharray="3 3" />
          <line x1="12" y1="38" x2="108" y2="38" stroke="#ffd43b" strokeWidth="1.35" strokeDasharray="3 3" />
          <path d="M16 34 Q54 32 56 10" stroke="#b35cff" strokeWidth="2" />
          <path d="M64 66 Q66 44 104 42" stroke="#b35cff" strokeWidth="2" />
        </svg>
      );
  }
}
