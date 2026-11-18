// Seed Data Master Kamus Kompetensi ASN (Sesuai Database Development)
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient, type KategoriKompetensi } from "../src/generated/prisma/client";

export interface ItemKamusSeed {
  id: number;
  kode: string;
  nama: string;
  kategori: KategoriKompetensi;
  definisi: string;
  levels: {
    level: number;
    namaLevel: string;
    deskripsi: string;
    indikator: string[];
  }[];
}

export const KAMUS_KOMPETENSI_DATA: ItemKamusSeed[] = [
  {
    "id": 1,
    "kode": "INT",
    "nama": "Integritas",
    "kategori": "manajerial",
    "definisi": "Konsisten berperilaku selaras dengan nilai, norma dan/atau etika organisasi, dan jujur dalam hubungan dengan manajemen, rekan kerja, bawahan langsung, dan pemangku kepentingan, menciptakan budaya etika tinggi, bertanggungjawab atas tindakan atau keputusan beserta risiko yang menyertainya.",
    "levels": [
      {
        "level": 1,
        "namaLevel": "Mampu bertindak sesuai nilai, norma, etika organisasi dalam kapasitas pribadi.",
        "deskripsi": "Mampu bertindak sesuai nilai, norma, etika organisasi dalam kapasitas pribadi.",
        "indikator": [
          "1.1. Bertingkah laku sesuai dengan perkataan; berkata sesuai dengan fakta.",
          "1.2. Melaksanakan peraturan, kode etik organisasi dalam lingkungan kerja sehari-hari, pada tataran individu/pribadi.",
          "1.3. Tidak menjanjikan/memberikan yang bertentangan dengan organisasi."
        ]
      },
      {
        "level": 2,
        "namaLevel": "Mampu mengingatkan, mengajak rekan kerja untuk bertindak sesuai nilai, norma, dan etika organisasi.",
        "deskripsi": "Mampu mengingatkan, mengajak rekan kerja untuk bertindak sesuai nilai, norma, dan etika organisasi.",
        "indikator": [
          "2.1. Mengingatkan rekan kerja untuk bertindak sesuai dengan nilai, norma, dan etika organisasi dalam segala situasi dan kondisi; Mengajak orang lain untuk bertindak sesuai etika dan kode etik.",
          "2.2. Menerapkan norma-norma konsisten dalam setiap situasi, pada unit kerja terkecil/kelompok kerjanya.",
          "2.3. Memberikan informasi yang dapat dipercaya sesuai dengan etika organisasi."
        ]
      },
      {
        "level": 3,
        "namaLevel": "Mampu memastikan, menanamkan keyakinan bersama agar anggota yang dipimpin bertindak sesuai nilai, norma, dan etika organisasi, dalam lingkup formal.",
        "deskripsi": "Mampu memastikan, menanamkan keyakinan bersama agar anggota yang dipimpin bertindak sesuai nilai, norma, dan etika organisasi, dalam lingkup formal.",
        "indikator": [
          "3.1. Memastikan anggota yang dipimpin bertindak sesuai dengan nilai, norma, dan etika organisasi dalam segala situasi dan kondisi.",
          "3.2. Mampu untuk memberi apresiasi dan teguran bagi anggota yang dipimpin agar bertindak selaras dengan nilai, norma,dan etika organisasi dalam segala situasi dan kondisi.",
          "3.3. Melakukan monitoring dan evaluasi terhadap penerapan sikap integritas di dalam unit kerja yang dipimpin."
        ]
      },
      {
        "level": 4,
        "namaLevel": "Mampu menciptakan situasi kerja yang mendorong kepatuhan pada nilai, norma, dan etika organisasi.",
        "deskripsi": "Mampu menciptakan situasi kerja yang mendorong kepatuhan pada nilai, norma, dan etika organisasi.",
        "indikator": [
          "4.1. Menciptakan situasi kerja yang mendorong seluruh pemangku kepentingan mematuhi nilai, norma, dan etika organisasi dalam segala situasi dan kondisi.",
          "4.2. Mendukung dan menerapkan prinsip moral dan standar etika yang tinggi, serta berani menanggung konsekuensinya.",
          "4.3. Berani melakukan koreksi atau mengambil tindakan atas penyimpangan kode etik/nilai-nilai yang dilakukan oleh orang lain, pada tataran lingkup kerja setingkat instansi meskipun ada resiko."
        ]
      },
      {
        "level": 5,
        "namaLevel": "Mampu menjadi role model dalam penerapan standar keadilan dan etika di tingkat nasional.",
        "deskripsi": "Mampu menjadi role model dalam penerapan standar keadilan dan etika di tingkat nasional.",
        "indikator": [
          "5.1. Mempertahankan tingkat standar keadilan dan etika yang tinggi dalam perkataan dan tindakan sehari-hari yang dipatuhi oleh seluruh pemangku kepentingan pada lingkup instansi yang dipimpinnya.",
          "5.2. Menjadi “role model”/keteladanan dalam penerapan standar keadilan dan etika yang tinggi di tingkat nasional.",
          "5.3. Membuat konsep kebijakan dan strategi penerapan sikap integritas dalam pelaksanaan tugas dan norma-norma yang sejalan dengan nilai strategis organisasi."
        ]
      }
    ]
  },
  {
    "id": 2,
    "kode": "KS",
    "nama": "Kerjasama",
    "kategori": "manajerial",
    "definisi": "Kemampuan menjalin, membina, mempertahankan hubungan kerja yang efektif, memiliki komitmen saling membantu dalam penyelesaian tugas, dan mengoptimalkan segala sumberdaya untuk mencapai tujuan strategis organisasi.",
    "levels": [
      {
        "level": 1,
        "namaLevel": "Berpartisipasi dalam kelompok kerja.",
        "deskripsi": "Berpartisipasi dalam kelompok kerja.",
        "indikator": [
          "1.1. Berpartisipasi sebagai anggota tim yang baik, melakukan tugas/bagiannya, dan mendukung keputusan tim.",
          "1.2. Mendengarkan dan menghargai masukan dari orang lain dan memberikan usulan-usulan bagi kepentingan tim.",
          "1.3. Mampu menjalin interaksi sosial untuk penyelesaian tugas."
        ]
      },
      {
        "level": 2,
        "namaLevel": "Menumbuhkan tim kerja yang partisipatif dan efektif.",
        "deskripsi": "Menumbuhkan tim kerja yang partisipatif dan efektif.",
        "indikator": [
          "2.1. Membantu orang lain dalam menyelesaikan tugas-tugas mereka untuk mendukung sasaran tim.",
          "2.2. Berbagi informasi yang relevan atau bermanfaat pada anggota tim; mempertimbangkan masukan dan keahlian anggota dalam tim/kelompok kerja serta bersedia untuk belajar dari orang lain.",
          "2.3. Membangun komitmen yang tinggi untuk menyelesaikan tugas tim."
        ]
      },
      {
        "level": 3,
        "namaLevel": "Efektif membangun tim kerja untuk peningkatan kinerja organisasi.",
        "deskripsi": "Efektif membangun tim kerja untuk peningkatan kinerja organisasi.",
        "indikator": [
          "3.1. Melihat kekuatan/kelemahan anggota tim, membentuk tim yang tepat, mengantisipasi kemungkinan hambatan, dan mencari solusi yang optimal.",
          "3.2. Mengupayakan dan mengutamakan pengambilan keputusan berdasarkan usulan-usulan anggota tim/kelompok, bernegosiasi secara efektif untuk upaya penyelesaikan pekerjaan yang menjadi target kinerja kelompok dan/atau unit kerja.",
          "3.3. Membangun aliansi dengan para pemangku kepentingan dalam rangka mendukung penyelesaian target kerja kelompok."
        ]
      },
      {
        "level": 4,
        "namaLevel": "Membangun komitmen tim, sinergi.",
        "deskripsi": "Membangun komitmen tim, sinergi.",
        "indikator": [
          "4.1. Membangun sinergi antar unit kerja di lingkup instansi yang dipimpin.",
          "4.2. Memfasilitasi kepentingan yang berbeda dari unit kerja lain sehingga tercipta sinergi dalam rangka pencapaian target kerja organisasi.",
          "4.3. Mengembangkan sistem yang menghargai kerja sama antar unit, memberikan dukungan/semangat untuk memastikan tercapainya sinergi dalam rangka pencapaian target kerja organisasi."
        ]
      },
      {
        "level": 5,
        "namaLevel": "Menciptakan situasi kerja sama secara konsisten, baik di dalam maupun di luar instansi.",
        "deskripsi": "Menciptakan situasi kerja sama secara konsisten, baik di dalam maupun di luar instansi.",
        "indikator": [
          "5.1. Menciptakan hubungan kerja yang konstruktif dengan menerapkan norma/etos/nilai-nilai kerja yang baik di dalam dan di luar organisasi; meningkatkan produktivitas dan menjadi panutan dalam organisasi.",
          "5.2. Secara konsisten menjaga sinergi agar pemangku kepentingan dapat bekerja sama dengan orang di dalam maupun di luar organisasi.",
          "5.3. Membangun konsensus untuk menggabungkan sumberdaya dari berbagai pemangku kepentingan untuk tujuan bangsa dan negara."
        ]
      }
    ]
  },
  {
    "id": 3,
    "kode": "KOM",
    "nama": "Komunikasi",
    "kategori": "manajerial",
    "definisi": "Kemampuan untuk menerangkan pandangan dan gagasan secara jelas, sistematis disertai argumentasi yang logis dengan cara-cara yang sesuai baik secara lisan maupun tertulis; memastikan pemahaman; mendengarkan aktif dan efektif; mempersuasi, meyakinkan dan membujuk orang lain dalam rangka mencapai tujuan organisasi.",
    "levels": [
      {
        "level": 1,
        "namaLevel": "Menyampaikan informasi dengan jelas, lengkap, pemahaman yang sama.",
        "deskripsi": "Menyampaikan informasi dengan jelas, lengkap, pemahaman yang sama.",
        "indikator": [
          "1.1. Menyampaikan informasi (data), pikiran atau pendapat dengan jelas, singkat dan tepat dengan menggunakan cara/media yang sesuai dan mengikuti alur yang logis.",
          "1.2. Memastikan pemahaman yang sama atas instruksi yang diterima/diberikan.",
          "1.3. Mampu melaksanakan kegiatan surat menyurat sesuai tata naskah organisasi."
        ]
      },
      {
        "level": 2,
        "namaLevel": "Aktif menjalankan komunikasi secara formal dan informal; Bersedia mendengarkan orang lain, menginterpretasikan pesan dengan respon yang sesuai, mampu menyusun materi presentasi, pidato, naskah, laporan, dll.",
        "deskripsi": "Aktif menjalankan komunikasi secara formal dan informal; Bersedia mendengarkan orang lain, menginterpretasikan pesan dengan respon yang sesuai, mampu menyusun materi presentasi, pidato, naskah, laporan, dll.",
        "indikator": [
          "2.1. Menggunakan gaya komunikasi informal untuk meningkatkan hubungan profesional.",
          "2.2. Mendengarkan pihak lain secara aktif; menangkap dan menginterpretasikan pesan-pesan dari orang lain, serta memberikan respon yang sesuai.",
          "2.3. Membuat materi presentasi, pidato, draft naskah, laporan dll sesuai arahan pimpinan."
        ]
      },
      {
        "level": 3,
        "namaLevel": "Berkomunikasi secara asertif, terampil berkomunikasi lisan/tertulis untuk menyampaikan informasi yang sensitif/rumit/kompleks.",
        "deskripsi": "Berkomunikasi secara asertif, terampil berkomunikasi lisan/tertulis untuk menyampaikan informasi yang sensitif/rumit/kompleks.",
        "indikator": [
          "3.1. Menyampaikan suatu informasi yang sensitif/rumit dengan cara penyampaian dan kondisi yang tepat, sehingga dapat dipahami dan diterima oleh pihak lain.",
          "3.2. Menyederhanakan topik yang rumit dan sensitif sehingga lebih mudah dipahami dan diterima orang lain.",
          "3.3. Membuat laporan tahunan/periodik/naskah/dokumen/proposal yang kompleks; membuat surat resmi yang sistematis dan tidak menimbulkan pemahaman yang berbeda; membuat proposal yang rinci dan lengkap."
        ]
      },
      {
        "level": 4,
        "namaLevel": "Mampu mengemukakan pemikiran multidimensi secara lisan dan tertulis untuk mendorong kesepakatan dengan tujuan meningkatkan kinerja secara keseluruhan.",
        "deskripsi": "Mampu mengemukakan pemikiran multidimensi secara lisan dan tertulis untuk mendorong kesepakatan dengan tujuan meningkatkan kinerja secara keseluruhan.",
        "indikator": [
          "4.1. Mengintegrasikan informasi-informasi penting dari berbagai sumber dengan pihak lain untuk mendapatkan pemahaman yang sama.",
          "4.2. Menuangkan pemikiran/konsep dari berbagai sudut pandang/multidimensi dalam bentuk tulisan formal.",
          "4.3. Menyampaikan informasi secara persuasif untuk mendorong pemangku kepentingan sepakat pada langkah-langkah bersama dengan tujuan meningkatkan kinerja secara keseluruhan."
        ]
      },
      {
        "level": 5,
        "namaLevel": "Menggagas sistem komunikasi yang terbuka secara strategis untuk mencari solusi dengan tujuan meningkatkan kinerja.",
        "deskripsi": "Menggagas sistem komunikasi yang terbuka secara strategis untuk mencari solusi dengan tujuan meningkatkan kinerja.",
        "indikator": [
          "5.1. Menghilangkan hambatan komunikasi, mampu berkomunikasi dalam isu-isu nasional yang memiliki resiko tinggi, menggalang hubungan dalam skala strategis di tingkat nasional.",
          "5.2. Menggunakan saluran komunikasi formal dan non formal guna mencapai kesepakatan dengan tujuan meningkatkan kinerja di tingkat instansi/nasional.",
          "5.3. Menggagas sistem komunikasi dengan melibatkan pemangku kepentingan sejak dini untuk mencari solusi dengan tujuan meningkatkan kinerja di tingkat instansi/nasional."
        ]
      }
    ]
  },
  {
    "id": 4,
    "kode": "OPH",
    "nama": "Orientasi pada Hasil",
    "kategori": "manajerial",
    "definisi": "Kemampuan mempertahankan komitmen pribadi yang tinggi untuk menyelesaikan tugas, dapat diandalkan, bertanggung jawab, mampu secara sistimatis mengidentifikasi risiko dan peluang dengan memperhatikan keterhubungan antara perencanaan dan hasil, keberhasilan organisasi.",
    "levels": [
      {
        "level": 1,
        "namaLevel": "Bertanggung jawab untuk memenuhi standar kerja.",
        "deskripsi": "Bertanggung jawab untuk memenuhi standar kerja.",
        "indikator": [
          "1.1. Menyelesaikan tugas dengan tuntas; dapat diandalkan.",
          "1.2. Bekerja dengan teliti dan hati-hati guna meminimalkan kesalahan dengan mengacu pada standar kualitas (SOP).",
          "1.3. Bersedia menerima masukan, mengikuti contoh cara bekerja yang lebih efektif, efisien di lingkungan kerjanya."
        ]
      },
      {
        "level": 2,
        "namaLevel": "Berupaya meningkatkan hasil kerja pribadi yang lebih tinggi dari standar yang ditetapkan, mencari, mencoba metode alternatif untuk peningkatan kinerja.",
        "deskripsi": "Berupaya meningkatkan hasil kerja pribadi yang lebih tinggi dari standar yang ditetapkan, mencari, mencoba metode alternatif untuk peningkatan kinerja.",
        "indikator": [
          "2.1. Menetapkan dan berupaya mencapai standar kerja pribadi yang lebih tinggi dari standar kerja yang ditetapkan organisasi.",
          "2.2. Mencari, mencoba metode kerja alternatif untuk meningkatkan hasil kerjanya.",
          "2.3. Memberi contoh kepada orang-orang di unit kerjanya untuk mencoba menerapkan metode kerja yang efektif yang sudah dilakukannya."
        ]
      },
      {
        "level": 3,
        "namaLevel": "Menetapkan target kerja yang menantang bagi unit kerja, memberi apresiasi dan teguran untuk mendorong kinerja.",
        "deskripsi": "Menetapkan target kerja yang menantang bagi unit kerja, memberi apresiasi dan teguran untuk mendorong kinerja.",
        "indikator": [
          "3.1. Menetapkan target kinerja unit yang lebih tinggi dari target yang ditetapkan organisasi.",
          "3.2. Memberikan apresiasi dan teguran untuk mendorong pencapaian hasil unit kerjanya.",
          "3.3. Mengembangkan metode kerja yang lebih efektif dan efisien untuk mencapai target kerja unitnya."
        ]
      },
      {
        "level": 4,
        "namaLevel": "Mendorong unit kerja mencapai target yang ditetapkan atau melebihi hasil kerja sebelumnya.",
        "deskripsi": "Mendorong unit kerja mencapai target yang ditetapkan atau melebihi hasil kerja sebelumnya.",
        "indikator": [
          "4.1. Mendorong unit kerja di tingkat instansi untuk mencapai kinerja yang melebihi target yang ditetapkan.",
          "4.2. Memantau dan mengevaluasi hasil kerja unitnya agar selaras dengan sasaran strategis instansi.",
          "4.3. Mendorong pemanfaatan sumber daya bersama antar unit kerja dalam rangka meningkatkan efektifitas dan efisiensi pencaian target organisasi."
        ]
      },
      {
        "level": 5,
        "namaLevel": "Meningkatkan mutu pencapaian kerja organisasi.",
        "deskripsi": "Meningkatkan mutu pencapaian kerja organisasi.",
        "indikator": [
          "5.1. Memastikan kualitas sesuai standar dan keberlanjutan hasil kerja organisasi yang memberi kontribusi pada pencapaian target prioritas nasional.",
          "5.2. Memastikan tersedianya sumber daya organisasi untuk menjamin tercapainya target prioritas instansi/nasional.",
          "5.3. Membuat kebijakan untuk menerapkan metode kerja yang lebih efektif-efisien dalam mencapai tujuan prioritas nasional."
        ]
      }
    ]
  },
  {
    "id": 5,
    "kode": "PP",
    "nama": "Pelayanan Publik",
    "kategori": "manajerial",
    "definisi": "Kemampuan dalam melaksanakan tugas-tugas pemerintahan, pembangunan dan kegiatan pemenuhan kebutuhan pelayanan publik secara profesional, transparan,mengikuti standar pelayanan yang objektif, netral, tidak memihak, tidak diskriminatif, serta tidak terpengaruh kepentingan pribadi/kelompok/golongan/partai politik.",
    "levels": [
      {
        "level": 1,
        "namaLevel": "Menjalankan tugas mengikuti standar pelayanan.",
        "deskripsi": "Menjalankan tugas mengikuti standar pelayanan.",
        "indikator": [
          "1.1. Mampu mengerjakan tugas-tugas dengan mengikuti standar pelayanan yang objektif, netral, tidak memihak, tidak diskriminatif, transparan, dan tidak terpengaruh kepentingan pribadi/kelompok/partai politik.",
          "1.2. Melayani kebutuhan, permintaan, dan keluhan pemangku kepentingan.",
          "1.3. Menyelesaikan masalah dengan tepat tanpa bersikap membela diri dalam kapasitas sebagai pelaksana pelayanan publik."
        ]
      },
      {
        "level": 2,
        "namaLevel": "Mampu mensupervisi/mengawasi/menyelia dan menjelaskan proses pelaksanaan tugas tugas pemerintahan/pelayanan publik secara transparan.",
        "deskripsi": "Mampu mensupervisi/mengawasi/menyelia dan menjelaskan proses pelaksanaan tugas tugas pemerintahan/pelayanan publik secara transparan.",
        "indikator": [
          "2.1. Menunjukan sikap yakin dalam mengerjakan tugas-tugas pemerintahan/pelayanan publik, mampu menyelia dan menjelaskan secara obyektif bila ada yang mempertanyakan kebijakan yang diambil.",
          "2.2. Secara aktif mencari informasi untuk mengenali kebutuhan pemangku kepentingan agar dapat menjalankan pelaksanaan tugas pemerintahan, pembangunan dan pelayanan publik secara cepat dan tanggap.",
          "2.3. Mampu mengenali dan memanfaatkan kebiasaan, tatacara, situasi tertentu sehingga apa yang disampaikan menjadi perhatian pemangku kepentingan dalam hal penyelesaian tugas-tugas pemerintahan, pembangunan dan pelayanan publik."
        ]
      },
      {
        "level": 3,
        "namaLevel": "Mampu memanfaatkan kekuatan kelompok serta memperbaiki standar pelayanan publik di lingkup unit kerja.",
        "deskripsi": "Mampu memanfaatkan kekuatan kelompok serta memperbaiki standar pelayanan publik di lingkup unit kerja.",
        "indikator": [
          "3.1. Memahami, mendeskripsikan pengaruh dan hubungan/kekuatan kelompok yang sedang berjalan di organisasi (aliansi atau persaingan), dan dampaknya terhadap unit kerja untuk menjalankan tugas pemerintahan secara profesional dan netral, tidak memihak.",
          "3.2. Menggunakan keterampilan dan pemahaman lintas organisasi untuk secara efektif memfasilitasi kebutuhan kelompok yang lebih besar dengan cara-cara yang mengikuti standar objektif, transparan, profesional, sehingga tidak merugikan para pihak di lingkup pelayanan publik unit kerjanya.",
          "3.3. Mengimplementasikan cara-cara yang efektif untuk memantau dan mengevaluasi masalah yang dihadapi pemangku kepentingan/masyarakat serta mengantisipasi kebutuhan mereka saat menjalankan tugas pelayanan publik di unit kerjanya."
        ]
      },
      {
        "level": 4,
        "namaLevel": "Mampu memonitor, mengevaluasi, memperhitungkan dan mengantisipasi dampak dari isu-isu jangka panjang, kesempatan, atau kekuatan politik dalam hal pelayanan kebutuhan pemangku kepentingan yang transparan, objektif,dan profesional.",
        "deskripsi": "Mampu memonitor, mengevaluasi, memperhitungkan dan mengantisipasi dampak dari isu-isu jangka panjang, kesempatan, atau kekuatan politik dalam hal pelayanan kebutuhan pemangku kepentingan yang transparan, objektif,dan profesional.",
        "indikator": [
          "4.1. Memahami dan memberi perhatian kepada isu-isu jangka panjang, kesempatan atau kekuatan politik yang mempengaruhi organisasi dalam hubungannya dengan dunia luar, memperhitungkan dan mengantisipasi dampak terhadap pelaksanaan tugas-tugas pelayanan publik secara objektif, transparan, dan professional dalam lingkup organisasi.",
          "4.2. Menjaga agar kebijakan pelayanan publik yang diselenggarakan oleh instansinya telah selaras dengan standar pelayanan yang objektif, netral, tidak memihak, tidak diskriminatif, serta tidak terpengaruh kepentingan pribadi/kelompok/partai politik.",
          "4.3. Menerapkan strategi jangka panjang yang berfokus pada pemenuhan kebutuhan pemangku kepentingan dalam menyusun kebijakan dengan mengikuti standar objektif, netral, tidak memihak, tidak diskriminatif, transparan, tidak terpengaruh kepentingan pribadi/kelompok."
        ]
      },
      {
        "level": 5,
        "namaLevel": "Mampu memastikan kebijakan kebijakan pelayanan publik yang menjamin terselenggaranya pelayanan publik yang objektif, netral, tidak memihak, tidak diskriminatif, serta tidak terpengaruh kepentingan pribadi/kelompok/partai politik.",
        "deskripsi": "Mampu memastikan kebijakan kebijakan pelayanan publik yang menjamin terselenggaranya pelayanan publik yang objektif, netral, tidak memihak, tidak diskriminatif, serta tidak terpengaruh kepentingan pribadi/kelompok/partai politik.",
        "indikator": [
          "5.1. Mampu menciptakan kebijakan kebijakan pelayanan publik yang menjamin terselenggaranya pelayanan publik yang objektif, netral, tidak memihak, tidak diskriminatif, serta tidak terpengaruh kepentingan pribadi/kelompok/partai politik.",
          "5.2. Menginternalisasikan nilai dan semangat pelayanan publik yang mengikuti standar objektif, netral, tidak memihak, tidak diskriminatif, transparan, tidak terpengaruh kepentingan pribadi/kelompok kepada setiap individu di lingkungan instansi/nasional.",
          "5.3. Menjamin terselenggaranya pelayanan publik yang objektif, netral, tidak memihak, tidak diskriminatif, serta tidak terpengaruh kepentingan pribadi/kelompok/partai politik."
        ]
      }
    ]
  },
  {
    "id": 6,
    "kode": "PDOL",
    "nama": "Pengembangan Diri dan Orang Lain",
    "kategori": "manajerial",
    "definisi": "Kemampuan untuk meningkatkan pengetahuan dan menyempurnakan keterampilan diri; menginspirasi orang lain untuk mengembangkan dan menyempurnakan pengetahuan dan keterampilan yang relevan dengan pekerjaan dan pengembangan karir jangka panjang, mendorong kemauan belajar sepanjang hidup, memberikan saran/bantuan, umpan balik, bimbingan untuk membantu orang lain untuk mengembangkan potensi dirinya.",
    "levels": [
      {
        "level": 1,
        "namaLevel": "Pengembangan diri.",
        "deskripsi": "Pengembangan diri.",
        "indikator": [
          "1.1. Mengidentifikasi kebutuhan pengembangan diri dan menyeleksi sumber serta metodologi pembelajaran yang diperlukan.",
          "1.2. Menunjukkan usaha mandiri untuk mempelajari keterampilan atau kemampuan baru dari berbagai media pembelajaran.",
          "1.3. Berupaya meningkatkan diri dengan belajar dari orang-orang lain yang berwawasan luas di dalam organisasi."
        ]
      },
      {
        "level": 2,
        "namaLevel": "Meningkatkan kemampuan bawahan dengan memberikan contoh dan penjelasan cara melaksanakan suatu pekerjaan.",
        "deskripsi": "Meningkatkan kemampuan bawahan dengan memberikan contoh dan penjelasan cara melaksanakan suatu pekerjaan.",
        "indikator": [
          "2.1. Meningkatkan kemampuan bawahan dengan memberikan contoh, instruksi, penjelasan dan petunjuk praktis yang jelas kepada bawahan dalam menyelesaikan suatu pekerjaan.",
          "2.2. Membantu bawahan untuk mempelajari proses, program atau sistem baru.",
          "2.3. Menggunakan metode lain untuk meyakinkan bahwa orang lain telah memahami penjelasan atau pengarahan."
        ]
      },
      {
        "level": 3,
        "namaLevel": "Memberikan umpan balik, membimbing.",
        "deskripsi": "Memberikan umpan balik, membimbing.",
        "indikator": [
          "3.1. Memberikan tugas-tugas yang menantang pada bawahan sebagai media belajar untuk mengembangkan kemampuannya.",
          "3.2. Mengamati bawahan dalam mengerjakan tugasnya dan memberikan umpan balik yang objektif dan jujur; melakukan diskusi dengan bawahan untuk memberikan bimbingan dan umpan balik yang berguna bagi bawahan.",
          "3.3. Mendorong kepercayaan diri bawahan; memberikan kepercayaan penuh pada bawahan untuk mengerjakan tugas dengan caranya sendiri; memberi kesempatan dan membantu bawahan menemukan peluang untuk berkembang."
        ]
      },
      {
        "level": 4,
        "namaLevel": "Menyusun program pengembangan jangka panjang dalam rangka mendorong manajemen pembelajaran.",
        "deskripsi": "Menyusun program pengembangan jangka panjang dalam rangka mendorong manajemen pembelajaran.",
        "indikator": [
          "4.1. Menyusun program pengembangan jangka panjang bersama-sama dengan bawahan, termasuk didalamnya penetapan tujuan, bimbingan, penugasan dan pengalaman lainnya, serta mengalokasikan waktu untuk mengikuti pelatihan/pendidikan/pengembangan kompetensi dan karir.",
          "4.2. Melaksanakan manajemen pembelajaran termasuk evaluasi dan umpan balik pada tataran organisasi.",
          "4.3. Mengembangkan orang-orang disekitarnya secara konsisten, melakukan kaderisasi untuk posisi-posisi di unit kerjanya."
        ]
      },
      {
        "level": 5,
        "namaLevel": "Menciptakan situasi yang mendorong organisasi untuk mengembangkan kemampuan belajar secara berkelanjutan dalam rangka mendukung pencapaian hasil.",
        "deskripsi": "Menciptakan situasi yang mendorong organisasi untuk mengembangkan kemampuan belajar secara berkelanjutan dalam rangka mendukung pencapaian hasil.",
        "indikator": [
          "5.1. Menciptakan situasi yang mendorong individu, kelompok, unit kerja untuk mengembangkan kemampuan belajar secara berkelanjutan di tingkat instansi.",
          "5.2. Merekomendasikan/memberikan penghargaan bagi upaya pengembangan yang berhasil, memastikan dukungan bagi orang lain dalam mengembangkan kemampuan dalam unit kerja di tingkat instansi.",
          "5.3. Memberikan inspirasi kepada individu atau kelompok untuk belajar secara berkelanjutan dalam penerapan di tingkat instansi."
        ]
      }
    ]
  },
  {
    "id": 7,
    "kode": "MP",
    "nama": "Mengelola Perubahan",
    "kategori": "manajerial",
    "definisi": "Kemampuan dalam menyesuaikan diri dengan situasi yang baru atau berubah dan tidak bergantung secara berlebihan pada metode dan proses lama, mengambil tindakan untuk mendukung dan melaksanakan insiatif perubahan, memimpin usaha perubahan, mengambil tanggung jawab pribadi untuk memastikan perubahan berhasil diimplementasikan secara efektif.",
    "levels": [
      {
        "level": 1,
        "namaLevel": "Mengikuti perubahan dengan arahan.",
        "deskripsi": "Mengikuti perubahan dengan arahan.",
        "indikator": [
          "1.1. Sadar mengenai perubahan yang terjadi di organisasi dan berusaha menyesuaikan diri dengan perubahan tersebut.",
          "1.2. Mengikuti perubahan secara terbuka sesuai petunjuk/pedoman.",
          "1.3. Menyesuaikan cara kerja lama dengan menerapkan metode/proses baru dengan bimbingan orang lain."
        ]
      },
      {
        "level": 2,
        "namaLevel": "Proaktif beradaptasi mengikuti perubahan.",
        "deskripsi": "Proaktif beradaptasi mengikuti perubahan.",
        "indikator": [
          "2.1. Menyesuaikan cara kerja lama dengan menerapkan metode/proses baru selaras dengan ketentuan yang berlaku tanpa arahan orang lain.",
          "2.2. Mengembangkan kemampuan diri untuk menghadapi perubahan.",
          "2.3. Cepat dan tanggap dalam menerima perubahan."
        ]
      },
      {
        "level": 3,
        "namaLevel": "Membantu orang lain mengikuti perubahan, mengantisipasi perubahan secara tepat.",
        "deskripsi": "Membantu orang lain mengikuti perubahan, mengantisipasi perubahan secara tepat.",
        "indikator": [
          "3.1. Membantu orang lain dalam melakukan perubahan.",
          "3.2. Menyesuaikan prioritas kerja secara berulang-ulang jika diperlukan.",
          "3.3. Mengantisipasi perubahan yang dibutuhkan oleh unit kerjanya secara tepat. Memberikan solusi efektif terhadap masalah yang ditimbulkan oleh adanya perubahan."
        ]
      },
      {
        "level": 4,
        "namaLevel": "Memimpin perubahan pada unit kerja.",
        "deskripsi": "Memimpin perubahan pada unit kerja.",
        "indikator": [
          "4.1. Mengarahkan unit kerja untuk lebih siap dalam menghadapi perubahan termasuk memitigasi risiko yang mungkin terjadi.",
          "4.2. Memastikan perubahan sudah diterapkan secara aktif di lingkup unit kerjanya secara berkala.",
          "4.3. Memimpin dan memastikan penerapan program-program perubahan selaras antar unit kerja."
        ]
      },
      {
        "level": 5,
        "namaLevel": "Memimpin, menggalang dan menggerakkan dukungan pemangku kepentingan untuk menjalankan perubahan secara berkelanjutan pada tingkat instansi/nasional.",
        "deskripsi": "Memimpin, menggalang dan menggerakkan dukungan pemangku kepentingan untuk menjalankan perubahan secara berkelanjutan pada tingkat instansi/nasional.",
        "indikator": [
          "5.1. Membuat kebijakan-kebijakan yang mendorong perubahan yang berdampak pada pencapaian sasaran prioritas nasional.",
          "5.2. Menggalang dan menggerakkan dukungan para pemangku kepentingan untuk mengimplementasikan perubahan yang telah ditetapkan.",
          "5.3. Secara berkelanjutan, mencari cara-cara baru untuk memberi nilai tambah bagi perubahan yang tengah dijalankan agar memberi manfaat yang lebih besar bagi para pemangku kepentingan."
        ]
      }
    ]
  },
  {
    "id": 8,
    "kode": "PK",
    "nama": "Pengambilan Keputusan",
    "kategori": "manajerial",
    "definisi": "Kemampuan membuat keputusan yang baik secara tepat waktu dan dengan keyakinan diri setelah mempertimbangkan prinsip kehati-hatian, dirumuskan secara sistematis dan seksama berdasarkan berbagai informasi, alternatif pemecahan masalah dan konsekuensinya, serta bertanggung jawab atas keputusan yang diambil.",
    "levels": [
      {
        "level": 1,
        "namaLevel": "Mengumpulkan informasi untuk bertindak sesuai kewenangan.",
        "deskripsi": "Mengumpulkan informasi untuk bertindak sesuai kewenangan.",
        "indikator": [
          "1.1. Mengumpulkan dan mempertimbangkan informasi yang dibutuhkan dalam mencari solusi.",
          "1.2. Mengenali situasi/pilihan yang tepat untuk bertindak sesuai kewenangan.",
          "1.3. Mempertimbangkan kemungkinan solusi yang dapat diterapkan dalam pekerjaan rutin berdasarkan kebijakan dan prosedur yang telah ditentukan."
        ]
      },
      {
        "level": 2,
        "namaLevel": "Menganalisis masalah secara mendalam.",
        "deskripsi": "Menganalisis masalah secara mendalam.",
        "indikator": [
          "2.1. Melakukan analisis secara mendalam terhadap informasi yang tersedia dalam upaya mencari solusi.",
          "2.2. Mempertimbangkan berbagai alternatif yang ada sebelum membuat kesimpulan.",
          "2.3. Membuat keputusan operasional berdasarkan kesimpulan dari berbagai sumber informasi sesuai dengan pedoman yang ada."
        ]
      },
      {
        "level": 3,
        "namaLevel": "Membandingkan berbagai alternatif, menyeimbangkan risiko keberhasilan dalam implementasi.",
        "deskripsi": "Membandingkan berbagai alternatif, menyeimbangkan risiko keberhasilan dalam implementasi.",
        "indikator": [
          "3.1. Membandingkan berbagai alternatif tindakan dan implikasinya.",
          "3.2. Memilih alternatif solusi yang terbaik, membuat keputusan operasional mengacu pada alternatif solusi terbaik yang didasarkan pada analisis data yang sistematis, seksama, mengikuti prinsip kehati-hatian.",
          "3.3. Menyeimbangkan antara kemungkinan risiko dan keberhasilan dalam implementasinya."
        ]
      },
      {
        "level": 4,
        "namaLevel": "Menyelesaikan masalah yang mengandung risiko tinggi, mengantisipasi dampak keputusan, membuat tindakan pengamanan; mitigasi risiko.",
        "deskripsi": "Menyelesaikan masalah yang mengandung risiko tinggi, mengantisipasi dampak keputusan, membuat tindakan pengamanan; mitigasi risiko.",
        "indikator": [
          "4.1. Menyusun dan/atau memutuskan konsep penyelesaian masalah yang melibatkan beberapa/seluruh fungsi dalam organisasi.",
          "4.2. Menghasilkan solusi dari berbagai masalah yang kompleks, terkait dengan bidang kerjanya yang berdampak pada pihak lain.",
          "4.3. Membuat keputusan dan mengantisipasi dampak keputusannya serta menyiapkan tindakan penanganannya (mitigasi risiko)."
        ]
      },
      {
        "level": 5,
        "namaLevel": "Menghasilkan solusi dan mengambil keputusan untuk mengatasi permasalahan jangka panjang/strategis, berdampak nasional.",
        "deskripsi": "Menghasilkan solusi dan mengambil keputusan untuk mengatasi permasalahan jangka panjang/strategis, berdampak nasional.",
        "indikator": [
          "5.1. Menghasilkan solusi yang dapat mengatasi permasalahan jangka panjang.",
          "5.2. Menghasilkan solusi strategis yang berdampak pada tataran instansi/nasional.",
          "5.3. Membuat keputusan atau kebijakan yang berdampak nasional dengan memitigasi risiko yang mungkin timbul."
        ]
      }
    ]
  },
  {
    "id": 9,
    "kode": "PB",
    "nama": "Perekat Bangsa",
    "kategori": "sosial_kultural",
    "definisi": "Kemampuan dalam mempromosikan sikap toleransi, keterbukaan, peka terhadap perbedaan individu/kelompok masyarakat; mampu menjadi perpanjangan tangan pemerintah dalam mempersatukan masyarakat dan membangun hubungan sosial psikologis dengan masyarakat di tengah kemajemukan Indonesia sehingga menciptakan kelekatan yang kuat antara ASN dan para pemangku kepentingan serta diantara para pemangku kepentingan itu sendiri; menjaga, mengembangkan, dan mewujudkan rasa persatuan dan kesatuan dalam kehidupan bermasyarakat,berbangsa dan bernegara Indonesia.",
    "levels": [
      {
        "level": 1,
        "namaLevel": "Peka memahami dan menerima kemajemukan.",
        "deskripsi": "Peka memahami dan menerima kemajemukan.",
        "indikator": [
          "1.1. Mampu memahami, menerima, peka terhadap perbedaan individu/kelompok masyarakat.",
          "1.2. Terbuka, ingin belajar tentang perbedaan/kemajemukan masyarakat.",
          "1.3. Mampu bekerja bersama dengan individu yang berbeda latar belakang dengan-nya."
        ]
      },
      {
        "level": 2,
        "namaLevel": "Aktif mengembangkan sikap saling menghargai, menekankan persamaan dan persatuan.",
        "deskripsi": "Aktif mengembangkan sikap saling menghargai, menekankan persamaan dan persatuan.",
        "indikator": [
          "2.1. Menampilkan sikap dan perilaku yang peduli akan nilai-nilai keberagaman dan menghargai perbedaan.",
          "2.2. Membangun hubungan baik antar individu dalam organisasi, mitra kerja, pemangku kepentingan.",
          "2.3. Bersikap tenang, mampu mengendalikan emosi, kemarahan dan frustasi dalam menghadapi pertentangan yang ditimbulkan oleh perbedaan latar belakang, agama/kepercayaan, suku, jender, sosial ekonomi, preferensi politik di lingkungan unit kerjanya."
        ]
      },
      {
        "level": 3,
        "namaLevel": "Mempromosikan, mengembangkan sikap toleransi dan persatuan.",
        "deskripsi": "Mempromosikan, mengembangkan sikap toleransi dan persatuan.",
        "indikator": [
          "3.1. Mempromosikan sikap menghargai perbedaan di antara orang-orang yang mendorong toleransi dan keterbukaan.",
          "3.2. Melakukan pemetaan sosial di masyarakat sehingga dapat memberikan respon yang sesuai dengan budaya yang berlaku. Mengidentifikasi potensi kesalah-pahaman yang diakibatkan adanya keragaman budaya yang ada.",
          "3.3. Menjadi mediator untuk menyelesaikan konflik atau mengurangi dampak negatif dari konflik atau potensi konflik."
        ]
      },
      {
        "level": 4,
        "namaLevel": "Mendayagunakan perbedaan secara konstruktif dan kreatif untuk meningkatkan efektifitas organisasi.",
        "deskripsi": "Mendayagunakan perbedaan secara konstruktif dan kreatif untuk meningkatkan efektifitas organisasi.",
        "indikator": [
          "4.1. Menginisiasi dan merepresentasikan pemerintah di lingkungan kerja dan masyarakat untuk senantiasa menjaga persatuan dan kesatuan dalam keberagaman dan menerima segala bentuk perbedaan dalam kehidupan bermasyarakat.",
          "4.2. Mampu mendayagunakan perbedaan latar belakang, agama/kepercayaan, suku, jender, sosial ekonomi, preferensi politik untuk mencapai kelancaran pencapaian tujuan organisasi.",
          "4.3. Mampu membuat program yang mengakomodasi perbedaan latar belakang, agama/kepercayaan, suku, jender, sosial ekonomi, preferensi politik."
        ]
      },
      {
        "level": 5,
        "namaLevel": "Wakil pemerintah untuk membangun hubungan sosial psikologis.",
        "deskripsi": "Wakil pemerintah untuk membangun hubungan sosial psikologis.",
        "indikator": [
          "5.1. Menjadi wakil pemerintah yang mampu membangun hubungan sosial psikologis dengan masyarakat sehingga menciptakan kelekatan yang kuat antara ASN dan para pemangku kepentingan serta diantara para pemangku kepentingan itu sendiri.",
          "5.2. Mampu mengkomunikasikan dampak risiko yang teridentifikasi dan merekomendasikan tindakan korektif berdasarkan pertimbangan perbedaan latar belakang, agama/kepercayaan, suku, jender, sosial ekonomi, preferensi politik untuk membangun hubungan jangka panjang.",
          "5.3. Mampu membuat kebijakan yang mengakomodasi perbedaan latar belakang, agama/kepercayaan, suku, jender, sosial ekonomi, preferensi politik yang berdampak positif secara nasional."
        ]
      }
    ]
  }
];

async function main() {
  const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
  });
  try {
    console.log("[seed-kamus] Mulai sinkronisasi Kamus Kompetensi dari data development...");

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
    console.log(`[seed-kamus] Selesai! Total ${totalLevel} level indikator berhasil disinkronkan.`);
  } finally {
    await prisma.$disconnect();
  }
}

if (process.argv[1]?.includes("seed-kamus")) {
  main().catch((e) => {
    console.error("[seed-kamus] Gagal:", e);
    process.exit(1);
  });
}
