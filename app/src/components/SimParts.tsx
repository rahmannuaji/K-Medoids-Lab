// Bagian bersama halaman simulator: tombol jalankan, status hasil, peta klaster, riwayat antar-run
import { useMemo, type ReactNode } from 'react'
import { Loader2, Play, Trash2 } from 'lucide-react'
import type { Method, NumericData } from '../algorithms/types'
import { useStore } from '../store/StoreContext'
import { ALGO_COLORS, ALGO_LABEL, CLUSTER_COLORS, GOLD, fmt, fmtInt, fmtMs } from '../lib/constants'
import { pcaOf } from '../lib/sim'
import { EChart, axis, baseOption } from './EChart'
import { Chips, Note, StepHead } from './ui'

// Kolom parameter (Langkah 2): isi parameter + tombol jalankan + estimasi biaya
export function ParamPanel({ method, presets, children, estimate, onRun, busy, ready, error }: { method: Method; presets?: ReactNode; children: ReactNode; estimate: ReactNode; onRun: () => void; busy: boolean; ready: boolean; error: string | null }) {
  return (
    <aside className="panel self-start lg:sticky lg:top-[84px]">
      <div className="border-b border-line px-5 py-4">
        <p className="num text-sm text-sub">Langkah 2</p>
        <h2 className="text-lg">Atur parameter</h2>
        {presets && <div className="mt-3">{presets}</div>}
      </div>
      <div className="px-5">{children}</div>
      <div className="border-t border-line px-5 py-4">
        <button type="button" className="btn-primary w-full" onClick={onRun} disabled={busy || !ready}>
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
          {busy ? 'Menghitung…' : `Jalankan ${ALGO_LABEL[method]}`}
        </button>
        <p className="hint mt-2 text-center">{estimate}</p>
        {error && <p className="mt-2 text-[13px] text-bad">{error}</p>}
        {!ready && <p className="mt-2 text-[13px] text-bad">Data belum siap. Lengkapi Langkah 1.</p>}
      </div>
    </aside>
  )
}

// Keluaran utama metode: susunan medoid terbaik. TD hanyalah skor susunan itu.
export function BestMedoids({ medoids, td, data, color }: { medoids: number[]; td: number; data: NumericData | null; color: string }) {
  const named = data?.ids ? medoids.map((m) => data.ids![m]) : null
  return (
    <div className="panel flex flex-wrap items-center gap-x-5 gap-y-2 px-4 py-3">
      <p className="flex items-center gap-2 text-[13px] font-semibold text-ink">
        <span className="h-2.5 w-2.5 rotate-45 rounded-[2px]" style={{ background: color }} aria-hidden />
        Medoid terbaik ({medoids.length})
      </p>
      <Chips ids={[...medoids].sort((a, b) => a - b)} tone={() => 'best'} />
      <p className="text-[13px] text-sub">
        dengan TD <span className="num font-semibold text-ink">{fmt(td)}</span>
        {named && <span className="block text-xs">objek: {named.join(', ')}</span>}
      </p>
    </div>
  )
}

export function Stale({ show }: { show: boolean }) {
  return show ? <Note tone="warn">Data atau pengaturan klaster berubah sejak run terakhir. Klik Jalankan untuk memperbarui hasil.</Note> : null
}

export function EmptyResult({ busy }: { busy: boolean }) {
  return (
    <div className="panel grid min-h-[320px] place-items-center p-10 text-center text-sub">
      <div>
        {busy && <Loader2 className="mx-auto mb-3 h-6 w-6 animate-spin text-pri" />}
        <p className="text-sm">{busy ? 'Menghitung di latar belakang…' : 'Atur parameter di kiri, lalu klik Jalankan.'}</p>
      </div>
    </div>
  )
}

// Peta klaster 2D (langsung bila f = 2, PCA bila f > 2), medoid ditandai berlian; opsional sorot medoid keluar/masuk
export function ClusterMap({ data, assignment, medoids, height = 380, mark }: { data: NumericData; assignment: number[]; medoids: number[]; height?: number; mark?: { out?: number | null; in?: number | null } }) {
  const option = useMemo(() => {
    if (assignment.length !== data.n || medoids.some((m) => m >= data.n)) return null
    const proj = pcaOf(data)
    const k = medoids.length
    const series: any[] = Array.from({ length: k }, (_, c) => ({
      name: `Klaster ${c + 1}`,
      type: 'scatter',
      symbolSize: 6,
      itemStyle: { color: CLUSTER_COLORS[c % CLUSTER_COLORS.length], opacity: 0.8 },
      data: [] as unknown[],
    }))
    proj.points2D.forEach((pt, i) => {
      if (medoids.includes(i)) return
      series[assignment[i]]?.data.push({ value: pt, id: i })
    })
    series.push({
      name: 'Medoid',
      type: 'scatter',
      symbol: 'diamond',
      symbolSize: 16,
      z: 5,
      itemStyle: { color: '#0F1F38', borderColor: '#fff', borderWidth: 1.5 },
      data: medoids.map((m) => ({ value: proj.points2D[m], id: m })),
    })
    if (mark?.out != null) series.push({ name: 'Keluar', type: 'scatter', symbol: 'circle', symbolSize: 20, z: 6, itemStyle: { color: 'transparent', borderColor: '#A3352B', borderWidth: 2 }, data: [{ value: proj.points2D[mark.out], id: mark.out }] })
    if (mark?.in != null) series.push({ name: 'Masuk', type: 'scatter', symbol: 'circle', symbolSize: 22, z: 6, itemStyle: { color: 'transparent', borderColor: GOLD, borderWidth: 2.5 }, data: [{ value: proj.points2D[mark.in], id: mark.in }] })
    const pc = data.f > 2
    return baseOption({
      tooltip: {
        trigger: 'item',
        backgroundColor: '#FFFFFF',
        borderColor: '#DCE5F0',
        textStyle: { color: '#0F1F38', fontSize: 12 },
        formatter: (p: any) => `${p.seriesName}<br/>objek <b>${data.ids?.[p.data.id] ?? p.data.id}</b>`,
      },
      legend: { type: 'scroll', top: 0, left: 0, right: 0, itemWidth: 10, itemHeight: 10, textStyle: { color: '#51627B', fontSize: 11 } },
      grid: { left: 48, right: 16, top: 36, bottom: 40 },
      xAxis: axis(pc ? `PC1 (${fmt(proj.variance[0], 1)}%)` : 'x1'),
      yAxis: axis(pc ? `PC2 (${fmt(proj.variance[1], 1)}%)` : 'x2', { nameGap: 36 }),
      series,
    })
  }, [data, assignment, medoids, mark?.out, mark?.in])
  if (!option) return <p className="grid place-items-center text-sm text-sub" style={{ height }}>Hasil ini berasal dari data sebelumnya. Jalankan ulang untuk melihat peta klaster.</p>
  return <EChart option={option} height={height} />
}

// Langkah 4: kurva TD terbaik semua run tersimpan + tabel riwayat
export function RunHistory({ method, xName }: { method: Method; xName: string }) {
  const { history, clearHistory } = useStore()
  const rows = history[method]
  const color = ALGO_COLORS[method]
  const option = useMemo(
    () =>
      baseOption({
        legend: { show: false },
        grid: { left: 60, right: 16, top: 16, bottom: 44 },
        xAxis: axis(xName, { scale: false, minInterval: 1 }),
        yAxis: axis('TD terbaik', { nameGap: 44 }),
        series: rows.map((r, i) => {
          const latest = i === rows.length - 1
          return {
            name: `Run ${r.id}`,
            type: 'line',
            showSymbol: false,
            data: r.curve.map((v, x) => [x, v]),
            lineStyle: { color, width: latest ? 3 : 1.2, opacity: latest ? 1 : 0.25 + (0.5 * i) / Math.max(1, rows.length) },
            itemStyle: { color },
            z: latest ? 3 : 2,
          }
        }),
      }),
    [rows, color, xName],
  )
  const bestTd = rows.length ? Math.min(...rows.map((r) => r.td)) : null
  return (
    <section>
      <StepHead
        n={4}
        title="Bandingkan dengan run sebelumnya"
        desc="Setiap klik Jalankan disimpan di sini (maksimal 15 run). Ubah satu parameter, jalankan ulang, lalu lihat pengaruhnya. Garis tebal adalah run terakhir."
        aside={
          rows.length > 0 && (
            <button type="button" className="btn-quiet !py-2" onClick={() => clearHistory(method)}>
              <Trash2 className="h-4 w-4" /> Hapus riwayat
            </button>
          )
        }
      />
      {rows.length === 0 ? (
        <p className="panel px-5 py-8 text-center text-sm text-sub">Belum ada run tersimpan.</p>
      ) : (
        <div className="panel grid gap-0 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]">
          <div className="border-b border-line p-4 lg:border-b-0 lg:border-r">
            <EChart option={option} height={280} />
          </div>
          <div className="overflow-x-auto">
            <table className="table-clean">
              <thead>
                <tr>
                  <th>Run</th>
                  <th>Data, k</th>
                  <th>Parameter</th>
                  <th className="!text-right">TD terbaik</th>
                  {method !== 'PAM' && <th className="!text-right">vs PAM</th>}
                  <th className="!text-right">Silhouette</th>
                  <th className="!text-right">Evaluasi</th>
                  <th className="!text-right">Waktu</th>
                </tr>
              </thead>
              <tbody>
                {[...rows].reverse().map((r) => (
                  <tr key={r.id}>
                    <td className="num">#{r.id}</td>
                    <td className="whitespace-nowrap">
                      {r.dataset}, {r.k}
                    </td>
                    <td className="text-xs text-sub min-w-[180px]">{r.params}</td>
                    <td className={`num text-right ${r.td === bestTd ? 'font-semibold text-ok' : ''}`}>{fmt(r.td)}</td>
                    {method !== 'PAM' && <td className={`num text-right ${r.gapPam! < -0.005 ? 'text-ok' : r.gapPam! > 0.005 ? 'text-bad' : 'text-sub'}`}>{fmt(r.gapPam, 2)}%</td>}
                    <td className="num text-right">{fmt(r.silhouette, 3)}</td>
                    <td className="num text-right">{fmtInt(r.evals)}</td>
                    <td className="num text-right">{fmtMs(r.ms)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  )
}

// Kartu "Cara membaca": daftar singkat makna warna & garis
export function Reading({ items }: { items: ReactNode[] }) {
  return (
    <div className="rounded-lg border border-line bg-soft px-4 py-3">
      <p className="label mb-1.5">Cara membaca</p>
      <ul className="space-y-1 text-[13px] text-sub list-disc pl-4 marker:text-line2">
        {items.map((x, i) => (
          <li key={i}>{x}</li>
        ))}
      </ul>
    </div>
  )
}
