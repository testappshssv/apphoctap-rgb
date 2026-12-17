import { useEffect, useMemo, useState, type CSSProperties, type MouseEvent } from 'react';
import {
  GEOMETRY_SHAPES,
  MATH_LINES,
  SPECIAL_ANGLES,
  UNIT_CATEGORIES,
  type FormulaTag,
  type GeometryCategory,
  type GeometryShape,
  type LineCategory,
  type MathLineItem
} from '../data/mathData';
import { MathDiagram } from './MathDiagrams';
import { MathFormula } from './MathFormula';
import { FormattedResultValue, ResultFormatBar } from './FormattedResultValue';
import { SMART_SOLVERS } from '../utils/geometrySolver';
import type { ResultDisplayMode } from '../utils/mathNumberFormat';
import { openLoginFromGuest, requireMemberFeature, useGuestMode } from '../utils/guestGuard';

type MathTab = 'geometry' | 'lines' | 'units';

function normText(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd');
}

function formatUnitNumber(val: number): string {
  if (!Number.isFinite(val)) return '—';
  if (val === 0) return '0';
  const abs = Math.abs(val);
  if (abs >= 1e9 || (abs > 0 && abs < 1e-5)) {
    return val.toExponential(6).replace(/\.?0+e/, 'e');
  }
  return Number(val.toPrecision(10)).toLocaleString('vi-VN', {
    maximumFractionDigits: 8
  });
}

function handleRgbCardSpotlight(e: MouseEvent<HTMLElement>) {
  const rect = e.currentTarget.getBoundingClientRect();
  const x = ((e.clientX - rect.left) / rect.width) * 100;
  const y = ((e.clientY - rect.top) / rect.height) * 100;
  e.currentTarget.style.setProperty('--mx', `${x.toFixed(1)}%`);
  e.currentTarget.style.setProperty('--my', `${y.toFixed(1)}%`);
}

function SmartShapeCalculator({ shape }: { shape: GeometryShape }) {
  const solver = SMART_SOLVERS[shape.id];
  const [rawValues, setRawValues] = useState<Record<string, string>>(
    () => ({ ...(solver.presets[0]?.values || {}) })
  );
  const [resultMode, setResultMode] = useState<ResultDisplayMode>('auto');

  useEffect(() => {
    setRawValues({ ...(SMART_SOLVERS[shape.id]?.presets[0]?.values || {}) });
  }, [shape.id]);

  const output = useMemo(() => solver.solve(rawValues), [solver, rawValues]);

  const filledCount = solver.fields.filter(f => (rawValues[f.key] || '').trim() !== '').length;

  return (
    <div className="math-calc-panel math-smart-calc">
      <div className="math-smart-calc-top">
        <div className="math-calc-heading">
          <span className="math-calc-dot" aria-hidden="true" />
          Tính nhanh thông minh ({shape.shortName})
        </div>
        <button
          type="button"
          className="math-calc-clear-btn"
          onClick={() => setRawValues({})}
          disabled={filledCount === 0}
        >
          Xóa trắng
        </button>
      </div>

      <p className="math-smart-hint">{solver.hint}</p>

      <div className="math-smart-presets">
        {solver.presets.map(preset => (
          <button
            key={preset.label}
            type="button"
            className="math-preset-chip"
            onClick={() => setRawValues({ ...preset.values })}
          >
            {preset.label}
          </button>
        ))}
      </div>

      <div className="math-calc-inputs math-smart-inputs">
        {solver.fields.map(field => {
          const val = rawValues[field.key] ?? '';
          const isFilled = val.trim() !== '';
          return (
            <label
              key={field.key}
              className={`math-calc-field ${isFilled ? 'is-filled' : 'is-empty'}`}
            >
              <span>{field.label}</span>
              <input
                type="number"
                step="any"
                placeholder={field.placeholder || 'Để trống...'}
                value={val}
                onChange={e =>
                  setRawValues(prev => ({
                    ...prev,
                    [field.key]: e.target.value
                  }))
                }
              />
            </label>
          );
        })}
      </div>

      {output.status !== 'ok' && output.message && (
        <div className={`math-smart-status is-${output.status}`}>{output.message}</div>
      )}

      {output.warning && <div className="math-smart-status is-warning">{output.warning}</div>}

      {output.status === 'ok' && (
        <>
          <ResultFormatBar mode={resultMode} onChange={setResultMode} />
          <div className={`math-calc-outputs math-smart-outputs ${resultMode === 'all' ? 'is-all-forms' : ''}`}>
            {output.results.map(res => (
              <div
                key={res.label}
                className={`math-calc-out-row ${res.isSolved ? 'is-solved' : 'is-given'} hl-${res.highlight || 'metric'}`}
              >
                <div className="math-out-label-row">
                  <span>{res.label}</span>
                  {res.isSolved ? (
                    <em className="math-out-badge">Đã tính</em>
                  ) : (
                    <em className="math-out-badge is-input">Đã nhập</em>
                  )}
                </div>
                <FormattedResultValue
                  value={res.value}
                  raw={res.raw}
                  rawList={res.rawList}
                  unit={res.unit}
                  isAngle={res.isAngle}
                  mode={resultMode}
                />
              </div>
            ))}
          </div>

          {output.steps.length > 0 && (
            <div className="math-smart-steps">
              <div className="math-smart-steps-title">Công thức &amp; các bước đã áp dụng</div>
              <div className="math-smart-steps-list">
                {output.steps.map((st, idx) => (
                  <div key={idx} className="math-smart-step-item">
                    <div className="math-smart-step-head">
                      <span className="math-step-idx">{idx + 1}</span>
                      <span>{st.title}</span>
                    </div>
                    <div className="math-smart-step-math">
                      <MathFormula latex={st.latex} display={false} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function StandardShapeCalculator({ shape }: { shape: GeometryShape }) {
  const [values, setValues] = useState<Record<string, number>>(() => {
    const initial: Record<string, number> = {};
    (shape.calcFields || []).forEach(f => {
      initial[f.key] = f.defaultVal;
    });
    return initial;
  });
  const [resultMode, setResultMode] = useState<ResultDisplayMode>('auto');

  if (!shape.calcFields || !shape.compute) return null;
  const results = shape.compute(values);

  return (
    <div className="math-calc-panel">
      <div className="math-calc-heading">
        <span className="math-calc-dot" aria-hidden="true" />
        Tính nhanh với số cụ thể ({shape.shortName})
      </div>
      <div className="math-calc-inputs">
        {shape.calcFields.map(field => (
          <label key={field.key} className="math-calc-field">
            <span>{field.label}</span>
            <input
              type="number"
              step="any"
              value={Number.isNaN(values[field.key]) ? '' : values[field.key]}
              onChange={e =>
                setValues(prev => ({
                  ...prev,
                  [field.key]: parseFloat(e.target.value)
                }))
              }
            />
          </label>
        ))}
      </div>
      <ResultFormatBar mode={resultMode} onChange={setResultMode} />
      <div className={`math-calc-outputs ${resultMode === 'all' ? 'is-all-forms' : ''}`}>
        {results.map(res => (
          <div key={res.label} className="math-calc-out-row">
            <span>{res.label}</span>
            <FormattedResultValue
              value={res.value}
              raw={res.raw}
              rawList={res.rawList}
              unit={res.unit}
              isAngle={res.isAngle}
              mode={resultMode}
            />
          </div>
        ))}
      </div>
    </div>
  );
}

function ShapeCalculator({ shape }: { shape: GeometryShape }) {
  if (SMART_SOLVERS[shape.id]) {
    return <SmartShapeCalculator key={shape.id} shape={shape} />;
  }
  return <StandardShapeCalculator key={shape.id} shape={shape} />;
}

const GEOM_CAT_LABELS: Record<'all' | GeometryCategory, string> = {
  all: 'Tất cả (16)',
  '2d': 'Hình phẳng 2D',
  '3d': 'Không gian 3D',
  coord: 'Tọa độ Oxy · Oxyz'
};

const LINE_CAT_LABELS: Record<'all' | LineCategory, string> = {
  all: 'Tất cả (14)',
  triangle: 'Đường trong Tam giác',
  relation: 'Quan hệ Đường thẳng',
  circle: 'Đường tròn & Tiếp tuyến',
  conic: 'Conic & Tiệm cận'
};

const FORMULA_TAG_LABEL: Record<FormulaTag, string> = {
  chuvi: 'Chu vi',
  dientich: 'Diện tích',
  thetich: 'Thể tích',
  hethuc: 'Hệ thức'
};

function getGeomCategoryLabel(cat: GeometryCategory): string {
  if (cat === '2d') return 'Hình phẳng 2D';
  if (cat === '3d') return 'Không gian 3D';
  return 'Tọa độ Oxy · Oxyz';
}

function getLineCategoryLabel(cat: LineCategory): string {
  if (cat === 'triangle') return 'Đường trong Tam giác';
  if (cat === 'relation') return 'Quan hệ Đường thẳng';
  if (cat === 'circle') return 'Đường tròn & Tiếp tuyến';
  return 'Conic & Tiệm cận';
}

export function MathWorkspace() {
  const isGuest = useGuestMode();
  const [activeTab, setActiveTab] = useState<MathTab>('geometry');
  const [rgbWave, setRgbWave] = useState<boolean>(false);

  // Geometry tab state (Master-Detail: Grid -> Formula Sheet)
  const [geomFilter, setGeomFilter] = useState<'all' | GeometryCategory>('all');
  const [geomQuery, setGeomQuery] = useState('');
  const [selectedShapeId, setSelectedShapeId] = useState<string | null>(null);

  // Lines tab state (Master-Detail: Grid -> Line Sheet)
  const [lineFilter, setLineFilter] = useState<'all' | LineCategory>('all');
  const [lineQuery, setLineQuery] = useState('');
  const [selectedLineId, setSelectedLineId] = useState<string | null>(null);

  // Units tab state
  const [unitCatId, setUnitCatId] = useState<string>('length');
  const [unitAmount, setUnitAmount] = useState<string>('1');
  const [fromUnitId, setFromUnitId] = useState<string>('km');
  const [toUnitId, setToUnitId] = useState<string>('m');

  const activeUnitCategory = useMemo(
    () => UNIT_CATEGORIES.find(c => c.id === unitCatId) || UNIT_CATEGORIES[0],
    [unitCatId]
  );

  const handleUnitCategoryChange = (nextId: string) => {
    setUnitCatId(nextId);
    const cat = UNIT_CATEGORIES.find(c => c.id === nextId);
    if (cat && cat.units.length >= 2) {
      if (nextId === 'length') {
        setFromUnitId('km');
        setToUnitId('m');
      } else if (nextId === 'area') {
        setFromUnitId('ha');
        setToUnitId('m2');
      } else if (nextId === 'volume') {
        setFromUnitId('m3');
        setToUnitId('dm3');
      } else if (nextId === 'angle') {
        setFromUnitId('deg');
        setToUnitId('rad');
      } else if (nextId === 'mass') {
        setFromUnitId('kg');
        setToUnitId('g');
      } else if (nextId === 'time') {
        setFromUnitId('hr');
        setToUnitId('min');
      } else if (nextId === 'speed') {
        setFromUnitId('kmh');
        setToUnitId('ms');
      } else {
        setFromUnitId(cat.units[0].id);
        setToUnitId(cat.units[1].id);
      }
    }
  };

  const filteredShapes = useMemo(() => {
    const q = normText(geomQuery.trim());
    return GEOMETRY_SHAPES.filter(shape => {
      if (geomFilter !== 'all' && shape.category !== geomFilter) return false;
      if (!q) return true;
      const haystack = normText(
        `${shape.name} ${shape.shortName} ${shape.summary} ${shape.grade} ${shape.formulas.map(f => `${f.label} ${f.expr}`).join(' ')}`
      );
      return haystack.includes(q);
    });
  }, [geomFilter, geomQuery]);

  const filteredLines = useMemo(() => {
    const q = normText(lineQuery.trim());
    return MATH_LINES.filter(item => {
      if (lineFilter !== 'all' && item.category !== lineFilter) return false;
      if (!q) return true;
      const haystack = normText(
        `${item.name} ${item.definition} ${item.grade} ${item.properties.join(' ')} ${(item.keyFormulas || []).map(f => `${f.label} ${f.expr}`).join(' ')}`
      );
      return haystack.includes(q);
    });
  }, [lineFilter, lineQuery]);

  const selectedShape: GeometryShape | null = useMemo(
    () => (selectedShapeId ? GEOMETRY_SHAPES.find(s => s.id === selectedShapeId) || null : null),
    [selectedShapeId]
  );

  const selectedLine: MathLineItem | null = useMemo(
    () => (selectedLineId ? MATH_LINES.find(l => l.id === selectedLineId) || null : null),
    [selectedLineId]
  );

  const shapeIndex = selectedShape ? GEOMETRY_SHAPES.findIndex(s => s.id === selectedShape.id) : -1;
  const lineIndex = selectedLine ? MATH_LINES.findIndex(l => l.id === selectedLine.id) : -1;

  const parsedAmount = parseFloat(unitAmount.replace(',', '.'));
  const fromUnit =
    activeUnitCategory.units.find(u => u.id === fromUnitId) || activeUnitCategory.units[0];
  const toUnit =
    activeUnitCategory.units.find(u => u.id === toUnitId) || activeUnitCategory.units[1] || activeUnitCategory.units[0];

  const baseValue = Number.isFinite(parsedAmount) ? parsedAmount * fromUnit.toBase : NaN;
  const convertedValue = Number.isFinite(baseValue) ? baseValue / toUnit.toBase : NaN;

  const swapUnits = () => {
    setFromUnitId(toUnit.id);
    setToUnitId(fromUnit.id);
  };

  useEffect(() => {
    if (!isGuest) return;
    setActiveTab('geometry');
    setRgbWave(false);
    setGeomFilter('all');
    setGeomQuery('');
    setSelectedShapeId(null);
    setLineFilter('all');
    setLineQuery('');
    setSelectedLineId(null);
  }, [isGuest]);

  const openShape = (id: string) => {
    const shape = GEOMETRY_SHAPES.find(s => s.id === id);
    if (!requireMemberFeature(`📐 Bảng Công Thức & AI Giải Toán: ${shape?.shortName || 'Hình học'}`)) {
      return;
    }
    setSelectedShapeId(id);
    const container = document.getElementById('subjectWorkspace');
    if (container) container.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openLine = (id: string) => {
    const item = MATH_LINES.find(l => l.id === id);
    if (!requireMemberFeature(`📏 Tính Chất & Công Thức: ${item?.name || 'Các Đường'}`)) {
      return;
    }
    setSelectedLineId(id);
    const container = document.getElementById('subjectWorkspace');
    if (container) container.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectTab = (tab: MathTab) => {
    if (isGuest) {
      const label =
        tab === 'lines'
          ? '📏 Phân Mục: Tính Chất Các Đường'
          : tab === 'units'
            ? '⚖️ Bảng Đổi Đơn Vị Đo'
            : '📐 Công Thức Hình Học';
      if (!requireMemberFeature(label)) return;
    }
    setActiveTab(tab);
  };

  return (
    <div className={`math-hub ${rgbWave ? 'math-rgb-wave' : ''} ${isGuest ? 'is-guest-view' : ''}`}>
      {isGuest && (
        <div className="guest-view-banner workspace-guest-banner" role="status" aria-live="polite">
          <span className="guest-banner-text">
            👁 <strong>Chế độ Khách (Chỉ xem):</strong> Bạn chỉ có thể xem tổng quan môn Toán Học — đăng nhập để mở bảng công thức, AI tính nhanh và đổi đơn vị.
          </span>
          <button type="button" className="guest-banner-btn" onClick={openLoginFromGuest}>
            ⚡ Đăng nhập ngay
          </button>
        </div>
      )}

      {/* Primary 3-Module Segmented Navigation + RGB Wave Toggle */}
      <div className="math-top-deck">
        <div className="math-tab-bar" role="tablist" aria-label="Phân mục Toán học">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'geometry'}
            className={`math-tab-btn ${activeTab === 'geometry' ? 'active' : ''}`}
            onClick={() => handleSelectTab('geometry')}
          >
            Công thức Hình học
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'lines'}
            className={`math-tab-btn ${activeTab === 'lines' ? 'active' : ''} ${isGuest ? 'guest-locked' : ''}`}
            onClick={() => handleSelectTab('lines')}
          >
            Tính chất các Đường
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'units'}
            className={`math-tab-btn ${activeTab === 'units' ? 'active' : ''} ${isGuest ? 'guest-locked' : ''}`}
            onClick={() => handleSelectTab('units')}
          >
            Bảng đổi Đơn vị đo
          </button>
        </div>

        <button
          type="button"
          className={`math-rgb-toggle ${rgbWave ? 'active' : ''} ${isGuest ? 'guest-locked' : ''}`}
          onClick={() => {
            if (!requireMemberFeature('🌈 Hiệu Ứng Sóng Màu RGB')) return;
            setRgbWave(v => !v);
          }}
          title="Bật/tắt hiệu ứng sóng màu RGB như bên Hóa học"
        >
          <span className="math-rgb-orb" aria-hidden="true" />
          <span>{rgbWave ? 'Sóng RGB: Bật' : 'Sóng RGB'}</span>
        </button>
      </div>

      {/* ==================== TAB 1: CÔNG THỨC HÌNH HỌC ==================== */}
      {activeTab === 'geometry' && (
        <div className="math-panel">
          {!selectedShape ? (
            <>
              <div className="math-toolbar">
                <div className="math-filter-group">
                  {(['all', '2d', '3d', 'coord'] as const).map(cat => (
                    <button
                      key={cat}
                      type="button"
                      className={`math-filter-btn ${geomFilter === cat ? 'active' : ''} ${isGuest ? 'guest-locked' : ''}`}
                      onClick={() => {
                        if (!requireMemberFeature(`🎨 Lọc Hình Học: ${GEOM_CAT_LABELS[cat]}`)) return;
                        setGeomFilter(cat);
                      }}
                    >
                      {GEOM_CAT_LABELS[cat]}
                    </button>
                  ))}
                </div>
                <div
                  className={`math-search-wrap ${isGuest ? 'guest-locked' : ''}`}
                  onClick={() => {
                    if (isGuest) requireMemberFeature('🔍 Tìm Kiếm Hình & Công Thức Toán');
                  }}
                >
                  <input
                    type="text"
                    className="math-search-input"
                    placeholder="Tìm loại hình hoặc công thức (vd: Pitago, nón cụt, Oxyz)..."
                    value={geomQuery}
                    readOnly={isGuest}
                    onFocus={e => {
                      if (isGuest) {
                        e.currentTarget.blur();
                        requireMemberFeature('🔍 Tìm Kiếm Hình & Công Thức Toán');
                      }
                    }}
                    onChange={e => {
                      if (isGuest) return;
                      setGeomQuery(e.target.value);
                    }}
                  />
                  {geomQuery && !isGuest && (
                    <button
                      type="button"
                      className="math-search-clear"
                      onClick={() => setGeomQuery('')}
                      aria-label="Xóa từ khóa"
                    >
                      ✕
                    </button>
                  )}
                </div>
              </div>

              {filteredShapes.length === 0 ? (
                <div className="math-empty-state">
                  Không tìm thấy loại hình nào khớp với &ldquo;{geomQuery}&rdquo;.
                </div>
              ) : (
                <div className="math-selector-grid">
                  {filteredShapes.map((shape, idx) => (
                    <button
                      key={shape.id}
                      type="button"
                      className={`math-shape-tile ${isGuest ? 'guest-locked' : ''}`}
                      style={
                        {
                          '--tile-accent': shape.accent,
                          '--wave-delay': idx
                        } as CSSProperties
                      }
                      onMouseMove={handleRgbCardSpotlight}
                      onClick={() => openShape(shape.id)}
                    >
                      <div className="math-tile-top">
                        <span className="math-tile-num">
                          {String(idx + 1).padStart(2, '0')} · {shape.grade}
                        </span>
                        <span className="math-tile-cat">{getGeomCategoryLabel(shape.category)}</span>
                      </div>

                      <div className="math-tile-diagram">
                        <MathDiagram svgKey={shape.svgKey} size="card" />
                      </div>

                      <div className="math-tile-body">
                        <h3 className="math-tile-name">{shape.name}</h3>
                        <p className="math-tile-desc">{shape.summary}</p>
                      </div>

                      <div className="math-tile-footer">
                        <span className="math-tile-count">{shape.formulas.length} công thức</span>
                        <span className="math-tile-open">
                          {isGuest ? '🔒 Đăng nhập để mở' : 'Xem bảng công thức →'}
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </>
          ) : (
            /* ==================== BẢNG CÔNG THỨC CHI TIẾT CỦA HÌNH ==================== */
            <div
              className="math-detail-view"
              style={{ '--tile-accent': selectedShape.accent } as CSSProperties}
            >
              <div className="math-detail-nav">
                <button
                  type="button"
                  className="math-back-btn"
                  onClick={() => setSelectedShapeId(null)}
                >
                  ← Quay lại danh sách hình
                </button>
                <div className="math-detail-pager">
                  <button
                    type="button"
                    className="math-pager-btn"
                    onClick={() => {
                      const prevIdx =
                        (shapeIndex - 1 + GEOMETRY_SHAPES.length) % GEOMETRY_SHAPES.length;
                      openShape(GEOMETRY_SHAPES[prevIdx].id);
                    }}
                  >
                    ← Hình trước
                  </button>
                  <span className="math-pager-count">
                    {shapeIndex + 1} / {GEOMETRY_SHAPES.length}
                  </span>
                  <button
                    type="button"
                    className="math-pager-btn"
                    onClick={() => {
                      const nextIdx = (shapeIndex + 1) % GEOMETRY_SHAPES.length;
                      openShape(GEOMETRY_SHAPES[nextIdx].id);
                    }}
                  >
                    Hình sau →
                  </button>
                </div>
              </div>

              <section className="math-sheet-board">
                <div className="math-sheet-banner">
                  <div className="math-sheet-banner-meta">
                    <span>{getGeomCategoryLabel(selectedShape.category)}</span>
                    <span aria-hidden="true">·</span>
                    <span>{selectedShape.grade}</span>
                  </div>
                  <h2 className="math-sheet-title rgb-text">{selectedShape.name.toUpperCase()}</h2>
                </div>

                {/* Responsive Adaptive Body: Horizontal Split on Desktop Web, Vertical Stack on Mobile */}
                <div className="math-sheet-adaptive">
                  {/* Visual Diagram Column (Large Hero Figure + Symbol Legend) */}
                  <aside className="math-sheet-visual-col">
                    <div className="math-hero-figure-box">
                      <MathDiagram svgKey={selectedShape.svgKey} size="hero" />
                    </div>
                    <p className="math-sheet-intro">{selectedShape.sheetIntro}</p>

                    <div className="math-legend-card">
                      <div className="math-legend-heading">Chú thích ký hiệu</div>
                      <div className="math-legend-list">
                        {selectedShape.legend.map((item, idx) => (
                          <div key={idx} className="math-legend-item">
                            <span className="math-legend-sym">
                              <MathFormula latex={item.sym} display={false} />
                            </span>
                            <span className="math-legend-desc">{item.desc}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </aside>

                  {/* Formula Table + Quick Calculator Column */}
                  <div className="math-sheet-formulas-col">
                    <div className="math-formula-sheet-list">
                      {selectedShape.formulas.map((f, idx) => (
                        <div key={idx} className={`math-visual-formula-row tag-${f.tag || 'hethuc'}`}>
                          <div className="math-vrow-header">
                            <span className="math-vrow-label">{f.label}</span>
                            {f.tag && (
                              <span className={`math-vrow-tag tag-${f.tag}`}>
                                {FORMULA_TAG_LABEL[f.tag]}
                              </span>
                            )}
                          </div>
                          <div className="math-vrow-math">
                            <MathFormula latex={f.latex} display />
                          </div>
                          {f.note && <div className="math-vrow-note">{f.note}</div>}
                        </div>
                      ))}
                    </div>

                    {selectedShape.calcFields && selectedShape.compute && (
                      <ShapeCalculator shape={selectedShape} />
                    )}
                  </div>
                </div>
              </section>
            </div>
          )}
        </div>
      )}

      {/* ==================== TAB 2: TÍNH CHẤT CÁC ĐƯỜNG ==================== */}
      {activeTab === 'lines' && (
        <div className="math-panel">
          {!selectedLine ? (
            <>
              <div className="math-toolbar">
                <div className="math-filter-group">
                  {(['all', 'triangle', 'relation', 'circle', 'conic'] as const).map(cat => (
                    <button
                      key={cat}
                      type="button"
                      className={`math-filter-btn ${lineFilter === cat ? 'active' : ''} ${isGuest ? 'guest-locked' : ''}`}
                      onClick={() => {
                        if (!requireMemberFeature(`🎨 Lọc Các Đường: ${LINE_CAT_LABELS[cat]}`)) return;
                        setLineFilter(cat);
                      }}
                    >
                      {LINE_CAT_LABELS[cat]}
                    </button>
                  ))}
                </div>
                <div
                  className={`math-search-wrap ${isGuest ? 'guest-locked' : ''}`}
                  onClick={() => {
                    if (isGuest) requireMemberFeature('🔍 Tìm Kiếm Các Đường Toán Học');
                  }}
                >
                  <input
                    type="text"
                    className="math-search-input"
                    placeholder="Tìm đường (vd: trung tuyến, tiếp tuyến, Talet, tiệm cận)..."
                    value={lineQuery}
                    readOnly={isGuest}
                    onFocus={e => {
                      if (isGuest) {
                        e.currentTarget.blur();
                        requireMemberFeature('🔍 Tìm Kiếm Các Đường Toán Học');
                      }
                    }}
                    onChange={e => {
                      if (isGuest) return;
                      setLineQuery(e.target.value);
                    }}
                  />
                  {lineQuery && !isGuest && (
                    <button
                      type="button"
                      className="math-search-clear"
                      onClick={() => setLineQuery('')}
                      aria-label="Xóa từ khóa"
                    >
                      ✕
                    </button>
                  )}
                </div>
              </div>

              {filteredLines.length === 0 ? (
                <div className="math-empty-state">
                  Không tìm thấy đường nào khớp với &ldquo;{lineQuery}&rdquo;.
                </div>
              ) : (
                <div className="math-selector-grid">
                  {filteredLines.map((item, idx) => (
                    <button
                      key={item.id}
                      type="button"
                      className={`math-shape-tile ${isGuest ? 'guest-locked' : ''}`}
                      style={
                        {
                          '--tile-accent': item.accent,
                          '--wave-delay': idx
                        } as CSSProperties
                      }
                      onMouseMove={handleRgbCardSpotlight}
                      onClick={() => openLine(item.id)}
                    >
                      <div className="math-tile-top">
                        <span className="math-tile-num">
                          {String(idx + 1).padStart(2, '0')} · {item.grade}
                        </span>
                        <span className="math-tile-cat">{getLineCategoryLabel(item.category)}</span>
                      </div>

                      <div className="math-tile-diagram">
                        <MathDiagram svgKey={item.svgKey} size="card" />
                      </div>

                      <div className="math-tile-body">
                        <h3 className="math-tile-name">{item.name}</h3>
                        <p className="math-tile-desc">{item.definition}</p>
                      </div>

                      <div className="math-tile-footer">
                        <span className="math-tile-count">{item.properties.length} tính chất</span>
                        <span className="math-tile-open">
                          {isGuest ? '🔒 Đăng nhập để mở' : 'Xem chi tiết →'}
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </>
          ) : (
            <div
              className="math-detail-view"
              style={{ '--tile-accent': selectedLine.accent } as CSSProperties}
            >
              <div className="math-detail-nav">
                <button
                  type="button"
                  className="math-back-btn"
                  onClick={() => setSelectedLineId(null)}
                >
                  ← Quay lại danh sách các đường
                </button>
                <div className="math-detail-pager">
                  <button
                    type="button"
                    className="math-pager-btn"
                    onClick={() => {
                      const prevIdx = (lineIndex - 1 + MATH_LINES.length) % MATH_LINES.length;
                      openLine(MATH_LINES[prevIdx].id);
                    }}
                  >
                    ← Mục trước
                  </button>
                  <span className="math-pager-count">
                    {lineIndex + 1} / {MATH_LINES.length}
                  </span>
                  <button
                    type="button"
                    className="math-pager-btn"
                    onClick={() => {
                      const nextIdx = (lineIndex + 1) % MATH_LINES.length;
                      openLine(MATH_LINES[nextIdx].id);
                    }}
                  >
                    Mục sau →
                  </button>
                </div>
              </div>

              <section className="math-sheet-board">
                <div className="math-sheet-banner">
                  <div className="math-sheet-banner-meta">
                    <span>{getLineCategoryLabel(selectedLine.category)}</span>
                    <span aria-hidden="true">·</span>
                    <span>{selectedLine.grade}</span>
                  </div>
                  <h2 className="math-sheet-title rgb-text">{selectedLine.name.toUpperCase()}</h2>
                </div>

                <div className="math-sheet-adaptive">
                  <aside className="math-sheet-visual-col">
                    <div className="math-hero-figure-box">
                      <MathDiagram svgKey={selectedLine.svgKey} size="hero" />
                    </div>
                    <p className="math-sheet-intro">{selectedLine.definition}</p>
                  </aside>

                  <div className="math-sheet-formulas-col">
                    <div className="math-props-board">
                      <div className="math-legend-heading">Tính chất trọng tâm</div>
                      <ul className="math-props-list">
                        {selectedLine.properties.map((prop, idx) => (
                          <li key={idx}>{prop}</li>
                        ))}
                      </ul>
                    </div>

                    {selectedLine.keyFormulas && selectedLine.keyFormulas.length > 0 && (
                      <div className="math-formula-sheet-list">
                        {selectedLine.keyFormulas.map((f, idx) => (
                          <div key={idx} className="math-visual-formula-row tag-hethuc">
                            <div className="math-vrow-header">
                              <span className="math-vrow-label">{f.label}</span>
                            </div>
                            <div className="math-vrow-math">
                              <MathFormula latex={f.latex} display />
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </section>
            </div>
          )}
        </div>
      )}

      {/* ==================== TAB 3: BẢNG ĐỔI ĐƠN VỊ ĐO ==================== */}
      {activeTab === 'units' && (
        <div className="math-panel">
          <div className="math-filter-group math-unit-cats">
            {UNIT_CATEGORIES.map(cat => (
              <button
                key={cat.id}
                type="button"
                className={`math-filter-btn ${unitCatId === cat.id ? 'active' : ''}`}
                onClick={() => handleUnitCategoryChange(cat.id)}
              >
                {cat.name}
              </button>
            ))}
          </div>

          <div className="unit-converter-layout">
            {/* Left: Interactive Live Converter */}
            <section className="unit-converter-box math-rgb-panel">
              <div className="unit-box-meta">
                <span>Đổi nhanh {activeUnitCategory.name}</span>
                <span aria-hidden="true">·</span>
                <span>{activeUnitCategory.baseHint}</span>
              </div>

              <div className="unit-controls-row">
                <label className="unit-field">
                  <span>Giá trị cần đổi</span>
                  <input
                    type="number"
                    step="any"
                    value={unitAmount}
                    onChange={e => setUnitAmount(e.target.value)}
                    placeholder="Nhập số..."
                  />
                </label>

                <label className="unit-field">
                  <span>Từ đơn vị</span>
                  <select value={fromUnit.id} onChange={e => setFromUnitId(e.target.value)}>
                    {activeUnitCategory.units.map(u => (
                      <option key={u.id} value={u.id}>
                        {u.symbol} — {u.name}
                      </option>
                    ))}
                  </select>
                </label>

                <button
                  type="button"
                  className="unit-swap-btn"
                  onClick={swapUnits}
                  title="Đảo chiều đơn vị"
                  aria-label="Đảo chiều đơn vị"
                >
                  ⇄
                </button>

                <label className="unit-field">
                  <span>Sang đơn vị</span>
                  <select value={toUnit.id} onChange={e => setToUnitId(e.target.value)}>
                    {activeUnitCategory.units.map(u => (
                      <option key={u.id} value={u.id}>
                        {u.symbol} — {u.name}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="unit-result-banner">
                <div className="unit-result-eq">
                  <span>
                    {Number.isFinite(parsedAmount) ? formatUnitNumber(parsedAmount) : '0'} {fromUnit.symbol}
                  </span>
                  <span className="unit-eq-sign">=</span>
                  <strong className="unit-result-val">
                    {formatUnitNumber(convertedValue)} {toUnit.symbol}
                  </strong>
                </div>
                <div className="unit-ladder-note">{activeUnitCategory.ladderNote}</div>
              </div>

              {/* Exact Special Angles Table for Angle Category (KaTeX rendered!) */}
              {activeUnitCategory.id === 'angle' && (
                <div className="unit-special-angles">
                  <div className="unit-table-heading">Bảng đổi Độ ↔ Radian &amp; Giá trị lượng giác đặc biệt</div>
                  <div className="unit-table-scroll">
                    <table className="math-data-table">
                      <thead>
                        <tr>
                          <th>Độ (°)</th>
                          <th>Radian (rad)</th>
                          <th>sin</th>
                          <th>cos</th>
                          <th>tan</th>
                        </tr>
                      </thead>
                      <tbody>
                        {SPECIAL_ANGLES.map(row => (
                          <tr key={row.deg}>
                            <td>{row.deg}</td>
                            <td className="mono-accent">
                              <MathFormula latex={row.rad} display={false} />
                            </td>
                            <td>
                              <MathFormula latex={row.sin} display={false} />
                            </td>
                            <td>
                              <MathFormula latex={row.cos} display={false} />
                            </td>
                            <td>
                              <MathFormula latex={row.tan} display={false} />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </section>

            {/* Right: Simultaneous Reference Conversion Table */}
            <section className="unit-matrix-box math-rgb-panel">
              <div className="unit-table-heading">
                Bảng quy đổi toàn bộ đơn vị {activeUnitCategory.name}
              </div>
              <div className="unit-table-scroll">
                <table className="math-data-table">
                  <thead>
                    <tr>
                      <th>Ký hiệu</th>
                      <th>Tên đơn vị</th>
                      <th>Giá trị quy đổi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {activeUnitCategory.units.map(u => {
                      const val = Number.isFinite(baseValue) ? baseValue / u.toBase : NaN;
                      const isTarget = u.id === toUnit.id;
                      const isSource = u.id === fromUnit.id;
                      return (
                        <tr
                          key={u.id}
                          className={isTarget ? 'row-target' : isSource ? 'row-source' : ''}
                          onClick={() => setToUnitId(u.id)}
                          title="Bấm để chọn làm đơn vị đích"
                        >
                          <td className="mono-accent">{u.symbol}</td>
                          <td>{u.name}</td>
                          <td className="num-col">{formatUnitNumber(val)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        </div>
      )}
    </div>
  );
}
