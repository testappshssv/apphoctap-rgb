import { MathWorkspace } from './MathWorkspace';
import { PhysicsWorkspace } from './PhysicsWorkspace';
import { openAiTutor } from '../utils/guestGuard';

export function SubjectHub() {
  return (
    <>
      {/* Full-Screen 3-Subject Selection Hub (Shown Right After Login) */}
      <div
        id="subjectMenu"
        className="subject-hub hidden"
        role="dialog"
        aria-modal="true"
        aria-labelledby="subjectHubTitle"
      >
        <div className="subject-hub-shell">
          <header className="subject-hub-topbar">
            <div className="subject-hub-user" id="subjectHubUser">
              <span className="subject-user-chip" id="subjectHubElChip">79 Au</span>
              <span className="subject-user-greeting">
                Xin chào, <strong id="subjectHubUserName">Hải Đăng</strong>
              </span>
            </div>

            <div className="subject-hub-nav">
              <button
                type="button"
                className="subject-nav-btn subject-nav-ai"
                onClick={() => openAiTutor('general')}
              >
                🤖 AI Hải Đăng
              </button>
              <button type="button" id="subjectHubProfileBtn" className="subject-nav-btn">
                Hồ sơ
              </button>
              <button type="button" id="subjectHubLogoutBtn" className="subject-nav-btn subject-nav-logout">
                Đăng xuất
              </button>
            </div>
          </header>

          <div className="subject-hub-hero">
            <h1 id="subjectHubTitle" className="subject-hub-title">
              Chọn Môn Học
            </h1>
            <p className="subject-hub-subtitle">
              Chọn một trong ba phân khu Toán học, Vật lý hoặc Hóa học để bắt đầu học và thực hành.
            </p>
          </div>

          <div className="subject-cards-grid">
            {/* 01: Toán Học */}
            <button
              type="button"
              className="subject-card subject-card-math"
              data-subject="math"
            >
              <div className="subject-card-visual" aria-hidden="true">
                <svg viewBox="0 0 120 72" fill="none">
                  <line x1="12" y1="58" x2="108" y2="58" stroke="rgba(148,163,184,0.35)" strokeWidth="1.2" />
                  <line x1="60" y1="8" x2="60" y2="66" stroke="rgba(148,163,184,0.35)" strokeWidth="1.2" />
                  <path
                    d="M18 16 Q60 92 102 16"
                    stroke="#00e5ff"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                  />
                  <line
                    x1="24"
                    y1="52"
                    x2="96"
                    y2="20"
                    stroke="#38bdf8"
                    strokeWidth="1.5"
                    strokeDasharray="4 4"
                  />
                  <circle cx="60" cy="54" r="3.5" fill="#00e5ff" />
                  <circle cx="84" cy="36" r="3" fill="#e0f2fe" />
                </svg>
              </div>
              <div className="subject-card-meta">01 · Hình học Cấp 2 &amp; 3 · Đơn vị</div>
              <h2 className="subject-card-name">Toán Học</h2>
              <p className="subject-card-desc">
                Trọn bộ công thức hình học 2D/3D &amp; tọa độ, tính chất tất cả các loại đường và bảng đổi đơn vị đo.
              </p>
              <div className="subject-card-footer">
                <span className="subject-status-ready">Đã sẵn sàng</span>
                <span className="subject-enter-label">Mở môn Toán →</span>
              </div>
            </button>

            {/* 02: Vật Lý */}
            <button
              type="button"
              className="subject-card subject-card-physics"
              data-subject="physics"
            >
              <div className="subject-card-visual" aria-hidden="true">
                <svg viewBox="0 0 120 72" fill="none">
                  <ellipse
                    cx="60"
                    cy="36"
                    rx="40"
                    ry="15"
                    transform="rotate(-22 60 36)"
                    stroke="#ffd43b"
                    strokeWidth="1.8"
                  />
                  <ellipse
                    cx="60"
                    cy="36"
                    rx="40"
                    ry="15"
                    transform="rotate(22 60 36)"
                    stroke="#fb923c"
                    strokeWidth="1.8"
                  />
                  <path
                    d="M14 36 Q26 16 38 36 T62 36 T86 36 T110 36"
                    stroke="rgba(255,212,59,0.45)"
                    strokeWidth="1.4"
                    strokeDasharray="3 3"
                  />
                  <circle cx="60" cy="36" r="5" fill="#ffd43b" />
                  <circle cx="92" cy="24" r="3" fill="#fef3c7" />
                </svg>
              </div>
              <div className="subject-card-meta">02 · Vật Lý Cấp 2 &amp; 3 · AI Giải bài</div>
              <h2 className="subject-card-name">Vật Lý</h2>
              <p className="subject-card-desc">
                Trọn bộ công thức Cơ – Nhiệt – Điện – Sóng – Quang – Hạt nhân, 15 định luật, AI tính toán &amp; đổi đơn vị.
              </p>
              <div className="subject-card-footer">
                <span className="subject-status-ready">Đã sẵn sàng</span>
                <span className="subject-enter-label">Mở môn Lý →</span>
              </div>
            </button>

            {/* 03: Hóa Học */}
            <button
              type="button"
              className="subject-card subject-card-chemistry"
              data-subject="chemistry"
            >
              <div className="subject-card-visual" aria-hidden="true">
                <svg viewBox="0 0 120 72" fill="none">
                  <polygon
                    points="60,10 83,23 83,49 60,62 37,49 37,23"
                    stroke="#38e89e"
                    strokeWidth="2.2"
                  />
                  <circle cx="60" cy="36" r="12" stroke="#00e5ff" strokeWidth="1.5" strokeDasharray="4 3" />
                  <circle cx="60" cy="10" r="3.5" fill="#38e89e" />
                  <circle cx="83" cy="49" r="3.5" fill="#00e5ff" />
                  <circle cx="37" cy="49" r="3.5" fill="#ffd43b" />
                  <line x1="83" y1="23" x2="100" y2="14" stroke="#38e89e" strokeWidth="1.6" />
                  <circle cx="102" cy="13" r="3" fill="#e2e8f0" />
                </svg>
              </div>
              <div className="subject-card-meta">03 · 118 Nguyên tố &amp; Phòng Lab</div>
              <h2 className="subject-card-name">Hóa Học</h2>
              <p className="subject-card-desc">
                Bảng Tuần Hoàn RGB, mô phỏng quỹ đạo Bohr, cân bằng phương trình, ghép chất và trắc nghiệm.
              </p>
              <div className="subject-card-footer">
                <span className="subject-status-ready">Đã sẵn sàng</span>
                <span className="subject-enter-label">Mở môn Hóa →</span>
              </div>
            </button>
          </div>
        </div>
      </div>

      {/* Dedicated Full-Screen Workspace for Math & Physics */}
      <div
        id="subjectWorkspace"
        className="subject-workspace hidden"
        role="region"
        aria-label="Không gian môn học"
      >
        <div className="subject-workspace-shell">
          <header className="subject-workspace-topbar">
            <div className="subject-workspace-left">
              <button type="button" id="workspaceBackToMenuBtn" className="subject-nav-btn">
                ← Chọn môn khác
              </button>
              <span className="subject-workspace-divider" aria-hidden="true">/</span>
              <strong id="workspaceSubjectTitle" className="subject-workspace-title rgb-text">Toán Học</strong>
            </div>
            <div className="subject-hub-nav">
              <button
                type="button"
                className="subject-nav-btn subject-nav-ai"
                onClick={() => openAiTutor()}
              >
                🤖 AI Hải Đăng
              </button>
              <button type="button" id="workspaceToChemBtn" className="subject-nav-btn subject-nav-accent">
                Mở môn Hóa Học →
              </button>
              <button type="button" id="workspaceProfileBtn" className="subject-nav-btn">
                Hồ sơ
              </button>
            </div>
          </header>

          {/* Active Math Workspace */}
          <div id="mathWorkspaceHost" className="subject-workspace-body hidden">
            <MathWorkspace />
          </div>

          {/* Active Physics Workspace */}
          <div id="physicsWorkspaceHost" className="subject-workspace-body hidden">
            <PhysicsWorkspace />
          </div>
        </div>
      </div>
    </>
  );
}

