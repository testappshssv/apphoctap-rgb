import { useEffect } from 'react';
import { initPeriodicApp } from './periodicApp';
import { SubjectHub } from './components/SubjectHub';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PWAInstallButton } from './components/PWAInstallButton';
import { AiTutorDrawer } from './components/AiTutorDrawer';
import { AppUpdateBanner } from './components/AppUpdateBanner';
import { openAiTutor } from './utils/guestGuard';

export default function App() {
  useEffect(() => {
    const cleanup = initPeriodicApp();
    return cleanup;
  }, []);

  return (
    <>
      {/* Background Stack */}
      <div id="bgWallpaper" className="bg-wallpaper" aria-hidden="true" />
      <div id="bgVignette" className="bg-vignette" aria-hidden="true" />
      <canvas id="bgCanvas" className="bg-canvas" aria-hidden="true" />

      <OfflineIndicator />
      <AppUpdateBanner />

      {/* Mobile Portrait Rotate Gate (Only shown on Chemistry 18-column Periodic Table) */}
      <div id="rotateGate" className="rotate-gate hidden" role="dialog" aria-modal="true" aria-label="Xoay ngang màn hình">
        <div className="rotate-card">
          <div className="rotate-phone-anim" aria-hidden="true">📱</div>
          <h2>Xoay Ngang Màn Hình</h2>
          <p>
            Bảng Tuần Hoàn 18 cột hiển thị sắc nét và đầy đủ nhất ở chế độ <strong>nằm ngang (Landscape)</strong>.
          </p>
          <div className="rotate-steps">
            <span>1. Tắt khóa xoay màn hình trên điện thoại</span>
            <span>2. Xoay ngang máy sang trái hoặc phải</span>
          </div>
          <button type="button" id="forceLandscapeBtn" className="btn-rgb">
            ↻ Bật toàn màn hình ngang
          </button>
        </div>
      </div>

      {/* Main Periodic Table Chemistry App Shell */}
      <div className="app-shell">
        {/* Guest View-Only Banner */}
        <div id="guestViewBanner" className="guest-view-banner hidden" role="status" aria-live="polite">
          <span className="guest-banner-text">
            👁 <strong>Chế độ Khách (Chỉ xem):</strong> Bạn đang xem Bảng Tuần Hoàn ở chế độ giới hạn — đăng nhập để mở chi tiết nguyên tố, cân bằng PTHH, phòng Lab, Toán, Lý và AI Hải Đăng.
          </span>
          <button type="button" id="guestBannerLoginBtn" className="guest-banner-btn">
            ⚡ Đăng nhập ngay
          </button>
        </div>

        {/* Header & Primary Action Deck */}
        <header className="top-header">
          <div className="brand-block">
            <div className="brand-badge" aria-hidden="true">118</div>
            <div>
              <h1 className="brand-title rgb-text">Bảng Tuần Hoàn Hóa Học RGB</h1>
              <p className="brand-sub">Mô phỏng Bohr · Nhiệt độ động · Cân bằng PTHH · Phòng Lab · AI Hải Đăng</p>
            </div>
          </div>

          <div className="header-actions">
            <button type="button" id="subjectMenuBtn" className="action-pill subject-switch-pill" title="Chuyển giữa Toán Học, Vật Lý và Hóa Học">
              <span>🧭</span> Chọn môn
            </button>
            <button
              type="button"
              className="action-pill ai-header-pill"
              onClick={() => openAiTutor('chemistry')}
              title="Trò chuyện với AI Hải Đăng"
            >
              <span>🤖</span> AI Hải Đăng
            </button>
            <button type="button" id="eqModeBtn" className="action-pill">
              <span>⚖️</span> PTHH
            </button>
            <button type="button" id="labModeBtn" className="action-pill">
              <span>🧪</span> Ghép chất
            </button>
            <button type="button" id="molarCalcBtn" className="action-pill">
              <span>🧮</span> Khối lượng mol
            </button>
            <button type="button" id="trendsBtn" className="action-pill">
              <span>📈</span> Xu hướng
            </button>
            <button type="button" id="compareModeBtn" className="action-pill">
              <span>⚡</span> So sánh <em id="compareCountBadge" className="pill-badge hidden">0/2</em>
            </button>
            <button type="button" id="quizModeBtn" className="action-pill">
              <span>🎯</span> Quiz
            </button>
            <button type="button" id="bgBtn" className="action-pill" title="Tùy chỉnh hình nền">
              <span>🌌</span> Nền
            </button>
            <button type="button" id="soundToggleBtn" className="mini-btn" title="Bật/tắt âm thanh nguyên tố">
              <span>🔇</span>
            </button>
            <PWAInstallButton />
            <button type="button" id="userAuthBtn" className="auth-nav-btn">
              <span id="navAuthChip" className="nav-auth-chip">KHÁCH</span>
              <span id="navAuthLabel">Đăng nhập</span>
            </button>
          </div>
        </header>

        {/* Controls Bar: Search, Mode Tabs, Temperature Slider, State Legend */}
        <section className="controls-bar">
          <div className="search-box">
            <span className="search-icon" aria-hidden="true">🔍</span>
            <input
              id="searchInput"
              type="text"
              placeholder="Tìm tên, ký hiệu, số hiệu (vd: Au, Sắt, 79, khí hiếm)..."
              autoComplete="off"
            />
            <button type="button" id="clearSearchBtn" className="clear-search hidden" aria-label="Xóa tìm kiếm">
              ✕
            </button>
          </div>

          <div className="mode-tabs" role="tablist" aria-label="Chế độ hiển thị bảng tuần hoàn">
            <button type="button" className="mode-tab active" data-mode="category">Phân loại</button>
            <button type="button" className="mode-tab" data-mode="temperature">Nhiệt độ</button>
            <button type="button" className="mode-tab" data-mode="electronegativity">Độ âm điện</button>
            <button type="button" className="mode-tab" data-mode="rgbwave">🌈 Sóng RGB</button>
          </div>

          <div id="tempControl" className="temp-control">
            <div className="temp-header">
              <span>🌡 Nhiệt độ:</span>
              <strong id="tempDisplay">25 °C (Nhiệt độ thường)</strong>
            </div>
            <input id="tempSlider" type="range" min={0} max={6000} defaultValue={298} step={1} />
            <div className="temp-presets">
              <button type="button" data-temp="0">0 K</button>
              <button type="button" data-temp="298" className="active-preset">25 °C</button>
              <button type="button" data-temp="1000">727 °C</button>
              <button type="button" data-temp="3000">2727 °C</button>
              <button type="button" data-temp="6000">5727 °C</button>
            </div>
          </div>

          <div id="stateLegend" className="state-legend">
            <button type="button" className="state-chip solid">
              <i className="dot solid" /> Rắn <b id="countSolid">0</b>
            </button>
            <button type="button" className="state-chip liquid">
              <i className="dot liquid" /> Lỏng <b id="countLiquid">0</b>
            </button>
            <button type="button" className="state-chip gas">
              <i className="dot gas" /> Khí <b id="countGas">0</b>
            </button>
            <button type="button" className="state-chip unknown">
              <i className="dot unknown" /> Chưa rõ <b id="countUnknown">0</b>
            </button>
          </div>
        </section>

        {/* Category Filter Legend */}
        <nav id="categoryLegend" className="category-legend" aria-label="Lọc theo nhóm nguyên tố" />

        {/* Compare Tray */}
        <div id="compareTray" className="compare-tray hidden">
          <div className="compare-tray-info">
            <span className="compare-tray-title">⚡ Chế độ So sánh:</span>
            <span id="compareSlot1" className="compare-slot">Chọn nguyên tố 1</span>
            <span className="compare-vs">VS</span>
            <span id="compareSlot2" className="compare-slot">Chọn nguyên tố 2</span>
          </div>
          <div className="compare-tray-actions">
            <button type="button" id="openCompareModalBtn" className="btn-rgb" disabled>
              So sánh ngay
            </button>
            <button type="button" id="exitCompareBtn" className="btn-ghost">
              Thoát
            </button>
          </div>
        </div>

        {/* 18-Column Periodic Table Stage */}
        <main className="table-stage">
          <div id="periodicGrid" className="periodic-grid" />
        </main>
      </div>

      {/* ==================== ELEMENT DETAIL MODAL ==================== */}
      <div id="elementModal" className="modal-backdrop hidden" role="dialog" aria-modal="true" aria-labelledby="modalTitle">
        <div className="modal-card detail-modal">
          <div className="detail-top-bar">
            <span id="modalIndexBadge" className="modal-index-badge">#1 / 118</span>
            <div className="detail-nav-btns">
              <button type="button" id="prevElementBtn" className="mini-btn" title="Nguyên tố trước">←</button>
              <button type="button" id="nextElementBtn" className="mini-btn" title="Nguyên tố sau">→</button>
              <button type="button" id="closeDetailBtn" className="modal-close inline-close" aria-label="Đóng">✕</button>
            </div>
          </div>

          <div className="detail-layout">
            <div className="detail-left">
              <div id="modalHeroTile" className="modal-hero-tile">
                <div className="hero-tile-top">
                  <span id="modalNumber" className="hero-num">1</span>
                  <span id="modalStateBadge" className="hero-state">Khí</span>
                </div>
                <div id="modalSymbol" className="hero-symbol">H</div>
                <div id="modalTitle" className="hero-name">Hydro</div>
                <div id="modalEnName" className="hero-en">Hydrogen</div>
                <div id="modalMass" className="hero-mass">1.008 u</div>
              </div>

              <div id="modalCategoryBanner" className="modal-cat-banner">Phi kim</div>

              <div className="bohr-card">
                <div className="bohr-head">
                  <span>Mô hình nguyên tử Bohr</span>
                  <button type="button" id="toggleOrbitBtn" className="mini-btn">⏸ Dừng</button>
                </div>
                <canvas id="bohrCanvas" width={260} height={260} />
                <div id="shellHintText" className="shell-hint">Bấm vào từng lớp electron để làm nổi bật</div>
                <div id="shellsList" className="shells-list" />
              </div>
            </div>

            <div className="detail-right">
              <p id="modalSummary" className="modal-summary" />
              <div id="modalPropsGrid" className="props-grid" />
              <div className="detail-actions">
                <button type="button" id="modalCompareBtn" className="btn-ghost">⚡ So sánh</button>
                <button type="button" id="modalLabBtn" className="btn-ghost">🧪 Ghép chất</button>
                <button type="button" id="modalReactionBtn" className="btn-rgb">⚖️ Lập PTHH</button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ==================== COMPARE MODAL ==================== */}
      <div id="compareModal" className="modal-backdrop hidden" role="dialog" aria-modal="true" aria-label="So sánh hai nguyên tố">
        <div className="modal-card wide-modal">
          <button type="button" id="closeCompareModalBtn" className="modal-close" aria-label="Đóng">✕</button>
          <h2>⚡ So Sánh Hai Nguyên Tố</h2>
          <div id="compareContent" className="compare-content" />
        </div>
      </div>

      {/* ==================== QUIZ MODAL ==================== */}
      <div id="quizModal" className="modal-backdrop hidden" role="dialog" aria-modal="true" aria-label="Trắc nghiệm hóa học">
        <div className="modal-card">
          <button type="button" id="closeQuizBtn" className="modal-close" aria-label="Đóng">✕</button>
          <div className="quiz-header">
            <h2>🎯 Trắc Nghiệm Hóa Học</h2>
            <div className="quiz-stats">
              <span>Điểm: <strong id="quizScore">0</strong></span>
              <span>Chuỗi: <strong id="quizStreak">0</strong> 🔥</span>
            </div>
          </div>
          <div id="quizPrompt" className="quiz-prompt" />
          <div id="quizHint" className="quiz-hint" />
          <div id="quizOptions" className="quiz-options" />
          <div id="quizFeedback" className="quiz-feedback" />
          <div className="quiz-footer">
            <button type="button" id="nextQuizBtn" className="btn-rgb hidden">Câu tiếp theo →</button>
          </div>
        </div>
      </div>

      {/* ==================== EQUATION BALANCER & BUILDER MODAL ==================== */}
      <div id="eqModal" className="modal-backdrop hidden" role="dialog" aria-modal="true" aria-label="Cân bằng và lập phương trình hóa học">
        <div className="modal-card wide-modal">
          <button type="button" id="closeEqBtn" className="modal-close" aria-label="Đóng">✕</button>
          <h2>⚖️ Cân Bằng &amp; Lập Phương Trình Hóa Học</h2>
          <div className="eq-tabs">
            <button type="button" className="eq-tab active" data-eqtab="balance">Cân bằng PTHH</button>
            <button type="button" className="eq-tab" data-eqtab="build">Lập PTHH từ chất tham gia</button>
          </div>

          <div id="eqBalancePane" className="eq-pane">
            <div className="input-action-row">
              <input id="eqInput" type="text" placeholder="Ví dụ: Fe + O2 -> Fe3O4 hoặc KMnO4 + HCl -> KCl + MnCl2 + Cl2 + H2O" />
              <button type="button" id="eqSolveBtn" className="btn-rgb">Cân bằng</button>
            </div>
            <div id="eqSampleChips" className="sample-chips">
              <button type="button" data-eq="Fe + O2 -> Fe3O4">Fe + O₂ → Fe₃O₄</button>
              <button type="button" data-eq="Al + H2SO4 -> Al2(SO4)3 + H2">Al + H₂SO₄</button>
              <button type="button" data-eq="Cu + HNO3 -> Cu(NO3)2 + NO + H2O">Cu + HNO₃</button>
              <button type="button" data-eq="KMnO4 + HCl -> KCl + MnCl2 + Cl2 + H2O">KMnO₄ + HCl</button>
            </div>
            <div id="eqResult" className="eq-result" />
          </div>

          <div id="eqBuildPane" className="eq-pane hidden">
            <div className="input-action-row">
              <input id="eqBuildInput" type="text" placeholder="Nhập các chất tham gia, vd: NaOH + CuSO4 hoặc Fe + HCl" />
              <button type="button" id="eqBuildBtn" className="btn-rgb">Lập PTHH</button>
            </div>
            <div id="eqCountFilterBar" className="sample-chips">
              <button type="button" className="active" data-rcount="all">Tất cả</button>
              <button type="button" data-rcount="2">2 chất</button>
              <button type="button" data-rcount="3">3 chất</button>
              <button type="button" data-rcount="4">4 chất</button>
            </div>
            <div id="eqBuildPresets" className="eq-presets-grid" />
            <div id="eqBuildResult" className="eq-result" />
          </div>
        </div>
      </div>

      {/* ==================== SYNTHESIS LAB MODAL ==================== */}
      <div id="labModal" className="modal-backdrop hidden" role="dialog" aria-modal="true" aria-label="Phòng Lab ghép nguyên tố">
        <div className="modal-card wide-modal">
          <button type="button" id="closeLabBtn" className="modal-close" aria-label="Đóng">✕</button>
          <h2>🧪 Phòng Lab Ghép Nguyên Tố</h2>
          <div className="lab-count-row">
            <span>Số lượng nguyên tố ghép:</span>
            <div className="lab-count-btns">
              <button type="button" className="active" data-labcount="2">2 nguyên tố</button>
              <button type="button" data-labcount="3">3 nguyên tố</button>
              <button type="button" data-labcount="4">4 nguyên tố</button>
            </div>
          </div>
          <div className="lab-select-row">
            <select id="labSelectA" aria-label="Nguyên tố 1" />
            <span className="lab-plus">+</span>
            <select id="labSelectB" aria-label="Nguyên tố 2" />
            <span id="labPlusC" className="lab-plus hidden">+</span>
            <select id="labSelectC" className="hidden" aria-label="Nguyên tố 3" />
            <span id="labPlusD" className="lab-plus hidden">+</span>
            <select id="labSelectD" className="hidden" aria-label="Nguyên tố 4" />
            <button type="button" id="labAnalyzeBtn" className="btn-rgb">Phân tích</button>
          </div>
          <div id="labPresetChips" className="sample-chips" />
          <div id="labResult" className="lab-result" />
        </div>
      </div>

      {/* ==================== MOLAR MASS MODAL ==================== */}
      <div id="molarModal" className="modal-backdrop hidden" role="dialog" aria-modal="true" aria-label="Tính khối lượng mol phân tử">
        <div className="modal-card">
          <button type="button" id="closeMolarBtn" className="modal-close" aria-label="Đóng">✕</button>
          <h2>🧮 Tính Khối Lượng Mol Phân Tử (M)</h2>
          <div className="input-action-row">
            <input id="formulaInput" type="text" placeholder="Nhập công thức hóa học (vd: H2SO4, Ca(OH)2, CuSO4.5H2O)..." />
            <button type="button" id="calcMolarBtn" className="btn-rgb">Tính M</button>
          </div>
          <div id="molarQuickChips" className="sample-chips">
            <button type="button" data-f="H2O">H₂O</button>
            <button type="button" data-f="H2SO4">H₂SO₄</button>
            <button type="button" data-f="CaCO3">CaCO₃</button>
            <button type="button" data-f="Al2(SO4)3">Al₂(SO₄)₃</button>
            <button type="button" data-f="C6H12O6">C₆H₁₂O₆</button>
          </div>
          <div id="molarResult" className="molar-result" />
        </div>
      </div>

      {/* ==================== TRENDS CHART MODAL ==================== */}
      <div id="trendsModal" className="modal-backdrop hidden" role="dialog" aria-modal="true" aria-label="Biểu đồ xu hướng tuần hoàn">
        <div className="modal-card wide-modal">
          <button type="button" id="closeTrendsBtn" className="modal-close" aria-label="Đóng">✕</button>
          <h2>📈 Biểu Đồ Xu Hướng Tuần Hoàn</h2>
          <div className="trend-tabs">
            <button type="button" className="trend-tab active" data-metric="eneg">Độ âm điện</button>
            <button type="button" className="trend-tab" data-metric="rad">Bán kính nguyên tử</button>
            <button type="button" className="trend-tab" data-metric="ie">Năng lượng ion hóa</button>
            <button type="button" className="trend-tab" data-metric="mp">Nhiệt độ nóng chảy</button>
          </div>
          <div className="trends-canvas-wrap">
            <canvas id="trendsCanvas" width={820} height={360} />
            <div id="trendsTooltip" className="trends-tooltip hidden" />
          </div>
        </div>
      </div>

      {/* ==================== BACKGROUND CUSTOMIZER MODAL ==================== */}
      <div id="bgModal" className="modal-backdrop hidden" role="dialog" aria-modal="true" aria-label="Tùy chỉnh hình nền">
        <div className="modal-card">
          <button type="button" id="closeBgBtn" className="modal-close" aria-label="Đóng">✕</button>
          <h2>🌌 Tùy Chỉnh Không Gian Nền</h2>
          <div className="bg-presets">
            <button type="button" className="bg-preset-btn active" data-bg="cosmos">Vũ trụ Cosmos</button>
            <button type="button" className="bg-preset-btn" data-bg="aurora">Cực quang RGB</button>
            <button type="button" className="bg-preset-btn" data-bg="obsidian">Obsidian tối giản</button>
          </div>
          <div className="bg-control-row">
            <label htmlFor="bgDimSlider">Độ phủ tối nền: <strong id="bgDimVal">58%</strong></label>
            <input id="bgDimSlider" type="range" min={10} max={90} defaultValue={58} />
          </div>
          <div className="bg-control-row">
            <label className="checkbox-row">
              <input id="bgParticlesToggle" type="checkbox" defaultChecked />
              <span>Hiển thị hạt lượng tử chuyển động</span>
            </label>
          </div>
          <div className="bg-control-row">
            <label className="upload-bg-btn">
              📷 Tải ảnh nền từ máy
              <input id="bgUploadInput" type="file" accept="image/*" className="hidden" />
            </label>
          </div>
        </div>
      </div>

      {/* ==================== GUEST LOCK MODAL ==================== */}
      <div id="guestLockModal" className="modal-backdrop hidden" role="dialog" aria-modal="true" aria-labelledby="guestLockTitle">
        <div className="modal-card guest-lock-modal">
          <button type="button" id="closeGuestLockBtn" className="modal-close" aria-label="Đóng">✕</button>
          <div className="guest-lock-badge">🔒 CHẾ ĐỘ KHÁCH · CHỈ XEM</div>
          <h2 id="guestLockTitle" className="guest-lock-title">Đăng Nhập Để Mở Khóa Tính Năng</h2>
          <div id="guestLockFeatureName" className="guest-lock-feature">🔬 Tính năng dành cho Thành viên</div>
          <p className="guest-lock-desc">
            Tài khoản Khách chỉ xem tổng quan. Đăng nhập miễn phí trong 3 giây để mở toàn bộ công cụ học Toán, Vật Lý, Hóa Học và AI Hải Đăng!
          </p>
          <div className="guest-lock-perks">
            <span>📐 Công thức &amp; AI Toán</span>
            <span>⚡ Công thức &amp; Định luật Lý</span>
            <span>🧪 Lab &amp; PTHH Hóa</span>
            <span>🤖 AI Hải Đăng đa môn</span>
          </div>
          <div className="guest-lock-actions">
            <button type="button" id="guestLockLoginBtn" className="auth-submit-btn">
              ⚡ Đăng nhập ngay
            </button>
            <button type="button" id="guestLockRegisterBtn" className="btn-ghost guest-lock-reg-btn">
              ✨ Tạo tài khoản miễn phí
            </button>
            <button type="button" id="guestLockDismissBtn" className="btn-ghost guest-lock-skip-btn">
              Tiếp tục xem dạng Khách
            </button>
          </div>
        </div>
      </div>

      {/* ==================== CHROMATIC REACTOR AUTH PORTAL ==================== */}
      <div id="authPortal" className="auth-portal hidden" role="dialog" aria-modal="true" aria-label="Cổng đăng nhập">
        <div id="authStage" className="auth-stage">
          {/* Left Visual Reactor Chamber */}
          <div className="reactor-chamber">
            <div className="reactor-top-meta">
              <span id="reactorModeBadge" className="reactor-badge">CỔNG ĐỊNH DANH NGUYÊN TỐ</span>
              <span id="reactorSerial" className="reactor-serial">CORE // Z-079</span>
            </div>

            <div className="reactor-core-wrap">
              <div className="reactor-ring ring-1" aria-hidden="true" />
              <div className="reactor-ring ring-2" aria-hidden="true" />
              <div className="reactor-core-card">
                <span id="coreZ" className="core-z">79</span>
                <strong id="coreSym" className="core-sym">Au</strong>
                <span id="coreName" className="core-name">Vàng Hoàng Kim</span>
                <span id="coreEc" className="core-ec">[Xe] 4f¹⁴ 5d¹⁰ 6s¹</span>
              </div>
            </div>

            <div className="identity-picker">
              <div className="identity-picker-label">Chọn nguyên tố bản mệnh:</div>
              <div id="authIdentityGrid" className="identity-grid">
                <button type="button" className="id-el-btn active" data-z="79" data-sym="Au" data-title="Vàng Hoàng Kim" data-ec="[Xe] 4f¹⁴ 5d¹⁰ 6s¹" data-c1="#ffd43b" data-c2="#ff3b6b" data-c3="#00e5ff">79 Au</button>
                <button type="button" className="id-el-btn" data-z="10" data-sym="Ne" data-title="Neon Rực Rỡ" data-ec="[He] 2s² 2p⁶" data-c1="#ff3b6b" data-c2="#a855f7" data-c3="#00e5ff">10 Ne</button>
                <button type="button" className="id-el-btn" data-z="22" data-sym="Ti" data-title="Titan Bền Bỉ" data-ec="[Ar] 3d² 4s²" data-c1="#00e5ff" data-c2="#38e89e" data-c3="#6366f1">22 Ti</button>
                <button type="button" className="id-el-btn" data-z="47" data-sym="Ag" data-title="Bạc Tinh Khiết" data-ec="[Kr] 4d¹⁰ 5s¹" data-c1="#e2e8f0" data-c2="#00e5ff" data-c3="#818cf8">47 Ag</button>
                <button type="button" className="id-el-btn" data-z="92" data-sym="U" data-title="Urani Hạt Nhân" data-ec="[Rn] 5f³ 6d¹ 7s²" data-c1="#38e89e" data-c2="#a3e635" data-c3="#00e5ff">92 U</button>
              </div>
            </div>
          </div>

          {/* Right Form Chamber */}
          <div className="auth-form-chamber">
            <form id="authLoginForm" className="auth-form">
              <h2 className="auth-heading">Đăng Nhập Học Tập</h2>
              <p className="auth-sub">Mở khóa trọn bộ Toán Học, Vật Lý, Hóa Học RGB và Gia sư AI thông minh.</p>

              <label className="auth-field">
                <span>Email hoặc Tên đăng nhập</span>
                <input id="loginIdentity" type="text" placeholder="vd: demo@chemistry.vn" autoComplete="username" required />
              </label>

              <label className="auth-field">
                <span>Mật khẩu</span>
                <div className="pw-input-wrap">
                  <input id="loginPassword" type="password" placeholder="Nhập mật khẩu..." autoComplete="current-password" required />
                  <button type="button" className="pw-eye-btn" data-target="loginPassword" aria-label="Hiện/ẩn mật khẩu">👁</button>
                </div>
              </label>

              <div id="loginFeedback" className="auth-feedback" />

              <button type="submit" className="auth-submit-btn">⚡ Đăng nhập ngay</button>
              <button type="button" id="authDemoLoginBtn" className="btn-ghost auth-demo-btn">
                ✨ Dùng nhanh tài khoản Demo
              </button>
            </form>

            <form id="authRegisterForm" className="auth-form hidden">
              <div className="reg-top-row">
                <h2 className="auth-heading">Tạo Tài Khoản Mới</h2>
                <span id="regChosenElPill" className="reg-el-pill">Nguyên tố: 79 Au</span>
              </div>

              <label className="auth-field">
                <span>Tên hiển thị</span>
                <input id="regName" type="text" placeholder="Ví dụ: Hải Đăng" required />
              </label>

              <label className="auth-field">
                <span>Email</span>
                <input id="regEmail" type="email" placeholder="tenban@email.com" autoComplete="email" required />
              </label>

              <label className="auth-field">
                <span>Mật khẩu</span>
                <div className="pw-input-wrap">
                  <input id="regPassword" type="password" placeholder="Tối thiểu 6 ký tự..." autoComplete="new-password" required />
                  <button type="button" className="pw-eye-btn" data-target="regPassword" aria-label="Hiện/ẩn mật khẩu">👁</button>
                </div>
              </label>

              <div className="bond-meter">
                <span id="bondEnergyLabel" className="bond-label">Độ mạnh liên kết: Chưa nhập</span>
                <div id="bondSegments" className="bond-segments">
                  <span /><span /><span /><span />
                </div>
              </div>

              <label className="auth-field">
                <span>Xác nhận mật khẩu</span>
                <div className="pw-input-wrap">
                  <input id="regConfirm" type="password" placeholder="Nhập lại mật khẩu..." autoComplete="new-password" required />
                  <button type="button" className="pw-eye-btn" data-target="regConfirm" aria-label="Hiện/ẩn mật khẩu">👁</button>
                </div>
              </label>

              <div id="regFeedback" className="auth-feedback" />

              <button type="submit" className="auth-submit-btn">✨ Khởi tạo tài khoản</button>
            </form>

            <div id="authProfilePane" className="auth-profile-pane hidden">
              <div className="profile-header-card">
                <div id="profElStamp" className="prof-el-stamp"><small>79</small><strong>Au</strong></div>
                <div>
                  <h2 id="profDisplayTitle" className="auth-heading">Thành viên</h2>
                  <p id="profRankVal" className="auth-sub">Nguyên tố bản mệnh</p>
                </div>
              </div>
              <div className="profile-info-list">
                <div><span>Tên hiển thị:</span><strong id="profNameVal">—</strong></div>
                <div><span>Email:</span><strong id="profEmailVal">—</strong></div>
              </div>
              <div className="profile-actions">
                <button type="button" id="profContinueBtn" className="auth-submit-btn">Tiếp tục học →</button>
                <button type="button" id="profLogoutBtn" className="btn-ghost">Đăng xuất</button>
              </div>
            </div>

            <div className="reactor-switch-dock">
              <span id="authSwitchCaption">Chưa có tài khoản?</span>
              <button type="button" id="authFlipModeBtn" className="auth-flip-btn">Đăng ký ngay</button>
            </div>

            <button type="button" id="authSkipBtn" className="auth-skip-btn">
              👁 Vào chế độ Khách (Chỉ xem)
            </button>
          </div>
        </div>
      </div>

      {/* 3-Subject Selection Hub & Math / Physics Workspaces */}
      <SubjectHub />

      {/* Floating Real AI STEM Tutor Drawer (Locked for Guests) */}
      <AiTutorDrawer />
    </>
  );
}
