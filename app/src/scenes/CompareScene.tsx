// Perbandingan Metode: PAM, GA, SA pada data & seed yang sama, anggaran evaluasi setara
import { useEffect, useMemo, useState } from 'react'
import { Loader2, Play } from 'lucide-react'
import type { AnyResult, Method } from '../algorithms/types'
import { useStore } from '../store/StoreContext'
import { useJob } from '../hooks/useRunner'
import { paramSummary } from '../lib/sim'
import { ALGO_COLORS, ALGO_LABEL, METHODS, fmt, fmtInt, fmtMs, gapPct } from '../lib/constants'
import DataSection from '../components/DataSection'
import { EChart, axis, baseOption } from '../components/EChart'
import { PageHead, Segmented, StepHead, ToggleRow, Note } from '../components/ui'
import { ClusterMap, Reading, Stale } from '../components/SimParts'
import CompareTable from '../components/CompareTable'

const LINK: Record<Method, string> = { PAM: '#sim-pam', GA: '#sim-ga', SA: '#sim-sa' }

export default function CompareScene() {
  const s = useStore()
  const job = useJob()
  const [fair, setFair] = useState(true)
  const budget = (s.ga.G + 1) * s.ga.N
  const saUsed = fair ? { ...s.sa, iterations: budget, useTmin: false } : s.sa
  const last = s.last.CMP
  const stale = !!last && last.key !== s.dataset.key

  const run = async () => {
    if (!s.dataset.data) return
    const res = await job.start({
      data: s.dataset.data,
      metric: s.metric,
      k: s.k,
      jobs: [
        { method: 'PAM', seed: s.seed, pam: s.pam },
        { method: 'GA', seed: s.seed, ga: s.ga },
        { method: 'SA', seed: s.seed, sa: saUsed },
      ],
    })
    if (res) s.setLast('CMP', s.dataset.key, res)
  }
  useEffect(() => {
    if (!last && s.dataset.data) run()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div className="space-y-10">
      <PageHead
        title="Perbandingan Metode"
        lead="Ketiga metode dijalankan pada data, jumlah klaster, metrik jarak, dan seed yang sama. Karena fungsi tujuannya identik, Total Distance (TD) dapat dibandingkan langsung: yang terkecil menemukan susunan medoid terbaik. Parameter GA dan SA diambil dari halaman simulator masing-masing."
      />

      <DataSection />

      <section>
        <StepHead n={2} title="Atur anggaran dan jalankan" />
        <div className="panel grid gap-0 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div className="grid divide-y divide-line sm:grid-cols-3 sm:divide-x sm:divide-y-0">
            {METHODS.map((m) => (
              <div key={m} className="p-4">
                <p className="flex items-center gap-2 text-sm font-semibold">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: ALGO_COLORS[m] }} />
                  {ALGO_LABEL[m]}
                </p>
                <p className="mt-1 text-[13px] text-sub">{paramSummary(m, { pam: s.pam, ga: s.ga, sa: saUsed })}</p>
                <a href={LINK[m]} className="btn-link mt-2 !text-[13px]">
                  Ubah parameter
                </a>
              </div>
            ))}
          </div>
          <div className="border-t border-line px-5 py-2 lg:border-l lg:border-t-0">
            <ToggleRow
              label="Anggaran evaluasi setara"
              checked={fair}
              onChange={setFair}
              hint={
                <>
                  SA diberi iterasi sama dengan evaluasi GA: (G + 1) × N = <span className="num">{fmtInt(budget)}</span>, agar adil.
                </>
              }
            />
            <div className="py-3">
              <button type="button" className="btn-primary w-full" onClick={run} disabled={job.busy || !s.dataset.data}>
                {job.busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
                {job.busy ? 'Menghitung…' : 'Jalankan ketiga metode'}
              </button>
              {job.error && <p className="mt-2 text-[13px] text-bad">{job.error}</p>}
            </div>
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <StepHead n={3} title="Hasil perbandingan" />
        <Stale show={stale} />
        {last ? <Results results={last.results} /> : <p className="panel px-5 py-10 text-center text-sm text-sub">{job.busy ? 'Menghitung…' : 'Klik Jalankan untuk membandingkan.'}</p>}
      </section>

      <section>
        <StepHead title="Cara ketiga metode berbeda" desc="Ringkasan konsep untuk membaca hasil di atas. Penjelasan lengkap ada di Beranda dan Metodologi." />
        <CompareTable />
      </section>
    </div>
  )
}

function Results({ results }: { results: AnyResult[] }) {
  const { dataset } = useStore()
  const [xMode, setXMode] = useState<'eval' | 'pct'>('eval')
  const pam = results.find((r) => r.method === 'PAM')!
  const ranked = [...results].sort((a, b) => a.td - b.td)
  const best = ranked[0]

  const option = useMemo(
    () =>
      baseOption({
        xAxis: axis(xMode === 'eval' ? 'Jumlah evaluasi TD' : 'Progres anggaran (%)', { scale: false, min: 0, ...(xMode === 'pct' ? { max: 100 } : {}) }),
        yAxis: axis('TD terbaik', { nameGap: 46 }),
        grid: { left: 64, right: 20, top: 40, bottom: 44 },
        series: results.map((r) => {
          const total = r.curveEvals[r.curveEvals.length - 1] || 1
          return {
            name: ALGO_LABEL[r.method],
            type: 'line',
            step: r.method === 'PAM' ? 'end' : undefined,
            showSymbol: r.method === 'PAM',
            symbolSize: 5,
            data: r.curve.map((v, i) => [xMode === 'eval' ? r.curveEvals[i] : (r.curveEvals[i] / total) * 100, v]),
            lineStyle: { color: ALGO_COLORS[r.method], width: 2.2, type: r.method === 'PAM' ? 'dashed' : 'solid' },
            itemStyle: { color: ALGO_COLORS[r.method] },
          }
        }),
      }),
    [results, xMode],
  )

  return (
    <div className="space-y-5">
      <div className="panel px-5 py-4">
        <p className="font-serif text-xl font-semibold">{verdictTitle(results)}</p>
        <p className="mt-1.5 max-w-3xl text-[14px] text-sub">{verdictBody(results)}</p>
      </div>

      <div className="panel overflow-x-auto">
        <table className="table-clean">
          <thead>
            <tr>
              <th>Peringkat</th>
              <th>Metode</th>
              <th className="!text-right">TD terbaik</th>
              <th className="!text-right">Selisih vs PAM</th>
              <th className="!text-right">Silhouette</th>
              <th className="!text-right">ARI</th>
              <th className="!text-right">Evaluasi TD</th>
              <th className="!text-right">Waktu</th>
            </tr>
          </thead>
          <tbody>
            {ranked.map((r) => {
              const g = gapPct(r.td, pam.td)
              const rank = 1 + ranked.filter((x) => x.td < r.td - 1e-9).length
              return (
                <tr key={r.method} className={r.td <= best.td + 1e-9 ? 'bg-pril/50' : ''}>
                  <td className="num">{rank}</td>
                  <td className="font-semibold">
                    <span className="mr-2 inline-block h-2.5 w-2.5 rounded-full" style={{ background: ALGO_COLORS[r.method] }} />
                    {ALGO_LABEL[r.method]}
                  </td>
                  <td className="num text-right font-semibold">{fmt(r.td)}</td>
                  <td className={`num text-right ${g < -0.005 ? 'text-ok' : g > 0.005 ? 'text-bad' : 'text-sub'}`}>{r.method === 'PAM' ? 'acuan' : `${fmt(g)}%`}</td>
                  <td className="num text-right">{fmt(r.silhouette, 3)}</td>
                  <td className="num text-right">{r.ari == null ? '–' : fmt(r.ari, 3)}</td>
                  <td className="num text-right">{fmtInt(r.evaluations)}</td>
                  <td className="num text-right">{fmtMs(r.ms)}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      <div className="panel p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <p className="label">Konvergensi gabungan</p>
          <Segmented value={xMode} onChange={setXMode} options={[{ v: 'eval', label: 'Evaluasi TD' }, { v: 'pct', label: 'Progres anggaran' }]} label="Sumbu-X" />
        </div>
        <EChart option={option} height={340} />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        {results.map((r) => (
          <div key={r.method} className="panel p-3">
            <p className="flex items-center justify-between px-1 text-sm font-semibold">
              <span className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: ALGO_COLORS[r.method] }} />
                {ALGO_LABEL[r.method]}
              </span>
              <span className="num text-xs text-sub">TD {fmt(r.td)}</span>
            </p>
            <p className="mt-1.5 px-1 text-xs text-sub">
              Medoid: <span className="num text-ink">{[...r.medoids].sort((a, b) => a - b).join(', ')}</span>
            </p>
            {dataset.data && <ClusterMap data={dataset.data} assignment={r.assignment} medoids={r.medoids} height={300} />}
          </div>
        ))}
      </div>

      <Reading
        items={[
          <>Sumbu-X evaluasi TD adalah ukuran biaya yang adil: setiap metode dihitung dari berapa kali fungsi tujuan dievaluasi, bukan dari jumlah generasi atau iterasi.</>,
          <>PAM menghabiskan k × (n − k) evaluasi untuk setiap langkah SWAP, sehingga titik-titiknya jarang tetapi lompatannya besar.</>,
          <>Bila ketiga TD sama, ketiganya kemungkinan menemukan optimum yang sama. Itu wajar pada data yang terpisah jelas. Perbedaan biasanya muncul pada k besar, klaster tumpang tindih, atau banyak pencilan.</>,
        ]}
      />
      {results.some((r) => r.method !== 'PAM' && Math.abs(gapPct(r.td, pam.td)) < 0.005) && (
        <Note>Satu seed belum cukup untuk menyimpulkan. Gunakan Uji konsistensi multi-seed untuk melihat seberapa sering GA dan SA mengungguli PAM.</Note>
      )}
    </div>
  )
}

function verdictTitle(rs: AnyResult[]): string {
  const best = Math.min(...rs.map((r) => r.td))
  const winners = rs.filter((r) => Math.abs(r.td - best) / best < 1e-6)
  if (winners.length === 3) return 'Ketiga metode mencapai TD yang sama'
  return `${winners.map((w) => ALGO_LABEL[w.method]).join(' dan ')} mencapai TD terkecil`
}

function verdictBody(rs: AnyResult[]): string {
  const pam = rs.find((r) => r.method === 'PAM')!
  const parts = rs
    .filter((r) => r.method !== 'PAM')
    .map((r) => {
      const g = gapPct(r.td, pam.td)
      if (Math.abs(g) < 0.005) return `${ALGO_LABEL[r.method]} menyamai PAM`
      return `${ALGO_LABEL[r.method]} ${g < 0 ? `${fmt(-g)}% lebih baik` : `${fmt(g)}% lebih buruk`} dari PAM`
    })
  const ga = rs.find((r) => r.method === 'GA')!
  const sa = rs.find((r) => r.method === 'SA')!
  const cheaper = ga.evaluations < sa.evaluations ? ga : sa
  return `${parts.join(', ')}. Dengan seed ini, ${ALGO_LABEL[cheaper.method]} memakai evaluasi TD lebih sedikit (${fmtInt(cheaper.evaluations)}), sedangkan PAM memakai ${fmtInt(pam.evaluations)} evaluasi. Hasil satu seed bisa kebetulan; uji multi-seed memberi gambaran yang lebih adil.`
}
