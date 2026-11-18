// Seed Data Master Kamus Kompetensi ASN (Permenpan RB No. 38/2017)
// Level 1 s.d. Level 5 untuk 9 Kompetensi Manajerial & Sosial Kultural
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

export const KAMUS_KOMPETENSI_DATA = [
  {
    id: 1,
    kode: "INT",
    nama: "Integritas",
    kategori: "manajerial" as const,
    definisi:
      "Konsisten berperilaku selaras dengan nilai, norma dan/atau etika organisasi, dan jujur dalam hubungan dengan manajemen, rekan kerja, bawahan langsung, dan pemangku kepentingan, menciptakan budaya etika tinggi, bertanggungjawab atas tindakan atau keputusan beserta risiko yang menyertainya.",
    levels: [
      {
        level: 1,
        namaLevel: "Mengingatkan, mengajak bertindak sesuai nilai/norma",
        deskripsi: "Mampu bertingkah laku sesuai perkataan, berkata jujur, dan menerapkan aturan kode etik di lingkungan kerja sehari-hari.",
        indikator: [
          "1.1 Bertingkah laku sesuai dengan perkataan; berkata jujur dalam proses kerja sehari-hari.",
          "1.2 Melaksanakan peraturan dan kode etik organisasi di lingkungan kerja, tidak menjanjikan/memberikan sesuatu yang bertentangan dengan aturan.",
          "1.3 Tidak menyalahgunakan wewenang dan fasilitas jabatan untuk kepentingan pribadi atau golongan.",
        ],
      },
      {
        level: 2,
        namaLevel: "Menerapkan norma secara konsisten dalam unit kerja",
        deskripsi: "Menerapkan norma secara konsisten dalam setiap situasi pada unit kerja dan mengingatkan rekan kerja agar patuh pada kode etik.",
        indikator: [
          "2.1 Mengingatkan rekan kerja untuk bertindak sesuai dengan nilai, norma, dan etika organisasi dalam segala situasi.",
          "2.2 Menerapkan norma-norma secara konsisten dalam setiap situasi pada unit kerja/kelompok kerjanya.",
          "2.3 Memberikan informasi yang dapat dipercaya dan transparan sesuai dengan etika organisasi.",
        ],
      },
      {
        level: 3,
        namaLevel: "Memastikan & menanamkan keyakinan bersama",
        deskripsi: "Memastikan dan menanamkan keyakinan bersama agar anggota yang dipimpin bertindak sesuai nilai, norma, dan etika organisasi dalam lingkup formal.",
        indikator: [
          "3.1 Memastikan anggota yang dipimpin bertindak sesuai dengan nilai, norma, dan etika organisasi dalam segala situasi dan kondisi.",
          "3.2 Mampu memberi apresiasi dan teguran objektif bagi anggota yang dipimpin agar bertindak selaras dengan kode etik.",
          "3.3 Melakukan monitoring dan evaluasi berkala terhadap penerapan kode etik perilaku di unit kerjanya.",
        ],
      },
      {
        level: 4,
        namaLevel: "Menciptakan iklim kerja kepatuhan etika",
        deskripsi: "Menciptakan situasi kerja yang mendorong kepatuhan pada nilai, norma, dan etika organisasi secara konsisten pada lingkup instansi.",
        indikator: [
          "4.1 Menciptakan iklim kerja yang menerapkan nilai, norma, dan etika organisasi secara konsisten dalam unit kerja yang dipimpinnya.",
          "4.2 Menjaga komitmen dan integritas pegawai di lingkungan unit kerjanya di tengah dinamika eksternal.",
          "4.3 Mengembangkan aturan dan petunjuk pelaksanaan etika organisasi yang adaptif terhadap perkembangan.",
        ],
      },
      {
        level: 5,
        namaLevel: "Menjadi role model tingkat nasional",
        deskripsi: "Menjadi panutan (role model) dalam penerapan nilai, norma, dan etika organisasi di tingkat nasional/organisasi.",
        indikator: [
          "5.1 Menjadi role model dalam penerapan nilai, norma, dan etika organisasi di tingkat nasional/organisasi.",
          "5.2 Menciptakan konsep, sistem, dan mekanisme penegakan integritas dalam skala organisasi/nasional.",
          "5.3 Menjaga konsistensi penerapan nilai dan etika pada tingkat kebijakan strategis nasional.",
        ],
      },
    ],
  },
  {
    id: 2,
    kode: "KS",
    nama: "Kerja Sama",
    kategori: "manajerial" as const,
    definisi:
      "Kemampuan menjalin, membina, mempertahankan hubungan kerja yang efektif, memiliki komitmen saling membantu dalam menyelesaikan tugas, dan mengoptimalkan segala sumberdaya untuk mencapai tujuan strategis organisasi.",
    levels: [
      {
        level: 1,
        namaLevel: "Berpartisipasi dalam kelompok kerja",
        deskripsi: "Berpartisipasi sebagai anggota tim yang baik, melakukan tugas bagiannya, dan mendukung keputusan kelompok kerja.",
        indikator: [
          "1.1 Berpartisipasi aktif sebagai anggota tim, melaksanakan tugas yang menjadi tanggung jawabnya dengan baik.",
          "1.2 Mendengarkan dan menghargai masukan orang lain serta membagikan informasi yang relevan kepada tim.",
          "1.3 Menjalin interaksi kerja yang kooperatif untuk menyelesaikan target kelompok.",
        ],
      },
      {
        level: 2,
        namaLevel: "Menumbuhkan komitmen kerja sama tim",
        deskripsi: "Membantu orang lain dalam menyelesaikan tugas dan menumbuhkan komitmen kerja sama yang solid dalam kelompok kerja.",
        indikator: [
          "2.1 Membantu rekan kerja dalam menyelesaikan tugas-tugas untuk mendukung tercapainya sasaran tim.",
          "2.2 Berbagi pengetahuan, keahlian, dan informasi penting dengan anggota tim untuk memfasilitasi kerja sama.",
          "2.3 Membangun komitmen bersama yang tinggi dalam mencapai tujuan dan tenggat waktu kelompok.",
        ],
      },
      {
        level: 3,
        namaLevel: "Membangun kerja sama efektif lintas unit",
        deskripsi: "Membentuk tim kerja yang sinergis, mengalokasikan peran proporsional, dan membangun aliansi kerja sama lintas unit kerja.",
        indikator: [
          "3.1 Memetakan kekuatan/kelemahan anggota tim dan membagi tanggung jawab secara proporsional.",
          "3.2 Mengupayakan dan mengutamakan pengambilan keputusan tim berdasarkan konsensus bersama.",
          "3.3 Membangun kemitraan dan koordinasi kerja sama yang efektif dengan unit kerja lain.",
        ],
      },
      {
        level: 4,
        namaLevel: "Membangun sinergi antar unit kerja instansi",
        deskripsi: "Memfasilitasi integrasi dan sinergi antar fungsi/unit kerja, mengeliminasi ego sektoral menuju tujuan bersama organisasi.",
        indikator: [
          "4.1 Memfasilitasi integrasi dan sinergi antar unit kerja dalam lingkup instansi secara berkelanjutan.",
          "4.2 Mengeliminasi ego sektoral dan mengarahkan kerja sama lintas fungsi menuju pencapaian visi organisasi.",
          "4.3 Membangun jejaring kemitraan strategis dengan institusi pemangku kepentingan eksternal.",
        ],
      },
      {
        level: 5,
        namaLevel: "Membangun sinergi strategis nasional",
        deskripsi: "Menciptakan iklim kerja sama dan sinergi strategis berskala nasional/lintas instansi yang berdaya tahan tinggi.",
        indikator: [
          "5.1 Menciptakan iklim kerja sama dan sinergi strategis berskala nasional/lintas instansi.",
          "5.2 Mengembangkan jaringan kerja sama global/lintas sektor yang mendukung kepentingan strategis negara.",
          "5.3 Menjadi rujukan utama dalam penyelesaian konflik kepentingan dan pembangunan konsensus nasional.",
        ],
      },
    ],
  },
  {
    id: 3,
    kode: "KOM",
    nama: "Komunikasi",
    kategori: "manajerial" as const,
    definisi:
      "Kemampuan untuk menerangkan pandangan dan gagasan secara jelas, sistematis disertai argumentasi yang logis dengan cara-cara yang sesuai baik secara lisan maupun tertulis; memastikan pemahaman, mendengarkan secara aktif dan efektif, mempersuasi, meyakinkan dan mempertimbangkan pihak lain untuk mendukung pencapaian tujuan organisasi.",
    levels: [
      {
        level: 1,
        namaLevel: "Menyampaikan informasi secara jelas & santun",
        deskripsi: "Menyampaikan informasi secara terstruktur, lisan maupun tertulis, menggunakan bahasa yang santun dan memastikan pemahaman penerima.",
        indikator: [
          "1.1 Menyampaikan ide dan informasi secara lisan dan tertulis dengan jelas, ringkas, dan mudah dipahami.",
          "1.2 Mendengarkan secara seksama dan memastikan pemahaman yang sama terhadap pesan yang disampaikan.",
          "1.3 Menggunakan bahasa yang santun, profesional, dan menghargai norma komunikasi di tempat kerja.",
        ],
      },
      {
        level: 2,
        namaLevel: "Menggunakan gaya komunikasi yang adaptif",
        deskripsi: "Menyesuaikan gaya komunikasi dengan karakteristik audiens, mendengarkan secara aktif, dan menyampaikan argumentasi yang persuasif.",
        indikator: [
          "2.1 Menyesuaikan gaya dan media komunikasi dengan karakteristik audiens penerima pesan.",
          "2.2 Menunjukkan keterbukaan terhadap kritik dan saran serta mendengarkan secara aktif masukan pihak lain.",
          "2.3 Menyusun dan menyampaikan argumentasi yang runtut, logis, dan meyakinkan rekan kerja.",
        ],
      },
      {
        level: 3,
        namaLevel: "Berkomunikasi asertif & diplomatis",
        deskripsi: "Menyampaikan pesan sensitif secara asertif dan diplomatis, menggalang dukungan serta membangun kesepakatan bersama.",
        indikator: [
          "3.1 Menyampaikan topik yang rumit atau sensitif dengan bahasa diplomatis, santun, dan asertif.",
          "3.2 Memilih saluran komunikasi yang efektif untuk mempengaruhi dan menggalang komitmen para pemangku kepentingan.",
          "3.3 Menjembatani perbedaan sudut pandang dan memfasilitasi tercapainya kesepakatan yang saling menguntungkan.",
        ],
      },
      {
        level: 4,
        namaLevel: "Komunikasi strategis & multi-pihak",
        deskripsi: "Mengkomunikasikan visi dan kebijakan strategis organisasi secara efektif, mengelola komunikasi publik dan reputasi instansi.",
        indikator: [
          "4.1 Mengkomunikasikan visi, arah kebijakan, dan program strategis instansi ke seluruh jajaran organisasi.",
          "4.2 Mengelola komunikasi krisis dan menjaga citra/reputasi positif organisasi di mata publik dan media massa.",
          "4.3 Bertindak sebagai juru bicara yang kredibel dalam forum formal multi-institusi.",
        ],
      },
      {
        level: 5,
        namaLevel: "Inspirasi & komunikasi strategis nasional",
        deskripsi: "Menginspirasi dan mempengaruhi arah kebijakan publik melalui komunikasi strategis di tingkat nasional dan internasional.",
        indikator: [
          "5.1 Menginspirasi dan mengarahkan opini publik serta pengambil kebijakan melalui orasi dan narasi strategis nasional.",
          "5.2 Merancang arsitektur komunikasi kelembagaan yang modern, adaptif, dan transparan berskala nasional.",
          "5.3 Membangun komunikasi diplomatik tingkat tinggi untuk memperkuat posisi strategis organisasi/negara.",
        ],
      },
    ],
  },
  {
    id: 4,
    kode: "OPH",
    nama: "Orientasi pada Hasil",
    kategori: "manajerial" as const,
    definisi:
      "Kemampuan mempertahankan komitmen pribadi yang tinggi untuk menyelesaikan tugas, dapat diandalkan, bertanggung jawab, mampu secara sistematis mengidentifikasi risiko dan memacu kinerja mandiri serta tim di atas standar.",
    levels: [
      {
        level: 1,
        namaLevel: "Menyelesaikan tugas sesuai standar",
        deskripsi: "Bekerja tuntas, teliti, mematuhi standar mutu serta batas waktu yang ditetapkan, dan menunjukkan kegigihan dalam bekerja.",
        indikator: [
          "1.1 Menyelesaikan tugas dengan teliti, tuntas, dan tepat waktu sesuai standar mutu yang telah ditetapkan.",
          "1.2 Proaktif memperbaiki kekeliruan kerja dan bertanggung jawab atas hasil penugasan yang diberikan.",
          "1.3 Menunjukkan ketekunan dan kegigihan saat menghadapi kendala dalam rutinitas kerja harian.",
        ],
      },
      {
        level: 2,
        namaLevel: "Menetapkan target kerja di atas standar",
        deskripsi: "Menetapkan target kinerja mandiri yang menantang dan mengambil inisiatif perbaikan metode kerja demi hasil yang lebih optimal.",
        indikator: [
          "2.1 Menetapkan target pribadi yang melampaui ekspektasi standar dan berusaha keras mencapainya.",
          "2.2 Berinisiatif mencari cara kerja baru yang lebih efisien dan mempercepat penyelesaian tugas.",
          "2.3 Mengoptimalkan pemanfaatan waktu dan sumber daya untuk memaksimalkan capaian output.",
        ],
      },
      {
        level: 3,
        namaLevel: "Mendorong kinerja tinggi unit kerja",
        deskripsi: "Menetapkan target unit kerja yang menantang, membimbing tim, dan melakukan perbaikan proses kerja secara berkesinambungan.",
        indikator: [
          "3.1 Menetapkan target kinerja unit kerja yang terukur, ambisius, dan memotivasi tim untuk mencapainya.",
          "3.2 Mengawal progres kerja tim, memberikan solusi atas hambatan, dan memastikan pencapaian target tepat waktu.",
          "3.3 Mengevaluasi proses kerja untuk menghilangkan inefisiensi dan meningkatkan produktivitas unit secara berkelanjutan.",
        ],
      },
      {
        level: 4,
        namaLevel: "Membangun budaya kinerja unggul instansi",
        deskripsi: "Mengembangkan sistem manajemen kinerja yang memacu keunggulan organisasi, mengantisipasi risiko strategis, dan menjamin target tercapai.",
        indikator: [
          "4.1 Merancang sistem reward dan manajemen kinerja yang memicu budaya kompetisi positif dan prestasi tinggi di instansi.",
          "4.2 Mengantisipasi risiko operasional dan strategis serta mengarahkan penyesuaian target organisasi secara tangkas.",
          "4.3 Menjamin ketercapaian indikator kinerja utama (IKU) instansi sesuai dengan target perjanjian kinerja tahunan.",
        ],
      },
      {
        level: 5,
        namaLevel: "Menciptakan terobosan kinerja berdampak nasional",
        deskripsi: "Menginisiasi terobosan strategis yang melipatgandakan dampak kinerja instansi bagi kemaslahatan masyarakat luas secara nasional.",
        indikator: [
          "5.1 Melakukan inovasi kebijakan terobosan yang meningkatkan efektivitas kinerja pemerintahan secara fundamental.",
          "5.2 Menetapkan tolok ukur (benchmark) baru standar kinerja dan akuntabilitas sektor publik di tingkat nasional.",
          "5.3 Membawa organisasi mencapai predikat terbaik dan menjadi rujukan kinerja unggul nasional.",
        ],
      },
    ],
  },
  {
    id: 5,
    kode: "PP",
    nama: "Pelayanan Publik",
    kategori: "manajerial" as const,
    definisi:
      "Kemampuan dalam melaksanakan tugas-tugas pemerintahan, pembangunan dan kegiatan pemenuhan kebutuhan pelayanan publik secara profesional, transparan, mengikuti standar pelayanan yang objektif, netral, tidak memihak, tidak diskriminatif, serta tidak terpengaruh kepentingan pribadi/kelompok/golongan/partai politik.",
    levels: [
      {
        level: 1,
        namaLevel: "Melayani sesuai standar operasional (SOP)",
        deskripsi: "Melayani pemangku kepentingan dengan ramah, memberikan informasi akurat sesuai SOP, bersikap netral dan adil.",
        indikator: [
          "1.1 Melayani pemangku kepentingan dengan sopan, ramah, tulus, dan tanggap terhadap kebutuhan mereka.",
          "1.2 Memberikan informasi yang transparan dan akurat sesuai prosedur operasional standar (SOP) yang berlaku.",
          "1.3 Bersikap netral, tidak memihak, dan tidak membeda-bedakan latar belakang pengguna layanan.",
        ],
      },
      {
        level: 2,
        namaLevel: "Meningkatkan kualitas layanan & tanggap keluhan",
        deskripsi: "Memahami ekspektasi pengguna layanan, menangani komplain dengan empati dan cepat, serta mengusulkan perbaikan layanan.",
        indikator: [
          "2.1 Memahami kebutuhan penerima layanan dan berusaha memberikan kemudahan yang melampaui ekspektasi standar.",
          "2.2 Menanggapi dan menyelesaikan keluhan atau aduan masyarakat secara cepat, tuntas, dan penuh empati.",
          "2.3 Mengidentifikasi kekurangan pelayanan dan mengusulkan perbaikan alur pelayanan kepada atasan.",
        ],
      },
      {
        level: 3,
        namaLevel: "Mengembangkan inovasi layanan unit kerja",
        deskripsi: "Menciptakan terobosan layanan yang mempermudah akses masyarakat, menetapkan standar pelayanan prima, dan memonitor kepuasan.",
        indikator: [
          "3.1 Menciptakan inovasi pelayanan publik yang memotong birokrasi, mempercepat waktu proses, dan menghemat biaya.",
          "3.2 Menerapkan standar pelayanan prima di unit kerjanya dan memastikan seluruh staf mematuhinya secara konsisten.",
          "3.3 Memanfaatkan survei kepuasan masyarakat sebagai instrumen evaluasi perbaikan kualitas layanan berkala.",
        ],
      },
      {
        level: 4,
        namaLevel: "Transformasi sistem pelayanan publik terpadu",
        deskripsi: "Memimpin modernisasi dan digitalisasi pelayanan publik terpadu di lingkup instansi serta mengeliminasi potensi maladministrasi.",
        indikator: [
          "4.1 Mendorong transformasi digital layanan publik instansi yang terintegrasi, transparan, dan mudah diakses masyarakat.",
          "4.2 Mengeliminasi hambatan birokrasi, pungli, dan diskriminasi dalam seluruh ekosistem pelayanan organisasi.",
          "4.3 Menjamin tercapainya indeks kepuasan masyarakat (IKM) dan standar kepatuhan pelayanan publik bernilai tinggi.",
        ],
      },
      {
        level: 5,
        namaLevel: "Model paradigma baru pelayanan publik nasional",
        deskripsi: "Menciptakan model dan paradigma baru tata kelola pelayanan publik nasional yang inklusif, humanis, dan akuntabel.",
        indikator: [
          "5.1 Merumuskan kebijakan makro pelayanan publik yang menjadi percontohan nasional dalam era keterbukaan informasi.",
          "5.2 Mendorong akuntabilitas publik dan tata kelola pemerintahan yang bersih serta responsif terhadap kebutuhan rakyat.",
          "5.3 Menjamin pemenuhan hak-hak dasar warga negara atas pelayanan publik yang berkeadilan di seluruh pelosok negeri.",
        ],
      },
    ],
  },
  {
    id: 6,
    kode: "PDOL",
    nama: "Pengembangan Diri dan Orang Lain",
    kategori: "manajerial" as const,
    definisi:
      "Kemampuan untuk meningkatkan kemampuan diri, memperkaya pengetahuan dan keterampilan diri sendiri serta memfasilitasi perkembangan orang lain secara berkelanjutan.",
    levels: [
      {
        level: 1,
        namaLevel: "Pengembangan kapasitas diri mandiri",
        deskripsi: "Mengidentifikasi kebutuhan belajar pribadi, proaktif mencari wawasan baru, dan menerapkannya dalam pelaksanaan tugas.",
        indikator: [
          "1.1 Menyadari area kekuatan dan kelemahan pribadi serta berinisiatif mencari peluang belajar untuk meningkatkan kompetensi.",
          "1.2 Menerapkan ilmu atau keterampilan baru yang dipelajari ke dalam penyelesaian tugas kerja sehari-hari.",
          "1.3 Terbuka terhadap umpan balik membangun demi peningkatan kualitas diri secara berkelanjutan.",
        ],
      },
      {
        level: 2,
        namaLevel: "Meningkatkan kemampuan rekan kerja & bawahan",
        deskripsi: "Memberikan bimbingan teknis, berbagi pengetahuan, dan memberikan umpan balik konstruktif untuk mendukung rekan kerja.",
        indikator: [
          "2.1 Memberikan umpan balik yang konstruktif, spesifik, dan tepat waktu kepada rekan kerja atau bawahan.",
          "2.2 Membagikan keahlian dan wawasan praktis guna membantu peningkatan kapasitas tim kerja.",
          "2.3 Memberikan dorongan dan rekomendasi pengembangan kompetensi bagi anggota tim yang membutuhkan.",
        ],
      },
      {
        level: 3,
        namaLevel: "Merancang program pengembangan terstruktur",
        deskripsi: "Menyusun rencana pengembangan kompetensi individu tim, memberikan coaching/mentoring, dan memantau perkembangannya.",
        indikator: [
          "3.1 Menyusun rencana pengembangan kompetensi yang tepat bagi bawahan sesuai dengan potensi dan kebutuhan organisasi.",
          "3.2 Memberikan penugasan yang menantang disertai pembinaan (coaching & mentoring) intensif bagi staf.",
          "3.3 Mengevaluasi kemajuan peningkatan kompetensi bawahan secara berkala dan berkesinambungan.",
        ],
      },
      {
        level: 4,
        namaLevel: "Membangun ekosistem pembelajaran & talenta",
        deskripsi: "Merancang strategi manajemen talenta organisasi, membangun budaya belajar berkelanjutan, dan mencetak kader pemimpin.",
        indikator: [
          "4.1 Merancang sistem suksesi dan manajemen talenta instansi untuk memastikan kesinambungan kepemimpinan.",
          "4.2 Membangun budaya organisasi pembelajar (learning organization) yang mendorong transfer pengetahuan dan inovasi.",
          "4.3 Menyiapkan kader-kader aparatur yang unggul dan siap menduduki posisi strategis masa depan.",
        ],
      },
      {
        level: 5,
        namaLevel: "Strategi pengembangan kapasitas ASN nasional",
        deskripsi: "Merumuskan kebijakan strategis pengembangan kapasitas SDM aparatur berskala nasional demi daya saing bangsa.",
        indikator: [
          "5.1 Merumuskan arah kebijakan makro pengembangan kompetensi aparatur sipil negara secara nasional.",
          "5.2 Mengembangkan platform ekosistem pembelajaran ASN modern yang adaptif terhadap dinamika global.",
          "5.3 Mengakselerasi pembentukan talenta ASN berkelas dunia (world class bureaucracy).",
        ],
      },
    ],
  },
  {
    id: 7,
    kode: "MP",
    nama: "Mengelola Perubahan",
    kategori: "manajerial" as const,
    definisi:
      "Kemampuan dalam menyesuaikan diri dengan situasi yang baru atau berubah dan tidak bergantung secara berlebihan pada metode dan proses lama, ikut serta mempromosikan dan membantu orang lain dalam melakukan perubahan.",
    levels: [
      {
        level: 1,
        namaLevel: "Adaptif terhadap perubahan kerja",
        deskripsi: "Menyesuaikan diri dengan cepat terhadap perubahan prosedur, sistem, atau teknologi kerja baru dengan sikap terbuka.",
        indikator: [
          "1.1 Menyesuaikan cara kerja dengan cepat saat ada instruksi, sistem, atau regulasi baru.",
          "1.2 Menerima perubahan arah kerja dengan pikiran terbuka tanpa menunjukkan penolakan yang tidak beralasan.",
          "1.3 Mau mempelajari dan menerapkan piranti teknologi baru yang diperkenalkan organisasi.",
        ],
      },
      {
        level: 2,
        namaLevel: "Mengajak & mendukung orang lain berubah",
        deskripsi: "Membantu rekan kerja memahami urgensi perubahan, memotivasi adaptasi sistem baru, dan menjadi pelopor inisiatif perbaikan.",
        indikator: [
          "2.1 Menjelaskan manfaat dan tujuan perubahan kepada rekan kerja guna mengurangi kecemasan atau kebingungan.",
          "2.2 Membantu rekan kerja mengatasi kendala teknis dalam masa transisi ke sistem kerja baru.",
          "2.3 Menjadi contoh teladan dalam mempraktikkan budaya kerja baru di kelompok kerjanya.",
        ],
      },
      {
        level: 3,
        namaLevel: "Merancang & mengawal perubahan unit kerja",
        deskripsi: "Mengidentifikasi area yang memerlukan pembaruan, merancang langkah transisi bertahap, dan memitigasi potensi resistensi.",
        indikator: [
          "3.1 Memetakan proses kerja yang usang dan merancang rencana implementasi perubahan unit kerja secara sistematis.",
          "3.2 Mengantisipasi potensi resistensi perubahan dan menyiapkan pendekatan persuasif untuk meredamnya.",
          "3.3 Mengawal konsistensi penerapan prosedur baru di unit kerja hingga menjadi standar kebiasaan yang mapan.",
        ],
      },
      {
        level: 4,
        namaLevel: "Memimpin transformasi strategis organisasi",
        deskripsi: "Memimpin agenda reformasi birokrasi dan transformasi budaya kerja instansi, menggerakkan seluruh lini menuju visi baru.",
        indikator: [
          "4.1 Menginisiasi program transformasi strategis yang mendasar pada struktur, tata laksana, dan budaya kerja instansi.",
          "4.2 Menggerakkan dan menyatukan seluruh elemen organisasi untuk berkomitmen penuh pada visi perubahan baru.",
          "4.3 Menjaga kesinambungan dan ketahanan program perubahan jangka panjang di tengah pergantian kepemimpinan.",
        ],
      },
      {
        level: 5,
        namaLevel: "Katalisator perubahan fundamental nasional",
        deskripsi: "Mengantisipasi tren masa depan, merancang reformasi makro tata kelola pemerintahan, dan menjadi pionir perubahan nasional.",
        indikator: [
          "5.1 Mengantisipasi gelombang disrupsi global dan merumuskan strategi adaptasi ketahanan birokrasi nasional.",
          "5.2 Memimpin terobosan reformasi kelembagaan publik yang berdampak luas bagi kemajuan pembangunan nasional.",
          "5.3 Menjadi katalisator perubahan peradaban birokrasi yang lincah, berintegritas, dan melayani di tingkat nasional.",
        ],
      },
    ],
  },
  {
    id: 8,
    kode: "PK",
    nama: "Pengambilan Keputusan",
    kategori: "manajerial" as const,
    definisi:
      "Kemampuan membuat keputusan yang tepat waktu dan dengan keyakinan diri setelah mempertimbangkan prinsip kehati-hatian, merumuskan alternatif pemecahan masalah serta memperhitungkan risiko secara logis dan realistis.",
    levels: [
      {
        level: 1,
        namaLevel: "Keputusan operasional sesuai pedoman",
        deskripsi: "Mengumpulkan data faktual, mengambil keputusan rutin sesuai wewenang dan SOP, serta bertanggung jawab atas konsekuensinya.",
        indikator: [
          "1.1 Mengumpulkan fakta dan informasi yang akurat sebelum menarik kesimpulan atas suatu masalah kerja.",
          "1.2 Mengambil keputusan operasional sehari-hari secara tepat berdasarkan aturan dan SOP yang berlaku.",
          "1.3 Bertanggung jawab penuh terhadap dampak dari keputusan yang dibuat dalam lingkup tugasnya.",
        ],
      },
      {
        level: 2,
        namaLevel: "Menganalisis alternatif & risiko tindakan",
        deskripsi: "Membandingkan berbagai alternatif solusi, memperhitungkan dampak positif dan negatif, serta memutuskan tepat waktu.",
        indikator: [
          "2.1 Membandingkan beberapa opsi tindakan dengan menganalisis manfaat, biaya, dan potensi risikonya.",
          "2.2 Mampu mengambil keputusan secara cepat dan tepat pada situasi mendesak dalam batas kewenangannya.",
          "2.3 Melibatkan pihak terkait untuk memvalidasi data dan memperkuat landasan pengambilan keputusan.",
        ],
      },
      {
        level: 3,
        namaLevel: "Keputusan taktis dalam situasi kompleks",
        deskripsi: "Mengambil keputusan terukur di tengah data yang belum lengkap atau situasi ambigu, menyelaraskan regulasi dan efisiensi.",
        indikator: [
          "3.1 Mengambil keputusan yang tepat pada kondisi yang rumit atau data yang terbatas dengan pertimbangan logis.",
          "3.2 Menyeimbangkan kepatuhan terhadap regulasi perundang-undangan dengan efisiensi dan efektivitas hasil.",
          "3.3 Menyiapkan mitigasi risiko dan rencana kontingensi apabila keputusan menghadapi dinamika lapangan.",
        ],
      },
      {
        level: 4,
        namaLevel: "Keputusan strategis berdampak kelembagaan",
        deskripsi: "Menetapkan keputusan strategis berisiko tinggi dengan berani dan bijak demi kepentingan jangka panjang organisasi.",
        indikator: [
          "4.1 Mengambil keputusan strategis instansi yang berdampak luas di tengah ketidakpastian tinggi dengan penuh tanggung jawab.",
          "4.2 Menyelaraskan berbagai kepentingan pemangku kepentingan dalam rumusan keputusan yang berkeadilan.",
          "4.3 Memastikan eksekusi keputusan strategis terlaksana konsisten dan terukur di seluruh tingkatan organisasi.",
        ],
      },
      {
        level: 5,
        namaLevel: "Keputusan kebijakan strategis nasional",
        deskripsi: "Menghasilkan keputusan kebijakan publik fundamental dengan kenegarawanan matang demi kepentingan kemaslahatan bangsa.",
        indikator: [
          "5.1 Menetapkan keputusan kebijakan publik berskala makro yang berdampak luas bagi kehidupan berbangsa dan bernegara.",
          "5.2 Menyelesaikan dilema etika dan sengketa kepentingan publik melalui pertimbangan kenegarawanan yang bijaksana.",
          "5.3 Menjaga agar seluruh keputusan strategis senantiasa berorientasi pada kedaulatan dan keadilan sosial nasional.",
        ],
      },
    ],
  },
  {
    id: 9,
    kode: "PB",
    nama: "Perekat Bangsa",
    kategori: "sosial_kultural" as const,
    definisi:
      "Kemampuan dalam mempromosikan sikap toleransi, keterbukaan, peka terhadap perbedaan individu/kelompok masyarakat; mampu menjadi perpanjangan tangan pemerintah dalam mempersatukan masyarakat dan membangun hubungan sosial psikologis dengan masyarakat.",
    levels: [
      {
        level: 1,
        namaLevel: "Menghargai keberagaman & bersikap inklusif",
        deskripsi: "Menghormati perbedaan suku, agama, ras, dan antar-golongan dalam kerja harian, tidak berprasangka negatif dan bersikap adil.",
        indikator: [
          "1.1 Menghormati perbedaan suku, agama, ras, gender, dan adat istiadat dalam pergaulan lingkungan kerja.",
          "1.2 Menghindari prasangka, stereotip, atau ucapan yang dapat menyinggung perasaan kelompok tertentu.",
          "1.3 Berperilaku inklusif, adil, dan santun kepada seluruh rekan kerja dan masyarakat tanpa terkecuali.",
        ],
      },
      {
        level: 2,
        namaLevel: "Mendayagunakan perbedaan untuk sinergi",
        deskripsi: "Membangun interaksi harmonis antar anggota tim dari berbagai latar belakang budaya, meredam gesekan sosial, dan memanfaatkan keberagaman.",
        indikator: [
          "2.1 Memfasilitasi interaksi dan kerja sama positif antar anggota tim dengan latar belakang sosial-budaya berbeda.",
          "2.2 Mampu bersikap netral dan tanggap dalam menengahi kesalahpahaman yang berakar dari perbedaan latar belakang.",
          "2.3 Mendayagunakan keberagaman latar belakang dan cara pandang untuk memperkaya solusi bersama.",
        ],
      },
      {
        level: 3,
        namaLevel: "Teladan toleransi & pemersatu lingkungan",
        deskripsi: "Menjadi teladan dalam mempromosikan nilai kebangsaan, merawat toleransi, dan menciptakan lingkungan kerja yang aman dan harmonis.",
        indikator: [
          "3.1 Menanamkan nilai-nilai kebangsaan, wawasan nusantara, dan toleransi aktif kepada seluruh jajaran yang dipimpin.",
          "3.2 Menciptakan iklim kerja yang kondusif, harmonis, serta bebas dari diskriminasi dan intoleransi.",
          "3.3 Membangun komunikasi yang cair dan inklusif dengan berbagai kelompok sosial kemasyarakatan.",
        ],
      },
      {
        level: 4,
        namaLevel: "Merajut kerukunan & mitigasi konflik sosial",
        deskripsi: "Peka terhadap potensi ketegangan sosial, membangun dialog konstruktif dengan tokoh masyarakat, dan menjaga stabilitas kerukunan.",
        indikator: [
          "4.1 Mengidentifikasi potensi gesekan sosial atau polarisasi di masyarakat dan merumuskan langkah mitigasi persuasif.",
          "4.2 Membangun dialog kemitraan konstruktif dengan tokoh masyarakat, agama, dan adat guna merawat keutuhan sosial.",
          "4.3 Mengintegrasikan nilai-nilai persatuan bangsa ke dalam perencanaan program kerja instansi.",
        ],
      },
      {
        level: 5,
        namaLevel: "Pemersatu bangsa & benteng keutuhan NKRI",
        deskripsi: "Menjadi figur rujukan dalam menjaga keutuhan NKRI, merumuskan kebijakan penanggulangan polarisasi dan disintegrasi bangsa.",
        indikator: [
          "5.1 Menjadi panutan keteladanan nasional dalam menjaga persatuan, kesatuan, dan keutuhan Negara Kesatuan Republik Indonesia.",
          "5.2 Merumuskan kebijakan strategis penanggulangan radikalisme, intoleransi, dan polarisasi sosial di tingkat nasional.",
          "5.3 Memperkokoh rajutan persaudaraan kebangsaan dan ketahanan sosial budaya Indonesia di kancah global.",
        ],
      },
    ],
  },
];

async function main() {
  console.log("[seed-kamus] Mulai proses seeding Kamus Kompetensi ASN...");

  for (const item of KAMUS_KOMPETENSI_DATA) {
    console.log(`[seed-kamus] Memperbarui Kompetensi ${item.kode} - ${item.nama}...`);
    await prisma.kompetensi.upsert({
      where: { id: item.id },
      update: {
        kode: item.kode,
        nama: item.nama,
        kategori: item.kategori,
        definisi: item.definisi,
        urutan: item.id,
      },
      create: {
        id: item.id,
        kode: item.kode,
        nama: item.nama,
        kategori: item.kategori,
        definisi: item.definisi,
        urutan: item.id,
      },
    });

    for (const lvl of item.levels) {
      await prisma.kompetensiLevel.upsert({
        where: {
          kompetensiId_level: {
            kompetensiId: item.id,
            level: lvl.level,
          },
        },
        update: {
          namaLevel: lvl.namaLevel,
          deskripsi: lvl.deskripsi,
          indikator: lvl.indikator,
        },
        create: {
          kompetensiId: item.id,
          level: lvl.level,
          namaLevel: lvl.namaLevel,
          deskripsi: lvl.deskripsi,
          indikator: lvl.indikator,
        },
      });
    }
  }

  const totalLevel = await prisma.kompetensiLevel.count();
  console.log(`[seed-kamus] Selesai! Total ${totalLevel} level indikator berhasil disimpan ke database.`);
}

main()
  .catch((e) => {
    console.error("[seed-kamus] Gagal:", e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
