import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
  type KeyboardEvent as ReactKeyboardEvent,
} from 'react';
import { RichMathText } from './RichMathText';
import { requireMemberFeature, useGuestMode } from '../utils/guestGuard';
import { getApiBaseUrl, getApiUrl, isNativeApp } from '../utils/apiConfig';

export type AiSubject = 'math' | 'physics' | 'chemistry' | 'general';
type AiSpeedMode = 'fast' | 'balanced' | 'deep';

const SPEED_MODES: { id: AiSpeedMode; label: string; title: string }[] = [
  { id: 'fast', label: '⚡ Siêu nhanh', title: 'Trả lời tức thì (~1 giây), ngắn gọn dễ hiểu' },
  { id: 'balanced', label: '🎯 Chuẩn', title: 'Cân bằng tốc độ và độ chính xác cao' },
  { id: 'deep', label: '🧠 Giải sâu', title: 'Suy luận kỹ cho bài khó, nhiều bước' },
];

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  imagePreview?: string;
  isError?: boolean;
}

interface AttachedImage {
  mimeType: string;
  data: string;
  previewUrl: string;
  name: string;
}

const SUBJECT_META: Record<
  AiSubject,
  {
    label: string;
    short: string;
    accent: string;
    welcomeTitle: string;
    welcomeDesc: string;
    placeholder: string;
  }
> = {
  math: {
    label: 'Toán Học',
    short: 'Toán',
    accent: '#00e5ff',
    welcomeTitle: 'Chào Thảo! Mình là Hải Đăng — Toán Học',
    welcomeDesc:
      'Thảo cứ gõ bài tập Hình học 2D/3D, Đại số, Lượng giác hoặc gửi ảnh chụp đề bài — Hải Đăng sẽ giải chi tiết từng bước với phân số, căn thức chuẩn sách giáo khoa.',
    placeholder: 'Thảo muốn hỏi Hải Đăng bài Toán nào? (hoặc gửi ảnh đề bài)...',
  },
  physics: {
    label: 'Vật Lý',
    short: 'Lý',
    accent: '#ffd43b',
    welcomeTitle: 'Chào Thảo! Mình là Hải Đăng — Vật Lý',
    welcomeDesc:
      'Thảo hỏi bài Cơ học, Nhiệt, Điện – Từ, Dao động, Sóng, Quang, Hạt nhân hoặc gửi ảnh đề bài — Hải Đăng sẽ nêu rõ định luật, công thức và đơn vị SI.',
    placeholder: 'Thảo muốn hỏi Hải Đăng bài Vật Lý nào? (hoặc gửi ảnh đề bài)...',
  },
  chemistry: {
    label: 'Hóa Học',
    short: 'Hóa',
    accent: '#38e89e',
    welcomeTitle: 'Chào Thảo! Mình là Hải Đăng — Hóa Học',
    welcomeDesc:
      'Cân bằng phương trình, tính mol, giải bài hữu cơ – vô cơ, bảng tuần hoàn hay ảnh đề bài — Hải Đăng sẽ trình bày rõ điều kiện và phương trình chuẩn cho Thảo.',
    placeholder: 'Thảo muốn hỏi Hải Đăng bài Hóa Học nào? (hoặc gửi ảnh đề bài)...',
  },
  general: {
    label: 'Hỏi đáp chung',
    short: 'Nhiều môn',
    accent: '#a78bfa',
    welcomeTitle: 'Chào Thảo! Mình là Hải Đăng — Hỏi đáp chung',
    welcomeDesc:
      'Thảo có thể hỏi Hải Đăng bất kỳ môn học nào (Toán, Lý, Hóa, Sinh học, Ngữ văn, Tiếng Anh, Lịch sử, Địa lý, Tin học...) hoặc gửi ảnh bài tập để được hỗ trợ ngay.',
    placeholder: 'Thảo hỏi Hải Đăng bất kỳ môn nào (Toán, Lý, Hóa, Văn, Anh, Sinh, Sử, Địa, Tin...) hoặc gửi ảnh...',
  },
};

const QUICK_PROMPTS: Record<AiSubject, string[]> = {
  math: [
    'Cho tam giác ABC vuông tại A, AB = 6 cm, AC = 8 cm. Tính BC, đường cao AH, hình chiếu BH, CH và góc B.',
    'Tính diện tích xung quanh và thể tích hình nón có bán kính đáy R = 5 cm và chiều cao h = 12 cm.',
    'Giải phương trình lượng giác: 2sin²x - 3sinx + 1 = 0.',
  ],
  physics: [
    'Một vật rơi tự do từ độ cao 45 m (g = 10 m/s²). Tính thời gian rơi và vận tốc lúc chạm đất.',
    'Mạch RLC nối tiếp có R = 30 Ω, Z_L = 70 Ω, Z_C = 30 Ω, U = 100 V. Tính tổng trở Z, I và hệ số công suất.',
    'Giải thích ngắn gọn định luật bảo toàn cơ năng và điều kiện áp dụng.',
  ],
  chemistry: [
    'Cân bằng phương trình Fe + HNO3 (loãng) → Fe(NO3)3 + NO↑ + H2O theo phương pháp thăng bằng electron.',
    'Cho 5,6 g sắt (Fe) tác dụng hoàn toàn với dung dịch HCl dư. Tính thể tích khí H2 (đkc) và khối lượng muối tạo thành.',
    'Giải thích xu hướng biến đổi độ âm điện và bán kính nguyên tử trong một chu kì và một nhóm A.',
  ],
  general: [
    'Phân biệt nhanh thì Hiện tại hoàn thành và Quá khứ đơn trong Tiếng Anh kèm ví dụ dễ nhớ.',
    'So sánh quá trình nguyên phân và giảm phân trong Sinh học theo bảng ngắn gọn.',
    'Lập dàn ý chi tiết bài nghị luận xã hội về tinh thần tự học trong thời đại số.',
    'Giải thích thuật toán tìm kiếm nhị phân (Binary Search) trong Tin học và độ phức tạp.',
  ],
};

const ALLOWED_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const THREADS_STORAGE_KEY = 'pt_ai_tutor_threads_v1';
const MAX_SAVED_MESSAGES_PER_SUBJECT = 24;

type SubjectThreads = Record<AiSubject, ChatMessage[]>;

function createEmptyThreads(): SubjectThreads {
  return {
    math: [],
    physics: [],
    chemistry: [],
    general: [],
  };
}

function loadSavedThreads(): SubjectThreads {
  const empty = createEmptyThreads();
  try {
    const raw = localStorage.getItem(THREADS_STORAGE_KEY);
    if (!raw) return empty;
    const parsed = JSON.parse(raw) as Partial<Record<AiSubject, unknown>>;
    const subjects: AiSubject[] = ['math', 'physics', 'chemistry', 'general'];
    for (const key of subjects) {
      const list = parsed?.[key];
      if (!Array.isArray(list)) continue;
      empty[key] = list
        .filter(
          (item): item is ChatMessage =>
            Boolean(item) &&
            typeof item === 'object' &&
            typeof (item as ChatMessage).id === 'string' &&
            ((item as ChatMessage).role === 'user' || (item as ChatMessage).role === 'assistant') &&
            typeof (item as ChatMessage).text === 'string'
        )
        .slice(-MAX_SAVED_MESSAGES_PER_SUBJECT)
        .map(item => ({
          id: item.id,
          role: item.role,
          text: item.text,
          isError: Boolean(item.isError),
        }));
    }
    return empty;
  } catch {
    return empty;
  }
}

function saveThreadsToStorage(threads: SubjectThreads): void {
  try {
    const sanitized: SubjectThreads = {
      math: [],
      physics: [],
      chemistry: [],
      general: [],
    };
    const subjects: AiSubject[] = ['math', 'physics', 'chemistry', 'general'];
    for (const key of subjects) {
      sanitized[key] = threads[key]
        .filter(m => m.text.trim().length > 0)
        .slice(-MAX_SAVED_MESSAGES_PER_SUBJECT)
        .map(({ id, role, text, isError }) => ({
          id,
          role,
          text,
          ...(isError ? { isError: true } : {}),
        }));
    }
    localStorage.setItem(THREADS_STORAGE_KEY, JSON.stringify(sanitized));
  } catch {
    // Ignore quota or storage unavailability
  }
}

function detectActiveSubjectFromDom(): AiSubject {
  const ws = document.getElementById('subjectWorkspace');
  if (ws && !ws.classList.contains('hidden')) {
    const subj = ws.dataset.subject;
    if (subj === 'math' || subj === 'physics') return subj;
  }
  const menu = document.getElementById('subjectMenu');
  if (menu && !menu.classList.contains('hidden')) {
    return 'general';
  }
  return 'chemistry';
}

export function AiTutorDrawer() {
  const isGuest = useGuestMode();
  const [isOpen, setIsOpen] = useState(false);
  const [subject, setSubject] = useState<AiSubject>('general');
  const [speedMode, setSpeedMode] = useState<AiSpeedMode>('fast');
  const [drawDiagrams, setDrawDiagrams] = useState(true);
  const [messagesBySubject, setMessagesBySubject] = useState<SubjectThreads>(() =>
    loadSavedThreads()
  );
  const [inputText, setInputText] = useState('');
  const [attachedImage, setAttachedImage] = useState<AttachedImage | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [streamingSubject, setStreamingSubject] = useState<AiSubject | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const activeMessages = messagesBySubject[subject];
  const isStreaming = streamingSubject !== null;

  const updateSubjectMessages = (
    targetSubject: AiSubject,
    updater: (prev: ChatMessage[]) => ChatMessage[]
  ) => {
    setMessagesBySubject(prev => ({
      ...prev,
      [targetSubject]: updater(prev[targetSubject]),
    }));
  };

  // Persist per-subject chats while logged in
  useEffect(() => {
    if (isGuest) return;
    saveThreadsToStorage(messagesBySubject);
  }, [messagesBySubject, isGuest]);

  // Reset & close drawer immediately if user logs out into Guest Mode
  useEffect(() => {
    if (!isGuest) return;
    abortRef.current?.abort();
    setStreamingSubject(null);
    setIsOpen(false);
    setMessagesBySubject(createEmptyThreads());
    setInputText('');
    setAttachedImage(null);
    setUploadError(null);
  }, [isGuest]);

  // Allow any button in Chemistry / SubjectHub / Workspaces to open the AI Tutor
  useEffect(() => {
    const onOpenEvent = (ev: Event) => {
      const custom = ev as CustomEvent<{ subject?: AiSubject; prompt?: string }>;
      if (!requireMemberFeature('🤖 AI Hải Đăng')) {
        return;
      }
      const nextSubj = custom.detail?.subject || detectActiveSubjectFromDom();
      setSubject(nextSubj);
      if (custom.detail?.prompt) {
        setInputText(custom.detail.prompt);
      }
      setIsOpen(true);
    };
    window.addEventListener('pt-open-ai-tutor', onOpenEvent);
    return () => window.removeEventListener('pt-open-ai-tutor', onOpenEvent);
  }, []);

  // Close on Escape
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen]);

  // Auto-scroll chat feed when messages change or user switches subject tab
  useEffect(() => {
    if (!isOpen) return;
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [activeMessages, subject, isOpen]);

  const handleOpenClick = () => {
    if (!requireMemberFeature('🤖 AI Hải Đăng')) {
      return;
    }
    setSubject(detectActiveSubjectFromDom());
    setIsOpen(true);
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    setUploadError(null);
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (!ALLOWED_MIMES.has(file.type)) {
      setUploadError('Chỉ hỗ trợ ảnh định dạng JPG, PNG hoặc WebP.');
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setUploadError('Ảnh vượt quá giới hạn 5 MB. Hãy chọn ảnh nhẹ hơn.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = dataUrl.indexOf(',');
      if (commaIdx < 0) {
        setUploadError('Không đọc được dữ liệu ảnh.');
        return;
      }
      const base64 = dataUrl.slice(commaIdx + 1);
      setAttachedImage({
        mimeType: file.type,
        data: base64,
        previewUrl: dataUrl,
        name: file.name,
      });
    };
    reader.onerror = () => {
      setUploadError('Lỗi khi đọc file ảnh.');
    };
    reader.readAsDataURL(file);
  };

  const stopStreaming = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setStreamingSubject(null);
  };

  const sendMessage = async (overrideText?: string) => {
    if (isStreaming) return;
    if (!requireMemberFeature('🤖 AI Hải Đăng')) {
      setIsOpen(false);
      return;
    }

    const text = (overrideText ?? inputText).trim();
    const imgToSend = overrideText ? null : attachedImage;
    if (!text && !imgToSend) return;

    const targetSubject = subject;
    const targetHistorySource = messagesBySubject[targetSubject];

    setUploadError(null);
    const userMsgId = `u-${Date.now()}`;
    const aiMsgId = `a-${Date.now() + 1}`;

    const historyPayload = targetHistorySource
      .filter(m => !m.isError && m.text.trim().length > 0)
      .slice(-8)
      .map(m => ({ role: m.role, text: m.text }));

    updateSubjectMessages(targetSubject, prev => [
      ...prev,
      {
        id: userMsgId,
        role: 'user',
        text: text || 'Giải bài tập trong ảnh đính kèm giúp mình nhé.',
        imagePreview: imgToSend?.previewUrl,
      },
      {
        id: aiMsgId,
        role: 'assistant',
        text: '',
      },
    ]);

    if (!overrideText) {
      setInputText('');
      setAttachedImage(null);
    }

    const controller = new AbortController();
    abortRef.current = controller;
    setStreamingSubject(targetSubject);

    if (isNativeApp() && !getApiBaseUrl()) {
      updateSubjectMessages(targetSubject, prev =>
        prev.map(m =>
          m.id === aiMsgId
            ? {
                ...m,
                text: 'Bản APK chưa được gắn địa chỉ máy chủ AI (VITE_API_BASE_URL). Hãy cấu hình URL máy chủ trước khi build APK.',
                isError: true,
              }
            : m
        )
      );
      setStreamingSubject(null);
      abortRef.current = null;
      return;
    }

    try {
      const response = await fetch(getApiUrl('/api/ai/tutor'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          subject: targetSubject,
          speedMode,
          includeDiagram: drawDiagrams,
          message: text,
          history: historyPayload,
          image: imgToSend
            ? { mimeType: imgToSend.mimeType, data: imgToSend.data }
            : null,
        }),
      });

      const contentType = response.headers.get('content-type') || '';

      if (!response.ok || !contentType.includes('text/event-stream')) {
        let errorText = 'Không thể nhận phản hồi từ máy chủ AI.';
        try {
          const errJson = (await response.json()) as { error?: string };
          if (errJson?.error) errorText = errJson.error;
        } catch {
          // ignore non-JSON body
        }
        updateSubjectMessages(targetSubject, prev =>
          prev.map(m => (m.id === aiMsgId ? { ...m, text: errorText, isError: true } : m))
        );
        return;
      }

      const reader = response.body?.getReader();
      if (!reader) {
        throw new Error('Trình duyệt không hỗ trợ đọc luồng dữ liệu.');
      }

      const decoder = new TextDecoder();
      let buffer = '';
      let accumulated = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const lines = buffer.split('\n');
        buffer = lines.pop() ?? '';

        for (const rawLine of lines) {
          const line = rawLine.trim();
          if (!line.startsWith('data:')) continue;
          const jsonStr = line.slice(5).trim();
          if (!jsonStr) continue;
          try {
            const payload = JSON.parse(jsonStr) as {
              delta?: string;
              done?: boolean;
              error?: string;
            };
            if (payload.error) {
              updateSubjectMessages(targetSubject, prev =>
                prev.map(m =>
                  m.id === aiMsgId
                    ? { ...m, text: payload.error || 'Có lỗi xảy ra.', isError: true }
                    : m
                )
              );
              return;
            }
            if (payload.delta) {
              accumulated += payload.delta;
              updateSubjectMessages(targetSubject, prev =>
                prev.map(m => (m.id === aiMsgId ? { ...m, text: accumulated } : m))
              );
            }
          } catch {
            // ignore incomplete JSON chunk
          }
        }
      }

      if (!accumulated.trim()) {
        updateSubjectMessages(targetSubject, prev =>
          prev.map(m =>
            m.id === aiMsgId
              ? { ...m, text: 'AI không trả về nội dung. Vui lòng thử đặt lại câu hỏi.', isError: true }
              : m
          )
        );
      }
    } catch (err) {
      if ((err as Error)?.name === 'AbortError') {
        updateSubjectMessages(targetSubject, prev =>
          prev.map(m =>
            m.id === aiMsgId && !m.text.trim()
              ? { ...m, text: 'Đã dừng tạo câu trả lời.' }
              : m
          )
        );
      } else {
        updateSubjectMessages(targetSubject, prev =>
          prev.map(m =>
            m.id === aiMsgId
              ? {
                  ...m,
                  text: 'Mất kết nối tới máy chủ AI. Hãy kiểm tra kết nối mạng và thử lại.',
                  isError: true,
                }
              : m
          )
        );
      }
    } finally {
      setStreamingSubject(null);
      abortRef.current = null;
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendMessage();
  };

  const handleTextareaKeyDown = (e: ReactKeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void sendMessage();
    }
  };

  const activeMeta = SUBJECT_META[subject];

  return (
    <>
      {/* Floating RGB Launch Button */}
      <button
        type="button"
        className={`ai-tutor-fab ${isGuest ? 'guest-locked' : ''} ${isOpen ? 'is-hidden' : ''}`}
        onClick={handleOpenClick}
        aria-label="Mở AI Hải Đăng"
        title={isGuest ? 'Đăng nhập để trò chuyện với Hải Đăng' : 'Trò chuyện với AI Hải Đăng'}
      >
        <span className="ai-fab-pulse" aria-hidden="true" />
        <span className="ai-fab-icon" aria-hidden="true">🤖</span>
        <span className="ai-fab-label">{isGuest ? 'Hải Đăng 🔒' : 'Hải Đăng'}</span>
      </button>

      {/* AI Tutor Slide-Over Drawer / Modal */}
      {isOpen && (
        <div
          className="ai-tutor-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="AI Hải Đăng"
          onClick={e => {
            if (e.target === e.currentTarget) setIsOpen(false);
          }}
        >
          <aside className="ai-tutor-drawer" style={{ '--ai-accent': activeMeta.accent } as React.CSSProperties}>
            <header className="ai-drawer-header">
              <div className="ai-drawer-title-group">
                <div className="ai-drawer-badge">
                  <span className="ai-live-dot" aria-hidden="true" />
                  <span>AI HẢI ĐĂNG · {activeMeta.label.toUpperCase()}</span>
                </div>
                <h2 className="ai-drawer-title">
                  {subject === 'general'
                    ? 'Hải Đăng — Hỏi đáp chung nhiều môn'
                    : `Hải Đăng — ${activeMeta.label}`}
                </h2>
              </div>
              <div className="ai-drawer-head-actions">
                {activeMessages.length > 0 && (
                  <button
                    type="button"
                    className="ai-head-btn"
                    onClick={() => {
                      if (streamingSubject === subject) {
                        stopStreaming();
                      }
                      updateSubjectMessages(subject, () => []);
                    }}
                    title={`Xóa đoạn chat riêng của mục ${activeMeta.label}`}
                  >
                    Làm mới
                  </button>
                )}
                <button
                  type="button"
                  className="ai-head-close"
                  onClick={() => setIsOpen(false)}
                  aria-label="Đóng AI Hải Đăng"
                >
                  ✕
                </button>
              </div>
            </header>

            {/* Subject Context Switcher + Speed Mode Toggle */}
            <div className="ai-controls-strip">
              <div className="ai-subject-bar" role="tablist" aria-label="Chọn môn cho Gia sư AI">
                {(['math', 'physics', 'chemistry', 'general'] as AiSubject[]).map(key => {
                  const count = messagesBySubject[key].length;
                  const isTabStreaming = streamingSubject === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      role="tab"
                      aria-selected={subject === key}
                      className={`ai-subject-tab ${subject === key ? 'active' : ''}`}
                      style={{ '--tab-accent': SUBJECT_META[key].accent } as React.CSSProperties}
                      onClick={() => setSubject(key)}
                    >
                      <span>{SUBJECT_META[key].label}</span>
                      {isTabStreaming ? (
                        <span className="ai-tab-live-dot" aria-label="Đang trả lời" />
                      ) : count > 0 ? (
                        <span className="ai-tab-count">{Math.ceil(count / 2)}</span>
                      ) : null}
                    </button>
                  );
                })}
              </div>
              <div className="ai-speed-bar" role="group" aria-label="Tốc độ phản hồi AI">
                {SPEED_MODES.map(m => (
                  <button
                    key={m.id}
                    type="button"
                    className={`ai-speed-btn ${speedMode === m.id ? 'active' : ''}`}
                    onClick={() => setSpeedMode(m.id)}
                    title={m.title}
                  >
                    {m.label}
                  </button>
                ))}
                <button
                  type="button"
                  className={`ai-speed-btn ai-diagram-toggle ${drawDiagrams ? 'active' : ''}`}
                  onClick={() => setDrawDiagrams(prev => !prev)}
                  aria-pressed={drawDiagrams}
                  title={
                    drawDiagrams
                      ? 'Đang bật: Hải Đăng sẽ tự vẽ hình minh họa cho bài Hình học, Vật Lý, Hóa Học'
                      : 'Đang tắt tự vẽ hình (bấm để bật lại)'
                  }
                >
                  📐 {drawDiagrams ? 'Tự vẽ hình' : 'Tắt vẽ hình'}
                </button>
              </div>
            </div>

            {/* Chat Feed */}
            <div className="ai-chat-feed">
              {activeMessages.length === 0 ? (
                <div className="ai-empty-welcome">
                  <div className="ai-welcome-orb" aria-hidden="true">🤖</div>
                  <h3>{activeMeta.welcomeTitle}</h3>
                  <p>{activeMeta.welcomeDesc}</p>
                  <div className="ai-quick-prompts">
                    <div className="ai-quick-label">Gợi ý nhanh ({activeMeta.label}):</div>
                    {QUICK_PROMPTS[subject].map((prompt, idx) => (
                      <button
                        key={idx}
                        type="button"
                        className="ai-quick-chip"
                        onClick={() => void sendMessage(prompt)}
                      >
                        {prompt}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                activeMessages.map(msg => (
                  <div
                    key={msg.id}
                    className={`ai-msg-row is-${msg.role} ${msg.isError ? 'is-error' : ''}`}
                  >
                    <div
                      className="ai-msg-avatar"
                      title={msg.role === 'user' ? 'Thảo' : 'Hải Đăng'}
                      aria-hidden="true"
                    >
                      {msg.role === 'user' ? 'Thảo' : 'HĐ'}
                    </div>
                    <div className="ai-msg-bubble">
                      {msg.imagePreview && (
                        <img
                          src={msg.imagePreview}
                          alt="Ảnh bài tập đính kèm"
                          className="ai-msg-image"
                        />
                      )}
                      {msg.role === 'assistant' ? (
                        msg.text ? (
                          <RichMathText content={msg.text} />
                        ) : (
                          <div className="ai-typing-indicator" aria-label="Hải Đăng đang suy luận">
                            <span />
                            <span />
                            <span />
                            <em>
                              {speedMode === 'fast'
                                ? 'Hải Đăng đang trả lời nhanh...'
                                : speedMode === 'balanced'
                                  ? 'Hải Đăng đang giải bài...'
                                  : 'Hải Đăng đang suy luận sâu...'}
                            </em>
                          </div>
                        )
                      ) : (
                        <p className="ai-user-text">{msg.text}</p>
                      )}
                    </div>
                  </div>
                ))
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Composer */}
            <form className="ai-composer" onSubmit={handleSubmit}>
              {uploadError && <div className="ai-upload-error">{uploadError}</div>}

              {attachedImage && (
                <div className="ai-attached-preview">
                  <img src={attachedImage.previewUrl} alt="Xem trước ảnh đề bài" />
                  <div className="ai-attached-info">
                    <strong>{attachedImage.name}</strong>
                    <span>Đã sẵn sàng gửi tới AI</span>
                  </div>
                  <button
                    type="button"
                    className="ai-attached-remove"
                    onClick={() => setAttachedImage(null)}
                    aria-label="Xóa ảnh đính kèm"
                  >
                    ✕
                  </button>
                </div>
              )}

              <div className="ai-composer-row">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={handleFileChange}
                />
                <button
                  type="button"
                  className="ai-attach-btn"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isStreaming}
                  title="Tải ảnh chụp đề bài (JPG, PNG, WebP ≤ 5MB)"
                  aria-label="Đính kèm ảnh đề bài"
                >
                  📷
                </button>
                <textarea
                  className="ai-composer-input"
                  rows={2}
                  placeholder={activeMeta.placeholder}
                  value={inputText}
                  onChange={e => setInputText(e.target.value)}
                  onKeyDown={handleTextareaKeyDown}
                  disabled={isStreaming}
                  maxLength={4000}
                />
                {isStreaming ? (
                  <button
                    type="button"
                    className="ai-send-btn is-stop"
                    onClick={stopStreaming}
                    title={`Đang trả lời ở mục ${SUBJECT_META[streamingSubject].label}`}
                  >
                    Dừng
                  </button>
                ) : (
                  <button
                    type="submit"
                    className="ai-send-btn"
                    disabled={!inputText.trim() && !attachedImage}
                  >
                    Gửi
                  </button>
                )}
              </div>
            </form>
          </aside>
        </div>
      )}
    </>
  );
}
