import { useEffect, useMemo, useState, type CSSProperties, type MouseEvent } from 'react';
import {
  PHYSICS_CONSTANTS,
  PHYSICS_LAWS,
  PHYSICS_TOPICS,
  PHYSICS_UNIT_CATEGORIES,
  type LawCategory,
  type PhysicsCategory,
  type PhysicsLawItem,
  type PhysicsTag,
  type PhysicsTopic
} from '../data/physicsData';
import { PhysicsDiagram } from './PhysicsDiagrams';
import { MathFormula } from './MathFormula';
import { FormattedResultValue, ResultFormatBar } from './FormattedResultValue';
import { PHYSICS_SOLVERS } from '../utils/physicsSolver';
import type { ResultDisplayMode } from '../utils/mathNumberFormat';
import { openLoginFromGuest, requireMemberFeature, useGuestMode } from '../utils/guestGuard';

type PhysicsTab = 'formulas' | 'laws' | 'units';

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

function convertTemperature(val: number, fromId: string, toId: string): number {
  if (!Number.isFinite(val)) return NaN;
  let celsius = val;
  if (fromId === 'K') celsius = val - 273.15;
  else if (fromId === 'F') celsius = ((val - 32) * 5) / 9;

  if (toId === 'K') return celsius + 273.15;
  if (toId === 'F') return (celsius * 9) / 5 + 32;
  return celsius;
}

function handleRgbCardSpotlight(e: MouseEvent<HTMLElement>) {
  const rect = e.currentTarget.getBoundingClientRect();
  const x = ((e.clientX - rect.left) / rect.width) * 100;
  const y = ((e.clientY - rect.top) / rect.height) * 100;
  e.currentTarget.style.setProperty('--mx', `${x.toFixed(1)}%`);
  e.currentTarget.style.setProperty('--my', `${y.toFixed(1)}%`);
}

function SmartPhysicsCalculator({ topic }: { topic: PhysicsTopic }) {
  const solver = PHYSICS_SOLVERS[topic.id];
  const [rawValues, setRawValues] = useState<Record<string, string>>(
    () => ({ ...(solver?.presets[0]?.values || {}) })
  );
  const [resultMode, setResultMode] = useState<ResultDisplayMode>('auto');

  useEffect(() => {
    setRawValues({ ...(PHYSICS_SOLVERS[topic.id]?.presets[0]?.values || {}) });
  }, [topic.id]);

  const output = useMemo(() => {
    if (!solver) {
      return { status: 'need-more' as const, results: [], steps: [] };
    }
    return solver.solve(rawValues);
  }, [solver, rawValues]);

  if (!solver) return null;

  const filledCount = solver.fields.filter(f => (rawValues[f.key] || '').trim() !== '').length;

  return (
    <div className="math-calc-panel math-smart-calc">
      <div className="math-smart-calc-top">
        <div className="math-calc-heading">
          <span className="math-calc-dot" aria-hidden="true" />
          Tính nhanh thông minh ({topic.shortName})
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
              <div className="math-smart-steps-title">Công thức &amp; các bước giải chi tiết</div>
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

const TOPIC_CAT_LABELS: Record<'all' | PhysicsCategory, string> = {
  all: `Tất cả (${PHYSICS_TOPICS.length})`,
  mechanics: 'Cơ học',
  thermo: 'Nhiệt & Khí',
  electro: 'Điện & Từ',
  'wave-optics': 'Dao động · Sóng · Quang',
  modern: 'Lượng tử & Hạt nhân'
};

const LAW_CAT_LABELS: Record<'all' | LawCategory, string> = {
  all: `Tất cả (${PHYSICS_LAWS.length})`,
  mechanics: 'Cơ học',
  thermo: 'Nhiệt & Khí',
  electro: 'Điện & Từ',
  'optics-modern': 'Quang & Hạt nhân'
};

const PHYSICS_TAG_LABEL: Record<PhysicsTag, string> = {
  coban: 'Cơ bản',
  nangluong: 'Năng lượng',
  dinhluat: 'Định luật',
  hethuc: 'Hệ thức'
};

function getTopicCatLabel(cat: PhysicsCategory): string {
  if (cat === 'mechanics') return 'Cơ học';
  if (cat === 'thermo') return 'Nhiệt & Khí';
  if (cat === 'electro') return 'Điện & Từ';
  if (cat === 'wave-optics') return 'Dao động · Sóng · Quang';
  return 'Lượng tử & Hạt nhân';
}

function getLawCatLabel(cat: LawCategory): string {
  if (cat === 'mechanics') return 'Định luật Cơ học';
  if (cat === 'thermo') return 'Định luật Nhiệt & Khí';
  if (cat === 'electro') return 'Định luật Điện & Từ';
  return 'Định luật Quang & Hạt nhân';
}

export function PhysicsWorkspace() {
  const isGuest = useGuestMode();
  const [activeTab, setActiveTab] = useState<PhysicsTab>('formulas');
  const [rgbWave, setRgbWave] = useState<boolean>(false);

  // Tab 1: Physics Topics (Master-Detail)
  const [topicFilter, setTopicFilter] = useState<'all' | PhysicsCategory>('all');
  const [topicQuery, setTopicQuery] = useState('');
  const [selectedTopicId, setSelectedTopicId] = useState<string | null>(null);

  // Tab 2: Physics Laws (Master-Detail)
  const [lawFilter, setLawFilter] = useState<'all' | LawCategory>('all');
  const [lawQuery, setLawQuery] = useState('');
  const [selectedLawId, setSelectedLawId] = useState<string | null>(null);

  // Tab 3: Unit Converter & Constants
  const [unitCatId, setUnitCatId] = useState<string>('energy');
  const [unitAmount, setUnitAmount] = useState<string>('1');
  const [fromUnitId, setFromUnitId] = useState<string>('kWh');
  const [toUnitId, setToUnitId] = useState<string>('kJ');

  const activeUnitCategory = useMemo(
    () => PHYSICS_UNIT_CATEGORIES.find(c => c.id === unitCatId) || PHYSICS_UNIT_CATEGORIES[0],
    [unitCatId]
  );

  const handleUnitCategoryChange = (nextId: string) => {
    setUnitCatId(nextId);
    const cat = PHYSICS_UNIT_CATEGORIES.find(c => c.id === nextId);
    if (cat && cat.units.length >= 2) {
      if (nextId === 'energy') {
        setFromUnitId('kWh');
        setToUnitId('kJ');
      } else if (nextId === 'force') {
        setFromUnitId('kN');
        setToUnitId('N');
      } else if (nextId === 'power') {
        setFromUnitId('kW');
        setToUnitId('W');
      } else if (nextId === 'pressure') {
        setFromUnitId('atm');
        setToUnitId('Pa');
      } else if (nextId === 'temperature') {
        setFromUnitId('C');
        setToUnitId('K');
        setUnitAmount('27');
      } else if (nextId === 'frequency') {
        setFromUnitId('MHz');
        setToUnitId('kHz');
      } else {
        setFromUnitId(cat.units[0].id);
        setToUnitId(cat.units[1].id);
      }
    }
  };

  const filteredTopics = useMemo(() => {
    const q = normText(topicQuery.trim());
    return PHYSICS_TOPICS.filter(topic => {
      if (topicFilter !== 'all' && topic.category !== topicFilter) return false;
      if (!q) return true;
      const haystack = normText(
        `${topic.name} ${topic.shortName} ${topic.summary} ${topic.grade} ${topic.formulas
          .map(f => `${f.label} ${f.expr}`)
          .join(' ')}`
      );
      return haystack.includes(q);
    });
  }, [topicFilter, topicQuery]);

  const filteredLaws = useMemo(() => {
    const q = normText(lawQuery.trim());
    return PHYSICS_LAWS.filter(law => {
      if (lawFilter !== 'all' && law.category !== lawFilter) return false;
      if (!q) return true;
      const haystack = normText(
        `${law.name} ${law.statement} ${law.grade} ${law.conditions.join(' ')} ${law.formulas
          .map(f => `${f.label} ${f.expr}`)
          .join(' ')}`
      );
      return haystack.includes(q);
    });
  }, [lawFilter, lawQuery]);

  const selectedTopic: PhysicsTopic | null = useMemo(
    () => (selectedTopicId ? PHYSICS_TOPICS.find(t => t.id === selectedTopicId) || null : null),
    [selectedTopicId]
  );

  const selectedLaw: PhysicsLawItem | null = useMemo(
    () => (selectedLawId ? PHYSICS_LAWS.find(l => l.id === selectedLawId) || null : null),
    [selectedLawId]
  );

  const topicIndex = selectedTopic ? PHYSICS_TOPICS.findIndex(t => t.id === selectedTopic.id) : -1;
  const lawIndex = selectedLaw ? PHYSICS_LAWS.findIndex(l => l.id === selectedLaw.id) : -1;

  const parsedAmount = parseFloat(unitAmount.replace(',', '.'));
  const fromUnit =
    activeUnitCategory.units.find(u => u.id === fromUnitId) || activeUnitCategory.units[0];
  const toUnit =
    activeUnitCategory.units.find(u => u.id === toUnitId) ||
    activeUnitCategory.units[1] ||
    activeUnitCategory.units[0];

  const baseValue = Number.isFinite(parsedAmount) ? parsedAmount * fromUnit.toBase : NaN;
  const convertedValue = activeUnitCategory.isTemp
    ? convertTemperature(parsedAmount, fromUnit.id, toUnit.id)
    : Number.isFinite(baseValue)
      ? baseValue / toUnit.toBase
      : NaN;

  const swapUnits = () => {
    setFromUnitId(toUnit.id);
    setToUnitId(fromUnit.id);
  };

  useEffect(() => {
    if (!isGuest) return;
    setActiveTab('formulas');
    setRgbWave(false);
    setTopicFilter('all');
    setTopicQuery('');
    setSelectedTopicId(null);
    setLawFilter('all');
    setLawQuery('');
    setSelectedLawId(null);
  }, [isGuest]);

  const openTopic = (id: string) => {
    const topic = PHYSICS_TOPICS.find(t => t.id === id);
    if (!requireMemberFeature(`⚡ Bảng Công Thức & AI Giải Vật Lý: ${topic?.shortName || 'Vật Lý'}`)) {
      return;
    }
    setSelectedTopicId(id);
    const container = document.getElementById('subjectWorkspace');
    if (container) container.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openLaw = (id: string) => {
    const law = PHYSICS_LAWS.find(l => l.id === id);
    if (!requireMemberFeature(`📜 Chi Tiết Định Luật: ${law?.name || 'Định luật Vật Lý'}`)) {
      return;
    }
    setSelectedLawId(id);
    const container = document.getElementById('subjectWorkspace');
    if (container) container.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectTab = (tab: PhysicsTab) => {
    if (isGuest) {
      const label =
        tab === 'laws'
          ? '📜 Phân Mục: 15 Định Luật Vật Lý'
          : tab === 'units'
            ? '⚖️ Hằng Số & Đổi Đơn Vị Vật Lý'
            : '⚡ Công Thức Vật Lý';
      if (!requireMemberFeature(label)) return;
    }
    setActiveTab(tab);
  };

  return (
    <div className={`math-hub physics-hub ${rgbWave ? 'math-rgb-wave' : ''} ${isGuest ? 'is-guest-view' : ''}`}>
      {isGuest && (
        <div className="guest-view-banner workspace-guest-banner" role="status" aria-live="polite">
          <span className="guest-banner-text">
            👁 <strong>Chế độ Khách (Chỉ xem):</strong> Bạn chỉ có thể xem tổng quan môn Vật Lý — đăng nhập để mở bảng công thức, 15 định luật, AI giải bài và đổi đơn vị.
          </span>
          <button type="button" className="guest-banner-btn" onClick={openLoginFromGuest}>
            ⚡ Đăng nhập ngay
          </button>
        </div>
      )}

      {/* Primary 3-Module Segmented Navigation + RGB Wave Toggle */}
      <div className="math-top-deck">
        <div className="math-tab-bar" role="tablist" aria-label="Phân mục Vật lý">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'formulas'}
            className={`math-tab-btn ${activeTab === 'formulas' ? 'active' : ''}`}
            onClick={() => handleSelectTab('formulas')}
          >
            Công thức Vật lý
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'laws'}
            className={`math-tab-btn ${activeTab === 'laws' ? 'active' : ''} ${isGuest ? 'guest-locked' : ''}`}
            onClick={() => handleSelectTab('laws')}
          >
            Các Định luật (15)
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'units'}
            className={`math-tab-btn ${activeTab === 'units' ? 'active' : ''} ${isGuest ? 'guest-locked' : ''}`}
            onClick={() => handleSelectTab('units')}
          >
            Hằng số &amp; Đổi đơn vị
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

      {/* ==================== TAB 1: CÔNG THỨC VẬT LÝ (14 CHUYÊN ĐỀ) ==================== */}
      {activeTab === 'formulas' && (
        <div className="math-panel">
          {!selectedTopic ? (
            <>
              <div className="math-toolbar">
                <div className="math-filter-group">
                  {(['all', 'mechanics', 'thermo', 'electro', 'wave-optics', 'modern'] as const).map(
                    cat => (
                      <button
                        key={cat}
                        type="button"
                        className={`math-filter-btn ${topicFilter === cat ? 'active' : ''} ${isGuest ? 'guest-locked' : ''}`}
                        onClick={() => {
                          if (!requireMemberFeature(`🎨 Lọc Chuyên Đề Vật Lý: ${TOPIC_CAT_LABELS[cat]}`)) return;
                          setTopicFilter(cat);
                        }}
                      >
                        {TOPIC_CAT_LABELS[cat]}
                      </button>
                    )
                  )}
                </div>
                <div
                  className={`math-search-wrap ${isGuest ? 'guest-locked' : ''}`}
                  onClick={() => {
                    if (isGuest) requireMemberFeature('🔍 Tìm Kiếm Công Thức Vật Lý');
                  }}
                >
                  <input
                    type="text"
                    className="math-search-input"
                    placeholder="Tìm chuyên đề hoặc công thức (vd: Newton, Ôm, RLC, thấu kính)..."
                    value={topicQuery}
                    readOnly={isGuest}
                    onFocus={e => {
                      if (isGuest) {
                        e.currentTarget.blur();
                        requireMemberFeature('🔍 Tìm Kiếm Công Thức Vật Lý');
                      }
                    }}
                    onChange={e => {
                      if (isGuest) return;
                      setTopicQuery(e.target.value);
                    }}
                  />
                  {topicQuery && !isGuest && (
                    <button
                      type="button"
                      className="math-search-clear"
                      onClick={() => setTopicQuery('')}
                      aria-label="Xóa từ khóa"
                    >
                      ✕
                    </button>
                  )}
                </div>
              </div>

              {filteredTopics.length === 0 ? (
                <div className="math-empty-state">
                  Không tìm thấy chuyên đề Vật lý nào khớp với &ldquo;{topicQuery}&rdquo;.
                </div>
              ) : (
                <div className="math-selector-grid">
                  {filteredTopics.map((topic, idx) => (
                    <button
                      key={topic.id}
                      type="button"
                      className={`math-shape-tile ${isGuest ? 'guest-locked' : ''}`}
                      style={
                        {
                          '--tile-accent': topic.accent,
                          '--wave-delay': idx
                        } as CSSProperties
                      }
                      onMouseMove={handleRgbCardSpotlight}
                      onClick={() => openTopic(topic.id)}
                    >
                      <div className="math-tile-top">
                        <span className="math-tile-num">
                          {String(idx + 1).padStart(2, '0')} · {topic.grade}
                        </span>
                        <span className="math-tile-cat">{getTopicCatLabel(topic.category)}</span>
                      </div>

                      <div className="math-tile-diagram">
                        <PhysicsDiagram svgKey={topic.svgKey} size="card" />
                      </div>

                      <div className="math-tile-body">
                        <h3 className="math-tile-name">{topic.name}</h3>
                        <p className="math-tile-desc">{topic.summary}</p>
                      </div>

                      <div className="math-tile-footer">
                        <span className="math-tile-count">{topic.formulas.length} công thức</span>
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
            /* ==================== BẢNG CÔNG THỨC CHI TIẾT + AI TÍNH TOÁN ==================== */
            <div
              className="math-detail-view"
              style={{ '--tile-accent': selectedTopic.accent } as CSSProperties}
            >
              <div className="math-detail-nav">
                <button
                  type="button"
                  className="math-back-btn"
                  onClick={() => setSelectedTopicId(null)}
                >
                  ← Quay lại danh sách chuyên đề
                </button>
                <div className="math-detail-pager">
                  <button
                    type="button"
                    className="math-pager-btn"
                    onClick={() => {
                      const prevIdx =
                        (topicIndex - 1 + PHYSICS_TOPICS.length) % PHYSICS_TOPICS.length;
                      openTopic(PHYSICS_TOPICS[prevIdx].id);
                    }}
                  >
                    ← Mục trước
                  </button>
                  <span className="math-pager-count">
                    {topicIndex + 1} / {PHYSICS_TOPICS.length}
                  </span>
                  <button
                    type="button"
                    className="math-pager-btn"
                    onClick={() => {
                      const nextIdx = (topicIndex + 1) % PHYSICS_TOPICS.length;
                      openTopic(PHYSICS_TOPICS[nextIdx].id);
                    }}
                  >
                    Mục sau →
                  </button>
                </div>
              </div>

              <section className="math-sheet-board">
                <div className="math-sheet-banner">
                  <div className="math-sheet-banner-meta">
                    <span>{getTopicCatLabel(selectedTopic.category)}</span>
                    <span aria-hidden="true">·</span>
                    <span>{selectedTopic.grade}</span>
                  </div>
                  <h2 className="math-sheet-title rgb-text">{selectedTopic.name.toUpperCase()}</h2>
                </div>

                {/* Responsive Adaptive Body: Horizontal Split on Desktop Web, Vertical Stack on Portrait Phone */}
                <div className="math-sheet-adaptive">
                  <aside className="math-sheet-visual-col">
                    <div className="math-hero-figure-box">
                      <PhysicsDiagram svgKey={selectedTopic.svgKey} size="hero" />
                    </div>
                    <p className="math-sheet-intro">{selectedTopic.sheetIntro}</p>

                    <div className="math-legend-card">
                      <div className="math-legend-heading">Chú thích đại lượng &amp; đơn vị SI</div>
                      <div className="math-legend-list">
                        {selectedTopic.legend.map((item, idx) => (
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

                  <div className="math-sheet-formulas-col">
                    <div className="math-formula-sheet-list">
                      {selectedTopic.formulas.map((f, idx) => (
                        <div key={idx} className={`math-visual-formula-row tag-${f.tag || 'hethuc'}`}>
                          <div className="math-vrow-header">
                            <span className="math-vrow-label">{f.label}</span>
                            {f.tag && (
                              <span className={`math-vrow-tag tag-${f.tag}`}>
                                {PHYSICS_TAG_LABEL[f.tag]}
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

                    <SmartPhysicsCalculator key={selectedTopic.id} topic={selectedTopic} />
                  </div>
                </div>
              </section>
            </div>
          )}
        </div>
      )}

      {/* ==================== TAB 2: CÁC ĐỊNH LUẬT VẬT LÝ (15 ĐỊNH LUẬT CẤP 2 & 3) ==================== */}
      {activeTab === 'laws' && (
        <div className="math-panel">
          {!selectedLaw ? (
            <>
              <div className="math-toolbar">
                <div className="math-filter-group">
                  {(['all', 'mechanics', 'thermo', 'electro', 'optics-modern'] as const).map(cat => (
                    <button
                      key={cat}
                      type="button"
                      className={`math-filter-btn ${lawFilter === cat ? 'active' : ''} ${isGuest ? 'guest-locked' : ''}`}
                      onClick={() => {
                        if (!requireMemberFeature(`🎨 Lọc Định Luật Vật Lý: ${LAW_CAT_LABELS[cat]}`)) return;
                        setLawFilter(cat);
                      }}
                    >
                      {LAW_CAT_LABELS[cat]}
                    </button>
                  ))}
                </div>
                <div
                  className={`math-search-wrap ${isGuest ? 'guest-locked' : ''}`}
                  onClick={() => {
                    if (isGuest) requireMemberFeature('🔍 Tìm Kiếm Định Luật Vật Lý');
                  }}
                >
                  <input
                    type="text"
                    className="math-search-input"
                    placeholder="Tìm định luật (vd: Newton, Ác-si-mét, Cu-lông, Faraday, Bo)..."
                    value={lawQuery}
                    readOnly={isGuest}
                    onFocus={e => {
                      if (isGuest) {
                        e.currentTarget.blur();
                        requireMemberFeature('🔍 Tìm Kiếm Định Luật Vật Lý');
                      }
                    }}
                    onChange={e => {
                      if (isGuest) return;
                      setLawQuery(e.target.value);
                    }}
                  />
                  {lawQuery && !isGuest && (
                    <button
                      type="button"
                      className="math-search-clear"
                      onClick={() => setLawQuery('')}
                      aria-label="Xóa từ khóa"
                    >
                      ✕
                    </button>
                  )}
                </div>
              </div>

              {filteredLaws.length === 0 ? (
                <div className="math-empty-state">
                  Không tìm thấy định luật nào khớp với &ldquo;{lawQuery}&rdquo;.
                </div>
              ) : (
                <div className="math-selector-grid">
                  {filteredLaws.map((law, idx) => (
                    <button
                      key={law.id}
                      type="button"
                      className={`math-shape-tile ${isGuest ? 'guest-locked' : ''}`}
                      style={
                        {
                          '--tile-accent': law.accent,
                          '--wave-delay': idx
                        } as CSSProperties
                      }
                      onMouseMove={handleRgbCardSpotlight}
                      onClick={() => openLaw(law.id)}
                    >
                      <div className="math-tile-top">
                        <span className="math-tile-num">
                          {String(idx + 1).padStart(2, '0')} · {law.grade}
                        </span>
                        <span className="math-tile-cat">{getLawCatLabel(law.category)}</span>
                      </div>

                      <div className="math-tile-diagram">
                        <PhysicsDiagram svgKey={law.svgKey} size="card" />
                      </div>

                      <div className="math-tile-body">
                        <h3 className="math-tile-name">{law.name}</h3>
                        <p className="math-tile-desc">{law.statement}</p>
                      </div>

                      <div className="math-tile-footer">
                        <span className="math-tile-count">{law.formulas.length} biểu thức</span>
                        <span className="math-tile-open">
                          {isGuest ? '🔒 Đăng nhập để mở' : 'Xem định luật →'}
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
              style={{ '--tile-accent': selectedLaw.accent } as CSSProperties}
            >
              <div className="math-detail-nav">
                <button
                  type="button"
                  className="math-back-btn"
                  onClick={() => setSelectedLawId(null)}
                >
                  ← Quay lại danh sách định luật
                </button>
                <div className="math-detail-pager">
                  <button
                    type="button"
                    className="math-pager-btn"
                    onClick={() => {
                      const prevIdx = (lawIndex - 1 + PHYSICS_LAWS.length) % PHYSICS_LAWS.length;
                      openLaw(PHYSICS_LAWS[prevIdx].id);
                    }}
                  >
                    ← Định luật trước
                  </button>
                  <span className="math-pager-count">
                    {lawIndex + 1} / {PHYSICS_LAWS.length}
                  </span>
                  <button
                    type="button"
                    className="math-pager-btn"
                    onClick={() => {
                      const nextIdx = (lawIndex + 1) % PHYSICS_LAWS.length;
                      openLaw(PHYSICS_LAWS[nextIdx].id);
                    }}
                  >
                    Định luật sau →
                  </button>
                </div>
              </div>

              <section className="math-sheet-board">
                <div className="math-sheet-banner">
                  <div className="math-sheet-banner-meta">
                    <span>{getLawCatLabel(selectedLaw.category)}</span>
                    <span aria-hidden="true">·</span>
                    <span>{selectedLaw.grade}</span>
                  </div>
                  <h2 className="math-sheet-title rgb-text">{selectedLaw.name.toUpperCase()}</h2>
                </div>

                <div className="math-sheet-adaptive">
                  <aside className="math-sheet-visual-col">
                    <div className="math-hero-figure-box">
                      <PhysicsDiagram svgKey={selectedLaw.svgKey} size="hero" />
                    </div>
                  </aside>

                  <div className="math-sheet-formulas-col">
                    <div className="math-props-board">
                      <div className="math-legend-heading">Phát biểu định luật</div>
                      <p className="physics-law-statement">{selectedLaw.statement}</p>
                    </div>

                    {selectedLaw.formulas.length > 0 && (
                      <div className="math-formula-sheet-list">
                        {selectedLaw.formulas.map((f, idx) => (
                          <div key={idx} className="math-visual-formula-row tag-dinhluat">
                            <div className="math-vrow-header">
                              <span className="math-vrow-label">{f.label}</span>
                              <span className="math-vrow-tag tag-dinhluat">Biểu thức</span>
                            </div>
                            <div className="math-vrow-math">
                              <MathFormula latex={f.latex} display />
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="math-props-board">
                      <div className="math-legend-heading">Điều kiện áp dụng &amp; Lưu ý quan trọng</div>
                      <ul className="math-props-list">
                        {selectedLaw.conditions.map((cond, idx) => (
                          <li key={idx}>{cond}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              </section>
            </div>
          )}
        </div>
      )}

      {/* ==================== TAB 3: HẰNG SỐ VẬT LÝ & ĐỔI ĐƠN VỊ ==================== */}
      {activeTab === 'units' && (
        <div className="math-panel">
          <div className="math-filter-group math-unit-cats">
            {PHYSICS_UNIT_CATEGORIES.map(cat => (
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
            {/* Left: Interactive Live Physics Unit Converter */}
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
                    {Number.isFinite(parsedAmount) ? formatUnitNumber(parsedAmount) : '0'}{' '}
                    {fromUnit.symbol}
                  </span>
                  <span className="unit-eq-sign">=</span>
                  <strong className="unit-result-val">
                    {formatUnitNumber(convertedValue)} {toUnit.symbol}
                  </strong>
                </div>
                <div className="unit-ladder-note">{activeUnitCategory.ladderNote}</div>
              </div>
            </section>

            {/* Right: Live All-Units Matrix */}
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
                      const val = activeUnitCategory.isTemp
                        ? convertTemperature(parsedAmount, fromUnit.id, u.id)
                        : Number.isFinite(baseValue)
                          ? baseValue / u.toBase
                          : NaN;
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

          {/* Standard Physical Constants Table (KaTeX) */}
          <section className="unit-matrix-box math-rgb-panel physics-constants-panel">
            <div className="unit-table-heading">
              Bảng Hằng số Vật lý chuẩn (Thường dùng thi THCS, THPT &amp; ĐH)
            </div>
            <div className="unit-table-scroll">
              <table className="math-data-table physics-const-table">
                <thead>
                  <tr>
                    <th>Ký hiệu</th>
                    <th>Tên hằng số</th>
                    <th>Giá trị chuẩn</th>
                    <th>Đơn vị</th>
                    <th>Ghi chú</th>
                  </tr>
                </thead>
                <tbody>
                  {PHYSICS_CONSTANTS.map(item => (
                    <tr key={item.name}>
                      <td className="mono-accent">
                        <MathFormula latex={item.symLatex} display={false} />
                      </td>
                      <td>{item.name}</td>
                      <td className="physics-const-val">
                        <MathFormula latex={item.valLatex} display={false} />
                      </td>
                      <td className="mono-accent">{item.unit}</td>
                      <td className="physics-const-note">{item.note}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
