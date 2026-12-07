/**
 * Global WhatsApp Cleaner & Direct Chat Link Helper
 * Mengonversi nomor telepon menjadi format internasional 628... untuk https://wa.me/...
 */

export function formatWhatsAppNumber(rawPhone?: string | null): string {
  const raw = String(rawPhone ?? '').trim();
  if (!raw) return '';

  // Jika input sudah berupa URL wa.me atau api.whatsapp.com, ekstrak angkanya dulu
  let candidate = raw;
  if (/wa\.me\/|whatsapp\.com/i.test(raw)) {
    const match = raw.match(/(?:wa\.me\/|phone=)([+\d\s-]+)/i);
    if (match?.[1]) {
      candidate = match[1];
    }
  }

  // Hapus semua karakter non-digit (spasi, tanda strip -, plus +, tanda kurung, dll.)
  let digits = candidate.replace(/\D/g, '');
  if (!digits) return '';

  // Konversi awalan 0062... -> 62...
  if (digits.startsWith('0062')) {
    digits = `62${digits.slice(4)}`;
  } else if (digits.startsWith('08')) {
    // Ubah awalan 08... menjadi 628...
    digits = `628${digits.slice(2)}`;
  } else if (digits.startsWith('0')) {
    digits = `62${digits.slice(1)}`;
  } else if (digits.startsWith('8')) {
    digits = `628${digits.slice(1)}`;
  }

  return digits;
}

export function isValidWhatsAppNumber(rawPhone?: string | null): boolean {
  const cleaned = formatWhatsAppNumber(rawPhone);
  return cleaned.length >= 9;
}

export function formatWhatsAppDisplay(rawPhone?: string | null): string {
  const cleaned = formatWhatsAppNumber(rawPhone);
  if (!cleaned) return '-';
  return `+${cleaned}`;
}

export function buildWhatsAppUrl(rawPhone?: string | null, message?: string): string {
  const cleaned = formatWhatsAppNumber(rawPhone);
  if (!cleaned) return '';
  if (message && message.trim()) {
    return `https://wa.me/${cleaned}?text=${encodeURIComponent(message.trim())}`;
  }
  return `https://wa.me/${cleaned}`;
}

export function buildPengurusGreeting(params: {
  namaPengurus: string;
  jabatan?: string;
  kelasBimbingan?: string;
}): string {
  const { namaPengurus, jabatan, kelasBimbingan } = params;
  const bagianJabatan = jabatan ? ` (${jabatan}${kelasBimbingan ? ` • ${kelasBimbingan}` : ''})` : '';
  return `Assalamu'alaikum Warahmatullahi Wabarakatuh, ${namaPengurus}${bagianJabatan}.\n\nMohon izin berkoordinasi terkait kegiatan belajar mengajar & administrasi Madrasah Diniyah Pondok Pesantren Salaf Al-Maliki Pekalongan. Jazakumullahu khairan katsiran.`;
}

export function buildWaliKelasGreeting(params: {
  namaWaliKelas: string;
  kelas: string;
  namaSantri?: string;
  dariWaliSantri?: boolean;
}): string {
  const { namaWaliKelas, kelas, namaSantri, dariWaliSantri } = params;
  if (dariWaliSantri && namaSantri) {
    return `Assalamu'alaikum Warahmatullahi Wabarakatuh, ${namaWaliKelas} (Wali Kelas ${kelas}).\n\nSaya wali dari ananda ${namaSantri} (Kelas ${kelas}) Pondok Pesantren Salaf Al-Maliki Pekalongan, izin berkonsultasi mengenai perkembangan belajar dan keaktifan ananda di madrasah. Terima kasih.`;
  }
  return `Assalamu'alaikum Warahmatullahi Wabarakatuh, ${namaWaliKelas} (Wali Kelas ${kelas}).\n\nIzin berkoordinasi terkait data santri, jadwal, dan administrasi akademik kelas ${kelas} Madrasah Diniyah Pondok Pesantren Salaf Al-Maliki Pekalongan.`;
}

/**
 * Membuka WhatsApp secara aman di dalam maupun luar iframe tanpa window.open.
 */
export function openWhatsAppChat(rawPhone?: string | null, message?: string): boolean {
  const url = buildWhatsAppUrl(rawPhone, message);
  if (!url || typeof document === 'undefined') return false;
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.target = '_blank';
  anchor.rel = 'noopener noreferrer';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  return true;
}
