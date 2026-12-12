// Tipe data bersama untuk seluruh mesin algoritma

export type Metric = 'euclidean' | 'manhattan' | 'matching'
export type Method = 'PAM' | 'GA' | 'SA'

// Matriks data numerik: n objek x f fitur (array datar per baris objek)
export interface NumericData {
  n: number
  f: number
  data: Float64Array
  ids?: string[] // nama objek opsional untuk tooltip
  labels?: (number | null)[] // label kelas asli opsional untuk ARI
}

// Masalah K-Medoids siap hitung: matriks jarak tunggal yang dipakai PAM, GA, dan SA
export interface Problem {
  D: Float64Array
  n: number
  labels?: (number | null)[]
}

// Ringkasan hasil yang seragam untuk ketiga metode
export interface BaseResult {
  method: Method
  medoids: number[]
  assignment: number[]
  td: number
  evaluations: number
  silhouette: number
  ari: number | null
  ms: number
  curve: number[] // TD terbaik per langkah (PAM) / generasi (GA) / iterasi (SA)
  curveEvals: number[] // jumlah evaluasi TD kumulatif pada tiap titik curve
}

/* ---------- PAM ---------- */
export interface PamParams {
  init: 'build' | 'random'
}
export interface PamStep {
  step: number
  phase: 'BUILD' | 'ACAK' | 'SWAP'
  medoids: number[] // medoid sesudah langkah ini
  out: number | null
  in: number | null
  tdBefore: number
  tdAfter: number
  evalCount: number
}
export interface PamResult extends BaseResult {
  method: 'PAM'
  log: PamStep[]
}

/* ---------- GA ---------- */
export type Selection = 'tournament' | 'roulette' | 'rank'
export type Crossover = 'one-point' | 'two-point' | 'uniform'
export interface GaParams {
  N: number // ukuran populasi
  G: number // jumlah generasi
  selection: Selection
  Kt: number // ukuran turnamen
  crossover: Crossover // jenis crossover
  Pc: number // peluang crossover
  Pm: number // peluang mutasi per gen
  elitism: boolean
}
export interface GaGen {
  gen: number
  evalCount: number
  tdBest: number // terbaik sepanjang run
  tdGenBest: number // terbaik di generasi ini
  tdMean: number
  tdWorst: number
  best: number[]
  top: { medoids: number[]; td: number }[] // populasi terurut (maks. 12)
}
export interface GaPick {
  idx: number
  td: number
  participants: { idx: number; td: number }[] // khusus turnamen
  prob: number | null // khusus roulette/rank: peluang terpilih
}
// Jejak operator untuk anak pertama dari transisi generasi g -> g+1
export interface GaTrace {
  picks: [GaPick, GaPick]
  p1: number[]
  p2: number[]
  u: number
  crossed: boolean
  cuts: number[] // titik potong (one-point: 1, two-point: 2, uniform: kosong)
  src: (1 | 2 | 0)[] // asal tiap gen anak: induk 1, induk 2, atau 0 = diperbaiki karena duplikat
  child: number[] // sebelum mutasi
  rs: number[] // nilai acak r per gen
  mut: { pos: number; before: number; after: number }[]
  final: number[] // sesudah mutasi
  elite: { medoids: number[]; td: number } | null
}
export interface GaResult extends BaseResult {
  method: 'GA'
  log: GaGen[]
  trace: GaTrace[]
}

/* ---------- SA ---------- */
export interface SaParams {
  init: 'random' | 'build'
  iterations: number // total iterasi
  L: number // langkah per level suhu
  alpha: number // laju pendinginan geometrik
  t0Mode: 'auto' | 'manual'
  p0: number // target peluang awal (mode otomatis)
  T0: number // suhu awal (mode manual)
  useTmin: boolean // henti dini saat T < Tmin
  Tmin: number
}
export interface SaIter {
  t: number
  level: number
  T: number
  tdCurrent: number
  tdBest: number
  delta: number
  p: number // peluang Metropolis min(1, exp(-delta/T))
  u: number
  accepted: boolean
  pos: number // posisi gen yang ditukar (-1 untuk t=0)
  out: number
  in: number
  before: number[] // solusi sebelum langkah t
}
export interface SaInfo {
  T0: number
  meanDeltaPos: number
  samples: number
  stoppedEarly: boolean
}
export interface SaResult extends BaseResult {
  method: 'SA'
  log: SaIter[]
  info: SaInfo
}

export type AnyResult = PamResult | GaResult | SaResult
