import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { LogOut } from 'lucide-react';
import { AdminTab } from './components/AdminTab';
import { AuthGate } from './components/AuthGate';
import { HistoryTab } from './components/HistoryTab';
import { ParticipantsTab } from './components/ParticipantsTab';
import { PrintTab } from './components/PrintTab';
import { SignatureTab } from './components/SignatureTab';
import { SuratTab } from './components/SuratTab';
import { auth, signInWithGoogle, signOutFirebase } from './lib/firebase';
import {
  createAdminInvite,
  createInvitation,
  createParticipant,
  deleteInvitationWithParticipants,
  deleteParticipantDoc,
  listAdminDirectory,
  listInvitations,
  listParticipants,
  resolveFirebaseUserRole,
  revokeAdminAccess,
  saveParticipantSignature,
  updateInvitation,
  updateParticipantDetails,
  updateParticipantStatus,
} from './lib/firestoreService';
import type {
  AdminInviteRecord,
  AppUser,
  AttendanceStatus,
  InvitationRecord,
  Participant,
  PrintDocType,
  SuratData,
  TabId,
} from './types/surat';
import {
  DEFAULT_EMAIL_SUBJECT,
  DEFAULT_SURAT,
  DEFAULT_WA_TEMPLATE,
  DEMO_PARTICIPANTS,
  SUPER_ADMIN_EMAIL,
  sanitizeId,
} from './utils/suratLogic';

const LOGO_STORAGE_KEY = 'pemkab_kupang_kop_logo_v1';

const DEMO_USER: AppUser = {
  uid: 'demo_super_admin',
  email: SUPER_ADMIN_EMAIL,
  name: 'Super Admin (Pratinjau)',
  role: 'super_admin',
  opd: 'Semua OPD',
  isDemo: true,
};

function loadSavedLogo(): string {
  try {
    return localStorage.getItem(LOGO_STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [currentUser, setCurrentUser] = useState<AppUser | null>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('autostart') === '1') {
        return DEMO_USER;
      }
    }
    return null;
  });
  const [unauthorizedUser, setUnauthorizedUser] = useState<AppUser | null>(null);

  // Navigation & UI
  const [activeTab, setActiveTab] = useState<TabId>('surat');
  const [toast, setToast] = useState<string | null>(null);

  // Workspace Document State
  const [activeInvitationId, setActiveInvitationId] = useState<string | null>(null);
  const [surat, setSurat] = useState<SuratData>(DEFAULT_SURAT);
  const [logoUrl, setLogoUrl] = useState<string>(() => loadSavedLogo());
  const [emailSubjectTemplate, setEmailSubjectTemplate] = useState<string>(DEFAULT_EMAIL_SUBJECT);
  const [waTemplate, setWaTemplate] = useState<string>(DEFAULT_WA_TEMPLATE);
  const [participants, setParticipants] = useState<Participant[]>(DEMO_PARTICIPANTS);

  // Archive & Admin Directory State
  const [invitations, setInvitations] = useState<InvitationRecord[]>([]);
  const [adminDirectory, setAdminDirectory] = useState<AdminInviteRecord[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [savingDraft, setSavingDraft] = useState(false);

  // Print Controls
  const [printDocType, setPrintDocType] = useState<PrintDocType>('surat');
  const [blankRowCount, setBlankRowCount] = useState<number>(40);

  const notify = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2800);
    return () => clearTimeout(t);
  }, [toast]);

  // Subscribe to Firebase Auth state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      if (!fbUser) {
        setUnauthorizedUser(null);
        setCurrentUser((prev) => (prev?.isDemo ? prev : null));
        setAuthReady(true);
        return;
      }

      setAuthLoading(true);
      setAuthError(null);
      try {
        const resolved = await resolveFirebaseUserRole(fbUser);
        if (resolved.role === 'unauthorized') {
          setUnauthorizedUser(resolved);
          setCurrentUser(null);
        } else {
          setUnauthorizedUser(null);
          setCurrentUser(resolved);
          if (resolved.role === 'admin_dinas') {
            setSurat((prev) => ({ ...prev, opd: resolved.opd }));
          }
        }
      } catch (err) {
        setAuthError(
          err instanceof Error
            ? `Gagal memverifikasi peran Firebase: ${err.message}`
            : 'Gagal memverifikasi akun Firebase.'
        );
      } finally {
        setAuthLoading(false);
        setAuthReady(true);
      }
    });

    return unsubscribe;
  }, []);

  // Load Firestore data once authenticated (non-demo)
  const loadCloudWorkspace = useCallback(async (user: AppUser) => {
    if (user.isDemo) return;
    setLoadingData(true);
    try {
      const [invList, admins] = await Promise.all([
        listInvitations(user),
        user.role === 'super_admin' ? listAdminDirectory() : Promise.resolve([]),
      ]);
      setInvitations(invList);
      setAdminDirectory(admins);

      if (invList.length > 0) {
        const latest = invList[0];
        setActiveInvitationId(latest.id);
        setSurat(user.role === 'admin_dinas' ? { ...latest.surat, opd: user.opd } : latest.surat);
        setEmailSubjectTemplate(latest.emailSubjectTemplate || DEFAULT_EMAIL_SUBJECT);
        setWaTemplate(latest.waTemplate || DEFAULT_WA_TEMPLATE);
        const loadedParticipants = await listParticipants(latest.id, user);
        setParticipants(loadedParticipants);
      } else {
        setActiveInvitationId(null);
        setSurat(user.role === 'admin_dinas' ? { ...DEFAULT_SURAT, opd: user.opd } : DEFAULT_SURAT);
        setParticipants([]);
      }
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    if (currentUser && !currentUser.isDemo) {
      void loadCloudWorkspace(currentUser);
    }
  }, [currentUser, loadCloudWorkspace]);

  // Auth Actions
  const handleGoogleLogin = async () => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/popup-closed-by-user') {
        setAuthError('Jendela login Google ditutup sebelum selesai.');
      } else if (code === 'auth/unauthorized-domain') {
        setAuthError(
          'Domain belum terdaftar di Firebase Console → Authentication → Settings → Authorized domains.'
        );
      } else {
        setAuthError(err instanceof Error ? err.message : 'Login Google gagal.');
      }
      setAuthLoading(false);
    }
  };

  const handleSignOut = async () => {
    if (currentUser?.isDemo) {
      setCurrentUser(null);
      setActiveTab('surat');
      return;
    }
    await signOutFirebase();
    setCurrentUser(null);
    setUnauthorizedUser(null);
    setInvitations([]);
    setAdminDirectory([]);
    setActiveInvitationId(null);
    setActiveTab('surat');
  };

  const handleEnterDemo = () => {
    setUnauthorizedUser(null);
    setCurrentUser(DEMO_USER);
    setActiveInvitationId('inv_demo_1');
    setSurat(DEFAULT_SURAT);
    setParticipants(DEMO_PARTICIPANTS);
    setEmailSubjectTemplate(DEFAULT_EMAIL_SUBJECT);
    setWaTemplate(DEFAULT_WA_TEMPLATE);
    setInvitations([
      {
        id: 'inv_demo_1',
        ownerId: DEMO_USER.uid,
        ownerEmail: DEMO_USER.email,
        status: 'draft',
        surat: DEFAULT_SURAT,
        emailSubjectTemplate: DEFAULT_EMAIL_SUBJECT,
        waTemplate: DEFAULT_WA_TEMPLATE,
        participantCount: DEMO_PARTICIPANTS.length,
        savedAtLabel: new Date().toLocaleString('id-ID'),
        updatedAtMs: Date.now(),
        demoParticipants: DEMO_PARTICIPANTS,
      },
    ]);
  };

  // Surat Field Handlers
  const handleSuratFieldChange = <K extends keyof SuratData>(key: K, value: SuratData[K]) => {
    if (key === 'opd' && currentUser?.role === 'admin_dinas') return;
    setSurat((prev) => ({ ...prev, [key]: value }));
  };

  const handleUploadLogo = (dataUrl: string) => {
    setLogoUrl(dataUrl);
    try {
      localStorage.setItem(LOGO_STORAGE_KEY, dataUrl);
    } catch {
      // Ignore quota errors on local logo cache
    }
    notify('Logo kop surat berhasil dipasang.');
  };

  const handleResetLogo = () => {
    setLogoUrl('');
    try {
      localStorage.removeItem(LOGO_STORAGE_KEY);
    } catch {
      // Ignore storage error
    }
    notify('Logo kop surat dihapus.');
  };

  // Ensure an invitation document exists before adding participants in cloud mode
  const ensureCloudInvitation = async (): Promise<string> => {
    if (!currentUser) throw new Error('Belum login.');
    if (currentUser.isDemo) {
      return activeInvitationId || 'inv_demo_1';
    }
    if (activeInvitationId) return activeInvitationId;

    const newId = await createInvitation(
      currentUser,
      surat,
      emailSubjectTemplate,
      waTemplate,
      participants.length,
      'draft'
    );
    setActiveInvitationId(newId);
    const refreshed = await listInvitations(currentUser);
    setInvitations(refreshed);
    return newId;
  };

  // Save Draft / Archive
  const handleSaveArchive = async () => {
    if (!currentUser) return;
    setSavingDraft(true);
    try {
      if (currentUser.isDemo) {
        const id = activeInvitationId || sanitizeId('inv_demo');
        const scopedParticipants = participants.map((p) => ({ ...p, invitationId: id }));
        const nextRecord: InvitationRecord = {
          id,
          ownerId: currentUser.uid,
          ownerEmail: currentUser.email,
          status: 'draft',
          surat: { ...surat },
          emailSubjectTemplate,
          waTemplate,
          participantCount: scopedParticipants.length,
          savedAtLabel: new Date().toLocaleString('id-ID'),
          updatedAtMs: Date.now(),
          demoParticipants: scopedParticipants,
        };
        setActiveInvitationId(id);
        setParticipants(scopedParticipants);
        setInvitations((prev) => [nextRecord, ...prev.filter((i) => i.id !== id)]);
        notify('Draf dan daftar WA peserta tersimpan ke riwayat sesi lokal.');
        return;
      }

      if (activeInvitationId) {
        await updateInvitation(
          currentUser,
          activeInvitationId,
          surat,
          emailSubjectTemplate,
          waTemplate,
          participants.length,
          'draft'
        );
      } else {
        const newId = await createInvitation(
          currentUser,
          surat,
          emailSubjectTemplate,
          waTemplate,
          participants.length,
          'draft'
        );
        setActiveInvitationId(newId);
      }
      const updated = await listInvitations(currentUser);
      setInvitations(updated);
      notify('Surat undangan tersimpan ke Firebase Firestore.');
    } finally {
      setSavingDraft(false);
    }
  };

  const handleCreateNewDraft = () => {
    if (!currentUser) return;
    setActiveInvitationId(null);
    setSurat(
      currentUser.role === 'admin_dinas' ? { ...DEFAULT_SURAT, opd: currentUser.opd } : DEFAULT_SURAT
    );
    setEmailSubjectTemplate(DEFAULT_EMAIL_SUBJECT);
    setWaTemplate(DEFAULT_WA_TEMPLATE);
    setParticipants([]);
    setActiveTab('surat');
    notify('Formulir baru siap disusun.');
  };

  const handleOpenInvitation = async (inv: InvitationRecord) => {
    if (!currentUser) return;
    setActiveInvitationId(inv.id);
    setSurat(
      currentUser.role === 'admin_dinas' ? { ...inv.surat, opd: currentUser.opd } : inv.surat
    );
    setEmailSubjectTemplate(inv.emailSubjectTemplate || DEFAULT_EMAIL_SUBJECT);
    setWaTemplate(inv.waTemplate || DEFAULT_WA_TEMPLATE);
    if (currentUser.isDemo) {
      setParticipants(inv.demoParticipants ? inv.demoParticipants.map((p) => ({ ...p })) : []);
    } else {
      const list = await listParticipants(inv.id, currentUser);
      setParticipants(list);
    }
    setActiveTab('surat');
    notify('Arsip rapat beserta daftar peserta & WA dimuat ke editor.');
  };

  const handleDeleteInvitation = async (inv: InvitationRecord) => {
    if (!currentUser) return;
    if (currentUser.isDemo) {
      setInvitations((prev) => prev.filter((item) => item.id !== inv.id));
      if (activeInvitationId === inv.id) {
        setActiveInvitationId(null);
      }
      notify('Arsip dihapus dari sesi lokal.');
      return;
    }

    await deleteInvitationWithParticipants(inv.id, currentUser);
    const updated = await listInvitations(currentUser);
    setInvitations(updated);
    if (activeInvitationId === inv.id) {
      setActiveInvitationId(null);
      setParticipants([]);
    }
    notify('Arsip dihapus dari Firestore.');
  };

  const syncDemoArchiveParticipants = (invId: string | null, nextParticipants: Participant[]) => {
    if (!invId) return;
    setInvitations((prev) =>
      prev.map((item) =>
        item.id === invId
          ? {
              ...item,
              participantCount: nextParticipants.length,
              demoParticipants: nextParticipants,
            }
          : item
      )
    );
  };

  // Participant Handlers
  const handleAddParticipant = async (draft: {
    nama: string;
    instansi: string;
    wa: string;
    email: string;
  }) => {
    if (!currentUser) return;
    const nextCount = participants.length + 1;
    if (currentUser.isDemo) {
      const item: Participant = {
        id: sanitizeId('prt_demo'),
        invitationId: activeInvitationId || 'inv_demo_1',
        ownerId: currentUser.uid,
        ...draft,
        status: 'Belum',
        signaturePath: '',
      };
      const nextList = [...participants, item];
      setParticipants(nextList);
      syncDemoArchiveParticipants(activeInvitationId, nextList);
      notify('Peserta ditambahkan.');
      return;
    }

    const invId = await ensureCloudInvitation();
    const created = await createParticipant(invId, currentUser.uid, draft, nextCount);
    setParticipants((prev) => [...prev, created]);
    setInvitations((prev) =>
      prev.map((item) => (item.id === invId ? { ...item, participantCount: nextCount } : item))
    );
    notify('Peserta disimpan ke Firestore.');
  };

  const handleBulkAddParticipants = async (
    drafts: { nama: string; instansi: string; wa: string; email: string }[]
  ) => {
    if (!currentUser) return;
    if (currentUser.isDemo) {
      const added: Participant[] = drafts.map((d) => ({
        id: sanitizeId('prt_demo'),
        invitationId: activeInvitationId || 'inv_demo_1',
        ownerId: currentUser.uid,
        ...d,
        status: 'Belum',
        signaturePath: '',
      }));
      const nextList = [...participants, ...added];
      setParticipants(nextList);
      syncDemoArchiveParticipants(activeInvitationId, nextList);
      notify(`${added.length} peserta berhasil di-import.`);
      return;
    }

    const invId = await ensureCloudInvitation();
    const createdList: Participant[] = [];
    let count = participants.length;
    for (const d of drafts) {
      count += 1;
      const created = await createParticipant(invId, currentUser.uid, d, count);
      createdList.push(created);
    }
    setParticipants((prev) => [...prev, ...createdList]);
    setInvitations((prev) =>
      prev.map((item) => (item.id === invId ? { ...item, participantCount: count } : item))
    );
    notify(`${createdList.length} peserta di-import ke Firestore.`);
  };

  const handleEditParticipant = async (
    id: string,
    draft: { nama: string; instansi: string; wa: string; email: string }
  ) => {
    if (!currentUser) return;
    const nextList = participants.map((p) => (p.id === id ? { ...p, ...draft } : p));
    setParticipants(nextList);
    if (currentUser.isDemo) {
      syncDemoArchiveParticipants(activeInvitationId, nextList);
    } else if (activeInvitationId) {
      await updateParticipantDetails(activeInvitationId, id, draft);
    }
    notify('Data peserta diperbarui.');
  };

  const handleUpdateStatus = async (id: string, status: AttendanceStatus) => {
    if (!currentUser) return;
    const nextList = participants.map((p) => (p.id === id ? { ...p, status } : p));
    setParticipants(nextList);
    if (currentUser.isDemo) {
      syncDemoArchiveParticipants(activeInvitationId, nextList);
    } else if (activeInvitationId) {
      await updateParticipantStatus(activeInvitationId, id, status);
    }
  };

  const handleDeleteParticipant = async (id: string) => {
    if (!currentUser) return;
    const nextList = participants.filter((p) => p.id !== id);
    const nextCount = nextList.length;
    setParticipants(nextList);
    if (currentUser.isDemo) {
      syncDemoArchiveParticipants(activeInvitationId, nextList);
    } else if (activeInvitationId) {
      await deleteParticipantDoc(activeInvitationId, id, nextCount);
      setInvitations((prev) =>
        prev.map((item) =>
          item.id === activeInvitationId ? { ...item, participantCount: nextCount } : item
        )
      );
    }
    notify('Peserta dihapus.');
  };

  const handleSaveSignature = async (participantId: string, signaturePath: string) => {
    if (!currentUser) return;
    const nextList = participants.map((p) =>
      p.id === participantId ? { ...p, signaturePath, status: 'Hadir' as const } : p
    );
    setParticipants(nextList);
    if (currentUser.isDemo) {
      syncDemoArchiveParticipants(activeInvitationId, nextList);
    } else if (activeInvitationId) {
      await saveParticipantSignature(activeInvitationId, participantId, signaturePath);
    }
    notify('Tanda tangan digital disimpan dan status ditandai Hadir.');
  };

  // Super Admin Directory Handlers
  const handleAddAdmin = async (input: { name: string; email: string; opd: string }) => {
    if (!currentUser || currentUser.role !== 'super_admin') return;
    if (currentUser.isDemo) {
      setAdminDirectory((prev) => [
        {
          id: sanitizeId('adm_demo'),
          email: input.email,
          name: input.name,
          opd: input.opd,
          createdBy: currentUser.uid,
          createdAtLabel: new Date().toLocaleString('id-ID'),
        },
        ...prev,
      ]);
      notify('Admin Dinas ditambahkan (mode pratinjau).');
      return;
    }

    const created = await createAdminInvite(currentUser.uid, input);
    setAdminDirectory((prev) => [created, ...prev]);
    notify('Admin Dinas terdaftar di Firebase.');
  };

  const handleRevokeAdmin = async (invite: AdminInviteRecord) => {
    if (!currentUser || currentUser.role !== 'super_admin') return;
    if (currentUser.isDemo) {
      setAdminDirectory((prev) => prev.filter((a) => a.id !== invite.id));
      notify('Akses Admin Dinas dicabut.');
      return;
    }

    await revokeAdminAccess(invite);
    setAdminDirectory((prev) => prev.filter((a) => a.id !== invite.id));
    notify('Akses Admin Dinas dicabut dari Firebase.');
  };

  if (!authReady && !currentUser) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <p className="text-sm text-slate-600">Memuat autentikasi Firebase...</p>
      </div>
    );
  }

  if (!currentUser) {
    return (
      <AuthGate
        loading={authLoading}
        authError={authError}
        unauthorizedUser={unauthorizedUser}
        onGoogleLogin={handleGoogleLogin}
        onSignOut={handleSignOut}
        onEnterDemo={handleEnterDemo}
      />
    );
  }

  const navItems: { id: TabId; label: string }[] = [
    { id: 'surat', label: 'Surat Undangan' },
    { id: 'wa', label: 'WA & Email' },
    { id: 'ttd', label: 'Daftar Hadir' },
    { id: 'print', label: 'Cetak PDF' },
    { id: 'riwayat', label: 'Riwayat' },
  ];
  if (currentUser.role === 'super_admin') {
    navItems.push({ id: 'admin', label: 'Kelola Admin' });
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="no-print fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-lg bg-slate-900 text-white text-xs font-medium shadow-lg"
        >
          {toast}
        </div>
      )}

      {/* Top Bar — Clean 3-Zone Contract */}
      <header className="no-print bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-6">
          {/* Zone 1: Single-line Brand Wordmark */}
          <span className="text-sm sm:text-base font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
            E-Undangan Kupang
          </span>

          {/* Zone 2: Clean Single-Line Navigation */}
          <nav
            aria-label="Navigasi utama"
            className="hidden md:flex items-center gap-5 overflow-x-auto"
          >
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`py-4 text-xs font-semibold whitespace-nowrap shrink-0 border-b-2 transition-colors ${
                    active
                      ? 'border-emerald-700 text-emerald-800'
                      : 'border-transparent text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Primary Account Action */}
          <div className="flex items-center gap-3 shrink-0">
            <span className="hidden lg:inline text-xs text-slate-500 truncate max-w-[180px]">
              {currentUser.role === 'super_admin' ? 'Super Admin' : currentUser.opd}
            </span>
            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 whitespace-nowrap shrink-0 transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              Keluar
            </button>
          </div>
        </div>

        {/* Mobile Tab Strip (compact, single-row horizontal scroll) */}
        <nav
          aria-label="Navigasi mobile"
          className="md:hidden border-t border-slate-200 bg-slate-50 px-3 py-1.5 flex items-center gap-1.5 overflow-x-auto"
        >
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'bg-emerald-700 text-white'
                    : 'text-slate-600 hover:bg-white hover:text-slate-900'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {currentUser.isDemo && (
          <div className="no-print mb-5 rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-amber-900">
            <span>
              Anda berada di <strong>Mode Pratinjau Lokal</strong>. Masuk dengan akun Google untuk
              menyimpan surat, daftar hadir, dan hak akses OPD secara permanen ke Firebase.
            </span>
            <button
              type="button"
              onClick={() => {
                setCurrentUser(null);
              }}
              className="font-semibold text-amber-950 underline whitespace-nowrap self-start sm:self-auto"
            >
              Buka Layar Login Firebase
            </button>
          </div>
        )}

        {activeTab === 'surat' && (
          <SuratTab
            surat={surat}
            participants={participants}
            logoUrl={logoUrl}
            opdLocked={currentUser.role === 'admin_dinas'}
            saving={savingDraft}
            onChangeField={handleSuratFieldChange}
            onUploadLogo={handleUploadLogo}
            onResetLogo={handleResetLogo}
            onSaveDraft={() => void handleSaveArchive()}
          />
        )}

        {activeTab === 'wa' && (
          <ParticipantsTab
            key={activeInvitationId || 'new-draft'}
            surat={surat}
            participants={participants}
            emailSubjectTemplate={emailSubjectTemplate}
            waTemplate={waTemplate}
            onChangeEmailSubject={setEmailSubjectTemplate}
            onChangeWaTemplate={setWaTemplate}
            onAddParticipant={handleAddParticipant}
            onBulkAddParticipants={handleBulkAddParticipants}
            onEditParticipant={handleEditParticipant}
            onUpdateStatus={handleUpdateStatus}
            onDeleteParticipant={handleDeleteParticipant}
            onNotify={notify}
          />
        )}

        {activeTab === 'ttd' && (
          <SignatureTab participants={participants} onSaveSignature={handleSaveSignature} />
        )}

        {activeTab === 'print' && (
          <PrintTab
            surat={surat}
            participants={participants}
            logoUrl={logoUrl}
            docType={printDocType}
            blankRowCount={blankRowCount}
            onChangeDocType={setPrintDocType}
            onChangeBlankRowCount={setBlankRowCount}
          />
        )}

        {activeTab === 'riwayat' && (
          <HistoryTab
            invitations={invitations}
            activeInvitationId={activeInvitationId}
            loading={loadingData}
            saving={savingDraft}
            isDemo={currentUser.isDemo}
            onSaveCurrent={() => void handleSaveArchive()}
            onCreateNew={handleCreateNewDraft}
            onOpenInvitation={(inv) => void handleOpenInvitation(inv)}
            onDeleteInvitation={(inv) => void handleDeleteInvitation(inv)}
          />
        )}

        {activeTab === 'admin' && currentUser.role === 'super_admin' && (
          <AdminTab
            admins={adminDirectory}
            loading={loadingData}
            isDemo={currentUser.isDemo}
            onAddAdmin={handleAddAdmin}
            onRevokeAdmin={handleRevokeAdmin}
          />
        )}
      </main>
    </div>
  );
}
