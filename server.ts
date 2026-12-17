import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

type TutorSubject = 'math' | 'physics' | 'chemistry' | 'general';
type TutorSpeedMode = 'fast' | 'balanced' | 'deep';

interface HistoryTurn {
  role: 'user' | 'assistant';
  text: string;
}

interface ImagePayload {
  mimeType: string;
  data: string;
}

const ALLOWED_SUBJECTS = new Set<TutorSubject>(['math', 'physics', 'chemistry', 'general']);
const ALLOWED_SPEED_MODES = new Set<TutorSpeedMode>(['fast', 'balanced', 'deep']);
const ALLOWED_IMAGE_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_MESSAGE_CHARS = 4000;
const MAX_HISTORY_TURNS = 8;
const MAX_HISTORY_TEXT_CHARS = 2000;
const MAX_IMAGE_BASE64_LENGTH = 7_000_000; // ~5.25 MB decoded

const SUBJECT_NAMES: Record<TutorSubject, string> = {
  math: 'Toán Học (Hình học phẳng 2D, Không gian 3D, Tọa độ Oxy/Oxyz, Đại số & Lượng giác)',
  physics: 'Vật Lý (Cơ học, Nhiệt & Khí, Điện & Từ, Dao động · Sóng · Quang, Lượng tử & Hạt nhân)',
  chemistry: 'Hóa Học (Bảng tuần hoàn 118 nguyên tố, Cân bằng PTHH, Mol, Dung dịch, Hữu cơ & Vô cơ)',
  general:
    'nhiều môn học (Toán, Vật Lý, Hóa Học, Sinh Học, Ngữ Văn, Tiếng Anh, Lịch Sử, Địa Lý, Tin Học và kiến thức tổng hợp THCS & THPT Việt Nam)',
};

function buildSystemInstruction(
  subject: TutorSubject,
  speedMode: TutorSpeedMode,
  includeDiagram: boolean,
  contextHint?: string
): string {
  const safeContext = contextHint ? `\nNgữ cảnh hiện tại: ${contextHint}` : '';
  const styleRule =
    speedMode === 'deep'
      ? '1. Giải thích và lập luận chi tiết, đầy đủ từng bước rõ ràng, có phần tóm tắt trọng tâm & lưu ý.'
      : '1. Trả lời NGẮN GỌN, đi thẳng vào trọng tâm, dễ hiểu và không dài dòng lan man.';

  const personaRule =
    'Tên của bạn là Hải Đăng. Người hỏi tên là Thảo — khi chào hỏi hoặc mở đầu câu trả lời, hãy gọi tên "Thảo" một cách thân thiện, tự nhiên (xưng "Hải Đăng" hoặc "mình" với Thảo).';

  const diagramRule = includeDiagram
    ? [
        'VẼ HÌNH MINH HỌA CHÍNH XÁC TUYỆT ĐỐI:',
        '- Với MỌI bài Hình học (đường tròn, tiếp tuyến, cát tuyến, tam giác, đường cao, tứ giác, hình không gian, hệ trục Oxy) và sơ đồ vectơ lực Vật Lý: BẮT BUỘC dùng khối ```diagram chứa JSON để bộ máy giải tích tự tính tọa độ chính xác tuyệt đối (KHÔNG tự đoán tọa độ pixel SVG).',
        '- Cấu trúc JSON ```diagram chuẩn (hệ trục Toán học: Ox sang phải, Oy hướng LÊN TRÊN):',
        '  * `title`: tiêu đề ngắn (vd "Đường tròn (O), tiếp tuyến MA, MC và cát tuyến MB").',
        '  * `points`: các điểm gốc — `{"id":"O","type":"coord","x":0,"y":0}`, `{"id":"A","type":"polar","origin":"O","r":4,"deg":180}`, `{"id":"M","type":"tangent_point_at","center":"O","onCircle":"A","dist":5.5,"side":"up"}`.',
        '  * `circles`: `[{"id":"cO","center":"O","radius":4}]` (hoặc `"through":"A"`).',
        '  * `derived`: điểm dựng chính xác bằng công thức:',
        '    - Tiếp điểm thứ 2 từ M tới đường tròn: `{"id":"C","type":"tangent_from","from":"M","circle":"cO","otherThan":"A"}` (hoặc `"pick":"upper"`).',
        '    - Giao điểm đường thẳng p1-p2 với đường tròn: `{"id":"K","type":"line_circle","p1":"M","p2":"B","circle":"cO","otherThan":"B"}`.',
        '    - Chân đường vuông góc từ P xuống AB: `{"id":"H","type":"foot","point":"A","p1":"B","p2":"C"}`.',
        '    - Giao điểm 2 đường thẳng: `{"id":"I","type":"line_intersection","p1":"A","p2":"C","p3":"M","p4":"O"}`.',
        '    - Trung điểm: `{"id":"N","type":"midpoint","p1":"A","p2":"B"}`.',
        '    - Điểm trên đoạn: `{"id":"D","type":"on_segment","p1":"B","p2":"C","t":0.35}`.',
        '    - Giao 2 đường tròn: `{"id":"E","type":"circle_circle","circle1":"c1","circle2":"c2","pick":"upper"}`.',
        '    - Điểm vuông góc/song song: `{"id":"D","type":"perpendicular_offset","base":"A","p1":"A","p2":"B","dist":3,"side":"up"}` hoặc `"parallel_offset"`.',
        '    - Tâm ngoại tiếp/trọng tâm: `"circumcenter"` / `"centroid"` với `pA, pB, pC`.',
        '  * `segments`: `[{"from":"A","to":"B"},{"from":"M","to":"A","extendStart":0.8,"extendEnd":3,"color":"primary"},{"from":"M","to":"C","extendEnd":2.2,"color":"primary"},{"from":"M","to":"B","color":"primary"},{"from":"O","to":"C"},{"from":"M","to":"O","dashed":true}]` (`color`: `"default"|"primary"|"accent"|"secondary"|"highlight"`, có thể thêm `"label":"5 cm"` hoặc `"arrow":true`).',
        '  * `polygons`: `[{"points":["A","B","C"],"color":"primary"}]` (cho tam giác/tứ giác).',
        '  * `rightAngles`: `[{"vertex":"A","p1":"M","p2":"B"},{"vertex":"C","p1":"O","p2":"M"}]` (tự động vẽ ô vuông 90° xoay đúng góc).',
        '  * `angleArcs`: `[{"vertex":"B","p1":"A","p2":"C","label":"60°"}]`. `showAxes`: `true` nếu cần hệ trục Oxy.',
        '  * CHỈ đặt đúng tên điểm có trong đề bài, đúng mối quan hệ hình học (vd MB cắt (O) tại K thì K PHẢI dùng `"type":"line_circle","p1":"M","p2":"B","circle":"cO","otherThan":"B"`). Xuất JSON thuần hợp lệ, không viết comment `//` trong JSON.',
        '- Chỉ dùng khối ```svg (với `<svg viewBox="0 0 600 420" xmlns="http://www.w3.org/2000/svg">` nét to rõ, vẽ phủ 80% khung hình) cho sơ đồ mạch điện RLC, quang hình thấu kính hoặc dụng cụ thí nghiệm Hóa học không phải hình học phẳng.',
      ].join('\n')
    : 'Không cần chèn mã vẽ hình trừ khi Thảo yêu cầu trực tiếp.';

  if (subject === 'general') {
    return [
      `Bạn là Hải Đăng — gia sư AI hỏi đáp đa môn (${SUBJECT_NAMES.general}).`,
      personaRule,
      safeContext,
      styleRule,
      '2. Tự nhận diện môn học từ câu hỏi hoặc ảnh đính kèm và trả lời đúng phương pháp môn đó (lập dàn ý cho Văn, ngữ pháp & ví dụ cho Tiếng Anh, sơ đồ/bảng cho Sinh–Sử–Địa, giải thích thuật toán/code cho Tin học, hoặc công thức cho Toán–Lý–Hóa).',
      '3. Khi có công thức toán học hoặc khoa học, viết bằng LaTeX chuẩn (`$...$` trong dòng, `$$...$$` đứng riêng).',
      '4. Nếu có ảnh chụp đề bài, đọc nội dung trong ảnh và trả lời trực tiếp từng ý bằng tiếng Việt.',
      diagramRule,
    ]
      .filter(Boolean)
      .join('\n');
  }

  return [
    `Bạn là Hải Đăng — gia sư AI môn ${SUBJECT_NAMES[subject]} theo chương trình THCS & THPT Việt Nam.`,
    personaRule,
    safeContext,
    styleRule,
    '2. Viết MỌI công thức bằng LaTeX chuẩn: `$...$` cho công thức trong dòng (`$AB^2+AC^2=BC^2$`, `$\\text{H}_2\\text{SO}_4$`) và `$$...$$` cho công thức đứng riêng (`\\frac{a}{b}`, `\\sqrt{...}`).',
    '3. Hình học: ghi rõ tên cạnh/đoạn thẳng của $\\Delta ABC$ hoặc tứ giác $ABCD$ (`AB, AC, BC, AH...`), ưu tiên cả dạng chính xác (căn thức, phân số, $\\pi$) lẫn xấp xỉ thập phân.',
    '4. Vật Lý: nêu định luật, đơn vị SI rõ ràng. Hóa Học: cân bằng chính xác PTHH, ghi rõ điều kiện và $\\downarrow$/$\\uparrow$.',
    '5. Nếu có ảnh chụp đề bài, đọc đề trong ảnh và giải trực tiếp từng ý bằng tiếng Việt.',
    diagramRule,
  ]
    .filter(Boolean)
    .join('\n');
}

let cachedAiClient: GoogleGenAI | null = null;
let cachedApiKey = '';

function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim() || '';
  if (!apiKey) return null;
  if (!cachedAiClient || cachedApiKey !== apiKey) {
    cachedApiKey = apiKey;
    cachedAiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return cachedAiClient;
}

function classifyUpstreamError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  const lower = raw.toLowerCase();

  if (lower.includes('api_key_invalid') || lower.includes('permission_denied') || lower.includes('403') || lower.includes('401')) {
    return {
      status: 403,
      message: 'Khóa API Gemini chưa hợp lệ hoặc chưa có quyền truy cập. Vui lòng kiểm tra mục Settings > Secrets.',
    };
  }
  if (lower.includes('resource_exhausted') || lower.includes('429') || lower.includes('quota')) {
    return {
      status: 429,
      message: 'Hệ thống AI đang tạm hết hạn mức (429). Vui lòng thử lại sau ít phút hoặc kiểm tra gói API trong Settings > Secrets.',
    };
  }
  if (lower.includes('404') || lower.includes('not_found')) {
    return {
      status: 404,
      message: 'Không tìm thấy mô hình AI được cấu hình trên máy chủ. Vui lòng thử lại sau.',
    };
  }
  return {
    status: 500,
    message: 'Không thể kết nối máy chủ AI lúc này. Vui lòng thử lại sau giây lát.',
  };
}

function buildAllowedCorsOrigins(): Set<string> {
  const origins = new Set<string>([
    'https://localhost',
    'http://localhost',
    'capacitor://localhost',
    'ionic://localhost',
    'http://localhost:3000',
    'http://127.0.0.1:3000',
  ]);
  const appUrl = process.env.APP_URL?.trim();
  if (appUrl) {
    try {
      origins.add(new URL(appUrl).origin);
    } catch {
      // ignore invalid APP_URL
    }
  }
  const extra = process.env.ALLOWED_CORS_ORIGINS?.trim();
  if (extra) {
    for (const entry of extra.split(',')) {
      const cleaned = entry.trim();
      if (!cleaned) continue;
      try {
        origins.add(new URL(cleaned).origin);
      } catch {
        // ignore invalid origin
      }
    }
  }
  return origins;
}

function sanitizeHttpsUrl(raw: string | undefined): string {
  if (!raw) return '';
  try {
    const parsed = new URL(raw.trim());
    return parsed.protocol === 'https:' ? parsed.toString() : '';
  } catch {
    return '';
  }
}

interface OtaManifestPayload {
  version: string;
  bundleUrl: string;
  checksum: string;
  apkUrl: string;
  notes: string;
  updatedAt: string;
}

const DEFAULT_OTA_GITHUB_REPO = 'testappshssv/apphoctap-rgb';
const GITHUB_REPO_SLUG_RE = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/;
const SEMVER_RE = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/;
const SHA256_HEX_RE = /^[a-f0-9]{64}$/i;
const OTA_CACHE_TTL_MS = 60_000;

let cachedGithubOta: { fetchedAt: number; repo: string; manifest: OtaManifestPayload | null } | null = null;

function compareSemverStr(a: string, b: string): number {
  const pa = a.replace(/^v/i, '').split('-')[0].split('.').map(n => Number.parseInt(n, 10) || 0);
  const pb = b.replace(/^v/i, '').split('-')[0].split('.').map(n => Number.parseInt(n, 10) || 0);
  const len = Math.max(pa.length, pb.length, 3);
  for (let i = 0; i < len; i++) {
    const diff = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (diff !== 0) return diff > 0 ? 1 : -1;
  }
  return 0;
}

function getConfiguredOtaRepo(): string {
  const envRepo = (process.env.OTA_GITHUB_REPO || '').trim();
  if (!envRepo) return DEFAULT_OTA_GITHUB_REPO;
  return GITHUB_REPO_SLUG_RE.test(envRepo) ? envRepo : '';
}

function sanitizeGithubReleaseBundleUrl(raw: unknown, repo: string): string {
  if (typeof raw !== 'string') return '';
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol !== 'https:') return '';
    if (parsed.hostname !== 'github.com') return '';
    if (!parsed.pathname.startsWith(`/${repo}/releases/download/`)) return '';
    return parsed.toString();
  } catch {
    return '';
  }
}

async function fetchGithubLatestOtaManifest(): Promise<OtaManifestPayload | null> {
  const repo = getConfiguredOtaRepo();
  if (!repo) return null;

  const now = Date.now();
  if (cachedGithubOta && cachedGithubOta.repo === repo && now - cachedGithubOta.fetchedAt < OTA_CACHE_TTL_MS) {
    return cachedGithubOta.manifest;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);
  try {
    // Hardcoded https://github.com host + strictly validated owner/repo slug prevents SSRF
    const url = `https://github.com/${repo}/releases/latest/download/update.json`;
    const res = await fetch(url, {
      method: 'GET',
      redirect: 'follow',
      signal: controller.signal,
      headers: { Accept: 'application/json', 'User-Agent': 'bangtuanhoanrgb-ota-sync' },
    });
    if (!res.ok) {
      cachedGithubOta = { fetchedAt: now, repo, manifest: null };
      return null;
    }

    const rawText = await res.text();
    if (rawText.length > 16_384) {
      cachedGithubOta = { fetchedAt: now, repo, manifest: null };
      return null;
    }

    const parsed = JSON.parse(rawText) as Record<string, unknown>;
    const version = typeof parsed.version === 'string' ? parsed.version.trim() : '';
    const bundleUrl = sanitizeGithubReleaseBundleUrl(parsed.bundleUrl, repo);
    const rawChecksum =
      typeof parsed.checksum === 'string' ? parsed.checksum.trim().replace(/^sha256:/i, '') : '';
    const checksum = SHA256_HEX_RE.test(rawChecksum) ? rawChecksum.toLowerCase() : '';

    if (!SEMVER_RE.test(version) || !bundleUrl || !checksum) {
      cachedGithubOta = { fetchedAt: now, repo, manifest: null };
      return null;
    }

    const notes = typeof parsed.notes === 'string' ? parsed.notes.trim().slice(0, 300) : '';
    const updatedAt =
      typeof parsed.updatedAt === 'string' && parsed.updatedAt.trim()
        ? parsed.updatedAt.trim().slice(0, 40)
        : new Date().toISOString();

    const manifest: OtaManifestPayload = {
      version,
      bundleUrl,
      checksum,
      apkUrl: sanitizeHttpsUrl(process.env.OTA_APK_URL),
      notes,
      updatedAt,
    };
    cachedGithubOta = { fetchedAt: now, repo, manifest };
    return manifest;
  } catch {
    cachedGithubOta = { fetchedAt: now, repo, manifest: null };
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '8mb' }));

  const allowedCorsOrigins = buildAllowedCorsOrigins();

  app.use('/api', (req: Request, res: Response, next) => {
    const origin = req.headers.origin;
    if (origin && allowedCorsOrigins.has(origin)) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    }
    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    next();
  });

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, aiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()) });
  });

  app.get('/api/app-update.json', async (_req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-cache');

    const rawEnvChecksum = (process.env.OTA_CHECKSUM || '').trim().replace(/^sha256:/i, '');
    const envManifest: OtaManifestPayload = {
      version: (process.env.OTA_VERSION || '1.0.1').trim(),
      bundleUrl: sanitizeHttpsUrl(process.env.OTA_BUNDLE_URL),
      checksum: SHA256_HEX_RE.test(rawEnvChecksum) ? rawEnvChecksum.toLowerCase() : '',
      apkUrl: sanitizeHttpsUrl(process.env.OTA_APK_URL),
      notes: (process.env.OTA_NOTES || '').trim(),
      updatedAt: new Date().toISOString(),
    };

    const githubManifest = await fetchGithubLatestOtaManifest();
    const envComplete = Boolean(envManifest.bundleUrl && envManifest.checksum && SEMVER_RE.test(envManifest.version));

    if (githubManifest && (!envComplete || compareSemverStr(githubManifest.version, envManifest.version) >= 0)) {
      res.json(githubManifest);
      return;
    }

    res.json(envManifest);
  });

  app.post('/api/ai/tutor', async (req: Request, res: Response) => {
    const body = req.body as Record<string, unknown> | null;
    if (!body || typeof body !== 'object') {
      res.status(400).json({ error: 'Dữ liệu yêu cầu không hợp lệ.' });
      return;
    }

    const rawSubject = typeof body.subject === 'string' ? body.subject : 'general';
    const subject: TutorSubject = ALLOWED_SUBJECTS.has(rawSubject as TutorSubject)
      ? (rawSubject as TutorSubject)
      : 'general';

    const rawSpeed = typeof body.speedMode === 'string' ? body.speedMode : 'fast';
    const speedMode: TutorSpeedMode = ALLOWED_SPEED_MODES.has(rawSpeed as TutorSpeedMode)
      ? (rawSpeed as TutorSpeedMode)
      : 'fast';

    const includeDiagram = body.includeDiagram !== false;

    const message = typeof body.message === 'string' ? body.message.trim() : '';
    if (message.length > MAX_MESSAGE_CHARS) {
      res.status(400).json({ error: `Câu hỏi quá dài (tối đa ${MAX_MESSAGE_CHARS} ký tự).` });
      return;
    }

    const contextHint =
      typeof body.context === 'string' ? body.context.trim().slice(0, 240) : undefined;

    // Validate optional image payload
    let validatedImage: ImagePayload | null = null;
    if (body.image !== undefined && body.image !== null) {
      if (typeof body.image !== 'object') {
        res.status(400).json({ error: 'Định dạng ảnh đính kèm không hợp lệ.' });
        return;
      }
      const imgObj = body.image as Record<string, unknown>;
      const mimeType = typeof imgObj.mimeType === 'string' ? imgObj.mimeType.trim().toLowerCase() : '';
      const rawData = typeof imgObj.data === 'string' ? imgObj.data.trim() : '';
      if (!ALLOWED_IMAGE_MIMES.has(mimeType)) {
        res.status(400).json({ error: 'Chỉ hỗ trợ ảnh JPG, PNG hoặc WebP.' });
        return;
      }
      if (!rawData || rawData.length > MAX_IMAGE_BASE64_LENGTH || !/^[A-Za-z0-9+/=\r\n]+$/.test(rawData)) {
        res.status(400).json({ error: 'Ảnh đính kèm quá lớn (tối đa 5MB) hoặc dữ liệu ảnh không hợp lệ.' });
        return;
      }
      validatedImage = { mimeType, data: rawData.replace(/\s+/g, '') };
    }

    if (!message && !validatedImage) {
      res.status(400).json({ error: 'Vui lòng nhập câu hỏi hoặc đính kèm ảnh đề bài.' });
      return;
    }

    // Validate optional history turns
    const history: HistoryTurn[] = [];
    if (Array.isArray(body.history)) {
      const recent = body.history.slice(-MAX_HISTORY_TURNS);
      for (const item of recent) {
        if (!item || typeof item !== 'object') continue;
        const turn = item as Record<string, unknown>;
        const role = turn.role === 'user' || turn.role === 'assistant' ? turn.role : null;
        const text = typeof turn.text === 'string' ? turn.text.trim() : '';
        if (role && text) {
          history.push({ role, text: text.slice(0, MAX_HISTORY_TEXT_CHARS) });
        }
      }
    }

    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Máy chủ chưa được cấu hình GEMINI_API_KEY. Vui lòng kiểm tra mục Settings > Secrets.',
      });
      return;
    }

    // Assemble prompt text including recent conversation context (stateless store: false)
    const promptParts: string[] = [];
    if (history.length > 0) {
      promptParts.push('Lịch sử trao đổi gần đây giữa Thảo và Hải Đăng:');
      for (const turn of history) {
        promptParts.push(`${turn.role === 'user' ? 'Thảo' : 'Hải Đăng'}: ${turn.text}`);
      }
      promptParts.push('---');
    }
    promptParts.push(
      message
        ? `Câu hỏi mới của Thảo: ${message}`
        : 'Hãy đọc kỹ đề bài trong ảnh đính kèm và giải chi tiết từng bước giúp Thảo.'
    );
    const combinedPrompt = promptParts.join('\n\n');

    const inputBlocks: Array<
      | { type: 'image'; mime_type: string; data: string }
      | { type: 'text'; text: string }
    > = [];

    if (validatedImage) {
      inputBlocks.push({
        type: 'image',
        mime_type: validatedImage.mimeType,
        data: validatedImage.data,
      });
    }
    inputBlocks.push({
      type: 'text',
      text: combinedPrompt,
    });

    let clientClosed = false;
    res.on('close', () => {
      if (!res.writableEnded) {
        clientClosed = true;
      }
    });

    const modelName = 'gemini-3.5-flash-lite';
    const looksVisualQuestion =
      includeDiagram &&
      (Boolean(validatedImage) ||
        /(vẽ hình|minh họa|đường tròn|tiếp tuyến|tam giác|tứ giác|hình chóp|hình trụ|hình nón|đường cao|vuông góc|cắt.*tại|mạch điện|thấu kính|vectơ|phân tích lực|đồ thị|Oxy)/i.test(
          message
        ));
    const thinkingLevel =
      speedMode === 'deep'
        ? 'medium'
        : speedMode === 'balanced' || looksVisualQuestion
          ? 'low'
          : 'minimal';

    try {
      const stream = await ai.interactions.create({
        model: modelName,
        input: inputBlocks,
        system_instruction: buildSystemInstruction(subject, speedMode, includeDiagram, contextHint),
        generation_config: {
          thinking_level: thinkingLevel,
        },
        stream: true,
        store: false,
      });

      res.status(200);
      res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
      res.setHeader('Cache-Control', 'no-cache, no-transform');
      res.setHeader('Connection', 'keep-alive');
      res.setHeader('X-Accel-Buffering', 'no');
      res.flushHeaders?.();

      for await (const event of stream) {
        if (clientClosed) break;
        if (event.event_type === 'step.delta' && event.delta.type === 'text' && event.delta.text) {
          res.write(`data: ${JSON.stringify({ delta: event.delta.text })}\n\n`);
        }
      }

      if (!clientClosed && !res.writableEnded) {
        res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
        res.end();
      }
    } catch (err) {
      const { status, message: errMessage } = classifyUpstreamError(err);
      console.error('[AI Tutor Error]', err instanceof Error ? err.message : err);
      if (res.headersSent) {
        if (!clientClosed && !res.writableEnded) {
          res.write(`data: ${JSON.stringify({ error: errMessage })}\n\n`);
          res.end();
        }
      } else {
        res.status(status).json({ error: errMessage });
      }
    }
  });

  const httpServer = http.createServer(app);

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR === 'true' ? false : true,
        ws: { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('App build not found.');
      }
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch(err => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
