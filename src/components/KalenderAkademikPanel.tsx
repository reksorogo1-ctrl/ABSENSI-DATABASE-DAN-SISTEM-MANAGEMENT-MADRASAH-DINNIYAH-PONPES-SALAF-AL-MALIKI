import React, { useMemo, useState } from 'react';
import {
  Bell,
  BellRing,
  Calendar as CalendarIcon,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Database,
  Edit3,
  MapPin,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { KalenderAkademikEvent } from '../types';
import {
  OFFICIAL_ALMALIKI_KALENDER_EVENTS,
  OFFICIAL_NOTIF_LOGO_URL,
  eventMatchesIsoDate,
  formatHijriDayMonth,
  formatHijriFull,
  formatMasehiLong,
  formatMasehiShort,
  getHijriParts,
  getKalenderNotifEnabled,
  getNotificationPermissionStatus,
  inferSemesterFromEvent,
  mergeWithOfficialAlMalikiEvents,
  parseIsoDateLocal,
  requestKalenderNotificationPermission,
  sendKalenderSystemNotification,
  setKalenderNotifEnabled,
  sortKalenderEvents,
  toLocalIsoDate,
} from '../lib/kalenderAkademikService';

interface KalenderAkademikPanelProps {
  kalenderList: KalenderAkademikEvent[];
  canEdit?: boolean;
  onSaveKalender?: (event: KalenderAkademikEvent) => void;
  onDeleteKalender?: (id: string) => void;
  onBatchSaveKalender?: (events: KalenderAkademikEvent[]) => Promise<void> | void;
  title?: string;
  subtitle?: string;
}

type SemesterFilter = 'Semua' | 'Semester Ganjil' | 'Semester Genap';
type KategoriFilter =
  | 'Semua'
  | 'Rapat'
  | 'Ujian'
  | 'Kegiatan'
  | 'Libur'
  | 'Pengajian'
  | 'Peringatan';

const DAY_HEADERS = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

const MONTH_NAMES_ID = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

function getCategoryBadgeStyle(kategori: KalenderAkademikEvent['kategori']): {
  badge: string;
  dot: string;
  chip: string;
} {
  switch (kategori) {
    case 'Rapat':
      return {
        badge: 'bg-rose-500/20 text-rose-200 border border-rose-400/40',
        dot: 'bg-rose-400',
        chip: 'bg-rose-500/25 text-rose-200 border-rose-400/40',
      };
    case 'Ujian':
      return {
        badge: 'bg-amber-500/20 text-amber-200 border border-amber-400/40',
        dot: 'bg-amber-400',
        chip: 'bg-amber-500/25 text-amber-200 border-amber-400/40',
      };
    case 'Libur':
      return {
        badge: 'bg-sky-500/20 text-sky-200 border border-sky-400/40',
        dot: 'bg-sky-400',
        chip: 'bg-sky-500/25 text-sky-200 border-sky-400/40',
      };
    case 'Pengajian':
      return {
        badge: 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/40',
        dot: 'bg-emerald-400',
        chip: 'bg-emerald-500/25 text-emerald-200 border-emerald-400/40',
      };
    case 'Peringatan':
      return {
        badge: 'bg-purple-500/20 text-purple-200 border border-purple-400/40',
        dot: 'bg-purple-400',
        chip: 'bg-purple-500/25 text-purple-200 border-purple-400/40',
      };
    case 'Kegiatan':
    default:
      return {
        badge: 'bg-teal-500/20 text-teal-200 border border-teal-400/40',
        dot: 'bg-teal-400',
        chip: 'bg-teal-500/25 text-teal-200 border-teal-400/40',
      };
  }
}

export const KalenderAkademikPanel: React.FC<KalenderAkademikPanelProps> = ({
  kalenderList,
  canEdit = false,
  onSaveKalender,
  onDeleteKalender,
  onBatchSaveKalender,
  title = 'Kalender Akademik Pondok Pesantren Salaf Al Maliki',
  subtitle = 'Kalender Ganda Masehi & Hijriyah Real-Time beserta Agenda Resmi Semester Ganjil & Genap',
}) => {
  const todayDate = useMemo(() => new Date(), []);
  const todayIso = useMemo(() => toLocalIsoDate(todayDate), [todayDate]);
  const todayMasehiLabel = useMemo(() => formatMasehiLong(todayDate), [todayDate]);
  const todayHijriLabel = useMemo(() => formatHijriFull(todayDate), [todayDate]);

  // Kalender bulan aktif (default ke bulan hari ini)
  const [viewYear, setViewYear] = useState<number>(() => todayDate.getFullYear());
  const [viewMonth, setViewMonth] = useState<number>(() => todayDate.getMonth());
  const [selectedIsoDate, setSelectedIsoDate] = useState<string | null>(null);

  // Filter agenda
  const [semesterFilter, setSemesterFilter] = useState<SemesterFilter>('Semua');
  const [kategoriFilter, setKategoriFilter] = useState<KategoriFilter>('Semua');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Status Notifikasi HP
  const [notifPermission, setNotifPermission] = useState<NotificationPermission | 'unsupported'>(
    () => getNotificationPermissionStatus()
  );
  const [notifEnabled, setNotifEnabledState] = useState<boolean>(() => getKalenderNotifEnabled());
  const [feedbackBanner, setFeedbackBanner] = useState<{
    type: 'success' | 'warning' | 'error';
    message: string;
  } | null>(null);

  // Modal Tambah / Edit Agenda
  const [showModal, setShowModal] = useState<boolean>(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [isSeeding, setIsSeeding] = useState<boolean>(false);

  const [formState, setFormState] = useState<{
    judul: string;
    tanggalMulai: string;
    tanggalSelesai: string;
    tanggalHijriyah: string;
    semester: 'Semester Ganjil' | 'Semester Genap';
    kategori: KalenderAkademikEvent['kategori'];
    waktu: string;
    lokasi: string;
    sasaran: string;
    deskripsi: string;
    isUrgentNotif: boolean;
  }>({
    judul: '',
    tanggalMulai: todayIso,
    tanggalSelesai: '',
    tanggalHijriyah: formatHijriDayMonth(todayIso),
    semester: 'Semester Ganjil',
    kategori: 'Rapat',
    waktu: '19.30 WIB - Selesai',
    lokasi: 'Aula Utama Pondok Pesantren Salaf Al Maliki',
    sasaran: 'Seluruh Santri, Asatidz & Pengurus',
    deskripsi: '',
    isUrgentNotif: true,
  });

  const sortedEvents = useMemo(() => sortKalenderEvents(kalenderList), [kalenderList]);

  // Hitung grid bulanan (42 sel / 6 minggu) lengkap dengan Hijriyah real-time
  const calendarCells = useMemo(() => {
    const firstOfMonth = new Date(viewYear, viewMonth, 1, 12, 0, 0);
    const startDayOfWeek = firstOfMonth.getDay(); // 0 = Minggu
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const totalCells = startDayOfWeek + daysInMonth > 35 ? 42 : 35;

    const cells: Array<{
      date: Date;
      iso: string;
      inCurrentMonth: boolean;
      isToday: boolean;
      hijriDay: string;
      hijriMonth: string;
      hijriFull: string;
      events: KalenderAkademikEvent[];
    }> = [];

    for (let i = 0; i < totalCells; i++) {
      const cellDate = new Date(viewYear, viewMonth, 1 - startDayOfWeek + i, 12, 0, 0);
      const iso = toLocalIsoDate(cellDate);
      const inCurrentMonth = cellDate.getMonth() === viewMonth && cellDate.getFullYear() === viewYear;
      const hijri = getHijriParts(cellDate);
      const dayEvents = sortedEvents.filter((ev) => eventMatchesIsoDate(ev, iso));

      cells.push({
        date: cellDate,
        iso,
        inCurrentMonth,
        isToday: iso === todayIso,
        hijriDay: hijri.day,
        hijriMonth: hijri.month,
        hijriFull: hijri.full,
        events: dayEvents,
      });
    }
    return cells;
  }, [viewYear, viewMonth, sortedEvents, todayIso]);

  // Rentang bulan Hijriyah pada bulan Masehi aktif
  const monthHijriHeader = useMemo(() => {
    const first = getHijriParts(new Date(viewYear, viewMonth, 1, 12, 0, 0));
    const last = getHijriParts(new Date(viewYear, viewMonth + 1, 0, 12, 0, 0));
    if (!first.month) return '';
    if (first.month === last.month && first.year === last.year) {
      return `${first.month} ${first.year}`;
    }
    if (first.year === last.year) {
      return `${first.month} – ${last.month} ${first.year}`;
    }
    return `${first.month} ${first.year} – ${last.month} ${last.year}`;
  }, [viewYear, viewMonth]);

  // Agenda terfilter untuk daftar/tabel
  const filteredEvents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return sortedEvents.filter((evt) => {
      const sem = inferSemesterFromEvent(evt);
      if (semesterFilter !== 'Semua' && sem !== semesterFilter) return false;
      if (kategoriFilter !== 'Semua' && evt.kategori !== kategoriFilter) return false;
      if (selectedIsoDate && !eventMatchesIsoDate(evt, selectedIsoDate)) return false;
      if (q) {
        const hay = `${evt.judul} ${evt.tanggalHijriyah || ''} ${evt.lokasi} ${evt.deskripsi} ${evt.kategori} ${sem}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [sortedEvents, semesterFilter, kategoriFilter, selectedIsoDate, searchQuery]);

  // Statistik ringkas
  const summaryCounts = useMemo(() => {
    let ganjil = 0;
    let genap = 0;
    let urgent = 0;
    sortedEvents.forEach((ev) => {
      if (inferSemesterFromEvent(ev) === 'Semester Genap') genap += 1;
      else ganjil += 1;
      if (ev.isUrgentNotif) urgent += 1;
    });
    return { total: sortedEvents.length, ganjil, genap, urgent };
  }, [sortedEvents]);

  const showTempBanner = (type: 'success' | 'warning' | 'error', message: string) => {
    setFeedbackBanner({ type, message });
    window.setTimeout(() => {
      setFeedbackBanner((prev) => (prev?.message === message ? null : prev));
    }, 5000);
  };

  const handleToggleHpNotification = async () => {
    if (notifPermission === 'unsupported') {
      showTempBanner('error', 'Perangkat atau browser ini tidak mendukung Notifikasi Sistem.');
      return;
    }

    if (notifPermission === 'granted' && notifEnabled) {
      setKalenderNotifEnabled(false);
      setNotifEnabledState(false);
      showTempBanner('warning', 'Pengingat Notifikasi HP dinonaktifkan sementara.');
      return;
    }

    const res = await requestKalenderNotificationPermission();
    setNotifPermission(res.permission);
    setNotifEnabledState(res.granted);

    if (res.granted) {
      showTempBanner(
        'success',
        'Notifikasi HP aktif! Pengingat otomatis H-1 & Hari-H akan muncul di jendela perangkat Anda.'
      );
      await sendKalenderSystemNotification({
        title: 'Notifikasi Kalender Al Maliki Aktif',
        body: `Hari ini: ${todayMasehiLabel} (${todayHijriLabel})`,
        tag: 'almaliki-kalender-activated',
      });
    } else if (res.permission === 'denied') {
      showTempBanner(
        'error',
        'Izin notifikasi diblokir browser. Aktifkan izin Notifikasi pada pengaturan situs di browser/HP Anda.'
      );
    }
  };

  const handleTestNotificationNow = async () => {
    let currentPerm = getNotificationPermissionStatus();
    if (currentPerm === 'default') {
      const req = await requestKalenderNotificationPermission();
      currentPerm = req.permission;
      setNotifPermission(currentPerm);
      setNotifEnabledState(req.granted);
    }

    if (currentPerm !== 'granted') {
      showTempBanner(
        'warning',
        'Mohon izinkan Notifikasi HP terlebih dahulu agar jendela notifikasi sistem dapat tampil.'
      );
      return;
    }

    const nextUpcoming =
      sortedEvents.find((ev) => (ev.tanggalMulai || '') >= todayIso) ||
      OFFICIAL_ALMALIKI_KALENDER_EVENTS[0];

    const res = await sendKalenderSystemNotification({
      title: 'Pengingat Agenda Ponpes Salaf Al Maliki',
      body: nextUpcoming
        ? `${nextUpcoming.judul} • ${formatMasehiShort(nextUpcoming.tanggalMulai)} (${
            nextUpcoming.tanggalHijriyah || formatHijriDayMonth(nextUpcoming.tanggalMulai)
          })`
        : `Kalender Ganda Real-Time: ${todayMasehiLabel} (${todayHijriLabel})`,
      tag: `almaliki-test-${Date.now()}`,
    });

    if (res.delivered) {
      showTempBanner('success', 'Notifikasi uji coba berhasil dikirim ke jendela sistem perangkat Anda.');
    } else {
      showTempBanner('error', res.reason || 'Gagal mengirim notifikasi sistem.');
    }
  };

  const handleSeedOfficialSchedule = async () => {
    setIsSeeding(true);
    try {
      const merged = mergeWithOfficialAlMalikiEvents(kalenderList);
      if (onBatchSaveKalender) {
        await onBatchSaveKalender(merged);
      } else if (onSaveKalender) {
        for (const ev of merged) {
          onSaveKalender(ev);
        }
      }
      showTempBanner(
        'success',
        `Jadwal Akademik Resmi Al Maliki (${OFFICIAL_ALMALIKI_KALENDER_EVENTS.length} agenda Semester Ganjil & Genap) berhasil dimuat & disinkronkan ke Supabase.`
      );
    } catch {
      showTempBanner('error', 'Terjadi kendala saat memuat jadwal resmi Al Maliki.');
    } finally {
      setIsSeeding(false);
    }
  };

  const openCreateModal = (presetIso?: string) => {
    const startIso = presetIso || selectedIsoDate || todayIso;
    setEditingId(null);
    setFormState({
      judul: '',
      tanggalMulai: startIso,
      tanggalSelesai: '',
      tanggalHijriyah: formatHijriDayMonth(startIso),
      semester: inferSemesterFromEvent({
        id: '',
        judul: '',
        tanggalMulai: startIso,
        kategori: 'Kegiatan',
        lokasi: '',
        deskripsi: '',
      }),
      kategori: 'Rapat',
      waktu: '19.30 WIB - Selesai',
      lokasi: 'Aula Utama Pondok Pesantren Salaf Al Maliki',
      sasaran: 'Seluruh Santri, Asatidz & Pengurus',
      deskripsi: '',
      isUrgentNotif: true,
    });
    setShowModal(true);
  };

  const openEditModal = (evt: KalenderAkademikEvent) => {
    setEditingId(evt.id);
    setFormState({
      judul: evt.judul || '',
      tanggalMulai: (evt.tanggalMulai || todayIso).slice(0, 10),
      tanggalSelesai: evt.tanggalSelesai ? evt.tanggalSelesai.slice(0, 10) : '',
      tanggalHijriyah: evt.tanggalHijriyah || formatHijriDayMonth(evt.tanggalMulai),
      semester: inferSemesterFromEvent(evt),
      kategori: evt.kategori || 'Kegiatan',
      waktu: evt.waktu || '',
      lokasi: evt.lokasi || '',
      sasaran: evt.sasaran || '',
      deskripsi: evt.deskripsi || '',
      isUrgentNotif: Boolean(evt.isUrgentNotif),
    });
    setShowModal(true);
  };

  const handleSubmitForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formState.judul.trim() || !formState.tanggalMulai) {
      showTempBanner('warning', 'Nama kegiatan dan tanggal pelaksanaan wajib diisi.');
      return;
    }

    const payload: KalenderAkademikEvent = {
      id: editingId || `ALM-CUSTOM-${Date.now()}`,
      judul: formState.judul.trim(),
      tanggalMulai: formState.tanggalMulai,
      tanggalSelesai: formState.tanggalSelesai.trim() || undefined,
      tanggalHijriyah:
        formState.tanggalHijriyah.trim() || formatHijriDayMonth(formState.tanggalMulai),
      semester: formState.semester,
      kategori: formState.kategori,
      waktu: formState.waktu.trim() || undefined,
      lokasi: formState.lokasi.trim() || 'Pondok Pesantren Salaf Al Maliki',
      sasaran: formState.sasaran.trim() || undefined,
      deskripsi: formState.deskripsi.trim() || 'Agenda resmi Madrasah Diniyah Ponpes Salaf Al Maliki.',
      isUrgentNotif: formState.isUrgentNotif,
    };

    if (onSaveKalender) {
      onSaveKalender(payload);
    }

    // Otomatis arahkan grid kalender ke bulan acara yang baru disimpan
    const parsed = parseIsoDateLocal(payload.tanggalMulai);
    if (parsed) {
      setViewYear(parsed.getFullYear());
      setViewMonth(parsed.getMonth());
    }

    setShowModal(false);
    showTempBanner(
      'success',
      editingId
        ? `Agenda "${payload.judul}" berhasil diperbarui ke Supabase.`
        : `Agenda baru "${payload.judul}" berhasil ditambahkan & disinkronkan ke Supabase.`
    );
  };

  const handleConfirmDelete = (id: string, judul: string) => {
    if (onDeleteKalender) {
      onDeleteKalender(id);
    }
    setPendingDeleteId(null);
    showTempBanner('success', `Agenda "${judul}" berhasil dihapus dari kalender.`);
  };

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleJumpToday = () => {
    setViewYear(todayDate.getFullYear());
    setViewMonth(todayDate.getMonth());
    setSelectedIsoDate(todayIso);
  };

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* HEADER UTAMA + REAL-TIME HARI INI (MASEHI & HIJRIYAH) + NOTIFIKASI HP */}
      <div className="card-3d rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-[#d4af37]/30 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-[#072E21] border border-[#d4af37]/50 flex items-center justify-center shrink-0 shadow-lg overflow-hidden">
              <img
                src={OFFICIAL_NOTIF_LOGO_URL}
                alt="Logo Ponpes Salaf Al Maliki"
                className="w-9 h-9 object-contain"
              />
            </div>
            <div>
              <h2 className="text-base sm:text-xl font-extrabold text-white text-gold-3d leading-snug">
                {title}
              </h2>
              <p className="text-xs text-emerald-200/90 mt-0.5">{subtitle}</p>
              <div className="mt-2 inline-flex flex-wrap items-center gap-2 bg-[#02180e]/90 border border-emerald-400/30 rounded-xl px-3 py-1.5 text-[11px]">
                <span className="font-bold text-[#d4af37]">Hari Ini:</span>
                <span className="text-white font-semibold">{todayMasehiLabel}</span>
                <span className="text-emerald-400">•</span>
                <span className="text-emerald-300 font-bold">{todayHijriLabel}</span>
              </div>
            </div>
          </div>

          {/* KONTROL NOTIFIKASI HP & AKSI ADMIN */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleToggleHpNotification}
              className={`px-3.5 py-2 rounded-xl text-xs font-extrabold flex items-center gap-2 border transition shadow ${
                notifPermission === 'granted' && notifEnabled
                  ? 'bg-emerald-600/25 border-emerald-400/60 text-emerald-200 hover:bg-emerald-600/35'
                  : 'bg-[#072E21] border-[#d4af37]/50 text-[#d4af37] hover:bg-[#0b3f2d]'
              }`}
            >
              {notifPermission === 'granted' && notifEnabled ? (
                <BellRing className="w-4 h-4 text-emerald-300" />
              ) : (
                <Bell className="w-4 h-4 text-[#d4af37]" />
              )}
              <span>
                {notifPermission === 'granted' && notifEnabled
                  ? 'Notifikasi HP Aktif'
                  : 'Aktifkan Notifikasi HP'}
              </span>
            </button>

            <button
              type="button"
              onClick={handleTestNotificationNow}
              className="px-3.5 py-2 rounded-xl text-xs font-bold bg-[#042419] hover:bg-[#083827] border border-emerald-400/35 text-white flex items-center gap-1.5 transition shadow"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#d4af37]" />
              <span>Tes Notifikasi HP Sekarang</span>
            </button>

            {canEdit && (
              <>
                <button
                  type="button"
                  onClick={handleSeedOfficialSchedule}
                  disabled={isSeeding}
                  className="px-3.5 py-2 rounded-xl text-xs font-bold bg-[#093224] hover:bg-[#0e4431] border border-emerald-400/45 text-emerald-100 flex items-center gap-1.5 transition shadow disabled:opacity-60"
                >
                  <Database className="w-3.5 h-3.5 text-emerald-300" />
                  <span>
                    {isSeeding ? 'Memuat Jadwal...' : 'Muat Jadwal Akademik Resmi Al Maliki'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => openCreateModal()}
                  className="btn-3d-gold px-4 py-2 rounded-xl text-black font-extrabold text-xs flex items-center gap-1.5 shadow"
                >
                  <Plus className="w-4 h-4 text-black" />
                  <span>+ Tambah Agenda</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* FEEDBACK BANNER */}
        {feedbackBanner && (
          <div
            className={`rounded-xl px-4 py-2.5 text-xs font-semibold flex items-center justify-between gap-2 border ${
              feedbackBanner.type === 'success'
                ? 'bg-emerald-950/80 border-emerald-400/50 text-emerald-200'
                : feedbackBanner.type === 'warning'
                ? 'bg-amber-950/80 border-amber-400/50 text-amber-200'
                : 'bg-rose-950/80 border-rose-400/50 text-rose-200'
            }`}
          >
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{feedbackBanner.message}</span>
            </div>
            <button
              type="button"
              onClick={() => setFeedbackBanner(null)}
              className="p-1 rounded hover:bg-white/10"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* RINGKASAN METRIK */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
          <div className="bg-[#02180e]/85 border border-emerald-400/20 rounded-xl p-3">
            <div className="text-[11px] text-emerald-300/80">Total Agenda</div>
            <div className="text-lg font-extrabold text-white mt-0.5">{summaryCounts.total}</div>
          </div>
          <div className="bg-[#02180e]/85 border border-amber-400/25 rounded-xl p-3">
            <div className="text-[11px] text-amber-300/90">Semester Ganjil</div>
            <div className="text-lg font-extrabold text-amber-200 mt-0.5">{summaryCounts.ganjil}</div>
          </div>
          <div className="bg-[#02180e]/85 border border-sky-400/25 rounded-xl p-3">
            <div className="text-[11px] text-sky-300/90">Semester Genap</div>
            <div className="text-lg font-extrabold text-sky-200 mt-0.5">{summaryCounts.genap}</div>
          </div>
          <div className="bg-[#02180e]/85 border border-rose-400/25 rounded-xl p-3">
            <div className="text-[11px] text-rose-300/90">Agenda Prioritas</div>
            <div className="text-lg font-extrabold text-rose-200 mt-0.5">{summaryCounts.urgent}</div>
          </div>
        </div>
      </div>

      {/* GRID KALENDER GANDA MASEHI & HIJRIYAH REAL-TIME */}
      <div className="card-3d rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-emerald-400/25 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#d4af37]/20 pb-3">
          <div>
            <div className="flex items-center gap-2">
              <CalendarIcon className="w-5 h-5 text-[#d4af37]" />
              <h3 className="text-base sm:text-lg font-extrabold text-white">
                {MONTH_NAMES_ID[viewMonth]} {viewYear}
              </h3>
            </div>
            <p className="text-xs text-emerald-300 font-semibold mt-0.5">{monthHijriHeader}</p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrevMonth}
              className="p-2 rounded-xl bg-[#042419] hover:bg-[#083a28] border border-emerald-400/30 text-white transition"
              title="Bulan Sebelumnya"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleJumpToday}
              className="px-3.5 py-2 rounded-xl bg-[#072E21] hover:bg-[#0b4330] border border-[#d4af37]/45 text-[#d4af37] text-xs font-extrabold transition"
            >
              Hari Ini
            </button>
            <button
              type="button"
              onClick={handleNextMonth}
              className="p-2 rounded-xl bg-[#042419] hover:bg-[#083a28] border border-emerald-400/30 text-white transition"
              title="Bulan Berikutnya"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* LEGENDA WARNA */}
        <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-300">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-400" /> Rapat
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-400" /> Ujian
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-teal-400" /> Kegiatan
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-sky-400" /> Libur
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" /> Pengajian
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-purple-400" /> Peringatan
          </span>
        </div>

        {/* HEADER HARI */}
        <div className="grid grid-cols-7 gap-1 sm:gap-2">
          {DAY_HEADERS.map((dayName, idx) => (
            <div
              key={dayName}
              className={`text-center py-2 rounded-lg text-[11px] font-extrabold uppercase tracking-wider ${
                idx === 0
                  ? 'bg-rose-950/50 text-rose-300 border border-rose-500/25'
                  : idx === 5
                  ? 'bg-emerald-950/60 text-emerald-300 border border-emerald-500/25'
                  : 'bg-[#031c12] text-[#d4af37] border border-emerald-400/15'
              }`}
            >
              {dayName}
            </div>
          ))}
        </div>

        {/* SEL TANGGAL MASEHI + HIJRIYAH */}
        <div className="grid grid-cols-7 gap-1 sm:gap-2">
          {calendarCells.map((cell) => {
            const isSelected = selectedIsoDate === cell.iso;
            const hasEvents = cell.events.length > 0;
            return (
              <button
                key={cell.iso}
                type="button"
                onClick={() => setSelectedIsoDate(isSelected ? null : cell.iso)}
                className={`min-h-[68px] sm:min-h-[90px] rounded-xl p-1.5 sm:p-2 text-left flex flex-col justify-between transition border relative ${
                  cell.isToday
                    ? 'bg-emerald-900/55 border-[#d4af37] ring-2 ring-[#d4af37]/60 shadow-lg'
                    : isSelected
                    ? 'bg-[#0b3f2d] border-emerald-300 ring-1 ring-emerald-300/60'
                    : cell.inCurrentMonth
                    ? hasEvents
                      ? 'bg-[#04261a] hover:bg-[#073625] border-emerald-400/35'
                      : 'bg-[#02160d]/85 hover:bg-[#052618] border-emerald-500/15'
                    : 'bg-[#010d08]/50 border-white/5 opacity-45'
                }`}
              >
                <div className="flex items-start justify-between gap-1 w-full">
                  <span
                    className={`text-xs sm:text-sm font-extrabold leading-none ${
                      cell.isToday
                        ? 'text-[#f3d473]'
                        : cell.date.getDay() === 0
                        ? 'text-rose-300'
                        : 'text-white'
                    }`}
                  >
                    {cell.date.getDate()}
                  </span>

                  {cell.isToday && (
                    <span className="px-1 py-0.5 rounded bg-[#d4af37] text-black text-[8px] font-black uppercase leading-none">
                      Hari Ini
                    </span>
                  )}
                </div>

                {/* TANGGAL HIJRIYAH REAL-TIME */}
                <div className="text-[9px] sm:text-[10px] text-emerald-300/90 font-semibold leading-tight mt-1 truncate w-full">
                  {cell.hijriDay} {cell.hijriMonth}
                </div>

                {/* INDIKATOR TITIK & LENCANA AGENDA */}
                {hasEvents && (
                  <div className="mt-1.5 space-y-1 w-full">
                    <div className="flex flex-wrap items-center gap-1">
                      {cell.events.slice(0, 3).map((ev) => (
                        <span
                          key={ev.id}
                          className={`w-2 h-2 rounded-full ${getCategoryBadgeStyle(ev.kategori).dot}`}
                          title={ev.judul}
                        />
                      ))}
                      {cell.events.length > 3 && (
                        <span className="text-[9px] font-bold text-[#d4af37]">
                          +{cell.events.length - 3}
                        </span>
                      )}
                    </div>
                    <div className="hidden sm:block truncate text-[10px] font-semibold px-1.5 py-0.5 rounded bg-black/35 text-emerald-100 border border-white/10">
                      {cell.events[0].judul}
                    </div>
                  </div>
                )}
              </button>
            );
          })}
        </div>

        {/* PANEL TANGGAL TERPILIH */}
        {selectedIsoDate && (
          <div className="rounded-2xl bg-[#031d13] border border-[#d4af37]/35 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-xs font-extrabold text-[#d4af37]">
                  Detail Tanggal Dipilih
                </div>
                <div className="text-sm font-bold text-white">
                  {formatMasehiLong(selectedIsoDate)} •{' '}
                  <span className="text-emerald-300">{formatHijriFull(selectedIsoDate)}</span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {canEdit && (
                  <button
                    type="button"
                    onClick={() => openCreateModal(selectedIsoDate)}
                    className="btn-3d-gold px-3 py-1.5 rounded-lg text-black text-xs font-extrabold flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>+ Tambah Agenda di Tanggal Ini</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setSelectedIsoDate(null)}
                  className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-xs text-slate-200 font-semibold"
                >
                  Tampilkan Semua Tanggal
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* FILTER & DAFTAR AGENDA LENGKAP (EDITABEL UNTUK ADMIN) */}
      <div className="card-3d rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-emerald-400/25 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {(['Semua', 'Semester Ganjil', 'Semester Genap'] as SemesterFilter[]).map((sem) => (
              <button
                key={sem}
                type="button"
                onClick={() => setSemesterFilter(sem)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
                  semesterFilter === sem
                    ? 'bg-[#d4af37] text-black border-[#d4af37] shadow'
                    : 'bg-[#031c12] text-emerald-200 border-emerald-400/25 hover:bg-[#062d1d]'
                }`}
              >
                {sem}
              </button>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <select
              value={kategoriFilter}
              onChange={(e) => setKategoriFilter(e.target.value as KategoriFilter)}
              className="bg-[#02180e] border border-[#d4af37]/35 rounded-xl px-3 py-2 text-xs text-white font-semibold"
            >
              <option value="Semua">Semua Kategori</option>
              <option value="Rapat">Rapat</option>
              <option value="Ujian">Ujian</option>
              <option value="Kegiatan">Kegiatan</option>
              <option value="Libur">Libur</option>
              <option value="Pengajian">Pengajian</option>
              <option value="Peringatan">Peringatan</option>
            </select>

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-emerald-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari agenda atau tanggal Hijriyah..."
                className="w-full sm:w-64 bg-[#02180e] border border-[#d4af37]/35 rounded-xl pl-8 pr-3 py-2 text-xs text-white placeholder:text-slate-400"
              />
            </div>
          </div>
        </div>

        {/* DAFTAR AGENDA */}
        {filteredEvents.length === 0 ? (
          <div className="rounded-2xl bg-[#02180e]/80 border border-emerald-500/20 p-8 text-center space-y-3">
            <CalendarIcon className="w-8 h-8 text-[#d4af37]/70 mx-auto" />
            <div className="text-sm font-bold text-white">
              Belum ada agenda pada filter yang dipilih.
            </div>
            <div className="flex flex-wrap justify-center gap-2">
              {selectedIsoDate && (
                <button
                  type="button"
                  onClick={() => setSelectedIsoDate(null)}
                  className="px-3.5 py-2 rounded-xl bg-white/10 text-xs text-white font-semibold"
                >
                  Reset Filter Tanggal
                </button>
              )}
              {canEdit && (
                <button
                  type="button"
                  onClick={handleSeedOfficialSchedule}
                  className="btn-3d-gold px-4 py-2 rounded-xl text-black text-xs font-extrabold"
                >
                  Muat Jadwal Akademik Resmi Al Maliki
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="w-full max-w-full max-h-[62vh] overflow-auto rounded-2xl border border-emerald-400/25">
            <table className="w-full text-xs text-left border-separate border-spacing-0 min-w-[780px]">
              <thead className="sticky top-0 z-20 bg-[#072E21] text-[#d4af37]">
                <tr>
                  <th className="p-3 border-b border-emerald-400/30 font-extrabold">
                    Tanggal Masehi & Hijriyah
                  </th>
                  <th className="p-3 border-b border-emerald-400/30 font-extrabold">Semester</th>
                  <th className="p-3 border-b border-emerald-400/30 font-extrabold">Kategori</th>
                  <th className="p-3 border-b border-emerald-400/30 font-extrabold">Nama Kegiatan</th>
                  <th className="p-3 border-b border-emerald-400/30 font-extrabold">Waktu & Lokasi</th>
                  {canEdit && (
                    <th className="p-3 border-b border-emerald-400/30 font-extrabold text-center">
                      Aksi
                    </th>
                  )}
                </tr>
              </thead>
              <tbody className="bg-[#02120b] divide-y divide-emerald-500/10">
                {filteredEvents.map((evt) => {
                  const style = getCategoryBadgeStyle(evt.kategori);
                  const sem = inferSemesterFromEvent(evt);
                  const hijriLabel = evt.tanggalHijriyah || formatHijriDayMonth(evt.tanggalMulai);
                  const isTodayEvt = eventMatchesIsoDate(evt, todayIso);
                  return (
                    <tr
                      key={evt.id}
                      className={`hover:bg-[#06291b] transition ${
                        isTodayEvt ? 'bg-emerald-950/60' : ''
                      }`}
                    >
                      <td className="p-3 align-top whitespace-nowrap border-b border-emerald-500/10">
                        <div className="font-bold text-white">
                          {formatMasehiShort(evt.tanggalMulai)}
                          {evt.tanggalSelesai && evt.tanggalSelesai !== evt.tanggalMulai
                            ? ` – ${formatMasehiShort(evt.tanggalSelesai)}`
                            : ''}
                        </div>
                        <div className="text-[11px] text-emerald-300 font-semibold mt-0.5">
                          {hijriLabel}
                        </div>
                        {isTodayEvt && (
                          <span className="inline-block mt-1 px-1.5 py-0.5 rounded bg-[#d4af37] text-black text-[9px] font-black uppercase">
                            Hari Ini
                          </span>
                        )}
                      </td>

                      <td className="p-3 align-top whitespace-nowrap border-b border-emerald-500/10">
                        <span
                          className={`px-2 py-0.5 rounded-lg text-[10px] font-bold border ${
                            sem === 'Semester Genap'
                              ? 'bg-sky-950/70 text-sky-200 border-sky-400/35'
                              : 'bg-amber-950/70 text-amber-200 border-amber-400/35'
                          }`}
                        >
                          {sem}
                        </span>
                      </td>

                      <td className="p-3 align-top whitespace-nowrap border-b border-emerald-500/10">
                        <div className="flex flex-col items-start gap-1">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${style.badge}`}>
                            {evt.kategori}
                          </span>
                          {evt.isUrgentNotif && (
                            <span className="px-2 py-0.5 rounded bg-rose-600/30 text-rose-200 border border-rose-400/40 text-[9px] font-extrabold">
                              Prioritas
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="p-3 align-top border-b border-emerald-500/10 max-w-[300px]">
                        <div className="font-bold text-white leading-snug">{evt.judul}</div>
                        {evt.deskripsi && (
                          <div className="text-[11px] text-slate-300 mt-1 line-clamp-2">
                            {evt.deskripsi}
                          </div>
                        )}
                        {evt.sasaran && (
                          <div className="flex items-center gap-1 text-[10px] text-emerald-300/80 mt-1">
                            <Users className="w-3 h-3 shrink-0" />
                            <span>{evt.sasaran}</span>
                          </div>
                        )}
                      </td>

                      <td className="p-3 align-top border-b border-emerald-500/10 text-[11px] text-slate-200">
                        {evt.waktu && (
                          <div className="flex items-center gap-1 text-amber-200">
                            <Clock className="w-3 h-3 shrink-0" />
                            <span>{evt.waktu}</span>
                          </div>
                        )}
                        {evt.lokasi && (
                          <div className="flex items-start gap-1 text-emerald-200 mt-1">
                            <MapPin className="w-3 h-3 shrink-0 mt-0.5" />
                            <span>{evt.lokasi}</span>
                          </div>
                        )}
                      </td>

                      {canEdit && (
                        <td className="p-3 align-top text-center border-b border-emerald-500/10 whitespace-nowrap">
                          {pendingDeleteId === evt.id ? (
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => handleConfirmDelete(evt.id, evt.judul)}
                                className="px-2 py-1 rounded bg-rose-600 hover:bg-rose-500 text-white text-[10px] font-bold"
                              >
                                Ya, Hapus
                              </button>
                              <button
                                type="button"
                                onClick={() => setPendingDeleteId(null)}
                                className="px-2 py-1 rounded bg-white/10 text-slate-200 text-[10px]"
                              >
                                Batal
                              </button>
                            </div>
                          ) : (
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => openEditModal(evt)}
                                className="p-1.5 rounded-lg bg-emerald-950 hover:bg-emerald-900 border border-emerald-400/40 text-emerald-200 transition"
                                title="Edit Agenda"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setPendingDeleteId(evt.id)}
                                className="p-1.5 rounded-lg bg-rose-950/70 hover:bg-rose-900 border border-rose-400/40 text-rose-200 transition"
                                title="Hapus Agenda"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* MODAL TAMBAH / EDIT AGENDA */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <div className="w-full max-w-2xl bg-[#041d13] border border-[#d4af37]/50 rounded-3xl p-5 sm:p-6 shadow-2xl max-h-[90vh] overflow-y-auto space-y-4">
            <div className="flex items-center justify-between border-b border-[#d4af37]/25 pb-3">
              <div>
                <h3 className="text-base font-extrabold text-white text-gold-3d">
                  {editingId ? 'Edit Agenda Kalender Akademik' : 'Tambah Agenda Kalender Akademik'}
                </h3>
                <p className="text-xs text-emerald-300">
                  Perubahan langsung tersimpan dan tersinkronisasi ke Supabase & Dashboard Pengurus.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitForm} className="space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="text-xs font-bold text-[#d4af37] block mb-1">
                    Nama Kegiatan / Agenda *
                  </label>
                  <input
                    type="text"
                    required
                    value={formState.judul}
                    onChange={(e) => setFormState({ ...formState, judul: e.target.value })}
                    placeholder="Contoh: Rapat Pengajar Ponpes Salaf Al Maliki"
                    className="w-full bg-[#02120b] border border-emerald-400/35 rounded-xl px-3 py-2 text-xs text-white"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-emerald-200 block mb-1">
                    Tanggal Mulai (Masehi) *
                  </label>
                  <input
                    type="date"
                    required
                    value={formState.tanggalMulai}
                    onChange={(e) => {
                      const nextDate = e.target.value;
                      setFormState({
                        ...formState,
                        tanggalMulai: nextDate,
                        tanggalHijriyah: nextDate ? formatHijriDayMonth(nextDate) : '',
                      });
                    }}
                    className="w-full bg-[#02120b] border border-emerald-400/35 rounded-xl px-3 py-2 text-xs text-white"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-emerald-200 block mb-1">
                    Tanggal Selesai (Opsional)
                  </label>
                  <input
                    type="date"
                    value={formState.tanggalSelesai}
                    onChange={(e) => setFormState({ ...formState, tanggalSelesai: e.target.value })}
                    className="w-full bg-[#02120b] border border-emerald-400/35 rounded-xl px-3 py-2 text-xs text-white"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-emerald-200 block mb-1">
                    Label Tanggal Hijriyah (Otomatis / Editabel)
                  </label>
                  <input
                    type="text"
                    value={formState.tanggalHijriyah}
                    onChange={(e) => setFormState({ ...formState, tanggalHijriyah: e.target.value })}
                    placeholder="Contoh: 2 Rajab atau 8–9 Sya'ban"
                    className="w-full bg-[#02120b] border border-emerald-400/35 rounded-xl px-3 py-2 text-xs text-white"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-emerald-200 block mb-1">Semester</label>
                  <select
                    value={formState.semester}
                    onChange={(e) =>
                      setFormState({
                        ...formState,
                        semester: e.target.value as 'Semester Ganjil' | 'Semester Genap',
                      })
                    }
                    className="w-full bg-[#02120b] border border-emerald-400/35 rounded-xl px-3 py-2 text-xs text-white"
                  >
                    <option value="Semester Ganjil">Semester Ganjil</option>
                    <option value="Semester Genap">Semester Genap</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-emerald-200 block mb-1">Kategori</label>
                  <select
                    value={formState.kategori}
                    onChange={(e) =>
                      setFormState({
                        ...formState,
                        kategori: e.target.value as KalenderAkademikEvent['kategori'],
                      })
                    }
                    className="w-full bg-[#02120b] border border-emerald-400/35 rounded-xl px-3 py-2 text-xs text-white"
                  >
                    <option value="Rapat">Rapat</option>
                    <option value="Ujian">Ujian</option>
                    <option value="Kegiatan">Kegiatan</option>
                    <option value="Libur">Libur</option>
                    <option value="Pengajian">Pengajian</option>
                    <option value="Peringatan">Peringatan</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-emerald-200 block mb-1">Waktu / Jam</label>
                  <input
                    type="text"
                    value={formState.waktu}
                    onChange={(e) => setFormState({ ...formState, waktu: e.target.value })}
                    placeholder="Contoh: 19.30 WIB - Selesai"
                    className="w-full bg-[#02120b] border border-emerald-400/35 rounded-xl px-3 py-2 text-xs text-white"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-emerald-200 block mb-1">Lokasi</label>
                  <input
                    type="text"
                    value={formState.lokasi}
                    onChange={(e) => setFormState({ ...formState, lokasi: e.target.value })}
                    placeholder="Contoh: Aula Utama Pondok"
                    className="w-full bg-[#02120b] border border-emerald-400/35 rounded-xl px-3 py-2 text-xs text-white"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-emerald-200 block mb-1">
                    Sasaran Peserta
                  </label>
                  <input
                    type="text"
                    value={formState.sasaran}
                    onChange={(e) => setFormState({ ...formState, sasaran: e.target.value })}
                    placeholder="Contoh: Seluruh Pengurus & Asatidz"
                    className="w-full bg-[#02120b] border border-emerald-400/35 rounded-xl px-3 py-2 text-xs text-white"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="text-xs font-bold text-emerald-200 block mb-1">
                    Deskripsi / Keterangan
                  </label>
                  <textarea
                    rows={2}
                    value={formState.deskripsi}
                    onChange={(e) => setFormState({ ...formState, deskripsi: e.target.value })}
                    placeholder="Keterangan lengkap kegiatan..."
                    className="w-full bg-[#02120b] border border-emerald-400/35 rounded-xl px-3 py-2 text-xs text-white resize-none"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2.5 bg-[#02120b] border border-[#d4af37]/30 rounded-xl p-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formState.isUrgentNotif}
                  onChange={(e) => setFormState({ ...formState, isUrgentNotif: e.target.checked })}
                  className="w-4 h-4 accent-[#d4af37]"
                />
                <span className="text-xs font-bold text-white">
                  Jadikan Agenda Prioritas (Tampil di Banner Pengurus & Notifikasi Pengingat HP)
                </span>
              </label>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-emerald-400/20">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs text-white font-semibold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="btn-3d-gold px-5 py-2 rounded-xl text-black text-xs font-extrabold flex items-center gap-1.5 shadow"
                >
                  <CheckCircle2 className="w-4 h-4 text-black" />
                  <span>{editingId ? 'Simpan Perubahan' : 'Simpan Agenda Baru'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
