import { CATEGORY_META, ELEMENTS_DATA, type ElementData } from './data/elements';
import {
  BUILD_REACTIONS,
  FAMOUS_COMBOS,
  canonicalizeFormula,
  escapeHtml,
  formatChemSub,
  getSuggestionsForElement,
  inferPhenomenonNote,
  parseFormula,
  predictMultiReaction,
  renderBalancedHtml,
  solveBalance,
  stripLeadingCoeff,
  synthesizeMultiElementInfo,
  type BuildReaction
} from './chemistryEngine';

interface IdentityTheme {
  z: string;
  sym: string;
  title: string;
  ec: string;
  c1: string;
  c2: string;
  c3: string;
}

interface StoredUser {
  name: string;
  email: string;
  pw: string;
  identity: IdentityTheme;
}

type TrendMetric = 'eneg' | 'rad' | 'ie' | 'mp';

interface TrendPoint {
  x: number;
  y: number;
  el: ElementData;
  val: number;
}

interface QuantumParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  color: string;
  phase: number;
}

interface WebkitDocument extends Document {
  webkitFullscreenElement?: Element | null;
}

interface WebkitHTMLElement extends HTMLElement {
  webkitRequestFullscreen?: () => Promise<void> | void;
}

interface WebkitWindow extends Window {
  webkitAudioContext?: typeof AudioContext;
}

const COSMOS_BG_URL = '/assets/aistudio/bg-cosmos_29b599e5.jpg';

const STATE_LABELS: Record<'solid' | 'liquid' | 'gas' | 'unknown', string> = {
  solid: 'Rắn',
  liquid: 'Lỏng',
  gas: 'Khí',
  unknown: 'Chưa rõ'
};

const STATE_COLORS: Record<'solid' | 'liquid' | 'gas' | 'unknown', string> = {
  solid: '#38e89e',
  liquid: '#00e5ff',
  gas: '#ff3b6b',
  unknown: '#8d99ae'
};

const SHELL_NAMES = ['K', 'L', 'M', 'N', 'O', 'P', 'Q'];

const TREND_LABELS: Record<TrendMetric, string> = {
  eneg: 'Độ âm điện (Pauling)',
  rad: 'Bán kính nguyên tử (pm)',
  ie: 'Năng lượng ion hóa 1 (kJ/mol)',
  mp: 'Nhiệt độ nóng chảy (K)'
};

function openExternalLink(url: string): void {
  const link = document.createElement('a');
  link.href = url;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  document.body.appendChild(link);
  link.click();
  link.remove();
}

export function initPeriodicApp(): () => void {
  const ac = new AbortController();
  const { signal } = ac;

  const elements = ELEMENTS_DATA;
  const catMeta = CATEGORY_META;

  // App state
  let currentMode = 'category';
  let activeCategory: string | null = null;
  let activeState: 'solid' | 'liquid' | 'gas' | 'unknown' | null = null;
  let activePeriod: number | null = null;
  let searchQuery = '';
  let currentTemp = 298;
  let compareMode = false;
  let compareList: ElementData[] = [];
  let activeElementIndex = 0;
  let highlightedShell = -1;

  // Bohr animation state
  let bohrAnimId: number | null = null;
  let bohrPaused = false;
  let bohrAngle = 0;

  // Quiz state
  let quizScore = 0;
  let quizStreak = 0;
  let currentQuiz: { target: ElementData; correctText: string } | null = null;

  // DOM refs
  const periodicGrid = document.getElementById('periodicGrid') as HTMLDivElement;
  const categoryLegend = document.getElementById('categoryLegend') as HTMLElement;
  const searchInput = document.getElementById('searchInput') as HTMLInputElement;
  const clearSearchBtn = document.getElementById('clearSearchBtn') as HTMLButtonElement;
  const tempSlider = document.getElementById('tempSlider') as HTMLInputElement;
  const tempDisplay = document.getElementById('tempDisplay') as HTMLElement;
  const countSolid = document.getElementById('countSolid') as HTMLElement;
  const countLiquid = document.getElementById('countLiquid') as HTMLElement;
  const countGas = document.getElementById('countGas') as HTMLElement;
  const countUnknown = document.getElementById('countUnknown') as HTMLElement;

  const compareModeBtn = document.getElementById('compareModeBtn') as HTMLButtonElement;
  const compareCountBadge = document.getElementById('compareCountBadge') as HTMLElement;
  const compareTray = document.getElementById('compareTray') as HTMLElement;
  const compareSlot1 = document.getElementById('compareSlot1') as HTMLElement;
  const compareSlot2 = document.getElementById('compareSlot2') as HTMLElement;
  const openCompareModalBtn = document.getElementById('openCompareModalBtn') as HTMLButtonElement;
  const exitCompareBtn = document.getElementById('exitCompareBtn') as HTMLButtonElement;

  const elementModal = document.getElementById('elementModal') as HTMLElement;
  const closeDetailBtn = document.getElementById('closeDetailBtn') as HTMLButtonElement;
  const prevElementBtn = document.getElementById('prevElementBtn') as HTMLButtonElement;
  const nextElementBtn = document.getElementById('nextElementBtn') as HTMLButtonElement;
  const toggleOrbitBtn = document.getElementById('toggleOrbitBtn') as HTMLButtonElement;
  const bohrCanvas = document.getElementById('bohrCanvas') as HTMLCanvasElement;
  const bohrCtx = bohrCanvas.getContext('2d')!;

  const compareModal = document.getElementById('compareModal') as HTMLElement;
  const closeCompareModalBtn = document.getElementById('closeCompareModalBtn') as HTMLButtonElement;
  const compareContent = document.getElementById('compareContent') as HTMLElement;

  const quizModeBtn = document.getElementById('quizModeBtn') as HTMLButtonElement;
  const quizModal = document.getElementById('quizModal') as HTMLElement;
  const closeQuizBtn = document.getElementById('closeQuizBtn') as HTMLButtonElement;
  const quizScoreEl = document.getElementById('quizScore') as HTMLElement;
  const quizStreakEl = document.getElementById('quizStreak') as HTMLElement;
  const quizPrompt = document.getElementById('quizPrompt') as HTMLElement;
  const quizHint = document.getElementById('quizHint') as HTMLElement;
  const quizOptions = document.getElementById('quizOptions') as HTMLElement;
  const quizFeedback = document.getElementById('quizFeedback') as HTMLElement;
  const nextQuizBtn = document.getElementById('nextQuizBtn') as HTMLButtonElement;

  const eqModeBtn = document.getElementById('eqModeBtn') as HTMLButtonElement;
  const eqModal = document.getElementById('eqModal') as HTMLElement;
  const closeEqBtn = document.getElementById('closeEqBtn') as HTMLButtonElement;
  const eqInput = document.getElementById('eqInput') as HTMLInputElement;
  const eqSolveBtn = document.getElementById('eqSolveBtn') as HTMLButtonElement;
  const eqResult = document.getElementById('eqResult') as HTMLElement;
  const eqBuildInput = document.getElementById('eqBuildInput') as HTMLInputElement;
  const eqBuildBtn = document.getElementById('eqBuildBtn') as HTMLButtonElement;
  const eqBuildPresets = document.getElementById('eqBuildPresets') as HTMLElement;
  const eqBuildResult = document.getElementById('eqBuildResult') as HTMLElement;

  const soundToggleBtn = document.getElementById('soundToggleBtn') as HTMLButtonElement;

  const labModeBtn = document.getElementById('labModeBtn') as HTMLButtonElement;
  const labModal = document.getElementById('labModal') as HTMLElement;
  const closeLabBtn = document.getElementById('closeLabBtn') as HTMLButtonElement;
  const labSelectA = document.getElementById('labSelectA') as HTMLSelectElement;
  const labSelectB = document.getElementById('labSelectB') as HTMLSelectElement;
  const labSelectC = document.getElementById('labSelectC') as HTMLSelectElement;
  const labSelectD = document.getElementById('labSelectD') as HTMLSelectElement;
  const labPlusC = document.getElementById('labPlusC') as HTMLElement;
  const labPlusD = document.getElementById('labPlusD') as HTMLElement;
  const labAnalyzeBtn = document.getElementById('labAnalyzeBtn') as HTMLButtonElement;
  const labResult = document.getElementById('labResult') as HTMLElement;
  const labPresetChips = document.getElementById('labPresetChips') as HTMLElement;

  const molarCalcBtn = document.getElementById('molarCalcBtn') as HTMLButtonElement;
  const molarModal = document.getElementById('molarModal') as HTMLElement;
  const closeMolarBtn = document.getElementById('closeMolarBtn') as HTMLButtonElement;
  const formulaInput = document.getElementById('formulaInput') as HTMLInputElement;
  const calcMolarBtn = document.getElementById('calcMolarBtn') as HTMLButtonElement;
  const molarResult = document.getElementById('molarResult') as HTMLElement;

  const trendsBtn = document.getElementById('trendsBtn') as HTMLButtonElement;
  const trendsModal = document.getElementById('trendsModal') as HTMLElement;
  const closeTrendsBtn = document.getElementById('closeTrendsBtn') as HTMLButtonElement;
  const trendsCanvas = document.getElementById('trendsCanvas') as HTMLCanvasElement;
  const trendsCtx = trendsCanvas.getContext('2d')!;
  const trendsTooltip = document.getElementById('trendsTooltip') as HTMLElement;

  const bgBtn = document.getElementById('bgBtn') as HTMLButtonElement;
  const bgModal = document.getElementById('bgModal') as HTMLElement;
  const closeBgBtn = document.getElementById('closeBgBtn') as HTMLButtonElement;
  const bgWallpaper = document.getElementById('bgWallpaper') as HTMLElement;
  const bgVignette = document.getElementById('bgVignette') as HTMLElement;
  const bgDimSlider = document.getElementById('bgDimSlider') as HTMLInputElement;
  const bgDimVal = document.getElementById('bgDimVal') as HTMLElement;
  const bgUploadInput = document.getElementById('bgUploadInput') as HTMLInputElement;
  const bgParticlesToggle = document.getElementById('bgParticlesToggle') as HTMLInputElement;
  const bgCanvas = document.getElementById('bgCanvas') as HTMLCanvasElement;

  const authPortal = document.getElementById('authPortal') as HTMLElement | null;
  const authStage = document.getElementById('authStage') as HTMLElement | null;
  const userAuthBtn = document.getElementById('userAuthBtn') as HTMLButtonElement | null;
  const navAuthChip = document.getElementById('navAuthChip') as HTMLElement | null;
  const navAuthLabel = document.getElementById('navAuthLabel') as HTMLElement | null;
  const authSkipBtn = document.getElementById('authSkipBtn') as HTMLButtonElement | null;
  const authFlipModeBtn = document.getElementById('authFlipModeBtn') as HTMLButtonElement | null;
  const authSwitchCaption = document.getElementById('authSwitchCaption') as HTMLElement | null;
  const reactorModeBadge = document.getElementById('reactorModeBadge') as HTMLElement | null;
  const reactorSerial = document.getElementById('reactorSerial') as HTMLElement | null;
  const authLoginForm = document.getElementById('authLoginForm') as HTMLFormElement | null;
  const authRegisterForm = document.getElementById('authRegisterForm') as HTMLFormElement | null;
  const authProfilePane = document.getElementById('authProfilePane') as HTMLElement | null;
  const authDemoLoginBtn = document.getElementById('authDemoLoginBtn') as HTMLButtonElement | null;
  const loginFeedback = document.getElementById('loginFeedback') as HTMLElement | null;
  const regFeedback = document.getElementById('regFeedback') as HTMLElement | null;
  const regPassword = document.getElementById('regPassword') as HTMLInputElement | null;
  const bondEnergyLabel = document.getElementById('bondEnergyLabel') as HTMLElement | null;
  const bondSegments = document.getElementById('bondSegments') as HTMLElement | null;

  const rotateGate = document.getElementById('rotateGate') as HTMLElement | null;
  const forceLandscapeBtn = document.getElementById('forceLandscapeBtn') as HTMLButtonElement | null;

  const guestLockModal = document.getElementById('guestLockModal') as HTMLElement | null;
  const closeGuestLockBtn = document.getElementById('closeGuestLockBtn') as HTMLButtonElement | null;
  const guestLockFeatureName = document.getElementById('guestLockFeatureName') as HTMLElement | null;
  const guestLockLoginBtn = document.getElementById('guestLockLoginBtn') as HTMLButtonElement | null;
  const guestLockRegisterBtn = document.getElementById('guestLockRegisterBtn') as HTMLButtonElement | null;
  const guestLockDismissBtn = document.getElementById('guestLockDismissBtn') as HTMLButtonElement | null;
  const guestViewBanner = document.getElementById('guestViewBanner') as HTMLElement | null;
  const guestBannerLoginBtn = document.getElementById('guestBannerLoginBtn') as HTMLButtonElement | null;

  const subjectMenu = document.getElementById('subjectMenu') as HTMLElement | null;
  const subjectMenuBtn = document.getElementById('subjectMenuBtn') as HTMLButtonElement | null;
  const subjectHubElChip = document.getElementById('subjectHubElChip') as HTMLElement | null;
  const subjectHubUserName = document.getElementById('subjectHubUserName') as HTMLElement | null;
  const subjectHubProfileBtn = document.getElementById('subjectHubProfileBtn') as HTMLButtonElement | null;
  const subjectHubLogoutBtn = document.getElementById('subjectHubLogoutBtn') as HTMLButtonElement | null;

  const subjectWorkspace = document.getElementById('subjectWorkspace') as HTMLElement | null;
  const workspaceBackToMenuBtn = document.getElementById('workspaceBackToMenuBtn') as HTMLButtonElement | null;
  const workspaceToChemBtn = document.getElementById('workspaceToChemBtn') as HTMLButtonElement | null;
  const workspaceProfileBtn = document.getElementById('workspaceProfileBtn') as HTMLButtonElement | null;
  const workspaceReturnHubBtn = document.getElementById('workspaceReturnHubBtn') as HTMLButtonElement | null;
  const workspaceOpenChemBtn = document.getElementById('workspaceOpenChemBtn') as HTMLButtonElement | null;
  const workspaceSubjectTitle = document.getElementById('workspaceSubjectTitle') as HTMLElement | null;
  const workspaceKicker = document.getElementById('workspaceKicker') as HTMLElement | null;
  const workspaceHeading = document.getElementById('workspaceHeading') as HTMLElement | null;
  const workspaceDesc = document.getElementById('workspaceDesc') as HTMLElement | null;
  const workspaceModulesGrid = document.getElementById('workspaceModulesGrid') as HTMLElement | null;
  const mathWorkspaceHost = document.getElementById('mathWorkspaceHost') as HTMLElement | null;
  const physicsWorkspaceHost = document.getElementById('physicsWorkspaceHost') as HTMLElement | null;

  function normalizeText(str: string | null | undefined): string {
    return String(str || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd');
  }

  function getStateAtTemp(el: ElementData, tempK: number): 'solid' | 'liquid' | 'gas' | 'unknown' {
    if (el.mp === null || el.mp === undefined) return 'unknown';
    if (tempK < el.mp) return 'solid';
    if (el.bp === null || el.bp === undefined) return 'liquid';
    if (tempK < el.bp) return 'liquid';
    return 'gas';
  }

  function getElectronegativityColor(eneg: number | null): string {
    if (eneg === null || eneg === undefined) return '#4b5563';
    const t = Math.max(0, Math.min(1, (eneg - 0.7) / (3.98 - 0.7)));
    const hue = Math.round(210 - t * 210);
    return `hsl(${hue}, 95%, 56%)`;
  }

  function getCardColor(el: ElementData): string {
    if (currentMode === 'temperature') {
      return STATE_COLORS[getStateAtTemp(el, currentTemp)];
    }
    if (currentMode === 'electronegativity') {
      return getElectronegativityColor(el.eneg);
    }
    return (catMeta[el.c] && catMeta[el.c].color) || '#00e5ff';
  }

  function formatTemp(k: number | null | undefined): string {
    if (k === null || k === undefined) return 'Chưa rõ';
    const c = (k - 273.15).toFixed(1).replace(/\.0$/, '');
    if (k === 298) return '25 °C (Nhiệt độ thường)';
    return `${c} °C (${k} K)`;
  }

  // ==================== WEB AUDIO SYNTH ====================
  let soundEnabled = false;
  let audioCtx: AudioContext | null = null;

  function playElementTone(atomicNum: number): void {
    if (!soundEnabled) return;
    try {
      const AudioCtxCtor = window.AudioContext || (window as WebkitWindow).webkitAudioContext;
      if (!AudioCtxCtor) return;
      if (!audioCtx) {
        audioCtx = new AudioCtxCtor();
      }
      if (audioCtx.state === 'suspended') {
        void audioCtx.resume();
      }
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      const freq = 220 * Math.pow(2, (atomicNum % 36) / 18);
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
      gain.gain.setValueAtTime(0.08, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 0.25);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.26);
    } catch {
      // Ignore Web Audio errors on restricted devices
    }
  }

  soundToggleBtn.addEventListener('click', () => {
    if (!requireMemberAccess('🔊 Hiệu Ứng Âm Thanh Nguyên Tố')) return;
    soundEnabled = !soundEnabled;
    soundToggleBtn.classList.toggle('active', soundEnabled);
    soundToggleBtn.innerHTML = soundEnabled ? '<span>🔊</span>' : '<span>🔇</span>';
    if (soundEnabled) playElementTone(12);
  }, { signal });

  // ==================== PERIODIC GRID & LEGEND ====================
  function renderCategoryLegend(): void {
    categoryLegend.innerHTML = '';
    const allPill = document.createElement('button');
    allPill.className = `cat-pill ${activeCategory === null ? 'active' : ''}`;
    allPill.style.setProperty('--cat-color', '#00e5ff');
    allPill.innerHTML = '<span class="dot"></span> Tất cả (118)';
    allPill.addEventListener('click', () => {
      if (!requireMemberAccess('🎨 Lọc Theo Nhóm Nguyên Tố')) return;
      activeCategory = null;
      activePeriod = null;
      activeState = null;
      document.querySelectorAll('.state-chip').forEach(c => c.classList.remove('active'));
      renderCategoryLegend();
      updateGridVisuals();
    }, { signal });
    categoryLegend.appendChild(allPill);

    if (activePeriod !== null) {
      const periodPill = document.createElement('button');
      periodPill.className = 'cat-pill active';
      periodPill.style.setProperty('--cat-color', '#ff3b6b');
      periodPill.innerHTML = `<span class="dot"></span> Tắt lọc: Chu kỳ ${activePeriod} ✕`;
      periodPill.title = 'Bấm để tắt lọc chu kỳ';
      periodPill.addEventListener('click', () => {
        if (!requireMemberAccess('🎨 Lọc Theo Chu Kỳ')) return;
        activePeriod = null;
        renderCategoryLegend();
        updateGridVisuals();
      }, { signal });
      categoryLegend.appendChild(periodPill);
    }

    Object.entries(catMeta).forEach(([key, meta]) => {
      const count = elements.filter(e => e.c === key).length;
      const pill = document.createElement('button');
      pill.className = `cat-pill ${activeCategory === key ? 'active' : ''}`;
      pill.style.setProperty('--cat-color', meta.color);
      pill.innerHTML = `<span class="dot"></span> ${meta.label} (${count})`;
      pill.addEventListener('click', () => {
        if (!requireMemberAccess(`🎨 Lọc Nhóm: ${meta.label}`)) return;
        activeCategory = activeCategory === key ? null : key;
        renderCategoryLegend();
        updateGridVisuals();
      }, { signal });
      categoryLegend.appendChild(pill);
    });
  }

  function buildPeriodicGrid(): void {
    periodicGrid.innerHTML = '';

    const gap = document.createElement('div');
    gap.className = 'f-block-gap';
    gap.style.gridRow = '8';
    periodicGrid.appendChild(gap);

    const lanthMarker = document.createElement('div');
    lanthMarker.className = 'series-placeholder';
    lanthMarker.style.gridColumn = '3';
    lanthMarker.style.gridRow = '6';
    lanthMarker.style.borderColor = 'rgba(255, 79, 216, 0.45)';
    lanthMarker.innerHTML = '<span>57–71</span><small>Lanthanide</small>';
    lanthMarker.addEventListener('click', () => {
      if (!requireMemberAccess('🎨 Lọc Nhóm Lanthanide (57–71)')) return;
      activeCategory = activeCategory === 'lanthanide' ? null : 'lanthanide';
      renderCategoryLegend();
      updateGridVisuals();
    }, { signal });
    periodicGrid.appendChild(lanthMarker);

    const actMarker = document.createElement('div');
    actMarker.className = 'series-placeholder';
    actMarker.style.gridColumn = '3';
    actMarker.style.gridRow = '7';
    actMarker.style.borderColor = 'rgba(255, 94, 87, 0.45)';
    actMarker.innerHTML = '<span>89–103</span><small>Actinide</small>';
    actMarker.addEventListener('click', () => {
      if (!requireMemberAccess('🎨 Lọc Nhóm Actinide (89–103)')) return;
      activeCategory = activeCategory === 'actinide' ? null : 'actinide';
      renderCategoryLegend();
      updateGridVisuals();
    }, { signal });
    periodicGrid.appendChild(actMarker);

    elements.forEach((el, idx) => {
      const card = document.createElement('div');
      card.className = 'el-card';
      card.dataset.num = String(el.n);
      card.dataset.idx = String(idx);
      card.style.gridColumn = String(el.g);
      card.style.gridRow = String(el.p);
      card.style.setProperty('--wave-delay', String(el.g + el.p));

      card.innerHTML = `
        <div class="el-top">
          <span class="el-num">${el.n}</span>
          <span class="el-state-dot" title=""></span>
        </div>
        <div class="el-symbol">${el.s}</div>
        <div class="el-name" title="${el.vi} (${el.en})">${el.vi}</div>
        <div class="el-mass">${el.m}</div>
      `;

      card.addEventListener('mousemove', (e) => {
        const rect = card.getBoundingClientRect();
        const mx = ((e.clientX - rect.left) / rect.width) * 100;
        const my = ((e.clientY - rect.top) / rect.height) * 100;
        card.style.setProperty('--mx', `${mx.toFixed(1)}%`);
        card.style.setProperty('--my', `${my.toFixed(1)}%`);
      }, { signal });

      card.addEventListener('click', () => {
        if (!requireMemberAccess(`⚛️ Chi Tiết Nguyên Tố ${el.s} (${el.vi}) & Mô Phỏng Bohr`)) return;
        if (compareMode) {
          toggleCompareElement(el);
        } else {
          openElementModal(idx);
        }
      }, { signal });

      periodicGrid.appendChild(card);
    });

    updateGridVisuals();
  }

  function updateGridVisuals(): void {
    const q = normalizeText(searchQuery.trim());
    const counts = { solid: 0, liquid: 0, gas: 0, unknown: 0 };

    periodicGrid.classList.toggle('rgb-wave-active', currentMode === 'rgbwave');

    const cards = periodicGrid.querySelectorAll<HTMLElement>('.el-card');
    cards.forEach((card) => {
      const idx = Number(card.dataset.idx);
      const el = elements[idx];
      const st = getStateAtTemp(el, currentTemp);
      counts[st]++;

      const color = getCardColor(el);
      card.style.setProperty('--el-color', color);

      const dot = card.querySelector('.el-state-dot') as HTMLElement;
      dot.className = `el-state-dot ${st}`;
      dot.title = `Trạng thái ở ${formatTemp(currentTemp)}: ${STATE_LABELS[st]}`;

      const matchCat = !activeCategory || el.c === activeCategory;
      const matchState = !activeState || st === activeState;
      const elPeriod = el.p > 7 ? (el.p === 9 ? 6 : 7) : el.p;
      const matchPeriod = !activePeriod || elPeriod === activePeriod;
      const matchQuery = !q ||
        String(el.n) === q ||
        normalizeText(el.s).includes(q) ||
        normalizeText(el.vi).includes(q) ||
        normalizeText(el.en).includes(q);

      card.classList.toggle('dimmed', !(matchCat && matchState && matchPeriod && matchQuery));
      card.classList.toggle('selected-compare', compareList.some(item => item.n === el.n));
    });

    countSolid.textContent = String(counts.solid);
    countLiquid.textContent = String(counts.liquid);
    countGas.textContent = String(counts.gas);
    countUnknown.textContent = String(counts.unknown);
  }

  // ==================== DETAIL MODAL & BOHR VISUALIZER ====================
  function stopBohrAnimation(): void {
    if (bohrAnimId !== null) {
      cancelAnimationFrame(bohrAnimId);
      bohrAnimId = null;
    }
  }

  function startBohrAnimation(el: ElementData, color: string): void {
    stopBohrAnimation();
    bohrPaused = false;
    toggleOrbitBtn.textContent = '⏸ Tạm dừng';

    function draw(): void {
      const w = bohrCanvas.width;
      const h = bohrCanvas.height;
      const cx = w / 2;
      const cy = h / 2;
      bohrCtx.clearRect(0, 0, w, h);

      const shells = el.shells || [1];
      const maxR = Math.min(cx, cy) - 14;
      const minR = 26;
      const step = shells.length > 1 ? (maxR - minR) / (shells.length - 1) : 0;

      const grad = bohrCtx.createRadialGradient(cx, cy, 2, cx, cy, 20);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.45, color);
      grad.addColorStop(1, 'transparent');
      bohrCtx.fillStyle = grad;
      bohrCtx.beginPath();
      bohrCtx.arc(cx, cy, 20, 0, Math.PI * 2);
      bohrCtx.fill();

      bohrCtx.fillStyle = '#05070e';
      bohrCtx.font = 'bold 11px JetBrains Mono, monospace';
      bohrCtx.textAlign = 'center';
      bohrCtx.textBaseline = 'middle';
      bohrCtx.fillText(el.s, cx, cy);

      shells.forEach((count, sIdx) => {
        const r = shells.length === 1 ? 58 : minR + sIdx * step;
        const isHi = highlightedShell === sIdx;
        bohrCtx.strokeStyle = isHi ? color : 'rgba(255, 255, 255, 0.14)';
        bohrCtx.lineWidth = isHi ? 2.2 : 1;
        bohrCtx.beginPath();
        bohrCtx.arc(cx, cy, r, 0, Math.PI * 2);
        bohrCtx.stroke();

        const speed = (sIdx % 2 === 0 ? 1 : -1) * (1.2 / (sIdx + 1));
        for (let i = 0; i < count; i++) {
          const theta = (2 * Math.PI * i) / count + bohrAngle * speed;
          const ex = cx + r * Math.cos(theta);
          const ey = cy + r * Math.sin(theta);

          bohrCtx.fillStyle = color;
          bohrCtx.globalAlpha = 0.28;
          bohrCtx.beginPath();
          bohrCtx.arc(ex, ey, 6.2, 0, Math.PI * 2);
          bohrCtx.fill();

          bohrCtx.globalAlpha = 1;
          bohrCtx.beginPath();
          bohrCtx.arc(ex, ey, 3.2, 0, Math.PI * 2);
          bohrCtx.fill();
        }
      });

      if (!bohrPaused) {
        bohrAngle += 0.018;
      }
      bohrAnimId = requestAnimationFrame(draw);
    }

    draw();
  }

  function closeElementModal(): void {
    elementModal.classList.add('hidden');
    stopBohrAnimation();
  }

  function openElementModal(idx: number): void {
    activeElementIndex = (idx + elements.length) % elements.length;
    const el = elements[activeElementIndex];
    const meta = catMeta[el.c] || { label: el.c, color: '#00e5ff' };
    const st = getStateAtTemp(el, currentTemp);

    (document.getElementById('modalIndexBadge') as HTMLElement).textContent = `#${el.n} / ${elements.length}`;
    const heroTile = document.getElementById('modalHeroTile') as HTMLElement;
    heroTile.style.setProperty('--hero-color', meta.color);

    (document.getElementById('modalNumber') as HTMLElement).textContent = String(el.n);
    const stateBadge = document.getElementById('modalStateBadge') as HTMLElement;
    stateBadge.textContent = STATE_LABELS[st];
    stateBadge.style.color = STATE_COLORS[st];
    (document.getElementById('modalSymbol') as HTMLElement).textContent = el.s;
    (document.getElementById('modalTitle') as HTMLElement).textContent = el.vi;
    (document.getElementById('modalEnName') as HTMLElement).textContent = el.en;
    (document.getElementById('modalMass') as HTMLElement).textContent = `${el.m} u`;

    const banner = document.getElementById('modalCategoryBanner') as HTMLElement;
    banner.textContent = `${meta.label} (bấm để lọc)`;
    banner.style.background = `${meta.color}26`;
    banner.style.border = `1px solid ${meta.color}`;
    banner.style.color = meta.color;
    banner.onclick = () => {
      activeCategory = el.c;
      activeState = null;
      activePeriod = null;
      renderCategoryLegend();
      updateGridVisuals();
      closeElementModal();
    };

    (document.getElementById('modalSummary') as HTMLElement).textContent = el.desc;

    const getBlock = (elObj: ElementData) => {
      if (elObj.p === 9 || elObj.p === 10) return 'f-block';
      if (elObj.g <= 2 || elObj.n === 2) return 's-block';
      if (elObj.g >= 13) return 'p-block';
      return 'd-block';
    };

    const elPeriodNum = el.p > 7 ? (el.p === 9 ? 6 : 7) : el.p;
    const props: Array<{ label: string; val: string | number; action?: string | null; hint?: string }> = [
      { label: 'Cấu hình electron', val: el.ec },
      { label: 'Khối / Lớp ngoài cùng', val: `${getBlock(el)} • ${el.shells[el.shells.length - 1]} e⁻` },
      { label: 'Số oxi hóa', val: el.ox || 'Chưa rõ' },
      { label: 'Chu kỳ / Nhóm', val: `Chu kỳ ${elPeriodNum} • Nhóm ${el.g}`, action: 'period', hint: 'Bấm để lọc chu kỳ này' },
      { label: 'Độ âm điện (Pauling)', val: el.eneg !== null ? el.eneg : 'Không có', action: 'trend:eneg', hint: 'Bấm xem biểu đồ' },
      { label: 'Bán kính nguyên tử', val: el.rad ? `${el.rad} pm` : 'Chưa rõ', action: 'trend:rad', hint: 'Bấm xem biểu đồ' },
      { label: 'Năng lượng ion hóa 1', val: el.ie ? `${el.ie} kJ/mol` : 'Chưa rõ', action: 'trend:ie', hint: 'Bấm xem biểu đồ' },
      { label: 'Nhiệt độ nóng chảy', val: formatTemp(el.mp), action: 'trend:mp', hint: 'Bấm xem biểu đồ' },
      { label: 'Nhiệt độ sôi', val: formatTemp(el.bp), action: el.bp ? 'setTemp' : null, hint: el.bp ? 'Bấm đặt thanh nhiệt độ' : '' },
      { label: 'Khối lượng riêng', val: el.dens ? `${el.dens} g/cm³` : 'Chưa rõ' },
      { label: 'Phát hiện', val: el.disc, action: 'wiki', hint: 'Bấm mở Wikipedia dẫn chứng' }
    ];

    const grid = document.getElementById('modalPropsGrid') as HTMLElement;
    grid.innerHTML = props.map((p, i) => `
      <div class="prop-item ${p.action ? 'clickable' : ''}" data-pidx="${i}">
        <div class="prop-label">${p.label}</div>
        <div class="prop-val">${p.val}</div>
        ${p.hint ? `<div class="prop-hint">↗ ${p.hint}</div>` : ''}
      </div>
    `).join('');

    grid.querySelectorAll<HTMLElement>('.prop-item.clickable').forEach(item => {
      item.addEventListener('click', () => {
        const prop = props[Number(item.dataset.pidx)];
        if (!prop || !prop.action) return;
        if (prop.action === 'period') {
          activePeriod = activePeriod === elPeriodNum ? null : elPeriodNum;
          renderCategoryLegend();
          updateGridVisuals();
          closeElementModal();
        } else if (prop.action.startsWith('trend:')) {
          if (!requireMemberAccess('📈 Biểu Đồ Xu Hướng Tuần Hoàn')) return;
          const metric = prop.action.split(':')[1] as TrendMetric;
          closeElementModal();
          activeTrendMetric = metric;
          document.querySelectorAll<HTMLElement>('.trend-tab').forEach(t => t.classList.toggle('active', t.dataset.metric === metric));
          trendsModal.classList.remove('hidden');
          drawTrendsChart();
        } else if (prop.action === 'setTemp' && el.bp) {
          currentTemp = Math.min(6000, Math.round(el.bp));
          tempSlider.value = String(currentTemp);
          tempDisplay.textContent = formatTemp(currentTemp);
          currentMode = 'temperature';
          document.querySelectorAll<HTMLElement>('.mode-tab').forEach(t => t.classList.toggle('active', t.dataset.mode === 'temperature'));
          updateGridVisuals();
          closeElementModal();
        } else if (prop.action === 'wiki') {
          const url = `https://en.wikipedia.org/wiki/${encodeURIComponent(el.en)}`;
          openExternalLink(url);
        }
      }, { signal });
    });

    highlightedShell = -1;
    const shellHintText = document.getElementById('shellHintText');
    if (shellHintText) shellHintText.textContent = 'Bấm vào từng lớp (K, L, M...) để làm nổi bật quỹ đạo';

    const shellsList = document.getElementById('shellsList') as HTMLElement;
    shellsList.innerHTML = el.shells.map((cnt, i) => `
      <span class="shell-chip" data-shell="${i}">${SHELL_NAMES[i] || `L${i + 1}`}: ${cnt}</span>
    `).join('');
    shellsList.querySelectorAll<HTMLElement>('.shell-chip').forEach(chip => {
      chip.addEventListener('click', () => {
        const sIdx = Number(chip.dataset.shell);
        highlightedShell = highlightedShell === sIdx ? -1 : sIdx;
        shellsList.querySelectorAll<HTMLElement>('.shell-chip').forEach(c => c.classList.toggle('active', Number(c.dataset.shell) === highlightedShell));
        if (shellHintText) {
          shellHintText.textContent = highlightedShell >= 0
            ? `Đang làm nổi bật lớp ${SHELL_NAMES[sIdx] || sIdx + 1} (lớp thứ ${sIdx + 1}) gồm ${el.shells[sIdx]} electron`
            : 'Bấm vào từng lớp (K, L, M...) để làm nổi bật quỹ đạo';
        }
      }, { signal });
    });

    (document.getElementById('modalCompareBtn') as HTMLButtonElement).onclick = () => {
      if (!requireMemberAccess('⚖️ So Sánh 2 Nguyên Tố')) return;
      compareMode = true;
      toggleCompareElement(el);
      closeElementModal();
    };
    (document.getElementById('modalLabBtn') as HTMLButtonElement).onclick = () => {
      if (!requireMemberAccess('🧪 Phòng Thí Nghiệm Ghép Chất')) return;
      closeElementModal();
      labSelectA.value = String(el.n);
      labModal.classList.remove('hidden');
      analyzeLabPair();
    };
    (document.getElementById('modalReactionBtn') as HTMLButtonElement).onclick = () => {
      if (!requireMemberAccess('⚗️ Lập & Cân Bằng Phương Trình')) return;
      closeElementModal();
      openReactionForElement(el);
    };

    elementModal.classList.remove('hidden');
    playElementTone(el.n);
    startBohrAnimation(el, meta.color);
  }

  // ==================== COMPARE MODE ====================
  function updateCompareTray(): void {
    compareCountBadge.textContent = `${compareList.length}/2`;
    compareCountBadge.classList.toggle('hidden', !compareMode);
    compareModeBtn.classList.toggle('active', compareMode);
    compareTray.classList.toggle('hidden', !compareMode);

    if (compareList[0]) {
      compareSlot1.textContent = `${compareList[0].n}. ${compareList[0].s} (${compareList[0].vi})`;
      compareSlot1.classList.remove('empty');
    } else {
      compareSlot1.textContent = 'Chọn nguyên tố 1';
      compareSlot1.classList.add('empty');
    }

    if (compareList[1]) {
      compareSlot2.textContent = `${compareList[1].n}. ${compareList[1].s} (${compareList[1].vi})`;
      compareSlot2.classList.remove('empty');
    } else {
      compareSlot2.textContent = 'Chọn nguyên tố 2';
      compareSlot2.classList.add('empty');
    }

    openCompareModalBtn.disabled = compareList.length !== 2;
    updateGridVisuals();
  }

  function toggleCompareElement(el: ElementData): void {
    const existing = compareList.findIndex(item => item.n === el.n);
    if (existing >= 0) {
      compareList.splice(existing, 1);
    } else if (compareList.length < 2) {
      compareList.push(el);
    } else {
      compareList[1] = el;
    }
    updateCompareTray();
  }

  function openCompareModal(): void {
    if (compareList.length !== 2) return;
    const [a, b] = compareList;
    const colA = (catMeta[a.c] && catMeta[a.c].color) || '#00e5ff';
    const colB = (catMeta[b.c] && catMeta[b.c].color) || '#ff3b6b';

    const rows: Array<[string, string | number, string | number]> = [
      ['Nhóm', catMeta[a.c]?.label || a.c, catMeta[b.c]?.label || b.c],
      ['Nguyên tử khối', `${a.m} u`, `${b.m} u`],
      ['Cấu hình e⁻', a.ec, b.ec],
      ['Số lớp electron', a.shells.length, b.shells.length],
      ['Độ âm điện', a.eneg ?? '—', b.eneg ?? '—'],
      ['Bán kính (pm)', a.rad ?? '—', b.rad ?? '—'],
      ['Ion hóa 1 (kJ/mol)', a.ie ?? '—', b.ie ?? '—'],
      ['Nóng chảy', formatTemp(a.mp), formatTemp(b.mp)],
      ['Sôi', formatTemp(a.bp), formatTemp(b.bp)],
      ['Khối lượng riêng', a.dens ? `${a.dens} g/cm³` : '—', b.dens ? `${b.dens} g/cm³` : '—']
    ];

    compareContent.innerHTML = `
      <div class="compare-header-row">
        <div class="compare-el-badge" style="border-color:${colA}">
          <div class="sym" style="color:${colA}">${a.s}</div>
          <div>${a.n}. ${a.vi}</div>
        </div>
        <div style="font-weight:800; color: var(--text-muted)">VS</div>
        <div class="compare-el-badge" style="border-color:${colB}">
          <div class="sym" style="color:${colB}">${b.s}</div>
          <div>${b.n}. ${b.vi}</div>
        </div>
      </div>
      ${rows.map(([label, va, vb]) => `
        <div class="compare-row">
          <div class="val-left">${va}</div>
          <div class="label">${label}</div>
          <div class="val-right">${vb}</div>
        </div>
      `).join('')}
    `;
    compareModal.classList.remove('hidden');
  }

  // ==================== QUIZ MODE ====================
  function generateQuizQuestion(): void {
    nextQuizBtn.classList.add('hidden');
    quizFeedback.textContent = '';

    const target = elements[Math.floor(Math.random() * elements.length)];
    const type = Math.floor(Math.random() * 3);

    let prompt = '';
    let hint = '';
    let correctText = '';
    const distractors = new Set<string>();

    if (type === 0) {
      prompt = `Ký hiệu "${target.s}" là nguyên tố nào?`;
      hint = `Gợi ý: Số hiệu nguyên tử Z = ${target.n}`;
      correctText = `${target.vi} (${target.en})`;
      while (distractors.size < 3) {
        const r = elements[Math.floor(Math.random() * elements.length)];
        if (r.n !== target.n) distractors.add(`${r.vi} (${r.en})`);
      }
    } else if (type === 1) {
      prompt = `Nguyên tố có số hiệu nguyên tử Z = ${target.n} là gì?`;
      hint = `Gợi ý: Cấu hình ${target.ec}`;
      correctText = `${target.s} — ${target.vi}`;
      while (distractors.size < 3) {
        const r = elements[Math.floor(Math.random() * elements.length)];
        if (r.n !== target.n) distractors.add(`${r.s} — ${r.vi}`);
      }
    } else {
      prompt = `${target.vi} (${target.s}) thuộc nhóm nào?`;
      hint = `Gợi ý: Nằm ở chu kỳ ${target.p > 7 ? (target.p === 9 ? 6 : 7) : target.p}, nhóm ${target.g}`;
      correctText = catMeta[target.c]?.label || target.c;
      const allCats = Object.values(catMeta).map(m => m.label);
      while (distractors.size < 3) {
        const cLabel = allCats[Math.floor(Math.random() * allCats.length)];
        if (cLabel !== correctText) distractors.add(cLabel);
      }
    }

    const options = [correctText, ...distractors].sort(() => Math.random() - 0.5);
    currentQuiz = { target, correctText };

    quizPrompt.textContent = prompt;
    quizHint.textContent = hint;
    quizOptions.innerHTML = '';

    options.forEach(opt => {
      const btn = document.createElement('button');
      btn.className = 'quiz-opt';
      btn.textContent = opt;
      btn.addEventListener('click', () => handleQuizAnswer(btn, opt), { signal });
      quizOptions.appendChild(btn);
    });
  }

  function handleQuizAnswer(btn: HTMLButtonElement, chosen: string): void {
    if (!currentQuiz) return;
    const allBtns = quizOptions.querySelectorAll<HTMLButtonElement>('.quiz-opt');
    allBtns.forEach(b => {
      b.disabled = true;
      if (b.textContent === currentQuiz!.correctText) b.classList.add('correct');
    });

    if (chosen === currentQuiz.correctText) {
      quizScore += 10;
      quizStreak += 1;
      quizFeedback.innerHTML = `<span style="color:#38e89e">✓ Chính xác! ${escapeHtml(currentQuiz.target.desc)}</span>`;
    } else {
      btn.classList.add('wrong');
      quizStreak = 0;
      quizFeedback.innerHTML = `<span style="color:#ff3b6b">✕ Sai rồi! Đáp án đúng là: <b>${escapeHtml(currentQuiz.correctText)}</b></span>`;
    }

    quizScoreEl.textContent = String(quizScore);
    quizStreakEl.textContent = String(quizStreak);
    nextQuizBtn.classList.remove('hidden');
  }

  // ==================== EQUATION BALANCER & BUILDER ====================
  let activeReactantCountFilter = 'all';
  let currentSuggestionPool: BuildReaction[] = BUILD_REACTIONS;
  let isElementFilteredPool = false;

  function getReactantCount(rx: BuildReaction): number {
    return rx.eq.split('->')[0].split('+').length;
  }

  function renderSuggestionChips(): void {
    const filtered = activeReactantCountFilter === 'all'
      ? currentSuggestionPool
      : currentSuggestionPool.filter(r => String(getReactantCount(r)) === activeReactantCountFilter);

    const html = filtered.map((r, idx) => {
      const cnt = getReactantCount(r);
      return `<button data-pidx="${idx}"><span class="rcount-tag">${cnt}</span>${escapeHtml(r.label || r.eq.split('->')[0].trim())}</button>`;
    }).join('');

    const resetHtml = isElementFilteredPool
      ? '<button id="resetAllRxPresets" style="border-color:rgba(255,255,255,0.25)">↺ Tất cả gợi ý chung</button>'
      : '';

    eqBuildPresets.innerHTML = (html || `<span style="font-size:0.8rem; color:var(--text-muted);">Không có gợi ý ở mức ${escapeHtml(activeReactantCountFilter)} chất cho bộ lọc này.</span>`) + resetHtml;

    eqBuildPresets.querySelectorAll<HTMLButtonElement>('button[data-pidx]').forEach(btn => {
      btn.addEventListener('click', () => {
        const rx = filtered[Number(btn.dataset.pidx)];
        if (rx) {
          eqBuildInput.value = rx.eq.split('->')[0].trim();
          runBuildEquation(rx);
        }
      }, { signal });
    });

    const resetBtn = document.getElementById('resetAllRxPresets');
    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        populateBuildPresets();
      }, { signal });
    }
  }

  function populateBuildPresets(): void {
    currentSuggestionPool = BUILD_REACTIONS;
    isElementFilteredPool = false;
    renderSuggestionChips();
  }

  function runBalance(): void {
    const val = eqInput.value.trim();
    if (val && !/(?:->|→|⇌|<=>|=)/.test(val)) {
      eqBuildInput.value = val;
      runBuildEquation();
      if (!eqBuildResult.innerHTML.includes('⚠')) {
        eqResult.innerHTML = eqBuildResult.innerHTML;
        return;
      }
    }
    try {
      const res = solveBalance(val);
      const lhsKey = res.left.map(s => s.toLowerCase()).sort().join('+');
      const matched = BUILD_REACTIONS.find(r => r.key.split('+').sort().join('+') === lhsKey);
      const noteText = (matched && matched.note) ? matched.note : inferPhenomenonNote(res.left, res.right);
      const extraNote = `<div style="margin-top:4px; padding:10px; border-radius:10px; background:rgba(255,212,59,0.08); border:1px solid rgba(255,212,59,0.3); color:#fde68a;">🔬 <b>Hiện tượng &amp; Chú thích (${res.left.length} chất tham gia):</b> ${escapeHtml(noteText)}</div>`;
      eqResult.innerHTML = renderBalancedHtml(res, extraNote);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Lỗi cân bằng phương trình.';
      eqResult.innerHTML = `<span style="color:#ff3b6b">⚠ ${escapeHtml(msg)}</span>`;
    }
  }

  function runBuildEquation(presetObj: BuildReaction | null = null): void {
    const rawText = eqBuildInput.value.trim();
    if (!presetObj && !rawText) {
      eqBuildResult.innerHTML = '<div style="padding:10px 12px; border-radius:10px; background:rgba(255,59,107,0.12); border:1px solid #ff3b6b; color:#fda4af;">⚠ Lỗi: Vui lòng nhập 2, 3 hoặc 4 chất tham gia (ví dụ: <code>CuSO4 + NaOH</code>, <code>Al + NaOH + H2O</code>, <code>CaCl2 + NH3 + CO2 + H2O</code>).</div>';
      return;
    }

    if (!presetObj && /(?:->|→|⇌|<=>|=)/.test(rawText)) {
      try {
        const res = solveBalance(rawText);
        const lhsKey = res.left.map(s => s.toLowerCase()).sort().join('+');
        const matched = BUILD_REACTIONS.find(r => r.key.split('+').sort().join('+') === lhsKey);
        const noteText = (matched && matched.note) ? matched.note : inferPhenomenonNote(res.left, res.right);
        const noteHtml = `<div style="margin-top:4px; padding:10px; border-radius:10px; background:rgba(255,212,59,0.08); border:1px solid rgba(255,212,59,0.3); color:#fde68a;">🔬 <b>Hiện tượng &amp; Chú thích (${res.left.length} chất kết hợp):</b> ${escapeHtml(noteText)}</div>`;
        eqBuildResult.innerHTML = renderBalancedHtml(res, noteHtml);
        return;
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Lỗi phương trình.';
        eqBuildResult.innerHTML = `<div style="padding:12px 14px; border-radius:10px; background:rgba(255,59,107,0.14); border:1px solid #ff3b6b; color:#fda4af;">⚠ ${escapeHtml(msg)}</div>`;
        return;
      }
    }

    const rawParts = rawText.split('+').map(tok => canonicalizeFormula(stripLeadingCoeff(tok))).filter(Boolean);
    const parts = rawParts.map(p => p.toLowerCase());
    const normKey = [...parts].sort().join('+');

    let found: { eq: string; note?: string } | null = presetObj || BUILD_REACTIONS.find(r => {
      const kNorm = r.key.split('+').sort().join('+');
      return kNorm === normKey || r.key === parts.join('+');
    }) || null;

    if (!found && parts.length >= 2 && parts.length <= 4) {
      for (const p of parts) {
        const symMatch = p.match(/^([a-z]{1,2})/i);
        const candidates = [
          elements.find(e => e.s.toLowerCase() === p),
          symMatch ? elements.find(e => e.s.toLowerCase() === symMatch[1].toLowerCase()) : undefined
        ].filter((e): e is ElementData => Boolean(e));
        for (const elMatch of candidates) {
          const dynList = getSuggestionsForElement(elMatch);
          const dynFound = dynList.find(r => r.key.split('+').sort().join('+') === normKey);
          if (dynFound) { found = dynFound; break; }
        }
        if (found) break;
      }
    }

    let customNoReactionReason: string | null = null;
    if (!found && parts.length >= 1 && parts.length <= 4) {
      const ruleOut = predictMultiReaction(rawParts);
      if (ruleOut && ruleOut.noReactionReason) {
        customNoReactionReason = ruleOut.noReactionReason;
      } else if (ruleOut && ruleOut.eq) {
        found = { eq: ruleOut.eq, note: ruleOut.note };
      }
    }

    if (!found) {
      let errHtml = customNoReactionReason
        ? escapeHtml(customNoReactionReason)
        : `Không xảy ra phản ứng hoặc không thể kết hợp trực tiếp ${parts.length} chất "${escapeHtml(rawText)}" ở điều kiện thường.`;
      const matchedEls = parts
        .map(p => elements.find(e => e.s.toLowerCase() === p))
        .filter((e): e is ElementData => Boolean(e));
      const metalSet = new Set(['alkali', 'alkaline', 'transition', 'post-transition', 'lanthanide', 'actinide']);

      if (!customNoReactionReason) {
        if (parts.length > 4) {
          errHtml = `Bạn đã nhập ${parts.length} chất. Trình tự lập hỗ trợ từ 1 đến 4 chất tham gia (nếu đã có đủ 2 vế, bạn hãy dán sang tab <b>⚖️ Cân bằng phương trình</b>).`;
        } else if (parts.length === 1) {
          const singleEl = matchedEls[0];
          if (singleEl && singleEl.c === 'noble') {
            errHtml = `${escapeHtml(singleEl.vi)} (${escapeHtml(singleEl.s)}) là khí hiếm trơ, không tự phản ứng và không kết hợp ở điều kiện thường.`;
          } else {
            errHtml = `Bạn mới nhập 1 chất ("${escapeHtml(rawText)}") không tự phân hủy nhiệt thông thường. Hãy nhập thêm chất thứ 2 (ví dụ: <code>CuSO4 + NaOH</code>).`;
          }
        } else if (matchedEls.some(e => e.c === 'noble' && !(e.s === 'Xe' && parts.includes('f2') && parts.length === 2))) {
          const nb = matchedEls.find(e => e.c === 'noble')!;
          errHtml = `Có mặt khí hiếm ${escapeHtml(nb.vi)} (${escapeHtml(nb.s)}) trơ về mặt hóa học nên tổ hợp ${parts.length} chất này không kết hợp được.`;
        } else if (matchedEls.length === parts.length && matchedEls.every(e => metalSet.has(e.c))) {
          errHtml = `Tất cả ${parts.length} chất (${matchedEls.map(e => e.s).join(', ')}) đều là kim loại — chúng không phản ứng hóa học với nhau mà chỉ nấu chảy thành hợp kim vật lý.`;
        } else if (parts.includes('hcl') && !parts.includes('o2') && !parts.includes('hno3') && ['cu', 'ag', 'au', 'pt', 'hg'].some(m => parts.includes(m))) {
          errHtml = 'Kim loại đứng sau Hiđro (Cu, Ag, Au, Pt, Hg) không phản ứng với HCl khi không có chất oxi hóa (thử thêm <code>+ O2</code> hoặc <code>+ HNO3</code> để thành 3 chất!).';
        } else if (parts.includes('o2') && parts.length === 2 && ['au', 'pt'].some(m => parts.includes(m))) {
          errHtml = 'Vàng (Au) và Platin (Pt) là kim loại quý trơ, không bị O₂ oxi hóa (thử kết hợp 3 chất <code>Au + HNO3 + HCl</code> hoặc 4 chất <code>Au + O2 + NaCN + H2O</code>!).';
        }
      }

      eqBuildResult.innerHTML = `<div style="padding:12px 14px; border-radius:10px; background:rgba(255,59,107,0.14); border:1px solid #ff3b6b; color:#fda4af;">⚠ <b>Không xảy ra phản ứng (${parts.length} chất):</b> ${errHtml}</div>`;
      return;
    }

    try {
      const res = solveBalance(found.eq);
      const noteText = found.note || inferPhenomenonNote(res.left, res.right);
      const noteHtml = `<div style="margin-top:4px; padding:10px; border-radius:10px; background:rgba(255,212,59,0.08); border:1px solid rgba(255,212,59,0.3); color:#fde68a;">🔬 <b>Hiện tượng &amp; Chú thích (${res.left.length} chất kết hợp):</b> ${escapeHtml(noteText)}</div>`;
      eqBuildResult.innerHTML = renderBalancedHtml(res, noteHtml);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Lỗi phương trình.';
      eqBuildResult.innerHTML = `<div style="padding:12px 14px; border-radius:10px; background:rgba(255,59,107,0.14); border:1px solid #ff3b6b; color:#fda4af;">⚠ ${escapeHtml(msg)}</div>`;
    }
  }

  function openReactionForElement(el: ElementData): void {
    eqModal.classList.remove('hidden');
    document.querySelectorAll<HTMLElement>('.eq-tab').forEach(t => t.classList.toggle('active', t.dataset.eqtab === 'build'));
    (document.getElementById('eqBalancePane') as HTMLElement).classList.add('hidden');
    (document.getElementById('eqBuildPane') as HTMLElement).classList.remove('hidden');

    activeReactantCountFilter = 'all';
    document.querySelectorAll<HTMLElement>('#eqCountFilterBar button[data-rcount]').forEach(b => b.classList.toggle('active', b.dataset.rcount === 'all'));

    const suggestions = getSuggestionsForElement(el);
    if (suggestions.length > 0) {
      currentSuggestionPool = suggestions;
      isElementFilteredPool = true;
      renderSuggestionChips();

      const first = suggestions[0];
      eqBuildInput.value = first.eq.split('->')[0].trim();
      runBuildEquation(first);
    } else {
      populateBuildPresets();
      eqBuildInput.value = el.s;
      eqBuildResult.innerHTML = `<span style="color:#b35cff">⚛️ <b>${escapeHtml(el.vi)} (${escapeHtml(el.s)})</b> là khí hiếm trơ / nguyên tố siêu nặng, hầu như không tham gia phản ứng hóa học thông thường.</span>`;
    }
  }

  // ==================== LAB / COMPOUND MIXER (2 - 4 ELEMENTS) ====================
  let labElementCount = 2;

  function setLabCount(cnt: number): void {
    labElementCount = cnt;
    document.querySelectorAll<HTMLElement>('.lab-count-btns button').forEach(b => b.classList.toggle('active', Number(b.dataset.labcount) === cnt));
    labPlusC.classList.toggle('hidden', cnt < 3);
    labSelectC.classList.toggle('hidden', cnt < 3);
    labPlusD.classList.toggle('hidden', cnt < 4);
    labSelectD.classList.toggle('hidden', cnt < 4);
  }

  function populateLabSelects(): void {
    const opts = elements.map(e => `<option value="${e.n}">${e.n}. ${e.s} — ${e.vi}</option>`).join('');
    labSelectA.innerHTML = opts;
    labSelectB.innerHTML = opts;
    labSelectC.innerHTML = opts;
    labSelectD.innerHTML = opts;
    labSelectA.value = '11';
    labSelectB.value = '17';
    labSelectC.value = '8';
    labSelectD.value = '6';

    labPresetChips.innerHTML = FAMOUS_COMBOS.map((item, idx) =>
      `<button class="preset-chip" data-cidx="${idx}"><span class="rcount-tag">${item.syms.length}</span>${item.syms.join(' + ')} → ${item.formula.split(' ')[0]}</button>`
    ).join('');

    labPresetChips.querySelectorAll<HTMLButtonElement>('.preset-chip').forEach(btn => {
      btn.addEventListener('click', () => {
        const combo = FAMOUS_COMBOS[Number(btn.dataset.cidx)];
        if (!combo) return;
        setLabCount(combo.syms.length);
        const selects = [labSelectA, labSelectB, labSelectC, labSelectD];
        combo.syms.forEach((sym, i) => {
          const el = elements.find(e => e.s === sym);
          if (el && selects[i]) selects[i].value = String(el.n);
        });
        analyzeLabPair();
      }, { signal });
    });
  }

  function analyzeLabPair(): void {
    const selects = [labSelectA, labSelectB, labSelectC, labSelectD].slice(0, labElementCount);
    const chosen = selects
      .map(s => elements.find(e => e.n === Number(s.value)))
      .filter((e): e is ElementData => Boolean(e));
    if (chosen.length < labElementCount) return;

    const metalCats = new Set(['alkali', 'alkaline', 'transition', 'post-transition', 'lanthanide', 'actinide']);
    const enVals = chosen.map(e => e.eneg).filter((v): v is number => v !== null && v !== undefined);
    const hasNoble = chosen.some(e => e.c === 'noble');
    const allMetals = chosen.every(e => metalCats.has(e.c));

    let bondTitle = '';
    let bondColor = '#00e5ff';
    let deltaText = 'Chưa rõ ĐÂĐ';
    let meterPct = 50;

    if (hasNoble && !(chosen.length === 2 && chosen.some(e => e.s === 'Xe') && chosen.some(e => e.s === 'F'))) {
      bondTitle = 'Khí hiếm trơ — Không tạo liên kết bền';
      bondColor = '#b35cff';
      meterPct = 5;
    } else if (allMetals) {
      bondTitle = `Liên kết Kim loại (${chosen.length} nguyên tố hợp kim)`;
      bondColor = '#ffd43b';
      deltaText = enVals.length >= 2 ? `ΔEN max = ${(Math.max(...enVals) - Math.min(...enVals)).toFixed(2)}` : 'Kim loại';
      meterPct = 22;
    } else if (enVals.length >= 2) {
      const delta = Math.max(...enVals) - Math.min(...enVals);
      deltaText = `ΔEN max = ${Math.max(...enVals)} − ${Math.min(...enVals)} = ${delta.toFixed(2)}`;
      meterPct = Math.min(100, Math.max(4, (delta / 3.2) * 100));
      if (chosen.length >= 3 && chosen.some(e => metalCats.has(e.c))) {
        bondTitle = 'Liên kết hỗn hợp: Ion + Cộng hóa trị có cực (trong gốc đa nguyên tử)';
        bondColor = '#ff8c32';
      } else if (delta >= 1.7) {
        bondTitle = 'Liên kết Ion (chuyển electron mạnh)';
        bondColor = '#ff3b6b';
      } else if (delta >= 0.4) {
        bondTitle = 'Liên kết Cộng hóa trị có cực';
        bondColor = '#38e89e';
      } else {
        bondTitle = 'Liên kết Cộng hóa trị không phân cực';
        bondColor = '#3b82f6';
      }
    }

    const synth = synthesizeMultiElementInfo(chosen);

    labResult.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
        <strong style="font-size:1.05rem; color:${bondColor}">${bondTitle}</strong>
        <span style="font-family:'JetBrains Mono',monospace; font-size:0.85rem; color:var(--text-secondary)">${deltaText}</span>
      </div>
      <div class="bond-meter"><div class="bond-marker" style="left:${meterPct}%"></div></div>
      <div style="display:flex; justify-content:space-between; font-size:0.72rem; color:var(--text-muted); margin-bottom:10px;">
        <span>CHT không cực (0)</span><span>CHT có cực (0.4–1.7)</span><span>Ion (≥ 1.7)</span>
      </div>
      ${synth.ok ? `
        <div style="margin-top:10px; padding:12px 14px; border-radius:10px; background:rgba(0,229,255,0.08); border:1px solid rgba(0,229,255,0.3);">
          <div style="font-weight:700; color:#fff; margin-bottom:4px;">Hợp chất (${chosen.length} nguyên tố): ${escapeHtml(synth.formula)}</div>
          <div style="font-family:'JetBrains Mono',monospace; color:#00e5ff; font-size:0.86rem; margin-bottom:6px;">${escapeHtml(synth.eq)}</div>
          <div style="font-size:0.83rem; color:#fde68a; line-height:1.5;">${escapeHtml(synth.note)}</div>
        </div>
      ` : `
        <div style="margin-top:10px; padding:12px 14px; border-radius:10px; background:rgba(255,59,107,0.14); border:1px solid #ff3b6b; color:#fda4af; font-size:0.84rem;">
          ⚠ <b>Cảnh báo lỗi kết hợp:</b> ${escapeHtml(synth.err)}
        </div>
      `}
    `;
    playElementTone(chosen.reduce((acc, e) => acc + e.n, 0));
  }

  // ==================== MOLAR MASS CALCULATOR ====================
  function calculateMolarMass(): void {
    const raw = formulaInput.value.trim();
    try {
      const counts = parseFormula(raw);
      const entries: Array<{ el: ElementData; cnt: number; partMass: number; color: string }> = [];
      let total = 0;

      for (const [sym, cnt] of Object.entries(counts)) {
        const el = elements.find(e => e.s === sym);
        if (!el) throw new Error(`Không tìm thấy nguyên tố "${sym}" trong bảng tuần hoàn.`);
        const massNum = parseFloat(String(el.m).replace(/[()]/g, ''));
        const partMass = massNum * cnt;
        total += partMass;
        entries.push({
          el,
          cnt,
          partMass,
          color: (catMeta[el.c] && catMeta[el.c].color) || '#00e5ff'
        });
      }

      if (entries.length === 0) throw new Error('Công thức trống.');

      const barHtml = entries.map(item => {
        const pct = (item.partMass / total) * 100;
        return `<div title="${item.el.s}: ${pct.toFixed(1)}%" style="width:${pct}%; background:${item.color}"></div>`;
      }).join('');

      const listHtml = entries.map(item => {
        const pct = (item.partMass / total) * 100;
        return `
          <div class="comp-item" style="border-left:3px solid ${item.color}">
            <span><b>${item.el.s}</b> × ${item.cnt} (${item.el.vi})</span>
            <span style="font-family:'JetBrains Mono',monospace; color:#fff">${pct.toFixed(1)}%</span>
          </div>
        `;
      }).join('');

      molarResult.innerHTML = `
        <div class="molar-total rgb-text">M = ${total.toFixed(3)} g/mol</div>
        <div class="comp-bar">${barHtml}</div>
        <div class="comp-list">${listHtml}</div>
      `;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Công thức không hợp lệ.';
      molarResult.innerHTML = `<span style="color:#ff3b6b">⚠ ${escapeHtml(msg)}</span>`;
    }
  }

  // ==================== PERIODIC TRENDS CHART ====================
  let activeTrendMetric: TrendMetric = 'eneg';
  let trendPoints: TrendPoint[] = [];

  function drawTrendsChart(): void {
    const w = trendsCanvas.width;
    const h = trendsCanvas.height;
    const pad = { top: 28, right: 24, bottom: 36, left: 56 };
    const plotW = w - pad.left - pad.right;
    const plotH = h - pad.top - pad.bottom;

    trendsCtx.clearRect(0, 0, w, h);

    const valid = elements
      .map(e => ({ el: e, val: e[activeTrendMetric] }))
      .filter((d): d is { el: ElementData; val: number } => d.val !== null && d.val !== undefined && !Number.isNaN(d.val));

    const maxVal = Math.max(...valid.map(d => d.val), 1);
    const minVal = 0;

    trendsCtx.strokeStyle = 'rgba(255,255,255,0.08)';
    trendsCtx.fillStyle = '#9aa7c7';
    trendsCtx.font = '11px JetBrains Mono, monospace';
    trendsCtx.textAlign = 'right';
    for (let i = 0; i <= 4; i++) {
      const y = pad.top + (plotH * i) / 4;
      const labelVal = Math.round(maxVal * (1 - i / 4) * 10) / 10;
      trendsCtx.beginPath();
      trendsCtx.moveTo(pad.left, y);
      trendsCtx.lineTo(w - pad.right, y);
      trendsCtx.stroke();
      trendsCtx.fillText(String(labelVal), pad.left - 8, y + 4);
    }

    trendsCtx.textAlign = 'center';
    [1, 18, 36, 54, 86, 118].forEach(z => {
      const x = pad.left + ((z - 1) / 117) * plotW;
      trendsCtx.fillText(`Z=${z}`, x, h - 12);
    });

    const grad = trendsCtx.createLinearGradient(pad.left, 0, w - pad.right, 0);
    grad.addColorStop(0, '#ff3b6b');
    grad.addColorStop(0.25, '#ffd43b');
    grad.addColorStop(0.5, '#38e89e');
    grad.addColorStop(0.75, '#00e5ff');
    grad.addColorStop(1, '#b35cff');

    trendPoints = valid.map(d => {
      const x = pad.left + ((d.el.n - 1) / 117) * plotW;
      const y = pad.top + plotH - ((d.val - minVal) / (maxVal - minVal)) * plotH;
      return { x, y, el: d.el, val: d.val };
    });

    trendsCtx.strokeStyle = grad;
    trendsCtx.lineWidth = 2.2;
    trendsCtx.beginPath();
    trendPoints.forEach((pt, idx) => {
      if (idx === 0) trendsCtx.moveTo(pt.x, pt.y);
      else trendsCtx.lineTo(pt.x, pt.y);
    });
    trendsCtx.stroke();

    trendPoints.forEach(pt => {
      const col = (catMeta[pt.el.c] && catMeta[pt.el.c].color) || '#00e5ff';
      trendsCtx.fillStyle = col;
      trendsCtx.beginPath();
      trendsCtx.arc(pt.x, pt.y, 3.2, 0, Math.PI * 2);
      trendsCtx.fill();
    });
  }

  // ==================== BACKGROUND PICKER & OPTIONAL QUANTUM PARTICLES ====================
  let particlesRunning = false;
  let particlesRafId: number | null = null;
  let particlesListenersBound = false;

  function applyBackgroundChoice(mode: string, customDataUrl: string | null = null): void {
    document.querySelectorAll<HTMLElement>('.bg-preset-btn').forEach(b => {
      b.classList.toggle('active', b.dataset.bg === mode);
    });

    if (mode === 'custom' && customDataUrl) {
      bgWallpaper.style.backgroundImage = `url("${customDataUrl}")`;
      try { localStorage.setItem('pt_bg_mode', 'custom'); localStorage.setItem('pt_bg_custom', customDataUrl); } catch { /* ignore */ }
    } else if (mode === 'aurora') {
      bgWallpaper.style.backgroundImage = [
        'radial-gradient(circle at 18% 22%, rgba(255, 59, 107, 0.28), transparent 45%)',
        'radial-gradient(circle at 82% 20%, rgba(0, 229, 255, 0.28), transparent 48%)',
        'radial-gradient(circle at 50% 85%, rgba(179, 92, 255, 0.28), transparent 50%)',
        'linear-gradient(160deg, #060916, #04060d)'
      ].join(', ');
      try { localStorage.setItem('pt_bg_mode', 'aurora'); } catch { /* ignore */ }
    } else if (mode === 'obsidian') {
      bgWallpaper.style.backgroundImage = 'none';
      bgWallpaper.style.backgroundColor = '#04060d';
      try { localStorage.setItem('pt_bg_mode', 'obsidian'); } catch { /* ignore */ }
    } else {
      bgWallpaper.style.backgroundImage = `url('${COSMOS_BG_URL}')`;
      try { localStorage.setItem('pt_bg_mode', 'cosmos'); } catch { /* ignore */ }
    }
  }

  function applyBgDim(val: number): void {
    bgDimVal.textContent = `${val}%`;
    bgVignette.style.background = `rgba(4, 7, 18, ${(val / 100).toFixed(2)})`;
    try { localStorage.setItem('pt_bg_dim', String(val)); } catch { /* ignore */ }
  }

  function startQuantumLoop(): void {
    const ctx = bgCanvas.getContext('2d');
    if (!ctx) return;
    const palette = ['#00e5ff', '#ff3b6b', '#b35cff', '#38e89e', '#3b82f6'];
    let w = 0;
    let h = 0;
    let particles: QuantumParticle[] = [];
    let lastTime = 0;
    const FRAME_INTERVAL = 1000 / 30;
    const MAX_DIST_SQ = 125 * 125;

    function resize(): void {
      w = window.innerWidth;
      h = window.innerHeight;
      bgCanvas.width = w;
      bgCanvas.height = h;
      const targetCount = Math.min(38, Math.max(20, Math.floor((w * h) / 40000)));
      particles = Array.from({ length: targetCount }, (_, i) => ({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.45,
        vy: (Math.random() - 0.5) * 0.45,
        r: Math.random() * 1.6 + 1.1,
        color: palette[i % palette.length],
        phase: Math.random() * Math.PI * 2
      }));
    }

    if (!particlesListenersBound) {
      particlesListenersBound = true;
      window.addEventListener('resize', resize, { signal });
    }
    resize();

    function frame(now: number): void {
      if (!particlesRunning) {
        particlesRafId = null;
        return;
      }
      particlesRafId = requestAnimationFrame(frame);
      if (document.hidden || now - lastTime < FRAME_INTERVAL) return;
      lastTime = now;

      ctx!.clearRect(0, 0, w, h);
      ctx!.lineWidth = 0.8;
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.phase += 0.035;
        if (p.x < 0) p.x = w;
        if (p.x > w) p.x = 0;
        if (p.y < 0) p.y = h;
        if (p.y > h) p.y = 0;

        for (let j = i + 1; j < particles.length; j++) {
          const q = particles[j];
          const dx = p.x - q.x;
          const dy = p.y - q.y;
          const distSq = dx * dx + dy * dy;
          if (distSq < MAX_DIST_SQ) {
            const alpha = (1 - Math.sqrt(distSq) / 125) * 0.2;
            ctx!.strokeStyle = `rgba(120, 210, 255, ${alpha.toFixed(2)})`;
            ctx!.beginPath();
            ctx!.moveTo(p.x, p.y);
            ctx!.lineTo(q.x, q.y);
            ctx!.stroke();
          }
        }

        const pulse = 0.65 + 0.35 * Math.sin(p.phase);
        ctx!.fillStyle = p.color;
        ctx!.globalAlpha = pulse * 0.85;
        ctx!.beginPath();
        ctx!.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx!.fill();
      }
      ctx!.globalAlpha = 1;
    }

    particlesRafId = requestAnimationFrame(frame);
  }

  function setParticlesEnabled(enabled: boolean): void {
    particlesRunning = enabled;
    bgCanvas.classList.toggle('hidden', !enabled);
    if (enabled && !particlesRafId) {
      startQuantumLoop();
    } else if (!enabled && particlesRafId) {
      cancelAnimationFrame(particlesRafId);
      particlesRafId = null;
    }
  }

  // ==================== CHROMATIC REACTOR AUTH PORTAL ====================
  let authIsRegister = false;
  let selectedIdentity: IdentityTheme = {
    z: '79',
    sym: 'Au',
    title: 'Vàng Hoàng Kim',
    ec: '[Xe] 4f¹⁴ 5d¹⁰ 6s¹',
    c1: '#ffd43b',
    c2: '#ff3b6b',
    c3: '#00e5ff'
  };

  function getStoredUsers(): StoredUser[] {
    try {
      const raw = localStorage.getItem('pt_auth_users');
      const parsed = raw ? JSON.parse(raw) : null;
      if (Array.isArray(parsed) && parsed.length > 0) return parsed as StoredUser[];
    } catch { /* ignore */ }
    const seed: StoredUser[] = [{
      name: 'Hải Đăng',
      email: 'haidang@alchemy.vn',
      pw: '123456',
      identity: { ...selectedIdentity }
    }];
    try { localStorage.setItem('pt_auth_users', JSON.stringify(seed)); } catch { /* ignore */ }
    return seed;
  }

  function saveStoredUsers(list: StoredUser[]): void {
    try { localStorage.setItem('pt_auth_users', JSON.stringify(list)); } catch { /* ignore */ }
  }

  function getCurrentUser(): StoredUser | null {
    try {
      const raw = localStorage.getItem('pt_auth_current');
      return raw ? (JSON.parse(raw) as StoredUser) : null;
    } catch {
      return null;
    }
  }

  function syncGuestLocks(): void {
    const isGuest = !getCurrentUser();
    document.body.classList.toggle('is-guest-mode', isGuest);
    if (guestViewBanner) guestViewBanner.classList.toggle('hidden', !isGuest);

    searchInput.readOnly = isGuest;
    const searchBox = searchInput.closest('.search-box');
    if (searchBox) searchBox.classList.toggle('guest-locked', isGuest);

    const lockedIds = [
      'eqModeBtn',
      'labModeBtn',
      'molarCalcBtn',
      'trendsBtn',
      'compareModeBtn',
      'quizModeBtn',
      'bgBtn',
      'soundToggleBtn',
      'tempControl',
      'stateLegend',
      'categoryLegend',
      'modalCompareBtn',
      'modalLabBtn',
      'modalReactionBtn'
    ];
    lockedIds.forEach(id => {
      const el = document.getElementById(id);
      if (el) el.classList.toggle('guest-locked', isGuest);
    });

    document.querySelectorAll<HTMLElement>('.mode-tab').forEach(tab => {
      tab.classList.toggle('guest-locked', isGuest);
    });

    if (isGuest) {
      closeElementModal();
      compareModal.classList.add('hidden');
      quizModal.classList.add('hidden');
      labModal.classList.add('hidden');
      molarModal.classList.add('hidden');
      trendsModal.classList.add('hidden');
      bgModal.classList.add('hidden');
      eqModal.classList.add('hidden');

      if (soundEnabled) {
        soundEnabled = false;
        soundToggleBtn.classList.remove('active');
        soundToggleBtn.innerHTML = '<span>🔇</span>';
      }

      const needsReset =
        compareMode ||
        currentMode !== 'category' ||
        activeCategory !== null ||
        activeState !== null ||
        activePeriod !== null ||
        searchQuery !== '' ||
        currentTemp !== 298;

      if (needsReset) {
        compareMode = false;
        compareList = [];
        currentMode = 'category';
        activeCategory = null;
        activeState = null;
        activePeriod = null;
        searchQuery = '';
        searchInput.value = '';
        clearSearchBtn.classList.add('hidden');
        currentTemp = 298;
        tempSlider.value = '298';
        tempDisplay.textContent = formatTemp(298);
        document.querySelectorAll<HTMLElement>('.mode-tab').forEach(t => {
          t.classList.toggle('active', t.dataset.mode === 'category');
        });
        document.querySelectorAll<HTMLElement>('.temp-presets button').forEach(b => {
          b.classList.toggle('active-preset', Number(b.dataset.temp) === 298);
        });
        document.querySelectorAll('.state-chip').forEach(c => c.classList.remove('active'));
        updateCompareTray();
        renderCategoryLegend();
        updateGridVisuals();
      }
    }

    window.dispatchEvent(new Event('pt-auth-change'));
  }

  function requireMemberAccess(featureLabel: string): boolean {
    if (getCurrentUser()) return true;
    if (guestLockFeatureName) guestLockFeatureName.textContent = featureLabel;
    if (guestLockModal) guestLockModal.classList.remove('hidden');
    return false;
  }

  function syncNavAuthBadge(): void {
    const cur = getCurrentUser();
    if (!navAuthChip || !navAuthLabel) return;
    if (cur && cur.identity) {
      navAuthChip.textContent = `${cur.identity.z} ${cur.identity.sym}`;
      navAuthChip.style.background = `linear-gradient(135deg, ${cur.identity.c1}, ${cur.identity.c2})`;
      navAuthLabel.textContent = cur.name;
    } else {
      navAuthChip.textContent = 'KHÁCH';
      navAuthChip.style.background = 'linear-gradient(135deg, #ffd43b, #ff3b6b)';
      navAuthLabel.textContent = 'Đăng nhập';
    }
    syncSubjectHubUser();
    syncGuestLocks();
  }

  function setCurrentUser(userObj: StoredUser | null): void {
    try {
      if (userObj) localStorage.setItem('pt_auth_current', JSON.stringify(userObj));
      else localStorage.removeItem('pt_auth_current');
    } catch { /* ignore */ }
    syncNavAuthBadge();
  }

  function renderProfilePane(user: StoredUser): void {
    const id = user.identity || selectedIdentity;
    applyIdentityTheme(id);
    (document.getElementById('profDisplayTitle') as HTMLElement).textContent = user.name;
    (document.getElementById('profElStamp') as HTMLElement).innerHTML = `<small>${escapeHtml(id.z)}</small><strong>${escapeHtml(id.sym)}</strong>`;
    (document.getElementById('profNameVal') as HTMLElement).textContent = user.name;
    (document.getElementById('profEmailVal') as HTMLElement).textContent = user.email;
    (document.getElementById('profRankVal') as HTMLElement).textContent = `Nguyên tố bản mệnh: ${id.title} • Điểm Quiz: ${quizScore}`;
  }

  function applyIdentityTheme(idObj: IdentityTheme, persistToProfile = false): void {
    selectedIdentity = { ...idObj };
    if (!authPortal) return;
    authPortal.style.setProperty('--auth-c1', idObj.c1);
    authPortal.style.setProperty('--auth-c2', idObj.c2);
    authPortal.style.setProperty('--auth-c3', idObj.c3);

    (document.getElementById('coreZ') as HTMLElement).textContent = idObj.z;
    (document.getElementById('coreSym') as HTMLElement).textContent = idObj.sym;
    (document.getElementById('coreName') as HTMLElement).textContent = idObj.title;
    (document.getElementById('coreEc') as HTMLElement).textContent = idObj.ec;
    if (reactorSerial) reactorSerial.textContent = `CORE // Z-${String(idObj.z).padStart(3, '0')}`;
    (document.getElementById('regChosenElPill') as HTMLElement).textContent = `Nguyên tố: ${idObj.z} ${idObj.sym}`;

    document.querySelectorAll<HTMLElement>('#authIdentityGrid .id-el-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.sym === idObj.sym);
    });

    if (persistToProfile && authProfilePane) {
      const cur = getCurrentUser();
      if (cur && !authProfilePane.classList.contains('hidden')) {
        cur.identity = { ...idObj };
        setCurrentUser(cur);
        const users = getStoredUsers();
        const idx = users.findIndex(u => u.email.toLowerCase() === cur.email.toLowerCase());
        if (idx >= 0) { users[idx].identity = { ...idObj }; saveStoredUsers(users); }
        renderProfilePane(cur);
      }
    }
  }

  function setAuthViewMode(mode: 'login' | 'register' | 'profile'): void {
    if (!authStage || !authLoginForm || !authRegisterForm || !authProfilePane || !reactorModeBadge || !authSwitchCaption || !authFlipModeBtn) return;
    if (loginFeedback) loginFeedback.textContent = '';
    if (regFeedback) regFeedback.textContent = '';

    const switchDock = document.querySelector('.reactor-switch-dock');

    if (mode === 'profile') {
      authStage.classList.remove('is-register');
      authLoginForm.classList.add('hidden');
      authRegisterForm.classList.add('hidden');
      authProfilePane.classList.remove('hidden');
      reactorModeBadge.textContent = 'TRẠNG THÁI: ĐÃ ĐỊNH DANH';
      switchDock?.classList.add('hidden');
      const cur = getCurrentUser();
      if (cur) renderProfilePane(cur);
      return;
    }

    switchDock?.classList.remove('hidden');
    authProfilePane.classList.add('hidden');
    authIsRegister = mode === 'register';
    authStage.classList.toggle('is-register', authIsRegister);
    authLoginForm.classList.toggle('hidden', authIsRegister);
    authRegisterForm.classList.toggle('hidden', !authIsRegister);

    if (authIsRegister) {
      reactorModeBadge.textContent = 'CHẾ ĐỘ: ĐÚC THẺ MỚI';
      authSwitchCaption.textContent = 'Đã sở hữu thẻ định danh phòng Lab?';
      authFlipModeBtn.innerHTML = '<span>← QUAY VỀ MỞ KHÓA TRẠM (ĐĂNG NHẬP)</span><i>⇄</i>';
    } else {
      reactorModeBadge.textContent = 'CHẾ ĐỘ: MỞ KHÓA TRẠM';
      authSwitchCaption.textContent = 'Chưa có thẻ định danh trong hệ thống?';
      authFlipModeBtn.innerHTML = '<span>KHỞI TẠO ĐỊNH DANH MỚI (ĐĂNG KÝ) →</span><i>⇄</i>';
    }
  }

  function syncSubjectHubUser(): void {
    const cur = getCurrentUser();
    if (!cur) {
      if (subjectHubElChip) {
        subjectHubElChip.textContent = 'KHÁCH';
        subjectHubElChip.style.background = 'linear-gradient(135deg, #ffd43b, #ff3b6b)';
      }
      if (subjectHubUserName) {
        subjectHubUserName.textContent = 'Khách (Chỉ xem)';
      }
      if (subjectHubProfileBtn) subjectHubProfileBtn.classList.add('hidden');
      if (subjectHubLogoutBtn) subjectHubLogoutBtn.textContent = 'Đăng nhập';
      if (workspaceProfileBtn) workspaceProfileBtn.textContent = 'Đăng nhập';
      return;
    }
    const id = cur.identity || selectedIdentity;
    if (subjectHubElChip) {
      subjectHubElChip.textContent = `${id.z} ${id.sym}`;
      subjectHubElChip.style.background = `linear-gradient(135deg, ${id.c1}, ${id.c2})`;
    }
    if (subjectHubUserName) {
      subjectHubUserName.textContent = cur.name;
    }
    if (subjectHubProfileBtn) subjectHubProfileBtn.classList.remove('hidden');
    if (subjectHubLogoutBtn) subjectHubLogoutBtn.textContent = 'Đăng xuất';
    if (workspaceProfileBtn) workspaceProfileBtn.textContent = 'Hồ sơ';
  }

  function closeSubjectMenu(): void {
    if (!subjectMenu) return;
    subjectMenu.classList.add('hidden');
    document.body.classList.remove('subject-menu-open');
    syncMobilePortraitGate();
  }

  function closeSubjectWorkspace(): void {
    if (!subjectWorkspace) return;
    subjectWorkspace.classList.add('hidden');
    document.body.classList.remove('subject-workspace-open');
    syncMobilePortraitGate();
  }

  function openSubjectMenu(): void {
    if (!subjectMenu) return;
    syncSubjectHubUser();
    closeSubjectWorkspace();
    subjectMenu.classList.remove('hidden');
    subjectMenu.scrollTop = 0;
    document.body.classList.add('subject-menu-open');
    syncMobilePortraitGate();
  }

  function openSubjectWorkspace(subject: 'math' | 'physics'): void {
    if (!subjectWorkspace) return;
    closeSubjectMenu();
    subjectWorkspace.dataset.subject = subject;
    const isMath = subject === 'math';
    if (workspaceSubjectTitle) workspaceSubjectTitle.textContent = isMath ? 'Toán Học' : 'Vật Lý';

    if (mathWorkspaceHost) mathWorkspaceHost.classList.toggle('hidden', !isMath);
    if (physicsWorkspaceHost) physicsWorkspaceHost.classList.toggle('hidden', isMath);

    subjectWorkspace.classList.remove('hidden');
    subjectWorkspace.scrollTop = 0;
    document.body.classList.add('subject-workspace-open');
    syncMobilePortraitGate();
  }

  function selectSubject(subject: 'math' | 'physics' | 'chemistry'): void {
    try { sessionStorage.setItem('pt_active_subject', subject); } catch { /* ignore */ }
    if (subject === 'chemistry') {
      closeSubjectMenu();
      closeSubjectWorkspace();
      return;
    }
    openSubjectWorkspace(subject);
  }

  function openAuthPortal(): void {
    if (!authPortal) return;
    const cur = getCurrentUser();
    setAuthViewMode(cur ? 'profile' : 'login');
    authPortal.classList.remove('hidden');
    authPortal.scrollTop = 0;
    document.body.classList.add('auth-portal-open');
    syncMobilePortraitGate();
  }

  function closeAuthPortal(): void {
    if (!authPortal) return;
    authPortal.classList.add('hidden');
    document.body.classList.remove('auth-portal-open');
    try { sessionStorage.setItem('pt_auth_skipped', '1'); } catch { /* ignore */ }
    syncMobilePortraitGate();
  }

  // ==================== EVENT LISTENERS ====================
  document.querySelectorAll<HTMLElement>('.mode-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      const modeNames: Record<string, string> = {
        category: '🎨 Chế Độ Phân Loại RGB',
        temperature: '🌡️ Chế Độ Trạng Thái Nhiệt Độ',
        electronegativity: '⚡ Bản Đồ Độ Âm Điện',
        rgbwave: '🌈 Hiệu Ứng Sóng RGB'
      };
      const nextMode = tab.dataset.mode || 'category';
      if (!requireMemberAccess(modeNames[nextMode] || '🎨 Chế Độ Hiển Thị Bảng Tuần Hoàn')) return;
      document.querySelectorAll('.mode-tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      currentMode = nextMode;
      updateGridVisuals();
    }, { signal });
  });

  const blockGuestSearch = (e: Event) => {
    if (!getCurrentUser()) {
      e.preventDefault();
      searchInput.blur();
      searchInput.value = '';
      requireMemberAccess('🔍 Tìm Kiếm Nguyên Tố');
    }
  };
  searchInput.addEventListener('pointerdown', blockGuestSearch, { signal });
  searchInput.addEventListener('focus', blockGuestSearch, { signal });
  searchInput.addEventListener('input', () => {
    if (!requireMemberAccess('🔍 Tìm Kiếm Nguyên Tố')) {
      searchInput.value = '';
      searchInput.blur();
      return;
    }
    searchQuery = searchInput.value;
    clearSearchBtn.classList.toggle('hidden', !searchQuery);
    updateGridVisuals();
  }, { signal });

  clearSearchBtn.addEventListener('click', () => {
    if (!requireMemberAccess('🔍 Tìm Kiếm Nguyên Tố')) return;
    searchInput.value = '';
    searchQuery = '';
    clearSearchBtn.classList.add('hidden');
    updateGridVisuals();
    searchInput.focus();
  }, { signal });

  const blockGuestTempSlider = (e: Event) => {
    if (!getCurrentUser()) {
      e.preventDefault();
      tempSlider.value = String(currentTemp);
      requireMemberAccess('🌡️ Thanh Trượt Nhiệt Độ Động');
    }
  };
  tempSlider.addEventListener('pointerdown', blockGuestTempSlider, { signal });
  tempSlider.addEventListener('input', () => {
    if (!requireMemberAccess('🌡️ Thanh Trượt Nhiệt Độ Động')) {
      tempSlider.value = String(currentTemp);
      return;
    }
    currentTemp = Number(tempSlider.value);
    tempDisplay.textContent = formatTemp(currentTemp);
    document.querySelectorAll<HTMLElement>('.temp-presets button').forEach(b => {
      b.classList.toggle('active-preset', Number(b.dataset.temp) === currentTemp);
    });
    updateGridVisuals();
  }, { signal });

  document.querySelectorAll<HTMLElement>('.temp-presets button').forEach(btn => {
    btn.addEventListener('click', () => {
      if (!requireMemberAccess('🌡️ Chọn Nhanh Mốc Nhiệt Độ')) return;
      currentTemp = Number(btn.dataset.temp);
      tempSlider.value = String(currentTemp);
      tempDisplay.textContent = formatTemp(currentTemp);
      document.querySelectorAll('.temp-presets button').forEach(b => b.classList.remove('active-preset'));
      btn.classList.add('active-preset');
      updateGridVisuals();
    }, { signal });
  });

  compareModeBtn.addEventListener('click', () => {
    if (!requireMemberAccess('⚖️ So Sánh 2 Nguyên Tố')) return;
    compareMode = !compareMode;
    if (!compareMode) compareList = [];
    updateCompareTray();
  }, { signal });

  exitCompareBtn.addEventListener('click', () => {
    compareMode = false;
    compareList = [];
    updateCompareTray();
  }, { signal });

  openCompareModalBtn.addEventListener('click', openCompareModal, { signal });
  closeCompareModalBtn.addEventListener('click', () => compareModal.classList.add('hidden'), { signal });
  compareModal.addEventListener('click', (e) => {
    if (e.target === compareModal) compareModal.classList.add('hidden');
  }, { signal });

  closeDetailBtn.addEventListener('click', closeElementModal, { signal });
  elementModal.addEventListener('click', (e) => {
    if (e.target === elementModal) closeElementModal();
  }, { signal });
  prevElementBtn.addEventListener('click', () => openElementModal(activeElementIndex - 1), { signal });
  nextElementBtn.addEventListener('click', () => openElementModal(activeElementIndex + 1), { signal });

  toggleOrbitBtn.addEventListener('click', () => {
    bohrPaused = !bohrPaused;
    toggleOrbitBtn.textContent = bohrPaused ? '▶ Tiếp tục' : '⏸ Tạm dừng';
  }, { signal });

  quizModeBtn.addEventListener('click', () => {
    if (!requireMemberAccess('⚡ Trắc Nghiệm Bảng Tuần Hoàn')) return;
    quizModal.classList.remove('hidden');
    generateQuizQuestion();
  }, { signal });
  closeQuizBtn.addEventListener('click', () => quizModal.classList.add('hidden'), { signal });
  quizModal.addEventListener('click', (e) => {
    if (e.target === quizModal) quizModal.classList.add('hidden');
  }, { signal });
  nextQuizBtn.addEventListener('click', generateQuizQuestion, { signal });

  document.querySelectorAll<HTMLElement>('.state-chip').forEach(chip => {
    const stateKey = (['solid', 'liquid', 'gas', 'unknown'] as const).find(k => chip.classList.contains(k));
    if (!stateKey) return;
    chip.title = 'Bấm để lọc nguyên tố theo trạng thái này';
    chip.addEventListener('click', () => {
      if (!requireMemberAccess(`🧪 Lọc Trạng Thái Vật Chất (${STATE_LABELS[stateKey]})`)) return;
      activeState = activeState === stateKey ? null : stateKey;
      document.querySelectorAll('.state-chip').forEach(c => c.classList.toggle('active', Boolean(activeState && c.classList.contains(activeState))));
      updateGridVisuals();
    }, { signal });
  });

  // Equation modal listeners
  eqModeBtn.addEventListener('click', () => {
    if (!requireMemberAccess('⚗️ Lập & Cân Bằng Phương Trình')) return;
    eqModal.classList.remove('hidden');
    runBalance();
  }, { signal });
  closeEqBtn.addEventListener('click', () => eqModal.classList.add('hidden'), { signal });
  eqModal.addEventListener('click', (e) => { if (e.target === eqModal) eqModal.classList.add('hidden'); }, { signal });
  eqSolveBtn.addEventListener('click', runBalance, { signal });
  eqInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') runBalance(); }, { signal });
  document.querySelectorAll<HTMLElement>('#eqSampleChips button').forEach(btn => {
    btn.addEventListener('click', () => {
      eqInput.value = btn.dataset.eq || '';
      runBalance();
    }, { signal });
  });
  document.querySelectorAll<HTMLElement>('.eq-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.eq-tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      const isBal = tab.dataset.eqtab === 'balance';
      (document.getElementById('eqBalancePane') as HTMLElement).classList.toggle('hidden', !isBal);
      (document.getElementById('eqBuildPane') as HTMLElement).classList.toggle('hidden', isBal);
      if (!isBal) runBuildEquation();
    }, { signal });
  });
  eqBuildBtn.addEventListener('click', () => runBuildEquation(), { signal });
  eqBuildInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') runBuildEquation(); }, { signal });
  document.querySelectorAll<HTMLElement>('#eqCountFilterBar button[data-rcount]').forEach(btn => {
    btn.addEventListener('click', () => {
      activeReactantCountFilter = btn.dataset.rcount || 'all';
      document.querySelectorAll('#eqCountFilterBar button[data-rcount]').forEach(b => b.classList.toggle('active', b === btn));
      renderSuggestionChips();
    }, { signal });
  });

  // Lab modal listeners
  document.querySelectorAll<HTMLElement>('.lab-count-btns button').forEach(btn => {
    btn.addEventListener('click', () => {
      setLabCount(Number(btn.dataset.labcount));
      analyzeLabPair();
    }, { signal });
  });
  labModeBtn.addEventListener('click', () => {
    if (!requireMemberAccess('🧪 Phòng Thí Nghiệm Ghép Chất')) return;
    labModal.classList.remove('hidden');
    analyzeLabPair();
  }, { signal });
  closeLabBtn.addEventListener('click', () => labModal.classList.add('hidden'), { signal });
  labModal.addEventListener('click', (e) => { if (e.target === labModal) labModal.classList.add('hidden'); }, { signal });
  labAnalyzeBtn.addEventListener('click', analyzeLabPair, { signal });

  // Molar calculator listeners
  molarCalcBtn.addEventListener('click', () => {
    if (!requireMemberAccess('🧮 Máy Tính Khối Lượng Mol (M)')) return;
    molarModal.classList.remove('hidden');
    calculateMolarMass();
  }, { signal });
  closeMolarBtn.addEventListener('click', () => molarModal.classList.add('hidden'), { signal });
  molarModal.addEventListener('click', (e) => { if (e.target === molarModal) molarModal.classList.add('hidden'); }, { signal });
  calcMolarBtn.addEventListener('click', calculateMolarMass, { signal });
  formulaInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') calculateMolarMass(); }, { signal });
  document.querySelectorAll<HTMLElement>('#molarQuickChips button').forEach(btn => {
    btn.addEventListener('click', () => {
      formulaInput.value = btn.dataset.f || '';
      calculateMolarMass();
    }, { signal });
  });

  // Trends modal listeners
  trendsCanvas.addEventListener('mousemove', (e) => {
    const rect = trendsCanvas.getBoundingClientRect();
    const scaleX = trendsCanvas.width / rect.width;
    const scaleY = trendsCanvas.height / rect.height;
    const mx = (e.clientX - rect.left) * scaleX;
    const my = (e.clientY - rect.top) * scaleY;

    let nearest: TrendPoint | null = null;
    let bestDist = 18;
    for (const pt of trendPoints) {
      const d = Math.hypot(pt.x - mx, pt.y - my);
      if (d < bestDist) {
        bestDist = d;
        nearest = pt;
      }
    }

    if (nearest) {
      trendsTooltip.classList.remove('hidden');
      trendsTooltip.innerHTML = `<b>${nearest.el.n}. ${nearest.el.s} (${nearest.el.vi})</b><br>${TREND_LABELS[activeTrendMetric]}: <span style="color:#00e5ff">${nearest.val}</span>`;
      trendsTooltip.style.left = `${Math.min(rect.width - 170, e.clientX - rect.left + 12)}px`;
      trendsTooltip.style.top = `${Math.max(8, e.clientY - rect.top - 42)}px`;
    } else {
      trendsTooltip.classList.add('hidden');
    }
  }, { signal });
  trendsCanvas.addEventListener('mouseleave', () => trendsTooltip.classList.add('hidden'), { signal });

  document.querySelectorAll<HTMLElement>('.trend-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.trend-tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      activeTrendMetric = (tab.dataset.metric as TrendMetric) || 'eneg';
      drawTrendsChart();
    }, { signal });
  });
  trendsBtn.addEventListener('click', () => {
    if (!requireMemberAccess('📈 Biểu Đồ Xu Hướng Tuần Hoàn')) return;
    trendsModal.classList.remove('hidden');
    drawTrendsChart();
  }, { signal });
  closeTrendsBtn.addEventListener('click', () => trendsModal.classList.add('hidden'), { signal });
  trendsModal.addEventListener('click', (e) => { if (e.target === trendsModal) trendsModal.classList.add('hidden'); }, { signal });

  // Background picker listeners
  bgBtn.addEventListener('click', () => {
    if (!requireMemberAccess('🖼️ Tùy Chỉnh Hình Nền & Hạt Lượng Tử')) return;
    bgModal.classList.remove('hidden');
  }, { signal });
  closeBgBtn.addEventListener('click', () => bgModal.classList.add('hidden'), { signal });
  bgModal.addEventListener('click', (e) => { if (e.target === bgModal) bgModal.classList.add('hidden'); }, { signal });
  document.querySelectorAll<HTMLElement>('.bg-preset-btn').forEach(btn => {
    btn.addEventListener('click', () => applyBackgroundChoice(btn.dataset.bg || 'cosmos'), { signal });
  });
  bgDimSlider.addEventListener('input', () => applyBgDim(Number(bgDimSlider.value)), { signal });
  bgUploadInput.addEventListener('change', (e) => {
    const input = e.target as HTMLInputElement;
    const file = input.files && input.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        applyBackgroundChoice('custom', reader.result);
      }
    };
    reader.readAsDataURL(file);
  }, { signal });
  bgParticlesToggle.addEventListener('change', () => {
    setParticlesEnabled(bgParticlesToggle.checked);
  }, { signal });

  // Auth portal listeners
  if (userAuthBtn) userAuthBtn.addEventListener('click', openAuthPortal, { signal });
  if (authSkipBtn) {
    authSkipBtn.addEventListener('click', () => {
      closeAuthPortal();
      openSubjectMenu();
    }, { signal });
  }
  if (authFlipModeBtn) {
    authFlipModeBtn.addEventListener('click', () => {
      setAuthViewMode(authIsRegister ? 'login' : 'register');
      playElementTone(authIsRegister ? 54 : 79);
    }, { signal });
  }

  document.querySelectorAll<HTMLElement>('#authIdentityGrid .id-el-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      applyIdentityTheme({
        z: btn.dataset.z || '79',
        sym: btn.dataset.sym || 'Au',
        title: btn.dataset.title || 'Vàng Hoàng Kim',
        ec: btn.dataset.ec || '[Xe] 4f¹⁴ 5d¹⁰ 6s¹',
        c1: btn.dataset.c1 || '#ffd43b',
        c2: btn.dataset.c2 || '#ff3b6b',
        c3: btn.dataset.c3 || '#00e5ff'
      }, true);
      playElementTone(Number(btn.dataset.z || '79'));
    }, { signal });
  });

  document.querySelectorAll<HTMLElement>('.pw-eye-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const targetId = btn.dataset.target;
      const inp = targetId ? (document.getElementById(targetId) as HTMLInputElement | null) : null;
      if (!inp) return;
      inp.type = inp.type === 'password' ? 'text' : 'password';
    }, { signal });
  });

  if (regPassword && bondEnergyLabel && bondSegments) {
    regPassword.addEventListener('input', () => {
      const val = regPassword.value;
      let score = 0;
      if (val.length >= 4) score++;
      if (val.length >= 8) score++;
      if (/[A-Z]/.test(val) && /\d/.test(val)) score++;
      if (/[^A-Za-z0-9]/.test(val) || val.length >= 12) score++;

      const tiers = [
        { txt: 'Chưa nạp electron (0 kJ/mol)', col: 'rgba(255,255,255,0.1)' },
        { txt: 'Liên kết Van der Waals (~8 kJ/mol — Yếu)', col: '#ff3b6b' },
        { txt: 'Liên kết Hiđro (~28 kJ/mol — Khá)', col: '#ffd43b' },
        { txt: 'Liên kết Cộng hóa trị C=C (~614 kJ/mol — Bền)', col: '#00e5ff' },
        { txt: 'Liên kết Ba N≡N (~945 kJ/mol — Siêu bền!)', col: '#38e89e' }
      ];
      const tier = tiers[score];
      bondEnergyLabel.textContent = tier.txt;
      bondEnergyLabel.style.color = score === 0 ? 'var(--text-secondary)' : tier.col;

      const segs = bondSegments.querySelectorAll<HTMLElement>('span');
      const segColors = ['#ff3b6b', '#ffd43b', '#00e5ff', '#38e89e'];
      segs.forEach((seg, idx) => {
        if (idx < score) {
          seg.style.background = segColors[idx];
          seg.style.boxShadow = `0 0 10px ${segColors[idx]}`;
        } else {
          seg.style.background = 'rgba(255,255,255,0.1)';
          seg.style.boxShadow = 'none';
        }
      });
    }, { signal });
  }

  if (authDemoLoginBtn && loginFeedback) {
    authDemoLoginBtn.addEventListener('click', () => {
      const users = getStoredUsers();
      const demo = users[0];
      (document.getElementById('loginIdentity') as HTMLInputElement).value = demo.email;
      (document.getElementById('loginPassword') as HTMLInputElement).value = demo.pw;
      loginFeedback.innerHTML = `<span style="color:#00e5ff">⚡ Đã nạp thẻ mẫu (${escapeHtml(demo.name)}) — bấm Kích hoạt hoặc nhấn Enter!</span>`;
    }, { signal });
  }

  if (authLoginForm && loginFeedback) {
    authLoginForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const idVal = (document.getElementById('loginIdentity') as HTMLInputElement).value.trim().toLowerCase();
      const pwVal = (document.getElementById('loginPassword') as HTMLInputElement).value;
      const users = getStoredUsers();
      const matched = users.find(u =>
        (u.email.toLowerCase() === idVal || u.name.toLowerCase() === idVal) && u.pw === pwVal
      );

      if (!matched) {
        loginFeedback.innerHTML = '<span style="color:#ff3b6b">⚠ Mã khóa hoặc định danh không khớp! (Mẹo: bấm "⚡ Nạp thẻ mẫu" hoặc tạo thẻ mới).</span>';
        return;
      }

      const updatedUser: StoredUser = { ...matched, identity: { ...selectedIdentity } };
      const uIdx = users.findIndex(u => u.email.toLowerCase() === matched.email.toLowerCase());
      if (uIdx >= 0) { users[uIdx] = updatedUser; saveStoredUsers(users); }
      setCurrentUser(updatedUser);
      loginFeedback.innerHTML = `<span style="color:#38e89e">✓ Đã mở khóa lõi ${escapeHtml(selectedIdentity.sym)}! Chào mừng ${escapeHtml(updatedUser.name)}...</span>`;
      playElementTone(Number(selectedIdentity.z));
      window.setTimeout(() => {
        closeAuthPortal();
        openSubjectMenu();
      }, 420);
    }, { signal });
  }

  if (authRegisterForm && regFeedback) {
    authRegisterForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = (document.getElementById('regName') as HTMLInputElement).value.trim();
      const email = (document.getElementById('regEmail') as HTMLInputElement).value.trim();
      const pw = (document.getElementById('regPassword') as HTMLInputElement).value;
      const confirm = (document.getElementById('regConfirm') as HTMLInputElement).value;

      if (pw.length < 4) {
        regFeedback.innerHTML = '<span style="color:#ff3b6b">⚠ Mã khóa phân tử cần tối thiểu 4 ký tự để giữ liên kết bền!</span>';
        return;
      }
      if (pw !== confirm) {
        regFeedback.innerHTML = '<span style="color:#ff3b6b">⚠ Mã đối chiếu chưa khớp với mã khóa mới!</span>';
        return;
      }

      const users = getStoredUsers();
      if (users.some(u => u.email.toLowerCase() === email.toLowerCase())) {
        regFeedback.innerHTML = '<span style="color:#ffd43b">⚠ Email trạm này đã được đăng ký — hãy chuyển sang Mở khóa trạm!</span>';
        return;
      }

      const newUser: StoredUser = { name, email, pw, identity: { ...selectedIdentity } };
      users.push(newUser);
      saveStoredUsers(users);
      setCurrentUser(newUser);
      regFeedback.innerHTML = `<span style="color:#38e89e">✓ Đúc thẻ thành công [${escapeHtml(selectedIdentity.z)} ${escapeHtml(selectedIdentity.sym)}] ${escapeHtml(name)}! Đang mở menu môn học...</span>`;
      playElementTone(Number(selectedIdentity.z));
      window.setTimeout(() => {
        closeAuthPortal();
        openSubjectMenu();
      }, 480);
    }, { signal });
  }

  const profContinueBtn = document.getElementById('profContinueBtn');
  const profLogoutBtn = document.getElementById('profLogoutBtn');
  if (profContinueBtn) {
    profContinueBtn.addEventListener('click', () => {
      closeAuthPortal();
      openSubjectMenu();
    }, { signal });
  }
  const performLogout = () => {
    try { sessionStorage.removeItem('pt_active_subject'); } catch { /* ignore */ }
    closeSubjectMenu();
    closeSubjectWorkspace();
    setCurrentUser(null);
    openAuthPortal();
    setAuthViewMode('login');
  };
  if (profLogoutBtn) {
    profLogoutBtn.addEventListener('click', performLogout, { signal });
  }

  // Subject Hub & Workspace listeners
  if (subjectMenuBtn) {
    subjectMenuBtn.addEventListener('click', () => {
      openSubjectMenu();
    }, { signal });
  }
  if (subjectHubProfileBtn) {
    subjectHubProfileBtn.addEventListener('click', openAuthPortal, { signal });
  }
  if (subjectHubLogoutBtn) {
    subjectHubLogoutBtn.addEventListener('click', () => {
      if (!getCurrentUser()) {
        openAuthPortal();
        setAuthViewMode('login');
        return;
      }
      performLogout();
    }, { signal });
  }
  document.querySelectorAll<HTMLButtonElement>('#subjectMenu .subject-card[data-subject]').forEach(card => {
    card.addEventListener('click', () => {
      const subj = card.dataset.subject as 'math' | 'physics' | 'chemistry' | undefined;
      if (!subj) return;
      if (getCurrentUser()) {
        playElementTone(subj === 'math' ? 26 : subj === 'physics' ? 47 : 79);
      }
      selectSubject(subj);
    }, { signal });
  });
  if (workspaceBackToMenuBtn) workspaceBackToMenuBtn.addEventListener('click', openSubjectMenu, { signal });
  if (workspaceReturnHubBtn) workspaceReturnHubBtn.addEventListener('click', openSubjectMenu, { signal });
  if (workspaceToChemBtn) workspaceToChemBtn.addEventListener('click', () => selectSubject('chemistry'), { signal });
  if (workspaceOpenChemBtn) workspaceOpenChemBtn.addEventListener('click', () => selectSubject('chemistry'), { signal });
  if (workspaceProfileBtn) workspaceProfileBtn.addEventListener('click', openAuthPortal, { signal });

  // Bridge custom guest-lock & login events from React Math/Physics workspaces
  window.addEventListener('pt-guest-lock', (ev) => {
    const customEv = ev as CustomEvent<{ featureLabel?: string }>;
    requireMemberAccess(customEv.detail?.featureLabel || '🔒 Tính năng thành viên');
  }, { signal });
  window.addEventListener('pt-open-login', () => {
    openAuthPortal();
    setAuthViewMode('login');
  }, { signal });

  // Guest restriction modal listeners
  const closeGuestLockModal = () => {
    if (guestLockModal) guestLockModal.classList.add('hidden');
  };
  if (closeGuestLockBtn) closeGuestLockBtn.addEventListener('click', closeGuestLockModal, { signal });
  if (guestLockDismissBtn) guestLockDismissBtn.addEventListener('click', closeGuestLockModal, { signal });
  if (guestLockModal) {
    guestLockModal.addEventListener('click', (e) => {
      if (e.target === guestLockModal) closeGuestLockModal();
    }, { signal });
  }
  if (guestBannerLoginBtn) {
    guestBannerLoginBtn.addEventListener('click', () => {
      openAuthPortal();
      setAuthViewMode('login');
    }, { signal });
  }
  if (guestLockLoginBtn) {
    guestLockLoginBtn.addEventListener('click', () => {
      closeGuestLockModal();
      closeElementModal();
      openAuthPortal();
      setAuthViewMode('login');
    }, { signal });
  }
  if (guestLockRegisterBtn) {
    guestLockRegisterBtn.addEventListener('click', () => {
      closeGuestLockModal();
      closeElementModal();
      openAuthPortal();
      setAuthViewMode('register');
    }, { signal });
  }

  // Global keyboard shortcuts
  document.addEventListener('keydown', (e) => {
    if (guestLockModal && !guestLockModal.classList.contains('hidden') && e.key === 'Escape') {
      closeGuestLockModal();
      return;
    }
    if (authPortal && !authPortal.classList.contains('hidden') && e.key === 'Escape') {
      closeAuthPortal();
      return;
    }
    if (!elementModal.classList.contains('hidden')) {
      if (e.key === 'Escape') closeElementModal();
      if (e.key === 'ArrowLeft') openElementModal(activeElementIndex - 1);
      if (e.key === 'ArrowRight') openElementModal(activeElementIndex + 1);
    } else if (!compareModal.classList.contains('hidden') && e.key === 'Escape') {
      compareModal.classList.add('hidden');
    } else if (!quizModal.classList.contains('hidden') && e.key === 'Escape') {
      quizModal.classList.add('hidden');
    } else if (!labModal.classList.contains('hidden') && e.key === 'Escape') {
      labModal.classList.add('hidden');
    } else if (!molarModal.classList.contains('hidden') && e.key === 'Escape') {
      molarModal.classList.add('hidden');
    } else if (!trendsModal.classList.contains('hidden') && e.key === 'Escape') {
      trendsModal.classList.add('hidden');
    } else if (!bgModal.classList.contains('hidden') && e.key === 'Escape') {
      bgModal.classList.add('hidden');
    } else if (!eqModal.classList.contains('hidden') && e.key === 'Escape') {
      eqModal.classList.add('hidden');
    }
  }, { signal });

  // ==================== MOBILE ORIENTATION LOCK & LANDSCAPE HELPER ====================
  function syncMobilePortraitGate(): void {
    if (!rotateGate) return;
    // Allow portrait vertical autosize inside Math, Physics, Subject Hub, and Auth Portal
    const supportsPortraitAutosize =
      document.body.classList.contains('subject-workspace-open') ||
      document.body.classList.contains('subject-menu-open') ||
      document.body.classList.contains('auth-portal-open');
    if (supportsPortraitAutosize) {
      rotateGate.classList.remove('enforce-portrait');
      return;
    }
    const ua = (typeof navigator !== 'undefined' && navigator.userAgent) || '';
    const isMobileDevice = /Android|iPhone|iPad|iPod|Mobile/i.test(ua) ||
      (typeof navigator !== 'undefined' && navigator.maxTouchPoints > 1 && Math.min(window.screen.width, window.screen.height) <= 920);
    if (!isMobileDevice) {
      rotateGate.classList.remove('enforce-portrait');
      return;
    }
    const orientType = (typeof screen !== 'undefined' && screen.orientation && screen.orientation.type) || '';
    const isPortrait = orientType
      ? orientType.startsWith('portrait')
      : window.innerHeight > window.innerWidth;
    rotateGate.classList.toggle('enforce-portrait', isPortrait);
  }

  window.addEventListener('resize', syncMobilePortraitGate, { signal });
  window.addEventListener('orientationchange', syncMobilePortraitGate, { signal });
  if (typeof screen !== 'undefined' && screen.orientation && typeof screen.orientation.addEventListener === 'function') {
    screen.orientation.addEventListener('change', syncMobilePortraitGate, { signal });
  }
  syncMobilePortraitGate();

  if (forceLandscapeBtn) {
    forceLandscapeBtn.addEventListener('click', async () => {
      try {
        const doc = document as WebkitDocument;
        const docEl = document.documentElement as WebkitHTMLElement;
        if (!doc.fullscreenElement && !doc.webkitFullscreenElement) {
          if (docEl.requestFullscreen) await docEl.requestFullscreen();
          else if (docEl.webkitRequestFullscreen) await docEl.webkitRequestFullscreen();
        }
        const orient = screen.orientation as ScreenOrientation & { lock?: (o: 'landscape') => Promise<void> };
        if (orient && typeof orient.lock === 'function') {
          await orient.lock('landscape');
        } else {
          throw new Error('orientation_lock_unsupported');
        }
      } catch {
        const stepsEl = document.querySelector('.rotate-steps');
        if (stepsEl) {
          stepsEl.innerHTML = '<span style="color:#ffd43b">📱 Trình duyệt này (như Safari iOS) không cho tự khóa xoay bằng nút — bạn hãy <b>tắt Khóa hướng dọc</b> ở Trung tâm điều khiển rồi quay ngang máy 90° nhé!</span>';
        }
      }
    }, { signal });
  }

  // ==================== INITIALIZATION ====================
  try {
    const savedMode = localStorage.getItem('pt_bg_mode') || 'cosmos';
    const savedCustom = localStorage.getItem('pt_bg_custom');
    const savedDim = Number(localStorage.getItem('pt_bg_dim') || '20');
    bgDimSlider.value = String(savedDim);
    applyBgDim(savedDim);
    applyBackgroundChoice(savedMode, savedCustom);
  } catch { /* ignore */ }

  populateBuildPresets();
  populateLabSelects();
  renderCategoryLegend();
  buildPeriodicGrid();
  syncNavAuthBadge();

  try {
    const activeUser = getCurrentUser();
    if (!activeUser) {
      if (sessionStorage.getItem('pt_auth_skipped') !== '1') {
        openAuthPortal();
      }
    } else {
      const savedSubject = sessionStorage.getItem('pt_active_subject');
      if (savedSubject === 'math' || savedSubject === 'physics') {
        openSubjectWorkspace(savedSubject);
      } else if (savedSubject !== 'chemistry') {
        openSubjectMenu();
      }
    }
  } catch { /* ignore */ }

  return () => {
    ac.abort();
    document.body.classList.remove('auth-portal-open', 'subject-menu-open', 'subject-workspace-open');
    stopBohrAnimation();
    particlesRunning = false;
    if (particlesRafId !== null) {
      cancelAnimationFrame(particlesRafId);
      particlesRafId = null;
    }
    if (audioCtx) {
      void audioCtx.close().catch(() => {});
      audioCtx = null;
    }
  };
}
