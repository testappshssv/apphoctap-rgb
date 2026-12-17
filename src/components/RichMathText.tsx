import { Fragment, type ReactNode } from 'react';
import { MathFormula } from './MathFormula';
import { SafeSvgDiagram } from './SafeSvgDiagram';
import { ExactGeometryDiagram } from './ExactGeometryDiagram';

function renderInlineSegments(text: string, keyPrefix: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  // Matches inline LaTeX ($...$ or \(...\)), bold (**...**), or inline code (`...`)
  const tokenRegex = /(\\\((.+?)\\\)|\$([^$\n]+?)\$|\*\*([^*]+?)\*\*|`([^`\n]+?)`)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let idx = 0;

  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }

    if (match[2] !== undefined) {
      nodes.push(
        <MathFormula key={`${keyPrefix}-m-${idx++}`} latex={match[2].trim()} display={false} />
      );
    } else if (match[3] !== undefined) {
      nodes.push(
        <MathFormula key={`${keyPrefix}-d-${idx++}`} latex={match[3].trim()} display={false} />
      );
    } else if (match[4] !== undefined) {
      nodes.push(
        <strong key={`${keyPrefix}-b-${idx++}`} className="ai-rich-bold">
          {renderInlineSegments(match[4], `${keyPrefix}-bi-${idx}`)}
        </strong>
      );
    } else if (match[5] !== undefined) {
      nodes.push(
        <code key={`${keyPrefix}-c-${idx++}`} className="ai-rich-code">
          {match[5]}
        </code>
      );
    }

    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return nodes;
}

function renderTextBlock(block: string, blockKey: string): ReactNode {
  const lines = block.split('\n');
  const elements: ReactNode[] = [];
  let listItems: { ordered: boolean; items: string[] } | null = null;

  const flushList = (idx: number) => {
    if (!listItems) return;
    if (listItems.ordered) {
      elements.push(
        <ol key={`${blockKey}-ol-${idx}`} className="ai-rich-list is-ordered">
          {listItems.items.map((item, li) => (
            <li key={li}>{renderInlineSegments(item, `${blockKey}-oli-${idx}-${li}`)}</li>
          ))}
        </ol>
      );
    } else {
      elements.push(
        <ul key={`${blockKey}-ul-${idx}`} className="ai-rich-list">
          {listItems.items.map((item, li) => (
            <li key={li}>{renderInlineSegments(item, `${blockKey}-uli-${idx}-${li}`)}</li>
          ))}
        </ul>
      );
    }
    listItems = null;
  };

  lines.forEach((rawLine, lineIdx) => {
    const line = rawLine.trim();
    if (!line) {
      flushList(lineIdx);
      return;
    }

    const headingMatch = /^(#{1,4})\s+(.+)$/.exec(line);
    if (headingMatch) {
      flushList(lineIdx);
      elements.push(
        <h4 key={`${blockKey}-h-${lineIdx}`} className="ai-rich-heading">
          {renderInlineSegments(headingMatch[2], `${blockKey}-hi-${lineIdx}`)}
        </h4>
      );
      return;
    }

    const ulMatch = /^[-*•]\s+(.+)$/.exec(line);
    if (ulMatch) {
      if (!listItems || listItems.ordered) {
        flushList(lineIdx);
        listItems = { ordered: false, items: [] };
      }
      listItems.items.push(ulMatch[1]);
      return;
    }

    const olMatch = /^\d+[.)]\s+(.+)$/.exec(line);
    if (olMatch) {
      if (!listItems || !listItems.ordered) {
        flushList(lineIdx);
        listItems = { ordered: true, items: [] };
      }
      listItems.items.push(olMatch[1]);
      return;
    }

    flushList(lineIdx);
    elements.push(
      <p key={`${blockKey}-p-${lineIdx}`} className="ai-rich-para">
        {renderInlineSegments(line, `${blockKey}-pi-${lineIdx}`)}
      </p>
    );
  });

  flushList(lines.length);
  return <Fragment key={blockKey}>{elements}</Fragment>;
}

function renderMathAndText(chunk: string, chunkKey: string): ReactNode {
  const blockRegex = /(\$\$[\s\S]+?\$\$|\\\[[\s\S]+?\\\])/g;
  const parts = chunk.split(blockRegex);

  return (
    <Fragment key={chunkKey}>
      {parts.map((part, idx) => {
        if (!part) return null;
        if (part.startsWith('$$') && part.endsWith('$$') && part.length > 4) {
          const latex = part.slice(2, -2).trim();
          return (
            <div key={`${chunkKey}-dm-${idx}`} className="ai-rich-display-math">
              <MathFormula latex={latex} display />
            </div>
          );
        }
        if (part.startsWith('\\[') && part.endsWith('\\]') && part.length > 4) {
          const latex = part.slice(2, -2).trim();
          return (
            <div key={`${chunkKey}-bm-${idx}`} className="ai-rich-display-math">
              <MathFormula latex={latex} display />
            </div>
          );
        }
        return renderTextBlock(part, `${chunkKey}-tb-${idx}`);
      })}
    </Fragment>
  );
}

type ContentSegment =
  | { type: 'text'; value: string }
  | { type: 'diagram'; value: string }
  | { type: 'svg'; value: string }
  | { type: 'svg-loading'; kind: 'diagram' | 'svg' };

function splitDiagramSegments(content: string): ContentSegment[] {
  const segments: ContentSegment[] = [];
  // Match complete fenced ```diagram ... ``` JSON, fenced ```svg/xml ... ```, or raw <svg ...>...</svg>
  const completeBlockRegex =
    /```diagram\s*\n([\s\S]*?)```|```(?:svg|xml)\s*\n([\s\S]*?<svg[\s\S]*?<\/svg>[\s\S]*?)```|(<svg[\s\S]*?<\/svg>)/gi;

  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = completeBlockRegex.exec(content)) !== null) {
    if (match.index > lastIndex) {
      segments.push({ type: 'text', value: content.slice(lastIndex, match.index) });
    }
    if (match[1] !== undefined) {
      const jsonRaw = match[1].trim();
      if (jsonRaw) {
        segments.push({ type: 'diagram', value: jsonRaw });
      }
    } else {
      const svgRaw = (match[2] ?? match[3] ?? '').trim();
      if (svgRaw) {
        segments.push({ type: 'svg', value: svgRaw });
      }
    }
    lastIndex = match.index + match[0].length;
  }

  const tail = content.slice(lastIndex);
  if (tail) {
    // Detect unclosed ```diagram, ```svg/xml, or raw <svg while streaming so raw JSON/SVG never flashes
    const openDiagramIdx = tail.search(/```diagram\b/i);
    const openSvgFenceIdx = tail.search(/```(?:svg|xml)\b/i);
    const openRawSvgIdx = tail.search(/<svg\b/i);

    const candidates: Array<{ idx: number; kind: 'diagram' | 'svg' }> = [];
    if (openDiagramIdx >= 0) candidates.push({ idx: openDiagramIdx, kind: 'diagram' });
    if (openSvgFenceIdx >= 0) candidates.push({ idx: openSvgFenceIdx, kind: 'svg' });
    if (openRawSvgIdx >= 0) candidates.push({ idx: openRawSvgIdx, kind: 'svg' });

    if (candidates.length > 0) {
      candidates.sort((a, b) => a.idx - b.idx);
      const first = candidates[0];
      const beforePending = tail.slice(0, first.idx);
      if (beforePending) {
        segments.push({ type: 'text', value: beforePending });
      }
      segments.push({ type: 'svg-loading', kind: first.kind });
    } else {
      segments.push({ type: 'text', value: tail });
    }
  }

  return segments;
}

export function RichMathText({ content }: { content: string }) {
  if (!content) return null;

  const segments = splitDiagramSegments(content);

  return (
    <div className="ai-rich-content">
      {segments.map((seg, idx) => {
        if (seg.type === 'diagram') {
          return (
            <ExactGeometryDiagram
              key={`diag-${idx}`}
              jsonCode={seg.value}
              idKey={`${idx}-${seg.value.length}`}
            />
          );
        }
        if (seg.type === 'svg') {
          return (
            <SafeSvgDiagram
              key={`svg-${idx}`}
              svgCode={seg.value}
              idKey={`${idx}-${seg.value.length}`}
            />
          );
        }
        if (seg.type === 'svg-loading') {
          return (
            <div key={`svg-load-${idx}`} className="ai-diagram-streaming" role="status">
              <span className="ai-diagram-spin" aria-hidden="true">📐</span>
              <span>
                {seg.kind === 'diagram'
                  ? 'Hải Đăng đang dựng hình chính xác bằng tọa độ...'
                  : 'Hải Đăng đang vẽ hình minh họa...'}
              </span>
            </div>
          );
        }
        return renderMathAndText(seg.value, `seg-${idx}`);
      })}
    </div>
  );
}
