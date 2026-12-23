import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_EMAIL_SUBJECT,
  DEFAULT_SURAT,
  DEFAULT_WA_TEMPLATE,
  FIELD_LIMITS,
  buildBulkWaLinksText,
  buildBulkWaQueue,
  buildEmailSubject,
  buildGroupWaMessage,
  buildWaMessage,
  formatTanggalIndo,
  generateParticipantsCsv,
  normalizeWA,
  parseBulkParticipants,
  sanitizeId,
  strokesToSvgPath,
  validateSurat,
} from './suratLogic';

test('formatTanggalIndo formats Indonesian dates with and without day name', () => {
  assert.equal(formatTanggalIndo('2026-12-28', true), 'Senin, 28 Desember 2026');
  assert.equal(formatTanggalIndo('2026-12-23', false), '23 Desember 2026');
  assert.equal(formatTanggalIndo('', true), '-');
  assert.equal(formatTanggalIndo('2026-02-31', true), '2026-02-31');
});

test('normalizeWA converts Indonesian phone prefixes to 62 format', () => {
  assert.equal(normalizeWA('0812-3456-7890'), '6281234567890');
  assert.equal(normalizeWA('81234567890'), '6281234567890');
  assert.equal(normalizeWA('+62 812 3456 7890'), '6281234567890');
});

test('buildWaMessage and buildEmailSubject interpolate all tokens accurately', () => {
  const msg = buildWaMessage(DEFAULT_WA_TEMPLATE, DEFAULT_SURAT, { nama: 'Yohanes Lopo' });
  assert.ok(msg.includes('Yth. Yohanes Lopo,'));
  assert.ok(msg.includes(DEFAULT_SURAT.nomor));
  assert.ok(msg.includes('Senin, 28 Desember 2026'));
  assert.ok(msg.includes(DEFAULT_SURAT.tempat));

  const subj = buildEmailSubject(DEFAULT_EMAIL_SUBJECT, DEFAULT_SURAT);
  assert.equal(
    subj,
    'Undangan Rapat: Rapat Koordinasi Evaluasi Kinerja Akhir Tahun 2026 (005/123/SETDA/2026)'
  );
});

test('validateSurat flags missing mandatory fields and passes when complete', () => {
  assert.deepEqual(validateSurat(DEFAULT_SURAT), []);
  const incomplete = { ...DEFAULT_SURAT, tujuan: '  ', cp: '', tanggalRapat: '' };
  assert.deepEqual(validateSurat(incomplete), ['Daftar Tujuan', 'Tanggal Rapat', 'Narahubung/CP']);
});

test('parseBulkParticipants handles 4-column and 2-column lines cleanly', () => {
  const raw = [
    'Budi Santoso, Bagian Umum, 081234567890, budi@kupangkab.go.id',
    'Maria Neno, 081345678901',
    '   ',
    'InvalidSingleFieldOnly',
  ].join('\n');

  const parsed = parseBulkParticipants(raw);
  assert.equal(parsed.length, 2);
  assert.deepEqual(parsed[0], {
    nama: 'Budi Santoso',
    instansi: 'Bagian Umum',
    wa: '081234567890',
    email: 'budi@kupangkab.go.id',
  });
  assert.deepEqual(parsed[1], {
    nama: 'Maria Neno',
    instansi: '',
    wa: '081345678901',
    email: '',
  });
});

test('generateParticipantsCsv includes UTF-8 BOM and properly escapes quotes', () => {
  const csv = generateParticipantsCsv([
    {
      id: 'p1',
      invitationId: 'inv1',
      ownerId: 'u1',
      nama: 'Dr. "Andi" K.',
      instansi: 'Dinas Kesehatan',
      wa: '08123456789',
      email: 'andi@kupangkab.go.id',
      status: 'Hadir',
      signaturePath: 'M10 10 L20 20',
    },
  ]);
  assert.ok(csv.startsWith('\uFEFFNo,Nama,Instansi,No WA,Email,Status,TTD Digital\n'));
  assert.ok(csv.includes('"Dr. ""Andi"" K."'));
  assert.ok(csv.includes('"Sudah TTD"'));
});

test('strokesToSvgPath encodes compact vector paths within Firestore limit', () => {
  const path = strokesToSvgPath([
    [
      { x: 10.4, y: 20.6 },
      { x: 30.2, y: 40.9 },
    ],
    [{ x: 50, y: 60 }],
  ]);
  assert.equal(path, 'M10 21 L30 41 M50 60 L51 60');
  assert.ok(path.length <= FIELD_LIMITS.signaturePath);
});

test('sanitizeId always matches Firestore path variable regex', () => {
  const id = sanitizeId('inv/bad$prefix');
  assert.match(id, /^[a-zA-Z0-9_\-]+$/);
  assert.ok(id.length <= 128);
});

test('buildGroupWaMessage replaces personal name with general group greeting', () => {
  const groupMsg = buildGroupWaMessage(DEFAULT_WA_TEMPLATE, DEFAULT_SURAT);
  assert.ok(groupMsg.includes('Yth. Bapak/Ibu Peserta Rapat,'));
  assert.ok(groupMsg.includes(DEFAULT_SURAT.acara));
});

test('buildBulkWaQueue filters participants by status, selection, and valid WA number', () => {
  const sample = [
    {
      id: '1',
      invitationId: 'i',
      ownerId: 'u',
      nama: 'A',
      instansi: 'Dinas A',
      wa: '08123456789',
      email: '',
      status: 'Belum' as const,
      signaturePath: '',
    },
    {
      id: '2',
      invitationId: 'i',
      ownerId: 'u',
      nama: 'B',
      instansi: 'Dinas B',
      wa: '08123456788',
      email: '',
      status: 'Hadir' as const,
      signaturePath: '',
    },
    {
      id: '3',
      invitationId: 'i',
      ownerId: 'u',
      nama: 'C',
      instansi: 'Dinas C',
      wa: '   ',
      email: '',
      status: 'Belum' as const,
      signaturePath: '',
    },
  ];

  assert.equal(buildBulkWaQueue(sample, 'ALL', new Set()).length, 2);
  assert.equal(buildBulkWaQueue(sample, 'BELUM', new Set()).length, 1);
  assert.equal(buildBulkWaQueue(sample, 'HADIR', new Set()).length, 1);
  assert.deepEqual(
    buildBulkWaQueue(sample, 'SELECTED', new Set(['2'])).map((p) => p.id),
    ['2']
  );
});

test('buildBulkWaLinksText outputs numbered personalized wa.me links', () => {
  const text = buildBulkWaLinksText(
    [
      {
        id: '1',
        invitationId: 'i',
        ownerId: 'u',
        nama: 'Budi',
        instansi: 'Setda',
        wa: '08123456789',
        email: '',
        status: 'Belum',
        signaturePath: '',
      },
    ],
    DEFAULT_WA_TEMPLATE,
    DEFAULT_SURAT
  );
  assert.ok(text.includes('1. Budi (Setda) — 08123456789'));
  assert.ok(text.includes('https://wa.me/628123456789?text='));
});

