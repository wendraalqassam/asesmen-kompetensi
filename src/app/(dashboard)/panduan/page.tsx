import Link from "next/link";
import {
  BarChart3,
  Bell,
  CheckCircle2,
  ClipboardCheck,
  ClipboardList,
  Database,
  Download,
  FileSignature,
  FileText,
  KeyRound,
  LayoutDashboard,
  ListChecks,
  Palette,
  Save,
  ScrollText,
  Settings2,
  Shuffle,
  SlidersHorizontal,
  UserCog,
  Users,
  type LucideIcon,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DiagramAlur } from "@/features/panduan/components/diagram-alur";
import { peranAktif } from "@/features/auth/peran-aktif";
import { adalahAdmin, type Role } from "@/lib/types";

interface SeksiPanduan {
  judul: string;
  icon: LucideIcon;
  deskripsi: string;
  poin?: string[];
  href?: string;
}

const PANDUAN_ADMIN: SeksiPanduan[] = [
  {
    judul: "Kegiatan Asesmen & Target Jabatan",
    icon: ClipboardList,
    deskripsi:
      "Satu Kegiatan adalah satu batch asesmen (mis. seleksi triwulan ini) yang bisa mencakup lebih dari satu Target Jabatan sekaligus.",
    poin: [
      "Buat Kegiatan: isi judul, tujuan, dan tanggal pelaksanaan — jabatan & level standarnya BELUM diisi di sini.",
      "Buka detail Kegiatan, lalu Tambah Target Jabatan (nama jabatan) untuk tiap posisi yang dites — satu Kegiatan bisa punya banyak Target Jabatan, masing-masing berjalan dan bisa difinalisasi sendiri-sendiri.",
      "Tabel daftar Kegiatan bisa dicari (judul), diurutkan (tanggal/judul), dan berpaginasi kalau sudah banyak.",
      "Tiap Target Jabatan punya tab: Matriks, Skor Kompetensi, Penugasan Asesor, Nilai SJT (atau Nilai APK), Rekap Hasil.",
    ],
    href: "/kegiatan",
  },
  {
    judul: "Matriks Target Jabatan",
    icon: Settings2,
    deskripsi:
      "Atur semua yang menentukan cara Target Jabatan ini dinilai — semuanya tersimpan otomatis, kecuali Nama Jabatan/Level Standar yang pakai tombol Simpan.",
    poin: [
      "Pengaturan: Nama Jabatan (bebas diubah kapan saja) dan Level Standar (dipakai sbg pembagi saat menghitung JPM) — terkunci begitu statusnya naik ke \"berlangsung\".",
      "Metode: pilih metode simulasi yang dipakai (SJT, Analisa Kasus, LGD, In-Tray, Wawancara Kompetensi) — tanpa bobot, bobotnya diatur di card Bobot Penilaian.",
      "Kompetensi Simulasi: pilih kompetensi dari katalog Master Data yang relevan untuk jabatan ini — tidak harus semua.",
      "Peserta: tambah satu-satu atau impor massal dari Excel (template otomatis, ada deteksi NIP duplikat/sudah terdaftar) — tabelnya bisa dicari, diurutkan, dan berpaginasi.",
    ],
  },
  {
    judul: "Bobot Penilaian",
    icon: SlidersHorizontal,
    deskripsi:
      "Menentukan berapa persen bobot tiap metode untuk tiap kompetensi — satu kompetensi bisa dinilai beberapa metode dengan bobot yang berbeda-beda.",
    poin: [
      "Bentuknya matrix: baris kompetensi (dikelompokkan per kategori Manajerial/Sosial Kultural/Teknis), kolom metode.",
      "Sel kosong berarti metode itu tidak menilai kompetensi itu sama sekali — isi angka kalau memang menilai.",
      "Kolom Total di ujung kanan harus tepat 100% per baris (dijumlah dari semua metode yang mencakup kompetensi itu) — kalau belum, angkanya jadi merah dan finalisasi Target Jabatan akan ditolak sampai dibetulkan.",
      "Kolom Level di tabel ini juga bisa langsung diedit sbg jalan pintas dari card Pengaturan — keduanya saling sinkron.",
      "Nilai awalnya mengikuti kamus Bobot Default di Master Data, tinggal disesuaikan kalau perlu.",
    ],
  },
  {
    judul: "Skor Kompetensi",
    icon: ListChecks,
    deskripsi: "Atur kriteria penilaian (Skala Nilai) yang dipakai asesor saat menilai tiap kompetensi.",
    poin: [
      "Skala Nilai berisi beberapa kriteria dengan skornya masing-masing — asesor tinggal memilih salah satu saat menilai, bukan mengetik angka manual.",
      "Bisa otomatis terisi dari Skala Nilai Default (diatur di Master Data) saat Target Jabatan baru dibuat.",
      "Kalau semua kompetensi sudah punya Skala Nilai, opsi Buat Skala Nilai baru otomatis disembunyikan.",
    ],
  },
  {
    judul: "Penugasan Asesor",
    icon: Shuffle,
    deskripsi: "Tentukan asesor yang menangani tiap peserta untuk tiap metode simulasi (SJT tidak perlu asesor, diinput Admin sendiri).",
    poin: [
      "Satu peserta-metode ditangani tepat satu asesor.",
      "Tabelnya bisa dicari (nama/NIP), diurutkan, dan berpaginasi kalau peserta banyak.",
    ],
  },
  {
    judul: "Input Skor SJT",
    icon: ClipboardCheck,
    deskripsi: "SJT (Situational Judgement Test) dinilai dari hasil tes eksternal — Admin yang input skornya langsung, bukan asesor.",
    poin: [
      "Input manual per peserta: isi skor 0-5 tiap kompetensi lalu klik Simpan di baris itu.",
      "Atau impor massal dari Excel: unduh template (sudah terisi NIP/nama peserta beserta skor yang sudah ada), lengkapi kolom yang kosong, unggah lagi — sistem mencocokkan lewat NIP dan memvalidasi rentang skor sebelum benar-benar disimpan.",
      "Skor SJT tidak terkunci — bisa dikoreksi kapan saja, beda dari penilaian asesor yang terkunci setelah submit.",
    ],
  },
  {
    judul: "Rekap Hasil",
    icon: BarChart3,
    deskripsi: "Pantau capaian skor tiap peserta, cari/urutkan/telusuri per halaman, dan unduh rekap resminya.",
    poin: [
      "Badge \"Hasil Sementara (live)\" berarti angkanya masih bisa berubah selama penilaian berjalan; \"Hasil Final\" berarti sudah jadi snapshot permanen.",
      "Tabel bisa dicari (nama), diurutkan (Total Skor/JPM/Rekomendasi), dan berpaginasi.",
      "Unduh Excel berisi 2 sheet: Rekap (identitas lengkap peserta + capaian tiap kompetensi + rekomendasi) dan Detail Penilaian (skor, kriteria yang dipilih, serta evidence/narasi tiap asesor per metode-kompetensi).",
      "Setelah difinalisasi, ajukan tanda tangan dokumen resmi ke Pimpinan lewat tombol di halaman ini.",
    ],
  },
  {
    judul: "Master Data",
    icon: Database,
    deskripsi: "Kelola data acuan yang jadi titik awal (default) tiap Target Jabatan baru — mengubahnya di sini TIDAK memengaruhi Target Jabatan yang sudah ada.",
    poin: [
      "Kompetensi: tambah kompetensi baru (kode, nama, kategori Manajerial/Sosial Kultural/Teknis), nonaktifkan yang sudah tidak dipakai (bukan hapus permanen).",
      "Bobot Default: atur bobot default tiap metode per kompetensi lewat dialog \"Atur Bobot per Kompetensi\" — dipakai sbg nilai awal Bobot Penilaian saat Target Jabatan baru dibuat.",
      "Skala Nilai Default: template kriteria & skor yang otomatis disalin ke Target Jabatan baru.",
    ],
    href: "/master",
  },
  {
    judul: "Manajemen Pengguna",
    icon: UserCog,
    deskripsi: "Kelola akun Asesor dan Pimpinan.",
    poin: [
      "Buat/impor akun Asesor & Pimpinan — sistem mengirim kredensial login otomatis lewat email.",
      "Reset password pengguna bila diperlukan.",
      "Akun Admin baru hanya bisa dibuat oleh Super Admin.",
    ],
    href: "/pengguna",
  },
  {
    judul: "Pengaturan Tampilan",
    icon: Palette,
    deskripsi: "Pilih tema warna aplikasi yang berlaku untuk seluruh instansi.",
    poin: ["Mode terang/gelap tetap jadi preferensi masing-masing pengguna."],
    href: "/pengaturan/tema",
  },
  {
    judul: "Pengaturan Notifikasi",
    icon: Bell,
    deskripsi: "Atur pengiriman notifikasi email (SMTP) dan WhatsApp.",
    poin: ["Pilih provider WhatsApp: wwebjs (scan QR, gratis) atau official (WhatsApp Business Cloud API)."],
    href: "/pengaturan/notifikasi",
  },
  {
    judul: "Audit Log",
    icon: ScrollText,
    deskripsi: "Telusuri riwayat aktivitas penting seluruh pengguna aplikasi — siapa melakukan perubahan apa dan kapan.",
    href: "/audit",
  },
];

const PANDUAN_ASESOR: SeksiPanduan[] = [
  {
    judul: "Penilaian Saya",
    icon: Users,
    deskripsi: "Lihat semua tugas penilaian yang ditugaskan kepada Anda, dikelompokkan per Kegiatan → Target Jabatan → Metode.",
    poin: [
      "Treeview menampilkan peserta, metode simulasi, dan status pengerjaan (Belum/Draf/Selesai).",
      "Klik ikon panah di baris peserta paling detail untuk membuka form penilaiannya.",
    ],
    href: "/penilaian",
  },
  {
    judul: "Isi Lembar Penilaian",
    icon: FileText,
    deskripsi: "Nilai peserta per kompetensi sesuai metode yang jadi tugas Anda.",
    poin: [
      "Pilih salah satu kriteria dari Skala Nilai yang tersedia — skornya sudah ditentukan, Anda tidak mengetik angka manual.",
      "Isi Evidence (catatan/narasi pengamatan) sbg bukti penilaian — bisa diformat (tebal/miring/daftar) lewat editor.",
    ],
  },
  {
    judul: "Simpan Draf",
    icon: Save,
    deskripsi: "Penilaian bisa dikerjakan bertahap — simpan sebagai draf kapan saja sebelum yakin untuk submit.",
  },
  {
    judul: "Submit Penilaian",
    icon: CheckCircle2,
    deskripsi: "Kunci penilaian setelah selesai dan yakin.",
    poin: ["Setelah submit, penilaian terkunci dan tidak bisa diubah lagi — pastikan sudah benar sebelum submit."],
  },
  {
    judul: "Rekap Live Score",
    icon: BarChart3,
    deskripsi: "Pantau skor live SEMUA peserta (bukan cuma yang jadi tugas Anda) pada tiap Target Jabatan yang Anda tangani.",
    poin: ["Berguna untuk melihat progres keseluruhan batch asesmen, bukan cuma progres penilaian pribadi Anda."],
    href: "/penilaian/livescore",
  },
];

const PANDUAN_PIMPINAN: SeksiPanduan[] = [
  {
    judul: "Dashboard Hasil",
    icon: LayoutDashboard,
    deskripsi: "Ringkasan kegiatan asesmen tersedia di halaman Dashboard.",
    href: "/dashboard",
  },
  {
    judul: "Kotak Tanda Tangan",
    icon: FileSignature,
    deskripsi: "Dokumen resmi yang diajukan Admin (rekap final, berita acara) menunggu tanda tangan Anda di sini.",
    href: "/tanda-tangan",
  },
  {
    judul: "Tanda Tangan Digital",
    icon: KeyRound,
    deskripsi: "Demi keamanan, aksi tanda tangan meminta Anda memasukkan ulang password (re-autentikasi) sebelum dokumen ditandatangani.",
    poin: ["Semua aksi tanda tangan tercatat di audit log."],
  },
  {
    judul: "Unduh Dokumen Resmi",
    icon: Download,
    deskripsi: "Setelah ditandatangani, dokumen PDF resmi bisa diunduh.",
    poin: ["Setiap dokumen dilengkapi QR code untuk verifikasi keaslian."],
  },
];

const FAQ: { pertanyaan: string; jawaban: string }[] = [
  {
    pertanyaan: "Lupa password?",
    jawaban: "Hubungi Admin/Sekretariat — password Anda bisa direset lewat menu Manajemen Pengguna.",
  },
  {
    pertanyaan: "Kenapa penilaian yang sudah saya submit tidak bisa diubah?",
    jawaban: "Penilaian yang sudah di-submit otomatis terkunci untuk menjaga integritas hasil — beda dari skor SJT yang boleh dikoreksi kapan saja karena sifatnya transkripsi dari tes eksternal, bukan atestasi personal asesor.",
  },
  {
    pertanyaan: "Kenapa Level Standar/Metode/Bobot Penilaian di Target Jabatan tidak bisa diubah lagi?",
    jawaban: "Semua pengaturan itu terkunci begitu status Target Jabatan naik ke \"berlangsung\", supaya perubahan konfigurasi tidak mengacaukan penilaian yang sudah mulai berjalan.",
  },
  {
    pertanyaan: "Kenapa Target Jabatan tidak bisa difinalisasi?",
    jawaban: "Ada dua kemungkinan: masih ada peserta yang penilaiannya belum lengkap, atau ada kompetensi di card Bobot Penilaian yang total bobotnya belum tepat 100%. Kedua hal itu perlu dibereskan dulu sebelum finalisasi diizinkan.",
  },
  {
    pertanyaan: "Kenapa menu yang saya lihat berbeda dengan rekan kerja?",
    jawaban: "Menu yang tampil menyesuaikan peran (role) akun Anda: Admin, Asesor, atau Pimpinan.",
  },
  {
    pertanyaan: "Bagaimana memastikan dokumen yang saya terima asli?",
    jawaban: "Setiap dokumen resmi yang sudah ditandatangani memiliki QR code verifikasi yang bisa dipindai untuk memastikan keasliannya.",
  },
];

const GRUP_PANDUAN: { value: Role; label: string; seksi: SeksiPanduan[] }[] = [
  { value: "admin", label: "Admin", seksi: PANDUAN_ADMIN },
  { value: "asesor", label: "Asesor", seksi: PANDUAN_ASESOR },
  { value: "pimpinan", label: "Pimpinan", seksi: PANDUAN_PIMPINAN },
];

function grupUntukRole(role: Role) {
  if (adalahAdmin(role)) return GRUP_PANDUAN; // superuser: lihat panduan semua peran
  return GRUP_PANDUAN.filter((g) => g.value === role);
}

export default async function PanduanPage() {
  const role = await peranAktif();
  const grup = grupUntukRole(role);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Panduan Penggunaan</h1>
        <p className="text-sm text-muted-foreground">Langkah-langkah menggunakan aplikasi sesuai peran Anda.</p>
      </div>

      <Tabs defaultValue={grup[0].value}>
        <TabsList>
          {grup.map((g) => (
            <TabsTrigger key={g.value} value={g.value}>
              {g.label}
            </TabsTrigger>
          ))}
          <TabsTrigger value="alur">Alur Kerja</TabsTrigger>
          <TabsTrigger value="faq">FAQ</TabsTrigger>
        </TabsList>

        {grup.map((g) => (
          <TabsContent key={g.value} value={g.value} className="flex flex-col gap-4">
            {g.seksi.map((s) => (
              <SeksiCard key={s.judul} {...s} />
            ))}
          </TabsContent>
        ))}

        <TabsContent value="alur" className="flex flex-col gap-4">
          <p className="text-sm text-muted-foreground">
            Alur end-to-end aplikasi lintas peran — geser (drag kosong) &amp; scroll utk pan/zoom. Warna aksen kiri
            tiap kartu menandakan siapa yang menjalankannya.
          </p>
          <DiagramAlur />
        </TabsContent>

        <TabsContent value="faq" className="flex flex-col gap-4">
          <Card>
            <CardContent className="flex flex-col gap-4 pt-6">
              {FAQ.map((f) => (
                <div key={f.pertanyaan}>
                  <p className="font-medium">{f.pertanyaan}</p>
                  <p className="text-sm text-muted-foreground">{f.jawaban}</p>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

function SeksiCard({ judul, icon: Icon, deskripsi, poin, href }: SeksiPanduan) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Icon className="size-4 text-muted-foreground" />
          {judul}
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-3 text-sm">
        <p className="text-muted-foreground">{deskripsi}</p>
        {poin && poin.length > 0 && (
          <ul className="list-disc space-y-1 pl-5">
            {poin.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        )}
        {href && (
          <Link href={href} className="w-fit text-sm font-medium text-primary hover:underline">
            Buka halaman →
          </Link>
        )}
      </CardContent>
    </Card>
  );
}
