import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Database,
  FileText,
  Filter,
  RotateCcw,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import {
  AbsensiGuruRecord,
  AbsensiSantriRecord,
  GuruPengajar,
  Santri,
} from '../types';
import {
  AttendanceExportScope,
  AttendanceExportTarget,
  computeAttendanceSummary,
  downloadAttendanceAsWordDoc,
  downloadGuruLogAktivitasWordDoc,
  downloadGuruRekap30HariWordDoc,
  GuruRekap30HariRow,
  IndividualRekapSummaryRow,
} from '../lib/wordExportService';
import { calculateGuruAttendanceScore } from '../lib/guruAttendanceScoring';

interface ExportWordCleanupButtonProps {
  onOpen: (scope: AttendanceExportScope) => void;
  recordCount: number;
  className?: string;
}

export const ExportWordCleanupButton: React.FC<ExportWordCleanupButtonProps> = ({
  onOpen,
  recordCount,
  className = '',
}) => {
  const [selectedScope, setSelectedScope] = useState<AttendanceExportScope>('all');

  return (
    <div
      className={`flex flex-wrap items-center gap-2 bg-[#02110C] border border-emerald-400/25 rounded-2xl p-1.5 shadow-[0_10px_25px_rgba(0,0,0,0.45)] ${className}`}
    >
      <div className="flex items-center gap-1 bg-[#042218] border border-emerald-400/20 rounded-xl p-0.5">
        <button
          type="button"
          onClick={() => setSelectedScope('all')}
          className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition-[transform,colors] duration-150 ${
            selectedScope === 'all'
              ? 'btn-pill-gold-3d'
              : 'text-emerald-200/80 hover:text-white'
          }`}
        >
          Semua Rekapan
        </button>
        <button
          type="button"
          onClick={() => setSelectedScope('filtered')}
          className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition-[transform,colors] duration-150 ${
            selectedScope === 'filtered'
              ? 'btn-pill-gold-3d'
              : 'text-emerald-200/80 hover:text-white'
          }`}
        >
          Berdasarkan Filter Tanggal/Kelas
        </button>
      </div>

      <button
        type="button"
        onClick={() => onOpen(selectedScope)}
        className="btn-3d-gold px-3.5 py-2 rounded-xl text-xs flex items-center gap-1.5 shadow-lg"
        title="Unduh file Microsoft Word (.doc) resmi lalu bersihkan data rekapan dari Supabase"
      >
        <span>Export ke Word &amp; Bersihkan Database</span>
        <span className="px-1.5 py-0.5 rounded-md bg-[#02110C]/70 border border-emerald-300/30 text-[10px] font-mono text-emerald-200">
          {recordCount}
        </span>
      </button>
    </div>
  );
};

// ============================================================================
// TOMBOL & DIALOG KHUSUS 1: REKAPAN KEHADIRAN 30 HARI USTADZ/USTADZAH
// HANYA me-reset Rekapan 30 Hari, DILARANG KERAS menyentuh Log Aktivitas Terkini.
// ============================================================================
export const GuruRekap30HariWordButton: React.FC<{
  onClick: () => void;
  totalUstadzCount: number;
  className?: string;
}> = ({ onClick, totalUstadzCount, className = '' }) => (
  <button
    type="button"
    onClick={onClick}
    className={`btn-3d-gold px-3.5 py-2 rounded-xl text-xs flex items-center gap-2 shadow-lg ${className}`}
    title="Ekspor tabel Rekapan Kehadiran 30 Hari Ustadz/Ustadzah ke Word (.doc) lalu reset hanya perhitungan 30 hari di Supabase"
  >
    <RotateCcw className="w-3.5 h-3.5 shrink-0" />
    <span>Export Word Rekap 30 Hari &amp; Reset</span>
    <span className="px-1.5 py-0.5 rounded-md bg-[#02110C]/70 border border-emerald-300/30 text-[10px] font-mono text-emerald-200">
      {totalUstadzCount}
    </span>
  </button>
);

export const GuruRekap30HariWordModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  periodeBulan: string;
  rows: GuruRekap30HariRow[];
  onConfirmExecute: () => Promise<{ resetCount: number; supabaseSuccess: boolean; fileName: string; exportedCount: number }>;
}> = ({ isOpen, onClose, periodeBulan, rows, onConfirmExecute }) => {
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    if (isOpen) {
      setIsProcessing(false);
      setErrorMessage('');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const avgPersentase =
    rows.length > 0
      ? Math.round((rows.reduce((acc, r) => acc + (Number(r.persentase) || 0), 0) / rows.length) * 10) / 10
      : 0;
  const totalSesiAll = rows.reduce((a, r) => a + r.totalSesi, 0);

  const handleRun = async () => {
    setErrorMessage('');
    if (rows.length === 0) {
      setErrorMessage('Tidak ada data Ustadz/Ustadzah pada Rekapan 30 Hari ini.');
      return;
    }
    setIsProcessing(true);
    try {
      await onConfirmExecute();
      onClose();
    } catch (err: any) {
      setErrorMessage(err?.message || 'Gagal mengekspor Word atau me-reset Rekapan 30 Hari.');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[70] bg-black/85 flex items-center justify-center p-3 sm:p-4">
      <div className="bg-gradient-to-b from-[#072E21] to-[#031811] border-t border-l border-emerald-300/30 border-b-2 border-r border-black/80 shadow-[0_20px_45px_-12px_rgba(0,0,0,0.85),0_8px_20px_-6px_rgba(16,185,129,0.12)] rounded-3xl p-5 sm:p-6 max-w-xl w-full max-h-[92vh] overflow-y-auto space-y-4">
        <div className="flex items-start justify-between gap-3 pb-3 border-b border-emerald-400/20">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[#02110C] border border-emerald-400/30 flex items-center justify-center text-emerald-300 shrink-0 shadow">
              <Calendar className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-base font-extrabold text-white">
                Konfirmasi Export Word Rekap 30 Hari &amp; Reset
              </h4>
              <p className="text-xs text-emerald-200/80">
                Periode Rekapan: <b className="text-emerald-300">{periodeBulan}</b>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isProcessing}
            className="btn-luxury-danger p-1.5 rounded-xl shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="p-2.5 rounded-xl bg-[#02110C] border border-emerald-400/20">
            <span className="text-[10px] text-emerald-300 font-bold block">USTADZ TERDATA</span>
            <span className="text-base font-black text-white font-mono">{rows.length}</span>
          </div>
          <div className="p-2.5 rounded-xl bg-[#02110C] border border-emerald-400/20">
            <span className="text-[10px] text-emerald-200 font-bold block">TOTAL SESI (30 HARI)</span>
            <span className="text-base font-black text-white font-mono">{totalSesiAll}</span>
          </div>
          <div className="p-2.5 rounded-xl bg-[#02110C] border border-emerald-400/20">
            <span className="text-[10px] text-emerald-300 font-bold block">RATA-RATA HADIR</span>
            <span className="text-base font-black text-emerald-300 font-mono">{avgPersentase}%</span>
          </div>
        </div>

        <div className="p-3.5 rounded-2xl bg-rose-950/40 border border-rose-400/35 space-y-2 text-xs">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-rose-300 shrink-0 mt-0.5" />
            <div className="space-y-1 text-rose-100 leading-relaxed">
              <p className="font-extrabold text-rose-200">
                Bagian yang Akan Direset: HANYA Rekapan Kehadiran 30 Hari ({periodeBulan})
              </p>
              <p className="text-[11px] text-rose-100/90">
                Setelah file Microsoft Word (<b>.doc</b>) berisi rekapitulasi setiap Ustadz/Ustadzah dan persentase kehadirannya selesai terunduh, sistem <b>HANYA me-reset perhitungan &amp; arsip Rekapan 30 Hari</b> untuk periode <b>{periodeBulan}</b> ke nol (0) di Supabase.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-2 p-2.5 rounded-xl bg-[#042218] border border-emerald-400/30 text-[11px] text-emerald-200">
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <span>
              <b>Isolasi Penuh Aktif:</b> Tabel <b>Log Aktivitas Absensi Terkini</b>, data master <b>Ustadz/Ustadzah</b>, <b>Santri</b>, dan <b>Jadwal Pelajaran</b> <b>TIDAK AKAN TERHAPUS</b> atau ter-reset sama sekali.
            </span>
          </div>
        </div>

        {errorMessage && (
          <div className="p-3 rounded-xl bg-rose-950/70 border border-rose-400/40 text-xs text-rose-200 font-semibold">
            {errorMessage}
          </div>
        )}

        <div className="flex flex-col sm:flex-row items-center justify-end gap-2.5 pt-2 border-t border-emerald-400/20">
          <button
            type="button"
            onClick={onClose}
            disabled={isProcessing}
            className="btn-pill-dark-3d w-full sm:w-auto px-4 py-2.5 rounded-xl text-xs"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={handleRun}
            disabled={isProcessing || rows.length === 0}
            className="btn-3d-gold w-full sm:w-auto px-5 py-2.5 rounded-xl text-xs flex items-center justify-center gap-2 disabled:opacity-50"
          >
            <RotateCcw className="w-4 h-4" />
            <span>
              {isProcessing
                ? 'Mengunduh Word & Me-reset Rekap 30 Hari...'
                : 'Unduh Word (.doc) & Reset Rekap 30 Hari'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// TOMBOL & DIALOG KHUSUS 2: LOG AKTIVITAS ABSENSI USTADZ/USTADZAH TERKINI
// HANYA menghapus baris pada Log Aktivitas Terkini, TIDAK me-reset Rekap 30 Hari.
// ============================================================================
export const GuruLogAktivitasWordButton: React.FC<{
  onClick: () => void;
  logCount: number;
  className?: string;
}> = ({ onClick, logCount, className = '' }) => (
  <button
    type="button"
    onClick={onClick}
    className={`btn-3d-gold px-3.5 py-2 rounded-xl text-xs flex items-center gap-2 shadow-lg ${className}`}
    title="Ekspor Log Aktivitas Absensi Terkini ke Word (.doc) lalu bersihkan hanya tabel Log Aktivitas Terkini di Supabase"
  >
    <Trash2 className="w-3.5 h-3.5 shrink-0" />
    <span>Export Word Log Aktivitas &amp; Bersihkan</span>
    <span className="px-1.5 py-0.5 rounded-md bg-[#02110C]/70 border border-emerald-300/30 text-[10px] font-mono text-emerald-200">
      {logCount}
    </span>
  </button>
);

export const GuruLogAktivitasWordModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  logs: AbsensiGuruRecord[];
  filterLabel: string;
  onConfirmExecute: () => Promise<{ deletedCount: number; supabaseSuccess: boolean; fileName: string; exportedCount: number }>;
}> = ({ isOpen, onClose, logs, filterLabel, onConfirmExecute }) => {
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    if (isOpen) {
      setIsProcessing(false);
      setErrorMessage('');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const hadirCount = logs.filter((l) => l.status === 'Hadir').length;
  const telatCount = logs.filter((l) => l.status === 'Terlambat').length;
  const izinAlphaCount = logs.filter((l) => l.status === 'Izin' || l.status === 'Alpha').length;

  const handleRun = async () => {
    setErrorMessage('');
    if (logs.length === 0) {
      setErrorMessage('Tidak ada catatan pada tabel Log Aktivitas Absensi Terkini untuk diekspor.');
      return;
    }
    setIsProcessing(true);
    try {
      await onConfirmExecute();
      onClose();
    } catch (err: any) {
      setErrorMessage(err?.message || 'Gagal mengekspor Word atau membersihkan Log Aktivitas.');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[70] bg-black/85 flex items-center justify-center p-3 sm:p-4">
      <div className="bg-gradient-to-b from-[#072E21] to-[#031811] border-t border-l border-emerald-300/30 border-b-2 border-r border-black/80 shadow-[0_20px_45px_-12px_rgba(0,0,0,0.85),0_8px_20px_-6px_rgba(16,185,129,0.12)] rounded-3xl p-5 sm:p-6 max-w-xl w-full max-h-[92vh] overflow-y-auto space-y-4">
        <div className="flex items-start justify-between gap-3 pb-3 border-b border-emerald-400/20">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[#02110C] border border-emerald-400/30 flex items-center justify-center text-emerald-300 shrink-0 shadow">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-base font-extrabold text-white">
                Konfirmasi Export Word Log Aktivitas &amp; Bersihkan
              </h4>
              <p className="text-xs text-emerald-200/80">
                Filter Aktif: <b className="text-emerald-300">{filterLabel}</b>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isProcessing}
            className="btn-luxury-danger p-1.5 rounded-xl shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-4 gap-2 text-center">
          <div className="p-2.5 rounded-xl bg-[#02110C] border border-emerald-400/20">
            <span className="text-[10px] text-emerald-300 font-bold block">TOTAL LOG</span>
            <span className="text-base font-black text-white font-mono">{logs.length}</span>
          </div>
          <div className="p-2.5 rounded-xl bg-[#02110C] border border-emerald-400/20">
            <span className="text-[10px] text-emerald-300 font-bold block">HADIR</span>
            <span className="text-base font-black text-emerald-300 font-mono">{hadirCount}</span>
          </div>
          <div className="p-2.5 rounded-xl bg-[#02110C] border border-emerald-400/20">
            <span className="text-[10px] text-sky-300 font-bold block">TERLAMBAT</span>
            <span className="text-base font-black text-white font-mono">{telatCount}</span>
          </div>
          <div className="p-2.5 rounded-xl bg-[#02110C] border border-rose-400/25">
            <span className="text-[10px] text-rose-300 font-bold block">IZIN/ALFA</span>
            <span className="text-base font-black text-rose-200 font-mono">{izinAlphaCount}</span>
          </div>
        </div>

        <div className="p-3.5 rounded-2xl bg-rose-950/40 border border-rose-400/35 space-y-2 text-xs">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-rose-300 shrink-0 mt-0.5" />
            <div className="space-y-1 text-rose-100 leading-relaxed">
              <p className="font-extrabold text-rose-200">
                Bagian yang Akan Dibersihkan: HANYA Log Aktivitas Absensi Terkini ({logs.length} Baris)
              </p>
              <p className="text-[11px] text-rose-100/90">
                Setelah file Microsoft Word (<b>.doc</b>) berisi daftar kronologis (Tanggal, Jam Scan, Nama Ustadz/Ustadzah, Kelas, Jam Ke-1/2, Status) terunduh, sistem <b>HANYA menghapus baris pada tabel Log Aktivitas Absensi Terkini</b> di Supabase.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-2 p-2.5 rounded-xl bg-[#042218] border border-emerald-400/30 text-[11px] text-emerald-200">
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <span>
              <b>Isolasi Penuh Aktif:</b> Data pada tabel <b>Rekapan Kehadiran 30 Hari</b>, data master <b>Ustadz/Ustadzah</b>, <b>Santri</b>, dan <b>Jadwal Pelajaran</b> <b>TETAP UTUH &amp; TIDAK DIRESET</b>.
            </span>
          </div>
        </div>

        {errorMessage && (
          <div className="p-3 rounded-xl bg-rose-950/70 border border-rose-400/40 text-xs text-rose-200 font-semibold">
            {errorMessage}
          </div>
        )}

        <div className="flex flex-col sm:flex-row items-center justify-end gap-2.5 pt-2 border-t border-emerald-400/20">
          <button
            type="button"
            onClick={onClose}
            disabled={isProcessing}
            className="btn-pill-dark-3d w-full sm:w-auto px-4 py-2.5 rounded-xl text-xs"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={handleRun}
            disabled={isProcessing || logs.length === 0}
            className="btn-3d-gold w-full sm:w-auto px-5 py-2.5 rounded-xl text-xs flex items-center justify-center gap-2 disabled:opacity-50"
          >
            <Trash2 className="w-4 h-4" />
            <span>
              {isProcessing
                ? 'Mengunduh Word & Membersihkan Log...'
                : `Unduh Word (.doc) & Bersihkan ${logs.length} Log`}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};

interface ExportWordCleanupModalProps {
  isOpen: boolean;
  onClose: () => void;
  targetType: AttendanceExportTarget;
  initialScope?: AttendanceExportScope;
  allRecords: (AbsensiSantriRecord | AbsensiGuruRecord)[];
  classList: string[];
  santriList: Santri[];
  guruList: GuruPengajar[];
  bobotNilaiTelatGuru?: number;
  defaultMonthLabel?: string;
  defaultClassFilter?: string;
  onExecuteCleanup: (
    exportedRecords: (AbsensiSantriRecord | AbsensiGuruRecord)[]
  ) => Promise<{ deletedCount: number; supabaseSuccess: boolean }>;
  onSuccessNotify: (payload: {
    exportedCount: number;
    deletedCount: number;
    fileName: string;
    targetType: AttendanceExportTarget | 'guru_rekap_30' | 'guru_log_aktivitas';
    supabaseSuccess: boolean;
  }) => void;
}

function normalizeIsoDate(raw?: string): string {
  if (!raw) return '';
  const str = String(raw).trim();
  const iso = str.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (iso) {
    return `${iso[1]}-${iso[2].padStart(2, '0')}-${iso[3].padStart(2, '0')}`;
  }
  const dmy = str.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})/);
  if (dmy) {
    return `${dmy[3]}-${dmy[2].padStart(2, '0')}-${dmy[1].padStart(2, '0')}`;
  }
  return '';
}

function monthLabelToDateRange(label?: string): { start: string; end: string } {
  const now = new Date();
  let year = now.getFullYear();
  let month = now.getMonth() + 1;
  if (label) {
    const parts = label.trim().split(/\s+/);
    const months = [
      'januari',
      'februari',
      'maret',
      'april',
      'mei',
      'juni',
      'juli',
      'agustus',
      'september',
      'oktober',
      'november',
      'desember',
    ];
    if (parts.length >= 2) {
      const idx = months.findIndex((m) => parts[0].toLowerCase().startsWith(m.slice(0, 3)));
      if (idx !== -1) month = idx + 1;
      const y = parseInt(parts[1], 10);
      if (!isNaN(y)) year = y;
    }
  }
  const mm = String(month).padStart(2, '0');
  const lastDay = new Date(year, month, 0).getDate();
  return {
    start: `${year}-${mm}-01`,
    end: `${year}-${mm}-${String(lastDay).padStart(2, '0')}`,
  };
}

export const ExportWordCleanupModal: React.FC<ExportWordCleanupModalProps> = ({
  isOpen,
  onClose,
  targetType,
  initialScope = 'all',
  allRecords,
  classList,
  santriList,
  guruList,
  bobotNilaiTelatGuru = 50,
  defaultMonthLabel,
  defaultClassFilter = 'SEMUA',
  onExecuteCleanup,
  onSuccessNotify,
}) => {
  const [scope, setScope] = useState<AttendanceExportScope>(initialScope);
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  const [kelasFilter, setKelasFilter] = useState<string>(defaultClassFilter || 'SEMUA');
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string>('');

  useEffect(() => {
    if (!isOpen) return;
    setScope(initialScope);
    setKelasFilter(defaultClassFilter || 'SEMUA');
    const range = monthLabelToDateRange(defaultMonthLabel);
    setStartDate(range.start);
    setEndDate(range.end);
    setErrorMessage('');
    setIsProcessing(false);
  }, [isOpen, initialScope, defaultMonthLabel, defaultClassFilter]);

  const filteredRecords = useMemo(() => {
    const base = Array.isArray(allRecords) ? allRecords.filter((r) => r && typeof r === 'object') : [];
    if (scope === 'all') return base;

    return base.filter((rec) => {
      const recClass = String((rec as any).kelas || '').trim();
      if (kelasFilter !== 'SEMUA' && recClass.toUpperCase() !== kelasFilter.toUpperCase()) {
        return false;
      }
      const iso = normalizeIsoDate((rec as any).tanggal);
      if (startDate && iso && iso < startDate) return false;
      if (endDate && iso && iso > endDate) return false;
      if ((startDate || endDate) && !iso) return false;
      return true;
    });
  }, [allRecords, scope, kelasFilter, startDate, endDate]);

  const summary = useMemo(
    () => computeAttendanceSummary(targetType, filteredRecords),
    [targetType, filteredRecords]
  );

  const individualSummaries = useMemo<IndividualRekapSummaryRow[]>(() => {
    if (filteredRecords.length === 0) return [];

    if (targetType === 'santri') {
      const grouped = new Map<
        string,
        { id: string; nama: string; kelas: string; hadir: number; izin: number; sakit: number; alpha: number }
      >();

      (filteredRecords as AbsensiSantriRecord[]).forEach((rec) => {
        const key = String(rec.idSantri || rec.nama || '').trim().toLowerCase();
        if (!key) return;
        const matchedSantri = santriList.find(
          (s) => s.id === rec.idSantri || s.nama.trim().toLowerCase() === (rec.nama || '').trim().toLowerCase()
        );
        const existing = grouped.get(key) || {
          id: rec.idSantri || matchedSantri?.id || '-',
          nama: rec.nama || matchedSantri?.nama || '-',
          kelas: rec.kelas || matchedSantri?.kelas || '-',
          hadir: 0,
          izin: 0,
          sakit: 0,
          alpha: 0,
        };
        if (rec.status === 'Hadir') existing.hadir++;
        else if (rec.status === 'Izin') existing.izin++;
        else if (rec.status === 'Sakit') existing.sakit++;
        else if (rec.status === 'Alpha') existing.alpha++;
        grouped.set(key, existing);
      });

      return Array.from(grouped.values()).map((item) => {
        const total = item.hadir + item.izin + item.sakit + item.alpha;
        const persentase = total > 0 ? Math.min(100, Math.round((item.hadir / total) * 100)) : 0;
        const keterangan =
          total === 0
            ? 'Belum Ada Absensi'
            : persentase >= 95
            ? 'Sangat Rajin'
            : persentase >= 85
            ? 'Disiplin'
            : 'Perlu Pembinaan';
        return {
          nama: item.nama,
          identitas: item.id,
          kelas: item.kelas,
          hadir: item.hadir,
          izin: item.izin,
          sakit: item.sakit,
          alpha: item.alpha,
          persentase,
          keterangan,
        };
      });
    } else {
      const grouped = new Map<
        string,
        {
          nama: string;
          mapel: string;
          kelas: string;
          hadir: number;
          terlambat: number;
          izin: number;
          alpha: number;
        }
      >();

      (filteredRecords as AbsensiGuruRecord[]).forEach((rec) => {
        const nama = rec.ustadzAktualNama || rec.nama || '';
        const key = nama.trim().toLowerCase();
        if (!key) return;
        const matchedGuru = guruList.find((g) => g.nama.trim().toLowerCase() === key);
        const existing = grouped.get(key) || {
          nama,
          mapel: rec.mapel || matchedGuru?.mapel || '-',
          kelas: rec.kelas || matchedGuru?.kelas || '-',
          hadir: 0,
          terlambat: 0,
          izin: 0,
          alpha: 0,
        };
        if (rec.status === 'Hadir') existing.hadir++;
        else if (rec.status === 'Terlambat') existing.terlambat++;
        else if (rec.status === 'Izin') existing.izin++;
        else if (rec.status === 'Alpha') existing.alpha++;
        grouped.set(key, existing);
      });

      return Array.from(grouped.values()).map((item) => {
        const score = calculateGuruAttendanceScore(
          item.hadir,
          item.terlambat,
          item.izin,
          item.alpha,
          bobotNilaiTelatGuru
        );
        const keterangan =
          score.totalSesi === 0
            ? 'Belum Ada Sesi'
            : score.persentasePenilaian >= 95
            ? 'Sangat Teladan'
            : score.persentasePenilaian >= 85
            ? 'Tertib'
            : 'Evaluasi Disiplin';
        return {
          nama: item.nama,
          identitas: item.mapel,
          kelas: item.kelas,
          hadir: score.totalHadir,
          izin: score.izin,
          sakit: score.telat,
          alpha: score.alpha,
          persentase: score.persentasePenilaian,
          keterangan,
        };
      });
    }
  }, [filteredRecords, targetType, santriList, guruList, bobotNilaiTelatGuru]);

  if (!isOpen) return null;

  const periodeLabel =
    scope === 'all'
      ? `Semua Periode (${allRecords.length} Log)`
      : `${startDate || 'Awal'} s/d ${endDate || 'Sekarang'}`;
  const kelasLabel = scope === 'all' ? 'Semua Kelas / Angkatan' : kelasFilter;

  const handleConfirmExportAndCleanup = async () => {
    setErrorMessage('');
    if (filteredRecords.length === 0) {
      setErrorMessage('Tidak ada baris rekapan/log absensi pada pilihan ini untuk diekspor.');
      return;
    }

    setIsProcessing(true);
    try {
      const exportResult = downloadAttendanceAsWordDoc({
        targetType,
        scope,
        periodeLabel,
        kelasLabel,
        records: filteredRecords,
        individualSummaries,
        summary,
      });

      if (!exportResult.success) {
        throw new Error('Unduhan file Word gagal dipicu.');
      }

      const cleanupResult = await onExecuteCleanup(filteredRecords);

      onSuccessNotify({
        exportedCount: exportResult.exportedCount,
        deletedCount: cleanupResult.deletedCount,
        fileName: exportResult.fileName,
        targetType,
        supabaseSuccess: cleanupResult.supabaseSuccess,
      });
      onClose();
    } catch (err: any) {
      setErrorMessage(err?.message || 'Terjadi kesalahan saat mengekspor Word atau membersihkan database.');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[70] bg-black/85 flex items-center justify-center p-3 sm:p-4">
      <div className="bg-gradient-to-b from-[#072E21] to-[#031811] border-t border-l border-emerald-300/30 border-b-2 border-r border-black/80 shadow-[0_20px_45px_-12px_rgba(0,0,0,0.85),0_8px_20px_-6px_rgba(16,185,129,0.12)] rounded-3xl p-5 sm:p-6 max-w-2xl w-full max-h-[92vh] overflow-y-auto space-y-4">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 pb-3 border-b border-emerald-400/20">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[#02110C] border border-emerald-400/30 flex items-center justify-center text-emerald-300 shrink-0 shadow">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-base font-extrabold text-white">
                Export Word (.doc) &amp; Bersihkan Database Supabase
              </h4>
              <p className="text-xs text-emerald-200/80">
                Kategori:{' '}
                <b className="text-emerald-300">
                  {targetType === 'santri'
                    ? 'Rekapan & Log Absensi Santri'
                    : 'Rekapan & Log Absensi Ustadz / Ustadzah'}
                </b>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isProcessing}
            className="btn-luxury-danger p-1.5 rounded-xl shrink-0"
            title="Tutup dialog"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Pilihan Cakupan Export */}
        <div className="bg-[#02110C] border border-emerald-400/20 rounded-2xl p-4 space-y-3">
          <span className="text-xs font-bold text-emerald-200 flex items-center gap-1.5">
            <Filter className="w-3.5 h-3.5 text-emerald-400" />
            <span>Pilih Cakupan Data yang Akan Diekspor &amp; Dibersihkan:</span>
          </span>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setScope('all')}
              className={`px-3.5 py-2.5 rounded-xl text-xs font-bold text-left border transition-[transform,colors] duration-150 flex items-center justify-between ${
                scope === 'all'
                  ? 'btn-3d-gold text-emerald-50'
                  : 'bg-[#042218] border-emerald-400/20 text-emerald-200 hover:bg-[#06281D]'
              }`}
            >
              <span>Semua Rekapan</span>
              <span className="px-2 py-0.5 rounded-md bg-black/40 font-mono text-[11px]">
                {allRecords.length} log
              </span>
            </button>

            <button
              type="button"
              onClick={() => setScope('filtered')}
              className={`px-3.5 py-2.5 rounded-xl text-xs font-bold text-left border transition-[transform,colors] duration-150 flex items-center justify-between ${
                scope === 'filtered'
                  ? 'btn-3d-gold text-emerald-50'
                  : 'bg-[#042218] border-emerald-400/20 text-emerald-200 hover:bg-[#06281D]'
              }`}
            >
              <span>Berdasarkan Filter Tanggal/Kelas</span>
              <span className="px-2 py-0.5 rounded-md bg-black/40 font-mono text-[11px]">
                {scope === 'filtered' ? `${filteredRecords.length} log` : 'Filter'}
              </span>
            </button>
          </div>

          {scope === 'filtered' && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2 border-t border-emerald-400/15 text-xs">
              <div>
                <label className="text-[11px] font-bold text-emerald-300 block mb-1">
                  Dari Tanggal
                </label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full bg-[#042218] border border-emerald-400/30 rounded-xl px-2.5 py-2 text-xs text-white focus:outline-none focus:border-emerald-300"
                />
              </div>
              <div>
                <label className="text-[11px] font-bold text-emerald-300 block mb-1">
                  Sampai Tanggal
                </label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full bg-[#042218] border border-emerald-400/30 rounded-xl px-2.5 py-2 text-xs text-white focus:outline-none focus:border-emerald-300"
                />
              </div>
              <div>
                <label className="text-[11px] font-bold text-emerald-300 block mb-1">
                  Filter Kelas / Angkatan
                </label>
                <select
                  value={kelasFilter}
                  onChange={(e) => setKelasFilter(e.target.value)}
                  className="w-full bg-[#042218] border border-emerald-400/30 rounded-xl px-2.5 py-2 text-xs text-emerald-100 font-semibold focus:outline-none cursor-pointer"
                >
                  <option value="SEMUA">SEMUA KELAS</option>
                  {classList.map((kls) => (
                    <option key={kls} value={kls}>
                      {kls}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}
        </div>

        {/* Ringkasan Rekapitulasi Preview */}
        <div className="bg-[#02110C] border border-emerald-400/20 rounded-2xl p-4 space-y-2.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-emerald-200 flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-emerald-400" />
              <span>Pratinjau Ringkasan Rekapitulasi yang Akan Diunduh:</span>
            </span>
            <span className="font-mono font-bold text-emerald-300">
              {filteredRecords.length} Baris Log
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
            <div className="p-2.5 rounded-xl bg-[#042218] border border-emerald-400/20">
              <span className="text-[10px] text-emerald-300 font-bold block">HADIR</span>
              <span className="text-base font-black text-white font-mono">{summary.hadir}</span>
            </div>
            <div className="p-2.5 rounded-xl bg-[#042218] border border-emerald-400/20">
              <span className="text-[10px] text-emerald-200 font-bold block">IZIN</span>
              <span className="text-base font-black text-white font-mono">{summary.izin}</span>
            </div>
            <div className="p-2.5 rounded-xl bg-[#042218] border border-emerald-400/20">
              <span className="text-[10px] text-sky-300 font-bold block">
                {targetType === 'santri' ? 'SAKIT' : 'TERLAMBAT'}
              </span>
              <span className="text-base font-black text-white font-mono">
                {targetType === 'santri' ? summary.sakit : summary.terlambat || 0}
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-[#042218] border border-rose-400/25">
              <span className="text-[10px] text-rose-300 font-bold block">ALPHA</span>
              <span className="text-base font-black text-rose-200 font-mono">{summary.alpha}</span>
            </div>
          </div>
        </div>

        {/* Konfirmasi Otomatis Hapus dari Supabase */}
        <div className="p-3.5 rounded-2xl bg-rose-950/40 border border-rose-400/35 space-y-2 text-xs">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-rose-300 shrink-0 mt-0.5" />
            <div className="space-y-1 text-rose-100 leading-relaxed">
              <p className="font-extrabold text-rose-200">
                Konfirmasi Penghapusan Otomatis Database Supabase
              </p>
              <p className="text-[11px] text-rose-100/90">
                Setelah file Microsoft Word (<b>.doc</b>) berhasil terunduh ke perangkat Anda, sebanyak{' '}
                <b className="text-white font-mono">{filteredRecords.length}</b> baris rekapan/log absensi tersebut akan{' '}
                <b>otomatis dihapus dari database pusat Supabase</b> untuk menghemat ruang penyimpanan.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-2 p-2.5 rounded-xl bg-[#042218] border border-emerald-400/30 text-[11px] text-emerald-200">
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <span>
              <b>Proteksi Data Master Aktif:</b> Proses ini HANYA menghapus tabel log/rekapan absensi yang diekspor, dan{' '}
              <b>TIDAK menyentuh</b> data master <b>Santri</b>, <b>Ustadz/Ustadzah</b>, maupun <b>Jadwal Pelajaran</b>.
            </span>
          </div>
        </div>

        {errorMessage && (
          <div className="p-3 rounded-xl bg-rose-950/70 border border-rose-400/40 text-xs text-rose-200 font-semibold">
            {errorMessage}
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row items-center justify-end gap-2.5 pt-2 border-t border-emerald-400/20">
          <button
            type="button"
            onClick={onClose}
            disabled={isProcessing}
            className="btn-pill-dark-3d w-full sm:w-auto px-4 py-2.5 rounded-xl text-xs"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={handleConfirmExportAndCleanup}
            disabled={isProcessing || filteredRecords.length === 0}
            className="btn-3d-gold w-full sm:w-auto px-5 py-2.5 rounded-xl text-xs flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isProcessing ? (
              <>
                <Database className="w-4 h-4 animate-pulse" />
                <span>Mengunduh Word &amp; Membersihkan Supabase...</span>
              </>
            ) : (
              <>
                <Trash2 className="w-4 h-4" />
                <span>
                  Unduh Word (.doc) &amp; Hapus {filteredRecords.length} Log dari Supabase
                </span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

interface ExportCleanupToastProps {
  result: {
    exportedCount: number;
    deletedCount: number;
    fileName: string;
    targetType: AttendanceExportTarget | 'guru_rekap_30' | 'guru_log_aktivitas';
    supabaseSuccess: boolean;
  } | null;
  onDismiss: () => void;
}

export const ExportCleanupToast: React.FC<ExportCleanupToastProps> = ({ result, onDismiss }) => {
  if (!result) return null;

  const isRekap30 = result.targetType === 'guru_rekap_30';
  const isLogAktivitas = result.targetType === 'guru_log_aktivitas';

  return (
    <div className="fixed bottom-4 right-4 z-[80] max-w-md w-[calc(100%-2rem)] bg-gradient-to-b from-[#072E21] to-[#031811] border-t border-l border-emerald-300/40 border-b-2 border-r border-black/80 shadow-[0_20px_45px_-12px_rgba(0,0,0,0.85),0_8px_20px_-6px_rgba(16,185,129,0.2)] rounded-2xl p-4 space-y-2">
      <div className="flex items-start justify-between gap-2.5">
        <div className="flex items-start gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-[#084230] border border-emerald-300/40 flex items-center justify-center text-emerald-200 shrink-0">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div className="text-xs space-y-1">
            <p className="font-extrabold text-white">
              {isRekap30
                ? 'Export Word Rekap 30 Hari & Reset Berhasil!'
                : isLogAktivitas
                ? 'Export Word Log Aktivitas & Pembersihan Berhasil!'
                : 'Export Word & Pembersihan Database Berhasil!'}
            </p>
            <p className="text-emerald-200 leading-relaxed">
              {isRekap30 ? (
                <>
                  Rekapan 30 hari untuk <b className="text-white font-mono">{result.exportedCount}</b> Ustadz/Ustadzah berhasil diunduh (
                  <span className="font-mono text-emerald-300">{result.fileName}</span>) dan{' '}
                  <b className="text-white font-mono">{result.deletedCount}</b> data rekapan 30 hari direset di Supabase. Log Aktivitas Terkini tetap aman.
                </>
              ) : isLogAktivitas ? (
                <>
                  Sebanyak <b className="text-white font-mono">{result.exportedCount}</b> baris Log Aktivitas Absensi Terkini berhasil diunduh (
                  <span className="font-mono text-emerald-300">{result.fileName}</span>) dan{' '}
                  <b className="text-white font-mono">{result.deletedCount}</b> baris log dibersihkan dari Supabase. Rekapan 30 Hari tetap utuh.
                </>
              ) : (
                <>
                  Sebanyak <b className="text-white font-mono">{result.exportedCount}</b> baris log absensi{' '}
                  <b>{result.targetType === 'santri' ? 'Santri' : 'Ustadz/Ustadzah'}</b> berhasil diunduh ke Word (
                  <span className="font-mono text-emerald-300">{result.fileName}</span>) dan{' '}
                  <b className="text-white font-mono">{result.deletedCount}</b> baris data telah dibersihkan dari{' '}
                  {result.supabaseSuccess ? 'database pusat Supabase' : 'penyimpanan lokal & antrean sinkronisasi Supabase'}.
                </>
              )}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onDismiss}
          className="text-emerald-300 hover:text-white p-1 rounded-lg"
          title="Tutup notifikasi"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};

export { downloadGuruRekap30HariWordDoc, downloadGuruLogAktivitasWordDoc };
