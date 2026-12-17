import { MathFormula } from './MathFormula';
import {
  analyzeNumberForms,
  parseCompoundSlashValues,
  parseSingleFormattedValue,
  selectDisplayForMode,
  type ResultDisplayMode
} from '../utils/mathNumberFormat';

export const RESULT_FORMAT_OPTIONS: { id: ResultDisplayMode; label: string; title: string }[] = [
  { id: 'auto', label: 'Tự động', title: 'Ưu tiên dạng chính xác (căn thức, π, phân số) kèm số thập phân' },
  { id: 'decimal', label: 'Thập phân', title: 'Hiển thị dạng số thập phân' },
  { id: 'fraction', label: 'Phân số', title: 'Hiển thị dạng phân số p/q và hỗn số' },
  { id: 'radical', label: 'Căn thức / π', title: 'Hiển thị dạng căn thức rút gọn a√b/c và bội của π' },
  { id: 'scientific', label: 'Khoa học', title: 'Hiển thị dạng chuẩn khoa học a × 10ⁿ' },
  { id: 'all', label: 'Tất cả dạng', title: 'Hiển thị đồng thời mọi dạng biểu diễn của kết quả' }
];

export function ResultFormatBar({
  mode,
  onChange
}: {
  mode: ResultDisplayMode;
  onChange: (next: ResultDisplayMode) => void;
}) {
  return (
    <div className="result-format-bar" role="group" aria-label="Dạng hiển thị kết quả">
      <span className="result-format-title">Dạng kết quả:</span>
      <div className="result-format-pills">
        {RESULT_FORMAT_OPTIONS.map(opt => (
          <button
            key={opt.id}
            type="button"
            className={`result-format-btn ${mode === opt.id ? 'active' : ''}`}
            onClick={() => onChange(opt.id)}
            title={opt.title}
          >
            {opt.label}
          </button>
        ))}
      </div>
    </div>
  );
}

interface FormattedResultValueProps {
  value: string;
  mode: ResultDisplayMode;
  raw?: number;
  rawList?: number[];
  unit?: string;
  isAngle?: boolean;
}

export function FormattedResultValue({
  value,
  mode,
  raw,
  rawList,
  unit,
  isAngle
}: FormattedResultValueProps) {
  // Case 1: High-precision explicit numeric list (e.g. "r / R" or "U_R / U_L / U_C")
  if (rawList && rawList.length > 0 && rawList.every(n => Number.isFinite(n))) {
    const bundles = rawList.map(n =>
      analyzeNumberForms(n, '', { highPrecision: true, isAngle })
    );
    const uSuffix = unit ? `\\;\\text{${unit}}` : '';

    if (mode === 'all') {
      return (
        <div className="result-all-forms">
          <div className="result-form-chip">
            <span className="result-form-tag">Căn / Phân số</span>
            <span className="result-form-math">
              <MathFormula
                latex={`${bundles.map(b => selectDisplayForMode(b, 'auto').primaryLatex).join('\\; / \\;')}${uSuffix}`}
                display={false}
              />
            </span>
          </div>
          <div className="result-form-chip">
            <span className="result-form-tag">Thập phân</span>
            <span className="result-form-math">
              <MathFormula
                latex={`${bundles.map(b => b.decimalLatex).join('\\; / \\;')}${uSuffix}`}
                display={false}
              />
            </span>
          </div>
          <div className="result-form-chip">
            <span className="result-form-tag">Phân số</span>
            <span className="result-form-math">
              <MathFormula
                latex={`${bundles.map(b => selectDisplayForMode(b, 'fraction').primaryLatex).join('\\; / \\;')}${uSuffix}`}
                display={false}
              />
            </span>
          </div>
        </div>
      );
    }

    const primaries = bundles.map(b => selectDisplayForMode(b, mode).primaryLatex);
    const hasSymbolic = bundles.some(
      (b, idx) => primaries[idx] !== b.decimalLatex
    );
    return (
      <div className="result-katex-stack">
        <strong className="result-katex-primary">
          <MathFormula latex={`${primaries.join('\\; / \\;')}${uSuffix}`} display={false} />
        </strong>
        {hasSymbolic && mode !== 'decimal' && (
          <span className="result-katex-secondary">
            <MathFormula
              latex={`\\approx ${bundles.map(b => b.decimalLatex).join('\\; / \\;')}${uSuffix}`}
              display={false}
            />
          </span>
        )}
      </div>
    );
  }

  // Case 2: High-precision single raw number OR parsed single number from legacy string
  let targetRaw = raw;
  let targetUnit = unit ?? '';
  let targetIsAngle = isAngle;
  let highPrecision = false;

  if (typeof targetRaw === 'number' && Number.isFinite(targetRaw)) {
    highPrecision = true;
  } else {
    const parsedSingle = parseSingleFormattedValue(value);
    if (parsedSingle) {
      targetRaw = parsedSingle.num;
      if (!targetUnit) targetUnit = parsedSingle.unit;
      if (targetIsAngle === undefined) targetIsAngle = parsedSingle.isAngle;
      highPrecision = false;
    } else {
      // Fallback: slash-separated string like "1.633 / 3.5722"
      const parsedPair = parseCompoundSlashValues(value);
      if (parsedPair) {
        const bundles = parsedPair.nums.map(n =>
          analyzeNumberForms(n, '', { highPrecision: false })
        );
        const uSuffix = parsedPair.unit ? `\\;\\text{${parsedPair.unit}}` : '';
        if (mode === 'all') {
          return (
            <div className="result-all-forms">
              <div className="result-form-chip">
                <span className="result-form-tag">Thập phân</span>
                <span className="result-form-math">
                  <MathFormula
                    latex={`${bundles.map(b => b.decimalLatex).join('\\; / \\;')}${uSuffix}`}
                    display={false}
                  />
                </span>
              </div>
              <div className="result-form-chip">
                <span className="result-form-tag">Phân số</span>
                <span className="result-form-math">
                  <MathFormula
                    latex={`${bundles.map(b => selectDisplayForMode(b, 'fraction').primaryLatex).join('\\; / \\;')}${uSuffix}`}
                    display={false}
                  />
                </span>
              </div>
              <div className="result-form-chip">
                <span className="result-form-tag">Căn / π</span>
                <span className="result-form-math">
                  <MathFormula
                    latex={`${bundles.map(b => selectDisplayForMode(b, 'radical').primaryLatex).join('\\; / \\;')}${uSuffix}`}
                    display={false}
                  />
                </span>
              </div>
            </div>
          );
        }
        const primaries = bundles.map(b => selectDisplayForMode(b, mode).primaryLatex);
        return (
          <strong className="result-katex-primary">
            <MathFormula latex={`${primaries.join('\\; / \\;')}${uSuffix}`} display={false} />
          </strong>
        );
      }

      // Pure descriptive text or compound with parentheses (e.g. "Ảnh thật, ngược chiều")
      return <strong className="result-plain-text">{value}</strong>;
    }
  }

  const bundle = analyzeNumberForms(targetRaw, targetUnit, {
    highPrecision,
    isAngle: targetIsAngle
  });

  if (mode === 'all') {
    return (
      <div className="result-all-forms">
        {bundle.variants.map(v => (
          <div key={`${v.kind}-${v.label}`} className={`result-form-chip kind-${v.kind}`}>
            <span className="result-form-tag">{v.label}</span>
            <span className="result-form-math">
              <MathFormula latex={v.latex} display={false} />
            </span>
          </div>
        ))}
      </div>
    );
  }

  const chosen = selectDisplayForMode(bundle, mode);
  return (
    <div className="result-katex-stack">
      <strong className="result-katex-primary">
        <MathFormula latex={chosen.primaryLatex} display={false} />
      </strong>
      {chosen.secondaryLatex && (
        <span className="result-katex-secondary">
          <MathFormula latex={chosen.secondaryLatex} display={false} />
        </span>
      )}
    </div>
  );
}
