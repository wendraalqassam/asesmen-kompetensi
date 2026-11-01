import { TableCell, TableRow } from "@/components/ui/table";

interface Props {
  kode: string;
  nama: string;
  inputOleh: string;
  /** Jumlah kompetensi yang dicakup metode ini secara default saat ini. */
  jumlahDicakup: number;
}

/** Baris metode master — read-only, bobot default diatur lewat dialog "Atur Bobot per Kompetensi" di header card. */
export function BarisBobotMetode({ kode, nama, inputOleh, jumlahDicakup }: Props) {
  return (
    <TableRow>
      <TableCell className="pl-6 font-mono text-muted-foreground">{kode}</TableCell>
      <TableCell className="font-medium">{nama}</TableCell>
      <TableCell className="text-muted-foreground capitalize">{inputOleh}</TableCell>
      <TableCell className="pr-6 text-muted-foreground">
        {jumlahDicakup === 0 ? "Belum ada" : `${jumlahDicakup} kompetensi`}
      </TableCell>
    </TableRow>
  );
}
