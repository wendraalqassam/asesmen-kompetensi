"use client";

import { useRef, useState } from "react";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { ItemGrafikKompetensi } from "@/features/hasil/queries";

const WARNA_CAPAIAN = "#1DB4F0";
const WARNA_STANDAR = "#3B629B";

function formatAngkaStandar(nilai: number): string {
  return Number.isInteger(nilai) ? String(nilai) : nilai.toFixed(2);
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
 * sesuai format laporan asesmen kompetensi, lengkap dengan tooltip interaktif dan ekspor PNG.
 */
export function GrafikKompetensiChart({ namaPeserta, data, tampilkanTombolUnduh = true }: Props) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  if (data.length === 0) {
    return (
      <div className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
        Belum ada kompetensi yang dikonfigurasi pada Target Jabatan ini.
      </div>
    );
  }

  const nilaiMaksData = Math.max(1, ...data.flatMap((d) => [d.capaian, d.standar]));
  const skalaMax = Math.max(1, Math.ceil(nilaiMaksData));

  // Buat tick kelipatan 0.50: 0, 0.50, 1.00, ..., skalaMax
  const ticks: number[] = [];
  for (let v = 0; v <= skalaMax + 1e-9; v += 0.5) {
    ticks.push(Number(v.toFixed(2)));
  }

  // Dimensi SVG yang rapi & konsisten (baik di layar maupun saat diekspor ke PNG)
  const svgWidth = 860;
  const padLeft = 248;
  const padRight = 54;
  const padTop = 24;
  const padBottom = 68;
  const rowHeight = 46;
  const barHeight = 12;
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

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-bold tracking-wide text-[#2463A6] dark:text-sky-400 uppercase">
          GRAFIK KOMPETENSI
        </h3>
        {tampilkanTombolUnduh && (
          <Button type="button" variant="outline" size="sm" onClick={unduhPng} className="h-7 gap-1.5 text-xs">
            <Download className="size-3.5" /> Unduh PNG
          </Button>
        )}
      </div>

      <div className="relative overflow-x-auto rounded-md border-2 border-[#1F3557] bg-white p-2 sm:p-3">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          className="h-auto w-full min-w-[640px] select-none"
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
                  y1={padTop - 6}
                  x2={x}
                  y2={padTop + chartHeight}
                  stroke={tick === 0 ? "#CBD5E1" : "#E2E8F0"}
                  strokeWidth={tick === 0 ? 1.5 : 1}
                />
                <text
                  x={x}
                  y={padTop + chartHeight + 22}
                  textAnchor="middle"
                  fill="#0F172A"
                  fontSize={12.5}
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
            const labelLines = pecahLabel(item.nama);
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
                  x={6}
                  y={rowTop + 2}
                  width={svgWidth - 12}
                  height={rowHeight - 4}
                  rx={4}
                  fill={isHovered ? "#F1F5F9" : "transparent"}
                />

                {/* Nama kompetensi rata kanan */}
                {labelLines.length === 1 ? (
                  <text
                    x={padLeft - 14}
                    y={centerY + 4}
                    textAnchor="end"
                    fill="#0F172A"
                    fontSize={13}
                    fontWeight={isHovered ? 600 : 500}
                  >
                    {labelLines[0]}
                  </text>
                ) : (
                  <text
                    x={padLeft - 14}
                    y={centerY - 3}
                    textAnchor="end"
                    fill="#0F172A"
                    fontSize={12.5}
                    fontWeight={isHovered ? 600 : 500}
                  >
                    <tspan x={padLeft - 14} dy={0}>
                      {labelLines[0]}
                    </tspan>
                    <tspan x={padLeft - 14} dy={15}>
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
                  x={padLeft + lebarCapaian + 7}
                  y={topBarY + barHeight - 2}
                  textAnchor="start"
                  fill="#0F172A"
                  fontSize={12}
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
                  x={padLeft + lebarStandar + 7}
                  y={bottomBarY + barHeight - 1.5}
                  textAnchor="start"
                  fill="#1E293B"
                  fontSize={12}
                  fontWeight={600}
                >
                  {formatAngkaStandar(item.standar)}
                </text>
              </g>
            );
          })}

          {/* Legenda di bawah tengah */}
          <g transform={`translate(${svgWidth / 2 - 155}, ${svgHeight - 22})`}>
            <rect x={0} y={-10} width={11} height={11} fill={WARNA_CAPAIAN} rx={1} />
            <text x={17} y={0} fill="#0F172A" fontSize={12.5} fontWeight={500}>
              Capaian Kompetensi
            </text>

            <rect x={165} y={-10} width={11} height={11} fill={WARNA_STANDAR} rx={1} />
            <text x={182} y={0} fill="#0F172A" fontSize={12.5} fontWeight={500}>
              Standar Kompetensi
            </text>
          </g>
        </svg>

        {/* Tooltip mengambang saat hover baris kompetensi */}
        {itemHover && (
          <div className="pointer-events-none absolute right-4 top-4 rounded-md border bg-popover/95 px-3 py-2 text-xs text-popover-foreground shadow-md backdrop-blur-xs">
            <div className="font-semibold">
              {itemHover.nama} <span className="font-mono text-muted-foreground">({itemHover.kode})</span>
            </div>
            <div className="mt-1.5 grid grid-cols-2 gap-x-4 gap-y-0.5 font-mono">
              <span className="text-muted-foreground">Capaian:</span>
              <span className="text-right font-semibold text-sky-600 dark:text-sky-400">
                {itemHover.capaian.toFixed(2)}
              </span>
              <span className="text-muted-foreground">Standar:</span>
              <span className="text-right font-semibold text-[#3B629B] dark:text-blue-400">
                {formatAngkaStandar(itemHover.standar)}
              </span>
              <span className="text-muted-foreground">Selisih (Gap):</span>
              <span
                className={
                  itemHover.capaian - itemHover.standar >= 0
                    ? "text-right font-semibold text-emerald-600"
                    : "text-right font-semibold text-amber-600"
                }
              >
                {itemHover.capaian - itemHover.standar >= 0 ? "+" : ""}
                {(itemHover.capaian - itemHover.standar).toFixed(2)}
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
