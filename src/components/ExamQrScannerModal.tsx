import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import {
  AlertTriangle,
  Award,
  Camera,
  CheckCircle2,
  ExternalLink,
  Lock,
  QrCode,
  RefreshCw,
  Save,
  Search,
  ThumbsDown,
  ThumbsUp,
  Upload,
  X
} from 'lucide-react';
import {
  AppSettings,
  BacaKitabRecord,
  KoreksianKitabRecord,
  KoreksianStatus,
  KurikulumKitabRecord,
  MuhafadzohSemesterRecord,
  NilaiUjianRecord,
  Santri,
  UjianExamGlobalConfig
} from '../types';
import {
  loadMasterDataFromFirestore,
  saveMasterDataToFirestore
} from '../firebase';
import {
  decodeEnvelopeQrPayload,
  decodeSantriExamQrPayload,
  getBacaKitabRuleForKelas,
  getCurrentIndonesianExamDay,
  getJadwalUjianForKelas,
  getTargetForKelas
} from '../lib/ujianExamHelpers';

interface ExamQrScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  config: UjianExamGlobalConfig;
  settings: AppSettings;
  santriList: Santri[];
  kurikulumList: KurikulumKitabRecord[];
  nilaiList: NilaiUjianRecord[];
  onSaveBatchNilai?: (records: NilaiUjianRecord[]) => void;
  onSaveNilai?: (record: NilaiUjianRecord) => void;
  onUpdateSantriProfile?: (updated: Santri) => void;
  onOpenAdminNilaiMatrix?: (kelas: string, highlightMapel: string) => void;
  onOpenOptionPanelExamMode?: () => void;
}

const CAMERA_ID = 'exam-qr-scanner-reader';
const FILE_SCAN_ID = 'exam-qr-file-reader-hidden';

type ScannerView = 'scan' | 'locked' | 'invalid' | 'envelope_grading' | 'santri_card_grading';

const SantriAvatarBadge: React.FC<{ santri: Santri }> = ({ santri }) => {
  const [imgError, setImgError] = useState(false);
  const rawFoto = (
    santri.foto ||
    (santri as unknown as { foto_url?: string }).foto_url ||
    santri.fotoThumbnail ||
    ''
  ).trim();
  const initials = (santri.nama || 'S')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('') || 'S';

  if (!rawFoto || imgError) {
    return (
      <div
        aria-hidden="true"
        className="w-10 h-10 rounded-xl border border-emerald-400/40 bg-emerald-950/90 flex items-center justify-center text-xs font-black text-emerald-200 shrink-0 select-none"
      >
        {initials}
      </div>
    );
  }

  return (
    <img
      src={rawFoto}
      alt={santri.nama}
      onError={() => setImgError(true)}
      className="w-10 h-10 rounded-xl object-cover border border-emerald-400/40 shrink-0 bg-[#041D15]"
    />
  );
};

export const ExamQrScannerModal: React.FC<ExamQrScannerModalProps> = ({
  isOpen,
  onClose,
  config,
  settings,
  santriList,
  kurikulumList,
  nilaiList,
  onSaveBatchNilai,
  onSaveNilai,
  onUpdateSantriProfile,
  onOpenAdminNilaiMatrix,
  onOpenOptionPanelExamMode
}) => {
  const isModeUjianAktif = config.modeUjianAktif !== false && settings.mode_ujian_aktif !== false;

  const [view, setView] = useState<ScannerView>(isModeUjianAktif ? 'scan' : 'locked');
  const [cameraState, setCameraState] = useState<'starting' | 'active' | 'error'>('starting');
  const [cameraError, setCameraError] = useState<string>('');
  const [restartTick, setRestartTick] = useState<number>(0);
  const [lastRawQr, setLastRawQr] = useState<string>('');
  const [manualQrText, setManualQrText] = useState<string>('');
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  // Envelope Grading State
  const [scannedKelas, setScannedKelas] = useState<string>('1 TSANAWIYAH');
  const [selectedMapel, setSelectedMapel] = useState<string>('');
  const [selectedSemester, setSelectedSemester] = useState<string>(
    settings.semester_aktif?.toLowerCase().includes('2') || settings.semester_aktif?.toLowerCase().includes('genap')
      ? 'Semester 2'
      : 'Semester 1'
  );
  const [envelopeScores, setEnvelopeScores] = useState<Record<string, string>>({});
  const [envelopeSearch, setEnvelopeSearch] = useState<string>('');

  // Santri Card Grading State
  const [scannedSantri, setScannedSantri] = useState<Santri | null>(null);
  const [activeOralTab, setActiveOralTab] = useState<'muhafadzoh' | 'baca' | 'koreksian'>('muhafadzoh');
  const [cardMuhafadzohStatus, setCardMuhafadzohStatus] = useState<'JAYYID' | 'RODI'>('JAYYID');
  const [cardBacaNilai, setCardBacaNilai] = useState<number>(88);
  const [cardKoreksianStatus, setCardKoreksianStatus] = useState<KoreksianStatus>('Tam');

  const scannerRef = useRef<Html5Qrcode | null>(null);
  const busyScanRef = useRef<boolean>(false);

  const stopCamera = useCallback(async () => {
    const inst = scannerRef.current;
    scannerRef.current = null;
    if (!inst) return;
    try {
      if (inst.isScanning) await inst.stop();
    } catch {
      // ignore
    }
    try {
      await Promise.resolve(inst.clear());
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    if (!isOpen) {
      stopCamera();
      return;
    }
    if (!isModeUjianAktif) {
      stopCamera();
      setView('locked');
    } else if (view === 'locked') {
      setView('scan');
    }
  }, [isOpen, isModeUjianAktif, stopCamera]);

  const activeClassSchedule = useMemo(
    () => getJadwalUjianForKelas(config, scannedKelas, kurikulumList),
    [config, scannedKelas, kurikulumList]
  );

  const availableSubjectsForScannedClass = useMemo(() => {
    const list: string[] = [];
    activeClassSchedule.jadwalTulis.forEach((slot) => {
      if (slot.jam1Mapel.trim()) list.push(slot.jam1Mapel.trim());
      if (slot.jam2Mapel.trim()) list.push(slot.jam2Mapel.trim());
    });
    kurikulumList
      .filter((k) => k.kelas.trim().toUpperCase() === scannedKelas.trim().toUpperCase())
      .forEach((k) => {
        if (k.mapel.trim()) list.push(k.mapel.trim());
      });
    return Array.from(new Set(list));
  }, [activeClassSchedule, kurikulumList, scannedKelas]);

  const classSantriList = useMemo(() => {
    const norm = scannedKelas.trim().toUpperCase();
    return santriList.filter((s) => {
      if ((s.kelas || '').trim().toUpperCase() !== norm) return false;
      if (envelopeSearch.trim()) {
        const q = envelopeSearch.toLowerCase();
        return s.nama.toLowerCase().includes(q) || s.id.toLowerCase().includes(q);
      }
      return true;
    });
  }, [santriList, scannedKelas, envelopeSearch]);

  // Preload draft scores when scannedKelas + selectedMapel changes
  useEffect(() => {
    if (view !== 'envelope_grading' || !selectedMapel) return;
    const nextDraft: Record<string, string> = {};
    const targetNorm = scannedKelas.trim().toUpperCase();
    santriList
      .filter((s) => (s.kelas || '').trim().toUpperCase() === targetNorm)
      .forEach((s) => {
        const existing = nilaiList.find(
          (n) =>
            n.idSantri === s.id &&
            n.pelajaran.trim().toLowerCase() === selectedMapel.trim().toLowerCase() &&
            n.semester.toLowerCase().includes(selectedSemester.toLowerCase().includes('2') ? '2' : '1')
        );
        nextDraft[s.id] = existing !== undefined ? String(existing.nilai) : '';
      });
    setEnvelopeScores(nextDraft);
  }, [view, scannedKelas, selectedMapel, selectedSemester, santriList, nilaiList]);

  const openEnvelopeForClass = useCallback(
    (kelas: string, mapelOverride?: string | null) => {
      const sched = getJadwalUjianForKelas(config, kelas, kurikulumList);
      const todayIndo = getCurrentIndonesianExamDay(new Date());
      const todayRow = sched.jadwalTulis.find((r) => r.hari === todayIndo) || sched.jadwalTulis[0];
      const nowHour = new Date().getHours();
      const nowMin = new Date().getMinutes();
      const totalMins = nowHour * 60 + nowMin;
      // Default Jam 2 after 16:30, else Jam 1
      const autoMapel =
        totalMins >= 16 * 60 + 30 ? todayRow?.jam2Mapel || todayRow?.jam1Mapel : todayRow?.jam1Mapel;

      setScannedKelas(kelas);
      setSelectedMapel((mapelOverride && mapelOverride.trim()) || autoMapel || 'Nahwu');
      setView('envelope_grading');
    },
    [config, kurikulumList]
  );

  const openSantriCardGrading = useCallback((santri: Santri) => {
    setScannedSantri(santri);
    setActiveOralTab('muhafadzoh');
    setCardMuhafadzohStatus(santri.kategoriMhf === 'RODI' ? 'RODI' : 'JAYYID');
    setCardBacaNilai(Number(santri.nilaiBacaKitab ?? 88));
    const isNaqish =
      (santri.predikatKoreksianKitab || '').toLowerCase().includes('naqish') ||
      (santri.predikatKoreksianKitab || '').toLowerCase().includes('naqis') ||
      Number(santri.nilaiKoreksianKitab ?? 90) < 70;
    setCardKoreksianStatus(isNaqish ? 'Naqish' : 'Tam');
    setView('santri_card_grading');
  }, []);

  const handleDecodedPayload = useCallback(
    async (raw: string) => {
      if (busyScanRef.current) return;
      busyScanRef.current = true;
      setLastRawQr(raw);
      await stopCamera();

      if (!isModeUjianAktif) {
        setView('locked');
        busyScanRef.current = false;
        return;
      }

      const env = decodeEnvelopeQrPayload(raw);
      if (env.valid && env.kelas) {
        openEnvelopeForClass(env.kelas, env.mapel);
        busyScanRef.current = false;
        return;
      }

      const card = decodeSantriExamQrPayload(raw);
      if (card.valid && card.santriId) {
        const target = santriList.find(
          (s) => s.id.trim().toUpperCase() === card.santriId!.trim().toUpperCase()
        );
        if (target) {
          openSantriCardGrading(target);
          busyScanRef.current = false;
          return;
        }
      }

      setView('invalid');
      busyScanRef.current = false;
    },
    [isModeUjianAktif, openEnvelopeForClass, openSantriCardGrading, santriList, stopCamera]
  );

  useEffect(() => {
    if (!isOpen || view !== 'scan' || !isModeUjianAktif) {
      stopCamera();
      return;
    }

    let cancelled = false;
    busyScanRef.current = false;
    setCameraState('starting');
    setCameraError('');

    const start = async () => {
      try {
        const el = document.getElementById(CAMERA_ID);
        if (!el || cancelled) return;
        const scanner = new Html5Qrcode(CAMERA_ID);
        scannerRef.current = scanner;
        await scanner.start(
          { facingMode: 'environment' },
          { fps: 10, qrbox: { width: 230, height: 230 }, aspectRatio: 1 },
          (txt) => {
            handleDecodedPayload(txt);
          },
          () => {}
        );
        if (cancelled) {
          await stopCamera();
          return;
        }
        setCameraState('active');
      } catch (err: any) {
        if (!cancelled) {
          setCameraState('error');
          setCameraError(
            err?.message || 'Kamera tidak tersedia. Unggah foto QR atau masukkan kode QR di bawah.'
          );
        }
      }
    };

    const timer = window.setTimeout(start, 140);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      stopCamera();
    };
  }, [isOpen, view, isModeUjianAktif, restartTick, handleDecodedPayload, stopCamera]);

  const handleUploadQrImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    await stopCamera();
    try {
      const fileScanner = new Html5Qrcode(FILE_SCAN_ID);
      const decoded = await fileScanner.scanFile(file, false);
      await Promise.resolve(fileScanner.clear()).catch(() => {});
      await handleDecodedPayload(decoded);
    } catch {
      setLastRawQr(file.name);
      setView('invalid');
    }
  };

  const handleSaveEnvelopeBatchScores = () => {
    const records: NilaiUjianRecord[] = [];
    const norm = scannedKelas.trim().toUpperCase();
    santriList
      .filter((s) => (s.kelas || '').trim().toUpperCase() === norm)
      .forEach((s) => {
        const raw = envelopeScores[s.id];
        if (raw === undefined || raw === '') return;
        const val = Math.max(0, Math.min(100, Number(raw)));
        if (isNaN(val)) return;
        records.push({
          idSantri: s.id,
          nama: s.nama,
          kelas: s.kelas,
          pelajaran: selectedMapel,
          nilai: val,
          semester: selectedSemester
        });
      });

    if (records.length === 0) {
      setStatusNotice('Isi minimal satu nilai santri terlebih dahulu.');
      window.setTimeout(() => setStatusNotice(null), 2600);
      return;
    }

    if (onSaveBatchNilai) {
      onSaveBatchNilai(records);
    } else if (onSaveNilai) {
      records.forEach((r) => onSaveNilai(r));
    }

    setStatusNotice(`Berhasil menyimpan ${records.length} nilai ${selectedMapel} (${scannedKelas}) ke Supabase!`);
    window.setTimeout(() => setStatusNotice(null), 3200);
  };

  const handleSaveSantriCardScores = async (scanNextAfterSave = false) => {
    if (!scannedSantri) return;
    const tahun = scannedSantri.tahunAjaranAktif || scannedSantri.tahunAjaran || '2026/2027';
    const targetCfg = getTargetForKelas(config, scannedSantri.kelas);
    const bacaRule = getBacaKitabRuleForKelas(config, scannedSantri.kelas);
    const isJayyid = cardMuhafadzohStatus === 'JAYYID';
    const mhfScore = isJayyid ? 100 : 40;
    const koreksianScore = cardKoreksianStatus === 'Tam' ? 90 : 50;

    // 1. Update ujian_muhafadzoh_records
    const existingMhf = (await loadMasterDataFromFirestore<MuhafadzohSemesterRecord[]>('ujian_muhafadzoh_records')) || [];
    const newMhf: MuhafadzohSemesterRecord = {
      id: `${scannedSantri.id}__${tahun}`,
      idSantri: scannedSantri.id,
      namaSantri: scannedSantri.nama,
      kelas: scannedSantri.kelas,
      tahunAjaran: tahun,
      hafalanGanjil: isJayyid ? targetCfg.targetGanjil : 0,
      hafalanGenap: isJayyid ? targetCfg.targetGenap : 0,
      statusGanjil: cardMuhafadzohStatus,
      statusGenap: cardMuhafadzohStatus,
      updatedAt: new Date().toISOString()
    };
    await saveMasterDataToFirestore('ujian_muhafadzoh_records', [
      newMhf,
      ...existingMhf.filter((r) => !(r.idSantri === scannedSantri.id && r.tahunAjaran === tahun))
    ]);

    // 2. Update ujian_baca_kitab_records
    const existingBk = (await loadMasterDataFromFirestore<BacaKitabRecord[]>('ujian_baca_kitab_records')) || [];
    const bkPredikat =
      cardBacaNilai >= 90
        ? 'Mumtaz (Fashih & Paham Tarkib)'
        : cardBacaNilai >= bacaRule.nilaiRataRataMinimal
        ? 'Jayyid (Memenuhi Standar)'
        : 'Di Bawah Rata-Rata (Wajib Takziran)';
    const newBk: BacaKitabRecord = {
      id: `${scannedSantri.id}__${tahun}`,
      idSantri: scannedSantri.id,
      namaSantri: scannedSantri.nama,
      kelas: scannedSantri.kelas,
      tahunAjaran: tahun,
      kitab: scannedSantri.kitabBaca || bacaRule.kitabStandar,
      nilai: cardBacaNilai,
      predikat: bkPredikat,
      tanggal: new Date().toISOString().slice(0, 10),
      updatedAt: new Date().toISOString()
    };
    await saveMasterDataToFirestore('ujian_baca_kitab_records', [
      newBk,
      ...existingBk.filter((r) => !(r.idSantri === scannedSantri.id && r.tahunAjaran === tahun))
    ]);

    // 3. Update ujian_koreksian_records
    const existingKor = (await loadMasterDataFromFirestore<KoreksianKitabRecord[]>('ujian_koreksian_records')) || [];
    const newKor: KoreksianKitabRecord = {
      id: `${scannedSantri.id}__${tahun}`,
      idSantri: scannedSantri.id,
      namaSantri: scannedSantri.nama,
      kelas: scannedSantri.kelas,
      tahunAjaran: tahun,
      kitab: scannedSantri.kitabKoreksian || 'Kitab Kurikulum Kelas',
      statusKoreksian: cardKoreksianStatus,
      nilaiAngka: koreksianScore,
      tanggal: new Date().toISOString().slice(0, 10),
      updatedAt: new Date().toISOString()
    };
    await saveMasterDataToFirestore('ujian_koreksian_records', [
      newKor,
      ...existingKor.filter((r) => !(r.idSantri === scannedSantri.id && r.tahunAjaran === tahun))
    ]);

    // 4. Sinkronkan ke profil Santri
    if (onUpdateSantriProfile) {
      onUpdateSantriProfile({
        ...scannedSantri,
        kategoriMhf: cardMuhafadzohStatus,
        nilaiMuhafadzoh: mhfScore,
        predikatMuhafadzoh: isJayyid ? 'Jayyid (Lulus)' : 'Rodi (Perlu Mengulang)',
        nilaiBacaKitab: cardBacaNilai,
        predikatBacaKitab: bkPredikat,
        nilaiKoreksianKitab: koreksianScore,
        predikatKoreksianKitab:
          cardKoreksianStatus === 'Tam' ? 'Tam (90 - Makna Komplit)' : 'Naqis Her (50 - Makna Kurang)',
        tanggalUjianKitab: new Date().toISOString().slice(0, 10)
      });
    }

    setStatusNotice(`Nilai Muhafadzoh (${cardMuhafadzohStatus}), Baca Kitab (${cardBacaNilai}), & Koreksian (${cardKoreksianStatus} ${koreksianScore}) untuk ${scannedSantri.nama} tersimpan ke Supabase!`);
    window.setTimeout(() => setStatusNotice(null), 3200);
    if (scanNextAfterSave) {
      setView('scan');
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[10005] bg-black/85 flex items-center justify-center p-2 sm:p-4 overflow-y-auto">
      <div className="w-full max-w-4xl bg-gradient-to-b from-[#072E21] to-[#031811] border border-emerald-400/35 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* HEADER MODAL */}
        <div className="px-5 py-4 bg-[#072E21] border-b border-emerald-400/25 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#02110C] border border-emerald-400/35 flex items-center justify-center text-emerald-300">
              <QrCode className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-black text-white">
                Pemindai QR Ujian (Kartu Santri &amp; Amplop Soal)
              </h3>
              <p className="text-xs text-emerald-200/80">
                Pindai QR Kartu Peserta (`SANTRI-...`) atau QR Belakang Amplop Soal (`AMPLOP|KELAS|MAPEL`).
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-xl bg-[#02110C] border border-emerald-400/25 text-emerald-200 hover:text-white flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
          {statusNotice && (
            <div className="px-4 py-2.5 rounded-xl bg-emerald-950 border border-emerald-400/50 text-emerald-200 text-xs font-bold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>{statusNotice}</span>
            </div>
          )}

          {/* STATE 1: TERKUNCI KARENA MODE UJIAN OFF */}
          {view === 'locked' && (
            <div className="p-6 sm:p-8 rounded-2xl bg-[#02110C] border border-rose-500/40 text-center space-y-4">
              <div className="w-16 h-16 rounded-2xl bg-rose-950/90 border border-rose-400/40 flex items-center justify-center mx-auto text-rose-300">
                <Lock className="w-8 h-8" />
              </div>
              <div className="space-y-1.5 max-w-lg mx-auto">
                <h4 className="text-lg font-black text-white">
                  Mode Ujian Tahunan Sedang Nonaktif (OFF)
                </h4>
                <p className="text-xs text-emerald-100/80 leading-relaxed">
                  Pemindai QR Kartu Ujian Santri dan QR Belakang Amplop Soal saat ini dikunci agar kartu peserta &amp; stiker QR amplop aman disimpan dan dipakai kembali pada tahun ajaran berikutnya.
                </p>
              </div>
              <div className="flex flex-wrap justify-center gap-2.5 pt-2">
                {onOpenOptionPanelExamMode && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenOptionPanelExamMode();
                    }}
                    className="btn-3d-gold px-4 py-2 rounded-xl text-xs font-black"
                  >
                    Buka Option Panel Admin (Aktifkan Mode Ujian)
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  className="btn-pill-dark-3d px-4 py-2 rounded-xl text-xs font-bold"
                >
                  Tutup
                </button>
              </div>
            </div>
          )}

          {/* STATE 2: SCANNER KAMERA & FILE QR */}
          {view === 'scan' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-start">
              <div className="bg-[#02110C] border border-emerald-400/25 rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between text-xs font-bold text-emerald-200">
                  <span className="flex items-center gap-1.5">
                    <Camera className="w-4 h-4 text-emerald-400" />
                    <span>Kamera Pemindai QR</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setRestartTick((t) => t + 1)}
                    className="text-[11px] text-emerald-300 hover:text-white flex items-center gap-1"
                  >
                    <RefreshCw className="w-3 h-3" />
                    <span>Muat Ulang</span>
                  </button>
                </div>

                <div className="relative rounded-xl overflow-hidden bg-black min-h-[260px] flex items-center justify-center border border-emerald-500/30">
                  <div id={CAMERA_ID} className="w-full" />
                  {cameraState === 'error' && (
                    <div className="p-4 text-center text-xs text-amber-200 space-y-2">
                      <AlertTriangle className="w-6 h-6 mx-auto text-amber-400" />
                      <p>{cameraError}</p>
                    </div>
                  )}
                </div>

                <div id={FILE_SCAN_ID} className="hidden" />
                <label className="w-full py-2.5 px-3 rounded-xl bg-[#072E21] hover:bg-[#0a3e2d] border border-emerald-400/30 text-emerald-100 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer">
                  <Upload className="w-4 h-4" />
                  <span>Unggah Foto QR dari Galeri</span>
                  <input type="file" accept="image/*" className="hidden" onChange={handleUploadQrImage} />
                </label>
              </div>

              <div className="bg-[#02110C] border border-emerald-400/25 rounded-2xl p-4 space-y-4">
                <div className="space-y-1">
                  <h4 className="text-sm font-black text-white">Panduan &amp; Input Kode Manual</h4>
                  <p className="text-xs text-emerald-200/80 leading-relaxed">
                    Arahkan kamera ke:
                  </p>
                  <ul className="text-xs text-emerald-100/90 space-y-1 list-disc pl-4">
                    <li>
                      <strong className="text-emerald-300">QR Belakang Amplop Soal</strong> (<code className="text-[11px]">AMPLOP|1 TSANAWIYAH|Nahwu</code>) — langsung membuka tabel input nilai mapel kelas terkait.
                    </li>
                    <li>
                      <strong className="text-emerald-300">QR Kartu Peserta Santri</strong> (<code className="text-[11px]">SANTRI-S-1001</code>) — langsung membuka penilaian Muhafadzoh (Jayyid/Rodi), Baca Kitab &amp; Koreksian.
                    </li>
                  </ul>
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (manualQrText.trim()) handleDecodedPayload(manualQrText.trim());
                  }}
                  className="space-y-2 pt-2 border-t border-emerald-400/15"
                >
                  <label className="block text-[11px] font-bold text-emerald-200">
                    Atau Tempel Kode QR Manual:
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={manualQrText}
                      onChange={(e) => setManualQrText(e.target.value)}
                      placeholder="Contoh: AMPLOP|1 TSANAWIYAH|Nahwu atau SANTRI-S-1001"
                      className="flex-1 px-3 py-2 rounded-xl bg-[#041D15] border border-emerald-400/35 text-white text-xs font-mono"
                    />
                    <button
                      type="submit"
                      className="btn-3d-gold px-4 py-2 rounded-xl text-xs font-black shrink-0"
                    >
                      Buka
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* STATE 3: QR TIDAK DIKENALI */}
          {view === 'invalid' && (
            <div className="p-6 rounded-2xl bg-[#02110C] border border-amber-500/40 text-center space-y-3">
              <AlertTriangle className="w-10 h-10 text-amber-400 mx-auto" />
              <h4 className="text-base font-black text-white">Kode QR Tidak Dikenali</h4>
              <p className="text-xs text-zinc-300 font-mono break-all">Terbaca: {lastRawQr || '-'}</p>
              <p className="text-xs text-emerald-200/80">
                Pastikan QR berasal dari <strong>Kartu Peserta Ujian (`SANTRI-...`)</strong> atau <strong>QR Amplop Soal (`AMPLOP|...`)</strong>.
              </p>
              <button
                type="button"
                onClick={() => setView('scan')}
                className="btn-3d-gold px-5 py-2 rounded-xl text-xs font-black"
              >
                Pindai Ulang
              </button>
            </div>
          )}

          {/* STATE 4: HASIL SCAN QR AMPLOP SOAL -> INPUT NILAI MAPEL KELAS LANGSUNG */}
          {view === 'envelope_grading' && (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-[#02110C] border border-emerald-400/30 flex flex-col md:flex-row justify-between items-start md:items-center gap-3">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-400 block">
                    Amplop Soal Terdeteksi
                  </span>
                  <h4 className="text-base font-black text-white">
                    Input Nilai Ujian Semester — Kelas {scannedKelas}
                  </h4>
                  <p className="text-xs text-emerald-200/80">
                    Otomatis dicocokkan dengan Jadwal Ujian kelas ini. Pilih atau ubah mata pelajaran di bawah jika mengoreksi mapel lain.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {onOpenAdminNilaiMatrix && (
                    <button
                      type="button"
                      onClick={() => {
                        onOpenAdminNilaiMatrix(scannedKelas, selectedMapel);
                        onClose();
                      }}
                      className="btn-luxury-teal px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>Buka Leger Lengkap</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setView('scan')}
                    className="btn-pill-dark-3d px-3 py-2 rounded-xl text-xs font-bold"
                  >
                    Scan Lagi
                  </button>
                </div>
              </div>

              {/* PEMILIH MATA PELAJARAN & SEMESTER */}
              <div className="p-4 rounded-2xl bg-[#02110C] border border-emerald-400/25 grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-emerald-200 mb-1">
                    Mata Pelajaran Aktif (Dari Jadwal Ujian):
                  </label>
                  <select
                    value={selectedMapel}
                    onChange={(e) => setSelectedMapel(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[#041D15] border border-emerald-400/40 text-amber-300 text-xs font-black"
                  >
                    {availableSubjectsForScannedClass.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-emerald-200 mb-1">Semester:</label>
                  <select
                    value={selectedSemester}
                    onChange={(e) => setSelectedSemester(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[#041D15] border border-emerald-400/35 text-white text-xs font-bold"
                  >
                    <option value="Semester 1">Semester 1 (Ganjil)</option>
                    <option value="Semester 2">Semester 2 (Genap)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-emerald-200 mb-1">Cari Santri:</label>
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={envelopeSearch}
                      onChange={(e) => setEnvelopeSearch(e.target.value)}
                      placeholder="Nama / NIS..."
                      className="w-full pl-8 pr-3 py-2 rounded-xl bg-[#041D15] border border-emerald-400/35 text-white text-xs"
                    />
                  </div>
                </div>
              </div>

              {/* TABEL CEPAT INPUT NILAI MAPEL */}
              <div className="rounded-2xl border border-emerald-400/25 overflow-hidden bg-[#02110C]">
                <div className="max-h-[42vh] overflow-y-auto">
                  <table className="w-full text-xs text-left border-separate border-spacing-0">
                    <thead className="sticky top-0 bg-[#072E21] z-10">
                      <tr>
                        <th className="p-3 w-12 text-center border-b border-emerald-400/25">No</th>
                        <th className="p-3 border-b border-emerald-400/25">Nama &amp; NIS Santri</th>
                        <th className="p-3 text-center border-b border-emerald-400/25 w-36 bg-emerald-950/60 text-amber-300">
                          Nilai: {selectedMapel}
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {classSantriList.length === 0 ? (
                        <tr>
                          <td colSpan={3} className="p-6 text-center text-zinc-400">
                            Tidak ada santri ditemukan di kelas {scannedKelas}.
                          </td>
                        </tr>
                      ) : (
                        classSantriList.map((s, idx) => (
                          <tr key={s.id} className="border-b border-white/5 hover:bg-white/[0.03]">
                            <td className="p-3 text-center font-mono tabular-nums text-emerald-300 font-bold">
                              {idx + 1}
                            </td>
                            <td className="p-3">
                              <div className="flex items-center gap-3 min-w-0">
                                <SantriAvatarBadge santri={s} />
                                <div className="min-w-0">
                                  <div className="font-bold text-white truncate">{s.nama}</div>
                                  <div className="text-[10px] font-mono text-zinc-400">{s.id}</div>
                                </div>
                              </div>
                            </td>
                            <td className="p-2.5 text-center bg-emerald-950/20">
                              <input
                                type="number"
                                min={0}
                                max={100}
                                value={envelopeScores[s.id] ?? ''}
                                placeholder="0-100"
                                onChange={(e) => {
                                  const raw = e.target.value;
                                  const bounded =
                                    raw === '' ? '' : String(Math.max(0, Math.min(100, Number(raw) || 0)));
                                  setEnvelopeScores((prev) => ({ ...prev, [s.id]: bounded }));
                                }}
                                className="w-24 px-2 py-1.5 rounded-lg bg-[#041D15] border border-amber-400/50 text-center font-mono tabular-nums font-black text-white text-sm focus:outline-none focus:border-amber-300"
                              />
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={handleSaveEnvelopeBatchScores}
                  className="btn-3d-gold px-5 py-2.5 rounded-xl text-xs font-black flex items-center gap-2"
                >
                  <Save className="w-4 h-4" />
                  <span>Simpan Nilai {selectedMapel} ke Supabase</span>
                </button>
              </div>
            </div>
          )}

          {/* STATE 5: HASIL SCAN QR KARTU PESERTA SANTRI */}
          {view === 'santri_card_grading' && scannedSantri && (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-[#02110C] border border-emerald-400/30 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <SantriAvatarBadge santri={scannedSantri} />
                  <div className="min-w-0">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-400 block">
                      Kartu Peserta Ujian Terdeteksi
                    </span>
                    <h4 className="text-lg font-black text-white truncate">{scannedSantri.nama}</h4>
                    <p className="text-xs font-mono text-emerald-200">
                      NIS / No. Peserta: {scannedSantri.id} · Kelas {scannedSantri.kelas}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setView('scan')}
                  className="btn-pill-dark-3d px-3 py-2 rounded-xl text-xs font-bold"
                >
                  Scan Kartu Lain
                </button>
              </div>

              {/* TAB CEPAT UJIAN LISAN / PRAKTIK */}
              <div className="grid grid-cols-3 gap-2 p-1.5 rounded-2xl bg-[#02110C] border border-emerald-400/25">
                <button
                  type="button"
                  onClick={() => setActiveOralTab('muhafadzoh')}
                  className={`py-2 px-2 rounded-xl text-xs font-extrabold transition cursor-pointer ${
                    activeOralTab === 'muhafadzoh'
                      ? 'bg-emerald-700 text-white shadow'
                      : 'text-emerald-200/80 hover:text-white'
                  }`}
                >
                  Muhafadzoh
                </button>
                <button
                  type="button"
                  onClick={() => setActiveOralTab('baca')}
                  className={`py-2 px-2 rounded-xl text-xs font-extrabold transition cursor-pointer ${
                    activeOralTab === 'baca'
                      ? 'bg-emerald-700 text-white shadow'
                      : 'text-emerald-200/80 hover:text-white'
                  }`}
                >
                  Baca Kitab
                </button>
                <button
                  type="button"
                  onClick={() => setActiveOralTab('koreksian')}
                  className={`py-2 px-2 rounded-xl text-xs font-extrabold transition cursor-pointer ${
                    activeOralTab === 'koreksian'
                      ? 'bg-emerald-700 text-white shadow'
                      : 'text-emerald-200/80 hover:text-white'
                  }`}
                >
                  Koreksian Kitab
                </button>
              </div>

              {/* TAB 1: PENILAIAN CEPAT MUHAFADZOH 2 TOMBOL (JAYYID / RODI) */}
              {activeOralTab === 'muhafadzoh' && (
                <div className="p-4 rounded-2xl bg-[#02110C] border border-emerald-400/25 space-y-3">
                  <div className="flex items-center gap-2 text-xs font-black text-emerald-200 uppercase">
                    <Award className="w-4 h-4 text-amber-400" />
                    <span>Ujian Muhafadzoh (2 Tombol Cepat)</span>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setCardMuhafadzohStatus('JAYYID')}
                      className={`py-3.5 px-4 rounded-xl text-xs font-black flex items-center justify-center gap-2 border cursor-pointer transition ${
                        cardMuhafadzohStatus === 'JAYYID'
                          ? 'bg-emerald-700 border-emerald-300 text-white shadow-lg'
                          : 'bg-[#041D15] border-emerald-400/25 text-emerald-200 hover:bg-[#072E21]'
                      }`}
                    >
                      <ThumbsUp className="w-4 h-4" />
                      <span>JAYYID (Baik · 100 / Lulus)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setCardMuhafadzohStatus('RODI')}
                      className={`py-3.5 px-4 rounded-xl text-xs font-black flex items-center justify-center gap-2 border cursor-pointer transition ${
                        cardMuhafadzohStatus === 'RODI'
                          ? 'bg-rose-800 border-rose-300 text-white shadow-lg'
                          : 'bg-[#041D15] border-rose-400/25 text-rose-200 hover:bg-rose-950/60'
                      }`}
                    >
                      <ThumbsDown className="w-4 h-4" />
                      <span>RODI (Kurang · 40 / Mengulang)</span>
                    </button>
                  </div>
                </div>
              )}

              {/* TAB 2: PENILAIAN BACA KITAB */}
              {activeOralTab === 'baca' && (
                <div className="p-4 rounded-2xl bg-[#02110C] border border-emerald-400/25 space-y-2.5">
                  <label className="block text-xs font-black text-emerald-200 uppercase">
                    Nilai Ujian Baca Kitab (0 - 100)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={cardBacaNilai}
                    onChange={(e) => setCardBacaNilai(Math.max(0, Math.min(100, Number(e.target.value) || 0)))}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#041D15] border border-emerald-400/40 text-white font-mono font-black text-lg"
                  />
                </div>
              )}

              {/* TAB 3: KOREKSIAN KITAB TAM 90 / NAQIS HER 50 */}
              {activeOralTab === 'koreksian' && (
                <div className="p-4 rounded-2xl bg-[#02110C] border border-emerald-400/25 space-y-2.5">
                  <label className="block text-xs font-black text-emerald-200 uppercase">
                    Status Koreksian Kitab (Tam 90 / Naqis Her 50)
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setCardKoreksianStatus('Tam')}
                      className={`py-3.5 px-4 rounded-xl text-xs font-black border cursor-pointer ${
                        cardKoreksianStatus === 'Tam'
                          ? 'bg-emerald-700 border-emerald-300 text-white shadow-lg'
                          : 'bg-[#041D15] border-emerald-400/25 text-emerald-200'
                      }`}
                    >
                      TAM (90 — Makna Komplit)
                    </button>
                    <button
                      type="button"
                      onClick={() => setCardKoreksianStatus('Naqish')}
                      className={`py-3.5 px-4 rounded-xl text-xs font-black border cursor-pointer ${
                        cardKoreksianStatus === 'Naqish'
                          ? 'bg-rose-800 border-rose-300 text-white shadow-lg'
                          : 'bg-[#041D15] border-amber-400/25 text-amber-200'
                      }`}
                    >
                      NAQIS HER (50 — Wajib Perbaikan)
                    </button>
                  </div>
                </div>
              )}

              <div className="flex flex-wrap justify-end gap-2">
                <button
                  type="button"
                  onClick={() => void handleSaveSantriCardScores(false)}
                  className="btn-pill-dark-3d px-5 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  <span>Simpan</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleSaveSantriCardScores(true)}
                  className="btn-3d-gold px-6 py-2.5 rounded-xl text-xs font-black flex items-center gap-2 cursor-pointer"
                >
                  <QrCode className="w-4 h-4" />
                  <span>Simpan &amp; Scan Berikutnya</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
