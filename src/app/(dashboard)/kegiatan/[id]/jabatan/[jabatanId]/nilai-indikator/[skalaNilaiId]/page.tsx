import { notFound } from "next/navigation";
import { kegiatanJabatanById, kompetensiTerpilihJabatan } from "@/features/kegiatan-jabatan/queries";
import { detailSkalaNilai, kompetensiBelumTerpetakan, pemetaanKompetensiSkala } from "@/features/nilai-indikator/queries";
import { FormSkalaNilai } from "@/features/nilai-indikator/components/form-skala-nilai";
import { pengaturanTerkunci } from "@/features/kegiatan/service";
import { skalaNilaiDefault } from "@/features/master/queries";

export default async function SkalaNilaiFormPage({
  params,
}: {
  params: Promise<{ id: string; jabatanId: string; skalaNilaiId: string }>;
}) {
  const { id, jabatanId, skalaNilaiId: param } = await params;
  const modeBaru = param === "baru";

  const jabatan = await kegiatanJabatanById(jabatanId); // di-cache — sudah diambil layout
  if (!jabatan) notFound();
  const terkunci = pengaturanTerkunci(jabatan.status);
  if (modeBaru && terkunci) notFound(); // tidak boleh buat baru saat sudah terkunci

  const kompetensiSemua = (await kompetensiTerpilihJabatan(jabatanId)).map((k) => ({ id: k.id, nama: k.nama }));
  const pemetaan = await pemetaanKompetensiSkala(jabatanId);

  if (modeBaru) {
    const pemetaanLain = [...pemetaan.entries()]
      .filter(([, skala]) => skala)
      .map(([kompetensiId, skala]) => ({ kompetensiId, skalaNilaiNama: skala!.nama }));

    // Selalu tawarkan template Skala Nilai Default (features/master) sbg
    // titik awal nama & nilainya di form "buat baru" ini — admin tetap bebas
    // mengubahnya sebelum simpan. Kompetensi yang ikut dicentang otomatis
    // dibatasi ke yang BENAR-BENAR belum punya Skala Nilai apa pun
    // (kompetensiBelumTerpetakan) — bukan seluruh kompetensi — supaya tidak
    // bentrok dgn validasi "tidak boleh mencentang kompetensi yang sudah
    // dipetakan ke skala lain" di atas.
    const [templateDefault, kompetensiTanpaSkala] = await Promise.all([
      skalaNilaiDefault(),
      kompetensiBelumTerpetakan(jabatanId),
    ]);
    // Semua kompetensi sudah punya Skala Nilai — tidak ada lagi yang bisa
    // dipetakan ke skala baru, tolak akses langsung ke URL ini juga.
    if (jabatan.kompetensi.length > 0 && kompetensiTanpaSkala.length === 0) notFound();

    return (
      <div className="flex flex-col gap-4">
        <h2 className="text-lg font-semibold">Buat Skala Nilai Baru</h2>
        <FormSkalaNilai
          kegiatanId={id}
          kegiatanJabatanId={jabatanId}
          skalaNilaiId={null}
          namaAwal={templateDefault?.nama ?? ""}
          opsiAwal={
            templateDefault?.opsi.map((o) => ({ label: o.label, skor: Number(o.skor), urutan: o.urutan })) ?? []
          }
          kompetensiSemua={kompetensiSemua}
          kompetensiTerpilihAwal={templateDefault ? kompetensiTanpaSkala.map((k) => k.id) : []}
          pemetaanLain={pemetaanLain}
          terkunci={terkunci}
        />
      </div>
    );
  }

  const skala = await detailSkalaNilai(param);
  if (!skala) notFound();

  const pemetaanLain = [...pemetaan.entries()]
    .filter(([, s]) => s && s.id !== skala.id)
    .map(([kompetensiId, s]) => ({ kompetensiId, skalaNilaiNama: s!.nama }));

  return (
    <div className="flex flex-col gap-4">
      <h2 className="text-lg font-semibold">Edit Skala Nilai: {skala.nama}</h2>
      <FormSkalaNilai
        kegiatanId={id}
        kegiatanJabatanId={jabatanId}
        skalaNilaiId={skala.id}
        namaAwal={skala.nama}
        opsiAwal={skala.opsi.map((o) => ({ id: o.id, label: o.label, skor: Number(o.skor), urutan: o.urutan }))}
        kompetensiSemua={kompetensiSemua}
        kompetensiTerpilihAwal={skala.kompetensiIds}
        pemetaanLain={pemetaanLain}
        terkunci={terkunci}
      />
    </div>
  );
}
