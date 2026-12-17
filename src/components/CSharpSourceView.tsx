import React, { useState } from 'react';
import { Check, Copy, Download, FileCode2, Database } from 'lucide-react';
import {
  downloadWinFormZip,
  WINFORM_PROJECT_FILES,
} from '../data/winformProjectGenerator';

export const CSharpSourceView: React.FC = () => {
  const [selectedPath, setSelectedPath] = useState<string>(WINFORM_PROJECT_FILES[0].path);
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const activeFile =
    WINFORM_PROJECT_FILES.find((f) => f.path === selectedPath) || WINFORM_PROJECT_FILES[0];

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(activeFile.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard blocked
    }
  };

  const handleDownloadZip = async () => {
    setDownloading(true);
    try {
      await downloadWinFormZip();
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            Bộ mã nguồn C# WinForms + SQL Server (Mô hình 3 lớp)
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Gồm script <span className="font-mono">QuanLyQuanCafe.sql</span>, tầng DTO, tầng DAO Singleton chống SQL Injection và WinForms GUI để mở trực tiếp trên Visual Studio.
          </p>
        </div>

        <button
          type="button"
          disabled={downloading}
          onClick={() => void handleDownloadZip()}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-amber-800 hover:bg-amber-900 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="w-4 h-4" />
          <span>{downloading ? 'Đang đóng gói...' : 'Tải toàn bộ dự án (.zip)'}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* File Explorer */}
        <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-3 space-y-1">
          <div className="px-3 py-2 text-xs font-semibold text-slate-500 border-b border-slate-100 mb-1">
            Cấu trúc đồ án ({WINFORM_PROJECT_FILES.length} tệp)
          </div>
          {WINFORM_PROJECT_FILES.map((file) => {
            const isSelected = file.path === activeFile.path;
            return (
              <button
                key={file.path}
                type="button"
                onClick={() => setSelectedPath(file.path)}
                className={`w-full text-left px-3 py-2.5 rounded-lg transition-colors flex items-start gap-2.5 cursor-pointer ${
                  isSelected
                    ? 'bg-amber-50 text-amber-950 font-semibold'
                    : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                {file.language === 'sql' ? (
                  <Database className="w-4 h-4 text-amber-800 mt-0.5 shrink-0" />
                ) : (
                  <FileCode2 className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                )}
                <div className="min-w-0">
                  <div className="text-xs font-mono truncate">{file.path}</div>
                  <div className="text-[11px] text-slate-500 font-normal line-clamp-1 mt-0.5">
                    {file.description}
                  </div>
                </div>
              </button>
            );
          })}
        </aside>

        {/* Code Viewer */}
        <div className="lg:col-span-8 bg-slate-950 border border-slate-800 rounded-xl overflow-hidden">
          <div className="flex items-center justify-between gap-3 px-4 py-3 bg-slate-900 border-b border-slate-800">
            <div className="min-w-0">
              <div className="text-xs font-mono font-semibold text-slate-100 truncate">
                {activeFile.path}
              </div>
              <div className="text-[11px] text-slate-400 truncate mt-0.5">
                {activeFile.description}
              </div>
            </div>
            <button
              type="button"
              onClick={() => void handleCopy()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-200 bg-slate-800 hover:bg-slate-700 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Đã sao chép</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Sao chép</span>
                </>
              )}
            </button>
          </div>

          <pre className="p-4 text-xs font-mono text-slate-200 overflow-x-auto max-h-[620px] leading-relaxed">
            <code>{activeFile.content}</code>
          </pre>
        </div>
      </div>
    </div>
  );
};
