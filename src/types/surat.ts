export type SignatoryType = 'asn' | 'bupati';

export type AttendanceStatus = 'Belum' | 'Hadir' | 'Tidak';

export type InvitationStatus = 'draft' | 'published' | 'archived';

export type UserRole = 'super_admin' | 'admin_dinas' | 'unauthorized';

export type TabId = 'surat' | 'wa' | 'ttd' | 'print' | 'riwayat' | 'admin';

export type PrintDocType = 'surat' | 'hadir_auto' | 'hadir_blank';

export interface SuratData {
  opd: string;
  alamatKop: string;
  nomor: string;
  sifat: string;
  lampiran: string;
  hal: string;
  tanggalSurat: string;
  tujuan: string;
  acara: string;
  tanggalRapat: string;
  jam: string;
  tempat: string;
  dokumen: string;
  cp: string;
  tipeTtd: SignatoryType;
  jabatanTtd: string;
  namaTtd: string;
  pangkatTtd: string;
  nipTtd: string;
}

export interface Participant {
  id: string;
  invitationId: string;
  ownerId: string;
  nama: string;
  instansi: string;
  wa: string;
  email: string;
  status: AttendanceStatus;
  signaturePath: string;
  createdAtMs?: number;
  updatedAtMs?: number;
}

export interface InvitationRecord {
  id: string;
  ownerId: string;
  ownerEmail: string;
  status: InvitationStatus;
  surat: SuratData;
  emailSubjectTemplate: string;
  waTemplate: string;
  participantCount: number;
  savedAtLabel: string;
  updatedAtMs: number;
  demoParticipants?: Participant[];
}

export interface AdminInviteRecord {
  id: string;
  email: string;
  name: string;
  opd: string;
  createdBy: string;
  createdAtLabel: string;
  claimedUid?: string;
}

export interface AppUser {
  uid: string;
  email: string;
  name: string;
  photoURL?: string | null;
  role: UserRole;
  opd: string;
  isDemo: boolean;
}
