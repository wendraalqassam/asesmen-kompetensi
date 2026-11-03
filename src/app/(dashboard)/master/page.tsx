import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  bobotKompetensiPerMetode,
  daftarKompetensi,
  daftarKompetensiAktif,
  daftarMetode,
  skalaNilaiDefault,
} from "@/features/master/queries";
import { BarisBobotMetode } from "@/features/master/components/baris-bobot-metode";
import { BarisKompetensi } from "@/features/master/components/baris-kompetensi";
import { DialogBobotDefault } from "@/features/master/components/dialog-bobot-default";
import { DialogTambahKompetensi } from "@/features/master/components/dialog-tambah-kompetensi";
import { FormSkalaNilaiDefault } from "@/features/master/components/form-skala-nilai-default";

export default async function MasterKompetensiMetodePage() {
  const [kompetensi, kompetensiAktif, metode, bobotAwal, skala] = await Promise.all([
    daftarKompetensi(),
    daftarKompetensiAktif(),
    daftarMetode(),
    bobotKompetensiPerMetode(),
    skalaNilaiDefault(),
  ]);
  const kompetensiPilihan = kompetensiAktif.map((k) => ({
    id: k.id,
    nama: k.nama,
    kategori: k.kategori,
    levelStandarDefault: k.levelStandarDefault ?? null,
  }));
  const metodePilihan = metode.map((m) => ({ id: m.id, nama: m.nama, kode: m.kode }));
  const bobotAwalObj = Object.fromEntries(bobotAwal);

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Kompetensi Manajerial, Sosial Kultural & Teknis</CardTitle>
            <DialogTambahKompetensi />
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-6">Kode</TableHead>
                  <TableHead>Nama</TableHead>
                  <TableHead>Kategori</TableHead>
                  <TableHead className="pr-6 text-right">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {kompetensi.map((k) => (
                  <BarisKompetensi key={k.id} id={k.id} kode={k.kode} nama={k.nama} kategori={k.kategori} aktif={k.aktif} />
                ))}
              </TableBody>
            </Table>
            <p className="px-6 py-3 text-xs text-muted-foreground">
              Kompetensi yang dinonaktifkan tidak lagi ditawarkan sbg pilihan baru di Kompetensi Simulasi Target
              Jabatan, tapi Target Jabatan yang sudah memakainya tetap utuh (tidak dihapus permanen).
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Metode & Bobot Default</CardTitle>
            <DialogBobotDefault metodeSemua={metodePilihan} kompetensiSemua={kompetensiPilihan} awal={bobotAwalObj} />
          </CardHeader>
          <CardContent className="p-0">
            <p className="px-6 pb-3 text-xs text-muted-foreground">
              Nilai awal saat Target Jabatan baru dibuat — Target Jabatan yang sudah ada tidak ikut berubah, dan
              admin tetap bisa menyusun ulang metode & bobot per Target Jabatan dari tab Ringkasan-nya.
            </p>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-6">Kode</TableHead>
                  <TableHead>Nama</TableHead>
                  <TableHead>Diinput Oleh</TableHead>
                  <TableHead className="pr-6">Cakupan Default</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {metode.map((m) => (
                  <BarisBobotMetode
                    key={m.id}
                    kode={m.kode}
                    nama={m.nama}
                    inputOleh={m.inputOleh}
                    jumlahDicakup={Object.keys(bobotAwal.get(m.id) ?? {}).length}
                  />
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Skala Nilai Default</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="pb-3 text-xs text-muted-foreground">
            Nilai awal saat Target Jabatan baru dibuat — otomatis diterapkan ke semua kompetensinya. Target Jabatan
            yang sudah ada tidak ikut berubah, dan admin tetap bisa menyusun ulang (pisah jadi beberapa skala, ganti
            kriteria, dst.) per Target Jabatan dari tab Skor Kompetensi-nya. Kosongkan kalau tidak mau ada default —
            Target Jabatan baru akan dibuat tanpa Skala Nilai, sama seperti sebelumnya.
          </p>
          <FormSkalaNilaiDefault
            namaAwal={skala?.nama ?? "Skala Standar 4-Poin"}
            opsiAwal={skala?.opsi.map((o) => ({ id: o.id, label: o.label, skor: Number(o.skor), urutan: o.urutan })) ?? []}
          />
        </CardContent>
      </Card>
    </div>
  );
}
