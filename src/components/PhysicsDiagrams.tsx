interface PhysicsDiagramProps {
  svgKey: string;
  size?: 'card' | 'hero';
}

export function PhysicsDiagram({ svgKey, size = 'card' }: PhysicsDiagramProps) {
  const cls = `math-svg-diagram is-${size}`;

  switch (svgKey) {
    case 'kinematics':
      return (
        <svg className={cls} viewBox="0 0 120 76" fill="none" aria-hidden="true">
          <line x1="16" y1="60" x2="108" y2="60" stroke="#94a3b8" strokeWidth="1.3" />
          <line x1="16" y1="12" x2="16" y2="60" stroke="#94a3b8" strokeWidth="1.3" />
          <line x1="16" y1="48" x2="96" y2="18" stroke="#00e5ff" strokeWidth="2.1" />
          <polygon points="16,48 96,18 96,60 16,60" fill="rgba(0,229,255,0.11)" />
          <line x1="16" y1="48" x2="96" y2="48" stroke="#ffd43b" strokeWidth="1.15" strokeDasharray="3 2.5" />
          <circle cx="16" cy="48" r="2.2" fill="#ffd43b" />
          <circle cx="96" cy="18" r="2.4" fill="#38e89e" />
          <text x="6" y="16" fill="#cbd5e1" fontSize="8" fontWeight="700" fontFamily="JetBrains Mono">v</text>
          <text x="104" y="69" fill="#cbd5e1" fontSize="8" fontWeight="700" fontFamily="JetBrains Mono">t</text>
          <text x="4" y="51" fill="#ffd43b" fontSize="7.5" fontWeight="700" fontFamily="JetBrains Mono">v₀</text>
          <text x="52" y="28" fill="#00e5ff" fontSize="7.5" fontWeight="700" fontFamily="JetBrains Mono">a</text>
          <text x="56" y="56" fill="#38e89e" fontSize="8" fontWeight="700" fontFamily="JetBrains Mono">s</text>
        </svg>
      );
    case 'newton':
      return (
        <svg className={cls} viewBox="0 0 120 76" fill="none" aria-hidden="true">
          <line x1="10" y1="54" x2="110" y2="54" stroke="#64748b" strokeWidth="1.5" />
          <rect x="44" y="30" width="32" height="24" rx="3" stroke="#38e89e" strokeWidth="1.8" fill="rgba(56,232,158,0.14)" />
          <text x="56" y="45" fill="#f8fafc" fontSize="9" fontWeight="800" fontFamily="JetBrains Mono">m</text>
          {/* F right */}
          <line x1="76" y1="42" x2="104" y2="42" stroke="#00e5ff" strokeWidth="2" />
          <polygon points="104,42 98,38.5 98,45.5" fill="#00e5ff" />
          <text x="95" y="35" fill="#00e5ff" fontSize="8" fontWeight="700" fontFamily="JetBrains Mono">F</text>
          {/* F_ms left */}
          <line x1="44" y1="42" x2="18" y2="42" stroke="#ff3b6b" strokeWidth="1.8" />
          <polygon points="18,42 24,38.5 24,45.5" fill="#ff3b6b" />
          <text x="12" y="35" fill="#ff3b6b" fontSize="7.5" fontWeight="700" fontFamily="JetBrains Mono">Fₘₛ</text>
          {/* N up */}
          <line x1="60" y1="30" x2="60" y2="10" stroke="#ffd43b" strokeWidth="1.8" />
          <polygon points="60,10 56.5,16 63.5,16" fill="#ffd43b" />
          <text x="66" y="16" fill="#ffd43b" fontSize="8" fontWeight="700" fontFamily="JetBrains Mono">N</text>
          {/* P down */}
          <line x1="60" y1="54" x2="60" y2="72" stroke="#b35cff" strokeWidth="1.8" />
          <polygon points="60,72 56.5,66 63.5,66" fill="#b35cff" />
          <text x="66" y="70" fill="#b35cff" fontSize="8" fontWeight="700" fontFamily="JetBrains Mono">P</text>
        </svg>
      );
    case 'energy':
      return (
        <svg className={cls} viewBox="0 0 120 76" fill="none" aria-hidden="true">
          <polygon points="16,60 104,60 28,18" stroke="#94a3b8" strokeWidth="1.4" fill="rgba(255,212,59,0.06)" />
          <line x1="28" y1="18" x2="28" y2="60" stroke="#ffd43b" strokeWidth="1.2" strokeDasharray="3 2.5" />
          <circle cx="48" cy="29" r="6" stroke="#38e89e" strokeWidth="1.8" fill="rgba(56,232,158,0.22)" />
          <line x1="54" y1="32" x2="78" y2="45" stroke="#00e5ff" strokeWidth="1.8" />
          <polygon points="78,45 71,44.5 74.5,39" fill="#00e5ff" />
          <text x="19" y="42" fill="#ffd43b" fontSize="8.5" fontWeight="700" fontFamily="JetBrains Mono">h</text>
          <text x="68" y="34" fill="#00e5ff" fontSize="8" fontWeight="700" fontFamily="JetBrains Mono">v</text>
          <text x="36" y="15" fill="#ffd43b" fontSize="7.5" fontWeight="700" fontFamily="JetBrains Mono">Wₜ</text>
          <text x="86" y="54" fill="#38e89e" fontSize="7.5" fontWeight="700" fontFamily="JetBrains Mono">Wđ</text>
        </svg>
      );
    case 'fluid':
      return (
        <svg className={cls} viewBox="0 0 120 76" fill="none" aria-hidden="true">
          <path d="M26 16 L26 64 L94 64 L94 16" stroke="#94a3b8" strokeWidth="1.7" />
          <rect x="27" y="28" width="66" height="35" fill="rgba(59,130,246,0.22)" />
          <path d="M27 28 Q43 24 60 28 T93 28" stroke="#00e5ff" strokeWidth="1.6" />
          <rect x="48" y="36" width="24" height="18" rx="2" stroke="#ffd43b" strokeWidth="1.7" fill="rgba(255,212,59,0.2)" />
          {/* F_A up */}
          <line x1="60" y1="36" x2="60" y2="14" stroke="#38e89e" strokeWidth="2" />
          <polygon points="60,14 56.5,20 63.5,20" fill="#38e89e" />
          <text x="65" y="21" fill="#38e89e" fontSize="8" fontWeight="700" fontFamily="JetBrains Mono">Fₐ</text>
          {/* P down */}
          <line x1="60" y1="54" x2="60" y2="71" stroke="#ff3b6b" strokeWidth="1.8" />
          <polygon points="60,71 56.5,65 63.5,65" fill="#ff3b6b" />
          <text x="66" y="71" fill="#ff3b6b" fontSize="8" fontWeight="700" fontFamily="JetBrains Mono">P</text>
          <text x="31" y="49" fill="#7dd3fc" fontSize="7.5" fontWeight="700" fontFamily="JetBrains Mono">h</text>
        </svg>
      );
    case 'thermo':
      return (
        <svg className={cls} viewBox="0 0 120 76" fill="none" aria-hidden="true">
          <rect x="20" y="22" width="32" height="36" rx="4" stroke="#ff3b6b" strokeWidth="1.8" fill="rgba(255,59,107,0.16)" />
          <rect x="68" y="22" width="32" height="36" rx="4" stroke="#00e5ff" strokeWidth="1.8" fill="rgba(0,229,255,0.14)" />
          <path d="M53 34 L67 34" stroke="#ffd43b" strokeWidth="2" />
          <polygon points="67,34 62,30.5 62,37.5" fill="#ffd43b" />
          <path d="M53 45 L67 45" stroke="#ff8c32" strokeWidth="1.8" strokeDasharray="3 2" />
          <text x="27" y="43" fill="#fecdd3" fontSize="9" fontWeight="800" fontFamily="JetBrains Mono">T₁</text>
          <text x="76" y="43" fill="#bae6fd" fontSize="9" fontWeight="800" fontFamily="JetBrains Mono">T₂</text>
          <text x="55" y="28" fill="#ffd43b" fontSize="8.5" fontWeight="800" fontFamily="JetBrains Mono">Q</text>
          <text x="38" y="70" fill="#ff8c32" fontSize="7.5" fontWeight="700" fontFamily="JetBrains Mono">ΔU = A + Q</text>
        </svg>
      );
    case 'gas':
      return (
        <svg className={cls} viewBox="0 0 120 76" fill="none" aria-hidden="true">
          <line x1="18" y1="60" x2="106" y2="60" stroke="#94a3b8" strokeWidth="1.3" />
          <line x1="18" y1="12" x2="18" y2="60" stroke="#94a3b8" strokeWidth="1.3" />
          <path d="M26 16 Q42 46 98 52" stroke="#ff3b6b" strokeWidth="2" />
          <path d="M36 14 Q56 38 102 44" stroke="#ffd43b" strokeWidth="1.7" strokeDasharray="3 2.5" />
          <circle cx="38" cy="34" r="2.5" fill="#00e5ff" />
          <circle cx="72" cy="48" r="2.5" fill="#38e89e" />
          <text x="8" y="17" fill="#cbd5e1" fontSize="8.5" fontWeight="700" fontFamily="JetBrains Mono">p</text>
          <text x="102" y="70" fill="#cbd5e1" fontSize="8.5" fontWeight="700" fontFamily="JetBrains Mono">V</text>
          <text x="72" y="24" fill="#ffd43b" fontSize="7.5" fontWeight="700" fontFamily="JetBrains Mono">T₂ &gt; T₁</text>
          <text x="44" y="34" fill="#00e5ff" fontSize="7.5" fontWeight="700" fontFamily="JetBrains Mono">pV=nRT</text>
        </svg>
      );
    case 'ohm':
      return (
        <svg className={cls} viewBox="0 0 120 76" fill="none" aria-hidden="true">
          <rect x="22" y="18" width="76" height="40" rx="2" stroke="#00e5ff" strokeWidth="1.6" />
          {/* Resistor top */}
          <rect x="44" y="12" width="32" height="12" rx="2" fill="#0b1228" stroke="#ffd43b" strokeWidth="1.8" />
          <text x="56" y="21" fill="#ffd43b" fontSize="8.5" fontWeight="800" fontFamily="JetBrains Mono">R</text>
          {/* Battery bottom */}
          <rect x="52" y="52" width="16" height="12" fill="#0b1228" />
          <line x1="56" y1="50" x2="56" y2="66" stroke="#38e89e" strokeWidth="2.2" />
          <line x1="64" y1="54" x2="64" y2="62" stroke="#ff3b6b" strokeWidth="2.4" />
          <text x="43" y="70" fill="#38e89e" fontSize="8" fontWeight="700" fontFamily="JetBrains Mono">E, r</text>
          {/* Current arrow */}
          <polygon points="36,18 30,14.5 30,21.5" fill="#00e5ff" />
          <text x="27" y="12" fill="#00e5ff" fontSize="8" fontWeight="700" fontFamily="JetBrains Mono">I</text>
          {/* Voltmeter */}
          <circle cx="98" cy="38" r="8" fill="#0b1228" stroke="#ff4fd8" strokeWidth="1.5" />
          <text x="95" y="41" fill="#ff4fd8" fontSize="8.5" fontWeight="800" fontFamily="JetBrains Mono">A</text>
        </svg>
      );
    case 'coulomb':
      return (
        <svg className={cls} viewBox="0 0 120 76" fill="none" aria-hidden="true">
          <line x1="34" y1="38" x2="86" y2="38" stroke="#94a3b8" strokeWidth="1.3" strokeDasharray="3 2.5" />
          <path d="M34 38 Q60 12 86 38" stroke="#b35cff" strokeWidth="1.3" opacity="0.7" />
          <path d="M34 38 Q60 64 86 38" stroke="#b35cff" strokeWidth="1.3" opacity="0.7" />
          <circle cx="34" cy="38" r="10" fill="rgba(255,59,107,0.22)" stroke="#ff3b6b" strokeWidth="1.9" />
          <circle cx="86" cy="38" r="10" fill="rgba(0,229,255,0.2)" stroke="#00e5ff" strokeWidth="1.9" />
          <text x="30" y="42" fill="#fff" fontSize="11" fontWeight="800" fontFamily="JetBrains Mono">+</text>
          <text x="82" y="42" fill="#fff" fontSize="11" fontWeight="800" fontFamily="JetBrains Mono">−</text>
          <text x="27" y="61" fill="#ff3b6b" fontSize="8" fontWeight="700" fontFamily="JetBrains Mono">q₁</text>
          <text x="80" y="61" fill="#00e5ff" fontSize="8" fontWeight="700" fontFamily="JetBrains Mono">q₂</text>
          <text x="57" y="34" fill="#ffd43b" fontSize="8" fontWeight="700" fontFamily="JetBrains Mono">r</text>
        </svg>
      );
    case 'magnet':
      return (
        <svg className={cls} viewBox="0 0 120 76" fill="none" aria-hidden="true">
          <rect x="16" y="20" width="18" height="36" rx="3" fill="rgba(255,59,107,0.22)" stroke="#ff3b6b" strokeWidth="1.7" />
          <rect x="86" y="20" width="18" height="36" rx="3" fill="rgba(0,229,255,0.2)" stroke="#00e5ff" strokeWidth="1.7" />
          <text x="22" y="41" fill="#fff" fontSize="9" fontWeight="800" fontFamily="JetBrains Mono">N</text>
          <text x="92" y="41" fill="#fff" fontSize="9" fontWeight="800" fontFamily="JetBrains Mono">S</text>
          <line x1="36" y1="28" x2="84" y2="28" stroke="#ff4fd8" strokeWidth="1.3" strokeDasharray="3 2" />
          <line x1="36" y1="38" x2="84" y2="38" stroke="#ff4fd8" strokeWidth="1.6" />
          <line x1="36" y1="48" x2="84" y2="48" stroke="#ff4fd8" strokeWidth="1.3" strokeDasharray="3 2" />
          <circle cx="60" cy="38" r="6" fill="#0b1228" stroke="#ffd43b" strokeWidth="1.7" />
          <circle cx="60" cy="38" r="2" fill="#ffd43b" />
          <line x1="60" y1="32" x2="60" y2="10" stroke="#38e89e" strokeWidth="2" />
          <polygon points="60,10 56.5,16 63.5,16" fill="#38e89e" />
          <text x="66" y="16" fill="#38e89e" fontSize="8" fontWeight="700" fontFamily="JetBrains Mono">F</text>
          <text x="72" y="24" fill="#ff4fd8" fontSize="8" fontWeight="700" fontFamily="JetBrains Mono">B</text>
        </svg>
      );
    case 'ac-rlc':
      return (
        <svg className={cls} viewBox="0 0 120 76" fill="none" aria-hidden="true">
          {/* Resistor R */}
          <line x1="10" y1="34" x2="22" y2="34" stroke="#94a3b8" strokeWidth="1.6" />
          <rect x="22" y="27" width="22" height="14" rx="2" stroke="#ffd43b" strokeWidth="1.7" fill="rgba(255,212,59,0.14)" />
          <text x="30" y="22" fill="#ffd43b" fontSize="8" fontWeight="700" fontFamily="JetBrains Mono">R</text>
          {/* Inductor L */}
          <line x1="44" y1="34" x2="50" y2="34" stroke="#94a3b8" strokeWidth="1.6" />
          <path d="M50 34 C50 24 58 24 58 34 C58 24 66 24 66 34 C66 24 74 24 74 34" stroke="#00e5ff" strokeWidth="1.8" />
          <text x="59" y="22" fill="#00e5ff" fontSize="8" fontWeight="700" fontFamily="JetBrains Mono">L</text>
          {/* Capacitor C */}
          <line x1="74" y1="34" x2="88" y2="34" stroke="#94a3b8" strokeWidth="1.6" />
          <line x1="88" y1="24" x2="88" y2="44" stroke="#ff4fd8" strokeWidth="2.1" />
          <line x1="95" y1="24" x2="95" y2="44" stroke="#ff4fd8" strokeWidth="2.1" />
          <line x1="95" y1="34" x2="110" y2="34" stroke="#94a3b8" strokeWidth="1.6" />
          <text x="89" y="20" fill="#ff4fd8" fontSize="8" fontWeight="700" fontFamily="JetBrains Mono">C</text>
          {/* AC wave below */}
          <path d="M36 58 Q48 46 60 58 T84 58" stroke="#38e89e" strokeWidth="1.8" />
          <text x="45" y="70" fill="#38e89e" fontSize="7.5" fontWeight="700" fontFamily="JetBrains Mono">u(t) ~</text>
        </svg>
      );
    case 'oscillation':
      return (
        <svg className={cls} viewBox="0 0 120 76" fill="none" aria-hidden="true">
          <line x1="14" y1="16" x2="14" y2="60" stroke="#94a3b8" strokeWidth="2" />
          {/* Spring */}
          <polyline points="14,38 22,38 26,30 32,46 38,30 44,46 50,30 56,46 60,38 66,38" stroke="#38e89e" strokeWidth="1.7" />
          {/* Mass block */}
          <rect x="66" y="27" width="22" height="22" rx="3" stroke="#ffd43b" strokeWidth="1.8" fill="rgba(255,212,59,0.16)" />
          <text x="73" y="41" fill="#fff" fontSize="8.5" fontWeight="800" fontFamily="JetBrains Mono">m</text>
          {/* Amplitude arrows */}
          <line x1="56" y1="60" x2="98" y2="60" stroke="#00e5ff" strokeWidth="1.4" strokeDasharray="3 2" />
          <text x="52" y="70" fill="#00e5ff" fontSize="7.5" fontWeight="700" fontFamily="JetBrains Mono">−A</text>
          <text x="74" y="70" fill="#cbd5e1" fontSize="7.5" fontWeight="700" fontFamily="JetBrains Mono">O</text>
          <text x="92" y="70" fill="#00e5ff" fontSize="7.5" fontWeight="700" fontFamily="JetBrains Mono">+A</text>
          <text x="34" y="23" fill="#38e89e" fontSize="8" fontWeight="700" fontFamily="JetBrains Mono">k</text>
        </svg>
      );
    case 'wave':
      return (
        <svg className={cls} viewBox="0 0 120 76" fill="none" aria-hidden="true">
          <line x1="10" y1="38" x2="110" y2="38" stroke="#64748b" strokeWidth="1.2" strokeDasharray="3 2.5" />
          <path d="M12 38 Q24 10 36 38 T60 38 T84 38 T108 38" stroke="#00e5ff" strokeWidth="2.1" />
          <path d="M12 38 Q24 66 36 38 T60 38 T84 38 T108 38" stroke="#ff4fd8" strokeWidth="1.4" strokeDasharray="3 2.5" opacity="0.7" />
          {/* Lambda bracket */}
          <line x1="24" y1="16" x2="72" y2="16" stroke="#ffd43b" strokeWidth="1.4" />
          <circle cx="24" cy="24" r="2.2" fill="#ffd43b" />
          <circle cx="72" cy="24" r="2.2" fill="#ffd43b" />
          <text x="45" y="13" fill="#ffd43b" fontSize="9" fontWeight="800" fontFamily="JetBrains Mono">λ</text>
        </svg>
      );
    case 'optics':
      return (
        <svg className={cls} viewBox="0 0 120 76" fill="none" aria-hidden="true">
          {/* Optical axis */}
          <line x1="8" y1="38" x2="112" y2="38" stroke="#64748b" strokeWidth="1.15" strokeDasharray="3 2.5" />
          {/* Converging lens */}
          <path d="M60 12 Q67 38 60 64 Q53 38 60 12 Z" stroke="#00e5ff" strokeWidth="1.7" fill="rgba(0,229,255,0.16)" />
          {/* Object AB */}
          <line x1="24" y1="38" x2="24" y2="20" stroke="#38e89e" strokeWidth="2" />
          <polygon points="24,18 21,23 27,23" fill="#38e89e" />
          {/* Rays */}
          <line x1="24" y1="20" x2="60" y2="20" stroke="#ffd43b" strokeWidth="1.35" />
          <line x1="60" y1="20" x2="100" y2="58" stroke="#ffd43b" strokeWidth="1.35" />
          <line x1="24" y1="20" x2="100" y2="58" stroke="#ff8c32" strokeWidth="1.35" />
          {/* Image A'B' */}
          <line x1="96" y1="38" x2="96" y2="56" stroke="#ff4fd8" strokeWidth="2" />
          <polygon points="96,58 93,53 99,53" fill="#ff4fd8" />
          {/* Focus points */}
          <circle cx="42" cy="38" r="2" fill="#ffd43b" />
          <circle cx="78" cy="38" r="2" fill="#ffd43b" />
          <text x="39" y="48" fill="#ffd43b" fontSize="7.5" fontWeight="700" fontFamily="JetBrains Mono">F</text>
          <text x="75" y="33" fill="#ffd43b" fontSize="7.5" fontWeight="700" fontFamily="JetBrains Mono">F′</text>
          <text x="14" y="21" fill="#38e89e" fontSize="7.5" fontWeight="700" fontFamily="JetBrains Mono">d</text>
          <text x="99" y="54" fill="#ff4fd8" fontSize="7.5" fontWeight="700" fontFamily="JetBrains Mono">d′</text>
        </svg>
      );
    case 'nuclear':
    default:
      return (
        <svg className={cls} viewBox="0 0 120 76" fill="none" aria-hidden="true">
          <ellipse cx="60" cy="38" rx="34" ry="13" transform="rotate(-28 60 38)" stroke="#00e5ff" strokeWidth="1.5" />
          <ellipse cx="60" cy="38" rx="34" ry="13" transform="rotate(28 60 38)" stroke="#ff4fd8" strokeWidth="1.5" />
          <ellipse cx="60" cy="38" rx="34" ry="13" transform="rotate(90 60 38)" stroke="#38e89e" strokeWidth="1.3" opacity="0.7" />
          {/* Nucleus */}
          <circle cx="58" cy="36" r="4.5" fill="#ff3b6b" />
          <circle cx="63" cy="40" r="4.2" fill="#ffd43b" />
          <circle cx="57" cy="41" r="3.5" fill="#38e89e" />
          {/* Photon wave */}
          <path d="M84 18 Q90 12 96 18 T108 18" stroke="#ffd43b" strokeWidth="1.8" />
          <text x="87" y="11" fill="#ffd43b" fontSize="8" fontWeight="700" fontFamily="JetBrains Mono">hf</text>
        </svg>
      );
  }
}
