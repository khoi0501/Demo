import React, { useEffect } from 'react';
import { X, ExternalLink } from 'lucide-react';
import { API_BASE_URL } from '../services/api';

interface FilePreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  fileUrl?: string | null;
  title?: string;
}

export const FilePreviewModal: React.FC<FilePreviewModalProps> = ({
  isOpen,
  onClose,
  fileUrl,
  title = 'Xem tệp đính kèm',
}) => {
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !fileUrl) return null;

  const fullUrl = fileUrl.startsWith('http')
    ? fileUrl
    : `${API_BASE_URL}${fileUrl.startsWith('/') ? '' : '/'}${fileUrl}`;

  const cleanPath = fileUrl.split('?')[0].toLowerCase();
  const isPdf = cleanPath.endsWith('.pdf');

  return (
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/75 p-3 backdrop-blur-sm transition-opacity animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className={`relative flex flex-col rounded-2xl bg-slate-900/90 border border-slate-700/60 shadow-2xl overflow-hidden text-white backdrop-blur-md transition-all ${
          isPdf ? 'w-full max-w-4xl h-[88vh]' : 'max-w-4xl max-h-[92vh]'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header bar */}
        <div className="flex items-center justify-between border-b border-slate-700/60 px-4 py-3 bg-slate-900/80">
          <div className="min-w-0 flex-1 pr-3">
            <h4 className="truncate text-sm font-semibold text-slate-100">{title}</h4>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <a
              href={fullUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-800 px-2.5 py-1.5 text-xs text-slate-300 transition hover:bg-slate-700 hover:text-white"
              title="Mở trong tab mới"
            >
              <ExternalLink className="size-3.5" />
              <span className="hidden sm:inline">Mở tab mới</span>
            </a>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg bg-slate-800 p-1.5 text-slate-400 transition hover:bg-red-500/20 hover:text-red-400"
              title="Đóng (ESC)"
            >
              <X className="size-4" />
            </button>
          </div>
        </div>

        {/* Content body */}
        <div className="flex-1 overflow-auto p-3 flex items-center justify-center bg-black/40">
          {isPdf ? (
            <iframe
              src={fullUrl}
              className="h-full w-full rounded-xl border border-slate-700 bg-white"
              title={title}
            />
          ) : (
            <img
              src={fullUrl}
              alt={title}
              className="max-h-[78vh] w-auto max-w-full rounded-lg object-contain shadow-md"
            />
          )}
        </div>
      </div>
    </div>
  );
};

export default FilePreviewModal;
