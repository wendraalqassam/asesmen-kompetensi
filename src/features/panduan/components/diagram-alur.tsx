"use client";

import { useMemo } from "react";
import { Background, Controls, MiniMap, Position, ReactFlow, type Edge, type Node } from "@xyflow/react";
import "@xyflow/react/dist/style.css";

type Peran = "admin" | "asesor" | "pimpinan" | "sistem" | "gerbang";

const WARNA_PERAN: Record<Peran, string> = {
  admin: "var(--chart-1)",
  asesor: "var(--chart-2)",
  pimpinan: "var(--chart-3)",
  sistem: "var(--muted-foreground)",
  gerbang: "var(--destructive)",
};

const LABEL_PERAN: Record<Peran, string> = {
  admin: "Admin",
  asesor: "Asesor",
  pimpinan: "Pimpinan",
  sistem: "Sistem",
  gerbang: "Gerbang",
};

interface DataNode {
  peran: Peran;
  judul: string;
  deskripsi?: string;
}

function NodeAlur({ peran, judul, deskripsi }: DataNode) {
  return (
    <div
      className="w-64 rounded-lg border bg-card px-3 py-2 shadow-sm"
      style={{ borderLeftWidth: 4, borderLeftColor: WARNA_PERAN[peran] }}
    >
      <span className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: WARNA_PERAN[peran] }}>
        {LABEL_PERAN[peran]}
      </span>
      <p className="text-sm font-medium text-card-foreground">{judul}</p>
      {deskripsi && <p className="mt-0.5 text-xs text-muted-foreground">{deskripsi}</p>}
    </div>
  );
}

function buatNode(id: string, x: number, y: number, peran: Peran, judul: string, deskripsi?: string): Node {
  return {
    id,
    position: { x, y },
    data: { label: <NodeAlur peran={peran} judul={judul} deskripsi={deskripsi} /> },
    sourcePosition: Position.Bottom,
    targetPosition: Position.Top,
    // Node bawaan React Flow biasanya berbentuk kotak putih polos — ditimpa
    // transparan+tanpa border di sini krn tampilan kartu sesungguhnya sudah
    // datang dari NodeAlur (data.label), bukan dari style node itu sendiri.
    style: { background: "transparent", border: "none", padding: 0, width: "auto" },
  };
}

const NODES: Node[] = [
  buatNode("kegiatan", 460, 0, "admin", "Buat Kegiatan", "Judul, tujuan, tanggal mulai/selesai"),
  buatNode("jabatan", 460, 110, "admin", "Tambah Target Jabatan", "Satu per posisi yang dites — nama jabatan"),
  buatNode("ringkasan", 460, 220, "admin", "Atur Ringkasan", "Metode, Kompetensi Simulasi, Bobot Penilaian, Level Standar"),
  buatNode("peserta", 460, 330, "admin", "Tambah/Impor Peserta", "Manual satu-satu atau massal dari Excel"),
  buatNode("plotting", 460, 440, "admin", "Plotting Asesor", "Assign asesor per peserta x metode"),
  buatNode("berlangsung", 460, 550, "gerbang", "Majukan status → Berlangsung", "Pengaturan Ringkasan otomatis terkunci"),
  buatNode("sjt", 190, 660, "admin", "Input Skor SJT", "Manual per peserta atau impor Excel"),
  buatNode("lembar", 730, 660, "asesor", "Isi Lembar Penilaian", "Pilih kriteria Skala Nilai + evidence"),
  buatNode("submit", 730, 770, "asesor", "Submit Penilaian", "Terkunci setelah submit"),
  buatNode("hitung", 460, 880, "sistem", "Hitung Total Skor, JPM, Rekomendasi", "Live — pantau di Rekap Hasil / Rekap Live Score"),
  buatNode("gerbangLengkap", 460, 990, "gerbang", "Semua lengkap & Bobot 100%?", "Peserta lengkap dinilai, tiap kompetensi tepat 100%"),
  buatNode("finalisasi", 460, 1120, "admin", "Finalisasi Target Jabatan", "Snapshot hasil permanen"),
  buatNode("unduh", 460, 1230, "admin", "Unduh Rekap / Ajukan Tanda Tangan", "Excel 2 sheet: skor+identitas & detail+evidence"),
  buatNode("ttd", 460, 1340, "pimpinan", "Tanda Tangan Digital", "Re-autentikasi password sebelum menandatangani"),
  buatNode("dokumen", 460, 1450, "sistem", "Dokumen Resmi + QR Verifikasi", "Siap diunduh & didistribusikan"),
];

const WARNA_EDGE = "var(--muted-foreground)";

const EDGES: Edge[] = [
  { id: "e1", source: "kegiatan", target: "jabatan" },
  { id: "e2", source: "jabatan", target: "ringkasan" },
  { id: "e3", source: "ringkasan", target: "peserta" },
  { id: "e4", source: "peserta", target: "plotting" },
  { id: "e5", source: "plotting", target: "berlangsung" },
  { id: "e6", source: "berlangsung", target: "sjt" },
  { id: "e7", source: "berlangsung", target: "lembar" },
  { id: "e8", source: "lembar", target: "submit" },
  { id: "e9", source: "sjt", target: "hitung" },
  { id: "e10", source: "submit", target: "hitung" },
  { id: "e11", source: "hitung", target: "gerbangLengkap" },
  {
    id: "e12",
    source: "gerbangLengkap",
    target: "lembar",
    label: "belum",
    type: "smoothstep",
    style: { strokeDasharray: "4 3" },
  },
  { id: "e13", source: "gerbangLengkap", target: "finalisasi", label: "ya" },
  { id: "e14", source: "finalisasi", target: "unduh" },
  { id: "e15", source: "unduh", target: "ttd" },
  { id: "e16", source: "ttd", target: "dokumen" },
].map((e) => ({ ...e, style: { stroke: WARNA_EDGE, ...e.style }, animated: false })) as Edge[];

/**
 * Diagram alur end-to-end aplikasi, lintas peran (Admin/Asesor/Pimpinan) —
 * visual, bisa di-pan/zoom, cuma utk dilihat (bukan diedit: node/edge tidak
 * bisa digeser/dihapus/disambung ulang). Warna aksen kiri tiap kartu
 * menandakan peran yang menjalankannya, mengikuti token tema aplikasi
 * (--chart-1..3/--muted-foreground/--destructive) spy tetap kontras di
 * semua tema & dark mode.
 */
export function DiagramAlur() {
  const nodes = useMemo(() => NODES, []);
  const edges = useMemo(() => EDGES, []);

  return (
    <div className="h-225 w-full overflow-hidden rounded-lg border">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        fitView
        nodesDraggable={false}
        nodesConnectable={false}
        elementsSelectable={false}
        proOptions={{ hideAttribution: true }}
      >
        <Background gap={16} />
        <Controls showInteractive={false} />
        <MiniMap pannable zoomable className="bg-card!" />
      </ReactFlow>
    </div>
  );
}
