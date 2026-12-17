import { useMemo, useRef, useState } from 'react';
import {
  resolveDiagramSpec,
  type ResolvedDiagram,
  type ResolvedPoint,
} from '../utils/exactDiagramRenderer';
import { saveDiagramImage, type RenderedPngResult } from '../utils/diagramExport';
import { DiagramSaveModal } from './DiagramSaveModal';

const VIEW_W = 680;
const VIEW_H = 500;
const PAD_X = 68;
const PAD_Y = 58;

interface ThemePalette {
  bg: string;
  strokeDefault: string;
  strokePrimary: string;
  strokeAccent: string;
  strokeSecondary: string;
  strokeHighlight: string;
  polyFill: string;
  pointFill: string;
  pointStroke: string;
  labelFill: string;
  rightAngle: string;
  axisColor: string;
  gridColor: string;
}

const LIGHT_PALETTE: ThemePalette = {
  bg: '#f8fafc',
  strokeDefault: '#0f172a',
  strokePrimary: '#1d4ed8',
  strokeAccent: '#b45309',
  strokeSecondary: '#047857',
  strokeHighlight: '#be185d',
  polyFill: 'rgba(37, 99, 235, 0.08)',
  pointFill: '#0f172a',
  pointStroke: '#f8fafc',
  labelFill: '#0f172a',
  rightAngle: '#0f172a',
  axisColor: '#475569',
  gridColor: 'rgba(148, 163, 184, 0.25)',
};

const DARK_PALETTE: ThemePalette = {
  bg: '#0b132b',
  strokeDefault: '#e2e8f0',
  strokePrimary: '#38bdf8',
  strokeAccent: '#fbbf24',
  strokeSecondary: '#34d399',
  strokeHighlight: '#f472b6',
  polyFill: 'rgba(56, 189, 248, 0.11)',
  pointFill: '#f472b6',
  pointStroke: '#0b132b',
  labelFill: '#f8fafc',
  rightAngle: '#34d399',
  axisColor: '#94a3b8',
  gridColor: 'rgba(148, 163, 184, 0.15)',
};

function mapStrokeColor(token: string, p: ThemePalette): string {
  switch (token.toLowerCase()) {
    case 'primary':
    case 'blue':
    case 'cyan':
      return p.strokePrimary;
    case 'accent':
    case 'amber':
    case 'yellow':
    case 'orange':
      return p.strokeAccent;
    case 'secondary':
    case 'green':
    case 'emerald':
      return p.strokeSecondary;
    case 'highlight':
    case 'pink':
    case 'red':
    case 'magenta':
      return p.strokeHighlight;
    default:
      if (/^#[0-9a-f]{3,8}$/i.test(token)) return token;
      return p.strokeDefault;
  }
}

function computeLabelOffset(
  pt: ResolvedPoint,
  diagram: ResolvedDiagram,
  toScreen: (x: number, y: number) => { sx: number; sy: number }
): { dx: number; dy: number } {
  const d = 20;
  switch (pt.labelPos) {
    case 'top':
      return { dx: 0, dy: -d };
    case 'bottom':
      return { dx: 0, dy: d + 4 };
    case 'left':
      return { dx: -d - 2, dy: 5 };
    case 'right':
      return { dx: d + 2, dy: 5 };
    case 'top-left':
      return { dx: -16, dy: -14 };
    case 'top-right':
      return { dx: 16, dy: -14 };
    case 'bottom-left':
      return { dx: -16, dy: 20 };
    case 'bottom-right':
      return { dx: 16, dy: 20 };
    default:
      break;
  }

  // Automatic collision-avoiding label placement: push away from average direction of incident segments & circles
  const sp = toScreen(pt.x, pt.y);
  let sumX = 0;
  let sumY = 0;
  let count = 0;

  for (const s of diagram.segments) {
    if (s.fromId === pt.id || s.toId === pt.id) {
      const a = toScreen(s.x1, s.y1);
      const b = toScreen(s.x2, s.y2);
      const other = s.fromId === pt.id ? b : a;
      const vx = other.sx - sp.sx;
      const vy = other.sy - sp.sy;
      const len = Math.hypot(vx, vy);
      if (len > 1) {
        sumX += vx / len;
        sumY += vy / len;
        count += 1;
      }
    }
  }

  for (const c of diagram.circles) {
    const sc = toScreen(c.cx, c.cy);
    const vx = sc.sx - sp.sx;
    const vy = sc.sy - sp.sy;
    const len = Math.hypot(vx, vy);
    if (len > 1) {
      // Push outward from circle center if point lies near the circumference
      sumX += (vx / len) * 1.1;
      sumY += (vy / len) * 1.1;
      count += 1;
    }
  }

  if (count > 0 && Math.hypot(sumX, sumY) > 0.15) {
    const len = Math.hypot(sumX, sumY);
    const ux = -sumX / len;
    const uy = -sumY / len;
    return { dx: ux * 21, dy: uy * 21 + 5 };
  }

  // Center point (like O on horizontal diameter) -> place cleanly below
  return { dx: 0, dy: 24 };
}

function DiagramSvgView({
  diagram,
  lightMode,
  scopeId,
}: {
  diagram: ResolvedDiagram;
  lightMode: boolean;
  scopeId: string;
}) {
  const palette = lightMode ? LIGHT_PALETTE : DARK_PALETTE;
  const { minX, maxX, minY, maxY } = diagram.bounds;

  const spanX = maxX - minX;
  const spanY = maxY - minY;
  const availW = VIEW_W - PAD_X * 2;
  const availH = VIEW_H - PAD_Y * 2;
  const scale = Math.min(availW / spanX, availH / spanY);

  const midX = (minX + maxX) / 2;
  const midY = (minY + maxY) / 2;

  const toScreen = (x: number, y: number) => ({
    sx: VIEW_W / 2 + (x - midX) * scale,
    sy: VIEW_H / 2 - (y - midY) * scale,
  });

  const arrowIds = ['default', 'primary', 'accent', 'secondary', 'highlight'];

  return (
    <svg
      viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
      xmlns="http://www.w3.org/2000/svg"
      className="ai-diagram-svg is-exact"
      role="img"
      aria-label={diagram.title}
    >
      <defs>
        {arrowIds.map(key => (
          <marker
            key={key}
            id={`${scopeId}-arrow-${key}`}
            viewBox="0 0 10 10"
            refX="8.5"
            refY="5"
            markerWidth="7"
            markerHeight="7"
            orient="auto-start-reverse"
          >
            <path d="M 0 1.2 L 9.5 5 L 0 8.8 z" fill={mapStrokeColor(key, palette)} />
          </marker>
        ))}
      </defs>

      <rect width={VIEW_W} height={VIEW_H} rx="14" fill={palette.bg} />

      {/* Optional coordinate axes */}
      {diagram.showAxes && (() => {
        const o = toScreen(0, 0);
        return (
          <g>
            <line
              x1={32}
              y1={o.sy}
              x2={VIEW_W - 32}
              y2={o.sy}
              stroke={palette.axisColor}
              strokeWidth={1.6}
              markerEnd={`url(#${scopeId}-arrow-default)`}
            />
            <line
              x1={o.sx}
              y1={VIEW_H - 28}
              x2={o.sx}
              y2={28}
              stroke={palette.axisColor}
              strokeWidth={1.6}
              markerEnd={`url(#${scopeId}-arrow-default)`}
            />
            <text x={VIEW_W - 22} y={o.sy + 5} fill={palette.axisColor} fontSize="15" fontStyle="italic" fontWeight="700">
              x
            </text>
            <text x={o.sx + 10} y={28} fill={palette.axisColor} fontSize="15" fontStyle="italic" fontWeight="700">
              y
            </text>
          </g>
        );
      })()}

      {/* Polygons */}
      {diagram.polygons.map((poly, idx) => {
        const ptsStr = poly.pts
          .map(p => {
            const sp = toScreen(p.x, p.y);
            return `${sp.sx.toFixed(2)},${sp.sy.toFixed(2)}`;
          })
          .join(' ');
        return (
          <polygon
            key={`poly-${idx}`}
            points={ptsStr}
            fill={poly.fill === 'none' ? 'none' : palette.polyFill}
            stroke={mapStrokeColor(poly.color, palette)}
            strokeWidth={2.4}
            strokeLinejoin="round"
            strokeDasharray={poly.dashed ? '7 5' : undefined}
          />
        );
      })}

      {/* Circles */}
      {diagram.circles.map(c => {
        const sc = toScreen(c.cx, c.cy);
        const sr = c.r * scale;
        return (
          <circle
            key={`c-${c.id}`}
            cx={sc.sx}
            cy={sc.sy}
            r={sr}
            fill="none"
            stroke={mapStrokeColor(c.color, palette)}
            strokeWidth={2.4}
            strokeDasharray={c.dashed ? '7 5' : undefined}
          />
        );
      })}

      {/* Exact Rotated Right-Angle Squares */}
      {diagram.rightAngles.map((ra, idx) => {
        const v = toScreen(ra.vx, ra.vy);
        // Convert math unit vectors (y up) to screen unit vectors (y down)
        const s1x = ra.u1x;
        const s1y = -ra.u1y;
        const s2x = ra.u2x;
        const s2y = -ra.u2y;
        const sz = Math.max(10, Math.min(20, ra.size));
        const p1x = v.sx + s1x * sz;
        const p1y = v.sy + s1y * sz;
        const cornerX = v.sx + (s1x + s2x) * sz;
        const cornerY = v.sy + (s1y + s2y) * sz;
        const p2x = v.sx + s2x * sz;
        const p2y = v.sy + s2y * sz;
        return (
          <polyline
            key={`ra-${idx}`}
            points={`${p1x.toFixed(2)},${p1y.toFixed(2)} ${cornerX.toFixed(2)},${cornerY.toFixed(2)} ${p2x.toFixed(2)},${p2y.toFixed(2)}`}
            fill="none"
            stroke={palette.rightAngle}
            strokeWidth={1.9}
            strokeLinejoin="miter"
          />
        );
      })}

      {/* Angle Arcs */}
      {diagram.angleArcs.map((arc, idx) => {
        const v = toScreen(arc.vx, arc.vy);
        // Compute smallest angular sweep from a1 to a2
        let diff = arc.a2 - arc.a1;
        while (diff > Math.PI) diff -= 2 * Math.PI;
        while (diff < -Math.PI) diff += 2 * Math.PI;
        const r = arc.radius;
        const x1 = v.sx + r * Math.cos(arc.a1);
        const y1 = v.sy - r * Math.sin(arc.a1);
        const x2 = v.sx + r * Math.cos(arc.a1 + diff);
        const y2 = v.sy - r * Math.sin(arc.a1 + diff);
        const sweepFlag = diff > 0 ? 0 : 1;
        const midAng = arc.a1 + diff / 2;
        const lx = v.sx + (r + 16) * Math.cos(midAng);
        const ly = v.sy - (r + 16) * Math.sin(midAng) + 4;
        const stroke = mapStrokeColor(arc.color, palette);
        return (
          <g key={`arc-${idx}`}>
            <path
              d={`M ${x1.toFixed(2)} ${y1.toFixed(2)} A ${r} ${r} 0 0 ${sweepFlag} ${x2.toFixed(2)} ${y2.toFixed(2)}`}
              fill="none"
              stroke={stroke}
              strokeWidth={1.9}
            />
            {arc.label && (
              <text
                x={lx}
                y={ly}
                fill={stroke}
                fontSize="14"
                fontWeight="700"
                textAnchor="middle"
              >
                {arc.label}
              </text>
            )}
          </g>
        );
      })}

      {/* Segments & Vectors */}
      {diagram.segments.map((s, idx) => {
        const a = toScreen(s.x1, s.y1);
        const b = toScreen(s.x2, s.y2);
        const stroke = mapStrokeColor(s.color, palette);
        const markerKey = arrowIds.includes(s.color.toLowerCase())
          ? s.color.toLowerCase()
          : 'primary';
        const mx = (a.sx + b.sx) / 2;
        const my = (a.sy + b.sy) / 2;
        const dx = b.sx - a.sx;
        const dy = b.sy - a.sy;
        const len = Math.hypot(dx, dy) || 1;
        const nx = -dy / len;
        const ny = dx / len;
        return (
          <g key={`seg-${idx}`}>
            <line
              x1={a.sx}
              y1={a.sy}
              x2={b.sx}
              y2={b.sy}
              stroke={stroke}
              strokeWidth={s.strokeWidth ?? (s.dashed ? 1.9 : 2.5)}
              strokeLinecap="round"
              strokeDasharray={s.dashed ? '7 5' : undefined}
              markerEnd={s.arrow ? `url(#${scopeId}-arrow-${markerKey})` : undefined}
            />
            {s.label && (
              <text
                x={mx + nx * 15}
                y={my + ny * 15 + 4}
                fill={stroke}
                fontSize="14"
                fontWeight="700"
                textAnchor="middle"
              >
                {s.label}
              </text>
            )}
          </g>
        );
      })}

      {/* Points & Crisp Math Labels */}
      {diagram.points
        .filter(pt => !pt.hidden)
        .map(pt => {
          const sp = toScreen(pt.x, pt.y);
          const off = computeLabelOffset(pt, diagram, toScreen);
          return (
            <g key={`pt-${pt.id}`}>
              <circle
                cx={sp.sx}
                cy={sp.sy}
                r={4.8}
                fill={palette.pointFill}
                stroke={palette.pointStroke}
                strokeWidth={1.6}
              />
              {pt.label && (
                <text
                  x={sp.sx + off.dx}
                  y={sp.sy + off.dy}
                  fill={palette.labelFill}
                  fontSize="19"
                  fontWeight="700"
                  fontStyle="italic"
                  fontFamily="Georgia, 'Times New Roman', serif"
                  textAnchor="middle"
                >
                  {pt.label}
                </text>
              )}
            </g>
          );
        })}
    </svg>
  );
}

export function ExactGeometryDiagram({
  jsonCode,
  idKey,
}: {
  jsonCode: string;
  idKey: string;
}) {
  const [isZoomed, setIsZoomed] = useState(false);
  const [lightMode, setLightMode] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [saveToast, setSaveToast] = useState<string | null>(null);
  const [exportModal, setExportModal] = useState<{ png: RenderedPngResult; message: string } | null>(null);
  const canvasRef = useRef<HTMLDivElement | null>(null);
  const lightboxCanvasRef = useRef<HTMLDivElement | null>(null);

  const scopeId = useMemo(
    () => `hd-geo-${idKey.replace(/[^a-zA-Z0-9_-]/g, '')}`,
    [idKey]
  );

  const resolved = useMemo(() => resolveDiagramSpec(jsonCode), [jsonCode]);

  if (!resolved) return null;

  const showToast = (msg: string) => {
    setSaveToast(msg);
    setTimeout(() => {
      setSaveToast(prev => (prev === msg ? null : prev));
    }, 3200);
  };

  const handleSaveImage = async () => {
    const svgEl =
      (isZoomed ? lightboxCanvasRef.current?.querySelector('svg') : null) ??
      canvasRef.current?.querySelector('svg');
    if (!svgEl || isSaving) return;

    setIsSaving(true);
    const outcome = await saveDiagramImage(svgEl, {
      backgroundColor: lightMode ? LIGHT_PALETTE.bg : DARK_PALETTE.bg,
      title: resolved.title,
      baseName: 'hinh-ve-hai-dang',
    });
    setIsSaving(false);

    if (outcome.status === 'shared' || outcome.status === 'downloaded') {
      showToast(`✓ ${outcome.message}`);
    } else if (outcome.status === 'copied-preview' || outcome.status === 'preview') {
      setIsZoomed(false);
      setExportModal({ png: outcome.png, message: outcome.message });
    } else if (outcome.status === 'error') {
      showToast(`⚠ ${outcome.message}`);
    }
  };

  return (
    <>
      <figure className={`ai-diagram-card ${lightMode ? 'is-light' : ''}`}>
        <div className="ai-diagram-header">
          <span className="ai-diagram-title">📐 {resolved.title}</span>
          <div className="ai-diagram-actions">
            <button
              type="button"
              className="ai-diagram-btn"
              onClick={() => setLightMode(prev => !prev)}
              title={lightMode ? 'Chuyển sang nền tối' : 'Chuyển sang nền sáng sách giáo khoa'}
            >
              {lightMode ? '🌙 Nền tối' : '☀️ Nền sáng'}
            </button>
            <button
              type="button"
              className="ai-diagram-btn"
              onClick={() => setIsZoomed(true)}
              title="Phóng to hình vẽ"
            >
              🔍 Phóng to
            </button>
            <button
              type="button"
              className="ai-diagram-btn"
              onClick={handleSaveImage}
              disabled={isSaving}
              title="Lưu hoặc chia sẻ hình vẽ PNG sắc nét"
            >
              {isSaving ? '⏳ Đang lưu...' : '⬇ Lưu ảnh'}
            </button>
          </div>
        </div>
        {saveToast && (
          <div className="ai-diagram-save-toast" role="status">
            {saveToast}
          </div>
        )}
        <div ref={canvasRef} className="ai-diagram-canvas" onClick={() => setIsZoomed(true)}>
          <DiagramSvgView diagram={resolved} lightMode={lightMode} scopeId={scopeId} />
        </div>
      </figure>

      {isZoomed && (
        <div
          className="ai-diagram-lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={resolved.title}
          onClick={e => {
            if (e.target === e.currentTarget) setIsZoomed(false);
          }}
        >
          <div className="ai-diagram-lightbox-card">
            <div className="ai-diagram-header">
              <span className="ai-diagram-title">📐 {resolved.title} — Hải Đăng</span>
              <div className="ai-diagram-actions">
                <button
                  type="button"
                  className="ai-diagram-btn"
                  onClick={() => setLightMode(prev => !prev)}
                >
                  {lightMode ? '🌙 Nền tối' : '☀️ Nền sáng'}
                </button>
                <button
                  type="button"
                  className="ai-diagram-btn"
                  onClick={handleSaveImage}
                  disabled={isSaving}
                >
                  {isSaving ? '⏳ Đang lưu...' : '⬇ Lưu ảnh'}
                </button>
                <button
                  type="button"
                  className="ai-diagram-btn"
                  onClick={() => setIsZoomed(false)}
                  aria-label="Đóng phóng to"
                >
                  ✕ Đóng
                </button>
              </div>
            </div>
            {saveToast && (
              <div className="ai-diagram-save-toast" role="status">
                {saveToast}
              </div>
            )}
            <div ref={lightboxCanvasRef} className="ai-diagram-lightbox-canvas">
              <DiagramSvgView diagram={resolved} lightMode={lightMode} scopeId={`${scopeId}-z`} />
            </div>
          </div>
        </div>
      )}

      {exportModal && (
        <DiagramSaveModal
          png={exportModal.png}
          title={resolved.title}
          initialMessage={exportModal.message}
          onClose={() => setExportModal(null)}
        />
      )}
    </>
  );
}
