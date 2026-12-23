import type { Participant, SuratData } from '../types/surat';

export const SUPER_ADMIN_EMAIL = 'agunggem64@gmail.com';

/**
 * Exact maxLength boundaries synchronized verbatim with firebase-blueprint.json
 * and firestore.rules to prevent payload rejection or volumetric drift.
 */
export const FIELD_LIMITS = {
  email: 160,
  adminName: 120,
  opd: 160,
  alamatKop: 240,
  nomor: 80,
  sifat: 60,
  lampiran: 80,
  hal: 200,
  tanggal: 20,
  tujuan: 300,
  acara: 240,
  jam: 80,
  tempat: 240,
  dokumen: 240,
  cp: 160,
  jabatanTtd: 160,
  namaTtd: 160,
  pangkatTtd: 120,
  nipTtd: 60,
  emailSubjectTemplate: 240,
  waTemplate: 1500,
  participantNama: 140,
  participantInstansi: 160,
  participantWa: 30,
  participantEmail: 160,
  signaturePath: 16000,
} as const;

export const DEFAULT_SURAT: SuratData = {
  opd: 'SEKRETARIAT DAERAH',
  alamatKop: 'Jl. Timor Raya Km. 37, Oelamasi, Kab. Kupang',
  nomor: '005/123/SETDA/2026',
  sifat: 'Penting',
  lampiran: '1 (satu) berkas',
  hal: 'Undangan Rapat Koordinasi',
  tanggalSurat: '2026-12-23',
  tujuan: 'Para Kepala Perangkat Daerah se-Kabupaten Kupang (Daftar Undangan Terlampir)',
  acara: 'Rapat Koordinasi Evaluasi Kinerja Akhir Tahun 2026',
  tanggalRapat: '2026-12-28',
  jam: '09.00 WITA – selesai',
  tempat: 'Ruang Rapat Kantor Bupati Kupang, Oelamasi',
  dokumen: 'Laporan Realisasi Kinerja Triwulan IV',
  cp: 'Sdr. Agung (081234567890)',
  tipeTtd: 'asn',
  jabatanTtd: 'Sekretaris Daerah Kabupaten Kupang',
  namaTtd: 'Ir. Mateldius S. J. Sanam, M.Si',
  pangkatTtd: 'Pembina Utama Madya (IV/d)',
  nipTtd: '19700101 199503 1 001',
};

export const DEFAULT_EMAIL_SUBJECT = 'Undangan Rapat: {acara} ({nomor})';

export const DEFAULT_WA_TEMPLATE =
  'Yth. {nama},\n' +
  'Dengan hormat, kami mengundang Bapak/Ibu untuk menghadiri:\n\n' +
  'Acara: {acara}\n' +
  'Nomor Surat: {nomor}\n' +
  'Hari/Tanggal: {tanggal}\n' +
  'Pukul: {jam}\n' +
  'Tempat: {tempat}\n' +
  'Kelengkapan: {dokumen}\n' +
  'Narahubung: {cp}\n\n' +
  'Mohon konfirmasi kehadirannya. Terima kasih.';

export const DEMO_PARTICIPANTS: Participant[] = [
  {
    id: 'p_demo_1',
    invitationId: 'inv_demo_1',
    ownerId: 'demo_super_admin',
    nama: 'Agus Ramadhan, S.STP',
    instansi: 'Bappeda Kab. Kupang',
    wa: '081234567891',
    email: 'agus@kupangkab.go.id',
    status: 'Hadir',
    signaturePath: '',
  },
  {
    id: 'p_demo_2',
    invitationId: 'inv_demo_1',
    ownerId: 'demo_super_admin',
    nama: 'Dewi Hidayat, S.E., M.Si',
    instansi: 'BKAD Kab. Kupang',
    wa: '081234567892',
    email: '',
    status: 'Belum',
    signaturePath: '',
  },
];

const HARI_ID = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const BULAN_ID = [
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

export function formatTanggalIndo(dateStr: string, withDay = true): string {
  if (!dateStr) return '-';
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  const year = Number(parts[0]);
  const month = Number(parts[1]);
  const day = Number(parts[2]);
  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) {
    return dateStr;
  }
  const d = new Date(year, month - 1, day);
  if (Number.isNaN(d.getTime()) || d.getMonth() !== month - 1 || d.getDate() !== day) {
    return dateStr;
  }
  const formatted = `${d.getDate()} ${BULAN_ID[d.getMonth()]} ${d.getFullYear()}`;
  return withDay ? `${HARI_ID[d.getDay()]}, ${formatted}` : formatted;
}

export function normalizeWA(phone: string): string {
  let clean = String(phone || '').replace(/\D/g, '');
  if (clean.startsWith('0')) {
    clean = '62' + clean.slice(1);
  } else if (clean.startsWith('8')) {
    clean = '62' + clean;
  }
  return clean;
}

export function buildWaMessage(
  template: string,
  surat: SuratData,
  participant: Pick<Participant, 'nama'>
): string {
  return (template || '')
    .replace(/\{nama\}/gi, participant.nama || '')
    .replace(/\{nomor\}/gi, surat.nomor || '')
    .replace(/\{acara\}/gi, surat.acara || '')
    .replace(/\{tanggal\}/gi, formatTanggalIndo(surat.tanggalRapat, true))
    .replace(/\{jam\}/gi, surat.jam || '')
    .replace(/\{tempat\}/gi, surat.tempat || '')
    .replace(/\{dokumen\}/gi, surat.dokumen || '-')
    .replace(/\{cp\}/gi, surat.cp || '-');
}

export function buildEmailSubject(template: string, surat: SuratData): string {
  return (template || 'Undangan Rapat: {acara}')
    .replace(/\{nomor\}/gi, surat.nomor || '')
    .replace(/\{acara\}/gi, surat.acara || '');
}

export function validateSurat(surat: SuratData): string[] {
  const missing: string[] = [];
  if (!surat.tujuan.trim()) missing.push('Daftar Tujuan');
  if (!surat.acara.trim()) missing.push('Agenda/Acara');
  if (!surat.tanggalRapat.trim()) missing.push('Tanggal Rapat');
  if (!surat.jam.trim()) missing.push('Pukul (WITA)');
  if (!surat.tempat.trim()) missing.push('Tempat');
  if (!surat.cp.trim()) missing.push('Narahubung/CP');
  return missing;
}

export function truncateField(value: string, maxLength: number): string {
  return String(value ?? '').slice(0, maxLength);
}

export function sanitizeDateField(value: string): string {
  const trimmed = String(value ?? '').trim();
  return /^\d{4}-\d{2}-\d{2}$/.test(trimmed) ? trimmed : '';
}

export function sanitizeId(prefix: string): string {
  const safePrefix = prefix.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 24) || 'doc';
  const rand = Math.random().toString(36).slice(2, 10);
  return `${safePrefix}_${Date.now()}_${rand}`;
}

export interface BulkParticipantDraft {
  nama: string;
  instansi: string;
  wa: string;
  email: string;
}

export function parseBulkParticipants(rawText: string): BulkParticipantDraft[] {
  const lines = String(rawText || '').split(/\r?\n/);
  const result: BulkParticipantDraft[] = [];
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    const parts = trimmed.split(',').map((s) => s.trim());
    if (parts.length >= 2 && parts[0]) {
      const nama = truncateField(parts[0], FIELD_LIMITS.participantNama);
      const instansi = truncateField(parts.length === 2 ? '' : parts[1] || '', FIELD_LIMITS.participantInstansi);
      const wa = truncateField(parts.length === 2 ? parts[1] : parts[2] || '', FIELD_LIMITS.participantWa);
      const email = truncateField(parts[3] || '', FIELD_LIMITS.participantEmail);
      if (nama && wa) {
        result.push({ nama, instansi, wa, email });
      }
    }
  }
  return result;
}

function escapeCsvCell(value: string): string {
  const safe = String(value ?? '').replace(/"/g, '""');
  return `"${safe}"`;
}

export function generateParticipantsCsv(participants: Participant[]): string {
  const headers = ['No', 'Nama', 'Instansi', 'No WA', 'Email', 'Status', 'TTD Digital'];
  const rows = participants.map((p, idx) =>
    [
      String(idx + 1),
      escapeCsvCell(p.nama),
      escapeCsvCell(p.instansi),
      escapeCsvCell(p.wa),
      escapeCsvCell(p.email),
      escapeCsvCell(p.status),
      escapeCsvCell(p.signaturePath ? 'Sudah TTD' : 'Belum TTD'),
    ].join(',')
  );
  return '\uFEFF' + [headers.join(','), ...rows].join('\n');
}

export interface StrokePoint {
  x: number;
  y: number;
}

export function strokesToSvgPath(strokes: StrokePoint[][]): string {
  const segments: string[] = [];
  for (const stroke of strokes) {
    if (stroke.length === 0) continue;
    const first = stroke[0];
    let d = `M${Math.round(first.x)} ${Math.round(first.y)}`;
    if (stroke.length === 1) {
      d += ` L${Math.round(first.x) + 1} ${Math.round(first.y)}`;
    } else {
      for (let i = 1; i < stroke.length; i++) {
        const pt = stroke[i];
        d += ` L${Math.round(pt.x)} ${Math.round(pt.y)}`;
      }
    }
    segments.push(d);
  }
  const path = segments.join(' ');
  return path.length <= FIELD_LIMITS.signaturePath
    ? path
    : path.slice(0, FIELD_LIMITS.signaturePath);
}

export function buildMailtoUrl(email: string, subject: string, body: string): string {
  return `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

export function buildWhatsappUrl(wa: string, body: string): string {
  return `https://wa.me/${normalizeWA(wa)}?text=${encodeURIComponent(body)}`;
}

export type BulkWaFilter = 'ALL' | 'BELUM' | 'HADIR' | 'SELECTED';

export function buildGroupWaMessage(template: string, surat: SuratData): string {
  return buildWaMessage(template, surat, { nama: 'Bapak/Ibu Peserta Rapat' });
}

export function buildBulkWaQueue(
  participants: Participant[],
  filter: BulkWaFilter,
  selectedIds: ReadonlySet<string>
): Participant[] {
  return participants.filter((p) => {
    if (!normalizeWA(p.wa)) return false;
    if (filter === 'SELECTED') return selectedIds.has(p.id);
    if (filter === 'BELUM') return p.status === 'Belum';
    if (filter === 'HADIR') return p.status === 'Hadir';
    return true;
  });
}

export function buildBulkWaLinksText(
  queue: Participant[],
  template: string,
  surat: SuratData
): string {
  return queue
    .map((p, idx) => {
      const msg = buildWaMessage(template, surat, p);
      const link = buildWhatsappUrl(p.wa, msg);
      return `${idx + 1}. ${p.nama}${p.instansi ? ` (${p.instansi})` : ''} — ${p.wa}\n${link}`;
    })
    .join('\n\n');
}

