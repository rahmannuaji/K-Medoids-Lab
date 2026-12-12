// Logika halaman simulator: jalankan metode (+ PAM pembanding), simpan hasil & riwayat, ringkas parameter
import { useEffect } from 'react'
import type { AnyResult, GaParams, Method, Metric, NumericData, PamParams, SaParams } from '../algorithms/types'
import { projectPCA, type PcaResult } from '../algorithms/pca'
import { useStore } from '../store/StoreContext'
import { useJob } from '../hooks/useRunner'
import type { Job } from '../worker/runner'
import { fmt, gapPct } from './constants'

const SEL = { tournament: 'turnamen', roulette: 'roulette', rank: 'rank' }
export const XO_LABEL = { 'one-point': 'One-point', 'two-point': 'Two-point', uniform: 'Uniform' }

export function paramSummary(m: Method, p: { pam: PamParams; ga: GaParams; sa: SaParams }): string {
  if (m === 'PAM') return p.pam.init === 'build' ? 'inisialisasi BUILD' : 'inisialisasi acak'
  if (m === 'GA') {
    const g = p.ga
    return `N=${g.N}, G=${g.G}, ${XO_LABEL[g.crossover]} Pc=${fmt(g.Pc)}, Pm=${fmt(g.Pm)}, ${SEL[g.selection]}${g.selection === 'tournament' ? ` Kt=${g.Kt}` : ''}${g.elitism ? ', elit' : ''}`
  }
  const s = p.sa
  return `iterasi=${s.iterations}, L=${s.L}, α=${fmt(s.alpha, 3)}, ${s.t0Mode === 'auto' ? `p0=${fmt(s.p0)}` : `T0=${fmt(s.T0)}`}${s.useTmin ? `, Tmin=${s.Tmin}` : ''}`
}

// Jalankan satu simulator; GA dan SA ikut menjalankan PAM BUILD sebagai garis pembanding
export function useSimRun(method: Method) {
  const s = useStore()
  const job = useJob()
  const last = s.last[method]
  const ready = !!s.dataset.data
  const stale = !!last && last.key !== s.dataset.key

  const run = async () => {
    const data = s.dataset.data
    if (!data) return
    const jobs: Job[] = []
    if (method !== 'PAM') jobs.push({ method: 'PAM', seed: s.seed, pam: { init: 'build' } })
    jobs.push({ method, seed: s.seed, pam: s.pam, ga: s.ga, sa: s.sa })
    const res = await job.start({ data, metric: s.metric, k: s.k, jobs })
    if (!res) return
    s.setLast(method, s.dataset.key, res)
    const main = res[res.length - 1]
    const pam = res.find((r) => r.method === 'PAM')!
    s.pushHistory(method, {
      dataset: s.dataset.name,
      k: s.k,
      params: paramSummary(method, s),
      td: main.td,
      gapPam: method === 'PAM' ? null : gapPct(main.td, pam.td),
      silhouette: main.silhouette,
      evals: main.evaluations,
      ms: main.ms,
      curve: main.curve,
    })
  }

  // Jalankan otomatis sekali saat halaman dibuka pertama kali
  useEffect(() => {
    if (!last && ready) run()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const results = last?.results
  return {
    job,
    run,
    ready,
    stale,
    main: results?.find((r) => r.method === method) as AnyResult | undefined,
    pam: results?.find((r) => r.method === 'PAM'),
  }
}

// Proyeksi PCA di-cache per objek data agar tidak dihitung ulang tiap render
const pcaCache = new WeakMap<NumericData, PcaResult>()
export function pcaOf(d: NumericData): PcaResult {
  let r = pcaCache.get(d)
  if (!r) {
    r = projectPCA(d)
    pcaCache.set(d, r)
  }
  return r
}

// Tetapkan tiap objek ke medoid terdekat langsung dari data (untuk susunan medoid antara pada alur proses)
export function assignByData(d: NumericData, medoids: number[], metric: Metric): number[] {
  const { n, f, data } = d
  const dist = (i: number, j: number) => {
    let s = 0
    for (let r = 0; r < f; r++) {
      const x = data[i * f + r] - data[j * f + r]
      s += metric === 'manhattan' ? Math.abs(x) : metric === 'matching' ? (x === 0 ? 0 : 1) : x * x
    }
    return s
  }
  return Array.from({ length: n }, (_, i) => {
    let best = 0
    for (let c = 1; c < medoids.length; c++) if (dist(i, medoids[c]) < dist(i, medoids[best])) best = c
    return best
  })
}
