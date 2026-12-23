import type { Participant, PrintDocType, SuratData } from '../types/surat';
import { formatTanggalIndo } from '../utils/suratLogic';

interface DocumentPaperProps {
  surat: SuratData;
  participants: Participant[];
  logoUrl: string;
  docType: PrintDocType;
  blankRowCount?: number;
}

export function DocumentPaper({
  surat,
  participants,
  logoUrl,
  docType,
  blankRowCount = 40,
}: DocumentPaperProps) {
  if (docType === 'surat') {
    const isBupati = surat.tipeTtd === 'bupati';

    return (
      <div className="a4-paper" data-testid="a4-surat-document">
        {/* Kop Surat */}
        {isBupati ? (
          <div style={{ textAlign: 'center' }}>
            {logoUrl && (
              <div style={{ marginBottom: '6px', display: 'flex', justifyContent: 'center' }}>
                <img
                  src={logoUrl}
                  alt="Logo Pemerintah Kabupaten Kupang"
                  referrerPolicy="no-referrer"
                  style={{ width: '68px', height: '68px', objectFit: 'contain' }}
                />
              </div>
            )}
            <div style={{ fontSize: '15pt', fontWeight: 'bold', textTransform: 'uppercase' }}>
              BUPATI KUPANG
            </div>
          </div>
        ) : (
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            {logoUrl && (
              <img
                src={logoUrl}
                alt="Logo Pemerintah Kabupaten Kupang"
                referrerPolicy="no-referrer"
                style={{ width: '68px', height: '68px', objectFit: 'contain' }}
              />
            )}
            <div style={{ flex: 1, textAlign: 'center' }}>
              <div style={{ fontSize: '13pt', fontWeight: 'bold', textTransform: 'uppercase' }}>
                PEMERINTAH KABUPATEN KUPANG
              </div>
              <div style={{ fontSize: '15pt', fontWeight: 'bold', textTransform: 'uppercase' }}>
                {surat.opd}
              </div>
              <div style={{ fontSize: '9.5pt' }}>{surat.alamatKop}</div>
            </div>
          </div>
        )}

        <div className="kop-divider" />

        {/* Kepala Surat */}
        <table className="borderless-table" style={{ marginBottom: '14px' }}>
          <tbody>
            <tr>
              <td style={{ width: '78px' }}>Nomor</td>
              <td style={{ width: '12px' }}>:</td>
              <td>{surat.nomor}</td>
              <td style={{ textAlign: 'right', whiteSpace: 'nowrap', paddingLeft: '12px' }}>
                Oelamasi, {formatTanggalIndo(surat.tanggalSurat, false)}
              </td>
            </tr>
            <tr>
              <td>Sifat</td>
              <td>:</td>
              <td colSpan={2}>{surat.sifat}</td>
            </tr>
            <tr>
              <td>Lampiran</td>
              <td>:</td>
              <td colSpan={2}>{surat.lampiran}</td>
            </tr>
            <tr>
              <td>Hal</td>
              <td>:</td>
              <td colSpan={2}>
                <strong>{surat.hal}</strong>
              </td>
            </tr>
          </tbody>
        </table>

        {/* Tujuan */}
        <div style={{ marginBottom: '14px' }}>
          Kepada Yth.
          <br />
          <strong>{surat.tujuan}</strong>
          <br />
          di –
          <br />
          <span style={{ paddingLeft: '28px' }}>Tempat</span>
        </div>

        {/* Isi Surat */}
        <p style={{ textAlign: 'justify', marginBottom: '10px' }}>
          Dengan hormat, dalam rangka pelaksanaan kegiatan dimaksud, bersama ini kami mengundang
          Bapak/Ibu untuk hadir pada:
        </p>

        <table
          className="borderless-table"
          style={{ margin: '0 0 12px 20px', width: 'calc(100% - 20px)' }}
        >
          <tbody>
            <tr>
              <td style={{ width: '112px' }}>Hari / Tanggal</td>
              <td style={{ width: '12px' }}>:</td>
              <td>{formatTanggalIndo(surat.tanggalRapat, true)}</td>
            </tr>
            <tr>
              <td>Pukul</td>
              <td>:</td>
              <td>{surat.jam}</td>
            </tr>
            <tr>
              <td>Tempat</td>
              <td>:</td>
              <td>{surat.tempat}</td>
            </tr>
            <tr>
              <td>Acara</td>
              <td>:</td>
              <td>
                <strong>{surat.acara}</strong>
              </td>
            </tr>
          </tbody>
        </table>

        {surat.dokumen.trim() && (
          <p style={{ marginBottom: '8px' }}>
            Dimohon membawa/menyiapkan kelengkapan: <strong>{surat.dokumen}</strong>.
          </p>
        )}

        <p style={{ textAlign: 'justify', marginBottom: '18px' }}>
          Demikian undangan ini disampaikan. Untuk konfirmasi kehadiran dapat menghubungi
          narahubung: <strong>{surat.cp}</strong>. Atas perhatian dan kehadirannya diucapkan
          terima kasih.
        </p>

        {/* Blok Penandatangan */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '24px' }}>
          {isBupati ? (
            <div style={{ width: '230px', maxWidth: '100%', textAlign: 'center' }}>
              <div>Oelamasi, {formatTanggalIndo(surat.tanggalSurat, false)}</div>
              <div style={{ fontWeight: 'bold', marginTop: '4px' }}>BUPATI KUPANG,</div>
              <div style={{ height: '65px' }} />
              <div style={{ fontWeight: 'bold', textDecoration: 'underline' }}>{surat.namaTtd}</div>
            </div>
          ) : (
            <div style={{ width: '250px', maxWidth: '100%', textAlign: 'left' }}>
              <div>Oelamasi, {formatTanggalIndo(surat.tanggalSurat, false)}</div>
              <div style={{ marginTop: '4px' }}>{surat.jabatanTtd},</div>
              <div style={{ height: '65px' }} />
              <div style={{ fontWeight: 'bold', textDecoration: 'underline' }}>{surat.namaTtd}</div>
              <div>{surat.pangkatTtd}</div>
              <div>NIP. {surat.nipTtd}</div>
            </div>
          )}
        </div>

        {/* Halaman 2: Lampiran Daftar Undangan */}
        {participants.length > 0 && (
          <div className="page-break">
            <div style={{ fontWeight: 'bold', fontSize: '11pt', marginBottom: '8px' }}>
              LAMPIRAN SURAT UNDANGAN
            </div>
            <table className="borderless-table" style={{ marginBottom: '12px', fontSize: '10.5pt' }}>
              <tbody>
                <tr>
                  <td style={{ width: '90px' }}>Nomor</td>
                  <td style={{ width: '12px' }}>:</td>
                  <td>{surat.nomor}</td>
                </tr>
                <tr>
                  <td>Tanggal</td>
                  <td>:</td>
                  <td>{formatTanggalIndo(surat.tanggalSurat, false)}</td>
                </tr>
                <tr>
                  <td>Perihal</td>
                  <td>:</td>
                  <td>{surat.hal}</td>
                </tr>
              </tbody>
            </table>
            <table className="print-table">
              <thead>
                <tr>
                  <th style={{ width: '36px' }}>No</th>
                  <th>Nama Peserta</th>
                  <th>Instansi / Jabatan</th>
                  <th>No. WhatsApp</th>
                </tr>
              </thead>
              <tbody>
                {participants.map((p, idx) => (
                  <tr key={p.id}>
                    <td style={{ textAlign: 'center' }}>{idx + 1}</td>
                    <td>{p.nama}</td>
                    <td>{p.instansi || '-'}</td>
                    <td style={{ fontFamily: 'monospace' }}>{p.wa}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    );
  }

  // Daftar Hadir Otomatis atau Kosong
  return (
    <div className="a4-paper" data-testid="a4-hadir-document">
      <div
        style={{
          textAlign: 'center',
          borderBottom: '2px solid #000',
          paddingBottom: '8px',
          marginBottom: '12px',
        }}
      >
        <h2 style={{ fontSize: '16pt', fontWeight: 'bold', margin: 0 }}>DAFTAR HADIR RAPAT</h2>
        <div style={{ fontSize: '10pt' }}>{surat.opd} — KABUPATEN KUPANG</div>
      </div>

      <table className="borderless-table" style={{ marginBottom: '12px', fontSize: '10.5pt' }}>
        <tbody>
          <tr>
            <td style={{ width: '120px' }}>Acara</td>
            <td style={{ width: '12px' }}>:</td>
            <td>{surat.acara}</td>
          </tr>
          <tr>
            <td>Hari / Tanggal</td>
            <td>:</td>
            <td>{formatTanggalIndo(surat.tanggalRapat, true)}</td>
          </tr>
          <tr>
            <td>Pukul</td>
            <td>:</td>
            <td>{surat.jam}</td>
          </tr>
          <tr>
            <td>Tempat</td>
            <td>:</td>
            <td>{surat.tempat}</td>
          </tr>
        </tbody>
      </table>

      <table className="print-table">
        <thead>
          <tr>
            <th style={{ width: '36px' }}>No</th>
            <th>Nama Lengkap</th>
            <th>Instansi / Jabatan</th>
            <th>No. WA</th>
            <th style={{ width: '140px' }}>Tanda Tangan</th>
          </tr>
        </thead>
        <tbody>
          {docType === 'hadir_auto'
            ? participants.map((p, idx) => (
                <tr key={p.id}>
                  <td style={{ textAlign: 'center' }}>{idx + 1}</td>
                  <td>{p.nama}</td>
                  <td>{p.instansi || '-'}</td>
                  <td style={{ fontFamily: 'monospace' }}>{p.wa}</td>
                  <td style={{ textAlign: 'center', height: '44px' }}>
                    {p.signaturePath ? (
                      <svg
                        viewBox="0 0 400 180"
                        style={{ height: '36px', width: '96px', margin: '0 auto', display: 'block' }}
                        aria-label={`Tanda tangan ${p.nama}`}
                      >
                        <path
                          d={p.signaturePath}
                          fill="none"
                          stroke="#0f172a"
                          strokeWidth="3.2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    ) : (
                      <span>{idx + 1}.</span>
                    )}
                  </td>
                </tr>
              ))
            : Array.from({ length: blankRowCount }, (_, idx) => (
                <tr key={idx} style={{ height: '34px' }}>
                  <td style={{ textAlign: 'center' }}>{idx + 1}</td>
                  <td />
                  <td />
                  <td />
                  <td style={{ paddingLeft: idx % 2 === 0 ? '6px' : '45%' }}>{idx + 1}.</td>
                </tr>
              ))}
        </tbody>
      </table>
    </div>
  );
}
