import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Santri, NadzhomRecord, NilaiUjianRecord, AbsensiSantriRecord,
  SyahriyahRecord, UangSakuRecord, AppSettings, UjianSantriRecord,
  GuruPengajar, Pengurus, MasterWaliKelasRecord, KurikulumKitabRecord,
  UjianExamGlobalConfig, MuhafadzohSemesterRecord, BacaKitabRecord,
  KoreksianKitabRecord, PelanggaranSantriRecord, UjianTakziranRecord
} from '../types';
import {
  LogOut, BookOpen, Award, ShieldCheck,
  MapPin, Home, UserCheck, CreditCard, Wallet,
  AlertTriangle, MessageCircle, Phone, ArrowDownLeft, ArrowUpRight,
  CheckCircle2, Clock, Sparkles, GraduationCap, Settings, KeyRound,
  Instagram, Youtube, Music2, History, X, ShieldAlert, ArrowLeft
} from 'lucide-react';
import { BrandLogos } from './BrandLogos';
import { PWAInstallButton } from './PWAInstallButton';
import { getOrCreateSantriHistory } from '../lib/kenaikanKelasService';
import { Kpi3DCard } from './Analytics3DSuite';
import { resolveWaliKelasForClass } from '../lib/waliKelasService';
import {
  buildWaliKelasGreeting,
  buildWhatsAppUrl,
  formatWhatsAppDisplay
} from '../lib/whatsappHelper';
import { WhatsAppDirectButton } from './WhatsAppDirectButton';
import { createDefaultUjianConfig, mergeUjianConfigWithDefaults } from '../lib/ujianExamHelpers';
import { mergeRaportArabConfig } from '../lib/arabicRaportService';
import { computeSantri5Barometer } from '../lib/kenaikanBarometerService';
import { loadMasterDataFromFirestore, subscribeMasterDataFromFirestore } from '../firebase';

interface WaliSantriPortalProps {
  santri: Santri;
  nadzhomList: NadzhomRecord[];
  nilaiList: NilaiUjianRecord[];
  absensiList: AbsensiSantriRecord[];
  syahriyahList?: SyahriyahRecord[];
  uangSakuList?: UangSakuRecord[];
  ujianList?: UjianSantriRecord[];
  kurikulumList?: KurikulumKitabRecord[];
  onLogout: () => void;
  spreadsheetId: string;
  settings?: AppSettings;
  waliKelasList?: MasterWaliKelasRecord[];
  guruList?: GuruPengajar[];
  pengurusList?: Pengurus[];
}

type WaliMobileTab =
  | 'dashboard'
  | 'nilai'
  | 'syahriah-saku'
  | 'absensi'
  | 'kedisiplinan'
  | 'akun-pin';

export const WaliSantriPortal: React.FC<WaliSantriPortalProps> = ({
  santri,
  nadzhomList,
  nilaiList,
  absensiList,
  syahriyahList = [],
  uangSakuList = [],
  ujianList = [],
  kurikulumList: _kurikulumList = [],
  onLogout,
  settings,
  waliKelasList = [],
  guruList = [],
  pengurusList = []
}) => {
  const [showHistoryModal, setShowHistoryModal] = useState<boolean>(false);
  const [mobileTab, setMobileTab] = useState<WaliMobileTab>('dashboard');
  const [showRadialMenu, setShowRadialMenu] = useState<boolean>(false);
  const [isMobileBarVisible, setIsMobileBarVisible] = useState<boolean>(true);
  const hideBarTimerRef = useRef<number | null>(null);

  // Realtime Exam & Discipline Records from Supabase/Firestore
  const [ujianExamConfig, setUjianExamConfig] = useState<UjianExamGlobalConfig>(() =>
    createDefaultUjianConfig(_kurikulumList)
  );
  const [muhafadzohRecords, setMuhafadzohRecords] = useState<MuhafadzohSemesterRecord[]>([]);
  const [bacaKitabRecords, setBacaKitabRecords] = useState<BacaKitabRecord[]>([]);
  const [koreksianRecords, setKoreksianRecords] = useState<KoreksianKitabRecord[]>([]);
  const [pelanggaranRecords, setPelanggaranRecords] = useState<PelanggaranSantriRecord[]>([]);
  const [takziranUjianRecords, setTakziranUjianRecords] = useState<UjianTakziranRecord[]>([]);

  useEffect(() => {
    let active = true;
    loadMasterDataFromFirestore<UjianExamGlobalConfig>('ujian_exam_config').then((d) => {
      if (active && d && typeof d === 'object') setUjianExamConfig(mergeUjianConfigWithDefaults(d, _kurikulumList));
    });
    loadMasterDataFromFirestore<MuhafadzohSemesterRecord[]>('ujian_muhafadzoh_records').then((d) => {
      if (active && Array.isArray(d)) setMuhafadzohRecords(d);
    });
    loadMasterDataFromFirestore<BacaKitabRecord[]>('ujian_baca_kitab_records').then((d) => {
      if (active && Array.isArray(d)) setBacaKitabRecords(d);
    });
    loadMasterDataFromFirestore<KoreksianKitabRecord[]>('ujian_koreksian_records').then((d) => {
      if (active && Array.isArray(d)) setKoreksianRecords(d);
    });
    loadMasterDataFromFirestore<PelanggaranSantriRecord[]>('pelanggaran_santri').then((d) => {
      if (active && Array.isArray(d)) setPelanggaranRecords(d);
    });
    loadMasterDataFromFirestore<UjianTakziranRecord[]>('ujian_takziran_records').then((d) => {
      if (active && Array.isArray(d)) setTakziranUjianRecords(d);
    });

    const unsubs = [
      subscribeMasterDataFromFirestore<UjianExamGlobalConfig>('ujian_exam_config', (d) => {
        if (active && d && typeof d === 'object') setUjianExamConfig(mergeUjianConfigWithDefaults(d, _kurikulumList));
      }),
      subscribeMasterDataFromFirestore<MuhafadzohSemesterRecord[]>('ujian_muhafadzoh_records', (d) => {
        if (active && Array.isArray(d)) setMuhafadzohRecords(d);
      }),
      subscribeMasterDataFromFirestore<BacaKitabRecord[]>('ujian_baca_kitab_records', (d) => {
        if (active && Array.isArray(d)) setBacaKitabRecords(d);
      }),
      subscribeMasterDataFromFirestore<KoreksianKitabRecord[]>('ujian_koreksian_records', (d) => {
        if (active && Array.isArray(d)) setKoreksianRecords(d);
      }),
      subscribeMasterDataFromFirestore<PelanggaranSantriRecord[]>('pelanggaran_santri', (d) => {
        if (active && Array.isArray(d)) setPelanggaranRecords(d);
      }),
      subscribeMasterDataFromFirestore<UjianTakziranRecord[]>('ujian_takziran_records', (d) => {
        if (active && Array.isArray(d)) setTakziranUjianRecords(d);
      })
    ];

    return () => {
      active = false;
      unsubs.forEach((u) => u());
    };
  }, [_kurikulumList]);

  // Auto-reveal & idle hide behavior matching Matte Cyber-Emerald Mobile Bottom Tab Bar
  useEffect(() => {
    const scheduleHide = () => {
      if (hideBarTimerRef.current) window.clearTimeout(hideBarTimerRef.current);
      hideBarTimerRef.current = window.setTimeout(() => {
        setIsMobileBarVisible(false);
      }, 4500);
    };
    const reveal = () => {
      setIsMobileBarVisible(true);
      scheduleHide();
    };
    scheduleHide();
    window.addEventListener('scroll', reveal, { passive: true });
    window.addEventListener('touchstart', reveal, { passive: true });
    return () => {
      if (hideBarTimerRef.current) window.clearTimeout(hideBarTimerRef.current);
      window.removeEventListener('scroll', reveal);
      window.removeEventListener('touchstart', reveal);
    };
  }, []);

  // Filter data strictly for this santri (Row-Level Security)
  const myNadzhom = nadzhomList.filter(n => n.idSantri === santri.id);
  const myNilai = nilaiList.filter(n => n.idSantri === santri.id);
  const myAbsensi = absensiList.filter(a => a.idSantri === santri.id);
  const mySyahriyah = syahriyahList.filter(s => s.idSantri === santri.id);
  const myUangSaku = uangSakuList.filter(u => u.idSantri === santri.id);

  const myPelanggaran = useMemo(
    () => pelanggaranRecords.filter(p => p.idSantri === santri.id || p.nis === santri.id),
    [pelanggaranRecords, santri.id]
  );
  const myTakziran = useMemo(
    () => takziranUjianRecords.filter(t => t.idSantri === santri.id || t.nis === santri.id),
    [takziranUjianRecords, santri.id]
  );

  const totalBait = myNadzhom.reduce((acc, curr) => acc + (Number(curr.bait) || 0), 0);
  const avgNilaiNum = myNilai.length
    ? myNilai.reduce((acc, curr) => acc + (Number(curr.nilai) || 0), 0) / myNilai.length
    : 0;
  const avgNilai = myNilai.length ? avgNilaiNum.toFixed(1) : '-';

  const hadirCount = myAbsensi.filter(a => a.status === 'Hadir').length;
  const izinCount = myAbsensi.filter(a => a.status === 'Izin').length;
  const sakitCount = myAbsensi.filter(a => a.status === 'Sakit').length;
  const alphaCount = myAbsensi.filter(a => a.status === 'Alpha').length;
  const absensiRate = myAbsensi.length
    ? Math.round((hadirCount / myAbsensi.length) * 100)
    : 100;

  // Real-time 5-Barometer Evaluasi Kenaikan Kelas
  const barometerEval = useMemo(() => {
    const thresholds = settings ? mergeRaportArabConfig(settings).kenaikanThresholds : undefined;
    return computeSantri5Barometer({
      santri,
      semester: settings?.semester_aktif || 'Semester 1 (Ganjil)',
      examAvg: avgNilaiNum,
      absensiList: myAbsensi,
      muhafadzohRecords,
      bacaKitabRecords,
      koreksianRecords,
      ujianConfig: ujianExamConfig,
      thresholds
    });
  }, [
    santri,
    settings,
    avgNilaiNum,
    myAbsensi,
    muhafadzohRecords,
    bacaKitabRecords,
    koreksianRecords,
    ujianExamConfig
  ]);

  // Cek apakah ada tunggakan syahriyah
  const tunggakanList = mySyahriyah.filter(s => s.status === 'Menunggak' || s.status === 'Belum Bayar');
  const hasTunggakan = tunggakanList.length > 0;

  const saldoUangSaku = santri.saldoUangSaku ?? (
    myUangSaku.length > 0 ? myUangSaku[myUangSaku.length - 1].saldoSetelah : 0
  );

  const waliKelasInfo = resolveWaliKelasForClass({
    kelas: santri.kelas,
    waliKelasList,
    settings,
    guruList,
    pengurusList,
    fallbackNama: santri.namaWaliKelas,
    fallbackNoWa: santri.noWaWaliKelas,
  });

  const waliKelasGreeting = buildWaliKelasGreeting({
    namaWaliKelas: waliKelasInfo.namaWaliKelas,
    kelas: waliKelasInfo.kelas,
    namaSantri: santri.nama,
    dariWaliSantri: true,
  });

  // Evaluasi Ujian Santri Terintegrasi (Koreksian Kitab, Muhafadzoh, Baca Kitab)
  const myUjian = (ujianList || []).find(u => u.idSantri === santri.id);
  const nilaiKoreksian = myUjian?.nilaiKoreksianKitab ?? santri.nilaiKoreksianKitab ?? barometerEval.koreksianSkor;
  const predikatKoreksian = myUjian?.predikatKoreksianKitab ?? santri.predikatKoreksianKitab ?? barometerEval.koreksianLabel;
  const catatanKoreksian = myUjian?.catatanKoreksianKitab ?? santri.catatanUjianKitab ?? 'Makna gandul pegon sangat rapi dan mutaba\'ah pengajian lengkap.';
  const kitabKoreksian = myUjian?.kitabKoreksian ?? santri.kitabKoreksian ?? 'Kitab Fathul Qorib Al-Mujib';

  const latestNadzhom = myNadzhom[0];
  const kitabMuhafadzoh = latestNadzhom?.kitab || santri.kitabMuhafadzoh || myUjian?.kitabMuhafadzoh || 'Nadzhom Al-Imrithi';
  const nilaiMuhafadzoh = latestNadzhom ? latestNadzhom.bait : (santri.nilaiMuhafadzoh ?? myUjian?.nilaiMuhafadzoh ?? barometerEval.muhafadzohScore);
  const predikatMuhafadzoh = latestNadzhom?.nilai || santri.predikatMuhafadzoh || myUjian?.predikatMuhafadzoh || barometerEval.muhafadzohStatusText;
  const catatanMuhafadzoh = latestNadzhom?.catatan || santri.catatanMuhafadzoh || myUjian?.catatanMuhafadzoh || 'Hafalan mutqin, makharijul huruf dan tajwid terjaga.';

  const nilaiBacaKitab = myUjian?.nilaiBacaKitab ?? santri.nilaiBacaKitab ?? barometerEval.bacaKitabScore;
  const predikatBacaKitab = myUjian?.predikatBacaKitab ?? santri.predikatBacaKitab ?? 'Mumtaz (Fashih & Paham Tarkib I\'rob)';
  const catatanBacaKitab = myUjian?.catatanBacaKitab ?? 'Mampu menjelaskan kedudukan fa\'il, maf\'ul, dan tarkib kalimat dengan tepat.';
  const kitabBaca = myUjian?.kitabBaca ?? santri.kitabBaca ?? 'Fathul Qorib Bab Sholat';

  const pengujiKitab = myUjian?.ustadzPenguji ?? santri.ustadzPengujiKitab ?? 'Ust. Muhammad Ilyas Al-Hafidz';
  const tglUjianKitab = myUjian?.tanggal ?? santri.tanggalUjianKitab ?? '20 September 2026';

  const selectMobileTab = (tab: WaliMobileTab) => {
    setMobileTab(tab);
    setShowRadialMenu(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const isSettingMenuActive = mobileTab === 'kedisiplinan' || mobileTab === 'akun-pin';

  return (
    <div className="min-h-[100dvh] relative overflow-x-hidden bg-[#042218] text-[#D1FAE5] font-sans pb-28 md:pb-6">
      {/* Static Alive Emerald Radial Glow & Subtle Micro-Dot / Grid Texture */}
      <div
        aria-hidden="true"
        className="fixed inset-0 pointer-events-none bg-[radial-gradient(circle_at_50%_20%,rgba(16,185,129,0.14),transparent_65%)]"
      />
      <div
        aria-hidden="true"
        className="fixed inset-0 opacity-[0.04] pointer-events-none"
        style={{
          backgroundImage:
            'radial-gradient(rgba(167, 243, 208, 0.95) 1px, transparent 1px), linear-gradient(to right, rgba(16, 185, 129, 0.25) 1px, transparent 1px), linear-gradient(to bottom, rgba(16, 185, 129, 0.25) 1px, transparent 1px)',
          backgroundSize: '28px 28px',
        }}
      />

      {/* Top Banner / Navigation for Guardian */}
      <header className="build-header relative z-30 sticky top-0 bg-gradient-to-b from-[#072E21] to-[#031811] border-t border-l border-emerald-300/30 border-b-2 border-r border-black/80 shadow-[0_20px_45px_-12px_rgba(0,0,0,0.8),0_8px_20px_-6px_rgba(16,185,129,0.1)] px-4 py-3 sm:px-6">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center space-x-3">
            <BrandLogos settings={settings} size="xs" gap="gap-1.5" idPrefix="wali-header" />
            <div>
              <h1 className="font-bold text-sm sm:text-base text-white tracking-wide font-serif">
                {settings?.portal_title || 'PORTAL WALI SANTRI AL-MALIKI'}
              </h1>
              <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#D1FAE5]">
                <span className="flex items-center gap-1 text-emerald-300 font-semibold">
                  <ShieldCheck className="w-3.5 h-3.5" /> Portal Terproteksi
                </span>
                <span>•</span>
                <span className="text-white font-medium">Santri: {santri.nama}</span>
                <span>•</span>
                <span className="text-emerald-200 font-mono">NIS: {santri.id}</span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <PWAInstallButton />
            <button
              type="button"
              onClick={onLogout}
              className="btn-luxury-danger flex items-center space-x-1.5"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Keluar Portal</span>
            </button>
          </div>
        </div>
      </header>

      <main className="build-sequence relative z-10 max-w-6xl mx-auto px-4 sm:px-6 pt-5 sm:pt-6 space-y-6">

        {/* ===================== TAB 1: DASHBOARD (PROFIL ANAK, RINGKASAN & KONTAK WALI KELAS) ===================== */}
        <div className={`${mobileTab === 'dashboard' ? 'block' : 'hidden md:block'} space-y-6`}>
          {/* NOTIFIKASI KETERLAMBATAN SYAHRIYAH (JIKA ADA TUNGGAKAN) */}
          {hasTunggakan && (
            <div className="rounded-2xl p-4 sm:p-5 bg-red-950/95 border border-red-500/60 text-white shadow-md">
              <div className="flex items-start space-x-3.5">
                <div className="p-2.5 rounded-xl bg-red-600/30 border border-red-500/50 text-red-300 shrink-0 mt-0.5 shadow">
                  <AlertTriangle className="w-6 h-6 text-red-400" />
                </div>
                <div className="flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-sm sm:text-base font-bold text-red-200 tracking-wide uppercase flex items-center gap-2">
                      <span>⚠️ PERINGATAN ADMINISTRASI: KETERLAMBATAN SYAHRIYAH</span>
                    </h2>
                    <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-red-500/30 border border-red-400/50 text-red-100">
                      {tunggakanList.length} Bulan Tertunggak
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-red-100/90 mt-2 leading-relaxed">
                    {settings?.notif_keterlambatan_syahriyah ||
                      'Pemberitahuan: Pembayaran Syahriyah (iuran bulanan madrasah) putra/putri Anda saat ini tercatat menunggak / melewati batas tanggal 10. Dimohon kesediaannya untuk segera menyelesaikan administrasi ke Bendahara Pesantren.'
                    }
                  </p>
                  <div className="mt-3 flex flex-wrap items-center gap-2 pt-2 border-t border-red-500/30 text-xs">
                    <span className="text-red-300 font-semibold">Bulan Belum Selesai:</span>
                    {tunggakanList.map((t, idx) => (
                      <span key={idx} className="px-2 py-0.5 rounded bg-red-900/80 border border-red-400/40 text-red-100 font-mono text-[11px]">
                        {t.bulan} (Rp {Number(t.nominal).toLocaleString('id-ID')}) - {t.status}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Santri Profile Card + Informasi Orang Tua, Wali Kelas, Saldo Terkini */}
          <div className="card-3d rounded-3xl p-5 sm:p-6 space-y-6">
            <div className="flex flex-col md:flex-row items-center md:items-start gap-6 text-center md:text-left">
              <div className="w-28 h-36 sm:w-32 sm:h-40 rounded-2xl bg-[#02110C] border border-emerald-300/35 overflow-hidden shadow-md shrink-0">
                <img
                  src={(santri.foto && santri.foto.trim()) || 'https://via.placeholder.com/300x380?text=Foto+Santri'}
                  alt={santri.nama}
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    (e.target as HTMLElement).setAttribute('src', 'https://via.placeholder.com/300x380?text=Foto+Santri');
                  }}
                />
              </div>

              <div className="space-y-3 flex-1">
                <div className="flex flex-wrap items-center justify-center md:justify-start gap-2">
                  <span className="text-xs font-mono font-bold text-emerald-200 bg-[#02110C] px-3 py-1 rounded-lg border border-emerald-400/20 shadow-inner">
                    NIS: {santri.id}
                  </span>
                  <span className="text-xs font-bold text-emerald-300 bg-[#02110C] px-3 py-1 rounded-lg border border-emerald-400/20 shadow">
                    Kelas: {santri.kelas}
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowHistoryModal(true)}
                    className="btn-pill-dark-3d !py-1 !px-3 !text-xs flex items-center gap-1.5 cursor-pointer"
                  >
                    <History className="w-3.5 h-3.5 text-emerald-300" />
                    <span>Riwayat Perjalanan Kelas</span>
                  </button>
                </div>

                <h2 className="text-xl sm:text-3xl font-extrabold text-white">
                  {santri.nama}
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs text-emerald-200/90 pt-1">
                  <div className="flex items-center gap-2 bg-[#02110C] p-2.5 rounded-xl border border-emerald-400/20">
                    <Home className="w-4 h-4 text-emerald-300 shrink-0" />
                    <span>Kamar: <b className="text-white">{santri.kamar || '-'}</b></span>
                  </div>
                  <div className="flex items-center gap-2 bg-[#02110C] p-2.5 rounded-xl border border-emerald-400/20">
                    <MapPin className="w-4 h-4 text-emerald-300 shrink-0" />
                    <span>Asal: <b className="text-white">{santri.alamat || '-'}</b></span>
                  </div>
                  <div className="flex items-center gap-2 bg-[#02110C] p-2.5 rounded-xl border border-emerald-400/20">
                    <UserCheck className="w-4 h-4 text-emerald-300 shrink-0" />
                    <span>Orang Tua/Wali: <b className="text-white">{santri.namaOrangTua || 'Bpk/Ibu Wali Santri'}</b></span>
                  </div>
                </div>

                {/* Wali Kelas & Saldo Terkini Sub-Card */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                  <div className="p-3.5 rounded-2xl bg-gradient-to-b from-[#072E21] to-[#031811] border-t border-l border-emerald-300/30 border-b-2 border-r border-black/80 shadow-[0_20px_45px_-12px_rgba(0,0,0,0.8),0_8px_20px_-6px_rgba(16,185,129,0.1)] flex flex-col justify-between space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 text-left">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[10px] text-emerald-300 uppercase tracking-wider font-semibold">
                            Informasi &amp; Kontak Wali Kelas
                          </span>
                          <span className="text-[9px] px-1.5 py-0.5 rounded bg-[#02110C] border border-emerald-400/30 text-emerald-200 font-bold">
                            {waliKelasInfo.kelas}
                          </span>
                        </div>
                        <h4 className="font-bold text-sm text-white mt-0.5 truncate">
                          {waliKelasInfo.namaWaliKelas}
                        </h4>
                        <p className="text-[11px] text-emerald-200/85 font-mono mt-0.5">
                          WA: {formatWhatsAppDisplay(waliKelasInfo.noWa)}
                        </p>
                      </div>
                      <div className="w-8 h-8 rounded-full bg-[#02110C] border border-emerald-400/25 flex items-center justify-center text-emerald-300 shrink-0">
                        <Phone className="w-4 h-4" />
                      </div>
                    </div>
                    <WhatsAppDirectButton
                      phone={waliKelasInfo.noWa}
                      message={waliKelasGreeting}
                      label="Hubungi Wali Kelas via WhatsApp"
                      size="sm"
                      fullWidth
                    />
                  </div>

                  <div className="p-3.5 rounded-2xl bg-gradient-to-b from-[#072E21] to-[#031811] border-t border-l border-emerald-300/30 border-b-2 border-r border-black/80 shadow-[0_20px_45px_-12px_rgba(0,0,0,0.8),0_8px_20px_-6px_rgba(16,185,129,0.1)] flex flex-col justify-between space-y-2 text-left">
                    <div className="flex items-start justify-between">
                      <div>
                        <span className="text-[10px] text-emerald-300 uppercase tracking-wider font-semibold block">Saldo Terkini Uang Saku</span>
                        <h4 className="font-extrabold text-xl sm:text-2xl text-emerald-200 mt-1 font-mono">
                          Rp {Number(saldoUangSaku).toLocaleString('id-ID')}
                        </h4>
                        <p className="text-[11px] text-emerald-200/75 mt-0.5">Tersimpan aman di tabungan bendahara</p>
                      </div>
                      <div className="w-8 h-8 rounded-full bg-[#02110C] border border-emerald-400/25 flex items-center justify-center text-emerald-300">
                        <Wallet className="w-4 h-4" />
                      </div>
                    </div>
                    <div className="text-[11px] text-emerald-300 flex items-center gap-1.5 pt-1 border-t border-emerald-400/20">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300" />
                      <span>Sinkron real-time dengan bendahara</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Quick Metrics - 3D Counter Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-6 border-t border-emerald-500/20">
              <Kpi3DCard
                index={0}
                label="RATA-RATA UJIAN"
                value={Number(avgNilai) || 0}
                subtitle={`${myNilai.length} Mata Pelajaran`}
                theme="gold"
                icon={<Award className="w-5 h-5" />}
              />

              <Kpi3DCard
                index={1}
                label="TOTAL BAIT NADZHOM"
                value={Number(totalBait) || 0}
                subtitle={`${myNadzhom.length} Setoran Hafalan`}
                theme="emerald"
                icon={<BookOpen className="w-5 h-5" />}
              />

              <Kpi3DCard
                index={2}
                label="KEHADIRAN DINIYAH"
                value={Number(absensiRate) || 0}
                suffix="%"
                subtitle={`${hadirCount} Hari Hadir`}
                theme="cyan"
                icon={<UserCheck className="w-5 h-5" />}
              />
            </div>
          </div>
        </div>

        {/* ===================== TAB 2: NILAI (UJIAN, MUHAFADZOH, BACA KITAB, KOREKSIAN, EVALUASI KENAIKAN) ===================== */}
        <div className={`${mobileTab === 'nilai' ? 'block' : 'hidden md:block'} space-y-6`}>
          {/* STATUS EVALUASI KENAIKAN KELAS REAL-TIME (5 BAROMETER) */}
          <section className="card-3d rounded-3xl p-5 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-emerald-400/20">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-[#02110C] border border-emerald-400/25 flex items-center justify-center shrink-0">
                  <GraduationCap className="w-5 h-5 text-emerald-300" />
                </div>
                <div>
                  <h3 className="font-extrabold text-base sm:text-lg text-white">
                    Status Evaluasi Kenaikan Kelas (Real-Time)
                  </h3>
                  <p className="text-xs text-emerald-300/80">
                    Kalkulasi 5 Barometer Madrasah: Keaktifan, Muhafadzoh, Baca Kitab, Koreksian, &amp; Ujian.
                  </p>
                </div>
              </div>
              <span
                className={`px-3 py-1.5 rounded-xl text-xs font-black tracking-wide self-start sm:self-center border ${
                  barometerEval.keputusan === 'NAIK KELAS'
                    ? 'bg-emerald-950/90 text-emerald-300 border-emerald-400/50'
                    : barometerEval.keputusan === 'NAIK BERSYARAT'
                    ? 'bg-amber-950/90 text-amber-300 border-amber-400/50'
                    : 'bg-rose-950/90 text-rose-300 border-rose-400/50'
                }`}
              >
                {barometerEval.keputusan} • Skor {barometerEval.skorGabungan}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
              <div className="p-3 rounded-2xl bg-[#02110C] border border-emerald-400/20 space-y-1">
                <span className="text-[10px] text-emerald-300/80 font-bold uppercase block">Keaktifan 6 Bln</span>
                <span className="text-lg font-black text-white font-mono">{barometerEval.keaktifanPersen}%</span>
                <span className="text-[10px] text-emerald-200/70 block">
                  {barometerEval.totalSesi6Bln > 0 ? `${barometerEval.hadir6Bln}/${barometerEval.totalSesi6Bln} sesi` : 'Belum ada sesi'}
                </span>
              </div>
              <div className="p-3 rounded-2xl bg-[#02110C] border border-emerald-400/20 space-y-1">
                <span className="text-[10px] text-emerald-300/80 font-bold uppercase block">Muhafadzoh</span>
                <span className="text-lg font-black text-emerald-300 font-mono">{barometerEval.muhafadzohScore}</span>
                <span className="text-[10px] text-emerald-200/70 block truncate">{barometerEval.muhafadzohStatusText}</span>
              </div>
              <div className="p-3 rounded-2xl bg-[#02110C] border border-emerald-400/20 space-y-1">
                <span className="text-[10px] text-emerald-300/80 font-bold uppercase block">Baca Kitab</span>
                <span className="text-lg font-black text-blue-300 font-mono">{barometerEval.bacaKitabScore}</span>
                <span className="text-[10px] text-emerald-200/70 block">Qira'atul Kutub</span>
              </div>
              <div className="p-3 rounded-2xl bg-[#02110C] border border-emerald-400/20 space-y-1">
                <span className="text-[10px] text-emerald-300/80 font-bold uppercase block">Koreksian Kitab</span>
                <span className="text-lg font-black text-white font-mono">{barometerEval.koreksianSkor}</span>
                <span className="text-[10px] text-emerald-200/70 block truncate">{barometerEval.koreksianLabel}</span>
              </div>
              <div className="p-3 rounded-2xl bg-[#02110C] border border-emerald-400/20 space-y-1 col-span-2 sm:col-span-1">
                <span className="text-[10px] text-emerald-300/80 font-bold uppercase block">Rata-Rata Ujian</span>
                <span className="text-lg font-black text-[#f5e298] font-mono">{barometerEval.examPersen}</span>
                <span className="text-[10px] text-emerald-200/70 block">{myNilai.length} Mapel</span>
              </div>
            </div>
          </section>

          {/* KOLOM PENILAIAN UJIAN TERKONEKSI: KOREKSIAN KITAB, MUHAFADZOH, & BACA KITAB */}
          <section className="card-3d rounded-3xl p-5 sm:p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-emerald-400/20 gap-2">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-2xl bg-[#02110C] border border-emerald-400/25 flex items-center justify-center shrink-0">
                  <Award className="w-5 h-5 text-emerald-300" />
                </div>
                <div>
                  <h3 className="font-extrabold text-base sm:text-lg text-white flex items-center gap-2">
                    <span>Hasil Evaluasi Ujian &amp; Penguasaan Kitab Kuning</span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-400/30 font-bold">
                      Resmi Madrasah
                    </span>
                  </h3>
                  <p className="text-xs text-emerald-300/80">
                    Ustadz Penguji: <b className="text-emerald-200">{pengujiKitab}</b> • Tanggal Ujian: <b className="text-white">{tglUjianKitab}</b>
                  </p>
                </div>
              </div>
              <span className="text-[11px] text-emerald-200 font-mono px-3 py-1 rounded-xl bg-[#02110C] border border-emerald-400/20 self-start sm:self-center shadow-inner">
                {settings?.semester_aktif || 'Semester Ganjil'} {settings?.tahun_ajaran || '2026/2027'}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
              {/* 1. KOLOM NILAI KOREKSIAN KITAB */}
              <div className="card-3d-deep rounded-2xl p-4 sm:p-5 flex flex-col justify-between space-y-3 relative overflow-hidden">
                <div className="space-y-2">
                  <div className="flex items-center justify-between border-b border-emerald-400/20 pb-2.5">
                    <span className="text-[10px] uppercase font-black tracking-wider text-emerald-200 flex items-center gap-1.5">
                      <BookOpen className="w-3.5 h-3.5 text-emerald-300" />
                      Nilai Koreksian Kitab
                    </span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#02110C] text-emerald-300 border border-emerald-400/25">
                      Maknani Sah
                    </span>
                  </div>

                  <div className="flex items-baseline justify-between pt-1 gap-2">
                    <span className="text-3xl sm:text-4xl font-black text-emerald-200 font-mono tracking-tight">
                      {nilaiKoreksian}
                    </span>
                    <span className="text-xs font-bold text-emerald-200 bg-[#02110C] px-2.5 py-1 rounded-lg border border-emerald-400/20 text-right">
                      {predikatKoreksian}
                    </span>
                  </div>

                  <div className="space-y-1.5 pt-1 text-xs">
                    <div className="text-slate-300 font-medium flex items-center gap-1.5">
                      <span className="text-emerald-400 font-bold">•</span>
                      <span>Kitab Rujukan: <b className="text-white">{kitabKoreksian}</b></span>
                    </div>
                    <div className="bg-[#02110C] p-2.5 rounded-xl border border-emerald-400/20 text-[11px] text-emerald-200/90 leading-relaxed">
                      <span className="text-emerald-400 font-semibold block mb-0.5">Catatan Korektor:</span>
                      &ldquo;{catatanKoreksian}&rdquo;
                    </div>
                  </div>
                </div>

                <div className="pt-2 border-t border-emerald-400/20 flex items-center justify-between text-[10px] text-emerald-300">
                  <span className="flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3 text-emerald-300" />
                    <span>Mutaba&apos;ah Pengajian Sah</span>
                  </span>
                  <span className="font-mono text-white">Valid</span>
                </div>
              </div>

              {/* 2. KOLOM NILAI MUHAFADZOH */}
              <div className="card-3d-deep rounded-2xl p-4 sm:p-5 flex flex-col justify-between space-y-3 relative overflow-hidden">
                <div className="space-y-2">
                  <div className="flex items-center justify-between border-b border-emerald-400/20 pb-2.5">
                    <span className="text-[10px] uppercase font-black tracking-wider text-emerald-300 flex items-center gap-1.5">
                      <Award className="w-3.5 h-3.5 text-emerald-400" />
                      Nilai Muhafadzoh
                    </span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-400/30">
                      Mutqin
                    </span>
                  </div>

                  <div className="flex items-baseline justify-between pt-1 gap-2">
                    <span className="text-3xl sm:text-4xl font-black text-emerald-300 font-mono tracking-tight">
                      {nilaiMuhafadzoh}
                    </span>
                    <span className="text-xs font-bold text-emerald-200 bg-[#02110C] px-2.5 py-1 rounded-lg border border-emerald-400/20 text-right">
                      {predikatMuhafadzoh}
                    </span>
                  </div>

                  <div className="space-y-1.5 pt-1 text-xs">
                    <div className="text-slate-300 font-medium flex items-center gap-1.5">
                      <span className="text-emerald-400 font-bold">•</span>
                      <span>Nadzhom/Matan: <b className="text-white">{kitabMuhafadzoh}</b></span>
                    </div>
                    <div className="bg-[#02140b] p-2.5 rounded-xl border border-emerald-500/20 text-[11px] text-emerald-200/90 leading-relaxed">
                      <span className="text-emerald-400 font-semibold block mb-0.5">Catatan Penguji:</span>
                      &ldquo;{catatanMuhafadzoh}&rdquo;
                    </div>
                  </div>
                </div>

                <div className="pt-2 border-t border-emerald-500/20 flex items-center justify-between text-[10px] text-emerald-300">
                  <span className="flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                    <span>Setoran Hafalan Tuntas</span>
                  </span>
                  <span className="font-mono text-white">Lulus</span>
                </div>
              </div>

              {/* 3. KOLOM NILAI BACA KITAB */}
              <div className="card-3d-deep rounded-2xl p-4 sm:p-5 border-t border-l border-emerald-400/25 border-b-2 border-r border-black/60 flex flex-col justify-between space-y-3 shadow-md relative overflow-hidden">
                <div className="space-y-2">
                  <div className="flex items-center justify-between border-b border-blue-500/20 pb-2.5">
                    <span className="text-[10px] uppercase font-black tracking-wider text-blue-300 flex items-center gap-1.5">
                      <GraduationCap className="w-3.5 h-3.5 text-blue-400" />
                      Nilai Baca Kitab
                    </span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-300 border border-blue-400/40">
                      Fashohah &amp; Tarkib
                    </span>
                  </div>

                  <div className="flex items-baseline justify-between pt-1 gap-2">
                    <span className="text-3xl sm:text-4xl font-black text-blue-400 font-mono tracking-tight">
                      {nilaiBacaKitab}
                    </span>
                    <span className="text-xs font-bold text-blue-200 bg-blue-950/80 px-2.5 py-1 rounded-lg border border-blue-500/40 text-right">
                      {predikatBacaKitab}
                    </span>
                  </div>

                  <div className="space-y-1.5 pt-1 text-xs">
                    <div className="text-slate-300 font-medium flex items-center gap-1.5">
                      <span className="text-blue-400 font-bold">•</span>
                      <span>Materi Baca: <b className="text-white">{kitabBaca}</b></span>
                    </div>
                    <div className="bg-[#02140b] p-2.5 rounded-xl border border-blue-500/20 text-[11px] text-emerald-200/90 leading-relaxed">
                      <span className="text-blue-400 font-semibold block mb-0.5">Catatan Evaluator:</span>
                      &ldquo;{catatanBacaKitab}&rdquo;
                    </div>
                  </div>
                </div>

                <div className="pt-2 border-t border-blue-500/20 flex items-center justify-between text-[10px] text-blue-300">
                  <span className="flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3 text-blue-400" />
                    <span>Kaidah Tarkib Teruji</span>
                  </span>
                  <span className="font-mono text-white">Kompeten</span>
                </div>
              </div>
            </div>
          </section>

          {/* Section: Setoran Nadzhom */}
          <section className="card-3d rounded-3xl p-5 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-[#d4af37]/20 gap-2">
              <div className="flex items-center space-x-2.5">
                <BookOpen className="w-5 h-5 text-[#d4af37]" />
                <div>
                  <h3 className="font-bold text-base text-white text-gold-3d flex items-center gap-2">
                    Riwayat Setoran Nadzhom &amp; Hafalan
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-950 border border-emerald-500/40 text-emerald-300 font-sans font-bold flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                      Live Sync Madrasah
                    </span>
                  </h3>
                  <p className="text-[11px] text-emerald-300/80">
                    Data setoran langsung terhubung dari buku mutaba&apos;ah ustadz pengampu di pondok.
                  </p>
                </div>
              </div>
              <span className="text-xs text-[#d4af37] font-mono self-start sm:self-auto px-2.5 py-1 rounded-lg bg-[#02140b] border border-[#d4af37]/30">
                {myNadzhom.length} Catatan Setoran
              </span>
            </div>

            {myNadzhom.length === 0 ? (
              <p className="text-xs text-center py-6 text-emerald-300/70">
                Belum ada data setoran nadzhom yang tercatat untuk santri ini.
              </p>
            ) : (
              <div className="table-container-3d overflow-x-auto rounded-2xl border border-[#d4af37]/25">
                <table className="w-full text-left text-xs table-luxury-3d">
                  <thead className="border-b border-[#d4af37]/30 uppercase tracking-wider font-semibold">
                    <tr>
                      <th className="p-3">TANGGAL</th>
                      <th className="p-3">KITAB</th>
                      <th className="p-3 text-center">JUMLAH BAIT</th>
                      <th className="p-3">STATUS / NILAI</th>
                      <th className="p-3">CATATAN PENGUJI</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#d4af37]/10 bg-[#020e08]/60">
                    {myNadzhom.map((item, idx) => (
                      <tr key={idx} className="hover:bg-[#d4af37]/5 transition">
                        <td className="p-3 font-mono text-emerald-300 whitespace-nowrap">{item.tanggal || '-'}</td>
                        <td className="p-3 font-bold text-white">{item.kitab}</td>
                        <td className="p-3 text-center font-bold text-[#d4af37] font-mono">{item.bait} bait</td>
                        <td className="p-3">
                          <span className="px-2.5 py-1 rounded-md bg-emerald-950/70 border border-emerald-500/40 text-emerald-300 font-medium">
                            {item.nilai || 'Terselesaikan'}
                          </span>
                        </td>
                        <td className="p-3 text-stone-300 italic text-[11px]">
                          {item.catatan || 'Setoran hafalan lancar & tartil'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* Section: Nilai Ujian */}
          <section className="card-3d rounded-3xl p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#d4af37]/20">
              <div className="flex items-center space-x-2.5">
                <Award className="w-5 h-5 text-[#d4af37]" />
                <h3 className="font-bold text-base text-white text-gold-3d">Transkrip Nilai Ujian Madrasah</h3>
              </div>
              <span className="text-xs text-emerald-300">{myNilai.length} Mata Pelajaran</span>
            </div>

            {myNilai.length === 0 ? (
              <p className="text-xs text-center py-6 text-emerald-300/70">
                Belum ada nilai ujian yang dirilis untuk santri ini.
              </p>
            ) : (
              <div className="table-container-3d overflow-x-auto rounded-2xl border border-[#d4af37]/25">
                <table className="w-full text-left text-xs table-luxury-3d">
                  <thead className="border-b border-[#d4af37]/30 uppercase tracking-wider font-semibold">
                    <tr>
                      <th className="p-3">MATA PELAJARAN</th>
                      <th className="p-3 text-center">NILAI ANGKA</th>
                      <th className="p-3 text-center">PREDIKAT</th>
                      <th className="p-3">SEMESTER</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#d4af37]/10 bg-[#020e08]/60">
                    {myNilai.map((item, idx) => {
                      const val = Number(item.nilai) || 0;
                      let predikat = 'Mumtaz (A)';
                      let color = 'text-emerald-400';
                      if (val < 75) {
                        predikat = 'Maqbul (C)';
                        color = 'text-amber-400';
                      } else if (val < 85) {
                        predikat = 'Jayyid (B)';
                        color = 'text-blue-400';
                      }

                      return (
                        <tr key={idx} className="hover:bg-[#d4af37]/5 transition">
                          <td className="p-3 font-bold text-white">{item.pelajaran}</td>
                          <td className="p-3 text-center font-mono font-bold text-base text-[#d4af37]">{val}</td>
                          <td className={`p-3 text-center font-semibold ${color}`}>{predikat}</td>
                          <td className="p-3 text-emerald-200/80">{item.semester || 'Semester 1'}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>

        {/* ===================== TAB 3: SYAHRIYAH & UANG SAKU ===================== */}
        <div className={`${mobileTab === 'syahriah-saku' ? 'block' : 'hidden md:block'} space-y-6`}>
          {/* Ringkasan Saldo Saku untuk tampilan mobile agar jelas */}
          <div className="md:hidden p-4 rounded-2xl bg-gradient-to-b from-[#072E21] to-[#031811] border-t border-l border-emerald-300/30 border-b-2 border-r border-black/80 flex items-center justify-between">
            <div>
              <span className="text-[10px] text-emerald-300 uppercase tracking-wider font-bold block">Saldo Terkini Uang Saku</span>
              <span className="text-2xl font-black text-emerald-200 font-mono">
                Rp {Number(saldoUangSaku).toLocaleString('id-ID')}
              </span>
            </div>
            <div className="w-10 h-10 rounded-full bg-[#02110C] border border-emerald-400/25 flex items-center justify-center text-emerald-300">
              <Wallet className="w-5 h-5" />
            </div>
          </div>

          {/* TABEL SYAHRIYAH (IURAN BULANAN) */}
          <section className="card-3d rounded-3xl p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between pb-3 border-b border-[#d4af37]/20 gap-2">
              <div className="flex items-center space-x-2.5">
                <div className="p-2 rounded-xl bg-[#d4af37]/10 border border-[#d4af37]/30 text-[#d4af37]">
                  <CreditCard className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-white text-gold-3d">Tabel Syahriyah (Iuran Bulanan)</h3>
                  <p className="text-[11px] text-emerald-300">Status kelengkapan administrasi SPP &amp; Syahriyah santri</p>
                </div>
              </div>
              <span className="text-xs px-3 py-1 rounded-full bg-[#052216] border border-[#d4af37]/30 text-[#d4af37] font-mono">
                {mySyahriyah.length} Periode
              </span>
            </div>

            {mySyahriyah.length === 0 ? (
              <div className="text-center py-8 bg-[#052216]/40 rounded-2xl border border-[#d4af37]/10">
                <CreditCard className="w-8 h-8 text-[#d4af37]/40 mx-auto mb-2" />
                <p className="text-xs text-emerald-300/70">
                  Belum ada data syahriyah yang diinputkan untuk santri ini.
                </p>
              </div>
            ) : (
              <div className="table-container-3d overflow-x-auto rounded-2xl border border-[#d4af37]/25">
                <table className="w-full text-left text-xs table-luxury-3d">
                  <thead className="border-b border-[#d4af37]/30 uppercase tracking-wider font-semibold">
                    <tr>
                      <th className="p-3.5">NO</th>
                      <th className="p-3.5">BULAN &amp; TAHUN</th>
                      <th className="p-3.5 text-right">NOMINAL</th>
                      <th className="p-3.5">TANGGAL BAYAR</th>
                      <th className="p-3.5 text-center">STATUS</th>
                      <th className="p-3.5">KETERANGAN</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#d4af37]/10 bg-[#020e08]/60">
                    {mySyahriyah.map((item, idx) => (
                      <tr key={item.id || idx} className="hover:bg-[#d4af37]/5 transition">
                        <td className="p-3.5 font-mono text-emerald-400/80">{idx + 1}</td>
                        <td className="p-3.5 font-bold text-white whitespace-nowrap">{item.bulan}</td>
                        <td className="p-3.5 font-mono font-bold text-[#d4af37] text-right whitespace-nowrap">
                          Rp {Number(item.nominal).toLocaleString('id-ID')}
                        </td>
                        <td className="p-3.5 font-mono text-emerald-200/90 whitespace-nowrap">
                          {item.tanggalBayar || '-'}
                        </td>
                        <td className="p-3.5 text-center">
                          <span className={`px-3 py-1 rounded-full text-[11px] font-bold inline-flex items-center gap-1 shadow ${
                            item.status === 'Lunas'
                              ? 'bg-emerald-950 text-emerald-300 border border-emerald-500/50'
                              : item.status === 'Menunggak'
                              ? 'bg-red-950 text-red-300 border border-red-500/50'
                              : 'bg-amber-950 text-amber-300 border border-amber-500/50'
                          }`}>
                            {item.status === 'Lunas' && <CheckCircle2 className="w-3 h-3 text-emerald-400" />}
                            {item.status === 'Menunggak' && <AlertTriangle className="w-3 h-3 text-red-400" />}
                            {item.status === 'Belum Bayar' && <Clock className="w-3 h-3 text-amber-400" />}
                            {item.status}
                          </span>
                        </td>
                        <td className="p-3.5 text-emerald-200/80 max-w-xs truncate">
                          {item.keterangan || '-'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* TABEL UANG SAKU (MUTASI & SALDO) */}
          <section className="card-3d rounded-3xl p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between pb-3 border-b border-[#d4af37]/20 gap-2">
              <div className="flex items-center space-x-2.5">
                <div className="p-2 rounded-xl bg-amber-500/10 border border-amber-400/30 text-amber-300">
                  <Wallet className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-white text-gold-3d">Tabel Riwayat Uang Saku</h3>
                  <p className="text-[11px] text-emerald-300">Catatan kiriman orang tua, belanja santri, dan sisa saldo</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs text-amber-300 font-mono bg-[#052216] px-3 py-1 rounded-full border border-[#d4af37]/30">
                  Saldo: Rp {Number(saldoUangSaku).toLocaleString('id-ID')}
                </span>
              </div>
            </div>

            {myUangSaku.length === 0 ? (
              <div className="text-center py-8 bg-[#052216]/40 rounded-2xl border border-[#d4af37]/10">
                <Wallet className="w-8 h-8 text-[#d4af37]/40 mx-auto mb-2" />
                <p className="text-xs text-emerald-300/70">
                  Belum ada transaksi uang saku yang tercatat untuk santri ini.
                </p>
              </div>
            ) : (
              <div className="table-container-3d overflow-x-auto rounded-2xl border border-[#d4af37]/25">
                <table className="w-full text-left text-xs table-luxury-3d">
                  <thead className="border-b border-[#d4af37]/30 uppercase tracking-wider font-semibold">
                    <tr>
                      <th className="p-3.5">NO</th>
                      <th className="p-3.5">TANGGAL</th>
                      <th className="p-3.5 text-center">TIPE</th>
                      <th className="p-3.5">KEPERLUAN / KETERANGAN</th>
                      <th className="p-3.5 text-right">NOMINAL</th>
                      <th className="p-3.5 text-right">SISA SALDO</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#d4af37]/10 bg-[#020e08]/60">
                    {myUangSaku.map((item, idx) => (
                      <tr key={item.id || idx} className="hover:bg-[#d4af37]/5 transition">
                        <td className="p-3.5 font-mono text-emerald-400/80">{idx + 1}</td>
                        <td className="p-3.5 font-mono text-emerald-300 whitespace-nowrap">{item.tanggal}</td>
                        <td className="p-3.5 text-center">
                          <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold inline-flex items-center gap-1 ${
                            item.tipe === 'Masuk'
                              ? 'bg-emerald-950 text-emerald-300 border border-emerald-500/40'
                              : 'bg-orange-950 text-orange-300 border border-orange-500/40'
                          }`}>
                            {item.tipe === 'Masuk' ? (
                              <>
                                <ArrowDownLeft className="w-3 h-3 text-emerald-400" /> Masuk
                              </>
                            ) : (
                              <>
                                <ArrowUpRight className="w-3 h-3 text-orange-400" /> Keluar
                              </>
                            )}
                          </span>
                        </td>
                        <td className="p-3.5 text-white font-medium">{item.keterangan}</td>
                        <td className={`p-3.5 font-mono font-bold text-right whitespace-nowrap ${
                          item.tipe === 'Masuk' ? 'text-emerald-400' : 'text-orange-400'
                        }`}>
                          {item.tipe === 'Masuk' ? '+' : '-'} Rp {Number(item.nominal).toLocaleString('id-ID')}
                        </td>
                        <td className="p-3.5 font-mono font-bold text-[#d4af37] text-right whitespace-nowrap">
                          Rp {Number(item.saldoSetelah).toLocaleString('id-ID')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>

        {/* ===================== TAB 4: RIWAYAT ABSENSI SANTRI ===================== */}
        <div className={`${mobileTab === 'absensi' ? 'block' : 'hidden md:block'} space-y-6`}>
          <section className="card-3d rounded-3xl p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#d4af37]/20">
              <div className="flex items-center space-x-2.5">
                <UserCheck className="w-5 h-5 text-[#d4af37]" />
                <div>
                  <h3 className="font-bold text-base text-white text-gold-3d">Riwayat &amp; Rekap Kehadiran Santri</h3>
                  <p className="text-[11px] text-emerald-300/80">Tingkat kehadiran saat ini: {absensiRate}% ({myAbsensi.length} sesi tercatat)</p>
                </div>
              </div>
              <span className="text-xs text-[#d4af37] font-semibold">{myAbsensi.length} Catatan</span>
            </div>

            {/* Rincian 4 Status Kehadiran */}
            <div className="grid grid-cols-4 gap-2.5 text-center">
              <div className="p-3 rounded-2xl bg-[#02110C] border border-emerald-400/25">
                <span className="text-[10px] font-bold text-emerald-300 block">Hadir</span>
                <span className="text-lg font-black text-emerald-300 font-mono">{hadirCount}</span>
              </div>
              <div className="p-3 rounded-2xl bg-[#02110C] border border-amber-400/25">
                <span className="text-[10px] font-bold text-amber-300 block">Izin</span>
                <span className="text-lg font-black text-amber-300 font-mono">{izinCount}</span>
              </div>
              <div className="p-3 rounded-2xl bg-[#02110C] border border-blue-400/25">
                <span className="text-[10px] font-bold text-blue-300 block">Sakit</span>
                <span className="text-lg font-black text-blue-300 font-mono">{sakitCount}</span>
              </div>
              <div className="p-3 rounded-2xl bg-[#02110C] border border-rose-400/25">
                <span className="text-[10px] font-bold text-rose-300 block">Alfa</span>
                <span className="text-lg font-black text-rose-300 font-mono">{alphaCount}</span>
              </div>
            </div>

            {myAbsensi.length === 0 ? (
              <p className="text-xs text-center py-6 text-emerald-300/70">
                Belum ada riwayat absensi harian yang tercatat.
              </p>
            ) : (
              <div className="space-y-2">
                {myAbsensi.slice(0, 25).map((a, idx) => (
                  <div key={idx} className="flex items-center justify-between p-3 rounded-xl bg-[#052216]/60 border border-[#d4af37]/15 text-xs">
                    <div className="flex items-center space-x-3">
                      <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                        a.status === 'Hadir' ? 'bg-emerald-400' :
                        a.status === 'Izin' ? 'bg-amber-400' :
                        a.status === 'Sakit' ? 'bg-blue-400' : 'bg-red-400'
                      }`} />
                      <div>
                        <span className="font-semibold text-white">{a.tanggal}</span>
                        <p className="text-[11px] text-emerald-200/70 mt-0.5">{a.keterangan || 'Hadir mengikuti kegiatan'}</p>
                      </div>
                    </div>
                    <span className={`font-bold px-2 py-0.5 rounded text-[11px] shrink-0 ${
                      a.status === 'Hadir' ? 'bg-emerald-950 text-emerald-300 border border-emerald-500/40' :
                      a.status === 'Izin' ? 'bg-amber-950 text-amber-300 border border-amber-500/40' :
                      a.status === 'Sakit' ? 'bg-blue-950 text-blue-300 border border-blue-500/40' :
                      'bg-red-950 text-red-300 border border-red-500/40'
                    }`}>
                      {a.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* ===================== MENU RADIAL 1: CATATAN KEDISIPLINAN (PELANGGARAN & TAKZIRAN) ===================== */}
        <div className={`${mobileTab === 'kedisiplinan' ? 'block' : 'hidden md:block'} space-y-4`}>
          <section className="card-3d rounded-3xl p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-emerald-400/20">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-[#02110C] border border-emerald-400/25 flex items-center justify-center shrink-0">
                  <ShieldAlert className="w-5 h-5 text-emerald-300" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-white">Catatan Kedisiplinan &amp; Takziran</h3>
                  <p className="text-[11px] text-emerald-300/80">Pantauan kedisiplinan santri dan status penyelesaian takziran.</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => selectMobileTab('dashboard')}
                className="md:hidden px-3 py-1.5 rounded-xl bg-[#02110C] border border-emerald-400/30 text-xs font-bold text-emerald-200 inline-flex items-center gap-1"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Kembali</span>
              </button>
            </div>

            {myPelanggaran.length === 0 && myTakziran.length === 0 ? (
              <div className="p-5 rounded-2xl bg-[#02110C] border border-emerald-400/25 flex items-center gap-3">
                <CheckCircle2 className="w-6 h-6 text-emerald-400 shrink-0" />
                <div>
                  <p className="text-xs sm:text-sm font-bold text-emerald-200">Catatan Kedisiplinan Bersih</p>
                  <p className="text-xs text-emerald-200/75 mt-0.5">
                    Alhamdulillah, {santri.nama} tidak memiliki catatan pelanggaran atau takziran aktif saat ini.
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                {myPelanggaran.map((p) => (
                  <div key={p.id} className="p-4 rounded-2xl bg-[#02110C] border border-rose-500/35 space-y-1.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-white">{p.jenisPelanggaran} • {p.periodeBulan}</span>
                      <span className="px-2 py-0.5 rounded bg-rose-950 text-rose-200 border border-rose-500/40 font-bold text-[10px]">
                        {p.statusTakziran}
                      </span>
                    </div>
                    <p className="text-emerald-200/85">{p.keteranganPelanggaran}</p>
                    {p.nomorSurat && <p className="text-[11px] font-mono text-zinc-400">No. Surat: {p.nomorSurat}</p>}
                  </div>
                ))}
                {myTakziran.map((t) => (
                  <div key={t.id} className="p-4 rounded-2xl bg-[#02110C] border border-amber-500/35 space-y-1.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-white">Takziran Ujian ({t.kategori})</span>
                      <span className="px-2 py-0.5 rounded bg-amber-950 text-amber-200 border border-amber-500/40 font-bold text-[10px]">
                        {t.statusTakziran}
                      </span>
                    </div>
                    <p className="text-emerald-200/85">{t.alasanTakziran}</p>
                    <p className="text-[11px] font-mono text-zinc-400">Tingkat: {t.tingkatTakziran} · Batas: {t.batasAkhirPengumpulan || '-'}</p>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* ===================== MENU RADIAL 2: INFO AKUN / PIN SANTRI ===================== */}
        <div className={`${mobileTab === 'akun-pin' ? 'block' : 'hidden'} md:hidden space-y-4`}>
          <section className="card-3d rounded-3xl p-5 space-y-4">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-emerald-400/20">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-[#02110C] border border-emerald-400/25 flex items-center justify-center shrink-0">
                  <KeyRound className="w-5 h-5 text-emerald-300" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-white">Info Akun &amp; PIN Santri</h3>
                  <p className="text-[11px] text-emerald-300/80">Kredensial akses Portal Wali Santri</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => selectMobileTab('dashboard')}
                className="px-3 py-1.5 rounded-xl bg-[#02110C] border border-emerald-400/30 text-xs font-bold text-emerald-200 inline-flex items-center gap-1"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Kembali</span>
              </button>
            </div>

            <div className="space-y-2.5 bg-[#02110C] rounded-2xl p-4 border border-emerald-400/20 text-xs">
              <div className="flex justify-between gap-2 py-1.5 border-b border-emerald-400/15">
                <span className="text-emerald-200/70">NIS / ID Santri</span>
                <span className="text-white font-mono font-bold">{santri.id}</span>
              </div>
              <div className="flex justify-between gap-2 py-1.5 border-b border-emerald-400/15">
                <span className="text-emerald-200/70">Nama Santri</span>
                <span className="text-white font-bold text-right">{santri.nama}</span>
              </div>
              <div className="flex justify-between gap-2 py-1.5 border-b border-emerald-400/15">
                <span className="text-emerald-200/70">Kelas</span>
                <span className="text-emerald-300 font-bold">{santri.kelas}</span>
              </div>
              <div className="flex justify-between gap-2 py-1.5 border-b border-emerald-400/15">
                <span className="text-emerald-200/70">Wali / Orang Tua</span>
                <span className="text-white font-semibold text-right">{santri.namaOrangTua || '-'}</span>
              </div>
              <div className="flex justify-between gap-2 py-1.5">
                <span className="text-emerald-200/70">PIN / Sandi Portal</span>
                <span className="text-emerald-300 font-mono font-black">{santri.pin || santri.password || 'santri123'}</span>
              </div>
            </div>
          </section>
        </div>

        {/* Media Sosial & Layanan Resmi Pesantren (tampil di Dashboard mobile & Desktop) */}
        <section className={`${mobileTab === 'dashboard' ? 'block' : 'hidden md:block'} card-3d rounded-2xl p-5 space-y-3`}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="font-bold text-sm text-white flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-emerald-300" />
                <span>Saluran Informasi &amp; Media Sosial Resmi Pesantren</span>
              </h3>
              <p className="text-[11px] text-emerald-200/80 mt-0.5">
                Ikuti perkembangan kegiatan, rekaman kajian kitab kuning, dan pengumuman madrasah melalui saluran resmi.
              </p>
            </div>

            <div className="flex items-center gap-2.5">
              {settings?.link_instagram && (
                <a
                  href={settings.link_instagram}
                  target="_blank"
                  rel="noreferrer"
                  title="Instagram Resmi"
                  className="w-10 h-10 rounded-full border border-emerald-400/25 bg-[#02110C] text-pink-300 hover:bg-[#06281D] flex items-center justify-center transition shadow"
                >
                  <Instagram className="w-4 h-4" />
                </a>
              )}
              {settings?.link_youtube && (
                <a
                  href={settings.link_youtube}
                  target="_blank"
                  rel="noreferrer"
                  title="YouTube Resmi"
                  className="w-10 h-10 rounded-full border border-emerald-400/25 bg-[#02110C] text-red-300 hover:bg-[#06281D] flex items-center justify-center transition shadow"
                >
                  <Youtube className="w-4 h-4" />
                </a>
              )}
              {settings?.link_tiktok && (
                <a
                  href={settings.link_tiktok}
                  target="_blank"
                  rel="noreferrer"
                  title="TikTok Resmi"
                  className="w-10 h-10 rounded-full border border-emerald-400/25 bg-[#02110C] text-sky-300 hover:bg-[#06281D] flex items-center justify-center transition shadow"
                >
                  <Music2 className="w-4 h-4" />
                </a>
              )}
              {settings?.link_wa && (
                <a
                  href={settings.link_wa.startsWith('http') ? settings.link_wa : buildWhatsAppUrl(settings.link_wa)}
                  target="_blank"
                  rel="noopener noreferrer"
                  title="WhatsApp Admin / Layanan"
                  className="w-10 h-10 rounded-full border border-emerald-400/25 bg-[#02110C] text-emerald-300 hover:bg-[#06281D] flex items-center justify-center transition shadow"
                >
                  <MessageCircle className="w-4 h-4" />
                </a>
              )}
            </div>
          </div>
        </section>
      </main>

      {/* BACKDROP TUTUP RADIAL MENU WALI SANTRI */}
      {showRadialMenu && (
        <div
          className="fixed inset-0 z-40 md:hidden bg-black/45"
          onClick={() => setShowRadialMenu(false)}
          aria-hidden="true"
        />
      )}

      {/* MOBILE BOTTOM TAB BAR KAPSUL 5 TOMBOL + RADIAL MENU 'SETTING' (KHUSUS MOBILE) */}
      <nav
        style={{
          transitionProperty: 'transform, translate, scale, opacity',
          transitionDuration: '500ms',
          transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
          willChange: 'transform, translate, scale, opacity',
        }}
        className={`fixed bottom-3 inset-x-3 z-50 grid md:hidden grid-cols-5 items-center h-14 px-2 rounded-full bg-gradient-to-b from-[#072E21] to-[#031811] border-t border-l border-emerald-300/30 border-b-2 border-r border-black/80 shadow-[0_20px_45px_-12px_rgba(0,0,0,0.8),0_8px_20px_-6px_rgba(16,185,129,0.1)] mb-[env(safe-area-inset-bottom)] transition-[transform,opacity] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform ${
          (isMobileBarVisible || showRadialMenu)
            ? 'translate-y-0 opacity-100 scale-100 pointer-events-auto'
            : 'translate-y-[140%] opacity-0 scale-95 pointer-events-none'
        }`}
        aria-label="Navigasi Bawah Wali Santri"
      >
        {/* 1. KIRI 1 — DASHBOARD */}
        {([
          { id: 'dashboard' as const, label: 'Dashboard', icon: Home },
          { id: 'nilai' as const, label: 'Nilai', icon: Award },
        ]).map((tab) => {
          const Icon = tab.icon;
          const isActive = mobileTab === tab.id && !showRadialMenu;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => selectMobileTab(tab.id)}
              style={{ touchAction: 'manipulation', WebkitTapHighlightColor: 'transparent' }}
              className="group relative h-14 flex flex-col items-center justify-end pb-1 px-1 rounded-full select-none"
            >
              <span
                aria-hidden="true"
                className={`absolute top-1 left-1/2 -translate-x-1/2 flex items-center justify-center rounded-full transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-hover:scale-110 ${
                  isActive
                    ? '-translate-y-7 w-12 h-12 bg-gradient-to-b from-[#106B4E] to-[#084230] text-emerald-50 border-t border-emerald-200/45 border-x border-emerald-400/20 border-b-[3px] border-[#02120D] shadow-[0_6px_15px_rgba(0,0,0,0.5)]'
                    : 'translate-y-0 w-8 h-8 text-emerald-300/90'
                }`}
              >
                <Icon className={isActive ? 'w-5 h-5 stroke-[2.4]' : 'w-4 h-4'} />
              </span>
              <span className={`text-[10px] leading-tight truncate max-w-full ${isActive ? 'font-extrabold text-white' : 'font-semibold text-[#D1FAE5]/80'}`}>
                {tab.label}
              </span>
              <span
                aria-hidden="true"
                className={`w-1.5 h-1.5 rounded-full bg-emerald-300 mt-0.5 shrink-0 transition-opacity duration-200 ${
                  isActive ? 'opacity-100' : 'opacity-0'
                }`}
              />
            </button>
          );
        })}

        {/* 3. TENGAH (TOMBOL MENONJOL) — SETTING + RADIAL MENU */}
        <div
          className="relative h-14 flex flex-col items-center justify-end"
          onPointerEnter={(e) => {
            if (e.pointerType === 'mouse') setShowRadialMenu(true);
          }}
          onPointerLeave={(e) => {
            if (e.pointerType === 'mouse') setShowRadialMenu(false);
          }}
        >
          <div
            className={`absolute bottom-16 left-1/2 -translate-x-1/2 w-0 h-0 ${
              showRadialMenu ? 'pointer-events-auto' : 'pointer-events-none'
            }`}
            aria-hidden={!showRadialMenu}
          >
            {[
              {
                key: 'kedisiplinan',
                label: 'Kedisiplinan',
                icon: ShieldAlert,
                x: -88,
                y: -58,
                circleClass: 'bg-gradient-to-b from-[#106B4E] to-[#084230] border-t border-emerald-200/45 border-x border-emerald-400/20 border-b-[3px] border-[#02120D] text-emerald-50 shadow-[0_6px_15px_rgba(0,0,0,0.5)]',
                onClick: () => selectMobileTab('kedisiplinan'),
              },
              {
                key: 'akun-pin',
                label: 'Info Akun/PIN',
                icon: KeyRound,
                x: 0,
                y: -98,
                circleClass: 'bg-gradient-to-b from-[#0E5E4B] to-[#06382D] border-t border-teal-200/40 border-x border-teal-400/20 border-b-[3px] border-[#02120D] text-teal-50 shadow-[0_6px_15px_rgba(0,0,0,0.5)]',
                onClick: () => selectMobileTab('akun-pin'),
              },
              {
                key: 'keluar',
                label: 'Keluar',
                icon: LogOut,
                x: 88,
                y: -58,
                circleClass: 'bg-gradient-to-b from-rose-900/90 to-rose-950 border-t border-rose-400/30 border-x border-rose-500/20 border-b-[3px] border-[#1a0208] text-rose-100 shadow-[0_6px_15px_rgba(0,0,0,0.5)]',
                onClick: () => {
                  setShowRadialMenu(false);
                  onLogout();
                },
              },
            ].map((item, idx) => {
              const RIcon = item.icon;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={item.onClick}
                  style={{
                    touchAction: 'manipulation',
                    WebkitTapHighlightColor: 'transparent',
                    transitionDelay: showRadialMenu ? `${idx * 45}ms` : `${(2 - idx) * 20}ms`,
                    transform: showRadialMenu
                      ? `translate(calc(-50% + ${item.x}px), calc(-50% + ${item.y}px)) scale(1)`
                      : 'translate(-50%, -50%) scale(0)',
                  }}
                  className={`mobile-radial-item absolute left-0 top-0 flex flex-col items-center gap-1 ${
                    showRadialMenu ? 'opacity-100' : 'opacity-0'
                  }`}
                  aria-label={item.label}
                >
                  <span
                    className={`w-11 h-11 rounded-full flex items-center justify-center ${
                      showRadialMenu ? 'radial-float-bubble' : ''
                    } ${item.circleClass}`}
                    style={showRadialMenu ? { animationDelay: `${idx * 160}ms` } : undefined}
                  >
                    <RIcon className="w-5 h-5" />
                  </span>
                  <span className="text-[9px] font-bold text-emerald-100 bg-[#02110C] border border-emerald-400/25 px-1.5 py-0.5 rounded-md whitespace-nowrap shadow">
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setShowRadialMenu(prev => !prev)}
            style={{ touchAction: 'manipulation', WebkitTapHighlightColor: 'transparent' }}
            className="relative w-full h-14 flex items-center justify-center rounded-full select-none"
            aria-expanded={showRadialMenu}
            aria-label="Setting"
          >
            <span
              aria-hidden="true"
              className={`flex items-center justify-center rounded-full transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] w-14 h-14 bg-gradient-to-b from-[#106B4E] to-[#084230] text-emerald-50 border-t border-emerald-200/45 border-x border-emerald-400/20 border-b-[3px] border-[#02120D] ring-4 ring-[#042218] ${
                showRadialMenu || isSettingMenuActive
                  ? '-translate-y-6 scale-105 shadow-[0_10px_24px_rgba(0,0,0,0.65)]'
                  : '-translate-y-4 scale-100 shadow-[0_6px_15px_rgba(0,0,0,0.5)]'
              }`}
            >
              {showRadialMenu ? (
                <X className="w-6 h-6 stroke-[2.7]" />
              ) : (
                <Settings className="w-6 h-6 stroke-[2.3]" />
              )}
            </span>
          </button>
        </div>

        {/* 4. KANAN 1 — SYAHRIAH & SAKU | 5. KANAN 2 — RIWAYAT ABSENSI */}
        {([
          { id: 'syahriah-saku' as const, label: 'Syahriah', icon: Wallet },
          { id: 'absensi' as const, label: 'Absensi', icon: UserCheck },
        ]).map((tab) => {
          const Icon = tab.icon;
          const isActive = mobileTab === tab.id && !showRadialMenu;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => selectMobileTab(tab.id)}
              style={{ touchAction: 'manipulation', WebkitTapHighlightColor: 'transparent' }}
              className="group relative h-14 flex flex-col items-center justify-end pb-1 px-1 rounded-full select-none"
            >
              <span
                aria-hidden="true"
                className={`absolute top-1 left-1/2 -translate-x-1/2 flex items-center justify-center rounded-full transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-hover:scale-110 ${
                  isActive
                    ? '-translate-y-7 w-12 h-12 bg-gradient-to-b from-[#106B4E] to-[#084230] text-emerald-50 border-t border-emerald-200/45 border-x border-emerald-400/20 border-b-[3px] border-[#02120D] shadow-[0_6px_15px_rgba(0,0,0,0.5)]'
                    : 'translate-y-0 w-8 h-8 text-emerald-300/90'
                }`}
              >
                <Icon className={isActive ? 'w-5 h-5 stroke-[2.4]' : 'w-4 h-4'} />
              </span>
              <span className={`text-[10px] leading-tight truncate max-w-full ${isActive ? 'font-extrabold text-white' : 'font-semibold text-[#D1FAE5]/80'}`}>
                {tab.label}
              </span>
              <span
                aria-hidden="true"
                className={`w-1.5 h-1.5 rounded-full bg-emerald-300 mt-0.5 shrink-0 transition-opacity duration-200 ${
                  isActive ? 'opacity-100' : 'opacity-0'
                }`}
              />
            </button>
          );
        })}
      </nav>

      {/* MODAL RIWAYAT PERJALANAN KELAS SANTRI */}
      {showHistoryModal && (
        <div className="fixed inset-0 z-[10001] flex items-center justify-center p-4 bg-black/85">
          <div className="relative w-full max-w-lg rounded-3xl bg-gradient-to-b from-[#072E21] to-[#031811] border-t border-l border-emerald-300/30 border-b-2 border-r border-black/80 shadow-[0_20px_45px_-12px_rgba(0,0,0,0.8),0_8px_20px_-6px_rgba(16,185,129,0.1)] p-6 text-white space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-emerald-400/20">
              <div className="flex items-center gap-3">
                <div className="w-12 h-14 rounded-xl overflow-hidden bg-[#02110C] border border-emerald-300/30 shrink-0">
                  <img
                    src={(santri.fotoThumbnail && santri.fotoThumbnail.trim()) || (santri.foto && santri.foto.trim()) || 'https://via.placeholder.com/60x80?text=Foto'}
                    alt={santri.nama}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div>
                  <h4 className="text-base font-extrabold text-emerald-100">
                    {santri.nama}
                  </h4>
                  <span className="text-xs font-mono text-emerald-300 block">
                    NIS: {santri.id} • Kelas Saat Ini: {santri.kelas}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowHistoryModal(false)}
                className="w-8 h-8 rounded-lg bg-[#02110C] border border-emerald-400/20 text-emerald-300 hover:text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-emerald-200 uppercase tracking-wider flex items-center gap-1.5">
                  <History className="w-4 h-4 text-emerald-300" />
                  <span>Riwayat Perjalanan Kelas Dari Tahun ke Tahun:</span>
                </span>
                <span className="text-[10px] text-emerald-300/70 font-mono">
                  TAHUN AJARAN → KELAS → STATUS
                </span>
              </div>

              {/* TIMELINE RIWAYAT */}
              <div className="relative pl-6 space-y-3 max-h-72 overflow-y-auto before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-emerald-400/30">
                {getOrCreateSantriHistory(santri, settings?.tahun_ajaran || '2026/2027').map((item, idx) => (
                  <div key={idx} className="relative group">
                    <div className="absolute -left-6 top-1.5 w-3.5 h-3.5 rounded-full bg-emerald-400 border-2 border-[#031811] shadow" />

                    <div className="p-3 rounded-xl bg-[#02110C] border border-emerald-400/20 space-y-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-mono font-bold text-xs text-emerald-200">
                          Tahun Ajaran: {item.tahunAjaran}
                        </span>
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          item.status === 'Naik Kelas'
                            ? 'bg-emerald-950 text-emerald-300 border border-emerald-500/40'
                            : item.status === 'Lulus'
                            ? 'bg-teal-950 text-teal-200 border border-teal-500/40'
                            : item.status === 'Tetap di Kelas'
                            ? 'bg-rose-950 text-rose-200 border border-rose-500/40'
                            : 'bg-blue-950 text-blue-300 border border-blue-500/40'
                        }`}>
                          {item.status}
                        </span>
                      </div>

                      <div className="text-xs font-semibold text-white">
                        Jenjang / Kelas: <span className="text-emerald-300">{item.kelas}</span>
                      </div>

                      {item.keterangan && (
                        <p className="text-[11px] text-emerald-200/70">
                          {item.keterangan}
                        </p>
                      )}

                      <div className="text-[10px] text-emerald-300/60 font-mono pt-0.5">
                        Tercatat: {item.tanggalProses}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="text-right pt-2 border-t border-emerald-400/20">
              <button
                type="button"
                onClick={() => setShowHistoryModal(false)}
                className="btn-pill-dark-3d cursor-pointer"
              >
                Tutup Riwayat
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
