// Store global: data Langkah 1 (dipakai bersama semua simulator), parameter tiap metode, hasil terakhir, riwayat run
import { createContext, useContext, useMemo, useState, type ReactNode } from 'react'
import type { AnyResult, GaParams, Method, Metric, NumericData, PamParams, SaParams } from '../algorithms/types'
import { getInstance, listInstances, type InstanceMeta } from '../data/instances'
import { generateSimulation, SIM_PRESETS, type SimConfig } from '../data/simulation'
import { buildCsvData, type CsvConfig, type CsvTable } from '../data/csv'

export type Source = 'instance' | 'sim' | 'csv'
export type Scale = 'raw' | 'zscore' | 'minmax'
export type PageKey = Method | 'CMP'

export const DEFAULT_PAM: PamParams = { init: 'build' }
export const DEFAULT_GA: GaParams = { N: 30, G: 40, selection: 'tournament', Kt: 3, crossover: 'one-point', Pc: 0.8, Pm: 0.1, elitism: true }
export const DEFAULT_SA: SaParams = { init: 'random', iterations: 500, L: 10, alpha: 0.92, t0Mode: 'auto', p0: 0.8, T0: 10, useTmin: false, Tmin: 0.01 }

export const GA_PRESETS: { id: string; label: string; v: GaParams }[] = [
  { id: 'cepat', label: 'Cepat', v: { ...DEFAULT_GA, N: 20, G: 20 } },
  { id: 'seimbang', label: 'Seimbang', v: DEFAULT_GA },
  { id: 'teliti', label: 'Teliti', v: { ...DEFAULT_GA, N: 60, G: 120, Pm: 0.08 } },
]
export const SA_PRESETS: { id: string; label: string; v: SaParams }[] = [
  { id: 'cepat', label: 'Cepat', v: { ...DEFAULT_SA, iterations: 250, L: 5, alpha: 0.9 } },
  { id: 'seimbang', label: 'Seimbang', v: DEFAULT_SA },
  { id: 'teliti', label: 'Teliti', v: { ...DEFAULT_SA, iterations: 2500, L: 25, alpha: 0.95 } },
]

export interface HistoryEntry {
  id: number
  dataset: string
  k: number
  params: string
  td: number
  gapPam: number | null // % selisih TD terhadap PAM (negatif = lebih baik)
  silhouette: number
  evals: number
  ms: number
  curve: number[]
}

export interface Dataset {
  data: NumericData | null
  error: string | null
  name: string
  desc: string
  meta: InstanceMeta | null // khusus instance literatur
  note: string | null // info sampling / baris dibuang
  key: string // identitas data + pengaturan, untuk menandai hasil usang
}

interface StoreValue {
  source: Source
  setSource: (s: Source) => void
  instanceId: string
  pickInstance: (id: string) => void
  sim: SimConfig
  setSim: (s: SimConfig) => void
  csv: { table: CsvTable; cfg: CsvConfig } | null
  setCsv: (c: { table: CsvTable; cfg: CsvConfig } | null) => void
  k: number
  setK: (k: number) => void
  metric: Metric
  setMetric: (m: Metric) => void
  scale: Scale
  setScale: (s: Scale) => void
  seed: number
  setSeed: (s: number) => void
  dataset: Dataset
  kMax: number
  pam: PamParams
  setPam: (p: PamParams) => void
  ga: GaParams
  setGa: (p: GaParams) => void
  sa: SaParams
  setSa: (p: SaParams) => void
  last: Partial<Record<PageKey, { key: string; results: AnyResult[] }>>
  setLast: (page: PageKey, key: string, results: AnyResult[]) => void
  history: Record<Method, HistoryEntry[]>
  pushHistory: (m: Method, e: Omit<HistoryEntry, 'id'>) => void
  clearHistory: (m: Method) => void
}

const Ctx = createContext<StoreValue | null>(null)
let historyId = 0

export function StoreProvider({ children }: { children: ReactNode }) {
  const [source, setSource] = useState<Source>('instance')
  const [instanceId, setInstanceId] = useState('iris')
  const [sim, setSim] = useState<SimConfig>({ ...SIM_PRESETS[1].cfg, seed: 2026 })
  const [csv, setCsv] = useState<{ table: CsvTable; cfg: CsvConfig } | null>(null)
  const [k, setKRaw] = useState(3)
  const [metric, setMetric] = useState<Metric>('euclidean')
  const [scale, setScale] = useState<Scale>('raw')
  const [seed, setSeed] = useState(2026)
  const [pam, setPam] = useState<PamParams>(DEFAULT_PAM)
  const [ga, setGa] = useState<GaParams>(DEFAULT_GA)
  const [sa, setSa] = useState<SaParams>(DEFAULT_SA)
  const [last, setLastState] = useState<StoreValue['last']>({})
  const [history, setHistory] = useState<Record<Method, HistoryEntry[]>>({ PAM: [], GA: [], SA: [] })

  const dataset = useMemo<Dataset>(() => {
    let raw: NumericData | null = null
    let name = ''
    let desc = ''
    let meta: InstanceMeta | null = null
    let note: string | null = null
    let error: string | null = null
    try {
      if (source === 'instance') {
        const inst = getInstance(instanceId)!
        raw = inst.data
        meta = inst.meta
        name = inst.meta.name
        desc = inst.meta.description
      } else if (source === 'sim') {
        raw = generateSimulation(sim)
        name = 'Simulasi kustom'
        desc = `${sim.k} klaster Gaussian, σ = ${sim.sigma.toFixed(1)}, pencilan ${sim.outlierPct}%${sim.imbalance ? ', ukuran timpang' : ''}.`
      } else if (csv) {
        const b = buildCsvData(csv.table, csv.cfg, seed)
        raw = b.data
        name = csv.table.fileName
        desc = `${csv.cfg.features.length} fitur numerik dari ${csv.table.headers.length} kolom.`
        const parts = []
        if (b.dropped) parts.push(`${b.dropped} baris berisi sel kosong dibuang`)
        if (b.sampled) parts.push(`disampel terstratifikasi menjadi ${b.data.n} baris`)
        note = parts.length ? parts.join('; ') + '.' : null
      } else {
        error = 'Belum ada berkas CSV. Unggah berkas atau coba contoh.'
      }
    } catch (e) {
      error = (e as Error).message
    }
    const data = raw ? applyScale(raw, scale) : null
    const srcKey = source === 'instance' ? instanceId : source === 'sim' ? JSON.stringify(sim) : csv ? csv.table.fileName + JSON.stringify(csv.cfg) : ''
    return { data, error, name, desc, meta, note, key: [source, srcKey, scale, metric, k].join('|') }
  }, [source, instanceId, sim, csv, scale, metric, k, seed])

  const n = dataset.data?.n ?? 3
  const kMax = Math.max(2, Math.min(12, n - 1))
  const setK = (v: number) => setKRaw(Math.round(Math.min(Math.max(2, v), kMax)))

  const pickInstance = (id: string) => {
    const m = listInstances().find((x) => x.id === id)
    if (!m) return
    setSource('instance')
    setInstanceId(id)
    setKRaw(Math.min(m.k, 12))
    setMetric(m.metric ?? 'euclidean')
    setScale(m.scale ?? 'raw')
  }

  const value: StoreValue = {
    source,
    setSource: (s) => {
      setSource(s)
      if (s === 'sim') setKRaw(sim.k)
    },
    instanceId,
    pickInstance,
    sim,
    setSim: (s) => {
      setSim(s)
      setKRaw(Math.min(s.k, 12))
    },
    csv,
    setCsv: (c) => {
      setCsv(c)
      if (c && c.cfg.labelCol >= 0) setKRaw(Math.min(12, Math.max(2, c.table.columns[c.cfg.labelCol].distinct)))
    },
    k: Math.min(k, kMax),
    setK,
    metric,
    setMetric,
    scale,
    setScale,
    seed,
    setSeed,
    dataset,
    kMax,
    pam,
    setPam,
    ga,
    setGa,
    sa,
    setSa,
    last,
    setLast: (page, key, results) => setLastState((s) => ({ ...s, [page]: { key, results } })),
    history,
    pushHistory: (m, e) => setHistory((h) => ({ ...h, [m]: [...h[m], { ...e, id: ++historyId }].slice(-15) })),
    clearHistory: (m) => setHistory((h) => ({ ...h, [m]: [] })),
  }

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useStore(): StoreValue {
  const v = useContext(Ctx)
  if (!v) throw new Error('useStore harus dipakai di dalam StoreProvider')
  return v
}

// Standardisasi per kolom fitur: Z-score atau Min-Max
function applyScale(d: NumericData, scale: Scale): NumericData {
  if (scale === 'raw') return d
  const { n, f, data: src } = d
  const out = new Float64Array(src)
  for (let r = 0; r < f; r++) {
    let a = 0
    let b = 0
    if (scale === 'zscore') {
      let sum = 0
      for (let i = 0; i < n; i++) sum += src[i * f + r]
      a = sum / n
      let v = 0
      for (let i = 0; i < n; i++) v += (src[i * f + r] - a) ** 2
      b = Math.sqrt(v / n) || 1
    } else {
      let mn = Infinity
      let mx = -Infinity
      for (let i = 0; i < n; i++) {
        mn = Math.min(mn, src[i * f + r])
        mx = Math.max(mx, src[i * f + r])
      }
      a = mn
      b = mx - mn || 1
    }
    for (let i = 0; i < n; i++) out[i * f + r] = (src[i * f + r] - a) / b
  }
  return { ...d, data: out }
}
