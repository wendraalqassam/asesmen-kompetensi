"use client";

import { useRef, useState } from "react";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { ItemGrafikKompetensi } from "@/features/hasil/queries";

const WARNA_CAPAIAN = "#E27A5B"; // Terracotta
const WARNA_STANDAR = "#168C83"; // Tosca

function formatAngkaStandar(nilai: number): string {
  return Number.isInteger(nilai) ? String(nilai) : nilai.toFixed(2);
}

function formatLabelKompetensi(nama: string): string {
  return nama.replace(/\bkerjasama\b/gi, "Kerja Sama");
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
  tampilkanTombolUnduh?: boolean;
}

/**
 * Grafik perbandingan Capaian Kompetensi vs Standar Kompetensi (horizontal grouped bar)
 * dalam ukuran ringkas (compact), lengkap dengan info hover non-tumpang-tindih dan ekspor PNG.
 */
export function GrafikKompetensiChart({ namaPeserta, data, tampilkanTombolUnduh = true }: Props) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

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

  // Dimensi SVG lebih compact & proporsional
  const svgWidth = 740;
  const padLeft = 225;
  const padRight = 46;
  const padTop = 14;
  const padBottom = 48;
  const rowHeight = 32;
  const barHeight = 9;
  const chartWidth = svgWidth - padLeft - padRight;
  const chartHeight = data.length * rowHeight;
  const svgHeight = padTop + chartHeight + padBottom;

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
    <div className="mx-auto flex w-full max-w-[740px] flex-col gap-2">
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
                Standar: <strong className="text-[#168C83] dark:text-teal-400">{formatAngkaStandar(itemHover.standar)}</strong>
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

      <div className="overflow-x-auto rounded-md border-2 border-[#168C83] bg-white p-1.5 sm:p-2">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          className="mx-auto h-auto w-full min-w-[540px] max-w-[740px] select-none"
          role="img"
          aria-label={`Grafik Kompetensi ${namaPeserta}`}
          style={{ fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif" }}
        >
          {/* Latar putih bersih agar hasil ekspor PNG identik dengan tampilan */}
          <rect x={0} y={0} width={svgWidth} height={svgHeight} fill="#ffffff" />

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
                  width={svgWidth - 8}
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

                {/* Bar Atas: Capaian Kompetensi (Cyan) */}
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

                {/* Bar Bawah: Standar Kompetensi (Navy) */}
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

          {/* Legenda di bawah tengah */}
          <g transform={`translate(${svgWidth / 2 - 140}, ${svgHeight - 12})`}>
            <rect x={0} y={-8.5} width={9.5} height={9.5} fill={WARNA_CAPAIAN} rx={1} />
            <text x={14} y={0} fill="#0F172A" fontSize={11} fontWeight={500}>
              Capaian Kompetensi
            </text>

            <rect x={148} y={-8.5} width={9.5} height={9.5} fill={WARNA_STANDAR} rx={1} />
            <text x={162} y={0} fill="#0F172A" fontSize={11} fontWeight={500}>
              Standar Kompetensi
            </text>
          </g>
        </svg>
      </div>
    </div>
  );
}
