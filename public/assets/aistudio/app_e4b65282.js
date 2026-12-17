(() => {
  const elements = window.ELEMENTS_DATA || [];
  const catMeta = window.CATEGORY_META || {};

  const STATE_LABELS = {
    solid: 'Rắn',
    liquid: 'Lỏng',
    gas: 'Khí',
    unknown: 'Chưa rõ'
  };

  const STATE_COLORS = {
    solid: '#38e89e',
    liquid: '#00e5ff',
    gas: '#ff3b6b',
    unknown: '#8d99ae'
  };

  const SHELL_NAMES = ['K', 'L', 'M', 'N', 'O', 'P', 'Q'];

  // App state
  let currentMode = 'category'; // category | temperature | electronegativity | rgbwave
  let activeCategory = null;
  let activeState = null;
  let activePeriod = null;
  let searchQuery = '';
  let currentTemp = 298;
  let compareMode = false;
  let compareList = [];
  let activeElementIndex = 0;
  let highlightedShell = -1;

  // Bohr animation state
  let bohrAnimId = null;
  let bohrPaused = false;
  let bohrAngle = 0;
  let bohrElement = null;

  // Quiz state
  let quizScore = 0;
  let quizStreak = 0;
  let currentQuiz = null;

  // DOM refs
  const periodicGrid = document.getElementById('periodicGrid');
  const categoryLegend = document.getElementById('categoryLegend');
  const searchInput = document.getElementById('searchInput');
  const clearSearchBtn = document.getElementById('clearSearchBtn');
  const tempSlider = document.getElementById('tempSlider');
  const tempDisplay = document.getElementById('tempDisplay');
  const countSolid = document.getElementById('countSolid');
  const countLiquid = document.getElementById('countLiquid');
  const countGas = document.getElementById('countGas');
  const countUnknown = document.getElementById('countUnknown');

  const compareModeBtn = document.getElementById('compareModeBtn');
  const compareCountBadge = document.getElementById('compareCountBadge');
  const compareTray = document.getElementById('compareTray');
  const compareSlot1 = document.getElementById('compareSlot1');
  const compareSlot2 = document.getElementById('compareSlot2');
  const openCompareModalBtn = document.getElementById('openCompareModalBtn');
  const exitCompareBtn = document.getElementById('exitCompareBtn');

  const elementModal = document.getElementById('elementModal');
  const closeDetailBtn = document.getElementById('closeDetailBtn');
  const prevElementBtn = document.getElementById('prevElementBtn');
  const nextElementBtn = document.getElementById('nextElementBtn');
  const toggleOrbitBtn = document.getElementById('toggleOrbitBtn');
  const bohrCanvas = document.getElementById('bohrCanvas');
  const bohrCtx = bohrCanvas.getContext('2d');

  const compareModal = document.getElementById('compareModal');
  const closeCompareModalBtn = document.getElementById('closeCompareModalBtn');
  const compareContent = document.getElementById('compareContent');

  const quizModeBtn = document.getElementById('quizModeBtn');
  const quizModal = document.getElementById('quizModal');
  const closeQuizBtn = document.getElementById('closeQuizBtn');
  const quizScoreEl = document.getElementById('quizScore');
  const quizStreakEl = document.getElementById('quizStreak');
  const quizPrompt = document.getElementById('quizPrompt');
  const quizHint = document.getElementById('quizHint');
  const quizOptions = document.getElementById('quizOptions');
  const quizFeedback = document.getElementById('quizFeedback');
  const nextQuizBtn = document.getElementById('nextQuizBtn');

  function normalizeText(str) {
    return String(str || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd');
  }

  function getStateAtTemp(el, tempK) {
    if (el.mp === null || el.mp === undefined) return 'unknown';
    if (tempK < el.mp) return 'solid';
    if (el.bp === null || el.bp === undefined) return 'liquid';
    if (tempK < el.bp) return 'liquid';
    return 'gas';
  }

  function getElectronegativityColor(eneg) {
    if (eneg === null || eneg === undefined) return '#4b5563';
    const t = Math.max(0, Math.min(1, (eneg - 0.7) / (3.98 - 0.7)));
    const hue = Math.round(210 - t * 210); // Blue -> Cyan -> Green -> Yellow -> Red
    return `hsl(${hue}, 95%, 56%)`;
  }

  function getCardColor(el) {
    if (currentMode === 'temperature') {
      return STATE_COLORS[getStateAtTemp(el, currentTemp)];
    }
    if (currentMode === 'electronegativity') {
      return getElectronegativityColor(el.eneg);
    }
    return (catMeta[el.c] && catMeta[el.c].color) || '#00e5ff';
  }

  function formatTemp(k) {
    if (k === null || k === undefined) return 'Chưa rõ';
    const c = (k - 273.15).toFixed(1).replace(/\.0$/, '');
    if (k === 298) return `25 °C (Nhiệt độ thường)`;
    return `${c} °C (${k} K)`;
  }

  function renderCategoryLegend() {
    categoryLegend.innerHTML = '';
    const allPill = document.createElement('button');
    allPill.className = `cat-pill ${activeCategory === null ? 'active' : ''}`;
    allPill.style.setProperty('--cat-color', '#00e5ff');
    allPill.innerHTML = `<span class="dot"></span> Tất cả (118)`;
    allPill.addEventListener('click', () => {
      activeCategory = null;
      activePeriod = null;
      activeState = null;
      document.querySelectorAll('.state-chip').forEach(c => c.classList.remove('active'));
      renderCategoryLegend();
      updateGridVisuals();
    });
    categoryLegend.appendChild(allPill);

    if (activePeriod !== null) {
      const periodPill = document.createElement('button');
      periodPill.className = 'cat-pill active';
      periodPill.style.setProperty('--cat-color', '#ff3b6b');
      periodPill.innerHTML = `<span class="dot"></span> Tắt lọc: Chu kỳ ${activePeriod} ✕`;
      periodPill.title = 'Bấm để tắt lọc chu kỳ';
      periodPill.addEventListener('click', () => {
        activePeriod = null;
        renderCategoryLegend();
        updateGridVisuals();
      });
      categoryLegend.appendChild(periodPill);
    }

    Object.entries(catMeta).forEach(([key, meta]) => {
      const count = elements.filter(e => e.c === key).length;
      const pill = document.createElement('button');
      pill.className = `cat-pill ${activeCategory === key ? 'active' : ''}`;
      pill.style.setProperty('--cat-color', meta.color);
      pill.innerHTML = `<span class="dot"></span> ${meta.label} (${count})`;
      pill.addEventListener('click', () => {
        activeCategory = activeCategory === key ? null : key;
        renderCategoryLegend();
        updateGridVisuals();
      });
      categoryLegend.appendChild(pill);
    });
  }

  function buildPeriodicGrid() {
    periodicGrid.innerHTML = '';

    // Gap row between main table (row 7) and f-block (row 9 & 10)
    const gap = document.createElement('div');
    gap.className = 'f-block-gap';
    gap.style.gridRow = '8';
    periodicGrid.appendChild(gap);

    // Placeholders for 57-71 and 89-103
    const lanthMarker = document.createElement('div');
    lanthMarker.className = 'series-placeholder';
    lanthMarker.style.gridColumn = '3';
    lanthMarker.style.gridRow = '6';
    lanthMarker.style.borderColor = 'rgba(255, 79, 216, 0.45)';
    lanthMarker.innerHTML = `<span>57–71</span><small>Lanthanide</small>`;
    lanthMarker.addEventListener('click', () => {
      activeCategory = activeCategory === 'lanthanide' ? null : 'lanthanide';
      renderCategoryLegend();
      updateGridVisuals();
    });
    periodicGrid.appendChild(lanthMarker);

    const actMarker = document.createElement('div');
    actMarker.className = 'series-placeholder';
    actMarker.style.gridColumn = '3';
    actMarker.style.gridRow = '7';
    actMarker.style.borderColor = 'rgba(255, 94, 87, 0.45)';
    actMarker.innerHTML = `<span>89–103</span><small>Actinide</small>`;
    actMarker.addEventListener('click', () => {
      activeCategory = activeCategory === 'actinide' ? null : 'actinide';
      renderCategoryLegend();
      updateGridVisuals();
    });
    periodicGrid.appendChild(actMarker);

    elements.forEach((el, idx) => {
      const card = document.createElement('div');
      card.className = 'el-card';
      card.dataset.num = el.n;
      card.dataset.idx = idx;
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
      });

      card.addEventListener('click', () => {
        if (compareMode) {
          toggleCompareElement(el);
        } else {
          openElementModal(idx);
        }
      });

      periodicGrid.appendChild(card);
    });

    updateGridVisuals();
  }

  function updateGridVisuals() {
    const q = normalizeText(searchQuery.trim());
    const counts = { solid: 0, liquid: 0, gas: 0, unknown: 0 };

    periodicGrid.classList.toggle('rgb-wave-active', currentMode === 'rgbwave');

    const cards = periodicGrid.querySelectorAll('.el-card');
    cards.forEach((card) => {
      const idx = Number(card.dataset.idx);
      const el = elements[idx];
      const st = getStateAtTemp(el, currentTemp);
      counts[st]++;

      const color = getCardColor(el);
      card.style.setProperty('--el-color', color);

      const dot = card.querySelector('.el-state-dot');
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

    countSolid.textContent = counts.solid;
    countLiquid.textContent = counts.liquid;
    countGas.textContent = counts.gas;
    countUnknown.textContent = counts.unknown;
  }

  // Detail Modal & Bohr Visualizer
  function openElementModal(idx) {
    activeElementIndex = (idx + elements.length) % elements.length;
    const el = elements[activeElementIndex];
    const meta = catMeta[el.c] || { label: el.c, color: '#00e5ff' };
    const st = getStateAtTemp(el, currentTemp);

    document.getElementById('modalIndexBadge').textContent = `#${el.n} / ${elements.length}`;
    const heroTile = document.getElementById('modalHeroTile');
    heroTile.style.setProperty('--hero-color', meta.color);

    document.getElementById('modalNumber').textContent = el.n;
    document.getElementById('modalStateBadge').textContent = STATE_LABELS[st];
    document.getElementById('modalStateBadge').style.color = STATE_COLORS[st];
    document.getElementById('modalSymbol').textContent = el.s;
    document.getElementById('modalTitle').textContent = el.vi;
    document.getElementById('modalEnName').textContent = el.en;
    document.getElementById('modalMass').textContent = `${el.m} u`;

    const banner = document.getElementById('modalCategoryBanner');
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

    document.getElementById('modalSummary').textContent = el.desc;

    const getBlock = (elObj) => {
      if (elObj.p === 9 || elObj.p === 10) return 'f-block';
      if (elObj.g <= 2 || elObj.n === 2) return 's-block';
      if (elObj.g >= 13) return 'p-block';
      return 'd-block';
    };

    const elPeriodNum = el.p > 7 ? (el.p === 9 ? 6 : 7) : el.p;
    const props = [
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

    const grid = document.getElementById('modalPropsGrid');
    grid.innerHTML = props.map((p, i) => `
      <div class="prop-item ${p.action ? 'clickable' : ''}" data-pidx="${i}">
        <div class="prop-label">${p.label}</div>
        <div class="prop-val">${p.val}</div>
        ${p.hint ? `<div class="prop-hint">↗ ${p.hint}</div>` : ''}
      </div>
    `).join('');

    grid.querySelectorAll('.prop-item.clickable').forEach(item => {
      item.addEventListener('click', () => {
        const prop = props[Number(item.dataset.pidx)];
        if (!prop || !prop.action) return;
        if (prop.action === 'period') {
          activePeriod = activePeriod === elPeriodNum ? null : elPeriodNum;
          renderCategoryLegend();
          updateGridVisuals();
          closeElementModal();
        } else if (prop.action.startsWith('trend:')) {
          const metric = prop.action.split(':')[1];
          closeElementModal();
          activeTrendMetric = metric;
          document.querySelectorAll('.trend-tab').forEach(t => t.classList.toggle('active', t.dataset.metric === metric));
          trendsModal.classList.remove('hidden');
          drawTrendsChart();
        } else if (prop.action === 'setTemp' && el.bp) {
          currentTemp = Math.min(6000, Math.round(el.bp));
          tempSlider.value = String(currentTemp);
          tempDisplay.textContent = formatTemp(currentTemp);
          currentMode = 'temperature';
          document.querySelectorAll('.mode-tab').forEach(t => t.classList.toggle('active', t.dataset.mode === 'temperature'));
          updateGridVisuals();
          closeElementModal();
        } else if (prop.action === 'wiki') {
          const url = `https://en.wikipedia.org/wiki/${encodeURIComponent(el.en)}`;
          window.open(url, '_blank', 'noopener,noreferrer');
        }
      });
    });

    highlightedShell = -1;
    const shellHintText = document.getElementById('shellHintText');
    if (shellHintText) shellHintText.textContent = 'Bấm vào từng lớp (K, L, M...) để làm nổi bật quỹ đạo';

    const shellsList = document.getElementById('shellsList');
    shellsList.innerHTML = el.shells.map((cnt, i) => `
      <span class="shell-chip" data-shell="${i}">${SHELL_NAMES[i] || `L${i + 1}`}: ${cnt}</span>
    `).join('');
    shellsList.querySelectorAll('.shell-chip').forEach(chip => {
      chip.addEventListener('click', () => {
        const sIdx = Number(chip.dataset.shell);
        highlightedShell = highlightedShell === sIdx ? -1 : sIdx;
        shellsList.querySelectorAll('.shell-chip').forEach(c => c.classList.toggle('active', Number(c.dataset.shell) === highlightedShell));
        if (shellHintText) {
          shellHintText.textContent = highlightedShell >= 0
            ? `Đang làm nổi bật lớp ${SHELL_NAMES[sIdx] || sIdx + 1} (lớp thứ ${sIdx + 1}) gồm ${el.shells[sIdx]} electron`
            : 'Bấm vào từng lớp (K, L, M...) để làm nổi bật quỹ đạo';
        }
      });
    });

    document.getElementById('modalCompareBtn').onclick = () => {
      compareMode = true;
      toggleCompareElement(el);
      closeElementModal();
    };
    document.getElementById('modalLabBtn').onclick = () => {
      closeElementModal();
      labSelectA.value = String(el.n);
      labModal.classList.remove('hidden');
      analyzeLabPair();
    };
    document.getElementById('modalReactionBtn').onclick = () => {
      closeElementModal();
      openReactionForElement(el);
    };

    elementModal.classList.remove('hidden');
    playElementTone(el.n);
    startBohrAnimation(el, meta.color);
  }

  function closeElementModal() {
    elementModal.classList.add('hidden');
    stopBohrAnimation();
  }

  function startBohrAnimation(el, color) {
    stopBohrAnimation();
    bohrElement = { el, color };
    bohrPaused = false;
    toggleOrbitBtn.textContent = '⏸ Tạm dừng';

    function draw() {
      const w = bohrCanvas.width;
      const h = bohrCanvas.height;
      const cx = w / 2;
      const cy = h / 2;
      bohrCtx.clearRect(0, 0, w, h);

      const shells = el.shells || [1];
      const maxR = Math.min(cx, cy) - 14;
      const minR = 26;
      const step = shells.length > 1 ? (maxR - minR) / (shells.length - 1) : 0;

      // Nucleus glow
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

      // Orbit rings & electrons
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

  function stopBohrAnimation() {
    if (bohrAnimId !== null) {
      cancelAnimationFrame(bohrAnimId);
      bohrAnimId = null;
    }
  }

  // Compare Mode
  function updateCompareTray() {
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

  function toggleCompareElement(el) {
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

  function openCompareModal() {
    if (compareList.length !== 2) return;
    const [a, b] = compareList;
    const colA = (catMeta[a.c] && catMeta[a.c].color) || '#00e5ff';
    const colB = (catMeta[b.c] && catMeta[b.c].color) || '#ff3b6b';

    const rows = [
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

  // Quiz Mode
  function generateQuizQuestion() {
    nextQuizBtn.classList.add('hidden');
    quizFeedback.textContent = '';

    const target = elements[Math.floor(Math.random() * elements.length)];
    const type = Math.floor(Math.random() * 3); // 0: symbol->name, 1: num->symbol, 2: name->category

    let prompt = '';
    let hint = '';
    let correctText = '';
    const distractors = new Set();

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
      btn.addEventListener('click', () => handleQuizAnswer(btn, opt));
      quizOptions.appendChild(btn);
    });
  }

  function handleQuizAnswer(btn, chosen) {
    const allBtns = quizOptions.querySelectorAll('.quiz-opt');
    allBtns.forEach(b => {
      b.disabled = true;
      if (b.textContent === currentQuiz.correctText) b.classList.add('correct');
    });

    if (chosen === currentQuiz.correctText) {
      quizScore += 10;
      quizStreak += 1;
      quizFeedback.innerHTML = `<span style="color:#38e89e">✓ Chính xác! ${currentQuiz.target.desc}</span>`;
    } else {
      btn.classList.add('wrong');
      quizStreak = 0;
      quizFeedback.innerHTML = `<span style="color:#ff3b6b">✕ Sai rồi! Đáp án đúng là: <b>${currentQuiz.correctText}</b></span>`;
    }

    quizScoreEl.textContent = quizScore;
    quizStreakEl.textContent = quizStreak;
    nextQuizBtn.classList.remove('hidden');
  }

  // Event Listeners
  document.querySelectorAll('.mode-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.mode-tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      currentMode = tab.dataset.mode;
      updateGridVisuals();
    });
  });

  searchInput.addEventListener('input', () => {
    searchQuery = searchInput.value;
    clearSearchBtn.classList.toggle('hidden', !searchQuery);
    updateGridVisuals();
  });

  clearSearchBtn.addEventListener('click', () => {
    searchInput.value = '';
    searchQuery = '';
    clearSearchBtn.classList.add('hidden');
    updateGridVisuals();
    searchInput.focus();
  });

  tempSlider.addEventListener('input', () => {
    currentTemp = Number(tempSlider.value);
    tempDisplay.textContent = formatTemp(currentTemp);
    document.querySelectorAll('.temp-presets button').forEach(b => {
      b.classList.toggle('active-preset', Number(b.dataset.temp) === currentTemp);
    });
    updateGridVisuals();
  });

  document.querySelectorAll('.temp-presets button').forEach(btn => {
    btn.addEventListener('click', () => {
      currentTemp = Number(btn.dataset.temp);
      tempSlider.value = currentTemp;
      tempDisplay.textContent = formatTemp(currentTemp);
      document.querySelectorAll('.temp-presets button').forEach(b => b.classList.remove('active-preset'));
      btn.classList.add('active-preset');
      updateGridVisuals();
    });
  });

  compareModeBtn.addEventListener('click', () => {
    compareMode = !compareMode;
    if (!compareMode) compareList = [];
    updateCompareTray();
  });

  exitCompareBtn.addEventListener('click', () => {
    compareMode = false;
    compareList = [];
    updateCompareTray();
  });

  openCompareModalBtn.addEventListener('click', openCompareModal);
  closeCompareModalBtn.addEventListener('click', () => compareModal.classList.add('hidden'));
  compareModal.addEventListener('click', (e) => {
    if (e.target === compareModal) compareModal.classList.add('hidden');
  });

  closeDetailBtn.addEventListener('click', closeElementModal);
  elementModal.addEventListener('click', (e) => {
    if (e.target === elementModal) closeElementModal();
  });
  prevElementBtn.addEventListener('click', () => openElementModal(activeElementIndex - 1));
  nextElementBtn.addEventListener('click', () => openElementModal(activeElementIndex + 1));

  toggleOrbitBtn.addEventListener('click', () => {
    bohrPaused = !bohrPaused;
    toggleOrbitBtn.textContent = bohrPaused ? '▶ Tiếp tục' : '⏸ Tạm dừng';
  });

  quizModeBtn.addEventListener('click', () => {
    quizModal.classList.remove('hidden');
    generateQuizQuestion();
  });
  closeQuizBtn.addEventListener('click', () => quizModal.classList.add('hidden'));
  quizModal.addEventListener('click', (e) => {
    if (e.target === quizModal) quizModal.classList.add('hidden');
  });
  nextQuizBtn.addEventListener('click', generateQuizQuestion);

  document.addEventListener('keydown', (e) => {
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
  });

  // State chip filtering
  document.querySelectorAll('.state-chip').forEach(chip => {
    const stateKey = ['solid', 'liquid', 'gas', 'unknown'].find(k => chip.classList.contains(k));
    if (!stateKey) return;
    chip.title = 'Bấm để lọc nguyên tố theo trạng thái này';
    chip.addEventListener('click', () => {
      activeState = activeState === stateKey ? null : stateKey;
      document.querySelectorAll('.state-chip').forEach(c => c.classList.toggle('active', activeState && c.classList.contains(activeState)));
      updateGridVisuals();
    });
  });

  // ==================== EQUATION BALANCER & BUILDER ====================
  const eqModeBtn = document.getElementById('eqModeBtn');
  const eqModal = document.getElementById('eqModal');
  const closeEqBtn = document.getElementById('closeEqBtn');
  const eqInput = document.getElementById('eqInput');
  const eqSolveBtn = document.getElementById('eqSolveBtn');
  const eqResult = document.getElementById('eqResult');
  const eqBuildInput = document.getElementById('eqBuildInput');
  const eqBuildBtn = document.getElementById('eqBuildBtn');
  const eqBuildPresets = document.getElementById('eqBuildPresets');
  const eqBuildResult = document.getElementById('eqBuildResult');

  const SUB_MAP = { '0':'₀','1':'₁','2':'₂','3':'₃','4':'₄','5':'₅','6':'₆','7':'₇','8':'₈','9':'₉' };
  const formatChemSub = (f) => f.replace(/(\d+)/g, m => m.split('').map(c => SUB_MAP[c] || c).join(''));

  const gcdBig = (a, b) => {
    a = a < 0n ? -a : a;
    b = b < 0n ? -b : b;
    while (b !== 0n) { const t = a % b; a = b; b = t; }
    return a === 0n ? 1n : a;
  };
  const lcmBig = (a, b) => (a === 0n || b === 0n) ? 0n : (a * b) / gcdBig(a, b);
  const mkFrac = (n, d = 1n) => {
    if (d < 0n) { n = -n; d = -d; }
    const g = gcdBig(n, d);
    return { n: n / g, d: d / g };
  };
  const subFrac = (a, b) => mkFrac(a.n * b.d - b.n * a.d, a.d * b.d);
  const mulFrac = (a, b) => mkFrac(a.n * b.n, a.d * b.d);
  const divFrac = (a, b) => mkFrac(a.n * b.d, a.d * b.n);

  const UNI_SUB_TO_ASCII = { '₀':'0','₁':'1','₂':'2','₃':'3','₄':'4','₅':'5','₆':'6','₇':'7','₈':'8','₉':'9' };
  function normalizeChemString(str) {
    return String(str || '')
      .replace(/[₀-₉]/g, ch => UNI_SUB_TO_ASCII[ch] || ch)
      .replace(/[↑↓]/g, '')
      .replace(/\((?:dd|r|l|k|s|aq|g|đặc|loãng|t°|xt)\)/gi, '')
      .replace(/[.。,;]+$/g, '')
      .trim();
  }

  function stripLeadingCoeff(token) {
    let t = normalizeChemString(token).replace(/\s+/g, '');
    t = t.replace(/^(?:\d+\/\d+|\d+(?:\.\d+)?)(?=[A-Za-z(\[])/, '');
    return t;
  }

  function solveBalance(rawEq) {
    const cleanedEq = normalizeChemString(rawEq).replace(/→|⇌|<=>|=/g, '->').trim();
    const parts = cleanedEq.split('->');
    if (parts.length !== 2) throw new Error('Phương trình phải có đúng 1 dấu mũi tên "->" hoặc "=".');

    const parseSide = (s) => s.split('+').map(x => canonicalizeFormula(stripLeadingCoeff(x))).filter(Boolean);
    let left = parseSide(parts[0]);
    let right = parseSide(parts[1]);
    if (!left.length || !right.length) throw new Error('Thiếu chất tham gia hoặc sản phẩm.');

    // Cross-side smart disambiguation for ambiguous 2-letter symbols (e.g. Co vs CO, Hf vs HF, Cs2 vs CS2)
    const getSideEls = (list) => {
      const s = new Set();
      list.forEach(sp => Object.keys(parseFormula(sp)).forEach(k => s.add(k)));
      return s;
    };
    let lEls = getSideEls(left);
    let rEls = getSideEls(right);

    const fixAmbiguousToken = (list, ownEls, otherEls) => list.map(sp => {
      if (sp === 'Co' && !otherEls.has('Co') && (otherEls.has('C') || ownEls.has('C'))) return 'CO';
      if (sp === 'Hf' && !otherEls.has('Hf') && otherEls.has('F')) return 'HF';
      if (sp === 'Cs2' && !otherEls.has('Cs') && otherEls.has('C') && otherEls.has('S')) return 'CS2';
      return sp;
    });
    left = fixAmbiguousToken(left, lEls, rEls);
    right = fixAmbiguousToken(right, rEls, lEls);
    lEls = getSideEls(left);
    rEls = getSideEls(right);

    const onlyLeft = [...lEls].filter(x => !rEls.has(x));
    const onlyRight = [...rEls].filter(x => !lEls.has(x));
    if (onlyLeft.length || onlyRight.length) {
      const details = [];
      if (onlyLeft.length) details.push(`vế trái có <b>${onlyLeft.join(', ')}</b> nhưng vế phải chưa có`);
      if (onlyRight.length) details.push(`vế phải có <b>${onlyRight.join(', ')}</b> nhưng vế trái chưa có`);
      throw new Error(`Lệch nguyên tố giữa 2 vế (${details.join('; ')}). Hãy kiểm tra lại công thức viết hoa/thường!`);
    }

    const species = [...left, ...right];
    const parsedList = species.map(sp => parseFormula(sp));
    const elSet = new Set();
    parsedList.forEach(map => Object.keys(map).forEach(k => elSet.add(k)));
    const elList = [...elSet];

    const rows = elList.length;
    const cols = species.length;
    const mat = Array.from({ length: rows }, (_, r) =>
      Array.from({ length: cols }, (_, c) => {
        const cnt = BigInt(parsedList[c][elList[r]] || 0);
        return mkFrac(c < left.length ? cnt : -cnt, 1n);
      })
    );

    // RREF over Q
    let pivotRow = 0;
    const pivotCols = [];
    for (let col = 0; col < cols && pivotRow < rows; col++) {
      let sel = -1;
      for (let r = pivotRow; r < rows; r++) {
        if (mat[r][col].n !== 0n) { sel = r; break; }
      }
      if (sel === -1) continue;
      [mat[pivotRow], mat[sel]] = [mat[sel], mat[pivotRow]];
      const piv = mat[pivotRow][col];
      for (let c = col; c < cols; c++) mat[pivotRow][c] = divFrac(mat[pivotRow][c], piv);
      for (let r = 0; r < rows; r++) {
        if (r !== pivotRow && mat[r][col].n !== 0n) {
          const factor = mat[r][col];
          for (let c = col; c < cols; c++) mat[r][c] = subFrac(mat[r][c], mulFrac(factor, mat[pivotRow][c]));
        }
      }
      pivotCols.push(col);
      pivotRow++;
    }

    const freeCols = [];
    for (let c = 0; c < cols; c++) if (!pivotCols.includes(c)) freeCols.push(c);
    if (freeCols.length !== 1) {
      throw new Error('Không thể cân bằng duy nhất (kiểm tra lại công thức hoặc các chất 2 vế).');
    }

    const freeC = freeCols[0];
    const vec = Array(cols).fill(null).map(() => mkFrac(0n, 1n));
    vec[freeC] = mkFrac(1n, 1n);
    pivotCols.forEach((pCol, rIdx) => {
      vec[pCol] = mkFrac(-mat[rIdx][freeC].n, mat[rIdx][freeC].d);
    });

    let commonDen = 1n;
    vec.forEach(f => { commonDen = lcmBig(commonDen, f.d); });
    let ints = vec.map(f => (f.n * commonDen) / f.d);
    if (ints.every(v => v < 0n)) ints = ints.map(v => -v);
    if (ints.some(v => v <= 0n)) throw new Error('Hệ số cân bằng không hợp lệ (có chất bị triệt tiêu hoặc sai chiều).');

    let g = ints[0];
    ints.forEach(v => { g = gcdBig(g, v); });
    const coeffs = ints.map(v => Number(v / g));

    return { left, right, coeffs, parsedList, elList };
  }

  function renderBalancedHtml(res, extraNoteHtml = '') {
    const { left, right, coeffs, parsedList, elList } = res;
    const fmtTerm = (sp, c) => `${c > 1 ? `<span class="eq-coeff">${c}</span>` : ''}${formatChemSub(sp)}`;
    const leftStr = left.map((sp, i) => fmtTerm(sp, coeffs[i])).join(' + ');
    const rightStr = right.map((sp, i) => fmtTerm(sp, coeffs[left.length + i])).join(' + ');

    const atomChecks = elList.map(sym => {
      let lSum = 0;
      left.forEach((_, i) => { lSum += (parsedList[i][sym] || 0) * coeffs[i]; });
      let rSum = 0;
      right.forEach((_, i) => { rSum += (parsedList[left.length + i][sym] || 0) * coeffs[left.length + i]; });
      return `<span class="eq-atom-pill">${sym}: ${lSum} = ${rSum} ✓</span>`;
    }).join('');

    const rxType = left.length >= 2 && right.length === 1
      ? 'Phản ứng hóa hợp (nhiều chất gộp thành 1 chất)'
      : left.length === 1 && right.length >= 2
        ? 'Phản ứng phân hủy (1 chất tách thành nhiều chất)'
        : left.some(s => s === 'O2') && right.some(s => s === 'CO2')
          ? 'Phản ứng đốt cháy (tỏa nhiệt mạnh)'
          : 'Phản ứng trao đổi / thế / oxi hóa - khử';

    const readSentence = `Cần <b>${left.map((s, i) => `${coeffs[i]} ${formatChemSub(s)}`).join('</b> + <b>')}</b> để tạo ra <b>${right.map((s, i) => `${coeffs[left.length + i]} ${formatChemSub(s)}`).join('</b> và <b>')}</b>.`;

    return `
      <div class="eq-balanced-box">${leftStr} <span style="color:#00e5ff">→</span> ${rightStr}</div>
      <div class="eq-notes-box">
        <div>📌 <b>Loại phản ứng:</b> ${rxType}</div>
        <div>💡 <b>Đọc hiểu trực quan:</b> ${readSentence}</div>
        <div>⚖️ <b>Bảo toàn nguyên tố (Trái = Phải):</b>
          <div class="eq-atom-grid">${atomChecks}</div>
        </div>
        ${extraNoteHtml}
      </div>
    `;
  }

  // Automatic Phenomenon & Condition Analyzer for ANY 1, 2, 3, 4+ reactant equation
  const GAS_NOTES = {
    'H2': 'sủi bọt khí không màu H₂ ↑ (cháy được với ngọn lửa xanh nhạt)',
    'O2': 'giải phóng khí không màu O₂ ↑ (làm bùng cháy tàn đóm đỏ)',
    'CO2': 'sủi bọt khí không màu CO₂ ↑ (làm đục nước vôi trong)',
    'SO2': 'thoát ra khí SO₂ ↑ không màu, mùi hắc đặc trưng',
    'H2S': 'thoát ra khí H₂S ↑ không màu, mùi trứng thối',
    'NH3': 'giải phóng khí NH₃ ↑ mùi khai, làm xanh quỳ tím ẩm',
    'NO': 'thoát ra khí NO ↑ không màu, hóa nâu đỏ ngay trong không khí',
    'NO2': 'thoát ra khí NO₂ ↑ màu nâu đỏ, mùi gắt',
    'Cl2': 'thoát ra khí Cl₂ ↑ màu vàng lục, mùi hắc',
    'CO': 'sinh ra khí CO ↑ không màu, không mùi',
    'SiF4': 'thoát ra khí SiF₄ ↑ tạo khói trắng trong không khí ẩm'
  };

  const PRECIP_NOTES = {
    'AgCl': 'xuất hiện kết tủa trắng AgCl ↓ (hóa xám đen ngoài ánh sáng)',
    'AgBr': 'xuất hiện kết tủa vàng nhạt AgBr ↓',
    'AgI': 'xuất hiện kết tủa vàng đậm AgI ↓',
    'Ag3PO4': 'xuất hiện kết tủa màu vàng Ag₃PO₄ ↓',
    'PbI2': 'xuất hiện kết tủa vàng óng ánh PbI₂ ↓',
    'BaSO4': 'xuất hiện kết tủa trắng bền BaSO₄ ↓ (không tan trong axit)',
    'PbSO4': 'xuất hiện kết tủa trắng PbSO₄ ↓',
    'CaCO3': 'xuất hiện kết tủa trắng CaCO₃ ↓',
    'BaCO3': 'xuất hiện kết tủa trắng BaCO₃ ↓',
    'SrCO3': 'xuất hiện kết tủa trắng SrCO₃ ↓',
    'MgCO3': 'xuất hiện kết tủa trắng MgCO₃ ↓',
    'BaSO3': 'xuất hiện kết tủa trắng BaSO₃ ↓',
    'CaSO3': 'xuất hiện kết tủa trắng CaSO₃ ↓',
    'NaHCO3': 'tinh thể NaHCO₃ ↓ trắng ít tan tách ra khỏi dung dịch',
    'Cu(OH)2': 'xuất hiện kết tủa xanh lam Cu(OH)₂ ↓',
    'Fe(OH)3': 'xuất hiện kết tủa nâu đỏ Fe(OH)₃ ↓',
    'Fe(OH)2': 'xuất hiện kết tủa trắng xanh Fe(OH)₂ ↓ (dễ hóa nâu ngoài không khí)',
    'Al(OH)3': 'xuất hiện kết tủa keo trắng Al(OH)₃ ↓',
    'Zn(OH)2': 'xuất hiện kết tủa trắng Zn(OH)₂ ↓',
    'Mg(OH)2': 'xuất hiện kết tủa trắng Mg(OH)₂ ↓',
    'Cr(OH)3': 'xuất hiện kết tủa lục xám Cr(OH)₃ ↓',
    'MnO2': 'xuất hiện kết tủa đen nâu MnO₂ ↓',
    'CuS': 'xuất hiện kết tủa màu đen CuS ↓',
    'PbS': 'xuất hiện kết tủa màu đen PbS ↓',
    'Ag2S': 'tạo lớp kết tủa/màng xỉn màu đen Ag₂S ↓',
    'FeS': 'tạo chất rắn/kết tủa màu đen FeS ↓',
    'CuCl': 'xuất hiện kết tủa trắng CuCl ↓',
    'CuBr': 'xuất hiện kết tủa trắng nhạt CuBr ↓',
    'CuI': 'xuất hiện kết tủa trắng kem CuI ↓',
    'Ag2O': 'xuất hiện kết tủa màu nâu đen Ag₂O ↓ (do AgOH không bền phân hủy ngay)',
    'HgO': 'xuất hiện kết tủa màu vàng/đỏ HgO ↓ (do Hg(OH)₂ phân hủy ngay)',
    'H2SiO3': 'xuất hiện kết tủa dạng keo trắng axit silicic H₂SiO₃ ↓',
    'BaCrO4': 'xuất hiện kết tủa màu vàng tươi BaCrO₄ ↓',
    'PbCrO4': 'xuất hiện kết tủa màu vàng tươi PbCrO₄ ↓',
    'Ag2CrO4': 'xuất hiện kết tủa màu đỏ gạch Ag₂CrO₄ ↓',
    'ZnS': 'xuất hiện kết tủa màu trắng ZnS ↓',
    'CdS': 'xuất hiện kết tủa màu vàng tươi CdS ↓',
    'MnS': 'xuất hiện kết tủa màu hồng nhạt MnS ↓',
    'CaF2': 'xuất hiện kết tủa trắng CaF₂ ↓',
    'Cu2(OH)2CO3': 'hình thành lớp gỉ đồng màu xanh lục Cu₂(OH)₂CO₃',
    'Zn2(OH)2CO3': 'hình thành lớp màng cacbonat bazơ trắng xám Zn₂(OH)₂CO₃',
    'Pb2(OH)2CO3': 'hình thành lớp gỉ trắng chì cacbonat bazơ Pb₂(OH)₂CO₃'
  };

  function inferPhenomenonNote(left, right) {
    const lSet = new Set(left);
    const rSet = new Set(right);
    const obs = [];
    let cond = 'Nhiệt độ thường (hoặc đun nhẹ tùy nồng độ).';

    if (left.length === 1 && right.length >= 2) {
      cond = 'Đun nóng / nhiệt phân ở nhiệt độ cao (t°).';
    } else if (lSet.has('O2') && !lSet.has('H2O')) {
      cond = 'Đốt nóng / khơi mào bằng nhiệt độ (t°).';
    } else if (left.length >= 3 && lSet.has('H2O')) {
      cond = 'Tiến hành trong môi trường dung dịch / không khí ẩm ở nhiệt độ thường.';
    }

    if (lSet.has('KMnO4') && !rSet.has('KMnO4')) {
      if (rSet.has('K2MnO4')) obs.push('màu tím của KMnO₄ chuyển sang màu xanh lục của K₂MnO₄');
      else obs.push('màu tím hồng của dung dịch thuốc tím KMnO₄ nhạt dần rồi mất màu');
    }
    if (lSet.has('K2Cr2O7') && right.some(x => x.startsWith('Cr2(SO4)3') || x.startsWith('CrCl3'))) {
      obs.push('dung dịch chuyển từ màu da cam (Cr₂O₇²⁻) sang màu xanh lục (Cr³⁺)');
    }
    if (lSet.has('Br2') && !rSet.has('Br2')) {
      obs.push('màu nâu đỏ của Brom nhạt dần rồi mất màu');
    }
    if (!lSet.has('I2') && rSet.has('I2')) {
      obs.push('dung dịch xuất hiện màu nâu tím của I₂ (làm xanh tím hồ tinh bột)');
    }

    right.forEach(sp => {
      if (!lSet.has(sp)) {
        if (GAS_NOTES[sp]) obs.push(GAS_NOTES[sp]);
        if (PRECIP_NOTES[sp]) obs.push(PRECIP_NOTES[sp]);
        else if (/^[A-Z][a-z]?\(OH\)\d$/.test(sp) && !['NaOH','KOH','Ba(OH)2','Ca(OH)2'].includes(sp)) {
          obs.push(`xuất hiện kết tủa hiđroxit ${formatChemSub(sp)} ↓`);
        } else if (/^[A-Z][a-z]?CO3$/.test(sp) && !['Na2CO3','K2CO3'].includes(sp)) {
          obs.push(`xuất hiện kết tủa muối cacbonat ${formatChemSub(sp)} ↓ màu trắng`);
        }
      }
    });

    const isAq = left.some(x => ['H2O','HCl','H2SO4','HNO3','NaOH','KOH','NH3'].includes(x) || /SO4|NO3|Cl/.test(x));
    if (isAq) {
      if (!lSet.has('Cu') && rSet.has('Cu')) obs.push('kim loại đồng màu đỏ tách ra bám lên bề mặt');
      if (!lSet.has('Ag') && rSet.has('Ag')) obs.push('tinh thể bạc sáng lấp lánh tách ra');
      if (right.some(x => ['CuSO4','CuCl2','Cu(NO3)2'].includes(x)) && !left.some(x => /^Cu/.test(x) && x !== 'Cu' && x !== 'CuO')) {
        obs.push('dung dịch chuyển sang màu xanh lam đặc trưng của ion Cu²⁺');
      }
      if (right.some(x => ['FeCl3','Fe2(SO4)3','Fe(NO3)3'].includes(x)) && !left.some(x => ['FeCl3','Fe2(SO4)3'].includes(x))) {
        obs.push('tạo dung dịch muối sắt(III) màu vàng nâu');
      }
    }

    if (obs.length === 0) {
      if (lSet.has('O2') && rSet.has('CO2') && rSet.has('H2O')) {
        obs.push('chất tham gia cháy tỏa nhiều nhiệt, tạo khí CO₂ và hơi nước');
      } else if (right.length === 1) {
        obs.push(`các chất kết hợp trực tiếp tạo thành ${formatChemSub(right[0])}, phản ứng thường tỏa nhiệt`);
      } else {
        obs.push(`phản ứng chuyển hóa tạo thành ${right.map(formatChemSub).join(' và ')}`);
      }
    }

    return `📋 Điều kiện: ${cond} Hiện tượng: ${obs.map((s, i) => i === 0 ? s.charAt(0).toUpperCase() + s.slice(1) : s).join('; ')}.`;
  }

  function runBalance() {
    const val = eqInput.value.trim();
    // If user typed only reactants (no arrow) in Tab 1, smoothly build & balance it for them!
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
      const extraNote = `<div style="margin-top:4px; padding:10px; border-radius:10px; background:rgba(255,212,59,0.08); border:1px solid rgba(255,212,59,0.3); color:#fde68a;">🔬 <b>Hiện tượng &amp; Chú thích (${res.left.length} chất tham gia):</b> ${noteText}</div>`;
      eqResult.innerHTML = renderBalancedHtml(res, extraNote);
    } catch (err) {
      eqResult.innerHTML = `<span style="color:#ff3b6b">⚠ ${err.message}</span>`;
    }
  }

  const BUILD_REACTIONS = [
    // --- 2 chất tham gia ---
    { key: 'na+h2o', label: 'Na + H₂O', eq: 'Na + H2O -> NaOH + H2', note: '⚡ Điều kiện: Nhiệt độ thường. Hiện tượng: Natri nóng chảy chạy trên mặt nước, tỏa nhiệt mạnh, sủi bọt khí H₂ ↑ và tạo dung dịch kiềm NaOH.' },
    { key: 'fe+hcl', label: 'Fe + HCl', eq: 'Fe + HCl -> FeCl2 + H2', note: '🫧 Điều kiện: Nhiệt độ thường. Hiện tượng: Sắt tan dần, sủi bọt khí không màu H₂ ↑, dung dịch chuyển sang màu lục nhạt (Fe²⁺).' },
    { key: 'al+hcl', label: 'Al + HCl', eq: 'Al + HCl -> AlCl3 + H2', note: '🫧 Điều kiện: Nhiệt độ thường. Hiện tượng: Nhôm tan dần và phản ứng mạnh giải phóng khí hiđro H₂ ↑.' },
    { key: 'mg+hcl', label: 'Mg + HCl', eq: 'Mg + HCl -> MgCl2 + H2', note: '🫧 Điều kiện: Nhiệt độ thường. Hiện tượng: Magie tan nhanh, sủi bọt khí H₂ ↑ mạnh mẽ và tỏa nhiệt.' },
    { key: 'zn+hcl', label: 'Zn + HCl', eq: 'Zn + HCl -> ZnCl2 + H2', note: '🫧 Điều kiện: Nhiệt độ thường. Hiện tượng: Kẽm tan dần và giải phóng khí H₂ ↑.' },
    { key: 'fe+cuso4', label: 'Fe + CuSO₄', eq: 'Fe + CuSO4 -> FeSO4 + Cu', note: '🟠 Điều kiện: Dung dịch thường. Hiện tượng: Đinh sắt có lớp đồng đỏ bám ngoài, màu xanh lam của CuSO₄ nhạt dần.' },
    { key: 'zn+cuso4', label: 'Zn + CuSO₄', eq: 'Zn + CuSO4 -> ZnSO4 + Cu', note: '🟠 Điều kiện: Dung dịch thường. Hiện tượng: Kẽm đẩy đồng ra khỏi dung dịch muối tạo kim loại đồng màu đỏ.' },
    { key: 'cu+agno3', label: 'Cu + AgNO₃', eq: 'Cu + AgNO3 -> Cu(NO3)2 + Ag', note: '✨ Điều kiện: Dung dịch thường. Hiện tượng: Tinh thể bạc trắng lấp lánh bám trên dây đồng, dung dịch hóa xanh lam.' },
    { key: 'bacl2+h2so4', label: 'BaCl₂ + H₂SO₄', eq: 'BaCl2 + H2SO4 -> BaSO4 + HCl', note: '❄️ Điều kiện: Dung dịch thường. Hiện tượng: Xuất hiện ngay kết tủa trắng bền BaSO₄ ↓ không tan trong axit.' },
    { key: 'agno3+nacl', label: 'AgNO₃ + NaCl', eq: 'AgNO3 + NaCl -> AgCl + NaNO3', note: '❄️ Điều kiện: Dung dịch thường. Hiện tượng: Xuất hiện kết tủa trắng AgCl ↓ (hóa xám đen ngoài ánh sáng).' },
    { key: 'caco3+hcl', label: 'CaCO₃ + HCl', eq: 'CaCO3 + HCl -> CaCl2 + CO2 + H2O', note: '🫧 Điều kiện: Nhiệt độ thường. Hiện tượng: Đá vôi tan dần và sủi bọt khí CO₂ ↑ mạnh mẽ.' },
    { key: 'na2co3+hcl', label: 'Na₂CO₃ + HCl', eq: 'Na2CO3 + HCl -> NaCl + CO2 + H2O', note: '🫧 Điều kiện: Nhiệt độ thường. Hiện tượng: Sủi bọt khí CO₂ ↑ không màu làm đục nước vôi trong.' },
    { key: 'naoh+hcl', label: 'NaOH + HCl', eq: 'NaOH + HCl -> NaCl + H2O', note: '💧 Điều kiện: Nhiệt độ thường. Hiện tượng: Phản ứng trung hòa tỏa nhiệt nhẹ, tạo muối ăn NaCl và nước.' },
    { key: 'cao+h2o', label: 'CaO + H₂O', eq: 'CaO + H2O -> Ca(OH)2', note: '🔥 Điều kiện: Nhiệt độ thường. Hiện tượng: Phản ứng tôi vôi tỏa nhiệt rất lớn (có thể sôi nước), tạo Ca(OH)₂.' },
    { key: 'ca(oh)2+co2', label: 'Ca(OH)₂ + CO₂', eq: 'Ca(OH)2 + CO2 -> CaCO3 + H2O', note: '❄️ Điều kiện: Nhiệt độ thường. Hiện tượng: Nước vôi trong bị vẩn đục do tạo kết tủa trắng CaCO₃ ↓.' },
    { key: 'ch4+o2', label: 'CH₄ + O₂', eq: 'CH4 + O2 -> CO2 + H2O', note: '🔥 Điều kiện: Khơi mào lửa. Hiện tượng: Khí metan cháy với ngọn lửa xanh nhạt, tỏa nhiều nhiệt.' },
    { key: 'cu+hno3', label: 'Cu + HNO₃', eq: 'Cu + HNO3 -> Cu(NO3)2 + NO + H2O', note: '💨 Điều kiện: HNO₃ loãng. Hiện tượng: Đồng tan tạo dung dịch xanh lam và khí NO ↑ không màu hóa nâu ngoài không khí.' },
    { key: 'nh3+hcl', label: 'NH₃ + HCl', eq: 'NH3 + HCl -> NH4Cl', note: '☁️ Điều kiện: Nhiệt độ thường. Hiện tượng: Hai khí không màu gặp nhau tạo ngay "khói trắng" tinh thể NH₄Cl.' },
    { key: 'cuo+h2', label: 'CuO + H₂', eq: 'CuO + H2 -> Cu + H2O', note: '🟠 Điều kiện: Đun nóng (t°). Hiện tượng: Bột CuO màu đen chuyển dần sang kim loại đồng màu đỏ gạch, có hơi nước đọng.' },
    { key: 'kclo3', label: 'KClO₃ (t°)', eq: 'KClO3 -> KCl + O2', note: '🔥 Điều kiện: Đun nóng có xúc tác MnO₂. Hiện tượng: Kali clorat nóng chảy và giải phóng khí O₂ ↑ làm bùng cháy tàn đóm đỏ.' },

    // --- 3 chất tham gia ---
    { key: 'al+naoh+h2o', label: 'Al + NaOH + H₂O', eq: 'Al + NaOH + H2O -> NaAlO2 + H2', note: '🫧 Điều kiện: Nhiệt độ thường. Hiện tượng: Lá nhôm tan dần trong dung dịch kiềm, sủi bọt khí không màu H₂ ↑ mạnh và tỏa nhiệt.' },
    { key: 'zn+naoh+h2o', label: 'Zn + NaOH + H₂O', eq: 'Zn + NaOH + H2O -> Na2Zn(OH)4 + H2', note: '🫧 Điều kiện: Dung dịch kiềm. Hiện tượng: Kẽm (kim loại lưỡng tính) tan dần tạo phức tan natri tetrahiđroxozincat và sủi bọt khí H₂ ↑.' },
    { key: 'fe+o2+h2o', label: 'Fe + O₂ + H₂O', eq: 'Fe + O2 + H2O -> Fe(OH)3', note: '🟤 Điều kiện: Không khí ẩm. Hiện tượng: Sắt bị ăn mòn chậm tạo lớp gỉ sắt màu nâu đỏ xốp trên bề mặt.' },
    { key: 'fe(oh)2+o2+h2o', label: 'Fe(OH)₂ + O₂ + H₂O', eq: 'Fe(OH)2 + O2 + H2O -> Fe(OH)3', note: '🟤 Điều kiện: Để ngoài không khí. Hiện tượng: Kết tủa trắng xanh Fe(OH)₂ chuyển dần sang màu nâu đỏ của Fe(OH)₃ ↓.' },
    { key: 'cu+o2+hcl', label: 'Cu + O₂ + HCl', eq: 'Cu + O2 + HCl -> CuCl2 + H2O', note: '🔵 Điều kiện: Sục khí O₂ vào dung dịch HCl. Hiện tượng: Đồng vốn không tan trong HCl nhưng tan dần khi có O₂, dung dịch hóa xanh.' },
    { key: 'cu+nano3+h2so4', label: 'Cu + NaNO₃ + H₂SO₄', eq: 'Cu + NaNO3 + H2SO4 -> CuSO4 + NO + Na2SO4 + H2O', note: '💨 Điều kiện: Nhiệt độ thường. Hiện tượng: Tổ hợp H⁺ + NO₃⁻ hòa tan đồng tạo dung dịch xanh lam và khí NO ↑ hóa nâu ngoài không khí.' },
    { key: 'fecl3+nh3+h2o', label: 'FeCl₃ + NH₃ + H₂O', eq: 'FeCl3 + NH3 + H2O -> Fe(OH)3 + NH4Cl', note: '🟤 Điều kiện: Dung dịch thường. Hiện tượng: Xuất hiện ngay kết tủa nâu đỏ Fe(OH)₃ ↓ không tan trong NH₃ dư.' },
    { key: 'alcl3+nh3+h2o', label: 'AlCl₃ + NH₃ + H₂O', eq: 'AlCl3 + NH3 + H2O -> Al(OH)3 + NH4Cl', note: '❄️ Điều kiện: Dung dịch thường. Hiện tượng: Xuất hiện kết tủa keo trắng Al(OH)₃ ↓ bền, không bị hòa tan khi dư NH₃.' },
    { key: 'fecl3+na2co3+h2o', label: 'FeCl₃ + Na₂CO₃ + H₂O', eq: 'FeCl3 + Na2CO3 + H2O -> Fe(OH)3 + CO2 + NaCl', note: '🫧 Điều kiện: Dung dịch thường (thủy phân kép). Hiện tượng: Vừa xuất hiện kết tủa nâu đỏ Fe(OH)₃ ↓ vừa sủi bọt khí CO₂ ↑.' },
    { key: 'caco3+co2+h2o', label: 'CaCO₃ + CO₂ + H₂O', eq: 'CaCO3 + CO2 + H2O -> Ca(HCO3)2', note: '💧 Điều kiện: Sục dư CO₂. Hiện tượng: Kết tủa trắng đá vôi CaCO₃ tan dần tạo dung dịch trong suốt (cơ chế xâm thực núi đá vôi).' },
    { key: 'naalo2+co2+h2o', label: 'NaAlO₂ + CO₂ + H₂O', eq: 'NaAlO2 + CO2 + H2O -> Al(OH)3 + NaHCO3', note: '❄️ Điều kiện: Sục khí CO₂ vào dung dịch. Hiện tượng: Xuất hiện kết tủa keo trắng Al(OH)₃ ↓ không tan dù sục dư CO₂.' },
    { key: 'kmno4+feso4+h2so4', label: 'KMnO₄ + FeSO₄ + H₂SO₄', eq: 'KMnO4 + FeSO4 + H2SO4 -> Fe2(SO4)3 + K2SO4 + MnSO4 + H2O', note: '🟣 Điều kiện: Môi trường axit H₂SO₄ loãng. Hiện tượng: Màu tím hồng của thuốc tím KMnO₄ mất màu nhanh, chuyển sang vàng nhạt (Fe³⁺).' },
    { key: 'kmno4+na2so3+h2o', label: 'KMnO₄ + Na₂SO₃ + H₂O', eq: 'KMnO4 + Na2SO3 + H2O -> Na2SO4 + MnO2 + KOH', note: '🟤 Điều kiện: Môi trường trung tính. Hiện tượng: Dung dịch thuốc tím mất màu tím và xuất hiện kết tủa đen nâu MnO₂ ↓.' },
    { key: 'k2cr2o7+feso4+h2so4', label: 'K₂Cr₂O₇ + FeSO₄ + H₂SO₄', eq: 'K2Cr2O7 + FeSO4 + H2SO4 -> Fe2(SO4)3 + Cr2(SO4)3 + K2SO4 + H2O', note: '🟢 Điều kiện: Môi trường axit. Hiện tượng: Dung dịch chuyển rõ rệt từ màu da cam (Cr₂O₇²⁻) sang màu xanh lục sẫm (Cr³⁺).' },
    { key: 'so2+br2+h2o', label: 'SO₂ + Br₂ + H₂O', eq: 'SO2 + Br2 + H2O -> H2SO4 + HBr', note: '🧪 Điều kiện: Nhiệt độ thường. Hiện tượng: Khí SO₂ làm dung dịch nước Brom màu nâu đỏ nhạt dần rồi mất màu hoàn toàn.' },
    { key: 'au+hno3+hcl', label: 'Au + HNO₃ + HCl', eq: 'Au + HNO3 + HCl -> AuCl3 + NO + H2O', note: '👑 Điều kiện: Hỗn hợp Nước cường toan (1 HNO₃ : 3 HCl đặc). Hiện tượng: Vàng kim loại tan dần tạo dung dịch vàng tươi và khí NO ↑ hóa nâu.' },
    { key: 'pt+hno3+hcl', label: 'Pt + HNO₃ + HCl', eq: 'Pt + HNO3 + HCl -> PtCl4 + NO + H2O', note: '👑 Điều kiện: Nước cường toan đun nhẹ. Hiện tượng: Bạch kim (Pt) tan dần tạo dung dịch màu vàng cam và thoát khí NO ↑.' },
    { key: 'na+h2o+cuso4', label: 'Na + H₂O + CuSO₄', eq: 'Na + H2O + CuSO4 -> Cu(OH)2 + Na2SO4 + H2', note: '🔵 Điều kiện: Cho Na vào dung dịch CuSO₄. Hiện tượng: Na chạy trên mặt thoáng, sủi bọt khí H₂ ↑ mạnh, đồng thời xuất hiện kết tủa xanh lam Cu(OH)₂ ↓ (không đẩy ra Cu!).' },

    // --- 4 chất tham gia ---
    { key: 'nh3+co2+h2o+nacl', label: 'NH₃ + CO₂ + H₂O + NaCl', eq: 'NH3 + CO2 + H2O + NaCl -> NaHCO3 + NH4Cl', note: '❄️ Điều kiện: Quy trình Solvay (dung dịch NaCl bão hòa lạnh). Hiện tượng: Tinh thể baking soda NaHCO₃ ↓ màu trắng ít tan kết tinh tách ra.' },
    { key: 'cacl2+nh3+co2+h2o', label: 'CaCl₂ + NH₃ + CO₂ + H₂O', eq: 'CaCl2 + NH3 + CO2 + H2O -> CaCO3 + NH4Cl', note: '❄️ Điều kiện: Sục đồng thời NH₃ và CO₂ vào dung dịch CaCl₂. Hiện tượng: Xuất hiện ngay kết tủa trắng CaCO₃ ↓ (nếu chỉ sục CO₂ không có NH₃ thì không kết tủa).' },
    { key: 'bacl2+nh3+co2+h2o', label: 'BaCl₂ + NH₃ + CO₂ + H₂O', eq: 'BaCl2 + NH3 + CO2 + H2O -> BaCO3 + NH4Cl', note: '❄️ Điều kiện: Môi trường kiềm NH₃. Hiện tượng: Xuất hiện kết tủa trắng BaCO₃ ↓ làm đục dung dịch.' },
    { key: 'bacl2+nh3+so2+h2o', label: 'BaCl₂ + NH₃ + SO₂ + H₂O', eq: 'BaCl2 + NH3 + SO2 + H2O -> BaSO3 + NH4Cl', note: '❄️ Điều kiện: Sục SO₂ và NH₃ vào BaCl₂. Hiện tượng: Mùi hắc giảm dần và xuất hiện kết tủa trắng BaSO₃ ↓.' },
    { key: 'fecl2+o2+naoh+h2o', label: 'FeCl₂ + O₂ + NaOH + H₂O', eq: 'FeCl2 + O2 + NaOH + H2O -> Fe(OH)3 + NaCl', note: '🟤 Điều kiện: Nhỏ kiềm vào muối sắt(II) ngoài không khí. Hiện tượng: Kết tủa trắng xanh ban đầu lập tức bị O₂ oxi hóa thành kết tủa nâu đỏ Fe(OH)₃ ↓.' },
    { key: 'feso4+o2+naoh+h2o', label: 'FeSO₄ + O₂ + NaOH + H₂O', eq: 'FeSO4 + O2 + NaOH + H2O -> Fe(OH)3 + Na2SO4', note: '🟤 Điều kiện: Tiếp xúc không khí (O₂). Hiện tượng: Tạo kết tủa màu nâu đỏ đặc trưng của sắt(III) hiđroxit Fe(OH)₃ ↓.' },
    { key: 'cu+o2+co2+h2o', label: 'Cu + O₂ + CO₂ + H₂O', eq: 'Cu + O2 + CO2 + H2O -> Cu2(OH)2CO3', note: '🟢 Điều kiện: Không khí ẩm có CO₂ lâu ngày. Hiện tượng: Bề mặt đồ đồng đỏ dần phủ lớp gỉ đồng màu xanh lục (khoáng Malachite).' },
    { key: 'zn+o2+co2+h2o', label: 'Zn + O₂ + CO₂ + H₂O', eq: 'Zn + O2 + CO2 + H2O -> Zn2(OH)2CO3', note: '⚪ Điều kiện: Không khí ẩm. Hiện tượng: Bề mặt kẽm tạo lớp màng mỏng kẽm cacbonat bazơ màu trắng xám bảo vệ bên trong.' },
    { key: 'pb+o2+co2+h2o', label: 'Pb + O₂ + CO₂ + H₂O', eq: 'Pb + O2 + CO2 + H2O -> Pb2(OH)2CO3', note: '⚪ Điều kiện: Không khí ẩm. Hiện tượng: Chì kim loại bị xỉn màu, phủ lớp gỉ trắng chì cacbonat bazơ Pb₂(OH)₂CO₃.' },
    { key: 'cuso4+so2+nacl+h2o', label: 'CuSO₄ + SO₂ + NaCl + H₂O', eq: 'CuSO4 + SO2 + NaCl + H2O -> CuCl + Na2SO4 + H2SO4', note: '❄️ Điều kiện: Sục khí SO₂ vào dung dịch CuSO₄ + NaCl đun nhẹ. Hiện tượng: Màu xanh lam nhạt dần, xuất hiện kết tủa trắng CuCl ↓.' },
    { key: 'cuso4+so2+ki+h2o', label: 'CuSO₄ + SO₂ + KI + H₂O', eq: 'CuSO4 + SO2 + KI + H2O -> CuI + K2SO4 + H2SO4', note: '❄️ Điều kiện: Sục khí SO₂ vào dung dịch CuSO₄ + KI. Hiện tượng: Xuất hiện kết tủa màu trắng kem CuI ↓ bền.' },
    { key: 'au+o2+nacn+h2o', label: 'Au + O₂ + NaCN + H₂O', eq: 'Au + O2 + NaCN + H2O -> NaAu(CN)2 + NaOH', note: '👑 Điều kiện: Sục không khí (O₂) vào dung dịch NaCN (công nghệ tuyển vàng). Hiện tượng: Vàng tan dần tạo phức tan không màu Na[Au(CN)₂].' },
    { key: 'ag+o2+nacn+h2o', label: 'Ag + O₂ + NaCN + H₂O', eq: 'Ag + O2 + NaCN + H2O -> NaAg(CN)2 + NaOH', note: '✨ Điều kiện: Sục O₂ vào dung dịch NaCN. Hiện tượng: Bạc kim loại tan dần tạo dung dịch phức chất trong suốt.' },
    { key: 'cuso4+bacl2+nh3+h2o', label: 'CuSO₄ + BaCl₂ + NH₃ + H₂O', eq: 'CuSO4 + BaCl2 + NH3 + H2O -> Cu(OH)2 + BaSO4 + NH4Cl', note: '🔵❄️ Điều kiện: Trộn dung dịch ở nhiệt độ thường. Hiện tượng: Tạo kết tủa kép gồm BaSO₄ ↓ trắng và Cu(OH)₂ ↓ xanh lam.' },
    { key: 'fe2(so4)3+bacl2+nh3+h2o', label: 'Fe₂(SO₄)₃ + BaCl₂ + NH₃ + H₂O', eq: 'Fe2(SO4)3 + BaCl2 + NH3 + H2O -> Fe(OH)3 + BaSO4 + NH4Cl', note: '🟤❄️ Điều kiện: Dung dịch thường. Hiện tượng: Xuất hiện đồng thời kết tủa nâu đỏ Fe(OH)₃ ↓ và kết tủa trắng BaSO₄ ↓.' },
    { key: 'al2(so4)3+bacl2+nh3+h2o', label: 'Al₂(SO₄)₃ + BaCl₂ + NH₃ + H₂O', eq: 'Al2(SO4)3 + BaCl2 + NH3 + H2O -> Al(OH)3 + BaSO4 + NH4Cl', note: '❄️ Điều kiện: Dung dịch thường. Hiện tượng: Xuất hiện hỗn hợp kết tủa trắng dày gồm keo Al(OH)₃ ↓ và BaSO₄ ↓.' }
  ];

  let activeReactantCountFilter = 'all';
  let currentSuggestionPool = BUILD_REACTIONS;
  let isElementFilteredPool = false;

  function getReactantCount(rx) {
    return rx.eq.split('->')[0].split('+').length;
  }

  function renderSuggestionChips() {
    const filtered = activeReactantCountFilter === 'all'
      ? currentSuggestionPool
      : currentSuggestionPool.filter(r => String(getReactantCount(r)) === activeReactantCountFilter);

    const html = filtered.map((r, idx) => {
      const cnt = getReactantCount(r);
      return `<button data-pidx="${idx}"><span class="rcount-tag">${cnt}</span>${r.label}</button>`;
    }).join('');

    const resetHtml = isElementFilteredPool
      ? `<button id="resetAllRxPresets" style="border-color:rgba(255,255,255,0.25)">↺ Tất cả gợi ý chung</button>`
      : '';

    eqBuildPresets.innerHTML = (html || `<span style="font-size:0.8rem; color:var(--text-muted);">Không có gợi ý ở mức ${activeReactantCountFilter} chất cho bộ lọc này.</span>`) + resetHtml;

    eqBuildPresets.querySelectorAll('button[data-pidx]').forEach(btn => {
      btn.addEventListener('click', () => {
        const rx = filtered[Number(btn.dataset.pidx)];
        if (rx) {
          eqBuildInput.value = rx.eq.split('->')[0].trim();
          runBuildEquation(rx);
        }
      });
    });

    const resetBtn = document.getElementById('resetAllRxPresets');
    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        populateBuildPresets();
      });
    }
  }

  function populateBuildPresets() {
    currentSuggestionPool = BUILD_REACTIONS;
    isElementFilteredPool = false;
    renderSuggestionChips();
  }

  document.querySelectorAll('#eqCountFilterBar button[data-rcount]').forEach(btn => {
    btn.addEventListener('click', () => {
      activeReactantCountFilter = btn.dataset.rcount;
      document.querySelectorAll('#eqCountFilterBar button[data-rcount]').forEach(b => b.classList.toggle('active', b === btn));
      renderSuggestionChips();
    });
  });

  // Rule-based Multi-Reactant Predictor for arbitrary 1, 2, 3, 4 reactants typed manually
  const SYM_BY_LOW = new Map(elements.map(e => [e.s.toLowerCase(), e.s]));
  const VALID_SYMS = new Set(elements.map(e => e.s));

  function hasOnlyValidElementSymbols(formula) {
    const tokens = formula.match(/[A-Z][a-z]*/g);
    if (!tokens || !tokens.length) return false;
    return tokens.every(t => VALID_SYMS.has(t));
  }

  function canonicalizeFormula(token) {
    let s = stripLeadingCoeff(token);
    if (!s) return s;

    // Disambiguate common polyatomic/gas typos that collide with rare/2-letter element symbols:
    // Co2 -> CO2, ...Co3 -> ...CO3, No -> NO, No2 -> NO2, ...No3 -> ...NO3, ...Po4 -> ...PO4, Nh3 -> NH3, Nh4 -> NH4, ...Cn -> ...CN
    s = s
      .replace(/^Co2$/i, 'CO2')
      .replace(/^No$/i, 'NO')
      .replace(/^No2$/i, 'NO2')
      .replace(/^Nh3$/i, 'NH3')
      .replace(/Nh4/g, 'NH4')
      .replace(/Co3/g, 'CO3')
      .replace(/No3/g, 'NO3')
      .replace(/(?<=^[A-Z][a-z]?\d*|\()No2/g, 'NO2')
      .replace(/Po4/g, 'PO4')
      .replace(/(?<=^[A-Z][a-z]?\d*|\()Cn(?=\)|$|\d)/g, 'CN');

    // If casing already yields 100% valid element symbols (e.g. CuSO4, NaOH, CoCl2, CO2), keep it!
    if (/[A-Z]/.test(s) && !/^[a-z]/.test(s) && hasOnlyValidElementSymbols(s)) return s;

    // Otherwise normalize lowercase or mobile auto-capitalized input (e.g. 'Cuso4', 'Naoh', 'bacl2', 'fe2(so4)3')
    let work = s.toLowerCase()
      .replace(/ch3coo/g, 'CH3COO')
      .replace(/hco3/g, 'HCO3')
      .replace(/hso4/g, 'HSO4')
      .replace(/hso3/g, 'HSO3')
      .replace(/h2po4/g, 'H2PO4')
      .replace(/hpo4/g, 'HPO4')
      .replace(/cr2o7/g, 'Cr2O7')
      .replace(/cro4/g, 'CrO4')
      .replace(/mno4/g, 'MnO4')
      .replace(/sio3/g, 'SiO3')
      .replace(/alo2/g, 'AlO2')
      .replace(/zno2/g, 'ZnO2')
      .replace(/clo4/g, 'ClO4')
      .replace(/clo3/g, 'ClO3')
      .replace(/clo/g, 'ClO')
      .replace(/so4/g, 'SO4')
      .replace(/so3/g, 'SO3')
      .replace(/so2/g, 'SO2')
      .replace(/co3/g, 'CO3')
      .replace(/co2/g, 'CO2')
      .replace(/^co$/, 'CO')
      .replace(/no3/g, 'NO3')
      .replace(/no2/g, 'NO2')
      .replace(/^no$/, 'NO')
      .replace(/po4/g, 'PO4')
      .replace(/nh4/g, 'NH4')
      .replace(/nh3/g, 'NH3')
      .replace(/cn/g, 'CN')
      .replace(/oh/g, 'OH');

    let out = '';
    let i = 0;
    while (i < work.length) {
      if (/[a-z]/.test(work[i])) {
        const two = i + 1 < work.length ? work[i] + work[i + 1] : '';
        if (two.length === 2 && /[a-z]/.test(work[i + 1]) && SYM_BY_LOW.has(two)) {
          out += SYM_BY_LOW.get(two);
          i += 2;
          continue;
        }
        if (SYM_BY_LOW.has(work[i])) {
          out += SYM_BY_LOW.get(work[i]);
          i += 1;
          continue;
        }
      }
      out += work[i];
      i++;
    }
    return out;
  }

  function makeSulfateFormula(sym, v) {
    return v % 2 === 0
      ? `${sym}${v > 2 ? `(SO4)${v / 2}` : 'SO4'}`
      : `${sym}2(SO4)${v > 1 ? v : ''}`;
  }

  function makeHydroxideFormula(sym, v) {
    return v === 1 ? `${sym}OH` : `${sym}(OH)${v}`;
  }

  function makeNitrateFormula(sym, v) {
    return v === 1 ? `${sym}NO3` : `${sym}(NO3)${v}`;
  }

  // ==================== GENERAL ELECTROLYTE, OXIDE & DISPLACEMENT ENGINE ====================
  const ANION_DEFS = [
    { an: 'CH3COO', v: 1 },
    { an: 'H2PO4', v: 1 },
    { an: 'HPO4', v: 2 },
    { an: 'HCO3', v: 1 },
    { an: 'HSO4', v: 1 },
    { an: 'HSO3', v: 1 },
    { an: 'Cr2O7', v: 2 },
    { an: 'CrO4', v: 2 },
    { an: 'MnO4', v: 1 },
    { an: 'SiO3', v: 2 },
    { an: 'AlO2', v: 1 },
    { an: 'ZnO2', v: 2 },
    { an: 'ClO4', v: 1 },
    { an: 'ClO3', v: 1 },
    { an: 'ClO', v: 1 },
    { an: 'SO4', v: 2 },
    { an: 'SO3', v: 2 },
    { an: 'CO3', v: 2 },
    { an: 'PO4', v: 3 },
    { an: 'NO3', v: 1 },
    { an: 'NO2', v: 1 },
    { an: 'OH', v: 1 },
    { an: 'CN', v: 1 },
    { an: 'HS', v: 1 },
    { an: 'Cl', v: 1 },
    { an: 'Br', v: 1 },
    { an: 'I', v: 1 },
    { an: 'F', v: 1 },
    { an: 'S', v: 2 }
  ];

  const ACID_MAP = {
    'HCl': { an: 'Cl', v: 1, strong: true },
    'HBr': { an: 'Br', v: 1, strong: true },
    'HI': { an: 'I', v: 1, strong: true },
    'HF': { an: 'F', v: 1, strong: false },
    'HNO3': { an: 'NO3', v: 1, strong: true, oxidizing: true },
    'HClO4': { an: 'ClO4', v: 1, strong: true },
    'H2SO4': { an: 'SO4', v: 2, strong: true },
    'H2SO3': { an: 'SO3', v: 2, strong: false },
    'H2CO3': { an: 'CO3', v: 2, strong: false },
    'H2S': { an: 'S', v: 2, strong: false },
    'H3PO4': { an: 'PO4', v: 3, strong: false },
    'H2SiO3': { an: 'SiO3', v: 2, strong: false },
    'CH3COOH': { an: 'CH3COO', v: 1, strong: false }
  };

  const ALKALI_SOLUBLE = new Set(['Li', 'Na', 'K', 'Rb', 'Cs', 'NH4']);
  const SOLUBLE_BASES = new Set(['Li', 'Na', 'K', 'Rb', 'Cs', 'Ba', 'Ca', 'Sr']);
  const AMPHOTERIC_METALS = new Set(['Al', 'Zn', 'Be', 'Cr']);
  const REACTIVITY_ORDER = ['Mg', 'Al', 'Mn', 'Zn', 'Cr', 'Fe', 'Ni', 'Sn', 'Pb', 'H', 'Cu', 'Hg', 'Ag', 'Pt', 'Au'];
  const WATER_REACTIVE_METALS = new Set(['Li', 'Na', 'K', 'Rb', 'Cs', 'Ba', 'Ca', 'Sr']);

  function isInsolubleSaltOrBase(cat, an) {
    if (ALKALI_SOLUBLE.has(cat)) return false;
    if (an === 'NO3' || an === 'CH3COO' || an === 'ClO3' || an === 'ClO4' || an === 'MnO4' || an === 'HCO3' || an === 'HSO4' || an === 'HSO3' || an === 'H2PO4') return false;
    if (an === 'OH') return !SOLUBLE_BASES.has(cat);
    if (an === 'Cl' || an === 'Br' || an === 'I') return ['Ag', 'Pb', 'Hg'].includes(cat);
    if (an === 'F') return ['Ca', 'Mg', 'Ba', 'Sr', 'Pb'].includes(cat);
    if (an === 'SO4') return ['Ba', 'Pb', 'Sr'].includes(cat);
    if (an === 'CO3' || an === 'SO3' || an === 'PO4' || an === 'SiO3') return true;
    if (an === 'CrO4') return ['Ba', 'Pb', 'Ag', 'Sr'].includes(cat);
    if (an === 'S') return !['Ba', 'Ca', 'Sr', 'Mg'].includes(cat);
    return false;
  }

  function buildIonicSpecies(cat, catV, an, anV) {
    if (cat === 'H') {
      if (an === 'OH') return { formulas: ['H2O'], driver: 'weak' };
      if (an === 'CO3' || an === 'HCO3') return { formulas: ['CO2', 'H2O'], driver: 'gas' };
      if (an === 'SO3' || an === 'HSO3') return { formulas: ['SO2', 'H2O'], driver: 'gas' };
      if (an === 'S' || an === 'HS') return { formulas: ['H2S'], driver: 'gas' };
      if (an === 'SiO3') return { formulas: ['H2SiO3'], driver: 'precip' };
      if (an === 'CH3COO') return { formulas: ['CH3COOH'], driver: 'weak' };
      if (an === 'F') return { formulas: ['HF'], driver: 'weak' };
      if (an === 'PO4') return { formulas: ['H3PO4'], driver: 'weak' };
      const gH = gcdInt(1, anV);
      const cH = anV / gH;
      return { formulas: [`H${cH > 1 ? cH : ''}${an}`], driver: null };
    }
    if (cat === 'NH4' && an === 'OH') {
      return { formulas: ['NH3', 'H2O'], driver: 'gas' };
    }
    if (cat === 'Ag' && catV === 1 && an === 'OH') {
      return { formulas: ['Ag2O', 'H2O'], driver: 'precip' };
    }
    if (cat === 'Hg' && catV === 2 && an === 'OH') {
      return { formulas: ['HgO', 'H2O'], driver: 'precip' };
    }
    if (an === 'CH3COO') {
      const f = catV === 1 ? `CH3COO${cat}` : `(CH3COO)${catV}${cat}`;
      return { formulas: [f], driver: null };
    }

    const g = gcdInt(catV, anV);
    const cCat = anV / g;
    const cAn = catV / g;
    const catPart = (cat === 'NH4' && cCat > 1) ? `(NH4)${cCat}` : `${cat}${cCat > 1 ? cCat : ''}`;
    const isPolyAn = !/^[A-Z][a-z]?$/.test(an);
    const anPart = (isPolyAn && cAn > 1) ? `(${an})${cAn}` : `${an}${cAn > 1 ? cAn : ''}`;
    const f = `${catPart}${anPart}`;
    const driver = isInsolubleSaltOrBase(cat, an) ? 'precip' : null;
    return { formulas: [f], driver };
  }

  function decomposeElectrolyte(formula) {
    if (formula === 'H2O') return { kind: 'water', formula };
    if (ACID_MAP[formula]) {
      const ac = ACID_MAP[formula];
      return { kind: 'acid', formula, cat: 'H', catV: 1, an: ac.an, anV: ac.v, strong: ac.strong, oxidizing: Boolean(ac.oxidizing), soluble: formula !== 'H2SiO3' };
    }
    // Acetate salts like CH3COONa, (CH3COO)2Ca
    const mAc1 = formula.match(/^CH3COO([A-Z][a-z]?|NH4)$/);
    if (mAc1) return { kind: 'salt', formula, cat: mAc1[1], catV: 1, an: 'CH3COO', anV: 1, soluble: true };
    const mAc2 = formula.match(/^\(CH3COO\)(\d)([A-Z][a-z]?)$/);
    if (mAc2) return { kind: 'salt', formula, cat: mAc2[2], catV: parseInt(mAc2[1], 10), an: 'CH3COO', anV: 1, soluble: true };

    const metalCats = new Set(['alkali', 'alkaline', 'transition', 'post-transition', 'lanthanide', 'actinide']);
    for (const def of ANION_DEFS) {
      if (def.an === 'CH3COO') continue;
      const isPoly = !/^[A-Z][a-z]?$/.test(def.an);
      const anEsc = def.an.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const re = isPoly
        ? new RegExp(`^(?:\\(NH4\\)(\\d)|NH4|([A-Z][a-z]?)(\\d)?)(?:\\(${anEsc}\\)(\\d)|${anEsc})$`)
        : new RegExp(`^(?:\\(NH4\\)(\\d)|NH4|([A-Z][a-z]?)(\\d)?)${anEsc}(\\d)?$`);
      const m = formula.match(re);
      if (!m) continue;

      let cat = '';
      let catCnt = 1;
      if (formula.startsWith('(NH4)') || formula.startsWith('NH4')) {
        cat = 'NH4';
        catCnt = m[1] ? parseInt(m[1], 10) : 1;
      } else {
        cat = m[2];
        catCnt = m[3] ? parseInt(m[3], 10) : 1;
        const el = elements.find(e => e.s === cat);
        if (!el || (!metalCats.has(el.c) && !['B', 'Si', 'As', 'Sb'].includes(cat))) continue;
      }

      const anCnt = m[4] ? parseInt(m[4], 10) : 1;
      const totalNeg = anCnt * def.v;
      if (totalNeg % catCnt !== 0) continue;
      const catV = totalNeg / catCnt;
      if (catV < 1 || catV > 7) continue;

      const kind = def.an === 'OH' ? 'base' : 'salt';
      return {
        kind,
        formula,
        cat,
        catV,
        an: def.an,
        anV: def.v,
        soluble: !isInsolubleSaltOrBase(cat, def.an)
      };
    }

    // Binary Oxide MxOy (exclude H2O, H2O2, O2)
    const mOx = formula.match(/^([A-Z][a-z]?)(\d)?O(\d)?$/);
    if (mOx && mOx[1] !== 'H' && mOx[1] !== 'O') {
      const sym = mOx[1];
      const cX = mOx[2] ? parseInt(mOx[2], 10) : 1;
      const cO = mOx[3] ? parseInt(mOx[3], 10) : 1;
      const el = elements.find(e => e.s === sym);
      if (el) {
        if (sym === 'Fe' && cX === 3 && cO === 4) {
          return { kind: 'mixed_oxide', formula: 'Fe3O4', sym: 'Fe' };
        }
        const totalNeg = cO * 2;
        if (totalNeg % cX === 0) {
          const v = totalNeg / cX;
          const isM = metalCats.has(el.c);
          const oxType = AMPHOTERIC_METALS.has(sym) && ((sym === 'Cr' && v === 3) || sym !== 'Cr')
            ? 'amphoteric_oxide'
            : (isM && v <= 3 ? 'basic_oxide' : 'acidic_oxide');
          return { kind: oxType, formula, sym, v };
        }
      }
    }

    return null;
  }

  function predictMultiReaction(rawParts) {
    const parts = rawParts.map(canonicalizeFormula);
    const low = parts.map(p => p.toLowerCase());
    const has = (x) => low.includes(x.toLowerCase());
    const metalCats = new Set(['alkali', 'alkaline', 'transition', 'post-transition', 'lanthanide', 'actinide']);
    const findEl = (tok) => elements.find(e => e.s.toLowerCase() === tok.toLowerCase());

    // ==================== 1-REACTANT THERMAL DECOMPOSITIONS ====================
    if (parts.length === 1) {
      const sp = parts[0];
      const FIXED_DECOMP = {
        'KMnO4': { eq: 'KMnO4 -> K2MnO4 + MnO2 + O2', note: '🔥 Điều kiện: Đun nóng (>200 °C). Hiện tượng: Thuốc tím phân hủy giải phóng khí O₂ ↑ làm bùng cháy tàn đóm đỏ.' },
        'H2O2': { eq: 'H2O2 -> H2O + O2', note: '🫧 Điều kiện: Xúc tác MnO₂ hoặc đun nhẹ. Hiện tượng: Sủi bọt khí O₂ ↑ không màu mạnh mẽ.' },
        'NH4NO2': { eq: 'NH4NO2 -> N2 + H2O', note: '🔥 Điều kiện: Đun nóng nhẹ (~70 °C). Hiện tượng: Giải phóng khí N₂ ↑ không màu.' },
        'NH4NO3': { eq: 'NH4NO3 -> N2O + H2O', note: '🔥 Điều kiện: Đun nóng (~200 °C). Hiện tượng: Phân hủy tạo khí gây cười N₂O ↑ và hơi nước.' },
        'NH4HCO3': { eq: 'NH4HCO3 -> NH3 + CO2 + H2O', note: '☁️ Điều kiện: Đun nóng nhẹ (bột nở làm bánh). Hiện tượng: Bột trắng phân hủy hoàn toàn thành khí NH₃ ↑ mùi khai, CO₂ ↑ và hơi nước.' },
        'AgNO3': { eq: 'AgNO3 -> Ag + NO2 + O2', note: '🔥 Điều kiện: Nung nóng. Hiện tượng: Tạo kim loại bạc trắng sáng và thoát khí NO₂ ↑ màu nâu đỏ.' }
      };
      if (FIXED_DECOMP[sp]) return FIXED_DECOMP[sp];

      const info = decomposeElectrolyte(sp);
      if (info) {
        // Insoluble hydroxide -> Oxide + H2O
        if (info.kind === 'base' && !info.soluble) {
          const ox = makeBinaryFormula(info.cat, info.catV, 'O', 2);
          return { eq: `${sp} -> ${ox} + H2O`, note: `🔥 Điều kiện: Nung nóng ở nhiệt độ cao (t°). Hiện tượng: Bazơ không tan ${formatChemSub(sp)} bị nhiệt phân tạo chất rắn oxit ${formatChemSub(ox)} và hơi nước.` };
        }
        // Insoluble carbonate -> Oxide + CO2
        if (info.kind === 'salt' && info.an === 'CO3' && !ALKALI_SOLUBLE.has(info.cat)) {
          const ox = makeBinaryFormula(info.cat, info.catV, 'O', 2);
          return { eq: `${sp} -> ${ox} + CO2`, note: `🔥 Điều kiện: Nung ở nhiệt độ cao (t°). Hiện tượng: Muối cacbonat phân hủy thoát khí CO₂ ↑ làm đục nước vôi trong, còn lại oxit rắn ${formatChemSub(ox)}.` };
        }
        // Bicarbonate -> Carbonate + CO2 + H2O
        if (info.kind === 'salt' && info.an === 'HCO3') {
          const carb = buildIonicSpecies(info.cat, info.catV, 'CO3', 2).formulas[0];
          return { eq: `${sp} -> ${carb} + CO2 + H2O`, note: `🔥 Điều kiện: Đun nóng nhẹ. Hiện tượng: Muối hiđrocacbonat kém bền nhiệt, phân hủy thoát khí CO₂ ↑ và hơi nước.` };
        }
        // Nitrate decomposition
        if (info.kind === 'salt' && info.an === 'NO3') {
          if (['Na', 'K', 'Li', 'Ba', 'Ca'].includes(info.cat)) {
            const nitrite = buildIonicSpecies(info.cat, info.catV, 'NO2', 1).formulas[0];
            return { eq: `${sp} -> ${nitrite} + O2`, note: `🔥 Điều kiện: Nung nóng chảy. Hiện tượng: Muối nitrat của kim loại mạnh phân hủy tạo muối nitrit và sủi bọt khí O₂ ↑.` };
          }
          const ox = makeBinaryFormula(info.cat, info.catV, 'O', 2);
          return { eq: `${sp} -> ${ox} + NO2 + O2`, note: `🔥 Điều kiện: Nung nóng. Hiện tượng: Thoát hỗn hợp khí có màu nâu đỏ đậm của NO₂ ↑ và chất rắn oxit ${formatChemSub(ox)}.` };
        }
      }
    }

    // ==================== 2-REACTANT GENERAL ENGINE ====================
    if (parts.length === 2) {
      const [pA, pB] = parts;

      // 1) Organic combustion CxHy(Oz) + O2 -> CO2 + H2O
      if (has('o2')) {
        const other = parts.find(p => p.toLowerCase() !== 'o2');
        try {
          const map = parseFormula(other);
          const keys = Object.keys(map);
          if (map.C && map.H && keys.every(k => ['C', 'H', 'O'].includes(k))) {
            return { eq: `${other} + O2 -> CO2 + H2O`, note: `🔥 Điều kiện: Khơi mào bằng ngọn lửa (t°). Hiện tượng: Hợp chất hữu cơ ${formatChemSub(other)} cháy tỏa nhiều nhiệt, tạo khí CO₂ (làm đục nước vôi trong) và hơi nước.` };
          }
        } catch (e) {}
      }

      // 2) Metal + HNO3 -> M(NO3)v + NO + H2O
      if (has('hno3')) {
        const other = parts.find(p => p.toLowerCase() !== 'hno3');
        const el = findEl(other);
        if (el && metalCats.has(el.c) && !['Au', 'Pt'].includes(el.s)) {
          const v = getPrimaryValence(el);
          const nit = makeNitrateFormula(el.s, v);
          return { eq: `${el.s} + HNO3 -> ${nit} + NO + H2O`, note: `💨 Điều kiện: Dung dịch HNO₃ loãng. Hiện tượng: Kim loại ${el.vi} tan dần tạo muối ${formatChemSub(nit)} và giải phóng khí NO ↑ không màu, hóa nâu đỏ ngay ngoài không khí.` };
        }
      }

      // 3) NH3 + Acid -> Ammonium salt
      if (has('nh3')) {
        const other = parts.find(p => p.toLowerCase() !== 'nh3');
        const oInfo = decomposeElectrolyte(other);
        if (oInfo && oInfo.kind === 'acid') {
          const salt = buildIonicSpecies('NH4', 1, oInfo.an, oInfo.anV).formulas[0];
          return { eq: `NH3 + ${other} -> ${salt}`, note: `☁️ Điều kiện: Nhiệt độ thường. Hiện tượng: Khí/dung dịch amoniac kết hợp nhanh với axit ${formatChemSub(other)} tạo muối amoni ${formatChemSub(salt)}.` };
        }
      }

      const infoA = decomposeElectrolyte(pA);
      const infoB = decomposeElectrolyte(pB);

      // 4) Amphoteric Hydroxide / Oxide + Strong Base (NaOH, KOH, Ba(OH)2, Ca(OH)2)
      const basePart = [infoA, infoB].find(x => x && x.kind === 'base' && SOLUBLE_BASES.has(x.cat));
      const amphPart = [infoA, infoB].find(x => x && x !== basePart && (
        (x.kind === 'base' && AMPHOTERIC_METALS.has(x.cat)) ||
        x.kind === 'amphoteric_oxide'
      ));
      if (basePart && amphPart) {
        const mSym = amphPart.cat || amphPart.sym;
        if (mSym === 'Al' || mSym === 'Cr') {
          const an = mSym === 'Al' ? 'AlO2' : 'CrO2';
          const salt = basePart.catV === 1 ? `${basePart.cat}${an}` : `${basePart.cat}(${an})${basePart.catV}`;
          return { eq: `${amphPart.formula} + ${basePart.formula} -> ${salt} + H2O`, note: `💧 Điều kiện: Dung dịch kiềm mạnh ở nhiệt độ thường (hoặc nấu chảy với oxit). Hiện tượng: Chất rắn lưỡng tính ${formatChemSub(amphPart.formula)} tan dần tạo dung dịch trong suốt ${formatChemSub(salt)}.` };
        }
        if (mSym === 'Zn' || mSym === 'Be') {
          const an = mSym === 'Zn' ? 'ZnO2' : 'BeO2';
          const salt = basePart.catV === 1 ? `${basePart.cat}2${an}` : `${basePart.cat}${an}`;
          return { eq: `${amphPart.formula} + ${basePart.formula} -> ${salt} + H2O`, note: `💧 Điều kiện: Dung dịch kiềm mạnh. Hiện tượng: Chất lưỡng tính ${formatChemSub(amphPart.formula)} tan hoàn toàn trong kiềm tạo muối ${formatChemSub(salt)}.` };
        }
      }

      // 5) Oxide reactions: Oxide + Water, Oxide + Acid, Acidic Oxide + Base, Oxide + Reductant (H2, CO, C, Al)
      const oxPart = [infoA, infoB].find(x => x && (x.kind === 'basic_oxide' || x.kind === 'amphoteric_oxide' || x.kind === 'acidic_oxide' || x.kind === 'mixed_oxide'));
      if (oxPart) {
        const otherTok = oxPart.formula === pA ? pB : pA;
        const otherInfo = oxPart.formula === pA ? infoB : infoA;

        // Oxide + H2O
        if (otherTok === 'H2O') {
          if ((oxPart.kind === 'basic_oxide') && SOLUBLE_BASES.has(oxPart.sym)) {
            const oh = makeHydroxideFormula(oxPart.sym, oxPart.v);
            return { eq: `${oxPart.formula} + H2O -> ${oh}`, note: `🔥 Điều kiện: Nhiệt độ thường. Hiện tượng: Oxit bazơ tan trong nước tỏa nhiều nhiệt, tạo dung dịch kiềm ${formatChemSub(oh)} làm xanh quỳ tím.` };
          }
          const ACIDIC_OX_WATER = {
            'SO3': 'H2SO4', 'SO2': 'H2SO3', 'CO2': 'H2CO3', 'P2O5': 'H3PO4', 'N2O5': 'HNO3', 'Cl2O7': 'HClO4'
          };
          if (ACIDIC_OX_WATER[oxPart.formula]) {
            const acF = ACIDIC_OX_WATER[oxPart.formula];
            return { eq: `${oxPart.formula} + H2O -> ${acF}`, note: `💧 Điều kiện: Nhiệt độ thường. Hiện tượng: Oxit axit tác dụng với nước tạo dung dịch axit ${formatChemSub(acF)} làm quỳ tím hóa đỏ.` };
          }
          if (oxPart.kind === 'basic_oxide' || oxPart.kind === 'amphoteric_oxide' || oxPart.formula === 'SiO2') {
            return { noReactionReason: `Oxit ${formatChemSub(oxPart.formula)} không tan và không tác dụng với nước ở điều kiện thường.` };
          }
        }

        // Basic / Amphoteric / Mixed Oxide + Acid
        if (otherInfo && otherInfo.kind === 'acid' && (oxPart.kind === 'basic_oxide' || oxPart.kind === 'amphoteric_oxide' || oxPart.kind === 'mixed_oxide')) {
          if (oxPart.kind === 'mixed_oxide' && oxPart.formula === 'Fe3O4') {
            if (otherInfo.oxidizing) {
              return { eq: `Fe3O4 + HNO3 -> Fe(NO3)3 + NO + H2O`, note: `💨 Điều kiện: Dung dịch HNO₃. Hiện tượng: Oxit sắt từ màu đen tan dần tạo dung dịch vàng nâu Fe(NO₃)₃ và thoát khí NO ↑ hóa nâu ngoài không khí.` };
            }
            const s2 = buildIonicSpecies('Fe', 2, otherInfo.an, otherInfo.anV).formulas[0];
            const s3 = buildIonicSpecies('Fe', 3, otherInfo.an, otherInfo.anV).formulas[0];
            return { eq: `Fe3O4 + ${otherInfo.formula} -> ${s2} + ${s3} + H2O`, note: `🧪 Điều kiện: Đun nhẹ với axit. Hiện tượng: Bột Fe₃O₄ màu đen tan dần tạo hỗn hợp muối sắt(II) và sắt(III).` };
          }
          if (oxPart.sym === 'Fe' && oxPart.v === 2 && otherInfo.oxidizing) {
            return { eq: `FeO + HNO3 -> Fe(NO3)3 + NO + H2O`, note: `💨 Điều kiện: Dung dịch HNO₃. Hiện tượng: FeO bị oxi hóa lên Fe³⁺, thoát khí NO ↑ không màu hóa nâu ngoài không khí.` };
          }
          const salt = buildIonicSpecies(oxPart.sym, oxPart.v, otherInfo.an, otherInfo.anV).formulas[0];
          return { eq: `${oxPart.formula} + ${otherInfo.formula} -> ${salt} + H2O`, note: `🧪 Điều kiện: Nhiệt độ thường hoặc đun nhẹ. Hiện tượng: Chất rắn oxit ${formatChemSub(oxPart.formula)} tan dần trong axit tạo muối ${formatChemSub(salt)} và nước.` };
        }

        // Acidic Oxide + Soluble Base -> Salt + H2O
        const ACIDIC_OX_ANION = {
          'CO2': { an: 'CO3', v: 2 },
          'SO2': { an: 'SO3', v: 2 },
          'SO3': { an: 'SO4', v: 2 },
          'SiO2': { an: 'SiO3', v: 2 },
          'P2O5': { an: 'PO4', v: 3 },
          'N2O5': { an: 'NO3', v: 1 }
        };
        if (ACIDIC_OX_ANION[oxPart.formula] && otherInfo && otherInfo.kind === 'base' && SOLUBLE_BASES.has(otherInfo.cat)) {
          const targetAn = ACIDIC_OX_ANION[oxPart.formula];
          const saltRes = buildIonicSpecies(otherInfo.cat, otherInfo.catV, targetAn.an, targetAn.v);
          const salt = saltRes.formulas[0];
          return { eq: `${oxPart.formula} + ${otherInfo.formula} -> ${salt} + H2O`, note: inferPhenomenonNote([oxPart.formula, otherInfo.formula], [salt, 'H2O']) };
        }

        // Metal Oxide (from Zn onwards) + H2 / CO / Al (thermite)
        const REDUCIBLE_METALS = new Set(['Zn', 'Cr', 'Fe', 'Ni', 'Sn', 'Pb', 'Cu', 'Hg', 'Ag', 'W', 'Mo']);
        const mSym = oxPart.sym;
        if (REDUCIBLE_METALS.has(mSym)) {
          if (otherTok === 'H2') {
            return { eq: `${oxPart.formula} + H2 -> ${mSym} + H2O`, note: `🔥 Điều kiện: Đun nóng cao (t°). Hiện tượng: Khí H₂ khử oxit ${formatChemSub(oxPart.formula)} tạo kim loại ${mSym} và hơi nước ngưng tụ.` };
          }
          if (otherTok === 'CO') {
            return { eq: `${oxPart.formula} + CO -> ${mSym} + CO2`, note: `🔥 Điều kiện: Nung nóng ở nhiệt độ cao (luyện kim). Hiện tượng: Khí CO khử oxit thành kim loại ${mSym} và thoát khí CO₂ ↑.` };
          }
          if (otherTok === 'Al' && mSym !== 'Al') {
            return { eq: `${oxPart.formula} + Al -> Al2O3 + ${mSym}`, note: `💥🔥 Điều kiện: Khơi mào nhiệt độ cao (Phản ứng nhiệt nhôm). Hiện tượng: Hỗn hợp cháy sáng chói, tỏa nhiệt cực lớn làm kim loại ${mSym} sinh ra ở trạng thái nóng chảy.` };
          }
        }
      }

      // 6) Metal + Salt Displacement (Electrochemical Reactivity Series!)
      const elA = findEl(pA);
      const elB = findEl(pB);
      if ((elA && metalCats.has(elA.c) && infoB && infoB.kind === 'salt') ||
          (elB && metalCats.has(elB.c) && infoA && infoA.kind === 'salt')) {
        const mEl = (elA && metalCats.has(elA.c)) ? elA : elB;
        const saltInfo = mEl === elA ? infoB : infoA;

        if (WATER_REACTIVE_METALS.has(mEl.s)) {
          return {
            noReactionReason: `Kim loại mạnh ${mEl.vi} (${mEl.s}) phản ứng trực tiếp với H₂O trong dung dịch muối chứ không đẩy ${saltInfo.cat}! Hãy nhập đủ 3 chất: <code>${mEl.s} + H2O + ${saltInfo.formula}</code>.`
          };
        }
        if (!saltInfo.soluble) {
          return { noReactionReason: `Muối ${formatChemSub(saltInfo.formula)} không tan trong nước nên không xảy ra phản ứng đẩy kim loại trong dung dịch.` };
        }
        // Special Fe³⁺ oxidation of Cu or Fe: Cu + 2FeCl3 -> CuCl2 + 2FeCl2; Fe + 2FeCl3 -> 3FeCl2
        if (saltInfo.cat === 'Fe' && saltInfo.catV === 3 && (mEl.s === 'Cu' || mEl.s === 'Fe')) {
          const fe2Salt = buildIonicSpecies('Fe', 2, saltInfo.an, saltInfo.anV).formulas[0];
          if (mEl.s === 'Fe') {
            return { eq: `Fe + ${saltInfo.formula} -> ${fe2Salt}`, note: `🧪 Điều kiện: Dung dịch thường. Hiện tượng: Bột sắt tan dần, màu vàng nâu của muối Fe³⁺ chuyển sang màu lục nhạt của Fe²⁺.` };
          }
          const cu2Salt = buildIonicSpecies('Cu', 2, saltInfo.an, saltInfo.anV).formulas[0];
          return { eq: `Cu + ${saltInfo.formula} -> ${cu2Salt} + ${fe2Salt}`, note: `🔵 Điều kiện: Dung dịch thường. Hiện tượng: Đồng tan dần trong muối sắt(III), dung dịch chuyển từ màu vàng nâu sang xanh lục/lam (không tạo kết tủa Fe!).` };
        }

        const idxM = REACTIVITY_ORDER.indexOf(mEl.s);
        const idxCat = REACTIVITY_ORDER.indexOf(saltInfo.cat);
        if (idxM !== -1 && idxCat !== -1 && mEl.s !== saltInfo.cat) {
          if (idxM < idxCat) {
            const dispV = mEl.s === 'Fe' ? 2 : getPrimaryValence(mEl);
            const newSalt = buildIonicSpecies(mEl.s, dispV, saltInfo.an, saltInfo.anV).formulas[0];
            return {
              eq: `${mEl.s} + ${saltInfo.formula} -> ${newSalt} + ${saltInfo.cat}`,
              note: `✨ Điều kiện: Dung dịch muối ở nhiệt độ thường. Hiện tượng: ${mEl.vi} đứng trước ${saltInfo.cat} trong dãy điện hóa nên đẩy kim loại ${saltInfo.cat} tách ra bám lên bề mặt, tạo dung dịch ${formatChemSub(newSalt)}.`
            };
          } else {
            return {
              noReactionReason: `${mEl.vi} (${mEl.s}) đứng sau ${saltInfo.cat} trong dãy hoạt động hóa học nên không đẩy được ${saltInfo.cat} ra khỏi dung dịch muối ${formatChemSub(saltInfo.formula)}.`
            };
          }
        }
      }

      // 7) GENERAL IONIC DOUBLE DISPLACEMENT (Salt+Base, Salt+Salt, Salt+Acid, Acid+Base, AcidSalt+Base/Acid!)
      if (infoA && infoB && ['acid', 'base', 'salt'].includes(infoA.kind) && ['acid', 'base', 'salt'].includes(infoB.kind)) {
        // Acid salt special reactions: HCO3 / HSO3 + OH-
        const acidSalt = [infoA, infoB].find(x => x.kind === 'salt' && ['HCO3', 'HSO3', 'HSO4'].includes(x.an));
        const ohBase = [infoA, infoB].find(x => x !== acidSalt && x.kind === 'base' && x.soluble);
        if (acidSalt && ohBase) {
          const neutralAn = acidSalt.an === 'HCO3' ? 'CO3' : acidSalt.an === 'HSO3' ? 'SO3' : 'SO4';
          if (acidSalt.cat === ohBase.cat) {
            const s1 = buildIonicSpecies(acidSalt.cat, acidSalt.catV, neutralAn, 2).formulas[0];
            return { eq: `${acidSalt.formula} + ${ohBase.formula} -> ${s1} + H2O`, note: inferPhenomenonNote([acidSalt.formula, ohBase.formula], [s1, 'H2O']) };
          } else {
            const sA = buildIonicSpecies(acidSalt.cat, acidSalt.catV, neutralAn, 2).formulas[0];
            const sB = buildIonicSpecies(ohBase.cat, ohBase.catV, neutralAn, 2).formulas[0];
            if (sA === sB) {
              return { eq: `${acidSalt.formula} + ${ohBase.formula} -> ${sA} + H2O`, note: inferPhenomenonNote([acidSalt.formula, ohBase.formula], [sA, 'H2O']) };
            }
            // E.g. NaHCO3 + Ca(OH)2 -> CaCO3 + NaOH + H2O (or Na2CO3)
            const inSolA = isInsolubleSaltOrBase(acidSalt.cat, neutralAn);
            const precipSalt = inSolA ? sA : sB;
            const otherCat = inSolA ? ohBase : acidSalt;
            const byProd = makeHydroxideFormula(otherCat.cat, otherCat.catV);
            return { eq: `${acidSalt.formula} + ${ohBase.formula} -> ${precipSalt} + ${byProd} + H2O`, note: inferPhenomenonNote([acidSalt.formula, ohBase.formula], [precipSalt, byProd, 'H2O']) };
          }
        }

        // Standard double displacement: C1A1 + C2A2 -> C1A2 + C2A1
        if (infoA.cat === infoB.cat || infoA.an === infoB.an) {
          return { noReactionReason: `Hai chất có cùng ion (${infoA.cat === infoB.cat ? infoA.cat : infoA.an}) nên không xảy ra phản ứng trao đổi ion.` };
        }

        // Reactant solubility requirements in ion-exchange:
        // - Salt + Base or Salt + Salt: BOTH reactants must be soluble!
        // - Salt + Acid: if reactant salt is insoluble, it dissolves ONLY if product is gas/weak acid (except BaSO4, AgCl, AgBr, AgI, CuS, PbS, Ag2S which don't dissolve in HCl/H2SO4)!
        const kinds = [infoA.kind, infoB.kind].sort().join('+');
        if ((kinds === 'base+salt' || kinds === 'salt+salt') && (!infoA.soluble || !infoB.soluble)) {
          const insol = !infoA.soluble ? infoA.formula : infoB.formula;
          return { noReactionReason: `Phản ứng trao đổi giữa ${kinds === 'salt+salt' ? '2 muối' : 'muối và bazơ'} đòi hỏi cả 2 chất tham gia phải tan trong nước, nhưng ${formatChemSub(insol)} không tan.` };
        }
        if (kinds === 'base+base') {
          return { noReactionReason: `Hai bazơ không phản ứng với nhau (trừ hiđroxit lưỡng tính như Al(OH)₃, Zn(OH)₂ tác dụng với kiềm mạnh).` };
        }
        if (kinds === 'acid+acid') {
          return { noReactionReason: `Hai axit này không phản ứng trao đổi với nhau.` };
        }

        const ACID_INSOLUBLE_SALTS = new Set(['BaSO4', 'PbSO4', 'AgCl', 'AgBr', 'AgI', 'CuS', 'PbS', 'Ag2S', 'HgS']);
        if (kinds === 'acid+salt') {
          const sPart = infoA.kind === 'salt' ? infoA : infoB;
          if (ACID_INSOLUBLE_SALTS.has(sPart.formula)) {
            return { noReactionReason: `Kết tủa ${formatChemSub(sPart.formula)} rất bền, không tan trong dung dịch axit thông thường.` };
          }
        }

        const prod1 = buildIonicSpecies(infoA.cat, infoA.catV, infoB.an, infoB.anV);
        const prod2 = buildIonicSpecies(infoB.cat, infoB.catV, infoA.an, infoA.anV);
        const hasDriver = Boolean(prod1.driver || prod2.driver);

        if (!hasDriver) {
          const allP = [...new Set([...prod1.formulas, ...prod2.formulas])].map(formatChemSub).join(' và ');
          return {
            noReactionReason: `Phản ứng trao đổi ion trong dung dịch không xảy ra vì các sản phẩm giả định (${allP}) đều tan và điện li mạnh (không tạo kết tủa ↓, chất khí ↑ hay chất điện li yếu H₂O).`
          };
        }

        const rightList = [...new Set([...prod1.formulas, ...prod2.formulas])];
        const eq = `${infoA.formula} + ${infoB.formula} -> ${rightList.join(' + ')}`;
        return { eq, note: inferPhenomenonNote([infoA.formula, infoB.formula], rightList) };
      }
    }

    // 3-reactant general rules
    if (parts.length === 3) {
      // 1) Metal + O2 + Acid (HCl / H2SO4) -> Salt + H2O
      if (has('o2') && (has('hcl') || has('h2so4'))) {
        const acid = has('hcl') ? 'HCl' : 'H2SO4';
        const other = parts.find(p => !['o2', acid.toLowerCase()].includes(p.toLowerCase()));
        const el = other && findEl(other);
        if (el && metalCats.has(el.c) && !['Au', 'Pt'].includes(el.s)) {
          const v = getPrimaryValence(el);
          const salt = acid === 'HCl' ? makeBinaryFormula(el.s, v, 'Cl', 1) : makeSulfateFormula(el.s, v);
          return { eq: `${el.s} + O2 + ${acid} -> ${salt} + H2O`, note: `🧪 Điều kiện: Sục khí O₂ vào dung dịch ${formatChemSub(acid)} (đun nhẹ). Hiện tượng: Nhờ có O₂ oxi hóa, kim loại ${el.vi} tan dần tạo dung dịch muối ${formatChemSub(salt)} và nước.` };
        }
      }

      // 2) Metal + Nitrate (NaNO3 / KNO3) + H2SO4 -> MetalSulfate + NO + Alkali2SO4 + H2O
      if (has('h2so4') && (has('nano3') || has('kno3'))) {
        const alk = has('nano3') ? 'Na' : 'K';
        const other = parts.find(p => !['h2so4', 'nano3', 'kno3'].includes(p.toLowerCase()));
        const el = other && findEl(other);
        if (el && metalCats.has(el.c) && !['Au', 'Pt', 'Na', 'K', 'Li', 'Ca', 'Ba'].includes(el.s)) {
          const v = getPrimaryValence(el);
          const mSulf = makeSulfateFormula(el.s, v);
          return { eq: `${el.s} + ${alk}NO3 + H2SO4 -> ${mSulf} + NO + ${alk}2SO4 + H2O`, note: `💨 Điều kiện: Dung dịch axit loãng. Hiện tượng: Ion H⁺ kết hợp NO₃⁻ hòa tan ${el.vi}, tạo muối ${formatChemSub(mSulf)} và thoát khí NO ↑ không màu hóa nâu đỏ ngoài không khí.` };
        }
      }

      // 3) Metal chloride/sulfate + NH3 + H2O -> M(OH)v + NH4Cl / (NH4)2SO4
      if (has('nh3') && has('h2o')) {
        const saltTok = parts.find(p => !['nh3', 'h2o'].includes(p.toLowerCase()));
        const mCl = saltTok && saltTok.match(/^([A-Z][a-z]?)Cl(\d)?$/);
        if (mCl) {
          const sym = mCl[1];
          const v = mCl[2] ? parseInt(mCl[2], 10) : 1;
          const el = findEl(sym);
          if (el && !['Na', 'K', 'Li', 'Rb', 'Cs', 'Ba', 'Ca'].includes(sym)) {
            const oh = makeHydroxideFormula(sym, v);
            return { eq: `${saltTok} + NH3 + H2O -> ${oh} + NH4Cl`, note: `❄️ Điều kiện: Nhỏ dung dịch NH₃ vào muối ở nhiệt độ thường. Hiện tượng: Xuất hiện kết tủa hiđroxit ${formatChemSub(oh)} ↓.` };
          }
        }
      }

      // 4) Alkali (Na/K/Li) + H2O + MetalChloride/Sulfate -> M(OH)v + AlkaliSalt + H2
      if (has('h2o') && ['na', 'k', 'li'].some(a => has(a))) {
        const alkSym = ['Na', 'K', 'Li'].find(a => has(a));
        const saltTok = parts.find(p => !['h2o', alkSym.toLowerCase()].includes(p.toLowerCase()));
        const mCl = saltTok && saltTok.match(/^([A-Z][a-z]?)Cl(\d)?$/);
        const mSO4 = saltTok && saltTok.match(/^([A-Z][a-z]?)SO4$/);
        if (mCl && !['Na', 'K', 'Li', 'Ba', 'Ca'].includes(mCl[1])) {
          const sym = mCl[1];
          const v = mCl[2] ? parseInt(mCl[2], 10) : 1;
          const oh = makeHydroxideFormula(sym, v);
          return { eq: `${alkSym} + H2O + ${saltTok} -> ${oh} + ${alkSym}Cl + H2`, note: `⚡🫧 Điều kiện: Nhiệt độ thường. Hiện tượng: ${alkSym} tác dụng mạnh với nước sủi bọt khí H₂ ↑, kiềm sinh ra tiếp tục tạo kết tủa ${formatChemSub(oh)} ↓ (không đẩy kim loại).` };
        }
        if (mSO4 && !['Na', 'K', 'Li', 'Ba', 'Ca'].includes(mSO4[1])) {
          const sym = mSO4[1];
          const oh = makeHydroxideFormula(sym, 2);
          return { eq: `${alkSym} + H2O + ${saltTok} -> ${oh} + ${alkSym}2SO4 + H2`, note: `⚡🫧 Điều kiện: Nhiệt độ thường. Hiện tượng: ${alkSym} phản ứng mãnh liệt với nước thoát khí H₂ ↑, sau đó xuất hiện ngay kết tủa ${formatChemSub(oh)} ↓.` };
        }
      }

      // 5) Halide (NaCl/KCl/NaBr/KBr/NaI/KI) + MnO2 + H2SO4 -> X2 + MnSO4 + Alkali2SO4 + H2O
      if (has('mno2') && has('h2so4')) {
        const halTok = parts.find(p => !['mno2', 'h2so4'].includes(p.toLowerCase()));
        const mHal = halTok && halTok.match(/^(Na|K)(Cl|Br|I)$/);
        if (mHal) {
          const [, alk, x] = mHal;
          const xNote = x === 'Cl' ? 'thoát khí Cl₂ ↑ màu vàng lục' : x === 'Br' ? 'thoát hơi Br₂ màu nâu đỏ' : 'tạo I₂ màu tím đen';
          return { eq: `${halTok} + MnO2 + H2SO4 -> ${x}2 + MnSO4 + ${alk}2SO4 + H2O`, note: `🔥 Điều kiện: Đun nóng với H₂SO₄ đặc. Hiện tượng: Bột đen MnO₂ tan dần và ${xNote}.` };
        }
      }
    }

    // 4-reactant general rules
    if (parts.length === 4) {
      // 1) Divalent chloride/nitrate + NH3 + (CO2 or SO2) + H2O -> MCO3/MSO3 + NH4Cl/NH4NO3
      if (has('nh3') && has('h2o') && (has('co2') || has('so2'))) {
        const gas = has('co2') ? 'CO2' : 'SO2';
        const oxAnion = gas === 'CO2' ? 'CO3' : 'SO3';
        const saltTok = parts.find(p => !['nh3', 'h2o', gas.toLowerCase()].includes(p.toLowerCase()));
        const mAlk = saltTok && saltTok.match(/^(Na|K)Cl$/);
        if (mAlk && gas === 'CO2') {
          const alk = mAlk[1];
          return { eq: `NH3 + CO2 + H2O + ${saltTok} -> ${alk}HCO3 + NH4Cl`, note: `❄️ Điều kiện: Dung dịch muối bão hòa lạnh (quy trình Solvay). Hiện tượng: Tinh thể muối hiđrocacbonat ${alk}HCO₃ ↓ màu trắng tách ra.` };
        }
        const mDivCl = saltTok && saltTok.match(/^([A-Z][a-z]?)Cl2$/);
        if (mDivCl) {
          const sym = mDivCl[1];
          return { eq: `${saltTok} + NH3 + ${gas} + H2O -> ${sym}${oxAnion} + NH4Cl`, note: `❄️ Điều kiện: Sục đồng thời NH₃ và ${formatChemSub(gas)} vào dung dịch ${formatChemSub(saltTok)}. Hiện tượng: Xuất hiện ngay kết tủa trắng ${formatChemSub(sym + oxAnion)} ↓.` };
        }
      }

      // 2) Metal sulfate + BaCl2 + NH3 + H2O -> M(OH)v + BaSO4 + NH4Cl
      if (has('bacl2') && has('nh3') && has('h2o')) {
        const sulfTok = parts.find(p => !['bacl2', 'nh3', 'h2o'].includes(p.toLowerCase()));
        const mS2 = sulfTok && sulfTok.match(/^([A-Z][a-z]?)SO4$/);
        const mS3 = sulfTok && sulfTok.match(/^([A-Z][a-z]?)2\(SO4\)(\d)$/);
        if (mS2 && !['Ba', 'Ca'].includes(mS2[1])) {
          const sym = mS2[1];
          const oh = makeHydroxideFormula(sym, 2);
          return { eq: `${sulfTok} + BaCl2 + NH3 + H2O -> ${oh} + BaSO4 + NH4Cl`, note: `❄️ Điều kiện: Trộn dung dịch ở nhiệt độ thường. Hiện tượng: Phản ứng tạo kết tủa kép gồm BaSO₄ ↓ trắng bền và kết tủa hiđroxit ${formatChemSub(oh)} ↓.` };
        }
        if (mS3) {
          const sym = mS3[1];
          const v = parseInt(mS3[2], 10);
          const oh = makeHydroxideFormula(sym, v);
          return { eq: `${sulfTok} + BaCl2 + NH3 + H2O -> ${oh} + BaSO4 + NH4Cl`, note: `❄️ Điều kiện: Trộn dung dịch ở nhiệt độ thường. Hiện tượng: Tạo đồng thời 2 kết tủa là BaSO₄ ↓ trắng và ${formatChemSub(oh)} ↓.` };
        }
      }

      // 3) Metal (Cu/Zn/Pb/Ni/Co) + O2 + CO2 + H2O -> M2(OH)2CO3
      if (has('o2') && has('co2') && has('h2o')) {
        const mTok = parts.find(p => !['o2', 'co2', 'h2o'].includes(p.toLowerCase()));
        const el = mTok && findEl(mTok);
        if (el && ['Cu', 'Zn', 'Pb', 'Ni', 'Co', 'Mg'].includes(el.s)) {
          const prod = `${el.s}2(OH)2CO3`;
          return { eq: `${el.s} + O2 + CO2 + H2O -> ${prod}`, note: `🟢 Điều kiện: Tiếp xúc không khí ẩm có CO₂ trong thời gian dài. Hiện tượng: Bề mặt kim loại ${el.vi} bị ăn mòn phủ lớp muối cacbonat bazơ ${formatChemSub(prod)}.` };
        }
      }

      // 4) CuSO4 + SO2 + AlkaliHalide + H2O -> CuX + Alkali2SO4 + H2SO4
      if (has('cuso4') && has('so2') && has('h2o')) {
        const hTok = parts.find(p => !['cuso4', 'so2', 'h2o'].includes(p.toLowerCase()));
        const mH = hTok && hTok.match(/^(Na|K)(Cl|Br|I)$/);
        if (mH) {
          const [, alk, x] = mH;
          return { eq: `CuSO4 + SO2 + ${hTok} + H2O -> Cu${x} + ${alk}2SO4 + H2SO4`, note: `❄️ Điều kiện: Sục khí SO₂ vào dung dịch muối đồng(II) có mặt ion ${x}⁻. Hiện tượng: Màu xanh lam nhạt dần và xuất hiện kết tủa trắng Cu${x} ↓.` };
        }
      }
    }

    return null;
  }

  function runBuildEquation(presetObj = null) {
    const rawText = eqBuildInput.value.trim();
    if (!presetObj && !rawText) {
      eqBuildResult.innerHTML = `<div style="padding:10px 12px; border-radius:10px; background:rgba(255,59,107,0.12); border:1px solid #ff3b6b; color:#fda4af;">⚠ Lỗi: Vui lòng nhập 2, 3 hoặc 4 chất tham gia (ví dụ: <code>CuSO4 + NaOH</code>, <code>Al + NaOH + H2O</code>, <code>CaCl2 + NH3 + CO2 + H2O</code>).</div>`;
      return;
    }

    // If user pasted a full 2-side equation (with ->, →, or =) into Tab 2, balance & annotate it directly!
    if (!presetObj && /(?:->|→|⇌|<=>|=)/.test(rawText)) {
      try {
        const res = solveBalance(rawText);
        const lhsKey = res.left.map(s => s.toLowerCase()).sort().join('+');
        const matched = BUILD_REACTIONS.find(r => r.key.split('+').sort().join('+') === lhsKey);
        const noteText = (matched && matched.note) ? matched.note : inferPhenomenonNote(res.left, res.right);
        const noteHtml = `<div style="margin-top:4px; padding:10px; border-radius:10px; background:rgba(255,212,59,0.08); border:1px solid rgba(255,212,59,0.3); color:#fde68a;">🔬 <b>Hiện tượng &amp; Chú thích (${res.left.length} chất kết hợp):</b> ${noteText}</div>`;
        eqBuildResult.innerHTML = renderBalancedHtml(res, noteHtml);
        return;
      } catch (err) {
        eqBuildResult.innerHTML = `<div style="padding:12px 14px; border-radius:10px; background:rgba(255,59,107,0.14); border:1px solid #ff3b6b; color:#fda4af;">⚠ ${err.message}</div>`;
        return;
      }
    }

    const rawParts = rawText.split('+').map(tok => canonicalizeFormula(stripLeadingCoeff(tok))).filter(Boolean);
    const parts = rawParts.map(p => p.toLowerCase());
    const normKey = [...parts].sort().join('+');

    let found = presetObj || BUILD_REACTIONS.find(r => {
      const kNorm = r.key.split('+').sort().join('+');
      return kNorm === normKey || r.key === parts.join('+');
    });

    // Check dynamic element suggestions (covers 2, 3, and 4 reactants!)
    if (!found && parts.length >= 2 && parts.length <= 4) {
      for (const p of parts) {
        const symMatch = p.match(/^([a-z]{1,2})/i);
        const candidates = [
          elements.find(e => e.s.toLowerCase() === p),
          symMatch ? elements.find(e => e.s.toLowerCase() === symMatch[1].toLowerCase()) : null
        ].filter(Boolean);
        for (const elMatch of candidates) {
          const dynList = getSuggestionsForElement(elMatch);
          const dynFound = dynList.find(r => r.key.split('+').sort().join('+') === normKey);
          if (dynFound) { found = dynFound; break; }
        }
        if (found) break;
      }
    }

    // Check general chemistry rule engine (1, 2, 3, 4 reactants!)
    let customNoReactionReason = null;
    if (!found && parts.length >= 1 && parts.length <= 4) {
      const ruleOut = predictMultiReaction(rawParts);
      if (ruleOut && ruleOut.noReactionReason) {
        customNoReactionReason = ruleOut.noReactionReason;
      } else if (ruleOut) {
        found = ruleOut;
      }
    }

    if (!found) {
      let errMsg = customNoReactionReason || `Không xảy ra phản ứng hoặc không thể kết hợp trực tiếp ${parts.length} chất "${rawText}" ở điều kiện thường.`;
      const matchedEls = parts.map(p => elements.find(e => e.s.toLowerCase() === p)).filter(Boolean);
      const metalSet = new Set(['alkali', 'alkaline', 'transition', 'post-transition', 'lanthanide', 'actinide']);

      if (!customNoReactionReason) {
        if (parts.length > 4) {
          errMsg = `Bạn đã nhập ${parts.length} chất. Trình tự lập hỗ trợ từ 1 đến 4 chất tham gia (nếu đã có đủ 2 vế, bạn hãy dán sang tab <b>⚖️ Cân bằng phương trình</b>).`;
        } else if (parts.length === 1) {
          const singleEl = matchedEls[0];
          if (singleEl && singleEl.c === 'noble') {
            errMsg = `${singleEl.vi} (${singleEl.s}) là khí hiếm trơ, không tự phản ứng và không kết hợp ở điều kiện thường.`;
          } else {
            errMsg = `Bạn mới nhập 1 chất ("${rawText}") không tự phân hủy nhiệt thông thường. Hãy nhập thêm chất thứ 2 (ví dụ: <code>CuSO4 + NaOH</code>).`;
          }
        } else if (matchedEls.some(e => e.c === 'noble' && !(e.s === 'Xe' && parts.includes('f2') && parts.length === 2))) {
          const nb = matchedEls.find(e => e.c === 'noble');
          errMsg = `Có mặt khí hiếm ${nb.vi} (${nb.s}) trơ về mặt hóa học nên tổ hợp ${parts.length} chất này không kết hợp được.`;
        } else if (matchedEls.length === parts.length && matchedEls.every(e => metalSet.has(e.c))) {
          errMsg = `Tất cả ${parts.length} chất (${matchedEls.map(e => e.s).join(', ')}) đều là kim loại — chúng không phản ứng hóa học với nhau mà chỉ nấu chảy thành hợp kim vật lý.`;
        } else if (parts.includes('hcl') && !parts.includes('o2') && !parts.includes('hno3') && ['cu', 'ag', 'au', 'pt', 'hg'].some(m => parts.includes(m))) {
          errMsg = `Kim loại đứng sau Hiđro (Cu, Ag, Au, Pt, Hg) không phản ứng với HCl khi không có chất oxi hóa (thử thêm <code>+ O2</code> hoặc <code>+ HNO3</code> để thành 3 chất!).`;
        } else if (parts.includes('o2') && parts.length === 2 && ['au', 'pt'].some(m => parts.includes(m))) {
          errMsg = `Vàng (Au) và Platin (Pt) là kim loại quý trơ, không bị O₂ oxi hóa (thử kết hợp 3 chất <code>Au + HNO3 + HCl</code> hoặc 4 chất <code>Au + O2 + NaCN + H2O</code>!).`;
        }
      }

      eqBuildResult.innerHTML = `<div style="padding:12px 14px; border-radius:10px; background:rgba(255,59,107,0.14); border:1px solid #ff3b6b; color:#fda4af;">⚠ <b>Không xảy ra phản ứng (${parts.length} chất):</b> ${errMsg}</div>`;
      return;
    }

    try {
      const res = solveBalance(found.eq);
      const noteText = found.note || inferPhenomenonNote(res.left, res.right);
      const noteHtml = `<div style="margin-top:4px; padding:10px; border-radius:10px; background:rgba(255,212,59,0.08); border:1px solid rgba(255,212,59,0.3); color:#fde68a;">🔬 <b>Hiện tượng &amp; Chú thích (${res.left.length} chất kết hợp):</b> ${noteText}</div>`;
      eqBuildResult.innerHTML = renderBalancedHtml(res, noteHtml);
    } catch (err) {
      eqBuildResult.innerHTML = `<div style="padding:12px 14px; border-radius:10px; background:rgba(255,59,107,0.14); border:1px solid #ff3b6b; color:#fda4af;">⚠ ${err.message}</div>`;
    }
  }

  function gcdInt(a, b) {
    a = Math.abs(a); b = Math.abs(b);
    while (b) { const t = a % b; a = b; b = t; }
    return a || 1;
  }

  function makeBinaryFormula(symA, valA, symB, valB) {
    const g = gcdInt(valA, valB);
    const cA = valB / g;
    const cB = valA / g;
    return `${symA}${cA > 1 ? cA : ''}${symB}${cB > 1 ? cB : ''}`;
  }

  function getPrimaryValence(el) {
    const m = String(el.ox || '').match(/\+(\d+)/g);
    if (!m || !m.length) return 2;
    const nums = m.map(x => parseInt(x.replace('+', ''), 10)).filter(n => n >= 1 && n <= 7);
    if (el.c === 'alkali') return 1;
    if (el.c === 'alkaline') return 2;
    if (el.n === 26) return 3; // Fe + O2 -> Fe2O3
    if (el.n === 29) return 2; // Cu
    return nums[nums.length - 1] || 2;
  }

  function getSuggestionsForElement(el) {
    const sym = el.s;
    const list = [];

    // 1. Classic presets involving this element (matches free element OR compounds of this element in 2, 3, 4 reactants!)
    const elTokenRe = new RegExp(`(^|[^A-Za-z])${sym}(?![a-z])`);
    BUILD_REACTIONS.forEach(r => {
      const lhs = r.eq.split('->')[0];
      if (elTokenRe.test(lhs)) {
        list.push(r);
      }
    });

    const isMetal = ['alkali', 'alkaline', 'transition', 'post-transition', 'lanthanide', 'actinide'].includes(el.c);
    const v = getPrimaryValence(el);

    if (el.c === 'noble') {
      if (sym === 'Xe') {
        list.push({ key: 'xe+f2', label: 'Xe + F₂', eq: 'Xe + F2 -> XeF4', note: '⚡ Ở nhiệt độ & áp suất cao, khí hiếm Xenon có thể phản ứng với Flo tạo tinh thể XeF₄.' });
      }
      return list;
    }

    const NOBLE_METALS = new Set(['Au', 'Pt']);
    const AFTER_H_METALS = new Set(['Cu', 'Hg', 'Ag', 'Pt', 'Au']);

    if (isMetal || el.c === 'metalloid') {
      const oxide = makeBinaryFormula(sym, v, 'O', 2);
      const chloride = makeBinaryFormula(sym, v, 'Cl', 1);
      const fluoride = makeBinaryFormula(sym, v, 'F', 1);
      const bromide = makeBinaryFormula(sym, v, 'Br', 1);
      const iodide = makeBinaryFormula(sym, v, 'I', 1);
      const sulfide = makeBinaryFormula(sym, v, 'S', 2);

      if (!NOBLE_METALS.has(sym) && !list.some(r => r.eq.includes('+ O2'))) {
        const flameNote = sym === 'Na' ? 'cháy với ngọn lửa màu vàng rực' : sym === 'K' ? 'cháy với ngọn lửa màu tím hoa cà' : sym === 'Mg' ? 'cháy với ánh sáng trắng chói lòa' : sym === 'Ca' ? 'cháy với ngọn lửa màu đỏ cam' : sym === 'Cu' ? 'bề mặt chuyển sang màu đen (CuO)' : sym === 'Fe' ? 'cháy sáng tạo tia lửa bắn ra (oxit sắt)' : 'kết hợp với oxi tạo lớp oxit';
        list.push({ key: `${sym.toLowerCase()}+o2`, label: `${sym} + O₂`, eq: `${sym} + O2 -> ${oxide}`, note: `🔥 Điều kiện: Đun nóng (t°). Hiện tượng: ${el.vi} ${flameNote}, tỏa nhiệt và tạo chất rắn oxit ${formatChemSub(oxide)}.` });
      }
      if (!list.some(r => r.eq.includes('+ Cl2'))) {
        const clNote = sym === 'Fe' ? 'cháy sáng tạo khói màu nâu đỏ FeCl₃' : sym === 'Cu' ? 'tạo khói màu nâu vàng CuCl₂, hòa tan thành dung dịch xanh lục' : sym === 'Na' ? 'cháy sáng rực tạo khói trắng muối NaCl' : `tạo muối clorua ${formatChemSub(chloride)}`;
        list.push({ key: `${sym.toLowerCase()}+cl2`, label: `${sym} + Cl₂`, eq: `${sym} + Cl2 -> ${chloride}`, note: `🧪 Điều kiện: Thường hoặc đun nhẹ. Hiện tượng: Khí Clo màu vàng lục nhạt dần, ${el.vi} ${clNote}.` });
      }
      list.push({ key: `${sym.toLowerCase()}+f2`, label: `${sym} + F₂`, eq: `${sym} + F2 -> ${fluoride}`, note: `⚡ Điều kiện: Nhiệt độ thường. Hiện tượng: Flo có tính oxi hóa cực mạnh, phản ứng tỏa nhiệt nhanh với ${el.vi} tạo muối florua ${formatChemSub(fluoride)}.` });
      list.push({ key: `${sym.toLowerCase()}+br2`, label: `${sym} + Br₂`, eq: `${sym} + Br2 -> ${bromide}`, note: `🧪 Điều kiện: Thường / đun nhẹ. Hiện tượng: Dung dịch/hơi Brom màu nâu đỏ nhạt dần khi tác dụng với ${el.vi}, tạo muối ${formatChemSub(bromide)}.` });
      list.push({ key: `${sym.toLowerCase()}+i2`, label: `${sym} + I₂`, eq: `${sym} + I2 -> ${iodide}`, note: `🧪 Điều kiện: Đun nóng nhẹ (hoặc vài giọt nước xúc tác). Hiện tượng: Hơi Iot màu tím nhạt dần, phản ứng tỏa nhiệt tạo muối iotua ${formatChemSub(iodide)}.` });
      if (!NOBLE_METALS.has(sym)) {
        list.push({ key: `${sym.toLowerCase()}+s`, label: `${sym} + S`, eq: `${sym} + S -> ${sulfide}`, note: `🔥 Điều kiện: Đun nóng (t°). Hiện tượng: Hỗn hợp ${el.vi} và bột lưu huỳnh vàng nóng đỏ, tỏa nhiệt tạo chất rắn sunfua ${formatChemSub(sulfide)}.` });
      }
      if (isMetal && !AFTER_H_METALS.has(sym) && !list.some(r => r.eq.includes('+ HCl'))) {
        const hclV = el.n === 26 ? 2 : v;
        const hclSalt = makeBinaryFormula(sym, hclV, 'Cl', 1);
        list.push({ key: `${sym.toLowerCase()}+hcl`, label: `${sym} + HCl`, eq: `${sym} + HCl -> ${hclSalt} + H2`, note: `🫧 Điều kiện: Nhiệt độ thường. Hiện tượng: ${el.vi} tan dần trong dung dịch axit HCl, sủi bọt khí không màu H₂ ↑ và tỏa nhiệt.` });
      }
      if (isMetal && !AFTER_H_METALS.has(sym)) {
        const so4Salt = v % 2 === 0
          ? `${sym}${v > 2 ? `(SO4)${v / 2}` : 'SO4'}`
          : `${sym}2(SO4)${v > 1 ? v : ''}`;
        const finalSalt = el.n === 26 ? 'FeSO4' : so4Salt;
        list.push({ key: `${sym.toLowerCase()}+h2so4`, label: `${sym} + H₂SO₄`, eq: `${sym} + H2SO4 -> ${finalSalt} + H2`, note: `🫧 Điều kiện: Axit H₂SO₄ loãng, nhiệt độ thường. Hiện tượng: ${el.vi} tan dần, sủi bọt khí không màu H₂ ↑ và tạo dung dịch muối sunfat ${formatChemSub(finalSalt)}.` });
      }
      if (['Li', 'Mg', 'Ca', 'Al'].includes(sym)) {
        const nitride = makeBinaryFormula(sym, v, 'N', 3);
        list.push({ key: `${sym.toLowerCase()}+n2`, label: `${sym} + N₂`, eq: `${sym} + N2 -> ${nitride}`, note: `🔥 Điều kiện: Nhiệt độ cao (t°). Hiện tượng: ${el.vi} kết hợp trực tiếp với khí nitơ tạo chất rắn nitrua ${formatChemSub(nitride)} (dễ thủy phân tạo mùi khai NH₃).` });
      }

      if (el.c === 'alkali' && !list.some(r => r.eq.includes('+ H2O'))) {
        list.push({ key: `${sym.toLowerCase()}+h2o`, label: `${sym} + H₂O`, eq: `${sym} + H2O -> ${sym}OH + H2`, note: `⚡ Điều kiện: Nhiệt độ thường. Hiện tượng: ${el.vi} nóng chảy thành giọt tròn chạy trên mặt nước, tỏa nhiệt mạnh (có thể bốc cháy), sủi bọt khí H₂ ↑ và tạo dung dịch kiềm làm xanh quỳ tím.` });
      } else if (el.c === 'alkaline' && el.n !== 4 && el.n !== 12 && !list.some(r => r.eq.includes('+ H2O'))) {
        list.push({ key: `${sym.toLowerCase()}+h2o`, label: `${sym} + H₂O`, eq: `${sym} + H2O -> ${sym}(OH)2 + H2`, note: `🫧 Điều kiện: Nhiệt độ thường. Hiện tượng: ${el.vi} tan dần trong nước, sủi bọt khí H₂ ↑ và tạo dung dịch bazơ ${sym}(OH)₂ (có thể vẩn đục nhẹ nếu ít tan).` });
      }

      // Dynamic 3-reactant suggestions for metals/metalloids
      if (isMetal && !NOBLE_METALS.has(sym)) {
        const k3O2 = `${sym.toLowerCase()}+o2+hcl`;
        if (!list.some(r => r.key === k3O2)) {
          list.push({ key: k3O2, label: `${sym} + O₂ + HCl`, eq: `${sym} + O2 + HCl -> ${chloride} + H2O`, note: `🧪 Điều kiện: Sục khí O₂ vào dung dịch HCl (đun nhẹ). Hiện tượng: ${el.vi} bị oxi hóa và hòa tan tạo dung dịch muối ${formatChemSub(chloride)}.` });
        }
      }
      if (isMetal && !['Na', 'K', 'Li', 'Rb', 'Cs', 'Fr', 'Ba', 'Ca', 'Ra'].includes(sym)) {
        const oh = makeHydroxideFormula(sym, v);
        const k3Nh3 = `${chloride.toLowerCase()}+nh3+h2o`;
        if (!list.some(r => r.key === k3Nh3)) {
          list.push({ key: k3Nh3, label: `${formatChemSub(chloride)} + NH₃ + H₂O`, eq: `${chloride} + NH3 + H2O -> ${oh} + NH4Cl`, note: `❄️ Điều kiện: Nhỏ dung dịch amoniac vào muối của ${el.vi}. Hiện tượng: Xuất hiện kết tủa hiđroxit ${formatChemSub(oh)} ↓.` });
        }
        // Dynamic 4-reactant double-precipitation suggestion
        const sulf = makeSulfateFormula(sym, v);
        const k4Ba = `${sulf.toLowerCase()}+bacl2+nh3+h2o`;
        if (!list.some(r => r.key === k4Ba)) {
          list.push({ key: k4Ba, label: `${formatChemSub(sulf)} + BaCl₂ + NH₃ + H₂O`, eq: `${sulf} + BaCl2 + NH3 + H2O -> ${oh} + BaSO4 + NH4Cl`, note: `❄️ Điều kiện: Trộn 4 chất trong dung dịch ở nhiệt độ thường. Hiện tượng: Tạo kết tủa kép gồm BaSO₄ ↓ trắng bền và kết tủa ${formatChemSub(oh)} ↓.` });
        }
        if (v === 2) {
          const k4Co2 = `${chloride.toLowerCase()}+nh3+co2+h2o`;
          if (!list.some(r => r.key === k4Co2)) {
            list.push({ key: k4Co2, label: `${formatChemSub(chloride)} + NH₃ + CO₂ + H₂O`, eq: `${chloride} + NH3 + CO2 + H2O -> ${sym}CO3 + NH4Cl`, note: `❄️ Điều kiện: Sục đồng thời NH₃ và CO₂ vào dung dịch ${formatChemSub(chloride)}. Hiện tượng: Xuất hiện kết tủa muối cacbonat ${sym}CO₃ ↓ màu trắng.` });
          }
        }
      } else if (el.c === 'alkali') {
        const k3Cu = `${sym.toLowerCase()}+h2o+cuso4`;
        if (!list.some(r => r.key === k3Cu)) {
          list.push({ key: k3Cu, label: `${sym} + H₂O + CuSO₄`, eq: `${sym} + H2O + CuSO4 -> Cu(OH)2 + ${sym}2SO4 + H2`, note: `⚡🔵 Điều kiện: Cho ${el.vi} vào dung dịch CuSO₄. Hiện tượng: ${el.vi} phản ứng mãnh liệt với nước sủi bọt khí H₂ ↑, kiềm tạo ra kết hợp với Cu²⁺ sinh kết tủa xanh lam Cu(OH)₂ ↓.` });
        }
        const k4Solvay = `nh3+co2+h2o+${sym.toLowerCase()}cl`;
        if (!list.some(r => r.key === k4Solvay)) {
          list.push({ key: k4Solvay, label: `NH₃ + CO₂ + H₂O + ${sym}Cl`, eq: `NH3 + CO2 + H2O + ${sym}Cl -> ${sym}HCO3 + NH4Cl`, note: `❄️ Điều kiện: Dung dịch ${sym}Cl bão hòa lạnh (tương tự quy trình Solvay). Hiện tượng: Tạo muối hiđrocacbonat ${sym}HCO₃ và NH₄Cl.` });
        }
      }
    } else if (el.c === 'nonmetal') {
      const partners = [
        { p: 'O2', cond: sym !== 'O' && sym !== 'F', eq: sym === 'H' ? 'H2 + O2 -> H2O' : sym === 'C' ? 'C + O2 -> CO2' : sym === 'S' ? 'S + O2 -> SO2' : sym === 'P' ? 'P + O2 -> P2O5' : sym === 'N' ? 'N2 + O2 -> NO' : null, note: sym === 'H' ? '💥 Điều kiện: Đốt cháy / tia lửa điện. Hiện tượng: Hỗn hợp H₂ và O₂ (tỉ lệ 2:1) nổ mạnh, tạo giọt nước ngưng tụ.' : sym === 'C' ? '🔥 Điều kiện: Đốt nóng. Hiện tượng: Than cháy đỏ hồng trong oxi, tỏa nhiều nhiệt, tạo khí CO₂ không màu làm đục nước vôi trong.' : sym === 'S' ? '🔥 Điều kiện: Đốt nóng. Hiện tượng: Lưu huỳnh cháy với ngọn lửa màu xanh lam nhạt trong O₂, sinh ra khí SO₂ có mùi hắc.' : sym === 'P' ? '☁️ Điều kiện: Đốt nóng. Hiện tượng: Photpho cháy sáng rực, tạo khói trắng dày đặc P₂O₅ tan được trong nước.' : '⚡ Điều kiện: Tia lửa điện (~3000 °C). Hiện tượng: Sinh ra khí NO không màu, sau đó hóa nâu đỏ ngoài không khí.' },
        { p: 'H2', cond: sym !== 'H', eq: sym === 'O' ? 'H2 + O2 -> H2O' : sym === 'N' ? 'N2 + H2 -> NH3' : sym === 'S' ? 'H2 + S -> H2S' : sym === 'Cl' ? 'H2 + Cl2 -> HCl' : sym === 'F' ? 'H2 + F2 -> HF' : sym === 'Br' ? 'H2 + Br2 -> HBr' : sym === 'I' ? 'H2 + I2 -> HI' : sym === 'C' ? 'C + H2 -> CH4' : null, note: sym === 'Cl' ? '💥 Điều kiện: Chiếu sáng / đốt. Hiện tượng: Hỗn hợp nổ nhẹ, màu vàng lục của Clo biến mất, tạo khí HCl tan mạnh trong nước.' : sym === 'F' ? '💥 Điều kiện: Ngay trong bóng tối ở nhiệt độ rất thấp. Hiện tượng: Nổ cực mạnh tạo khí HF.' : sym === 'S' ? '🫧 Điều kiện: Đun nóng (~350 °C). Hiện tượng: Tạo khí H₂S không màu có mùi trứng thối đặc trưng.' : sym === 'N' ? '🧪 Điều kiện: 450 °C, áp suất cao, xúc tác Fe. Hiện tượng: Tạo khí NH₃ có mùi khai đặc trưng, làm xanh quỳ tím ẩm.' : `🧪 Điều kiện: Đun nóng / xúc tác. Hiện tượng: ${el.vi} kết hợp với H₂ tạo hợp chất khí hiđrua.` },
        { p: 'Na', cond: true, eq: sym === 'H' ? 'Na + H2 -> NaH' : sym === 'O' ? 'Na + O2 -> Na2O' : sym === 'S' ? 'Na + S -> Na2S' : ['F','Cl','Br','I'].includes(sym) ? `Na + ${sym}2 -> Na${sym}` : null, note: `⚡ Điều kiện: Nhiệt độ thường hoặc đun nhẹ. Hiện tượng: Natri phản ứng rất mạnh (thường cháy với ngọn lửa vàng) với ${el.vi}, tạo tinh thể muối ion màu trắng.` },
        { p: 'Fe', cond: ['O','S','Cl','F','Br'].includes(sym), eq: sym === 'O' ? 'Fe + O2 -> Fe2O3' : sym === 'S' ? 'Fe + S -> FeS' : `Fe + ${sym}2 -> Fe${sym}3`, note: sym === 'S' ? '🔥 Điều kiện: Đun nóng. Hiện tượng: Hỗn hợp Fe và S cháy đỏ rực lan tỏa, tạo chất rắn FeS màu đen xám.' : sym === 'Cl' ? '🔥 Điều kiện: Đun nhẹ. Hiện tượng: Dây sắt cháy sáng trong khí Clo tạo khói màu nâu đỏ FeCl₃.' : `🔥 Điều kiện: Đun nóng. Hiện tượng: Sắt phản ứng với ${el.vi} tạo hợp chất sắt hóa trị cao.` },
        { p: 'Cu', cond: ['O','S','Cl','F'].includes(sym), eq: sym === 'O' ? 'Cu + O2 -> CuO' : sym === 'S' ? 'Cu + S -> CuS' : `Cu + ${sym}2 -> Cu${sym}2`, note: sym === 'O' ? '🔥 Điều kiện: Đun nóng. Hiện tượng: Lá đồng màu đỏ chuyển dần sang lớp oxit CuO màu đen.' : sym === 'S' ? '🔥 Điều kiện: Đun nóng. Hiện tượng: Đồng cháy trong hơi lưu huỳnh tạo chất rắn CuS màu đen.' : `🔥 Điều kiện: Đun nóng. Hiện tượng: Đồng tác dụng với ${el.vi} tạo muối đồng(II).` }
      ];
      partners.forEach(item => {
        if (item.cond && item.eq) {
          list.push({ key: `${sym.toLowerCase()}+${item.p.toLowerCase()}`, label: `${sym} + ${formatChemSub(item.p)}`, eq: item.eq, note: item.note });
        }
      });
    }

    return list;
  }

  function openReactionForElement(el) {
    eqModal.classList.remove('hidden');
    document.querySelectorAll('.eq-tab').forEach(t => t.classList.toggle('active', t.dataset.eqtab === 'build'));
    document.getElementById('eqBalancePane').classList.add('hidden');
    document.getElementById('eqBuildPane').classList.remove('hidden');

    activeReactantCountFilter = 'all';
    document.querySelectorAll('#eqCountFilterBar button[data-rcount]').forEach(b => b.classList.toggle('active', b.dataset.rcount === 'all'));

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
      eqBuildInput.value = `${el.s}`;
      eqBuildResult.innerHTML = `<span style="color:#b35cff">⚛️ <b>${el.vi} (${el.s})</b> là khí hiếm trơ / nguyên tố siêu nặng, hầu như không tham gia phản ứng hóa học thông thường.</span>`;
    }
  }

  eqModeBtn.addEventListener('click', () => {
    eqModal.classList.remove('hidden');
    runBalance();
  });
  closeEqBtn.addEventListener('click', () => eqModal.classList.add('hidden'));
  eqModal.addEventListener('click', (e) => { if (e.target === eqModal) eqModal.classList.add('hidden'); });
  eqSolveBtn.addEventListener('click', runBalance);
  eqInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') runBalance(); });
  document.querySelectorAll('#eqSampleChips button').forEach(btn => {
    btn.addEventListener('click', () => {
      eqInput.value = btn.dataset.eq;
      runBalance();
    });
  });

  document.querySelectorAll('.eq-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.eq-tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      const isBal = tab.dataset.eqtab === 'balance';
      document.getElementById('eqBalancePane').classList.toggle('hidden', !isBal);
      document.getElementById('eqBuildPane').classList.toggle('hidden', isBal);
      if (!isBal) runBuildEquation();
    });
  });
  eqBuildBtn.addEventListener('click', () => runBuildEquation());
  eqBuildInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') runBuildEquation(); });
  populateBuildPresets();

  // ==================== WEB AUDIO SYNTH ====================
  let soundEnabled = false;
  let audioCtx = null;
  const soundToggleBtn = document.getElementById('soundToggleBtn');

  function playElementTone(atomicNum) {
    if (!soundEnabled) return;
    try {
      if (!audioCtx) {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      }
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      const freq = 220 * Math.pow(2, ((atomicNum % 36) / 18));
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
      gain.gain.setValueAtTime(0.08, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 0.25);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.26);
    } catch (e) {}
  }

  soundToggleBtn.addEventListener('click', () => {
    soundEnabled = !soundEnabled;
    soundToggleBtn.classList.toggle('active', soundEnabled);
    soundToggleBtn.innerHTML = soundEnabled ? '<span>🔊</span>' : '<span>🔇</span>';
    if (soundEnabled) playElementTone(12);
  });

  // ==================== LAB / COMPOUND MIXER (2 - 4 ELEMENTS) ====================
  const labModeBtn = document.getElementById('labModeBtn');
  const labModal = document.getElementById('labModal');
  const closeLabBtn = document.getElementById('closeLabBtn');
  const labSelectA = document.getElementById('labSelectA');
  const labSelectB = document.getElementById('labSelectB');
  const labSelectC = document.getElementById('labSelectC');
  const labSelectD = document.getElementById('labSelectD');
  const labPlusC = document.getElementById('labPlusC');
  const labPlusD = document.getElementById('labPlusD');
  const labAnalyzeBtn = document.getElementById('labAnalyzeBtn');
  const labResult = document.getElementById('labResult');
  const labPresetChips = document.getElementById('labPresetChips');
  let labElementCount = 2;

  const FAMOUS_COMBOS = [
    // 2 nguyên tố
    { syms: ['H','O'], formula: 'H₂O (Nước)', eq: '2H₂ + O₂ → 2H₂O', note: '💥 Hiện tượng: Đốt hỗn hợp H₂ và O₂ gây nổ mạnh, tỏa nhiệt lớn và ngưng tụ hơi nước trên thành bình.' },
    { syms: ['Na','Cl'], formula: 'NaCl (Muối ăn)', eq: '2Na + Cl₂ → 2NaCl', note: '🔥 Hiện tượng: Natri cháy sáng vàng rực trong khí Clo vàng lục, tạo khói trắng tinh thể muối ăn NaCl.' },
    { syms: ['Fe','O'], formula: 'Fe₂O₃ / Fe₃O₄ (Oxit sắt)', eq: '3Fe + 2O₂ → Fe₃O₄', note: '✨ Hiện tượng: Dây sắt cháy sáng trong khí oxi, bắn ra các hạt nóng chảy màu nâu đen (Fe₃O₄).' },
    { syms: ['C','O'], formula: 'CO₂ (Khí cacbonic)', eq: 'C + O₂ → CO₂', note: '🔥 Hiện tượng: Than cháy đỏ rực trong oxi, tỏa nhiều nhiệt, tạo khí CO₂ không màu làm đục nước vôi trong.' },
    { syms: ['N','H'], formula: 'NH₃ (Amoniac)', eq: 'N₂ + 3H₂ ⇌ 2NH₃', note: '🧪 Hiện tượng: Ở 450 °C, áp suất cao và xúc tác sắt, tạo khí NH₃ không màu, mùi khai, làm xanh quỳ tím ẩm.' },
    { syms: ['Mg','O'], formula: 'MgO (Magie oxit)', eq: '2Mg + O₂ → 2MgO', note: '⚡ Hiện tượng: Magie cháy với ngọn lửa trắng chói lòa, tạo bột trắng mịn MgO.' },
    // 3 nguyên tố
    { syms: ['Na','O','H'], formula: 'NaOH (Natri hiđroxit / Xút)', eq: '2Na + 2H₂O → 2NaOH + H₂↑', note: '⚡ Hiện tượng: Chất rắn trắng hút ẩm mạnh, tan trong nước tỏa rất nhiều nhiệt, tạo dung dịch kiềm ăn da.' },
    { syms: ['H','S','O'], formula: 'H₂SO₄ (Axit sunfuric)', eq: 'SO₃ + H₂O → H₂SO₄', note: '🔥 Hiện tượng: Chất lỏng sánh như dầu, háo nước cực mạnh (làm hóa than đường/giấy), tỏa nhiệt lớn khi pha loãng.' },
    { syms: ['Ca','C','O'], formula: 'CaCO₃ (Canxi cacbonat / Đá vôi)', eq: 'CaO + CO₂ → CaCO₃', note: '❄️ Hiện tượng: Chất rắn kết tủa màu trắng không tan trong nước, sủi bọt mạnh khi gặp axit.' },
    { syms: ['K','Mn','O'], formula: 'KMnO₄ (Kali pemanganat / Thuốc tím)', eq: '2K₂MnO₄ + Cl₂ → 2KMnO₄ + 2KCl', note: '🟣 Hiện tượng: Tinh thể màu tím đen ánh kim, tan trong nước cho dung dịch màu tím hồng có tính oxi hóa sát khuẩn mạnh.' },
    { syms: ['Cu','S','O'], formula: 'CuSO₄ (Đồng(II) sunfat)', eq: '2Cu + 2H₂SO₄ + O₂ → 2CuSO₄ + 2H₂O', note: '🔵 Hiện tượng: Tinh thể khan màu trắng, khi hút ẩm/tan trong nước chuyển ngay sang màu xanh lam rực rỡ.' },
    { syms: ['N','H','Cl'], formula: 'NH₄Cl (Amoni clorua)', eq: 'NH₃ + HCl → NH₄Cl', note: '☁️ Hiện tượng: Tạo đám "khói trắng" dày đặc gồm các hạt tinh thể muối NH₄Cl lơ lửng khi hai khí gặp nhau.' },
    // 4 nguyên tố
    { syms: ['Na','H','C','O'], formula: 'NaHCO₃ (Baking Soda)', eq: 'NH₃ + CO₂ + H₂O + NaCl → NaHCO₃↓ + NH₄Cl', note: '❄️🫧 Hiện tượng: Bột trắng ít tan kết tinh trong quy trình Solvay; sủi bọt khí CO₂ ↑ khi đun nóng hoặc gặp axit.' },
    { syms: ['K','Al','S','O'], formula: 'KAl(SO₄)₂ (Phèn chua)', eq: 'K₂SO₄ + Al₂(SO₄)₃ → 2KAl(SO₄)₂', note: '💧 Hiện tượng: Tinh thể trong suốt vị chát, thủy phân tạo màng keo Al(OH)₃ kéo lắng cặn bẩn làm trong nước đục.' },
    { syms: ['C','H','O','N'], formula: 'CO(NH₂)₂ (Urê) / Axit amin', eq: 'CO₂ + 2NH₃ → (NH₂)₂CO + H₂O', note: '🌱 Hiện tượng: Tinh thể trắng dễ tan trong nước (ở áp suất & nhiệt độ cao), là phân đạm giàu nitơ nhất (46% N).' },
    { syms: ['Cu','O','C','H'], formula: 'Cu₂(OH)₂CO₃ (Gỉ đồng xanh Malachite)', eq: '2Cu + O₂ + CO₂ + H₂O → Cu₂(OH)₂CO₃', note: '🟢 Hiện tượng: Đồng để lâu trong không khí ẩm có CO₂ chuyển bề mặt thành lớp gỉ màu xanh lục ngọc bích.' },
    { syms: ['Ca','H','P','O'], formula: 'Ca(H₂PO₄)₂ (Supephotphat kép)', eq: 'Ca₃(PO₄)₂ + 4H₃PO₄ → 3Ca(H₂PO₄)₂', note: '🌾 Hiện tượng: Muối axit dễ tan hoàn toàn trong nước, cung cấp lân và canxi trực tiếp cho rễ cây.' },
    { syms: ['Fe','K','C','N'], formula: 'K₄[Fe(CN)₆] (Kali feroxyanua)', eq: 'FeSO₄ + 6KCN → K₄[Fe(CN)₆] + K₂SO₄', note: '🟦 Hiện tượng: Tinh thể màu vàng chanh; nhỏ vào muối Fe³⁺ lập tức xuất hiện kết tủa Xanh Phổ (Prussian Blue) đậm.' }
  ];

  function setLabCount(cnt) {
    labElementCount = cnt;
    document.querySelectorAll('.lab-count-btns button').forEach(b => b.classList.toggle('active', Number(b.dataset.labcount) === cnt));
    labPlusC.classList.toggle('hidden', cnt < 3);
    labSelectC.classList.toggle('hidden', cnt < 3);
    labPlusD.classList.toggle('hidden', cnt < 4);
    labSelectD.classList.toggle('hidden', cnt < 4);
  }

  document.querySelectorAll('.lab-count-btns button').forEach(btn => {
    btn.addEventListener('click', () => {
      setLabCount(Number(btn.dataset.labcount));
      analyzeLabPair();
    });
  });

  function populateLabSelects() {
    const opts = elements.map(e => `<option value="${e.n}">${e.n}. ${e.s} — ${e.vi}</option>`).join('');
    labSelectA.innerHTML = opts;
    labSelectB.innerHTML = opts;
    labSelectC.innerHTML = opts;
    labSelectD.innerHTML = opts;
    labSelectA.value = '11'; // Na
    labSelectB.value = '17'; // Cl
    labSelectC.value = '8';  // O
    labSelectD.value = '6';  // C

    labPresetChips.innerHTML = FAMOUS_COMBOS.map((item, idx) => {
      return `<button class="preset-chip" data-cidx="${idx}"><span class="rcount-tag">${item.syms.length}</span>${item.syms.join(' + ')} → ${item.formula.split(' ')[0]}</button>`;
    }).join('');

    labPresetChips.querySelectorAll('.preset-chip').forEach(btn => {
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
      });
    });
  }

  function synthesizeMultiElementInfo(chosen) {
    const syms = chosen.map(e => e.s);
    const symKey = [...syms].sort().join('+');
    const famous = FAMOUS_COMBOS.find(c => [...c.syms].sort().join('+') === symKey);
    if (famous) return { ok: true, ...famous };

    const metalCats = new Set(['alkali', 'alkaline', 'transition', 'post-transition', 'lanthanide', 'actinide']);
    const metals = chosen.filter(e => metalCats.has(e.c));
    const nonmetals = chosen.filter(e => !metalCats.has(e.c) && e.c !== 'noble');

    // Duplicate check
    if (new Set(syms).size < syms.length) {
      return { ok: false, err: 'Bạn đang chọn trùng nguyên tố! Hãy chọn các nguyên tố khác nhau để ghép hợp chất.' };
    }
    // Noble gas check
    const noble = chosen.find(e => e.c === 'noble');
    if (noble && !(chosen.length === 2 && syms.includes('Xe') && syms.includes('F'))) {
      return { ok: false, err: `Khí hiếm ${noble.vi} (${noble.s}) có lớp vỏ electron bão hòa bền vững, không thể ghép tạo hợp chất với tổ hợp này.` };
    }
    // All metals -> Alloy
    if (metals.length === chosen.length) {
      const alloyNote = (syms.includes('Fe') && syms.includes('Cr') && syms.includes('Ni'))
        ? '✨ Hiện tượng & Ứng dụng: Nấu chảy tạo Thép không gỉ (Inox) sáng bóng, siêu bền và chống ăn mòn.'
        : `🔥 Hiện tượng: Khi nung nóng chảy cùng nhau rồi làm nguội, ${chosen.map(e => e.vi).join(', ')} hòa tan vật lý tạo thành Hợp kim đa nguyên tố mang liên kết kim loại (không tạo phân tử hóa học mới).`;
      return { ok: true, formula: `Hợp kim ${syms.join('–')}`, eq: `${syms.join(' + ')} (nóng chảy) → Hợp kim ${syms.join('-')}`, note: alloyNote };
    }

    // 2 elements dynamic binary compound
    if (chosen.length === 2 && metals.length === 1 && nonmetals.length === 1) {
      const m = metals[0];
      const nm = nonmetals[0];
      const vM = getPrimaryValence(m);
      const nmValMap = { F: 1, Cl: 1, Br: 1, I: 1, O: 2, S: 2, Se: 2, N: 3, P: 3, C: 4, H: 1, Si: 4, B: 3 };
      const vN = nmValMap[nm.s] || 2;
      const comp = makeBinaryFormula(m.s, vM, nm.s, vN);
      const diatomic = ['O', 'F', 'Cl', 'Br', 'I', 'N', 'H'].includes(nm.s) ? `${nm.s}₂` : nm.s;
      return {
        ok: true,
        formula: `${formatChemSub(comp)} (Muối / Oxit của ${m.vi})`,
        eq: `${m.s} + ${diatomic} → ${formatChemSub(comp)} (đã khái quát tỉ lệ hóa trị ${vM}:${vN})`,
        note: `🔥 Hiện tượng: Kim loại ${m.vi} nhường electron cho phi kim ${nm.vi} khi đun nóng, tỏa nhiệt tạo chất rắn tinh thể ${formatChemSub(comp)}.`
      };
    }

    // 3 elements dynamic prediction
    if (chosen.length === 3) {
      // Metal + O + H -> Hydroxide M(OH)v
      if (metals.length === 1 && syms.includes('O') && syms.includes('H')) {
        const m = metals[0];
        const v = getPrimaryValence(m);
        const oh = formatChemSub(makeHydroxideFormula(m.s, v));
        const solNote = m.c === 'alkali' || ['Ba', 'Ca', 'Sr'].includes(m.s)
          ? `💧 Hiện tượng: Tạo bazơ kiềm ${oh} tan trong nước, làm quỳ tím hóa xanh và phenolphtalein hóa hồng.`
          : `❄️ Hiện tượng: Tạo hiđroxit không tan ${oh} ↓ kết tủa trong nước (bị nhiệt phân lại thành oxit và hơi nước khi nung nóng).`;
        return { ok: true, formula: `${oh} (${m.vi} hiđroxit)`, eq: `${m.s}ⁿ⁺ + ${v}OH⁻ → ${oh}`, note: solNote };
      }

      // Metal + Oxy-nonmetal (S/C/N/P/Cl/Si) + O -> Oxyacid salt
      const oxAnions = {
        S: { f: 'SO4', v: 2, name: 'sunfat' },
        C: { f: 'CO3', v: 2, name: 'cacbonat' },
        N: { f: 'NO3', v: 1, name: 'nitrat' },
        P: { f: 'PO4', v: 3, name: 'photphat' },
        Cl: { f: 'ClO3', v: 1, name: 'clorat' },
        Si: { f: 'SiO3', v: 2, name: 'silicat' }
      };
      const centerNm = nonmetals.find(e => e.s !== 'O' && oxAnions[e.s]);
      if (metals.length === 1 && syms.includes('O') && centerNm) {
        const m = metals[0];
        const vM = getPrimaryValence(m);
        const an = oxAnions[centerNm.s];
        const g = gcdInt(vM, an.v);
        const cM = an.v / g;
        const cA = vM / g;
        const rawSalt = `${m.s}${cM > 1 ? cM : ''}${cA > 1 ? `(${an.f})${cA}` : an.f}`;
        const fSalt = formatChemSub(rawSalt);
        const precip = (an.f === 'CO3' || an.f === 'PO4' || an.f === 'SiO3') && m.c !== 'alkali'
          ? `chất rắn kết tủa ít tan trong nước (${fSalt} ↓)`
          : (an.f === 'SO4' && ['Ba', 'Pb'].includes(m.s))
            ? `kết tủa trắng bền không tan trong axit (${fSalt} ↓)`
            : `muối tinh thể ion tan tốt trong nước`;
        return {
          ok: true,
          formula: `${fSalt} (${m.vi} ${an.name})`,
          eq: `Cấu trúc gồm ion kim loại ${m.s} và gốc axit ${formatChemSub(an.f)}`,
          note: `🧪 Hiện tượng & Tính chất: Tổ hợp 3 nguyên tố tạo ${precip}, vừa có liên kết Ion (giữa ${m.s} và gốc axit) vừa có liên kết Cộng hóa trị (giữa ${centerNm.s} và O).`
        };
      }

      // H + Oxy-nonmetal + O -> Oxyacid
      const oxyAcids = {
        S: { f: 'H₂SO₄ (Axit sunfuric)', note: '🔥 Chất lỏng sánh háo nước mạnh, làm đỏ quỳ tím, tan tỏa nhiệt lớn.' },
        N: { f: 'HNO₃ (Axit nitric)', note: '💨 Chất lỏng bốc khói trong không khí ẩm, tính oxi hóa rất mạnh.' },
        C: { f: 'H₂CO₃ (Axit cacbonic)', note: '🫧 Axit yếu không bền trong nước giải khát có ga, dễ phân hủy sủi bọt khí CO₂ ↑.' },
        P: { f: 'H₃PO₄ (Axit photphoric)', note: '💧 Tinh thể/dung dịch sánh không màu, axit trung bình dùng sản xuất phân lân.' },
        Cl: { f: 'HClO / HClO₄ (Axit chứa oxi của Clo)', note: '⚡ Có tính oxi hóa và tẩy màu cực mạnh.' }
      };
      const acidNm = nonmetals.find(e => !['H', 'O'].includes(e.s) && oxyAcids[e.s]);
      if (syms.includes('H') && syms.includes('O') && acidNm) {
        return { ok: true, formula: oxyAcids[acidNm.s].f, eq: `Hợp chất axit có oxi của ${acidNm.vi}`, note: oxyAcids[acidNm.s].note };
      }
    }

    // 4 elements dynamic prediction
    if (chosen.length === 4) {
      // Metal + H + (C / S / P) + O -> Acid salt (MHCO3, MHSO4, MH2PO4)
      const acidSalts = {
        C: { f: 'HCO3', v: 1, name: 'hiđrocacbonat', note: '🫧 Muối axit dễ bị nhiệt phân hoặc tác dụng với axit tạo sủi bọt khí CO₂ ↑ mạnh.' },
        S: { f: 'HSO4', v: 1, name: 'hiđrosunfat', note: '🧪 Muối axit tan tốt trong nước, môi trường dung dịch có tính axit mạnh làm đỏ quỳ tím.' },
        P: { f: 'H2PO4', v: 1, name: 'đihiđrophotphat', note: '🌱 Muối axit tan tốt trong nước, thành phần quan trọng của phân lân supephotphat.' }
      };
      const asNm = nonmetals.find(e => !['H', 'O'].includes(e.s) && acidSalts[e.s]);
      if (metals.length === 1 && syms.includes('H') && syms.includes('O') && asNm) {
        const m = metals[0];
        const vM = getPrimaryValence(m);
        const as = acidSalts[asNm.s];
        const rawSalt = `${m.s}${vM > 1 ? `(${as.f})${vM}` : as.f}`;
        const fSalt = formatChemSub(rawSalt);
        return {
          ok: true,
          formula: `${fSalt} (${m.vi} ${as.name})`,
          eq: `Tổ hợp 4 nguyên tố (${m.s}, H, ${asNm.s}, O) tạo muối axit`,
          note: `${as.note} (Công thức tiêu biểu: ${fSalt}).`
        };
      }

      // 2 Metals + S + O -> Double sulfate salt (Alum / Tutton salt)
      if (metals.length === 2 && syms.includes('S') && syms.includes('O')) {
        const [m1, m2] = metals;
        const v1 = getPrimaryValence(m1);
        const v2 = getPrimaryValence(m2);
        const sumV = v1 + v2;
        const rawDouble = sumV % 2 === 0
          ? `${m1.s}${m2.s}(SO4)${sumV / 2}`
          : `${m1.s}2${m2.s}2(SO4)${sumV}`;
        const fDouble = formatChemSub(rawDouble);
        return {
          ok: true,
          formula: `${fDouble} (Muối sunfat kép ${m1.vi}–${m2.vi})`,
          eq: `Kết tinh đồng thời muối sunfat của ${m1.s} và ${m2.s}`,
          note: `💎 Hiện tượng: Khi cô cạn dung dịch chứa hai muối sunfat, chúng kết tinh tạo tinh thể muối kép loại phèn (${fDouble}) bền vững.`
        };
      }

      // Metal + O + C + H -> Basic carbonate M2(OH)2CO3 (for divalent metals)
      if (metals.length === 1 && syms.includes('O') && syms.includes('C') && syms.includes('H') && getPrimaryValence(metals[0]) === 2) {
        const m = metals[0];
        const fBasic = formatChemSub(`${m.s}2(OH)2CO3`);
        return {
          ok: true,
          formula: `${fBasic} (${m.vi} cacbonat bazơ)`,
          eq: `2${m.s} + O₂ + CO₂ + H₂O → ${fBasic}`,
          note: `🟢 Hiện tượng: Hình thành lớp kết tủa/màng gỉ cacbonat bazơ ${fBasic} khi kim loại tiếp xúc lâu với không khí ẩm có CO₂.`
        };
      }
    }

    if (nonmetals.length === chosen.length) {
      return {
        ok: true,
        formula: `Phân tử cộng hóa trị (${syms.join('–')})`,
        eq: `Tổ hợp phi kim ${syms.join(' + ')} dùng chung cặp electron`,
        note: `🧪 Hiện tượng & Liên kết: Các nguyên tử phi kim (${chosen.map(e => e.vi).join(', ')}) liên kết cộng hóa trị với nhau; thường tạo chất khí, chất lỏng dễ bay hơi hoặc hợp chất hữu cơ/polime.`
      };
    }

    return {
      ok: false,
      err: `Tổ hợp ${chosen.length} nguyên tố (${syms.join(' + ')}) không tạo được một hợp chất đơn lẻ bền vững phổ biến ở điều kiện thường.`
    };
  }

  function analyzeLabPair() {
    const selects = [labSelectA, labSelectB, labSelectC, labSelectD].slice(0, labElementCount);
    const chosen = selects.map(s => elements.find(e => e.n === Number(s.value))).filter(Boolean);
    if (chosen.length < labElementCount) return;

    const metalCats = new Set(['alkali', 'alkaline', 'transition', 'post-transition', 'lanthanide', 'actinide']);
    const enVals = chosen.map(e => e.eneg).filter(v => v !== null && v !== undefined);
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
          <div style="font-weight:700; color:#fff; margin-bottom:4px;">Hợp chất (${chosen.length} nguyên tố): ${synth.formula}</div>
          <div style="font-family:'JetBrains Mono',monospace; color:#00e5ff; font-size:0.86rem; margin-bottom:6px;">${synth.eq}</div>
          <div style="font-size:0.83rem; color:#fde68a; line-height:1.5;">${synth.note}</div>
        </div>
      ` : `
        <div style="margin-top:10px; padding:12px 14px; border-radius:10px; background:rgba(255,59,107,0.14); border:1px solid #ff3b6b; color:#fda4af; font-size:0.84rem;">
          ⚠ <b>Cảnh báo lỗi kết hợp:</b> ${synth.err}
        </div>
      `}
    `;
    playElementTone(chosen.reduce((acc, e) => acc + e.n, 0));
  }

  labModeBtn.addEventListener('click', () => {
    labModal.classList.remove('hidden');
    analyzeLabPair();
  });
  closeLabBtn.addEventListener('click', () => labModal.classList.add('hidden'));
  labModal.addEventListener('click', (e) => { if (e.target === labModal) labModal.classList.add('hidden'); });
  labAnalyzeBtn.addEventListener('click', analyzeLabPair);

  // ==================== MOLAR MASS CALCULATOR ====================
  const molarCalcBtn = document.getElementById('molarCalcBtn');
  const molarModal = document.getElementById('molarModal');
  const closeMolarBtn = document.getElementById('closeMolarBtn');
  const formulaInput = document.getElementById('formulaInput');
  const calcMolarBtn = document.getElementById('calcMolarBtn');
  const molarResult = document.getElementById('molarResult');

  function parseFormula(formula) {
    const clean = stripLeadingCoeff(formula);
    if (!clean) throw new Error('Vui lòng nhập công thức hóa học.');

    const stack = [{}];
    let i = 0;

    while (i < clean.length) {
      const ch = clean[i];
      if (ch === '(' || ch === '[') {
        stack.push({});
        i++;
      } else if (ch === ')' || ch === ']') {
        if (stack.length < 2) throw new Error('Dấu ngoặc không khớp.');
        i++;
        let numStr = '';
        while (i < clean.length && /\d/.test(clean[i])) numStr += clean[i++];
        const mult = numStr ? parseInt(numStr, 10) : 1;
        const top = stack.pop();
        const parent = stack[stack.length - 1];
        for (const [sym, cnt] of Object.entries(top)) {
          parent[sym] = (parent[sym] || 0) + cnt * mult;
        }
      } else if (/[A-Z]/.test(ch)) {
        let sym = ch;
        i++;
        while (i < clean.length && /[a-z]/.test(clean[i])) sym += clean[i++];
        let numStr = '';
        while (i < clean.length && /\d/.test(clean[i])) numStr += clean[i++];
        const cnt = numStr ? parseInt(numStr, 10) : 1;
        const parent = stack[stack.length - 1];
        parent[sym] = (parent[sym] || 0) + cnt;
      } else {
        throw new Error(`Ký tự không hợp lệ: "${ch}"`);
      }
    }

    if (stack.length !== 1) throw new Error('Dấu ngoặc chưa đóng hết.');
    return stack[0];
  }

  function calculateMolarMass() {
    const raw = formulaInput.value.trim();
    try {
      const counts = parseFormula(raw);
      const entries = [];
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
      molarResult.innerHTML = `<span style="color:#ff3b6b">⚠ ${err.message}</span>`;
    }
  }

  molarCalcBtn.addEventListener('click', () => {
    molarModal.classList.remove('hidden');
    calculateMolarMass();
  });
  closeMolarBtn.addEventListener('click', () => molarModal.classList.add('hidden'));
  molarModal.addEventListener('click', (e) => { if (e.target === molarModal) molarModal.classList.add('hidden'); });
  calcMolarBtn.addEventListener('click', calculateMolarMass);
  formulaInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') calculateMolarMass(); });
  document.querySelectorAll('#molarQuickChips button').forEach(btn => {
    btn.addEventListener('click', () => {
      formulaInput.value = btn.dataset.f;
      calculateMolarMass();
    });
  });

  // ==================== PERIODIC TRENDS CHART ====================
  const trendsBtn = document.getElementById('trendsBtn');
  const trendsModal = document.getElementById('trendsModal');
  const closeTrendsBtn = document.getElementById('closeTrendsBtn');
  const trendsCanvas = document.getElementById('trendsCanvas');
  const trendsCtx = trendsCanvas.getContext('2d');
  const trendsTooltip = document.getElementById('trendsTooltip');
  let activeTrendMetric = 'eneg';
  let trendPoints = [];

  const TREND_LABELS = {
    eneg: 'Độ âm điện (Pauling)',
    rad: 'Bán kính nguyên tử (pm)',
    ie: 'Năng lượng ion hóa 1 (kJ/mol)',
    mp: 'Nhiệt độ nóng chảy (K)'
  };

  function drawTrendsChart() {
    const w = trendsCanvas.width;
    const h = trendsCanvas.height;
    const pad = { top: 28, right: 24, bottom: 36, left: 56 };
    const plotW = w - pad.left - pad.right;
    const plotH = h - pad.top - pad.bottom;

    trendsCtx.clearRect(0, 0, w, h);

    const valid = elements
      .map(e => ({ el: e, val: e[activeTrendMetric] }))
      .filter(d => d.val !== null && d.val !== undefined && !Number.isNaN(d.val));

    const maxVal = Math.max(...valid.map(d => d.val), 1);
    const minVal = 0;

    // Grid lines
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

    // X-axis labels
    trendsCtx.textAlign = 'center';
    [1, 18, 36, 54, 86, 118].forEach(z => {
      const x = pad.left + ((z - 1) / 117) * plotW;
      trendsCtx.fillText(`Z=${z}`, x, h - 12);
    });

    // RGB Gradient Line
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

    // Dots
    trendPoints.forEach(pt => {
      const col = (catMeta[pt.el.c] && catMeta[pt.el.c].color) || '#00e5ff';
      trendsCtx.fillStyle = col;
      trendsCtx.beginPath();
      trendsCtx.arc(pt.x, pt.y, 3.2, 0, Math.PI * 2);
      trendsCtx.fill();
    });
  }

  trendsCanvas.addEventListener('mousemove', (e) => {
    const rect = trendsCanvas.getBoundingClientRect();
    const scaleX = trendsCanvas.width / rect.width;
    const scaleY = trendsCanvas.height / rect.height;
    const mx = (e.clientX - rect.left) * scaleX;
    const my = (e.clientY - rect.top) * scaleY;

    let nearest = null;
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
  });

  trendsCanvas.addEventListener('mouseleave', () => trendsTooltip.classList.add('hidden'));

  document.querySelectorAll('.trend-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.trend-tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      activeTrendMetric = tab.dataset.metric;
      drawTrendsChart();
    });
  });

  trendsBtn.addEventListener('click', () => {
    trendsModal.classList.remove('hidden');
    drawTrendsChart();
  });
  closeTrendsBtn.addEventListener('click', () => trendsModal.classList.add('hidden'));
  trendsModal.addEventListener('click', (e) => { if (e.target === trendsModal) trendsModal.classList.add('hidden'); });

  // ==================== BACKGROUND PICKER & OPTIONAL QUANTUM PARTICLES ====================
  const bgBtn = document.getElementById('bgBtn');
  const bgModal = document.getElementById('bgModal');
  const closeBgBtn = document.getElementById('closeBgBtn');
  const bgWallpaper = document.getElementById('bgWallpaper');
  const bgVignette = document.getElementById('bgVignette');
  const bgDimSlider = document.getElementById('bgDimSlider');
  const bgDimVal = document.getElementById('bgDimVal');
  const bgUploadInput = document.getElementById('bgUploadInput');
  const bgParticlesToggle = document.getElementById('bgParticlesToggle');
  const bgCanvas = document.getElementById('bgCanvas');

  let particlesRunning = false;
  let particlesRafId = null;

  function applyBackgroundChoice(mode, customDataUrl = null) {
    document.querySelectorAll('.bg-preset-btn').forEach(b => {
      b.classList.toggle('active', b.dataset.bg === mode);
    });

    if (mode === 'custom' && customDataUrl) {
      bgWallpaper.style.backgroundImage = `url("${customDataUrl}")`;
      try { localStorage.setItem('pt_bg_mode', 'custom'); localStorage.setItem('pt_bg_custom', customDataUrl); } catch (e) {}
    } else if (mode === 'aurora') {
      bgWallpaper.style.backgroundImage = [
        'radial-gradient(circle at 18% 22%, rgba(255, 59, 107, 0.28), transparent 45%)',
        'radial-gradient(circle at 82% 20%, rgba(0, 229, 255, 0.28), transparent 48%)',
        'radial-gradient(circle at 50% 85%, rgba(179, 92, 255, 0.28), transparent 50%)',
        'linear-gradient(160deg, #060916, #04060d)'
      ].join(', ');
      try { localStorage.setItem('pt_bg_mode', 'aurora'); } catch (e) {}
    } else if (mode === 'obsidian') {
      bgWallpaper.style.backgroundImage = 'none';
      bgWallpaper.style.backgroundColor = '#04060d';
      try { localStorage.setItem('pt_bg_mode', 'obsidian'); } catch (e) {}
    } else {
      bgWallpaper.style.backgroundImage = "url('assets/bg-cosmos.jpg')";
      try { localStorage.setItem('pt_bg_mode', 'cosmos'); } catch (e) {}
    }
  }

  function applyBgDim(val) {
    bgDimVal.textContent = `${val}%`;
    bgVignette.style.background = `rgba(4, 7, 18, ${(val / 100).toFixed(2)})`;
    try { localStorage.setItem('pt_bg_dim', String(val)); } catch (e) {}
  }

  bgBtn.addEventListener('click', () => bgModal.classList.remove('hidden'));
  closeBgBtn.addEventListener('click', () => bgModal.classList.add('hidden'));
  bgModal.addEventListener('click', (e) => { if (e.target === bgModal) bgModal.classList.add('hidden'); });

  document.querySelectorAll('.bg-preset-btn').forEach(btn => {
    btn.addEventListener('click', () => applyBackgroundChoice(btn.dataset.bg));
  });

  bgDimSlider.addEventListener('input', () => applyBgDim(Number(bgDimSlider.value)));

  bgUploadInput.addEventListener('change', (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        applyBackgroundChoice('custom', reader.result);
      }
    };
    reader.readAsDataURL(file);
  });

  // Load saved background settings
  try {
    const savedMode = localStorage.getItem('pt_bg_mode') || 'cosmos';
    const savedCustom = localStorage.getItem('pt_bg_custom');
    const savedDim = Number(localStorage.getItem('pt_bg_dim') || '20');
    bgDimSlider.value = String(savedDim);
    applyBgDim(savedDim);
    applyBackgroundChoice(savedMode, savedCustom);
  } catch (e) {}

  function setParticlesEnabled(enabled) {
    particlesRunning = enabled;
    bgCanvas.classList.toggle('hidden', !enabled);
    if (enabled && !particlesRafId) {
      startQuantumLoop();
    } else if (!enabled && particlesRafId) {
      cancelAnimationFrame(particlesRafId);
      particlesRafId = null;
    }
  }

  bgParticlesToggle.addEventListener('change', () => {
    setParticlesEnabled(bgParticlesToggle.checked);
  });

  function startQuantumLoop() {
    const canvas = bgCanvas;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const palette = ['#00e5ff', '#ff3b6b', '#b35cff', '#38e89e', '#3b82f6'];
    const mouse = { x: -9999, y: -9999 };
    let w = 0, h = 0, particles = [];
    let lastTime = 0;
    const FRAME_INTERVAL = 1000 / 30;
    const MAX_DIST_SQ = 125 * 125;

    function resize() {
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = w;
      canvas.height = h;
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

    if (!canvas.dataset.bound) {
      canvas.dataset.bound = '1';
      window.addEventListener('resize', resize);
      window.addEventListener('mousemove', (e) => { mouse.x = e.clientX; mouse.y = e.clientY; }, { passive: true });
      window.addEventListener('mouseleave', () => { mouse.x = -9999; mouse.y = -9999; });
    }
    resize();

    function frame(now) {
      if (!particlesRunning) {
        particlesRafId = null;
        return;
      }
      particlesRafId = requestAnimationFrame(frame);
      if (document.hidden || now - lastTime < FRAME_INTERVAL) return;
      lastTime = now;

      ctx.clearRect(0, 0, w, h);
      ctx.lineWidth = 0.8;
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
            ctx.strokeStyle = `rgba(120, 210, 255, ${alpha.toFixed(2)})`;
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(q.x, q.y);
            ctx.stroke();
          }
        }

        const pulse = 0.65 + 0.35 * Math.sin(p.phase);
        ctx.fillStyle = p.color;
        ctx.globalAlpha = pulse * 0.85;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    particlesRafId = requestAnimationFrame(frame);
  }

  // ==================== CHROMATIC REACTOR AUTH PORTAL ====================
  const authPortal = document.getElementById('authPortal');
  const authStage = document.getElementById('authStage');
  const userAuthBtn = document.getElementById('userAuthBtn');
  const navAuthChip = document.getElementById('navAuthChip');
  const navAuthLabel = document.getElementById('navAuthLabel');
  const authSkipBtn = document.getElementById('authSkipBtn');
  const authFlipModeBtn = document.getElementById('authFlipModeBtn');
  const authSwitchCaption = document.getElementById('authSwitchCaption');
  const reactorModeBadge = document.getElementById('reactorModeBadge');
  const reactorSerial = document.getElementById('reactorSerial');
  const authLoginForm = document.getElementById('authLoginForm');
  const authRegisterForm = document.getElementById('authRegisterForm');
  const authProfilePane = document.getElementById('authProfilePane');
  const authDemoLoginBtn = document.getElementById('authDemoLoginBtn');
  const loginFeedback = document.getElementById('loginFeedback');
  const regFeedback = document.getElementById('regFeedback');
  const regPassword = document.getElementById('regPassword');
  const bondEnergyLabel = document.getElementById('bondEnergyLabel');
  const bondSegments = document.getElementById('bondSegments');

  let authIsRegister = false;
  let selectedIdentity = {
    z: '79',
    sym: 'Au',
    title: 'Vàng Hoàng Kim',
    ec: '[Xe] 4f¹⁴ 5d¹⁰ 6s¹',
    c1: '#ffd43b',
    c2: '#ff3b6b',
    c3: '#00e5ff'
  };

  function getStoredUsers() {
    try {
      const raw = localStorage.getItem('pt_auth_users');
      const parsed = raw ? JSON.parse(raw) : null;
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    } catch (e) {}
    const seed = [{
      name: 'Hải Đăng',
      email: 'haidang@alchemy.vn',
      pw: '123456',
      identity: { ...selectedIdentity }
    }];
    try { localStorage.setItem('pt_auth_users', JSON.stringify(seed)); } catch (e) {}
    return seed;
  }

  function saveStoredUsers(list) {
    try { localStorage.setItem('pt_auth_users', JSON.stringify(list)); } catch (e) {}
  }

  function getCurrentUser() {
    try {
      const raw = localStorage.getItem('pt_auth_current');
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  function setCurrentUser(userObj) {
    try {
      if (userObj) localStorage.setItem('pt_auth_current', JSON.stringify(userObj));
      else localStorage.removeItem('pt_auth_current');
    } catch (e) {}
    syncNavAuthBadge();
  }

  function applyIdentityTheme(idObj, persistToProfile = false) {
    selectedIdentity = { ...idObj };
    if (!authPortal) return;
    authPortal.style.setProperty('--auth-c1', idObj.c1);
    authPortal.style.setProperty('--auth-c2', idObj.c2);
    authPortal.style.setProperty('--auth-c3', idObj.c3);

    document.getElementById('coreZ').textContent = idObj.z;
    document.getElementById('coreSym').textContent = idObj.sym;
    document.getElementById('coreName').textContent = idObj.title;
    document.getElementById('coreEc').textContent = idObj.ec;
    reactorSerial.textContent = `CORE // Z-${String(idObj.z).padStart(3, '0')}`;
    document.getElementById('regChosenElPill').textContent = `Nguyên tố: ${idObj.z} ${idObj.sym}`;

    document.querySelectorAll('#authIdentityGrid .id-el-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.sym === idObj.sym);
    });

    // Live-update active profile only on explicit user tile click
    if (persistToProfile) {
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

  function syncNavAuthBadge() {
    const cur = getCurrentUser();
    if (!navAuthChip || !navAuthLabel) return;
    if (cur && cur.identity) {
      navAuthChip.textContent = `${cur.identity.z} ${cur.identity.sym}`;
      navAuthChip.style.background = `linear-gradient(135deg, ${cur.identity.c1}, ${cur.identity.c2})`;
      navAuthLabel.textContent = cur.name;
    } else {
      navAuthChip.textContent = '79 Au';
      navAuthChip.style.background = 'linear-gradient(135deg, #ffd43b, #ff3b6b)';
      navAuthLabel.textContent = 'Đăng nhập';
    }
  }

  function renderProfilePane(user) {
    const id = user.identity || selectedIdentity;
    applyIdentityTheme(id);
    document.getElementById('profDisplayTitle').textContent = user.name;
    document.getElementById('profElStamp').innerHTML = `<small>${id.z}</small><strong>${id.sym}</strong>`;
    document.getElementById('profNameVal').textContent = user.name;
    document.getElementById('profEmailVal').textContent = user.email;
    document.getElementById('profRankVal').textContent = `Nguyên tố bản mệnh: ${id.title} • Điểm Quiz: ${quizScore}`;
  }

  function setAuthViewMode(mode) {
    // mode: 'login' | 'register' | 'profile'
    loginFeedback.textContent = '';
    regFeedback.textContent = '';

    if (mode === 'profile') {
      authStage.classList.remove('is-register');
      authLoginForm.classList.add('hidden');
      authRegisterForm.classList.add('hidden');
      authProfilePane.classList.remove('hidden');
      reactorModeBadge.textContent = 'TRẠNG THÁI: ĐÃ ĐỊNH DANH';
      document.querySelector('.reactor-switch-dock').classList.add('hidden');
      const cur = getCurrentUser();
      if (cur) renderProfilePane(cur);
      return;
    }

    document.querySelector('.reactor-switch-dock').classList.remove('hidden');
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

  function openAuthPortal() {
    if (!authPortal) return;
    const cur = getCurrentUser();
    setAuthViewMode(cur ? 'profile' : 'login');
    authPortal.classList.remove('hidden');
  }

  function closeAuthPortal() {
    if (!authPortal) return;
    authPortal.classList.add('hidden');
    try { sessionStorage.setItem('pt_auth_skipped', '1'); } catch (e) {}
  }

  if (userAuthBtn) userAuthBtn.addEventListener('click', openAuthPortal);
  if (authSkipBtn) authSkipBtn.addEventListener('click', closeAuthPortal);
  if (authFlipModeBtn) {
    authFlipModeBtn.addEventListener('click', () => {
      setAuthViewMode(authIsRegister ? 'login' : 'register');
      playElementTone(authIsRegister ? 54 : 79);
    });
  }

  document.querySelectorAll('#authIdentityGrid .id-el-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      applyIdentityTheme({
        z: btn.dataset.z,
        sym: btn.dataset.sym,
        title: btn.dataset.title,
        ec: btn.dataset.ec,
        c1: btn.dataset.c1,
        c2: btn.dataset.c2,
        c3: btn.dataset.c3
      }, true);
      playElementTone(Number(btn.dataset.z));
    });
  });

  document.querySelectorAll('.pw-eye-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const inp = document.getElementById(btn.dataset.target);
      if (!inp) return;
      inp.type = inp.type === 'password' ? 'text' : 'password';
    });
  });

  // Live Chemical Bond Energy Gauge
  if (regPassword) {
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

      const segs = bondSegments.querySelectorAll('span');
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
    });
  }

  if (authDemoLoginBtn) {
    authDemoLoginBtn.addEventListener('click', () => {
      const users = getStoredUsers();
      const demo = users[0];
      document.getElementById('loginIdentity').value = demo.email;
      document.getElementById('loginPassword').value = demo.pw;
      loginFeedback.innerHTML = `<span style="color:#00e5ff">⚡ Đã nạp thẻ mẫu (${demo.name}) — bấm Kích hoạt hoặc nhấn Enter!</span>`;
    });
  }

  if (authLoginForm) {
    authLoginForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const idVal = document.getElementById('loginIdentity').value.trim().toLowerCase();
      const pwVal = document.getElementById('loginPassword').value;
      const users = getStoredUsers();
      const matched = users.find(u =>
        (u.email.toLowerCase() === idVal || u.name.toLowerCase() === idVal) && u.pw === pwVal
      );

      if (!matched) {
        loginFeedback.innerHTML = `<span style="color:#ff3b6b">⚠ Mã khóa hoặc định danh không khớp! (Mẹo: bấm "⚡ Nạp thẻ mẫu" hoặc tạo thẻ mới).</span>`;
        return;
      }

      const updatedUser = { ...matched, identity: selectedIdentity };
      const uIdx = users.findIndex(u => u.email.toLowerCase() === matched.email.toLowerCase());
      if (uIdx >= 0) { users[uIdx] = updatedUser; saveStoredUsers(users); }
      setCurrentUser(updatedUser);
      loginFeedback.innerHTML = `<span style="color:#38e89e">✓ Đã mở khóa lõi ${selectedIdentity.sym}! Chào mừng ${updatedUser.name}...</span>`;
      playElementTone(Number(selectedIdentity.z));
      setTimeout(() => closeAuthPortal(), 420);
    });
  }

  if (authRegisterForm) {
    authRegisterForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('regName').value.trim();
      const email = document.getElementById('regEmail').value.trim();
      const pw = document.getElementById('regPassword').value;
      const confirm = document.getElementById('regConfirm').value;

      if (pw.length < 4) {
        regFeedback.innerHTML = `<span style="color:#ff3b6b">⚠ Mã khóa phân tử cần tối thiểu 4 ký tự để giữ liên kết bền!</span>`;
        return;
      }
      if (pw !== confirm) {
        regFeedback.innerHTML = `<span style="color:#ff3b6b">⚠ Mã đối chiếu chưa khớp với mã khóa mới!</span>`;
        return;
      }

      const users = getStoredUsers();
      if (users.some(u => u.email.toLowerCase() === email.toLowerCase())) {
        regFeedback.innerHTML = `<span style="color:#ffd43b">⚠ Email trạm này đã được đăng ký — hãy chuyển sang Mở khóa trạm!</span>`;
        return;
      }

      const newUser = { name, email, pw, identity: { ...selectedIdentity } };
      users.push(newUser);
      saveStoredUsers(users);
      setCurrentUser(newUser);
      regFeedback.innerHTML = `<span style="color:#38e89e">✓ Đúc thẻ thành công [${selectedIdentity.z} ${selectedIdentity.sym}] ${name}! Đang mở trạm...</span>`;
      playElementTone(Number(selectedIdentity.z));
      setTimeout(() => closeAuthPortal(), 480);
    });
  }

  const profContinueBtn = document.getElementById('profContinueBtn');
  const profLogoutBtn = document.getElementById('profLogoutBtn');
  if (profContinueBtn) profContinueBtn.addEventListener('click', closeAuthPortal);
  if (profLogoutBtn) {
    profLogoutBtn.addEventListener('click', () => {
      setCurrentUser(null);
      setAuthViewMode('login');
    });
  }

  document.addEventListener('keydown', (e) => {
    if (authPortal && !authPortal.classList.contains('hidden') && e.key === 'Escape') {
      closeAuthPortal();
    }
  });

  // ==================== MOBILE ORIENTATION LOCK & LANDSCAPE HELPER ====================
  const rotateGate = document.getElementById('rotateGate');
  const forceLandscapeBtn = document.getElementById('forceLandscapeBtn');

  function syncMobilePortraitGate() {
    if (!rotateGate) return;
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

  window.addEventListener('resize', syncMobilePortraitGate);
  window.addEventListener('orientationchange', syncMobilePortraitGate);
  if (typeof screen !== 'undefined' && screen.orientation && typeof screen.orientation.addEventListener === 'function') {
    screen.orientation.addEventListener('change', syncMobilePortraitGate);
  }
  syncMobilePortraitGate();

  if (forceLandscapeBtn) {
    forceLandscapeBtn.addEventListener('click', async () => {
      try {
        const docEl = document.documentElement;
        if (!document.fullscreenElement && !document.webkitFullscreenElement) {
          if (docEl.requestFullscreen) await docEl.requestFullscreen();
          else if (docEl.webkitRequestFullscreen) docEl.webkitRequestFullscreen();
        }
        if (screen.orientation && typeof screen.orientation.lock === 'function') {
          await screen.orientation.lock('landscape');
        } else {
          throw new Error('orientation_lock_unsupported');
        }
      } catch (err) {
        const stepsEl = document.querySelector('.rotate-steps');
        if (stepsEl) {
          stepsEl.innerHTML = `<span style="color:#ffd43b">📱 Trình duyệt này (như Safari iOS) không cho tự khóa xoay bằng nút — bạn hãy <b>tắt Khóa hướng dọc</b> ở Trung tâm điều khiển rồi quay ngang máy 90° nhé!</span>`;
        }
      }
    });
  }

  // Init
  populateLabSelects();
  renderCategoryLegend();
  buildPeriodicGrid();
  syncNavAuthBadge();
  try {
    if (!getCurrentUser() && sessionStorage.getItem('pt_auth_skipped') !== '1') {
      openAuthPortal();
    }
  } catch (e) {}
})();
