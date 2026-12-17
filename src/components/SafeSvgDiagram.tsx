import { createElement, useMemo, useRef, useState, type ReactNode } from 'react';
import { saveDiagramImage, type RenderedPngResult } from '../utils/diagramExport';
import { DiagramSaveModal } from './DiagramSaveModal';

const ALLOWED_TAGS = new Set([
  'svg',
  'g',
  'path',
  'circle',
  'ellipse',
  'rect',
  'line',
  'polyline',
  'polygon',
  'text',
  'tspan',
  'defs',
  'marker',
  'lineargradient',
  'radialgradient',
  'stop',
  'title',
  'desc',
]);

// Map lowercase SVG attribute names to React SVG prop names
const ATTR_MAP: Record<string, string> = {
  viewbox: 'viewBox',
  preserveaspectratio: 'preserveAspectRatio',
  xmlns: 'xmlns',
  x: 'x',
  y: 'y',
  x1: 'x1',
  y1: 'y1',
  x2: 'x2',
  y2: 'y2',
  cx: 'cx',
  cy: 'cy',
  r: 'r',
  rx: 'rx',
  ry: 'ry',
  width: 'width',
  height: 'height',
  d: 'd',
  points: 'points',
  fill: 'fill',
  'fill-opacity': 'fillOpacity',
  'fill-rule': 'fillRule',
  stroke: 'stroke',
  'stroke-width': 'strokeWidth',
  'stroke-dasharray': 'strokeDasharray',
  'stroke-dashoffset': 'strokeDashoffset',
  'stroke-linecap': 'strokeLinecap',
  'stroke-linejoin': 'strokeLinejoin',
  'stroke-opacity': 'strokeOpacity',
  opacity: 'opacity',
  transform: 'transform',
  'font-size': 'fontSize',
  'font-weight': 'fontWeight',
  'font-style': 'fontStyle',
  'font-family': 'fontFamily',
  'text-anchor': 'textAnchor',
  'dominant-baseline': 'dominantBaseline',
  'letter-spacing': 'letterSpacing',
  dx: 'dx',
  dy: 'dy',
  id: 'id',
  refx: 'refX',
  refy: 'refY',
  markerwidth: 'markerWidth',
  markerheight: 'markerHeight',
  markerunits: 'markerUnits',
  orient: 'orient',
  'marker-start': 'markerStart',
  'marker-mid': 'markerMid',
  'marker-end': 'markerEnd',
  offset: 'offset',
  'stop-color': 'stopColor',
  'stop-opacity': 'stopOpacity',
  gradientunits: 'gradientUnits',
  gradienttransform: 'gradientTransform',
  spreadmethod: 'spreadMethod',
};

const REACT_TAG_CASE: Record<string, string> = {
  lineargradient: 'linearGradient',
  radialgradient: 'radialGradient',
};

const URL_BEARING_ATTRS = new Set(['fill', 'stroke', 'marker-start', 'marker-mid', 'marker-end']);
const LOCAL_URL_REGEX = /^url\(\s*#[A-Za-z0-9_-]+\s*\)$/;
const UNSAFE_VALUE_REGEX = /(javascript:|vbscript:|data:|expression\s*\(|@import)/i;
const MAX_NODES = 320;
const MAX_DEPTH = 14;

function isSafeAttrValue(attrLower: string, rawValue: string): boolean {
  const val = rawValue.trim();
  if (!val || val.length > 4000) return false;
  if (UNSAFE_VALUE_REGEX.test(val)) return false;

  if (URL_BEARING_ATTRS.has(attrLower) && /url\s*\(/i.test(val)) {
    return LOCAL_URL_REGEX.test(val);
  }
  if (!URL_BEARING_ATTRS.has(attrLower) && /url\s*\(/i.test(val)) {
    return false;
  }
  if (attrLower === 'id') {
    return /^[A-Za-z][A-Za-z0-9_-]{0,63}$/.test(val);
  }
  return true;
}

function prefixLocalIds(rawVal: string, scopePrefix: string, attrLower: string): string {
  if (attrLower === 'id') {
    return `${scopePrefix}-${rawVal}`;
  }
  if (URL_BEARING_ATTRS.has(attrLower) && LOCAL_URL_REGEX.test(rawVal.trim())) {
    const idMatch = /#([A-Za-z0-9_-]+)/.exec(rawVal);
    if (idMatch) {
      return `url(#${scopePrefix}-${idMatch[1]})`;
    }
  }
  return rawVal;
}

function buildSafeReactTree(
  node: Node,
  key: string,
  scopePrefix: string,
  depth: number,
  counter: { count: number }
): ReactNode {
  if (depth > MAX_DEPTH || counter.count > MAX_NODES) return null;

  if (node.nodeType === Node.TEXT_NODE) {
    const text = node.textContent ?? '';
    return text;
  }

  if (node.nodeType !== Node.ELEMENT_NODE) return null;
  const el = node as Element;
  const tagLower = el.tagName.toLowerCase();
  if (!ALLOWED_TAGS.has(tagLower)) return null;

  counter.count += 1;
  const reactTag = REACT_TAG_CASE[tagLower] || tagLower;
  const props: Record<string, unknown> = { key };

  for (const attr of Array.from(el.attributes)) {
    const attrLower = attr.name.toLowerCase();
    const mappedName = ATTR_MAP[attrLower];
    if (!mappedName) continue;
    if (!isSafeAttrValue(attrLower, attr.value)) continue;
    props[mappedName] = prefixLocalIds(attr.value.trim(), scopePrefix, attrLower);
  }

  if (tagLower === 'svg') {
    if (!props.viewBox) {
      const w = Number(props.width) || 360;
      const h = Number(props.height) || 240;
      props.viewBox = `0 0 ${w} ${h}`;
    }
    delete props.width;
    delete props.height;
    props.className = 'ai-diagram-svg';
    props.role = 'img';
    props['aria-label'] = 'Hình vẽ minh họa bài tập từ Hải Đăng';
  }

  const children: ReactNode[] = [];
  Array.from(el.childNodes).forEach((child, idx) => {
    const built = buildSafeReactTree(child, `${key}-${idx}`, scopePrefix, depth + 1, counter);
    if (built !== null && built !== undefined && built !== '') {
      children.push(built);
    }
  });

  return createElement(reactTag, props, ...children);
}

function parseSafeSvg(svgSource: string, scopePrefix: string): ReactNode | null {
  const trimmed = svgSource.trim();
  const startIdx = trimmed.indexOf('<svg');
  const endIdx = trimmed.lastIndexOf('</svg>');
  if (startIdx < 0 || endIdx < startIdx) return null;

  const snippet = trimmed.slice(startIdx, endIdx + 6);
  try {
    const parser = new DOMParser();
    const doc = parser.parseFromString(snippet, 'image/svg+xml');
    if (doc.querySelector('parsererror')) return null;
    const root = doc.documentElement;
    if (!root || root.tagName.toLowerCase() !== 'svg') return null;
    return buildSafeReactTree(root, `${scopePrefix}-root`, scopePrefix, 0, { count: 0 });
  } catch {
    return null;
  }
}

export function SafeSvgDiagram({ svgCode, idKey }: { svgCode: string; idKey: string }) {
  const [isZoomed, setIsZoomed] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveToast, setSaveToast] = useState<string | null>(null);
  const [exportModal, setExportModal] = useState<{ png: RenderedPngResult; message: string } | null>(null);
  const canvasRef = useRef<HTMLDivElement | null>(null);

  const scopePrefix = useMemo(
    () => `hd-svg-${idKey.replace(/[^a-zA-Z0-9_-]/g, '')}`,
    [idKey]
  );

  const safeSvgElement = useMemo(
    () => parseSafeSvg(svgCode, scopePrefix),
    [svgCode, scopePrefix]
  );

  if (!safeSvgElement) {
    return null;
  }

  const showToast = (msg: string) => {
    setSaveToast(msg);
    setTimeout(() => {
      setSaveToast(prev => (prev === msg ? null : prev));
    }, 3200);
  };

  const handleSaveImage = async () => {
    const svgEl = canvasRef.current?.querySelector('svg');
    if (!svgEl || isSaving) return;

    setIsSaving(true);
    const outcome = await saveDiagramImage(svgEl, {
      backgroundColor: '#0b132b',
      title: 'Hình vẽ minh họa — Hải Đăng',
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
      <figure className="ai-diagram-card">
        <div className="ai-diagram-header">
          <span className="ai-diagram-title">📐 Hình vẽ minh họa</span>
          <div className="ai-diagram-actions">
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
          {safeSvgElement}
        </div>
      </figure>

      {isZoomed && (
        <div
          className="ai-diagram-lightbox"
          role="dialog"
          aria-modal="true"
          aria-label="Phóng to hình vẽ minh họa"
          onClick={e => {
            if (e.target === e.currentTarget) setIsZoomed(false);
          }}
        >
          <div className="ai-diagram-lightbox-card">
            <div className="ai-diagram-header">
              <span className="ai-diagram-title">📐 Hình vẽ minh họa — Hải Đăng</span>
              <div className="ai-diagram-actions">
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
            <div className="ai-diagram-lightbox-canvas">{safeSvgElement}</div>
          </div>
        </div>
      )}

      {exportModal && (
        <DiagramSaveModal
          png={exportModal.png}
          title="Hình vẽ minh họa"
          initialMessage={exportModal.message}
          onClose={() => setExportModal(null)}
        />
      )}
    </>
  );
}
