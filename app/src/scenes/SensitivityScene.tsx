// Sensitivitas parameter: ubah satu parameter (Pm, N, α, p0), ulangi beberapa seed, ringkas median & kuartil
import { useMemo, useState } from 'react'
import { Loader2, Play, X } from 'lucide-react'
import type { AnyResult } from '../algorithms/types'
import { mean, quantile } from '../algorithms/stats'
import { useStore } from '../store/StoreContext'
import { useJob } from '../hooks/useRunner'
import type { Job } from '../worker/runner'
import { ALGO_COLORS, fmt, fmtInt } from '../lib/constants'
import DataSection from '../components/DataSection'
import { EChart, axis, baseOption } from '../components/EChart'
import { ChoiceRow, Note, PageHead, Segmented, StepHead } from '../components/ui'
import { Reading } from '../components/SimParts'

type ParamId = 'Pm' | 'N' | 'alpha' | 'p0'
const PARAMS: Record<ParamId, { label: string; method: 'GA' | 'SA'; values: number[]; d: number; question: string }> = {
  Pm: { label: 'GA · peluang mutasi Pm', method: 'GA', values: [0.01, 0.05, 0.1, 0.2, 0.35, 0.5], d: 2, question: 'Bagaimana hasil GA bila mutasi kecil dibanding besar?' },
  N: { label: 'GA · ukuran populasi N', method: 'GA', values: [10, 20, 30, 50, 80], d: 0, question: 'Apakah populasi lebih besar selalu lebih baik?' },
  alpha: { label: 'SA · laju pendinginan α', method: 'SA', values: [0.8, 0.85, 0.9, 0.95, 0.98], d: 2, question: 'Bagaimana hasil SA bila pendinginan cepat dibanding lambat?' },
  p0: { label: 'SA · peluang awal p0 (suhu awal)', method: 'SA', values: [0.2, 0.5, 0.8, 0.95], d: 2, question: 'Apakah suhu awal yang lebih panas membantu SA?' },
}

interface Sweep {
  param: ParamId
  key: string
  pamTd: number
  groups: { value: number; runs: AnyResult[] }[]
}

export default function SensitivityScene() {
  const s = useStore()
  const job = useJob()
  const [param, setParam] = useState<ParamId>('Pm')
  const [seeds, setSeeds] = useState(10)
  const [sweep, setSweep] = useState<Sweep | null>(null)
  const P = PARAMS[param]

  const start = async () => {
    if (!s.dataset.data) return
    const jobs: Job[] = [{ method: 'PAM', seed: s.seed, pam: { init: 'build' } }]
    for (const v of P.values)
      for (let i = 0; i < seeds; i++) {
        const seed = s.seed + i
        if (P.method === 'GA') jobs.push({ method: 'GA', seed, ga: { ...s.ga, [param]: v } })
        else jobs.push({ method: 'SA', seed, sa: { ...s.sa, useTmin: false, ...(param === 'p0' ? { t0Mode: 'auto' as const, p0: v } : { alpha: v }) } })
      }
    const res = await job.start({ data: s.dataset.data, metric: s.metric, k: s.k, jobs, lite: true })
    if (!res) return
    const [pam, ...rest] = res
    setSweep({ param, key: s.dataset.key, pamTd: pam.td, groups: P.values.map((value, vi) => ({ value, runs: rest.slice(vi * seeds, (vi + 1) * seeds) })) })
  }

  return (
    <div className="space-y-10">
      <PageHead
        title="Sensitivitas parameter"
        lead="Analisis satu parameter dalam satu waktu: parameter lain dipertahankan sesuai halaman simulator, lalu satu parameter diubah pada beberapa nilai dan setiap nilai diulang dengan beberapa seed. Median dan rentang kuartil memperlihatkan pengaruhnya terhadap kualitas solusi, bukan sekadar keberuntungan satu run."
      />
      <DataSection />

      <section>
        <StepHead n={2} title="Pilih parameter yang diuji" />
        <div className="panel grid gap-0 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div className="px-5">
            <ChoiceRow label="Parameter" hint={P.question}>
              <Segmented value={param} onChange={setParam} options={(Object.keys(PARAMS) as ParamId[]).map((v) => ({ v, label: PARAMS[v].label }))} label="Parameter" />
            </ChoiceRow>
            <ChoiceRow label="Nilai yang diuji">
              <p className="num text-sm">{P.values.map((v) => fmt(v, P.d)).join('  ·  ')}</p>
            </ChoiceRow>
          </div>
          <div className="border-t border-line px-5 py-3 lg:border-l lg:border-t-0">
            <ChoiceRow label="Seed per nilai">
              <Segmented value={seeds} onChange={setSeeds} options={[5, 10, 20].map((v) => ({ v, label: <span className="num">{v}</span> }))} label="Seed per nilai" />
            </ChoiceRow>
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
                  <Play className="h-4 w-4" /> Jalankan {P.values.length * seeds} run
                </button>
              )}
              {job.error && <p className="mt-2 text-[13px] text-bad">{job.error}</p>}
            </div>
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <StepHead n={3} title="Pengaruh terhadap TD" />
        {sweep && sweep.key !== s.dataset.key && <Note tone="warn">Hasil di bawah berasal dari data atau pengaturan sebelumnya.</Note>}
        {sweep ? <SweepView sw={sweep} /> : <p className="panel px-5 py-10 text-center text-sm text-sub">Pilih parameter lalu klik Jalankan.</p>}
      </section>
    </div>
  )
}

function SweepView({ sw }: { sw: Sweep }) {
  const P = PARAMS[sw.param]
  const color = ALGO_COLORS[P.method]
  const stats = sw.groups.map((g) => {
    const v = g.runs.map((r) => r.td)
    return { value: g.value, q1: quantile(v, 0.25), med: quantile(v, 0.5), q3: quantile(v, 0.75), best: Math.min(...v), evals: mean(g.runs.map((r) => r.evaluations)), win: v.filter((x) => x < sw.pamTd - 1e-6).length / v.length }
  })
  const labels = stats.map((x) => fmt(x.value, P.d))

  const bandOpt = useMemo(
    () =>
      baseOption({
        xAxis: { type: 'category', data: labels, name: P.label.split('· ')[1], nameLocation: 'middle', nameGap: 30, axisLabel: { color: '#5C6A6B' }, axisLine: { lineStyle: { color: '#D9CDBB' } }, axisTick: { show: false } },
        yAxis: axis('TD', { nameGap: 50 }),
        grid: { left: 68, right: 20, top: 40, bottom: 48 },
        series: [
          { name: 'Q1', type: 'line', stack: 'band', data: stats.map((x) => x.q1), lineStyle: { opacity: 0 }, showSymbol: false, tooltip: { show: false } },
          { name: 'Rentang Q1–Q3', type: 'line', stack: 'band', data: stats.map((x) => x.q3 - x.q1), lineStyle: { opacity: 0 }, showSymbol: false, areaStyle: { color, opacity: 0.15 }, itemStyle: { color } },
          { name: 'Median', type: 'line', data: stats.map((x) => x.med), lineStyle: { color, width: 2.5 }, itemStyle: { color }, symbolSize: 7 },
          { name: 'PAM (BUILD)', type: 'line', data: stats.map(() => sw.pamTd), lineStyle: { color: ALGO_COLORS.PAM, type: 'dashed', width: 1.5 }, itemStyle: { color: ALGO_COLORS.PAM }, showSymbol: false },
        ],
        legend: { top: 0, left: 0, data: ['Median', 'Rentang Q1–Q3', 'PAM (BUILD)'], textStyle: { color: '#5C6A6B', fontSize: 12 } },
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [sw],
  )

  const curveOpt = useMemo(() => {
    const n = sw.groups.length
    return baseOption({
      xAxis: axis(P.method === 'GA' ? 'Generasi' : 'Iterasi', { scale: false, min: 0 }),
      yAxis: axis('Median TD terbaik', { nameGap: 50 }),
      grid: { left: 68, right: 20, top: 40, bottom: 44 },
      series: sw.groups.map((g, i) => {
        const len = Math.max(...g.runs.map((r) => r.curve.length))
        const med = Array.from({ length: len }, (_, t) => quantile(g.runs.map((r) => r.curve[Math.min(t, r.curve.length - 1)]), 0.5))
        const step = Math.max(1, Math.floor(len / 300))
        return {
          name: `${sw.param} = ${fmt(g.value, P.d)}`,
          type: 'line',
          showSymbol: false,
          data: med.filter((_, t) => t % step === 0 || t === len - 1).map((v, j, arr) => [j === arr.length - 1 ? len - 1 : j * step, v]),
          lineStyle: { width: 1.8, color, opacity: 0.3 + (0.7 * i) / Math.max(1, n - 1) },
          itemStyle: { color, opacity: 0.3 + (0.7 * i) / Math.max(1, n - 1) },
        }
      }),
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sw])

  const bestStat = stats.reduce((a, b) => (b.med < a.med ? b : a))
  const worstStat = stats.reduce((a, b) => (b.med > a.med ? b : a))
  const spread = ((worstStat.med - bestStat.med) / bestStat.med) * 100

  return (
    <div className="space-y-5">
      <div className="panel px-5 py-4">
        <p className="font-serif text-xl font-semibold">
          Median TD terkecil pada {sw.param} = {fmt(bestStat.value, P.d)}
        </p>
        <p className="mt-1.5 max-w-3xl text-[14px] text-sub">
          {spread < 0.5
            ? `Perbedaan median antar-nilai hanya ${fmt(spread)}%, jadi pada data ini parameter tersebut hampir tidak berpengaruh terhadap kualitas solusi.`
            : `Median terburuk muncul pada ${sw.param} = ${fmt(worstStat.value, P.d)}, ${fmt(spread)}% lebih besar dari yang terbaik. Rentang kuartil yang melebar menandakan hasil makin bergantung pada seed.`}{' '}
          Garis putus-putus adalah TD PAM BUILD sebagai acuan.
        </p>
      </div>
      <div className="grid gap-5 xl:grid-cols-2">
        <div className="panel p-4">
          <p className="label mb-2">Nilai parameter vs median TD</p>
          <EChart option={bandOpt} height={320} />
        </div>
        <div className="panel p-4">
          <p className="label mb-2">Median kurva konvergensi per nilai (warna makin pekat = nilai makin besar)</p>
          <EChart option={curveOpt} height={320} />
        </div>
      </div>
      <div className="panel overflow-x-auto">
        <table className="table-clean">
          <thead>
            <tr>
              <th>{sw.param}</th>
              <th className="!text-right">Median TD</th>
              <th className="!text-right">Q1</th>
              <th className="!text-right">Q3</th>
              <th className="!text-right">Terbaik</th>
              <th className="!text-right">Menang vs PAM</th>
              <th className="!text-right">Rata-rata evaluasi</th>
            </tr>
          </thead>
          <tbody>
            {stats.map((x) => (
              <tr key={x.value} className={x === bestStat ? 'bg-pril/50' : ''}>
                <td className="num">{fmt(x.value, P.d)}</td>
                <td className="num text-right font-semibold">{fmt(x.med)}</td>
                <td className="num text-right">{fmt(x.q1)}</td>
                <td className="num text-right">{fmt(x.q3)}</td>
                <td className="num text-right">{fmt(x.best)}</td>
                <td className="num text-right">{fmt(x.win * 100, 0)}%</td>
                <td className="num text-right">{fmtInt(x.evals)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Reading
        items={
          P.method === 'GA'
            ? [
                <>Pm kecil membuat anak mirip induknya: pencarian halus tetapi mudah seragam dan berhenti di optimum lokal. Pm besar membuat GA mendekati pencarian acak: keragaman tinggi tetapi solusi baik sering rusak.</>,
                <>N besar menambah keragaman dan evaluasi per generasi. Bandingkan juga kolom rata-rata evaluasi karena biayanya ikut naik.</>,
              ]
            : [
                <>α kecil berarti pendinginan cepat: SA cepat membeku dan berperilaku seperti pencarian serakah. α mendekati 1 memberi waktu eksplorasi lebih lama dengan jumlah iterasi yang sama.</>,
                <>p0 menentukan suhu awal. Terlalu dingin membuat SA tidak bisa keluar dari lembah awal, sedangkan terlalu panas menghabiskan anggaran untuk langkah acak.</>,
              ]
        }
      />
    </div>
  )
}
