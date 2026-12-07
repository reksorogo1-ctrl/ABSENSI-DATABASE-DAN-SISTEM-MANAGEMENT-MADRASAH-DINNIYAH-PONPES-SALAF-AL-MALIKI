import React, { useEffect, useMemo, useState } from 'react';
import { Bell, Calendar, CheckCircle2, X } from 'lucide-react';
import { AppSettings } from '../types';

interface PengurusDynamicIslandWartaProps {
  pengurusId: string;
  settings: AppSettings;
}

function hashWartaContent(text: string): string {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(36);
}

function formatTanggalWarta(isoStr?: string): string {
  const dateObj = isoStr ? new Date(isoStr) : new Date();
  const validDate = isNaN(dateObj.getTime()) ? new Date() : dateObj;
  return validDate.toLocaleDateString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });
}

export const PengurusDynamicIslandWarta: React.FC<PengurusDynamicIslandWartaProps> = ({
  pengurusId,
  settings
}) => {
  const storageKey = `sim_read_warta_${pengurusId || 'default'}`;

  const [readIds, setReadIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      const parsed = raw ? JSON.parse(raw) : [];
      setReadIds(Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : []);
    } catch {
      setReadIds([]);
    }
  }, [storageKey]);

  const activeWarta = useMemo(() => {
    const title = (settings.berita_title || '').trim();
    const deskripsi = (settings.berita_deskripsi || '').trim();
    if (!title && !deskripsi) return null;

    const id =
      (settings.berita_id || '').trim() ||
      `WARTA-${hashWartaContent(`${title}|${deskripsi}|${settings.berita_image_url || ''}`)}`;

    return {
      id,
      title: title || 'Warta & Pengumuman Madrasah Diniyah',
      deskripsi: deskripsi || settings.running_text_caption || '',
      imageUrl: (settings.berita_image_url || '').trim(),
      tanggal: formatTanggalWarta(settings.berita_updated_at),
      runningCaption: (settings.running_text_caption || '').trim()
    };
  }, [
    settings.berita_id,
    settings.berita_title,
    settings.berita_deskripsi,
    settings.berita_image_url,
    settings.berita_updated_at,
    settings.running_text_caption
  ]);

  const isUnread = Boolean(activeWarta && !readIds.includes(activeWarta.id));

  const [isExpanded, setIsExpanded] = useState<boolean>(false);
  const [isClosing, setIsClosing] = useState<boolean>(false);
  const [imgFailed, setImgFailed] = useState<boolean>(false);

  // Reset expand & image error when a brand-new Warta arrives from Supabase
  useEffect(() => {
    setIsExpanded(false);
    setIsClosing(false);
    setImgFailed(false);
  }, [activeWarta?.id]);

  if (!activeWarta || !isUnread) {
    return null;
  }

  const handleMarkAsRead = () => {
    const targetId = activeWarta.id;
    const nextIds = Array.from(new Set([...readIds, targetId]));
    try {
      localStorage.setItem(storageKey, JSON.stringify(nextIds));
    } catch {
      // Ignore storage quota errors
    }
    setIsClosing(true);
    setIsExpanded(false);
    window.setTimeout(() => {
      setReadIds(nextIds);
      setIsClosing(false);
    }, 260);
  };

  return (
    <div className="fixed top-3 left-1/2 -translate-x-1/2 z-50 pointer-events-none flex justify-center">
      {!isExpanded ? (
        <button
          type="button"
          onClick={() => setIsExpanded(true)}
          aria-label="Buka Warta Baru dari Admin"
          className={`pointer-events-auto rounded-full bg-[#031811] border border-emerald-400/40 shadow-[0_10px_30px_rgba(0,0,0,0.85)] px-4 py-2 flex items-center gap-2.5 cursor-pointer select-none hover:border-emerald-300/75 hover:bg-[#052419] active:scale-95 transition-[width,height,border-radius,transform,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            isClosing ? 'scale-75 opacity-0' : 'scale-100 opacity-100'
          }`}
        >
          <span className="relative flex items-center justify-center w-6 h-6 rounded-full bg-[#083828] border border-emerald-400/35 shrink-0">
            <Bell className="w-3.5 h-3.5 text-amber-300 animate-warta-bell" />
            <span
              aria-hidden="true"
              className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-400 ring-2 ring-[#031811]"
            >
              <span className="absolute inset-0 rounded-full bg-amber-300 animate-ping opacity-75" />
            </span>
          </span>
          <span className="text-xs font-extrabold text-emerald-50 tracking-wide whitespace-nowrap">
            Warta Baru
          </span>
          <span className="w-1.5 h-1.5 rounded-full bg-amber-400 shrink-0" aria-hidden="true" />
        </button>
      ) : (
        <div
          role="dialog"
          aria-modal="false"
          aria-label="Detail Warta Baru"
          className={`pointer-events-auto rounded-3xl w-[92vw] max-w-md p-5 bg-[#031811] border border-emerald-400/40 shadow-[0_10px_30px_rgba(0,0,0,0.85)] transition-[width,height,border-radius,transform,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] space-y-3.5 ${
            isClosing ? 'scale-90 opacity-0' : 'scale-100 opacity-100'
          }`}
        >
          <div className="flex items-start justify-between gap-3 pb-3 border-b border-emerald-400/20">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-8 h-8 rounded-2xl bg-[#072E21] border border-emerald-400/40 flex items-center justify-center shrink-0">
                <Bell className="w-4 h-4 text-amber-300" />
              </span>
              <div className="min-w-0">
                <span className="text-[11px] font-bold text-amber-300 block leading-tight">
                  Warta Baru Madrasah
                </span>
                <span className="text-[11px] text-emerald-300/85 font-mono tabular-nums inline-flex items-center gap-1 mt-0.5">
                  <Calendar className="w-3 h-3 shrink-0" />
                  <span>{activeWarta.tanggal}</span>
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={handleMarkAsRead}
              aria-label="Tutup dan Tandai Sudah Dibaca"
              className="w-8 h-8 rounded-full bg-[#072E21] hover:bg-[#0B3E2D] border border-emerald-400/30 text-emerald-200 hover:text-white flex items-center justify-center shrink-0 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {activeWarta.imageUrl && !imgFailed && (
            <div className="w-full h-36 rounded-2xl overflow-hidden border border-emerald-400/25 bg-[#02110C]">
              <img
                src={activeWarta.imageUrl}
                alt={activeWarta.title}
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="w-full h-full object-cover"
              />
            </div>
          )}

          <div className="space-y-2">
            <h4 className="text-sm sm:text-base font-extrabold text-white leading-snug">
              {activeWarta.title}
            </h4>
            <p className="text-xs text-emerald-100/90 leading-relaxed whitespace-pre-line">
              {activeWarta.deskripsi}
            </p>
            {activeWarta.runningCaption &&
              activeWarta.runningCaption !== activeWarta.deskripsi && (
                <p className="text-[11px] text-amber-200/90 leading-relaxed pt-2 border-t border-emerald-400/15">
                  {activeWarta.runningCaption}
                </p>
              )}
          </div>

          <div className="pt-2 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={handleMarkAsRead}
              className="w-full min-h-[42px] px-4 py-2 rounded-2xl bg-gradient-to-b from-[#106B4E] to-[#084230] hover:from-[#127958] hover:to-[#0a4e39] border-t border-emerald-200/45 border-x border-emerald-400/20 border-b-[2px] border-[#02120D] text-emerald-50 text-xs font-extrabold inline-flex items-center justify-center gap-2 shadow-lg active:translate-y-[1px] transition-all cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4 text-emerald-200 shrink-0" />
              <span>Tandai Sudah Dibaca</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
