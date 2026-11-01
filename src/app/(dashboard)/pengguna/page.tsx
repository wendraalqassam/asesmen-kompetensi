import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { sesiAktifView } from "@/features/auth/peran-aktif";
import { daftarPengguna } from "@/features/pengguna/queries";
import { DialogBuatPengguna } from "@/features/pengguna/components/dialog-buat-pengguna";
import { BarisPengguna } from "@/features/pengguna/components/baris-pengguna";

export default async function PenggunaPage() {
  const sesi = await sesiAktifView();
  const pengguna = await daftarPengguna();

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold tracking-tight">Manajemen Pengguna</h1>
        <DialogBuatPengguna viewerRole={sesi.role} />
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-6">Nama</TableHead>
                <TableHead>Username</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Peran</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="pr-6 text-right">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {pengguna.map((p) => (
                <BarisPengguna
                  key={p.id}
                  userId={p.id}
                  nama={p.nama}
                  username={p.username}
                  email={p.email}
                  role={p.role}
                  isActive={p.isActive}
                  diriSendiri={p.id === sesi.id}
                  viewerRole={sesi.role}
                />
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
