import { AbsensiGuruRecord, AbsensiSantriRecord } from '../types';

export type AttendanceExportTarget = 'santri' | 'guru';
export type AttendanceExportScope = 'all' | 'filtered';

export interface AttendanceWordExportSummary {
  totalLog: number;
  hadir: number;
  izin: number;
  sakit: number;
  alpha: number;
  terlambat?: number;
}

export interface IndividualRekapSummaryRow {
  nama: string;
  identitas: string; // NIS untuk santri, Mapel untuk ustadz
  kelas: string;
  hadir: number;
  izin: number;
  sakit: number; // atau terlambat untuk ustadz
  alpha: number;
  persentase: number;
  keterangan: string;
}

export interface ExportAttendanceWordParams {
  targetType: AttendanceExportTarget;
  scope: AttendanceExportScope;
  periodeLabel: string;
  kelasLabel: string;
  records: (AbsensiSantriRecord | AbsensiGuruRecord)[];
  individualSummaries?: IndividualRekapSummaryRow[];
  summary: AttendanceWordExportSummary;
}

export interface ExportAttendanceWordResult {
  success: boolean;
  fileName: string;
  exportedCount: number;
}

function escapeHtml(raw: unknown): string {
  return String(raw ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function computeAttendanceSummary(
  targetType: AttendanceExportTarget,
  records: (AbsensiSantriRecord | AbsensiGuruRecord)[]
): AttendanceWordExportSummary {
  let hadir = 0;
  let izin = 0;
  let sakit = 0;
  let alpha = 0;
  let terlambat = 0;

  (Array.isArray(records) ? records : []).forEach((rec) => {
    if (!rec || typeof rec !== 'object') return;
    const st = String((rec as any).status || '').trim();
    if (st === 'Hadir') {
      hadir++;
    } else if (st === 'Terlambat') {
      terlambat++;
      if (targetType === 'guru') {
        hadir++; // Ustadz terlambat tetap dihitung dalam kategori Hadir, dengan catatan terlambat
      }
    } else if (st === 'Izin') {
      izin++;
    } else if (st === 'Sakit') {
      sakit++;
    } else if (st === 'Alpha') {
      alpha++;
    }
  });

  return {
    totalLog: records.length,
    hadir,
    izin,
    sakit,
    alpha,
    terlambat,
  };
}

export function formatIndonesianDateTimeNow(): string {
  try {
    return new Intl.DateTimeFormat('id-ID', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date()) + ' WIB';
  } catch {
    return new Date().toISOString().split('T')[0];
  }
}

export function formatIndonesianDateOnly(): string {
  try {
    return new Intl.DateTimeFormat('id-ID', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    }).format(new Date());
  } catch {
    return new Date().toISOString().split('T')[0];
  }
}

export function buildAttendanceWordHtml(params: ExportAttendanceWordParams): string {
  const { targetType, scope, periodeLabel, kelasLabel, records, individualSummaries = [], summary } = params;
  const isSantri = targetType === 'santri';
  const judulLaporan = isSantri
    ? 'LAPORAN REKAPITULASI & LOG ABSENSI SANTRI'
    : 'LAPORAN REKAPITULASI & LOG ABSENSI USTADZ / USTADZAH';
  const scopeLabel =
    scope === 'all' ? 'Seluruh Rekapan & Log Tersimpan' : 'Berdasarkan Filter Tanggal / Kelas';
  const printedAt = formatIndonesianDateTimeNow();
  const printedDate = formatIndonesianDateOnly();

  const detailTableHeaders = isSantri
    ? `
      <tr>
        <th style="width:32px;text-align:center;">NO</th>
        <th style="width:82px;text-align:center;">TANGGAL</th>
        <th style="width:76px;text-align:center;">NIS</th>
        <th>NAMA SANTRI</th>
        <th style="width:105px;">KELAS / ANGKATAN</th>
        <th style="width:76px;text-align:center;">STATUS</th>
        <th>KETERANGAN / SUMBER</th>
      </tr>
    `
    : `
      <tr>
        <th style="width:32px;text-align:center;">NO</th>
        <th style="width:82px;text-align:center;">TANGGAL</th>
        <th style="width:80px;">HARI / JAM</th>
        <th>NAMA USTADZ / USTADZAH</th>
        <th style="width:115px;">MATA PELAJARAN</th>
        <th style="width:95px;">KELAS</th>
        <th style="width:76px;text-align:center;">STATUS</th>
        <th>CATATAN MATERI</th>
      </tr>
    `;

  const detailTableRows = records
    .map((rec, idx) => {
      if (isSantri) {
        const s = rec as AbsensiSantriRecord;
        return `
          <tr>
            <td style="text-align:center;">${idx + 1}</td>
            <td style="text-align:center;font-family:monospace;">${escapeHtml(s.tanggal || '-')}</td>
            <td style="text-align:center;font-family:monospace;">${escapeHtml(s.idSantri || '-')}</td>
            <td style="font-weight:bold;">${escapeHtml(s.nama || '-')}</td>
            <td>${escapeHtml(s.kelas || '-')}</td>
            <td style="text-align:center;font-weight:bold;">${escapeHtml(s.status || '-')}</td>
            <td>${escapeHtml(s.keterangan || s.sumber || '-')}</td>
          </tr>
        `;
      } else {
        const g = rec as AbsensiGuruRecord;
        const namaDisplay = g.ustadzAktualNama || g.nama || '-';
        const penggantiNote =
          g.tipeAbsensi === 'Pengganti' || g.ustadzPengganti
            ? ` (Pengganti dari ${g.ustadzTerjadwalNama || g.nama})`
            : '';
        const waktuDisplay = `${g.hari || '-'} ${g.jamKe ? `(Jam ${g.jamKe})` : ''}`.trim();
        return `
          <tr>
            <td style="text-align:center;">${idx + 1}</td>
            <td style="text-align:center;font-family:monospace;">${escapeHtml(g.tanggal || '-')}</td>
            <td>${escapeHtml(waktuDisplay)}</td>
            <td style="font-weight:bold;">${escapeHtml(namaDisplay)}${escapeHtml(penggantiNote)}</td>
            <td>${escapeHtml(g.mapel || '-')}</td>
            <td>${escapeHtml(g.kelas || '-')}</td>
            <td style="text-align:center;font-weight:bold;">${escapeHtml(g.status || '-')}</td>
            <td>${escapeHtml(g.catatan || g.alasanPenggantian || '-')}</td>
          </tr>
        `;
      }
    })
    .join('');

  const individualSummarySection =
    individualSummaries.length > 0
      ? `
        <h4 style="margin:14px 0 6px 0;font-size:11pt;color:#000;text-transform:uppercase;">
          II. Ringkasan Rekapitulasi Per ${isSantri ? 'Santri' : 'Ustadz / Ustadzah'}
        </h4>
        <table class="data-table">
          <thead>
            <tr>
              <th style="width:32px;text-align:center;">NO</th>
              <th>NAMA LENGKAP</th>
              <th style="width:105px;">${isSantri ? 'NIS' : 'MATA PELAJARAN'}</th>
              <th style="width:100px;">KELAS</th>
              <th style="width:48px;text-align:center;">HADIR</th>
              <th style="width:44px;text-align:center;">IZIN</th>
              <th style="width:58px;text-align:center;">${isSantri ? 'SAKIT' : 'TELAT'}</th>
              <th style="width:48px;text-align:center;">ALPHA</th>
              <th style="width:52px;text-align:center;">%</th>
              <th style="width:95px;text-align:center;">EVALUASI</th>
            </tr>
          </thead>
          <tbody>
            ${individualSummaries
              .map(
                (row, i) => `
              <tr>
                <td style="text-align:center;">${i + 1}</td>
                <td style="font-weight:bold;">${escapeHtml(row.nama)}</td>
                <td>${escapeHtml(row.identitas)}</td>
                <td>${escapeHtml(row.kelas)}</td>
                <td style="text-align:center;">${row.hadir}</td>
                <td style="text-align:center;">${row.izin}</td>
                <td style="text-align:center;">${row.sakit}</td>
                <td style="text-align:center;">${row.alpha}</td>
                <td style="text-align:center;font-weight:bold;">${row.persentase}%</td>
                <td style="text-align:center;">${escapeHtml(row.keterangan)}</td>
              </tr>
            `
              )
              .join('')}
          </tbody>
        </table>
      `
      : '';

  const logSectionNumber = individualSummaries.length > 0 ? 'III' : 'II';

  return `
    <html xmlns:o="urn:schemas-microsoft-com:office:office"
          xmlns:w="urn:schemas-microsoft-com:office:word"
          xmlns="http://www.w3.org/TR/REC-html40">
    <head>
      <meta charset="utf-8" />
      <title>${escapeHtml(judulLaporan)}</title>
      <style>
        @page {
          size: A4 portrait;
          margin: 1.5cm 1.5cm 1.5cm 1.5cm;
        }
        body {
          font-family: "Times New Roman", Times, serif;
          font-size: 10.5pt;
          color: #000000;
          line-height: 1.35;
        }
        .kop-surat {
          text-align: center;
          border-bottom: 3px double #000000;
          padding-bottom: 10px;
          margin-bottom: 14px;
        }
        .kop-surat h1 {
          margin: 0;
          font-size: 14pt;
          font-weight: bold;
          letter-spacing: 0.5px;
          text-transform: uppercase;
        }
        .kop-surat h2 {
          margin: 2px 0 0 0;
          font-size: 12.5pt;
          font-weight: bold;
          text-transform: uppercase;
        }
        .kop-surat p {
          margin: 4px 0 0 0;
          font-size: 9.5pt;
          font-style: italic;
        }
        .doc-title {
          text-align: center;
          margin: 10px 0 12px 0;
        }
        .doc-title h3 {
          margin: 0;
          font-size: 12pt;
          font-weight: bold;
          text-decoration: underline;
          text-transform: uppercase;
        }
        .meta-table {
          width: 100%;
          border-collapse: collapse;
          margin-bottom: 12px;
          font-size: 10pt;
        }
        .meta-table td {
          padding: 2px 4px;
          border: none;
          vertical-align: top;
        }
        .summary-table {
          width: 100%;
          border-collapse: collapse;
          margin-bottom: 14px;
          font-size: 10pt;
        }
        .summary-table th, .summary-table td {
          border: 1px solid #000000;
          padding: 6px 8px;
          text-align: center;
        }
        .summary-table th {
          background-color: #e5e7eb;
          font-weight: bold;
          text-transform: uppercase;
          font-size: 9pt;
        }
        .summary-table td {
          font-size: 12pt;
          font-weight: bold;
        }
        .data-table {
          width: 100%;
          border-collapse: collapse;
          margin-top: 6px;
          margin-bottom: 14px;
          font-size: 9.5pt;
        }
        .data-table th, .data-table td {
          border: 1px solid #000000;
          padding: 5px 6px;
          vertical-align: middle;
        }
        .data-table th {
          background-color: #e5e7eb;
          font-weight: bold;
          text-transform: uppercase;
          font-size: 8.5pt;
        }
        .ttd-table {
          width: 100%;
          border-collapse: collapse;
          margin-top: 24px;
          font-size: 10pt;
        }
        .ttd-table td {
          width: 50%;
          text-align: center;
          border: none;
          padding: 4px 12px;
          vertical-align: top;
        }
      </style>
    </head>
    <body>
      <div class="kop-surat">
        <h1>MADRASAH DINIYAH</h1>
        <h2>PONDOK PESANTREN SALAF AL-MALIKI PEKALONGAN</h2>
        <p>Sekretariat: Kompleks Pondok Pesantren Salaf Al-Maliki Pekalongan, Jawa Tengah • Sistem Informasi Madrasah Diniyah</p>
      </div>

      <div class="doc-title">
        <h3>${escapeHtml(judulLaporan)}</h3>
      </div>

      <table class="meta-table">
        <tr>
          <td style="width:140px;font-weight:bold;">Periode Tanggal</td>
          <td style="width:12px;">:</td>
          <td>${escapeHtml(periodeLabel)}</td>
          <td style="width:130px;font-weight:bold;">Cakupan Ekspor</td>
          <td style="width:12px;">:</td>
          <td>${escapeHtml(scopeLabel)}</td>
        </tr>
        <tr>
          <td style="font-weight:bold;">Filter Kelas</td>
          <td>:</td>
          <td>${escapeHtml(kelasLabel)}</td>
          <td style="font-weight:bold;">Waktu Cetak</td>
          <td>:</td>
          <td>${escapeHtml(printedAt)}</td>
        </tr>
      </table>

      <h4 style="margin:8px 0 6px 0;font-size:11pt;color:#000;text-transform:uppercase;">
        I. Ringkasan Rekapitulasi Kehadiran
      </h4>
      <table class="summary-table">
        <thead>
          <tr>
            <th>TOTAL DATA LOG</th>
            <th>TOTAL HADIR</th>
            <th>TOTAL IZIN</th>
            <th>TOTAL SAKIT</th>
            ${!isSantri ? '<th>TERLAMBAT</th>' : ''}
            <th>TANPA KETERANGAN (ALPHA)</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>${summary.totalLog}</td>
            <td>${summary.hadir}</td>
            <td>${summary.izin}</td>
            <td>${summary.sakit}</td>
            ${!isSantri ? `<td>${summary.terlambat || 0}</td>` : ''}
            <td>${summary.alpha}</td>
          </tr>
        </tbody>
      </table>

      ${individualSummarySection}

      <h4 style="margin:14px 0 6px 0;font-size:11pt;color:#000;text-transform:uppercase;">
        ${logSectionNumber}. Tabel Rincian Log Absensi Lengkap (${records.length} Baris)
      </h4>
      <table class="data-table">
        <thead>
          ${detailTableHeaders}
        </thead>
        <tbody>
          ${
            detailTableRows ||
            `<tr><td colspan="${isSantri ? 7 : 8}" style="text-align:center;padding:12px;">Tidak ada rincian log absensi.</td></tr>`
          }
        </tbody>
      </table>

      <table class="ttd-table">
        <tr>
          <td>
            <p style="margin:0;">Mengetahui,</p>
            <p style="margin:2px 0 48px 0;font-weight:bold;">Kepala Madrasah Diniyah</p>
            <p style="margin:0;font-weight:bold;text-decoration:underline;">( ........................................ )</p>
          </td>
          <td>
            <p style="margin:0;">Pekalongan, ${escapeHtml(printedDate)}</p>
            <p style="margin:2px 0 48px 0;font-weight:bold;">Admin / Bagian Kesekretariatan</p>
            <p style="margin:0;font-weight:bold;text-decoration:underline;">( ........................................ )</p>
          </td>
        </tr>
      </table>
    </body>
    </html>
  `;
}

export function downloadAttendanceAsWordDoc(
  params: ExportAttendanceWordParams
): ExportAttendanceWordResult {
  if (!params.records || params.records.length === 0) {
    throw new Error('Tidak ada baris log absensi yang sesuai untuk diekspor.');
  }

  const html = buildAttendanceWordHtml(params);
  const blob = new Blob(['\ufeff', html], {
    type: 'application/msword;charset=utf-8',
  });

  if (!blob || blob.size === 0) {
    throw new Error('Gagal membuat dokumen Word (.doc).');
  }

  const dateStamp = new Date().toISOString().split('T')[0];
  const prefix = params.targetType === 'santri' ? 'Rekap_Log_Absensi_Santri' : 'Rekap_Log_Absensi_Ustadz';
  const safePeriode = params.periodeLabel.replace(/[^a-zA-Z0-9_-]+/g, '_').replace(/^_+|_+$/g, '');
  const fileName = `${prefix}_${safePeriode || dateStamp}_${dateStamp}.doc`;

  const url = URL.createObjectURL(blob);
  try {
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  } finally {
    setTimeout(() => {
      try {
        URL.revokeObjectURL(url);
      } catch {}
    }, 1500);
  }

  return {
    success: true,
    fileName,
    exportedCount: params.records.length,
  };
}

export interface GuruRekap30HariRow {
  nama: string;
  totalHadir: number;
  izin: number;
  sakit: number;
  alfa: number;
  totalSesi: number;
  persentase: number;
}

function triggerWordBlobDownload(html: string, fileName: string): void {
  const blob = new Blob(['\ufeff', html], {
    type: 'application/msword;charset=utf-8',
  });
  if (!blob || blob.size === 0) {
    throw new Error('Gagal membuat dokumen Word (.doc).');
  }
  const url = URL.createObjectURL(blob);
  try {
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  } finally {
    setTimeout(() => {
      try {
        URL.revokeObjectURL(url);
      } catch {}
    }, 1500);
  }
}

const SHARED_WORD_STYLES = `
  @page { size: A4 portrait; margin: 1.5cm; }
  body { font-family: "Times New Roman", Times, serif; font-size: 10.5pt; color: #000000; line-height: 1.35; }
  .kop-surat { text-align: center; border-bottom: 3px double #000000; padding-bottom: 10px; margin-bottom: 14px; }
  .kop-surat h1 { margin: 0; font-size: 14pt; font-weight: bold; letter-spacing: 0.5px; text-transform: uppercase; }
  .kop-surat h2 { margin: 2px 0 0 0; font-size: 12.5pt; font-weight: bold; text-transform: uppercase; }
  .kop-surat p { margin: 4px 0 0 0; font-size: 9.5pt; font-style: italic; }
  .doc-title { text-align: center; margin: 10px 0 12px 0; }
  .doc-title h3 { margin: 0; font-size: 12pt; font-weight: bold; text-decoration: underline; text-transform: uppercase; }
  .meta-table { width: 100%; border-collapse: collapse; margin-bottom: 12px; font-size: 10pt; }
  .meta-table td { padding: 2px 4px; border: none; vertical-align: top; }
  .data-table { width: 100%; border-collapse: collapse; margin-top: 8px; margin-bottom: 16px; font-size: 9.5pt; }
  .data-table th, .data-table td { border: 1px solid #000000; padding: 6px 6px; vertical-align: middle; }
  .data-table th { background-color: #e5e7eb; font-weight: bold; text-transform: uppercase; font-size: 8.5pt; }
  .data-table tfoot td { background-color: #f3f4f6; font-weight: bold; }
  .ttd-table { width: 100%; border-collapse: collapse; margin-top: 24px; font-size: 10pt; }
  .ttd-table td { width: 50%; text-align: center; border: none; padding: 4px 12px; vertical-align: top; }
`;

export function downloadGuruRekap30HariWordDoc(params: {
  periodeBulan: string;
  rows: GuruRekap30HariRow[];
}): ExportAttendanceWordResult {
  const { periodeBulan, rows } = params;
  if (!rows || rows.length === 0) {
    throw new Error('Tidak ada data rekapan 30 hari Ustadz/Ustadzah untuk diekspor.');
  }

  const printedAt = formatIndonesianDateTimeNow();
  const printedDate = formatIndonesianDateOnly();

  const totalPersentaseSum = rows.reduce((acc, r) => acc + (Number(r.persentase) || 0), 0);
  const rataRataPersentase = rows.length > 0 ? Math.round((totalPersentaseSum / rows.length) * 10) / 10 : 0;

  const totalHadirAll = rows.reduce((a, r) => a + r.totalHadir, 0);
  const totalIzinAll = rows.reduce((a, r) => a + r.izin, 0);
  const totalSakitAll = rows.reduce((a, r) => a + r.sakit, 0);
  const totalAlfaAll = rows.reduce((a, r) => a + r.alfa, 0);
  const totalSesiAll = rows.reduce((a, r) => a + r.totalSesi, 0);

  const tableRowsHtml = rows
    .map(
      (r, idx) => `
      <tr>
        <td style="text-align:center;">${idx + 1}</td>
        <td style="font-weight:bold;">${escapeHtml(r.nama)}</td>
        <td style="text-align:center;">${r.totalHadir}</td>
        <td style="text-align:center;">${r.izin}</td>
        <td style="text-align:center;">${r.sakit}</td>
        <td style="text-align:center;">${r.alfa}</td>
        <td style="text-align:center;font-weight:bold;">${r.totalSesi}</td>
        <td style="text-align:center;font-weight:bold;">${r.persentase}%</td>
      </tr>
    `
    )
    .join('');

  const html = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office"
          xmlns:w="urn:schemas-microsoft-com:office:word"
          xmlns="http://www.w3.org/TR/REC-html40">
    <head>
      <meta charset="utf-8" />
      <title>Rekap Kehadiran 30 Hari Ustadz/Ustadzah - ${escapeHtml(periodeBulan)}</title>
      <style>${SHARED_WORD_STYLES}</style>
    </head>
    <body>
      <div class="kop-surat">
        <h1>MADRASAH DINIYAH</h1>
        <h2>PONDOK PESANTREN SALAF AL-MALIKI PEKALONGAN</h2>
        <p>Sekretariat: Kompleks Pondok Pesantren Salaf Al-Maliki Pekalongan, Jawa Tengah • Sistem Informasi Madrasah Diniyah</p>
      </div>

      <div class="doc-title">
        <h3>LAPORAN REKAPITULASI KEHADIRAN USTADZ / USTADZAH (30 HARI)</h3>
      </div>

      <table class="meta-table">
        <tr>
          <td style="width:160px;font-weight:bold;">Periode Rekapan</td>
          <td style="width:12px;">:</td>
          <td>${escapeHtml(periodeBulan)} (Tanggal 1 s/d 30)</td>
          <td style="width:130px;font-weight:bold;">Jumlah Ustadz</td>
          <td style="width:12px;">:</td>
          <td>${rows.length} Ustadz / Ustadzah</td>
        </tr>
        <tr>
          <td style="font-weight:bold;">Rata-Rata Kehadiran</td>
          <td>:</td>
          <td><b>${rataRataPersentase}%</b></td>
          <td style="font-weight:bold;">Waktu Cetak</td>
          <td>:</td>
          <td>${escapeHtml(printedAt)}</td>
        </tr>
      </table>

      <table class="data-table">
        <thead>
          <tr>
            <th style="width:32px;text-align:center;">No</th>
            <th>Nama Ustadz/Ustadzah</th>
            <th style="width:68px;text-align:center;">Total Hadir</th>
            <th style="width:52px;text-align:center;">Izin</th>
            <th style="width:52px;text-align:center;">Sakit</th>
            <th style="width:92px;text-align:center;">Tanpa Keterangan (Alfa)</th>
            <th style="width:68px;text-align:center;">Total Sesi</th>
            <th style="width:94px;text-align:center;">Persentase Kehadiran (%)</th>
          </tr>
        </thead>
        <tbody>
          ${tableRowsHtml}
        </tbody>
        <tfoot>
          <tr>
            <td colspan="2" style="text-align:right;padding-right:10px;">TOTAL / RATA-RATA PERSENTASE KESELURUHAN</td>
            <td style="text-align:center;">${totalHadirAll}</td>
            <td style="text-align:center;">${totalIzinAll}</td>
            <td style="text-align:center;">${totalSakitAll}</td>
            <td style="text-align:center;">${totalAlfaAll}</td>
            <td style="text-align:center;">${totalSesiAll}</td>
            <td style="text-align:center;font-size:10.5pt;">${rataRataPersentase}%</td>
          </tr>
        </tfoot>
      </table>

      <table class="ttd-table">
        <tr>
          <td>
            <p style="margin:0;">Mengetahui,</p>
            <p style="margin:2px 0 48px 0;font-weight:bold;">Kepala Madrasah Diniyah</p>
            <p style="margin:0;font-weight:bold;text-decoration:underline;">( ........................................ )</p>
          </td>
          <td>
            <p style="margin:0;">Pekalongan, ${escapeHtml(printedDate)}</p>
            <p style="margin:2px 0 48px 0;font-weight:bold;">Admin / Bagian Kesekretariatan</p>
            <p style="margin:0;font-weight:bold;text-decoration:underline;">( ........................................ )</p>
          </td>
        </tr>
      </table>
    </body>
    </html>
  `;

  const dateStamp = new Date().toISOString().split('T')[0];
  const safePeriode = periodeBulan.replace(/[^a-zA-Z0-9_-]+/g, '_').replace(/^_+|_+$/g, '');
  const fileName = `Rekap_30_Hari_Ustadz_${safePeriode || dateStamp}_${dateStamp}.doc`;
  triggerWordBlobDownload(html, fileName);

  return {
    success: true,
    fileName,
    exportedCount: rows.length,
  };
}

export function downloadGuruLogAktivitasWordDoc(params: {
  logs: AbsensiGuruRecord[];
  filterLabel?: string;
}): ExportAttendanceWordResult {
  const { logs, filterLabel = 'Semua Aktivitas Terkini' } = params;
  if (!logs || logs.length === 0) {
    throw new Error('Tidak ada catatan Log Aktivitas Absensi Ustadz/Ustadzah untuk diekspor.');
  }

  const printedAt = formatIndonesianDateTimeNow();
  const printedDate = formatIndonesianDateOnly();

  // Urutkan kronologis (Tanggal terlama -> terbaru, lalu jam scan)
  const chronological = [...logs].sort((a, b) => {
    const tA = String(a?.tanggal || '');
    const tB = String(b?.tanggal || '');
    if (tA !== tB) return tA.localeCompare(tB);
    const jA = String(a?.jamAbsen || a?.waktu || a?.jamKe || '');
    const jB = String(b?.jamAbsen || b?.waktu || b?.jamKe || '');
    return jA.localeCompare(jB);
  });

  const rowsHtml = chronological
    .map((item, idx) => {
      const jamScan =
        item.jamAbsen ||
        item.waktu ||
        (item.timestampServer
          ? new Date(item.timestampServer).toLocaleTimeString('id-ID', {
              hour: '2-digit',
              minute: '2-digit',
            }) + ' WIB'
          : '-');
      const nama = item.ustadzAktualNama || item.nama || '-';
      const penggantiLabel =
        item.tipeAbsensi === 'Pengganti' || item.ustadzPengganti
          ? ` (Pengganti dari ${item.ustadzTerjadwalNama || item.nama})`
          : '';
      const jamKeDisplay = item.jamKe
        ? `Jam Ke-${item.jamKe}${item.jamJadwal ? ` (${item.jamJadwal})` : ''}`
        : item.jamJadwal || '-';

      return `
        <tr>
          <td style="text-align:center;">${idx + 1}</td>
          <td style="text-align:center;font-family:monospace;">${escapeHtml(item.tanggal || '-')}</td>
          <td style="text-align:center;font-family:monospace;">${escapeHtml(jamScan)}</td>
          <td style="font-weight:bold;">${escapeHtml(nama)}${escapeHtml(penggantiLabel)}</td>
          <td>${escapeHtml(item.kelas || '-')}</td>
          <td style="text-align:center;">${escapeHtml(jamKeDisplay)}</td>
          <td style="text-align:center;font-weight:bold;">${escapeHtml(item.status || '-')}</td>
        </tr>
      `;
    })
    .join('');

  const html = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office"
          xmlns:w="urn:schemas-microsoft-com:office:word"
          xmlns="http://www.w3.org/TR/REC-html40">
    <head>
      <meta charset="utf-8" />
      <title>Log Aktivitas Absensi Ustadz/Ustadzah Terkini</title>
      <style>${SHARED_WORD_STYLES}</style>
    </head>
    <body>
      <div class="kop-surat">
        <h1>MADRASAH DINIYAH</h1>
        <h2>PONDOK PESANTREN SALAF AL-MALIKI PEKALONGAN</h2>
        <p>Sekretariat: Kompleks Pondok Pesantren Salaf Al-Maliki Pekalongan, Jawa Tengah • Sistem Informasi Madrasah Diniyah</p>
      </div>

      <div class="doc-title">
        <h3>LOG AKTIVITAS ABSENSI USTADZ / USTADZAH TERKINI</h3>
      </div>

      <table class="meta-table">
        <tr>
          <td style="width:140px;font-weight:bold;">Filter Tampilan</td>
          <td style="width:12px;">:</td>
          <td>${escapeHtml(filterLabel)}</td>
          <td style="width:130px;font-weight:bold;">Jumlah Catatan</td>
          <td style="width:12px;">:</td>
          <td>${chronological.length} Baris Log</td>
        </tr>
        <tr>
          <td style="font-weight:bold;">Urutan Data</td>
          <td>:</td>
          <td>Kronologis (Tanggal &amp; Jam Scan)</td>
          <td style="font-weight:bold;">Waktu Cetak</td>
          <td>:</td>
          <td>${escapeHtml(printedAt)}</td>
        </tr>
      </table>

      <table class="data-table">
        <thead>
          <tr>
            <th style="width:32px;text-align:center;">No</th>
            <th style="width:82px;text-align:center;">Tanggal</th>
            <th style="width:90px;text-align:center;">Jam Scan</th>
            <th>Nama Ustadz/Ustadzah</th>
            <th style="width:105px;">Kelas</th>
            <th style="width:110px;text-align:center;">Jam Ke-1/2</th>
            <th style="width:82px;text-align:center;">Status</th>
          </tr>
        </thead>
        <tbody>
          ${rowsHtml}
        </tbody>
      </table>

      <table class="ttd-table">
        <tr>
          <td>
            <p style="margin:0;">Mengetahui,</p>
            <p style="margin:2px 0 48px 0;font-weight:bold;">Kepala Madrasah Diniyah</p>
            <p style="margin:0;font-weight:bold;text-decoration:underline;">( ........................................ )</p>
          </td>
          <td>
            <p style="margin:0;">Pekalongan, ${escapeHtml(printedDate)}</p>
            <p style="margin:2px 0 48px 0;font-weight:bold;">Admin / Bagian Kesekretariatan</p>
            <p style="margin:0;font-weight:bold;text-decoration:underline;">( ........................................ )</p>
          </td>
        </tr>
      </table>
    </body>
    </html>
  `;

  const dateStamp = new Date().toISOString().split('T')[0];
  const fileName = `Log_Aktivitas_Absensi_Ustadz_${dateStamp}.doc`;
  triggerWordBlobDownload(html, fileName);

  return {
    success: true,
    fileName,
    exportedCount: chronological.length,
  };
}
