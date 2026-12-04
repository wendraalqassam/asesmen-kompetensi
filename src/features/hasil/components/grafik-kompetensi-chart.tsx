"use client";

import { useMemo, useRef, useState } from "react";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { hitungAreaKompetensi } from "@/features/skoring/hitung";
import type { ItemGrafikKompetensi } from "@/features/hasil/queries";

const WARNA_CAPAIAN = "#E27A5B"; // Terracotta
const WARNA_STANDAR = "#168C83"; // Tosca
const WARNA_PENGEMBANGAN_TEKS = "#C85A3B";

function formatAngkaStandar(nilai: number): string {
  return Number.isInteger(nilai) ? String(nilai) : nilai.toFixed(2);
}

function formatLabelKompetensi(nama: string): string {
  return nama.replace(/\bkerjasama\b/gi, "Kerja Sama");
}

function potongTeks(teks: string, maks: number): string {
  if (teks.length <= maks) return teks;
  return `${teks.slice(0, maks - 1).trimEnd()}…`;
}

function pecahLabel(teks: string, maksKarakter = 34): string[] {
  if (teks.length <= maksKarakter) return [teks];
  const kata = teks.split(" ");
  const baris: string[] = [];
  let saatIni = "";
  for (const k of kata) {
    if (!saatIni) {
      saatIni = k;
    } else if ((saatIni + " " + k).length <= maksKarakter) {
      saatIni += " " + k;
    } else {
      baris.push(saatIni);
      saatIni = k;
    }
  }
  if (saatIni) baris.push(saatIni);
  return baris.slice(0, 2);
}

interface Props {
  namaPeserta: string;
  data: ItemGrafikKompetensi[];
  jpm?: number | null;
  lengkap?: boolean;
  tampilkanTombolUnduh?: boolean;
}

/**
 * Grafik perbandingan Capaian Kompetensi vs Standar Kompetensi (horizontal grouped bar)
 * yang menyatu dalam SATU gambar SVG bersama panel Area Kekuatan & Area Pengembangan
 * (ikut terekspor utuh saat klik Unduh PNG).
 */
export function GrafikKompetensiChart({
  namaPeserta,
  data,
  jpm,
  lengkap,
  tampilkanTombolUnduh = true,
}: Props) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const adaNilai = useMemo(() => data.some((d) => d.capaian > 0), [data]);

  const hasilArea = useMemo(() => {
    if (jpm === undefined || jpm === null || !adaNilai || data.length === 0) return null;
    return hitungAreaKompetensi(data, jpm);
  }, [data, jpm, adaNilai]);

  if (data.length === 0) {
    return (
      <div className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
        Belum ada kompetensi yang dikonfigurasi pada Target Jabatan ini.
      </div>
    );
  }

  const nilaiMaksData = Math.max(1, ...data.flatMap((d) => [d.capaian, d.standar]));
  const skalaMax = Math.max(1, Math.ceil(nilaiMaksData));

  // Tick kelipatan 0.50: 0, 0.50, 1.00, ..., skalaMax
  const ticks: number[] = [];
  for (let v = 0; v <= skalaMax + 1e-9; v += 0.5) {
    ticks.push(Number(v.toFixed(2)));
  }

  const tampilkanPanelArea = jpm !== undefined;

  // Dimensi area grafik batang (kiri)
  const padLeft = 215;
  const chartWidth = 420;
  const chartRightSpace = 45;
  const chartSectionWidth = padLeft + chartWidth + chartRightSpace; // 680
  const padTop = 18;
  const padBottom = 48;
  const rowHeight = 32;
  const barHeight = 9;
  const chartHeight = data.length * rowHeight;
  const chartTotalHeight = padTop + chartHeight + padBottom;

  // Dimensi area panel kekuatan & pengembangan (kanan — di dalam SVG yang sama)
  const dividerX = chartSectionWidth + 8; // 688
  const panelX = dividerX + 18; // 706
  const panelWidth = 338;
  const svgWidth = tampilkanPanelArea ? panelX + panelWidth + 16 : chartSectionWidth + 20; // 1060 atau 700

  // Hitung tinggi panel kanan agar tidak pernah terpotong
  const itemLineHeight = 19;
  const panelHeaderBottom = 56;
  const boxKekuatanY = panelHeaderBottom + 10;
  const boxKekuatanH = hasilArea ? 34 + hasilArea.areaKekuatan.length * itemLineHeight : 0;
  const boxPengembanganY = boxKekuatanY + boxKekuatanH + 10;
  const boxPengembanganH = hasilArea ? 34 + hasilArea.areaPengembangan.length * itemLineHeight : 0;
  const panelTotalHeight = tampilkanPanelArea
    ? hasilArea
      ? boxPengembanganY + boxPengembanganH + 16
      : 160
    : 0;

  const svgHeight = Math.max(chartTotalHeight, panelTotalHeight);
  // Pusatkan grafik batang secara vertikal jika panel kanan lebih tinggi
  const chartOffsetY = Math.max(0, Math.floor((svgHeight - chartTotalHeight) / 2));

  const keX = (nilai: number) => padLeft + (Math.max(0, Math.min(nilai, skalaMax)) / skalaMax) * chartWidth;

  function unduhPng() {
    const svgEl = svgRef.current;
    if (!svgEl) return;

    const serializer = new XMLSerializer();
    const svgString = serializer.serializeToString(svgEl);
    const svgBlob = new Blob([svgString], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(svgBlob);

    const img = new Image();
    img.onload = () => {
      const scale = 2;
      const canvas = document.createElement("canvas");
      canvas.width = svgWidth * scale;
      canvas.height = svgHeight * scale;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        URL.revokeObjectURL(url);
        return;
      }
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.scale(scale, scale);
      ctx.drawImage(img, 0, 0, svgWidth, svgHeight);
      URL.revokeObjectURL(url);

      const namaAman = namaPeserta.replace(/[^a-zA-Z0-9_-]+/g, "_");
      const link = document.createElement("a");
      link.download = `Grafik_Kompetensi_${namaAman}.png`;
      link.href = canvas.toDataURL("image/png");
      link.click();
    };
    img.src = url;
  }

  const itemHover = hoverIdx !== null ? data[hoverIdx] : null;
  const gapHover = itemHover ? itemHover.capaian - itemHover.standar : 0;

  return (
    <div className="mx-auto flex w-full max-w-[1060px] flex-col gap-2">
      {/* Header grafik + detail hover terpisah di luar batang (tidak pernah bertumpuk) */}
      <div className="flex min-h-7 flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <h3 className="text-xs font-bold tracking-wide text-[#168C83] dark:text-teal-400 uppercase">
            GRAFIK KOMPETENSI
          </h3>
          {itemHover ? (
            <div className="inline-flex flex-wrap items-center gap-2 rounded-md border bg-muted/60 px-2.5 py-0.5 text-[11px]">
              <span className="font-semibold text-foreground">
                {formatLabelKompetensi(itemHover.nama)}{" "}
                <span className="font-mono text-muted-foreground">({itemHover.kode})</span>
              </span>
              <span className="text-muted-foreground">•</span>
              <span className="font-mono">
                Capaian: <strong className="text-[#E27A5B]">{itemHover.capaian.toFixed(2)}</strong>
              </span>
              <span className="font-mono">
                Standar:{" "}
                <strong className="text-[#168C83] dark:text-teal-400">
                  {formatAngkaStandar(itemHover.standar)}
                </strong>
              </span>
              <span className="font-mono">
                Gap:{" "}
                <strong className={gapHover >= 0 ? "text-emerald-600" : "text-amber-600"}>
                  {gapHover >= 0 ? "+" : ""}
                  {gapHover.toFixed(2)}
                </strong>
              </span>
            </div>
          ) : (
            <span className="text-[11px] text-muted-foreground">
              Arahkan kursor ke baris kompetensi untuk melihat detail &amp; selisih (gap)
            </span>
          )}
        </div>

        {tampilkanTombolUnduh && (
          <Button type="button" variant="outline" size="sm" onClick={unduhPng} className="h-7 gap-1.5 px-2.5 text-xs">
            <Download className="size-3.5" /> Unduh PNG
          </Button>
        )}
      </div>

      {/* Satu bingkai gambar terpadu: Grafik Bar (kiri) + Area Kekuatan & Pengembangan (kanan) */}
      <div className="overflow-x-auto rounded-md border-2 border-[#168C83] bg-white p-1.5 sm:p-2">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          className={
            tampilkanPanelArea
              ? "mx-auto h-auto w-full min-w-[740px] max-w-[1060px] select-none"
              : "mx-auto h-auto w-full min-w-[500px] max-w-[700px] select-none"
          }
          role="img"
          aria-label={`Grafik Kompetensi ${namaPeserta}`}
          style={{ fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif" }}
        >
          {/* Latar putih bersih agar hasil ekspor PNG identik dengan tampilan */}
          <rect x={0} y={0} width={svgWidth} height={svgHeight} fill="#ffffff" />

          {/* === BAGIAN KIRI: GRAFIK BATANG KOMPETENSI === */}
          <g transform={`translate(0, ${chartOffsetY})`}>
            {/* Garis grid vertikal & label sumbu X */}
            {ticks.map((tick) => {
              const x = keX(tick);
              return (
                <g key={tick}>
                  <line
                    x1={x}
                    y1={padTop - 4}
                    x2={x}
                    y2={padTop + chartHeight}
                    stroke={tick === 0 ? "#CBD5E1" : "#E2E8F0"}
                    strokeWidth={tick === 0 ? 1.25 : 1}
                  />
                  <text
                    x={x}
                    y={padTop + chartHeight + 16}
                    textAnchor="middle"
                    fill="#0F172A"
                    fontSize={11}
                    fontWeight={500}
                  >
                    {tick === 0 ? "-" : tick.toFixed(2)}
                  </text>
                </g>
              );
            })}

            {/* Baris tiap kompetensi */}
            {data.map((item, idx) => {
              const rowTop = padTop + idx * rowHeight;
              const centerY = rowTop + rowHeight / 2;
              const topBarY = centerY - barHeight;
              const bottomBarY = centerY;

              const lebarCapaian = Math.max(0, keX(item.capaian) - padLeft);
              const lebarStandar = Math.max(0, keX(item.standar) - padLeft);
              const labelLines = pecahLabel(formatLabelKompetensi(item.nama));
              const isHovered = hoverIdx === idx;

              return (
                <g
                  key={item.kode}
                  onMouseEnter={() => setHoverIdx(idx)}
                  onMouseLeave={() => setHoverIdx(null)}
                  className="cursor-pointer"
                >
                  {/* Area highlight saat hover */}
                  <rect
                    x={4}
                    y={rowTop + 1}
                    width={chartSectionWidth - 8}
                    height={rowHeight - 2}
                    rx={4}
                    fill={isHovered ? "#F1F5F9" : "transparent"}
                  />

                  {/* Nama kompetensi rata kanan */}
                  {labelLines.length === 1 ? (
                    <text
                      x={padLeft - 12}
                      y={centerY + 3.5}
                      textAnchor="end"
                      fill="#0F172A"
                      fontSize={11.5}
                      fontWeight={isHovered ? 600 : 500}
                    >
                      {labelLines[0]}
                    </text>
                  ) : (
                    <text
                      x={padLeft - 12}
                      y={centerY - 2}
                      textAnchor="end"
                      fill="#0F172A"
                      fontSize={11}
                      fontWeight={isHovered ? 600 : 500}
                    >
                      <tspan x={padLeft - 12} dy={0}>
                        {labelLines[0]}
                      </tspan>
                      <tspan x={padLeft - 12} dy={12.5}>
                        {labelLines[1]}
                      </tspan>
                    </text>
                  )}

                  {/* Bar Atas: Capaian Kompetensi (Terracotta) */}
                  <rect
                    x={padLeft}
                    y={topBarY}
                    width={lebarCapaian}
                    height={barHeight}
                    fill={WARNA_CAPAIAN}
                  />
                  <text
                    x={padLeft + lebarCapaian + 6}
                    y={topBarY + barHeight - 1}
                    textAnchor="start"
                    fill="#0F172A"
                    fontSize={10.5}
                    fontWeight={600}
                  >
                    {item.capaian.toFixed(2)}
                  </text>

                  {/* Bar Bawah: Standar Kompetensi (Tosca) */}
                  <rect
                    x={padLeft}
                    y={bottomBarY}
                    width={lebarStandar}
                    height={barHeight}
                    fill={WARNA_STANDAR}
                  />
                  <text
                    x={padLeft + lebarStandar + 6}
                    y={bottomBarY + barHeight - 0.5}
                    textAnchor="start"
                    fill="#1E293B"
                    fontSize={10.5}
                    fontWeight={600}
                  >
                    {formatAngkaStandar(item.standar)}
                  </text>
                </g>
              );
            })}

            {/* Legenda rata tengah di bawah grafik batang */}
            <g transform={`translate(${padLeft + chartWidth / 2 - 140}, ${chartTotalHeight - 12})`}>
              <rect x={0} y={-8.5} width={9.5} height={9.5} fill={WARNA_CAPAIAN} rx={1} />
              <text x={14} y={0} fill="#0F172A" fontSize={11} fontWeight={500}>
                Capaian Kompetensi
              </text>

              <rect x={148} y={-8.5} width={9.5} height={9.5} fill={WARNA_STANDAR} rx={1} />
              <text x={162} y={0} fill="#0F172A" fontSize={11} fontWeight={500}>
                Standar Kompetensi
              </text>
            </g>
          </g>

          {/* === BAGIAN KANAN: AREA KEKUATAN & PENGEMBANGAN (DALAM 1 GAMBAR SVG) === */}
          {tampilkanPanelArea && (
            <g>
              {/* Garis pemisah vertikal */}
              <line
                x1={dividerX}
                y1={14}
                x2={dividerX}
                y2={svgHeight - 14}
                stroke="#E2E8F0"
                strokeWidth={1.25}
              />

              {/* Header Panel */}
              <text x={panelX} y={28} fill="#0F172A" fontSize={12.5} fontWeight={700}>
                Area Kekuatan &amp; Pengembangan
              </text>

              {hasilArea && lengkap === false && (
                <g transform={`translate(${panelX + panelWidth - 64}, 15)`}>
                  <rect x={0} y={0} width={64} height={17} rx={8.5} fill="#FEF3C7" stroke="#F59E0B" strokeOpacity={0.5} />
                  <text x={32} y={11.5} textAnchor="middle" fill="#B45309" fontSize={9.5} fontWeight={600}>
                    Sementara
                  </text>
                </g>
              )}

              <text x={panelX} y={45} fill="#475569" fontSize={10.5} fontWeight={500}>
                {hasilArea && jpm !== null
                  ? `${hasilArea.labelKategori} • JPM ${(jpm * 100).toFixed(2)}% (${hasilArea.rentangJpm})`
                  : "Berdasarkan peringkat skor capaian & JPM"}
              </text>

              <line
                x1={panelX}
                y1={panelHeaderBottom}
                x2={panelX + panelWidth}
                y2={panelHeaderBottom}
                stroke="#E2E8F0"
                strokeWidth={1}
              />

              {!hasilArea ? (
                <text
                  x={panelX + panelWidth / 2}
                  y={panelHeaderBottom + 48}
                  textAnchor="middle"
                  fill="#64748B"
                  fontSize={11}
                >
                  Belum ada nilai yang disubmit.
                </text>
              ) : (
                <>
                  {/* Kotak Area Kekuatan (Tosca) */}
                  <g transform={`translate(${panelX}, ${boxKekuatanY})`}>
                    <rect
                      x={0}
                      y={0}
                      width={panelWidth}
                      height={boxKekuatanH}
                      rx={6}
                      fill="#F0FAF9"
                      stroke={WARNA_STANDAR}
                      strokeOpacity={0.4}
                      strokeWidth={1}
                    />
                    <text x={11} y={20} fill={WARNA_STANDAR} fontSize={11.5} fontWeight={700}>
                      ▲ Area Kekuatan
                    </text>
                    <g transform={`translate(${panelWidth - 84}, 8)`}>
                      <rect x={0} y={0} width={74} height={16} rx={8} fill="#D5EFEA" />
                      <text x={37} y={11} textAnchor="middle" fill={WARNA_STANDAR} fontSize={9.5} fontWeight={700}>
                        {hasilArea.areaKekuatan.length} Kompetensi
                      </text>
                    </g>

                    {hasilArea.areaKekuatan.map((k, idx) => {
                      const y = 39 + idx * itemLineHeight;
                      return (
                        <g key={k.kode}>
                          <text x={11} y={y} fill="#64748B" fontSize={10.5} fontWeight={500}>
                            {idx + 1}.
                          </text>
                          <text x={25} y={y} fill="#0F172A" fontSize={11} fontWeight={500}>
                            {potongTeks(formatLabelKompetensi(k.nama), 36)}
                          </text>
                          <text
                            x={panelWidth - 11}
                            y={y}
                            textAnchor="end"
                            fill={WARNA_STANDAR}
                            fontSize={11}
                            fontWeight={700}
                          >
                            {k.capaian.toFixed(2)}
                          </text>
                        </g>
                      );
                    })}
                  </g>

                  {/* Kotak Area Pengembangan (Terracotta) */}
                  <g transform={`translate(${panelX}, ${boxPengembanganY})`}>
                    <rect
                      x={0}
                      y={0}
                      width={panelWidth}
                      height={boxPengembanganH}
                      rx={6}
                      fill="#FDF5F2"
                      stroke={WARNA_CAPAIAN}
                      strokeOpacity={0.45}
                      strokeWidth={1}
                    />
                    <text x={11} y={20} fill={WARNA_PENGEMBANGAN_TEKS} fontSize={11.5} fontWeight={700}>
                      ▼ Area Pengembangan
                    </text>
                    <g transform={`translate(${panelWidth - 84}, 8)`}>
                      <rect x={0} y={0} width={74} height={16} rx={8} fill="#F9E0D7" />
                      <text
                        x={37}
                        y={11}
                        textAnchor="middle"
                        fill={WARNA_PENGEMBANGAN_TEKS}
                        fontSize={9.5}
                        fontWeight={700}
                      >
                        {hasilArea.areaPengembangan.length} Kompetensi
                      </text>
                    </g>

                    {hasilArea.areaPengembangan.map((k, idx) => {
                      const y = 39 + idx * itemLineHeight;
                      return (
                        <g key={k.kode}>
                          <text x={11} y={y} fill="#64748B" fontSize={10.5} fontWeight={500}>
                            {idx + 1}.
                          </text>
                          <text x={25} y={y} fill="#0F172A" fontSize={11} fontWeight={500}>
                            {potongTeks(formatLabelKompetensi(k.nama), 36)}
                          </text>
                          <text
                            x={panelWidth - 11}
                            y={y}
                            textAnchor="end"
                            fill={WARNA_PENGEMBANGAN_TEKS}
                            fontSize={11}
                            fontWeight={700}
                          >
                            {k.capaian.toFixed(2)}
                          </text>
                        </g>
                      );
                    })}
                  </g>
                </>
              )}
            </g>
          )}
        </svg>
      </div>
    </div>
  );
}
