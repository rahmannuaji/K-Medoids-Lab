// Uji konsistensi multi-seed: sebaran TD, statistik ringkas, % menang vs PAM, uji Wilcoxon berpasangan
import { useMemo, useState } from 'react'
import { Loader2, Play, X } from 'lucide-react'
import type { AnyResult, Method } from '../algorithms/types'
import { mean, quantile, sd, wilcoxon } from '../algorithms/stats'
import { useStore } from '../store/StoreContext'
import { useJob } from '../hooks/useRunner'
import type { Job } from '../worker/runner'
import { ALGO_COLORS, ALGO_LABEL, METHODS, fmt, fmtInt } from '../lib/constants'
import DataSection from '../components/DataSection'
import { EChart, axis, baseOption } from '../components/EChart'
import { ChoiceRow, Note, PageHead, Segmented, StepHead, ToggleRow } from '../components/ui'
import { Reading } from '../components/SimParts'

type Runs = { key: string; seeds: number; by: Record<Method, AnyResult[]> }

export default function ConsistencyScene() {
  const s = useStore()
  const job = useJob()
  const [seeds, setSeeds] = useState(20)
  const [pamInit, setPamInit] = useState<'build' | 'random'>('random')
  const [fair, setFair] = useState(true)
  const [runs, setRuns] = useState<Runs | null>(null)
  const sa = fair ? { ...s.sa, iterations: (s.ga.G + 1) * s.ga.N, useTmin: false } : s.sa

  const start = async () => {
    if (!s.dataset.data) return
    const jobs: Job[] = []
    for (let i = 0; i < seeds; i++) {
      const seed = s.seed + i
      jobs.push({ method: 'PAM', seed, pam: { init: pamInit } }, { method: 'GA', seed, ga: s.ga }, { method: 'SA', seed, sa })
    }
    const res = await job.start({ data: s.dataset.data, metric: s.metric, k: s.k, jobs, lite: true })
    if (!res) return
    const by = { PAM: [], GA: [], SA: [] } as Record<Method, AnyResult[]>
    res.forEach((r) => by[r.method].push(r))
    setRuns({ key: s.dataset.key, seeds, by })
  }

  return (
    <div className="space-y-10">
      <PageHead
        title="Uji konsistensi multi-seed"
        lead="Satu run bisa beruntung atau sial karena bergantung pada bilangan acak. Halaman ini menjalankan PAM, GA, dan SA berulang kali dengan seed berbeda, lalu meringkas sebaran TD, seberapa sering metaheuristik mengungguli PAM, dan apakah perbedaannya signifikan menurut uji Wilcoxon signed-rank berpasangan."
      />
      <DataSection />

      <section>
        <StepHead n={2} title="Atur pengulangan" desc="Parameter GA dan SA mengikuti halaman simulator masing-masing. Seed berjalan dari seed Langkah 1 secara berurutan." />
        <div className="panel grid gap-0 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div className="grid gap-x-8 px-5 sm:grid-cols-2 sm:[&>*]:border-b-0">
            <ChoiceRow label="Jumlah seed" hint="Makin banyak seed, makin dapat dipercaya kesimpulannya.">
              <Segmented value={seeds} onChange={setSeeds} options={[10, 20, 30, 50].map((v) => ({ v, label: <span className="num">{v}</span> }))} label="Jumlah seed" />
            </ChoiceRow>
            <ChoiceRow label="Inisialisasi PAM" hint={pamInit === 'build' ? 'BUILD deterministik: TD PAM sama di semua seed.' : 'Awal acak memperlihatkan seberapa sering PAM tersangkut di optimum lokal.'}>
              <Segmented value={pamInit} onChange={setPamInit} options={[{ v: 'random', label: 'Acak' }, { v: 'build', label: 'BUILD' }]} label="Inisialisasi PAM" />
            </ChoiceRow>
          </div>
          <div className="border-t border-line px-5 py-2 lg:border-l lg:border-t-0">
            <ToggleRow label="Anggaran evaluasi setara" checked={fair} onChange={setFair} hint={<>Iterasi SA = (G + 1) × N = <span className="num">{fmtInt((s.ga.G + 1) * s.ga.N)}</span>.</>} />
            <div className="py-3">
              {job.busy ? (
                <div className="space-y-2">
                  <div className="h-1.5 overflow-hidden rounded-full bg-soft">
                    <div className="h-full bg-pri transition-[width] duration-300 ease-out" style={{ width: `${job.progress ? (job.progress.done / job.progress.total) * 100 : 2}%` }} />
                  </div>
                  <div className="flex items-center justify-between text-[13px] text-sub">
                    <span className="inline-flex items-center gap-2">
                      <Loader2 className="h-4 w-4 animate-spin" /> {job.progress ? `${job.progress.done} / ${job.progress.total} run` : 'Menyiapkan…'}
                    </span>
                    <button type="button" className="btn-quiet !px-3 !py-1.5" onClick={job.cancel}>
                      <X className="h-4 w-4" /> Batalkan
                    </button>
                  </div>
                </div>
              ) : (
                <button type="button" className="btn-primary w-full" onClick={start} disabled={!s.dataset.data}>
                  <Play className="h-4 w-4" /> Jalankan {seeds} seed
                </button>
              )}
              {job.error && <p className="mt-2 text-[13px] text-bad">{job.error}</p>}
            </div>
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <StepHead n={3} title="Sebaran hasil dan uji statistik" />
        {runs && runs.key !== s.dataset.key && <Note tone="warn">Hasil di bawah berasal dari data atau pengaturan sebelumnya.</Note>}
        {runs ? <Summary runs={runs} /> : <p className="panel px-5 py-10 text-center text-sm text-sub">Klik Jalankan untuk memulai uji multi-seed.</p>}
      </section>
    </div>
  )
}

function Summary({ runs }: { runs: Runs }) {
  const td = (m: Method) => runs.by[m].map((r) => r.td)
  const pam = td('PAM')
  const eps = 1e-6

  const box = useMemo(() => {
    const series: any[] = [
      {
        name: 'Boxplot',
        type: 'boxplot',
        boxWidth: [24, 44],
        data: METHODS.map((m) => {
          const v = td(m)
          return { value: [Math.min(...v), quantile(v, 0.25), quantile(v, 0.5), quantile(v, 0.75), Math.max(...v)], itemStyle: { color: '#FFFDF9', borderColor: ALGO_COLORS[m], borderWidth: 1.5 } }
        }),
      },
      ...METHODS.map((m, mi) => ({
        name: ALGO_LABEL[m],
        type: 'scatter',
        symbolSize: 6,
        itemStyle: { color: ALGO_COLORS[m], opacity: 0.55 },
        data: td(m).map((v, i) => [mi + ((((i * 37) % 17) / 17) - 0.5) * 0.35, v]),
        xAxisIndex: 1,
      })),
    ]
    return baseOption({
      tooltip: { trigger: 'item', backgroundColor: '#FFFDF9', borderColor: '#E8DFD2', textStyle: { color: '#22302F', fontSize: 12 } },
      legend: { show: false },
      grid: { left: 70, right: 20, top: 16, bottom: 36 },
      xAxis: [
        { type: 'category', data: METHODS.map((m) => ALGO_LABEL[m]), axisLabel: { color: '#22302F', fontSize: 12 }, axisLine: { lineStyle: { color: '#D9CDBB' } }, axisTick: { show: false } },
        { type: 'value', min: -0.5, max: 2.5, show: false },
      ],
      yAxis: axis('Total Distance (TD)', { nameGap: 54, axisLine: { show: false } }),
      series,
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [runs])

  const pairs: [Method, Method][] = [
    ['GA', 'PAM'],
    ['SA', 'PAM'],
    ['GA', 'SA'],
  ]
  const tests = pairs.map(([a, b]) => ({ a, b, ...wilcoxon(td(a), td(b)) }))

  return (
    <div className="space-y-5">
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        <div className="panel p-4">
          <p className="label mb-2">Sebaran TD dari {runs.seeds} seed</p>
          <EChart option={box} height={330} />
        </div>
        <div className="panel overflow-x-auto">
          <table className="table-clean">
            <thead>
              <tr>
                <th>Statistik TD</th>
                {METHODS.map((m) => (
                  <th key={m} className="!text-right">
                    {ALGO_LABEL[m]}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {(
                [
                  ['Terbaik', (v: number[]) => fmt(Math.min(...v))],
                  ['Median', (v: number[]) => fmt(quantile(v, 0.5))],
                  ['Rata-rata', (v: number[]) => fmt(mean(v))],
                  ['Simpangan baku', (v: number[]) => fmt(sd(v))],
                  ['CV%', (v: number[]) => fmt((sd(v) / mean(v)) * 100)],
                ] as [string, (v: number[]) => string][]
              ).map(([label, f]) => (
                <tr key={label}>
                  <td>{label}</td>
                  {METHODS.map((m) => (
                    <td key={m} className="num text-right">
                      {f(td(m))}
                    </td>
                  ))}
                </tr>
              ))}
              <tr>
                <td>Menang vs PAM</td>
                {METHODS.map((m) => (
                  <td key={m} className="num text-right">
                    {m === 'PAM' ? '–' : `${fmt((td(m).filter((v, i) => v < pam[i] - eps).length / runs.seeds) * 100, 0)}%`}
                  </td>
                ))}
              </tr>
              <tr>
                <td>Seri dengan PAM</td>
                {METHODS.map((m) => (
                  <td key={m} className="num text-right">
                    {m === 'PAM' ? '–' : `${fmt((td(m).filter((v, i) => Math.abs(v - pam[i]) <= eps).length / runs.seeds) * 100, 0)}%`}
                  </td>
                ))}
              </tr>
              <tr>
                <td>Rata-rata ARI</td>
                {METHODS.map((m) => (
                  <td key={m} className="num text-right">
                    {runs.by[m][0].ari == null ? '–' : fmt(mean(runs.by[m].map((r) => r.ari!)), 3)}
                  </td>
                ))}
              </tr>
              <tr>
                <td>Rata-rata evaluasi TD</td>
                {METHODS.map((m) => (
                  <td key={m} className="num text-right">
                    {fmtInt(mean(runs.by[m].map((r) => r.evaluations)))}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div className="panel overflow-x-auto">
        <table className="table-clean">
          <thead>
            <tr>
              <th>Uji Wilcoxon signed-rank (dua sisi)</th>
              <th className="!text-right">Pasangan beda</th>
              <th className="!text-right">W+</th>
              <th className="!text-right">z</th>
              <th className="!text-right">p</th>
              <th className="!text-right">p Bonferroni</th>
              <th>Kesimpulan (α = 0,05)</th>
            </tr>
          </thead>
          <tbody>
            {tests.map((t) => {
              const pb = Math.min(1, t.p * 3)
              const better = mean(td(t.a)) < mean(td(t.b)) ? t.a : t.b
              return (
                <tr key={t.a + t.b}>
                  <td className="font-semibold">
                    {ALGO_LABEL[t.a]} vs {ALGO_LABEL[t.b]}
                  </td>
                  <td className="num text-right">{t.n}</td>
                  <td className="num text-right">{fmt(t.W, 1)}</td>
                  <td className="num text-right">{fmt(t.z, 3)}</td>
                  <td className="num text-right">{t.n ? fmt(t.p, 4) : '–'}</td>
                  <td className="num text-right">{t.n ? fmt(pb, 4) : '–'}</td>
                  <td className="text-[13px]">{t.n === 0 ? 'Semua seed memberi TD identik.' : pb < 0.05 ? `Berbeda signifikan; ${ALGO_LABEL[better]} lebih kecil.` : 'Tidak berbeda signifikan.'}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      <Reading
        items={[
          <>Kotak lebih rendah berarti TD umumnya lebih kecil; kotak lebih pendek berarti hasil lebih stabil antar-seed (CV% kecil).</>,
          <>"Menang vs PAM" menghitung berapa persen seed yang TD-nya lebih kecil dari PAM pada seed yang sama.</>,
          <>Wilcoxon menguji selisih berpasangan per seed. Nilai p dikalikan 3 (koreksi Bonferroni) karena ada tiga pasangan yang diuji. Uji memakai aproksimasi normal, sehingga paling andal untuk 20 seed atau lebih.</>,
        ]}
      />
    </div>
  )
}
