import React, { useMemo, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Printer, X, GraduationCap, Users, FileCheck2 } from 'lucide-react';
import {
  AppSettings,
  KurikulumKitabRecord,
  Santri,
  UjianExamGlobalConfig
} from '../types';
import {
  KELAS_MADRASAH_LIST,
  OFFICIAL_LOGO_KARTU_UJIAN,
  OFFICIAL_TTD_PENGASUH,
  TATA_TERTIB_UJIAN_14,
  encodeSantriExamQrPayload,
  formatTanggalIndoSingkat,
  getJadwalUjianForKelas
} from '../lib/ujianExamHelpers';

interface KartuPesertaUjianPrintModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialKelas?: string;
  santriList: Santri[];
  config: UjianExamGlobalConfig;
  kurikulumList: KurikulumKitabRecord[];
  settings: AppSettings;
  onUpdateConfig?: (next: UjianExamGlobalConfig) => void;
}

export const KartuPesertaUjianPrintModal: React.FC<KartuPesertaUjianPrintModalProps> = ({
  isOpen,
  onClose,
  initialKelas = '1 TSANAWIYAH',
  santriList,
  config,
  kurikulumList,
  settings,
  onUpdateConfig
}) => {
  const [selectedKelas, setSelectedKelas] = useState<string>(initialKelas);
  const [selectedSantriId, setSelectedSantriId] = useState<string>('ALL');
  const [tahunPelajaran, setTahunPelajaran] = useState<string>(
    config.tahunPelajaranUjian || settings.tahun_pelajaran_ujian || settings.tahun_ajaran || '2026/2027 (1447/1448 H)'
  );
  const [pengasuhNama, setPengasuhNama] = useState<string>(
    config.pengasuhKartuUjianNama || 'Romo KH. M. Saifuddin Amirin'
  );
  const [pengasuhJabatan, setPengasuhJabatan] = useState<string>(
    config.pengasuhKartuUjianJabatan || "Mudirul Ma'had / Pengasuh"
  );

  const logoSrc = OFFICIAL_LOGO_KARTU_UJIAN;

  const classSantris = useMemo(() => {
    const target = selectedKelas.trim().toUpperCase();
    return santriList.filter((s) => (s.kelas || '').trim().toUpperCase() === target);
  }, [santriList, selectedKelas]);

  const cardsToPrint = useMemo(() => {
    if (selectedSantriId === 'ALL') return classSantris;
    const single = classSantris.find((s) => s.id === selectedSantriId);
    return single ? [single] : classSantris;
  }, [classSantris, selectedSantriId]);

  const classSchedule = useMemo(
    () => getJadwalUjianForKelas(config, selectedKelas, kurikulumList),
    [config, selectedKelas, kurikulumList]
  );

  if (!isOpen) return null;

  const handlePrint = () => {
    if (onUpdateConfig) {
      onUpdateConfig({
        ...config,
        tahunPelajaranUjian: tahunPelajaran,
        pengasuhKartuUjianNama: pengasuhNama,
        pengasuhKartuUjianJabatan: pengasuhJabatan
      });
    }
    if (typeof window === 'undefined' || typeof document === 'undefined') return;
    document.body.classList.add('kartu-ujian-printing-mode');
    const cleanup = () => {
      document.body.classList.remove('kartu-ujian-printing-mode');
      window.removeEventListener('afterprint', cleanup);
    };
    window.addEventListener('afterprint', cleanup);
    window.setTimeout(() => {
      window.print();
      window.setTimeout(cleanup, 1200);
    }, 80);
  };

  return (
    <div className="fixed inset-0 z-[10004] bg-black/85 flex items-center justify-center p-2 sm:p-4 overflow-y-auto">
      <div className="w-full max-w-6xl bg-[#041D15] border border-emerald-400/35 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[94vh]">
        {/* TOOLBAR KONTROL NON-PRINT */}
        <div className="no-print px-4 sm:px-6 py-4 bg-[#072E21] border-b border-emerald-400/25 flex flex-col gap-3 shrink-0">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#02110C] border border-emerald-400/35 flex items-center justify-center text-emerald-300">
                <FileCheck2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base sm:text-lg font-black text-white">
                  Cetak Kartu Peserta Ujian (Format 2 Sisi Resmi)
                </h3>
                <p className="text-xs text-emerald-200/80">
                  Sisi kiri biodata tanpa foto + QR Santri (`SANTRI-[ID]`) &amp; TTD Mudirul Ma&apos;had; sisi kanan 14 poin tata tertib + jadwal ujian kelas.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handlePrint}
                disabled={cardsToPrint.length === 0}
                className="btn-3d-gold px-4 py-2 rounded-xl text-xs font-black flex items-center gap-2 disabled:opacity-50"
              >
                <Printer className="w-4 h-4" />
                <span>Cetak / Simpan PDF ({cardsToPrint.length} Kartu)</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                className="w-9 h-9 rounded-xl bg-[#02110C] border border-emerald-400/25 text-emerald-200 hover:text-white flex items-center justify-center"
                title="Tutup"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* FILTER & PENGATURAN CEPAT KARTU */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 pt-1">
            <div>
              <label className="block text-[10px] font-bold text-emerald-200 mb-1 flex items-center gap-1">
                <GraduationCap className="w-3 h-3" />
                <span>Pilih Kelas:</span>
              </label>
              <select
                value={selectedKelas}
                onChange={(e) => {
                  setSelectedKelas(e.target.value);
                  setSelectedSantriId('ALL');
                }}
                className="w-full px-2.5 py-1.5 rounded-xl bg-[#02110C] border border-emerald-400/35 text-white text-xs font-bold"
              >
                {KELAS_MADRASAH_LIST.map((k) => (
                  <option key={k} value={k}>
                    {k}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-bold text-emerald-200 mb-1 flex items-center gap-1">
                <Users className="w-3 h-3" />
                <span>Santri Dicetak:</span>
              </label>
              <select
                value={selectedSantriId}
                onChange={(e) => setSelectedSantriId(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-xl bg-[#02110C] border border-emerald-400/35 text-white text-xs font-bold"
              >
                <option value="ALL">Semua Santri Kelas Ini ({classSantris.length})</option>
                {classSantris.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.nama} ({s.id})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-bold text-emerald-200 mb-1">
                Tahun Pelajaran (Editable):
              </label>
              <input
                type="text"
                value={tahunPelajaran}
                onChange={(e) => setTahunPelajaran(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-xl bg-[#02110C] border border-emerald-400/35 text-white text-xs font-semibold"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold text-emerald-200 mb-1">
                Jabatan Penandatangan:
              </label>
              <input
                type="text"
                value={pengasuhJabatan}
                onChange={(e) => setPengasuhJabatan(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-xl bg-[#02110C] border border-emerald-400/35 text-white text-xs font-semibold"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold text-emerald-200 mb-1">
                Nama Pengasuh:
              </label>
              <input
                type="text"
                value={pengasuhNama}
                onChange={(e) => setPengasuhNama(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-xl bg-[#02110C] border border-emerald-400/35 text-white text-xs font-semibold"
              />
            </div>
          </div>
        </div>

        {/* AREA PRATINJAU KERTAS PUTIH A4 (#kartu-ujian-print-sheet) */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-6 bg-zinc-200">
          <div id="kartu-ujian-print-sheet" className="mx-auto max-w-[210mm] space-y-5 text-black">
            {cardsToPrint.length === 0 ? (
              <div className="bg-white border-2 border-dashed border-zinc-400 rounded-xl p-10 text-center text-zinc-700 text-sm font-semibold">
                Belum ada santri terdaftar di kelas {selectedKelas}.
              </div>
            ) : (
              cardsToPrint.map((santri) => {
                const ttlDisplay =
                  santri.ttl ||
                  [santri.tempatLahir, santri.tanggalLahir].filter(Boolean).join(', ') ||
                  santri.alamat ||
                  '-';
                const nomorPeserta = santri.nomorPesertaUjian || santri.id;
                const qrValue = encodeSantriExamQrPayload(santri.id);

                return (
                  <div
                    key={santri.id}
                    className="kartu-ujian-card bg-white border-[2px] border-black shadow-md break-inside-avoid grid grid-cols-1 md:grid-cols-2"
                  >
                    {/* SISI KIRI / DEPAN: KARTU PESERTA UJIAN (TANPA FOTO) */}
                    <div className="p-4 border-b-[2px] md:border-b-0 md:border-r-[2px] border-dashed border-black flex flex-col justify-between gap-3">
                      <div>
                        {/* KOP RESMI (1 LOGO DI POJOK KIRI ATAS) */}
                        <div className="flex items-center gap-3 border-b-[2px] border-black pb-2.5">
                          <img
                            src={logoSrc}
                            alt="Logo Pondok Pesantren Salaf Al Maliki"
                            className="w-14 h-14 object-contain shrink-0"
                            style={{ mixBlendMode: 'multiply' }}
                          />
                          <div className="flex-1 text-center leading-tight">
                            <div className="text-[11.5px] font-black tracking-wider uppercase text-black">
                              KARTU PESERTA UJIAN
                            </div>
                            <div className="text-[10.5px] font-extrabold uppercase text-black mt-0.5">
                              PONDOK PESANTREN SALAF AL MALIKI
                            </div>
                            <div className="text-[9.5px] font-semibold text-zinc-800 uppercase">
                              {settings.nama_madrasah || 'Madrasah Diniyah Salafiyah Al Maliki'}
                            </div>
                            <div className="text-[9px] font-bold text-black mt-0.5">
                              Tahun Pelajaran: {tahunPelajaran}
                            </div>
                          </div>
                        </div>

                        {/* BIODATA SANTRI (TANPA KOTAK FOTO) */}
                        <div className="mt-3 border border-black rounded p-2.5 bg-zinc-50/60">
                          <table className="w-full text-[11px] border-collapse">
                            <tbody>
                              <tr>
                                <td className="py-1 font-bold w-28 align-top text-black">Nama</td>
                                <td className="py-1 w-3 align-top text-black">:</td>
                                <td className="py-1 font-black uppercase text-black">{santri.nama}</td>
                              </tr>
                              <tr>
                                <td className="py-1 font-bold align-top text-black">Nomor Peserta</td>
                                <td className="py-1 align-top text-black">:</td>
                                <td className="py-1 font-mono font-bold text-black">{nomorPeserta}</td>
                              </tr>
                              <tr>
                                <td className="py-1 font-bold align-top text-black">Tempat / Tgl Lahir</td>
                                <td className="py-1 align-top text-black">:</td>
                                <td className="py-1 text-black">{ttlDisplay}</td>
                              </tr>
                              <tr>
                                <td className="py-1 font-bold align-top text-black">Kelas</td>
                                <td className="py-1 align-top text-black">:</td>
                                <td className="py-1 font-black uppercase text-black">{santri.kelas}</td>
                              </tr>
                            </tbody>
                          </table>
                        </div>

                        <div className="mt-2.5 text-[9.5px] text-zinc-700 leading-snug border-l-2 border-black pl-2">
                          Kartu ini wajib dibawa setiap mengikuti ujian tulis maupun ujian lisan/praktik. Scan QR di bawah oleh penguji untuk pencatatan nilai ujian.
                        </div>
                      </div>

                      {/* BAGIAN BAWAH KIRI: QR SANTRI + TANDA TANGAN MUDIRUL MA'HAD */}
                      <div className="pt-2 border-t border-zinc-400 flex items-end justify-between gap-3">
                        <div className="flex flex-col items-center">
                          <div className="p-1 bg-white border border-black">
                            <QRCodeSVG value={qrValue} size={74} level="M" includeMargin={false} />
                          </div>
                          <span className="text-[8.5px] font-mono font-bold mt-1 text-black">
                            {qrValue}
                          </span>
                        </div>

                        <div className="text-center text-[10px] leading-tight min-w-[165px] relative">
                          <div className="font-semibold text-black">{pengasuhJabatan}</div>
                          <div className="h-14 flex items-center justify-center my-0.5">
                            <img
                              src={OFFICIAL_TTD_PENGASUH}
                              alt={`Tanda Tangan ${pengasuhNama}`}
                              style={{ mixBlendMode: 'multiply' }}
                              className="max-h-14 max-w-[148px] object-contain mx-auto"
                            />
                          </div>
                          <div className="font-black underline text-black">{pengasuhNama}</div>
                          <div className="text-[9px] text-zinc-700">(Pengasuh)</div>
                        </div>
                      </div>
                    </div>

                    {/* SISI KANAN / BELAKANG: 14 TATA TERTIB + JADWAL UJIAN KELAS */}
                    <div className="p-4 flex flex-col justify-between gap-2.5">
                      <div>
                        <div className="text-center border-b border-black pb-1 mb-1.5">
                          <div className="text-[10.5px] font-black uppercase tracking-wide text-black">
                            TATA TERTIB PESERTA UJIAN
                          </div>
                        </div>

                        <ol className="list-decimal pl-4 space-y-0.5 text-[8.2px] leading-[1.28] text-black">
                          {TATA_TERTIB_UJIAN_14.map((poin, idx) => (
                            <li key={idx}>{poin}</li>
                          ))}
                        </ol>
                      </div>

                      {/* TABEL JADWAL UJIAN TULIS (SENIN - SABTU) */}
                      <div className="space-y-1.5">
                        <div className="text-[9.5px] font-black uppercase text-black border-b border-black pb-0.5">
                          JADWAL UJIAN TULIS — KELAS {classSchedule.kelas}
                        </div>
                        <table className="w-full text-[8.5px] border-collapse border border-black">
                          <thead>
                            <tr className="bg-zinc-200">
                              <th className="border border-black px-1 py-0.5 text-left font-black text-black">Hari</th>
                              <th className="border border-black px-1 py-0.5 text-left font-black text-black">Jam Ke-1</th>
                              <th className="border border-black px-1 py-0.5 text-left font-black text-black">Jam Ke-2</th>
                            </tr>
                          </thead>
                          <tbody>
                            {classSchedule.jadwalTulis.map((row) => (
                              <tr key={row.hari}>
                                <td className="border border-black px-1 py-0.5 font-bold text-black whitespace-nowrap">
                                  {row.hari}
                                </td>
                                <td className="border border-black px-1 py-0.5 text-black">
                                  <span className="font-mono text-[7.5px] block text-zinc-700">{row.jam1Waktu}</span>
                                  <span className="font-bold">{row.jam1Mapel}</span>
                                </td>
                                <td className="border border-black px-1 py-0.5 text-black">
                                  <span className="font-mono text-[7.5px] block text-zinc-700">{row.jam2Waktu}</span>
                                  <span className="font-bold">{row.jam2Mapel}</span>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>

                        {/* KOTAK TANGGAL UJIAN MUHAFADZOH, KOREKSIAN, BACA KITAB */}
                        <div className="border border-black bg-zinc-100 p-1.5 text-[8.5px] grid grid-cols-3 gap-1.5">
                          <div>
                            <div className="font-bold text-zinc-700 uppercase text-[7.5px]">Ujian Muhafadzoh</div>
                            <div className="font-black text-black tabular-nums">
                              {formatTanggalIndoSingkat(classSchedule.tanggalMuhafadzoh)}
                            </div>
                          </div>
                          <div>
                            <div className="font-bold text-zinc-700 uppercase text-[7.5px]">Koreksian Kitab</div>
                            <div className="font-black text-black tabular-nums">
                              {formatTanggalIndoSingkat(classSchedule.tanggalKoreksian)}
                            </div>
                          </div>
                          <div>
                            <div className="font-bold text-zinc-700 uppercase text-[7.5px]">Ujian Baca Kitab</div>
                            <div className="font-black text-black tabular-nums">
                              {formatTanggalIndoSingkat(classSchedule.tanggalBacaKitab)}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
