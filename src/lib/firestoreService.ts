import type { User } from 'firebase/auth';
import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import type {
  AdminInviteRecord,
  AppUser,
  AttendanceStatus,
  InvitationRecord,
  InvitationStatus,
  Participant,
  SuratData,
} from '../types/surat';
import {
  FIELD_LIMITS,
  SUPER_ADMIN_EMAIL,
  sanitizeDateField,
  sanitizeId,
  truncateField,
} from '../utils/suratLogic';
import { OperationType, db, handleFirestoreError } from './firebase';

function formatTimestamp(ts: unknown): { label: string; ms: number } {
  if (ts instanceof Timestamp) {
    const date = ts.toDate();
    return {
      label: date.toLocaleString('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }),
      ms: date.getTime(),
    };
  }
  const now = new Date();
  return {
    label: now.toLocaleString('id-ID'),
    ms: now.getTime(),
  };
}

/**
 * Resolves Firebase Auth user into Super Admin, claimed OPD Admin,
 * newly claimed invited OPD Admin, or unauthorized visitor.
 */
export async function resolveFirebaseUserRole(fbUser: User): Promise<AppUser> {
  const email = (fbUser.email || '').trim().toLowerCase();
  const displayName = fbUser.displayName || email.split('@')[0] || 'Pengguna';

  if (email === SUPER_ADMIN_EMAIL && fbUser.emailVerified) {
    return {
      uid: fbUser.uid,
      email,
      name: displayName,
      photoURL: fbUser.photoURL,
      role: 'super_admin',
      opd: 'Semua OPD',
      isDemo: false,
    };
  }

  // 1. Check active /admins/{uid}
  const adminDocPath = `admins/${fbUser.uid}`;
  try {
    const snap = await getDoc(doc(db, 'admins', fbUser.uid));
    if (snap.exists()) {
      const data = snap.data();
      return {
        uid: fbUser.uid,
        email,
        name: String(data.name || displayName),
        photoURL: fbUser.photoURL,
        role: 'admin_dinas',
        opd: String(data.opd || ''),
        isDemo: false,
      };
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, adminDocPath);
  }

  // 2. Check /adminInvites for matching verified email and auto-claim /admins/{uid}
  const invitesPath = 'adminInvites';
  try {
    const inviteQuery = query(
      collection(db, invitesPath),
      where('email', '==', email),
      limit(1)
    );
    const inviteSnap = await getDocs(inviteQuery);
    if (!inviteSnap.empty) {
      const inviteDoc = inviteSnap.docs[0];
      const inviteData = inviteDoc.data();
      const opd = truncateField(String(inviteData.opd || ''), FIELD_LIMITS.opd);
      const name = truncateField(String(inviteData.name || displayName), FIELD_LIMITS.adminName);

      try {
        await setDoc(doc(db, 'admins', fbUser.uid), {
          uid: fbUser.uid,
          email: truncateField(email, FIELD_LIMITS.email),
          name,
          opd,
          role: 'admin_dinas',
          inviteId: inviteDoc.id,
          createdAt: serverTimestamp(),
        });
      } catch (claimErr) {
        handleFirestoreError(claimErr, OperationType.CREATE, adminDocPath);
      }

      return {
        uid: fbUser.uid,
        email,
        name,
        photoURL: fbUser.photoURL,
        role: 'admin_dinas',
        opd,
        isDemo: false,
      };
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, invitesPath);
  }

  return {
    uid: fbUser.uid,
    email,
    name: displayName,
    photoURL: fbUser.photoURL,
    role: 'unauthorized',
    opd: '',
    isDemo: false,
  };
}

function buildSanitizedInvitationFields(
  surat: SuratData,
  emailSubjectTemplate: string,
  waTemplate: string,
  participantCount: number,
  status: InvitationStatus
) {
  return {
    opd: truncateField(surat.opd.trim() || 'OPD PEMKAB KUPANG', FIELD_LIMITS.opd),
    status,
    alamatKop: truncateField(surat.alamatKop, FIELD_LIMITS.alamatKop),
    nomor: truncateField(surat.nomor, FIELD_LIMITS.nomor),
    sifat: truncateField(surat.sifat, FIELD_LIMITS.sifat),
    lampiran: truncateField(surat.lampiran, FIELD_LIMITS.lampiran),
    hal: truncateField(surat.hal, FIELD_LIMITS.hal),
    tanggalSurat: sanitizeDateField(surat.tanggalSurat),
    tujuan: truncateField(surat.tujuan, FIELD_LIMITS.tujuan),
    acara: truncateField(surat.acara, FIELD_LIMITS.acara),
    tanggalRapat: sanitizeDateField(surat.tanggalRapat),
    jam: truncateField(surat.jam, FIELD_LIMITS.jam),
    tempat: truncateField(surat.tempat, FIELD_LIMITS.tempat),
    dokumen: truncateField(surat.dokumen, FIELD_LIMITS.dokumen),
    cp: truncateField(surat.cp, FIELD_LIMITS.cp),
    tipeTtd: surat.tipeTtd === 'bupati' ? 'bupati' : 'asn',
    jabatanTtd: truncateField(surat.jabatanTtd, FIELD_LIMITS.jabatanTtd),
    namaTtd: truncateField(surat.namaTtd, FIELD_LIMITS.namaTtd),
    pangkatTtd: truncateField(surat.pangkatTtd, FIELD_LIMITS.pangkatTtd),
    nipTtd: truncateField(surat.nipTtd, FIELD_LIMITS.nipTtd),
    emailSubjectTemplate: truncateField(emailSubjectTemplate, FIELD_LIMITS.emailSubjectTemplate),
    waTemplate: truncateField(waTemplate, FIELD_LIMITS.waTemplate),
    participantCount: Math.max(0, Math.min(500, Math.floor(participantCount))),
  };
}

export async function listInvitations(user: AppUser): Promise<InvitationRecord[]> {
  const path = 'invitations';
  try {
    const q =
      user.role === 'super_admin'
        ? query(collection(db, path), limit(50))
        : query(collection(db, path), where('ownerId', '==', user.uid), limit(50));

    const snap = await getDocs(q);
    const records: InvitationRecord[] = snap.docs.map((d) => {
      const data = d.data();
      const ts = formatTimestamp(data.updatedAt || data.createdAt);
      return {
        id: d.id,
        ownerId: String(data.ownerId || ''),
        ownerEmail: String(data.ownerEmail || ''),
        status: (data.status as InvitationStatus) || 'draft',
        surat: {
          opd: String(data.opd || ''),
          alamatKop: String(data.alamatKop || ''),
          nomor: String(data.nomor || ''),
          sifat: String(data.sifat || ''),
          lampiran: String(data.lampiran || ''),
          hal: String(data.hal || ''),
          tanggalSurat: String(data.tanggalSurat || ''),
          tujuan: String(data.tujuan || ''),
          acara: String(data.acara || ''),
          tanggalRapat: String(data.tanggalRapat || ''),
          jam: String(data.jam || ''),
          tempat: String(data.tempat || ''),
          dokumen: String(data.dokumen || ''),
          cp: String(data.cp || ''),
          tipeTtd: data.tipeTtd === 'bupati' ? 'bupati' : 'asn',
          jabatanTtd: String(data.jabatanTtd || ''),
          namaTtd: String(data.namaTtd || ''),
          pangkatTtd: String(data.pangkatTtd || ''),
          nipTtd: String(data.nipTtd || ''),
        },
        emailSubjectTemplate: String(data.emailSubjectTemplate || ''),
        waTemplate: String(data.waTemplate || ''),
        participantCount: Number(data.participantCount || 0),
        savedAtLabel: ts.label,
        updatedAtMs: ts.ms,
      };
    });
    return records.sort((a, b) => b.updatedAtMs - a.updatedAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createInvitation(
  user: AppUser,
  surat: SuratData,
  emailSubjectTemplate: string,
  waTemplate: string,
  participantCount: number,
  status: InvitationStatus = 'draft'
): Promise<string> {
  const invitationId = sanitizeId('inv');
  const path = `invitations/${invitationId}`;
  const fields = buildSanitizedInvitationFields(
    user.role === 'admin_dinas' ? { ...surat, opd: user.opd } : surat,
    emailSubjectTemplate,
    waTemplate,
    participantCount,
    status
  );

  try {
    await setDoc(doc(db, 'invitations', invitationId), {
      ownerId: user.uid,
      ownerEmail: truncateField(user.email.toLowerCase(), FIELD_LIMITS.email),
      ...fields,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return invitationId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateInvitation(
  user: AppUser,
  invitationId: string,
  surat: SuratData,
  emailSubjectTemplate: string,
  waTemplate: string,
  participantCount: number,
  status: InvitationStatus = 'draft'
): Promise<void> {
  const path = `invitations/${invitationId}`;
  const fields = buildSanitizedInvitationFields(
    user.role === 'admin_dinas' ? { ...surat, opd: user.opd } : surat,
    emailSubjectTemplate,
    waTemplate,
    participantCount,
    status
  );

  const payload: Record<string, unknown> = {
    ...fields,
    updatedAt: serverTimestamp(),
  };
  if (user.role === 'admin_dinas') {
    delete payload.opd;
  }

  try {
    await updateDoc(doc(db, 'invitations', invitationId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteInvitationWithParticipants(
  invitationId: string,
  user: AppUser
): Promise<void> {
  const subPath = `invitations/${invitationId}/participants`;
  try {
    const q =
      user.role === 'super_admin'
        ? query(collection(db, subPath), limit(200))
        : query(collection(db, subPath), where('ownerId', '==', user.uid), limit(200));
    const snap = await getDocs(q);
    const batch = writeBatch(db);
    snap.docs.forEach((d) => batch.delete(d.ref));
    batch.delete(doc(db, 'invitations', invitationId));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `invitations/${invitationId}`);
  }
}

export async function listParticipants(
  invitationId: string,
  user: AppUser
): Promise<Participant[]> {
  const path = `invitations/${invitationId}/participants`;
  try {
    const q =
      user.role === 'super_admin'
        ? query(collection(db, path), limit(200))
        : query(collection(db, path), where('ownerId', '==', user.uid), limit(200));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        const created = formatTimestamp(data.createdAt);
        const updated = formatTimestamp(data.updatedAt);
        return {
          id: d.id,
          invitationId: String(data.invitationId || invitationId),
          ownerId: String(data.ownerId || ''),
          nama: String(data.nama || ''),
          instansi: String(data.instansi || ''),
          wa: String(data.wa || ''),
          email: String(data.email || ''),
          status: (data.status as AttendanceStatus) || 'Belum',
          signaturePath: String(data.signaturePath || ''),
          createdAtMs: created.ms,
          updatedAtMs: updated.ms,
        };
      })
      .sort((a, b) => (a.createdAtMs || 0) - (b.createdAtMs || 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createParticipant(
  invitationId: string,
  ownerId: string,
  draft: { nama: string; instansi: string; wa: string; email: string; status?: AttendanceStatus },
  nextCount: number
): Promise<Participant> {
  const participantId = sanitizeId('prt');
  const path = `invitations/${invitationId}/participants/${participantId}`;
  const cleanNama = truncateField(draft.nama.trim(), FIELD_LIMITS.participantNama);
  const cleanInstansi = truncateField(draft.instansi.trim(), FIELD_LIMITS.participantInstansi);
  const cleanWa = truncateField(draft.wa.trim(), FIELD_LIMITS.participantWa);
  const cleanEmail = truncateField(draft.email.trim(), FIELD_LIMITS.participantEmail);
  const status: AttendanceStatus = draft.status || 'Belum';

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'invitations', invitationId, 'participants', participantId), {
      invitationId,
      ownerId,
      nama: cleanNama,
      instansi: cleanInstansi,
      wa: cleanWa,
      email: cleanEmail,
      status,
      signaturePath: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'invitations', invitationId), {
      participantCount: Math.max(0, Math.min(500, nextCount)),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();

    return {
      id: participantId,
      invitationId,
      ownerId,
      nama: cleanNama,
      instansi: cleanInstansi,
      wa: cleanWa,
      email: cleanEmail,
      status,
      signaturePath: '',
      createdAtMs: Date.now(),
      updatedAtMs: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateParticipantDetails(
  invitationId: string,
  participantId: string,
  details: { nama: string; instansi: string; wa: string; email: string }
): Promise<void> {
  const path = `invitations/${invitationId}/participants/${participantId}`;
  try {
    await updateDoc(doc(db, 'invitations', invitationId, 'participants', participantId), {
      nama: truncateField(details.nama.trim(), FIELD_LIMITS.participantNama),
      instansi: truncateField(details.instansi.trim(), FIELD_LIMITS.participantInstansi),
      wa: truncateField(details.wa.trim(), FIELD_LIMITS.participantWa),
      email: truncateField(details.email.trim(), FIELD_LIMITS.participantEmail),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateParticipantStatus(
  invitationId: string,
  participantId: string,
  status: AttendanceStatus
): Promise<void> {
  const path = `invitations/${invitationId}/participants/${participantId}`;
  try {
    await updateDoc(doc(db, 'invitations', invitationId, 'participants', participantId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function saveParticipantSignature(
  invitationId: string,
  participantId: string,
  signaturePath: string
): Promise<void> {
  const path = `invitations/${invitationId}/participants/${participantId}`;
  try {
    await updateDoc(doc(db, 'invitations', invitationId, 'participants', participantId), {
      signaturePath: truncateField(signaturePath, FIELD_LIMITS.signaturePath),
      status: 'Hadir',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteParticipantDoc(
  invitationId: string,
  participantId: string,
  nextCount: number
): Promise<void> {
  const path = `invitations/${invitationId}/participants/${participantId}`;
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'invitations', invitationId, 'participants', participantId));
    batch.update(doc(db, 'invitations', invitationId), {
      participantCount: Math.max(0, Math.min(500, nextCount)),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// =========================================================================
// SUPER ADMIN: KELOLA ADMIN DINAS / OPD
// =========================================================================
export async function listAdminDirectory(): Promise<AdminInviteRecord[]> {
  try {
    const [invitesSnap, activeSnap] = await Promise.all([
      getDocs(query(collection(db, 'adminInvites'), limit(100))),
      getDocs(query(collection(db, 'admins'), limit(100))),
    ]);

    const activeByInviteId = new Map<string, string>();
    activeSnap.docs.forEach((d) => {
      const data = d.data();
      if (data.inviteId) {
        activeByInviteId.set(String(data.inviteId), d.id);
      }
    });

    return invitesSnap.docs.map((d) => {
      const data = d.data();
      const ts = formatTimestamp(data.createdAt);
      return {
        id: d.id,
        email: String(data.email || ''),
        name: String(data.name || ''),
        opd: String(data.opd || ''),
        createdBy: String(data.createdBy || ''),
        createdAtLabel: ts.label,
        claimedUid: activeByInviteId.get(d.id),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'adminInvites');
  }
}

export async function createAdminInvite(
  superAdminUid: string,
  input: { name: string; email: string; opd: string }
): Promise<AdminInviteRecord> {
  const inviteId = sanitizeId('adm');
  const path = `adminInvites/${inviteId}`;
  const cleanEmail = truncateField(input.email.trim().toLowerCase(), FIELD_LIMITS.email);
  const cleanName = truncateField(input.name.trim(), FIELD_LIMITS.adminName);
  const cleanOpd = truncateField(input.opd.trim(), FIELD_LIMITS.opd);

  try {
    await setDoc(doc(db, 'adminInvites', inviteId), {
      email: cleanEmail,
      name: cleanName,
      opd: cleanOpd,
      createdBy: superAdminUid,
      createdAt: serverTimestamp(),
    });

    return {
      id: inviteId,
      email: cleanEmail,
      name: cleanName,
      opd: cleanOpd,
      createdBy: superAdminUid,
      createdAtLabel: new Date().toLocaleString('id-ID'),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function revokeAdminAccess(invite: AdminInviteRecord): Promise<void> {
  const path = `adminInvites/${invite.id}`;
  try {
    await deleteDoc(doc(db, 'adminInvites', invite.id));
    if (invite.claimedUid) {
      await deleteDoc(doc(db, 'admins', invite.claimedUid));
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
