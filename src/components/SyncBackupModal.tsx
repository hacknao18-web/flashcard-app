import React, { useState } from 'react';
import {
  X,
  Copy,
  Check,
  Download,
  Upload,
  RefreshCw,
  Smartphone,
} from 'lucide-react';

interface SyncBackupModalProps {
  isOpen: boolean;
  darkMode: boolean;
  onClose: () => void;
  onRestoreSuccess: () => void;
}

const SYNC_KEYS = [
  'vocaflip_progress',
  'vocaflip_starred',
  'vocaflip_srs_v1',
  'vocaflip_match_best',
  'vocaflip_flip_audio',
  'vocaflip_srs_4btn',
];

function encodeUtf8Base64(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  bytes.forEach((b) => {
    binary += String.fromCharCode(b);
  });
  return btoa(binary);
}

function decodeUtf8Base64(b64: string): string {
  const binary = atob(b64.trim());
  const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

export default function SyncBackupModal({
  isOpen,
  darkMode,
  onClose,
  onRestoreSuccess,
}: SyncBackupModalProps) {
  const [copied, setCopied] = useState(false);
  const [importCode, setImportCode] = useState('');
  const [message, setMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );

  if (!isOpen) return null;

  const buildBackupPayload = () => {
    const data: Record<string, unknown> = {};
    SYNC_KEYS.forEach((key) => {
      const raw = localStorage.getItem(key);
      if (raw !== null) {
        data[key] = raw;
      }
    });
    return {
      v: 1,
      ts: Date.now(),
      data,
    };
  };

  const handleCopySyncCode = async () => {
    try {
      const payload = buildBackupPayload();
      const code = `VF1:${encodeUtf8Base64(JSON.stringify(payload))}`;
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setMessage({
        type: 'ok',
        text: 'Đã sao chép Mã Đồng Bộ! Bạn hãy gửi qua Zalo/Tin nhắn sang điện thoại rồi dán vào ô bên dưới nhé.',
      });
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setMessage({
        type: 'err',
        text: 'Trình duyệt chặn copy tự động — bạn hãy dùng nút Tải file sao lưu nhé.',
      });
    }
  };

  const handleDownloadJson = () => {
    const payload = buildBackupPayload();
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `vocaflip-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const applyPayload = (parsed: { v?: number; data?: Record<string, string> }) => {
    if (!parsed || typeof parsed.data !== 'object' || !parsed.data) {
      throw new Error('Invalid format');
    }
    Object.entries(parsed.data).forEach(([k, v]) => {
      if (SYNC_KEYS.includes(k) && typeof v === 'string') {
        localStorage.setItem(k, v);
      }
    });
    setMessage({
      type: 'ok',
      text: 'Đồng bộ thành công! Đang cập nhật dữ liệu học tập...',
    });
    setTimeout(() => {
      onRestoreSuccess();
    }, 650);
  };

  const handleRestoreFromCode = () => {
    const raw = importCode.trim();
    if (!raw) return;
    try {
      const cleaned = raw.startsWith('VF1:') ? raw.slice(4) : raw;
      const jsonStr = raw.startsWith('{') ? raw : decodeUtf8Base64(cleaned);
      const parsed = JSON.parse(jsonStr);
      applyPayload(parsed);
    } catch {
      setMessage({
        type: 'err',
        text: 'Mã đồng bộ không hợp lệ hoặc bị thiếu ký tự khi copy.',
      });
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        applyPayload(parsed);
      } catch {
        setMessage({
          type: 'err',
          text: 'File sao lưu không đúng định dạng JSON của VocaFlip.',
        });
      }
    };
    reader.readAsText(file);
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-lg rounded-3xl border p-6 sm:p-7 shadow-2xl ${
          darkMode
            ? 'bg-[#181c3a] border-[#36426b] text-slate-100'
            : 'bg-white border-slate-200 text-slate-800'
        }`}
      >
        <div className="flex items-start justify-between gap-3 mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-[#4255ff]/20 text-[#8f9bff] flex items-center justify-center">
              <Smartphone className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-base sm:text-lg">
                Đồng bộ Máy tính ↔ Điện thoại
              </h3>
              <p className={`text-xs ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                Chuyển toàn bộ từ Đã thuộc, Sao, Kỷ lục & Sổ tay SRS trong 3 giây
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl hover:bg-white/10 text-slate-400 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Step 1: Export */}
        <div
          className={`p-4 rounded-2xl border mb-4 ${
            darkMode ? 'bg-[#11142d] border-[#2e3856]' : 'bg-slate-50 border-slate-200'
          }`}
        >
          <div className="text-xs font-extrabold uppercase tracking-wider text-[#8f9bff] mb-2">
            1. Xuất tiến độ từ thiết bị này
          </div>
          <div className="flex flex-wrap gap-2.5">
            <button
              onClick={handleCopySyncCode}
              className="flex-1 min-w-[160px] py-2.5 px-4 rounded-xl bg-[#4255ff] hover:bg-[#3244e8] text-white font-bold text-xs flex items-center justify-center gap-2 transition cursor-pointer"
            >
              {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              <span>{copied ? 'Đã copy Mã Đồng Bộ!' : 'Copy Mã Đồng Bộ nhanh'}</span>
            </button>

            <button
              onClick={handleDownloadJson}
              className={`py-2.5 px-4 rounded-xl border font-bold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer ${
                darkMode
                  ? 'border-[#36426b] bg-[#1e2448] hover:bg-[#272f5c] text-slate-200'
                  : 'border-slate-200 bg-white hover:bg-slate-100 text-slate-700'
              }`}
            >
              <Download className="w-4 h-4" />
              <span>Tải file .json</span>
            </button>
          </div>
        </div>

        {/* Step 2: Import */}
        <div
          className={`p-4 rounded-2xl border ${
            darkMode ? 'bg-[#11142d] border-[#2e3856]' : 'bg-slate-50 border-slate-200'
          }`}
        >
          <div className="text-xs font-extrabold uppercase tracking-wider text-emerald-400 mb-2">
            2. Nhập tiến độ vào thiết bị này
          </div>
          <textarea
            rows={3}
            value={importCode}
            onChange={(e) => setImportCode(e.target.value)}
            placeholder="Dán Mã Đồng Bộ (bắt đầu bằng VF1:...) từ máy kia vào đây..."
            className={`w-full p-3 rounded-xl text-xs font-mono border outline-none mb-2.5 ${
              darkMode
                ? 'bg-[#1b2042] border-[#36426b] focus:border-[#4255ff] text-slate-100 placeholder:text-slate-500'
                : 'bg-white border-slate-200 focus:border-[#4255ff] text-slate-800'
            }`}
          />

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={handleRestoreFromCode}
              disabled={!importCode.trim()}
              className="flex-1 py-2.5 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-600 disabled:opacity-40 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Khôi phục từ Mã</span>
            </button>

            <label
              className={`py-2.5 px-4 rounded-xl border font-bold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer ${
                darkMode
                  ? 'border-[#36426b] bg-[#1e2448] hover:bg-[#272f5c] text-slate-200'
                  : 'border-slate-200 bg-white hover:bg-slate-100 text-slate-700'
              }`}
            >
              <Upload className="w-4 h-4" />
              <span>Chọn file .json</span>
              <input
                type="file"
                accept=".json,application/json"
                onChange={handleFileUpload}
                className="hidden"
              />
            </label>
          </div>
        </div>

        {message && (
          <div
            className={`mt-4 p-3 rounded-xl text-xs font-semibold ${
              message.type === 'ok'
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                : 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
            }`}
          >
            {message.text}
          </div>
        )}
      </div>
    </div>
  );
}
