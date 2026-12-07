// Unggah CSV mandiri: baca berkas, profil kolom, lalu bangun NumericData sesuai pilihan kolom pengguna
import Papa from 'papaparse'
import type { NumericData } from '../algorithms/types'
import { mulberry32, sampleUnique } from '../algorithms/rng'
import { generateSimulation } from './simulation'

export const CSV_MAX_BYTES = 2 * 1024 * 1024
export const CSV_MAX_ROWS = 600

export interface ColumnInfo {
  name: string
  numeric: boolean
  missing: number
  distinct: number
  min: number
  max: number
  sd: number
}

export interface CsvTable {
  fileName: string
  headers: string[]
  rows: string[][]
  columns: ColumnInfo[]
  delimiter: string
}

export interface CsvConfig {
  idCol: number // -1 = pakai nomor baris
  labelCol: number // -1 = tanpa label
  features: number[]
  naMode: 'drop' | 'median'
  sample: boolean // sampling terstratifikasi ke CSV_MAX_ROWS
}

const isNA = (v: string) => v === '' || /^(na|nan|null|-)$/i.test(v)
const num = (v: string) => Number(v.replace(',', '.'))
const isNum = (v: string) => !isNA(v) && Number.isFinite(num(v))

// Parse teks CSV/TSV (pemisah dideteksi otomatis) dan deteksi baris header
export function parseCsv(text: string, fileName: string): CsvTable {
  const res = Papa.parse<string[]>(text.trim(), { skipEmptyLines: true })
  const raw = res.data.map((r) => r.map((c) => String(c ?? '').trim()))
  if (raw.length < 2) throw new Error('Berkas harus berisi minimal 2 baris data.')
  const width = Math.max(...raw.map((r) => r.length))
  const grid = raw.map((r) => Array.from({ length: width }, (_, j) => r[j] ?? ''))
  // header bila baris pertama tak punya angka sementara baris kedua punya
  const hasHeader = grid[0].every((c) => !isNum(c)) && grid[1].some(isNum)
  const headers = hasHeader ? grid[0].map((h, j) => h || `kolom_${j + 1}`) : grid[0].map((_, j) => `kolom_${j + 1}`)
  const rows = hasHeader ? grid.slice(1) : grid
  const columns = headers.map((name, j) => profileColumn(name, rows.map((r) => r[j])))
  if (!columns.some((c) => c.numeric)) throw new Error('Tidak ada kolom numerik yang bisa dipakai menghitung jarak.')
  return { fileName, headers, rows, columns, delimiter: res.meta.delimiter }
}

function profileColumn(name: string, vals: string[]): ColumnInfo {
  const present = vals.filter((v) => !isNA(v))
  const nums = present.filter(isNum).map(num)
  const numeric = present.length > 0 && nums.length / present.length >= 0.95
  let min = 0
  let max = 0
  let sd = 0
  if (numeric && nums.length) {
    min = Math.min(...nums)
    max = Math.max(...nums)
    const m = nums.reduce((a, b) => a + b, 0) / nums.length
    sd = Math.sqrt(nums.reduce((a, b) => a + (b - m) ** 2, 0) / nums.length)
  }
  return { name, numeric, missing: vals.length - present.length, distinct: new Set(present).size, min, max, sd }
}

// Konfigurasi bawaan: label = kolom teks ber-nilai unik sedikit; fitur = semua numerik selain label
export function defaultConfig(t: CsvTable): CsvConfig {
  const n = t.rows.length
  const labelCol = t.columns.findIndex((c) => !c.numeric && c.distinct >= 2 && c.distinct <= Math.min(15, n / 3))
  const idCol = t.columns.findIndex((c, j) => !c.numeric && j !== labelCol && c.distinct === n)
  const features = t.columns.map((c, j) => (c.numeric && j !== labelCol ? j : -1)).filter((j) => j >= 0)
  return { idCol, labelCol, features, naMode: 'drop', sample: n > CSV_MAX_ROWS }
}

// Bangun data numerik dari tabel + konfigurasi kolom
export function buildCsvData(t: CsvTable, cfg: CsvConfig, seed: number): { data: NumericData; dropped: number; sampled: boolean } {
  if (cfg.features.length === 0) throw new Error('Pilih minimal satu fitur numerik.')
  const medians = cfg.features.map((j) => {
    const v = t.rows.map((r) => r[j]).filter(isNum).map(num).sort((a, b) => a - b)
    return v.length ? v[Math.floor(v.length / 2)] : 0
  })
  let rows = t.rows
  const before = rows.length
  if (cfg.naMode === 'drop') rows = rows.filter((r) => cfg.features.every((j) => isNum(r[j])))
  const dropped = before - rows.length
  let sampled = false
  if (cfg.sample && rows.length > CSV_MAX_ROWS) {
    rows = stratifiedSample(rows, cfg.labelCol, CSV_MAX_ROWS, seed)
    sampled = true
  }
  if (rows.length < 3) throw new Error('Baris valid kurang dari 3 setelah menangani sel kosong.')
  const f = cfg.features.length
  const data = new Float64Array(rows.length * f)
  rows.forEach((r, i) => cfg.features.forEach((j, c) => (data[i * f + c] = isNum(r[j]) ? num(r[j]) : medians[c])))
  let labels: number[] | undefined
  if (cfg.labelCol >= 0) {
    const map = new Map<string, number>()
    labels = rows.map((r) => {
      const key = r[cfg.labelCol] || '(kosong)'
      if (!map.has(key)) map.set(key, map.size)
      return map.get(key)!
    })
  }
  const ids = cfg.idCol >= 0 ? rows.map((r) => r[cfg.idCol]) : undefined
  return { data: { n: rows.length, f, data, labels, ids }, dropped, sampled }
}

// Sampling acak terstratifikasi menurut label (proporsional), atau acak sederhana bila tanpa label
function stratifiedSample(rows: string[][], labelCol: number, size: number, seed: number): string[][] {
  const rng = mulberry32(seed)
  if (labelCol < 0) return sampleUnique(rng, rows.length, size).sort((a, b) => a - b).map((i) => rows[i])
  const groups = new Map<string, string[][]>()
  rows.forEach((r) => groups.set(r[labelCol], [...(groups.get(r[labelCol]) ?? []), r]))
  const out: string[][] = []
  for (const g of groups.values()) {
    const take = Math.max(1, Math.round((g.length / rows.length) * size))
    sampleUnique(rng, g.length, Math.min(take, g.length)).forEach((i) => out.push(g[i]))
  }
  return out.slice(0, size)
}

// Contoh CSV 120 baris, 4 fitur numerik, 1 kolom label kelas, 1 kolom ID
export function exampleCsv(): string {
  const d = generateSimulation({ n: 120, k: 3, f: 4, sigma: 1.1, outlierPct: 0, imbalance: false, seed: 7 })
  const names = ['A', 'B', 'C']
  const lines = ['id,x1,x2,x3,x4,kelas']
  for (let i = 0; i < d.n; i++) {
    const xs = Array.from({ length: 4 }, (_, j) => d.data[i * 4 + j].toFixed(3))
    lines.push([`obj_${String(i + 1).padStart(3, '0')}`, ...xs, names[d.labels![i] as number]].join(','))
  }
  return lines.join('\n')
}
