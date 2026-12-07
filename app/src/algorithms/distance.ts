// Matriks jarak & fungsi tujuan TD: dihitung sekali, dipakai PAM, GA, dan SA
import type { Metric, NumericData, Problem } from './types'

export type DistanceMetric = Metric

// Bangun masalah K-Medoids: satu matriks jarak sesuai metrik pilihan pengguna
export function makeProblem(data: NumericData, metric: Metric): Problem {
  return { D: buildDistanceMatrix(data, metric), n: data.n, labels: data.labels }
}

// Hitung matriks jarak simetris D[n*n] datar dari data numerik
export function buildDistanceMatrix(data: NumericData, metric: DistanceMetric): Float64Array {
  const { n, f } = data
  const D = new Float64Array(n * n)
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      let d = 0
      for (let r = 0; r < f; r++) {
        const diff = data.data[i * f + r] - data.data[j * f + r]
        if (metric === 'manhattan') d += Math.abs(diff)
        else if (metric === 'matching') d += diff === 0 ? 0 : 1
        else d += diff * diff // euclidean
      }
      if (metric === 'euclidean') d = Math.sqrt(d)
      D[i * n + j] = d
      D[j * n + i] = d
    }
  }
  return D
}

// Fungsi tujuan TD(M): jumlah jarak tiap objek ke medoid terdekatnya
export function computeTD(D: Float64Array, n: number, medoids: number[]): number {
  let td = 0
  for (let i = 0; i < n; i++) {
    let best = Infinity
    for (const m of medoids) {
      const d = D[i * n + m]
      if (d < best) best = d
    }
    td += best
  }
  return td
}

// Tetapkan tiap objek ke medoid terdekat (label klaster 0..k-1)
export function assignToMedoids(D: Float64Array, n: number, medoids: number[]): number[] {
  const assignment = new Array<number>(n)
  for (let i = 0; i < n; i++) {
    let best = Infinity
    let bestCluster = 0
    for (let c = 0; c < medoids.length; c++) {
      const d = D[i * n + medoids[c]]
      if (d < best) {
        best = d
        bestCluster = c
      }
    }
    assignment[i] = bestCluster
  }
  return assignment
}