// Registri instance literatur: memuat data JSON tertanam (dari .rawdata UCI)
import type { NumericData } from '../algorithms/types'
import iris from './generated/iris.json'
import wine from './generated/wine.json'
import glass from './generated/glass.json'
import zoo from './generated/zoo.json'
import newthyroid from './generated/newthyroid.json'
import aggregation from './generated/aggregation.json'
import ruspini from './generated/ruspini.json'
import outliers from './generated/outliers.json'

export interface InstanceMeta {
  id: string
  name: string
  n: number
  f: number
  k: number
  source: string // asal data, cukup untuk dilacak pembaca
  description: string
  metric?: 'euclidean' | 'manhattan' | 'matching' // saran metrik jarak
  scale?: 'raw' | 'zscore' | 'minmax' // saran standardisasi
  benchmark?: string // paper rujukan yang memuat instance ini
}

export interface Instance {
  meta: InstanceMeta
  data: NumericData
}

function toNumericData(raw: { n: number; f: number; data: number[]; labels?: number[] }): NumericData {
  return {
    n: raw.n,
    f: raw.f,
    data: new Float64Array(raw.data),
    labels: raw.labels,
  }
}

const registry: Record<string, { meta: InstanceMeta; raw: { n: number; f: number; data: number[]; labels?: number[] } }> = {
  ruspini: {
    meta: { id: 'ruspini', name: 'Ruspini', n: ruspini.n, f: 2, k: 4, source: 'Ruspini, E. H. (1970), Information Sciences 2(3); tersedia juga sebagai data ruspini di paket R cluster', description: '75 titik 2D dengan 4 klaster alami; peta klaster langsung tanpa PCA', benchmark: 'Brito dkk. (2022)' },
    raw: ruspini as any,
  },
  iris: {
    meta: { id: 'iris', name: 'Iris', n: 150, f: 4, k: 3, source: 'Fisher, R. A. (1936); UCI Machine Learning Repository', description: '150 bunga iris, 4 fitur, 3 spesies; 1 klaster terpisah jelas, 2 tumpang tindih', benchmark: 'Brito dkk. (2022)' },
    raw: iris as any,
  },
  outliers: {
    meta: { id: 'outliers', name: 'Outliers', n: 131, f: 2, k: 4, source: 'Data sintetis dibangkitkan deterministik mengikuti pola instance Outliers pada Brito dkk. (2022)', description: 'Klaster 2D dengan 15% pencilan ekstrem; menguji ketahanan medoid', benchmark: 'Brito dkk. (2022)' },
    raw: outliers as any,
  },
  wine: {
    meta: { id: 'wine', name: 'Wine', n: 178, f: 13, k: 3, source: 'UCI Machine Learning Repository, Wine (Forina dkk., 1991)', description: 'Data kimia wine, 13 fitur berdimensi tinggi, 3 kultivar', scale: 'zscore', benchmark: 'Brito dkk. (2022)' },
    raw: wine as any,
  },
  glass: {
    meta: { id: 'glass', name: 'Glass', n: 214, f: 9, k: 6, source: 'UCI Machine Learning Repository, Glass Identification (German, 1987)', description: 'Komposisi kimia kaca, 9 fitur, 6 jenis; kelas timpang sehingga rawan optimum lokal', benchmark: 'Brito dkk. (2022)' },
    raw: glass as any,
  },
  newthyroid: {
    meta: { id: 'newthyroid', name: 'New-Thyroid', n: 215, f: 5, k: 3, source: 'UCI Machine Learning Repository, Thyroid Disease (versi new-thyroid)', description: 'Hasil tes tiroid, 5 fitur, 3 diagnosis; ukuran kelas sangat timpang', benchmark: 'Brito dkk. (2022)' },
    raw: newthyroid as any,
  },
  aggregation: {
    meta: { id: 'aggregation', name: 'Aggregation', n: 788, f: 2, k: 7, source: 'Gionis, Mannila & Tsaparas (2007), ACM TKDD 1(1)', description: '788 titik 2D, 7 klaster berbentuk tak-cembung; benchmark klasik', benchmark: 'Brito dkk. (2022)' },
    raw: aggregation as any,
  },
  zoo: {
    meta: { id: 'zoo', name: 'Zoo', n: 101, f: 16, k: 7, source: 'UCI Machine Learning Repository, Zoo (Forsyth, 1990)', description: '101 hewan dengan 16 atribut kategorik (biner dan jumlah kaki), 7 kelas; memakai jarak Simple Matching', metric: 'matching', benchmark: 'Saha & Mukhopadhyay (2008)' },
    raw: zoo as any,
  },
}

export const instanceIds = Object.keys(registry)

export function getInstance(id: string): Instance | undefined {
  const entry = registry[id]
  if (!entry) return undefined
  return { meta: entry.meta, data: toNumericData(entry.raw) }
}

export function listInstances(): InstanceMeta[] {
  return Object.values(registry).map((e) => e.meta)
}