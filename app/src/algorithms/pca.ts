// PCA 2D untuk visualisasi data berdimensi > 2
import type { NumericData } from '../algorithms/types'
import { mulberry32 } from './rng'

export interface PcaResult {
  points2D: [number, number][]
  variance: [number, number]
}

// Matriks kovarians f x f (data telah dipusatkan)
function covarianceMatrix(X: Float64Array, n: number, f: number): Float64Array {
  const C = new Float64Array(f * f)
  for (let r = 0; r < f; r++) {
    for (let s = r; s < f; s++) {
      let sum = 0
      for (let i = 0; i < n; i++) sum += X[i * f + r] * X[i * f + s]
      const v = sum / (n - 1)
      C[r * f + s] = v
      C[s * f + r] = v
    }
  }
  return C
}

// Metode pangkat dengan deflasi untuk menemukan eigenpair dominan ke-2
// Mengembalikan eigenvektor top-k (k kecil)
function powerIterationTop(C: Float64Array, f: number, k: number): Float64Array[] {
  const vectors: Float64Array[] = []
  const rng = mulberry32(17) // vektor awal deterministik agar orientasi peta stabil
  for (let d = 0; d < k; d++) {
    const v = new Float64Array(f)
    for (let i = 0; i < f; i++) v[i] = rng() + 0.1
    // ortonormalisasi Gram-Schmidt terhadap vektor sebelumnya + normalisasi
    for (let iter = 0; iter < 300; iter++) {
      const w = new Float64Array(f)
      for (let r = 0; r < f; r++) {
        let s = 0
        for (let c = 0; c < f; c++) s += C[r * f + c] * v[c]
        w[r] = s
      }
      // ortogonalisasi terhadap vektor-vektor lain di `vectors`
      for (const prev of vectors) {
        let dot = 0
        for (let r = 0; r < f; r++) dot += w[r] * prev[r]
        for (let r = 0; r < f; r++) w[r] -= dot * prev[r]
      }
      let norm = 0
      for (let r = 0; r < f; r++) norm += w[r] * w[r]
      norm = Math.sqrt(norm)
      if (norm < 1e-12) break
      for (let r = 0; r < f; r++) v[r] = w[r] / norm
      // cek konvergensi (arah stabil)
    }
    vectors.push(v)
  }
  return vectors
}

function eigenValue(C: Float64Array, f: number, v: Float64Array): number {
  const w = new Float64Array(f)
  for (let r = 0; r < f; r++) {
    let s = 0
    for (let c = 0; c < f; c++) s += C[r * f + c] * v[c]
    w[r] = s
  }
  let ray = 0
  for (let r = 0; r < f; r++) ray += v[r] * w[r]
  return ray
}

// Proyeksi PCA ke 2 komponen utama
export function projectPCA(data: NumericData): PcaResult {
  const { n, f } = data
  if (f <= 2) return directProjection(data)

  // pusatkan
  const X = new Float64Array(n * f)
  for (let r = 0; r < f; r++) {
    let sum = 0
    for (let i = 0; i < n; i++) sum += data.data[i * f + r]
    const mean = sum / n
    for (let i = 0; i < n; i++) X[i * f + r] = data.data[i * f + r] - mean
  }

  const C = covarianceMatrix(X, n, f)
  let totalVar = 0
  for (let r = 0; r < f; r++) totalVar += C[r * f + r]
  if (totalVar === 0) totalVar = 1

  const vecs = powerIterationTop(C, f, 2)
  const pc1 = vecs[0]
  const pc2 = vecs[1]
  const v1 = eigenValue(C, f, pc1)
  const v2 = eigenValue(C, f, pc2)

  const points2D: [number, number][] = new Array(n)
  for (let i = 0; i < n; i++) {
    let x = 0
    let y = 0
    for (let r = 0; r < f; r++) {
      x += pc1[r] * X[i * f + r]
      y += pc2[r] * X[i * f + r]
    }
    points2D[i] = [x, y]
  }
  return { points2D, variance: [(v1 / totalVar) * 100, (v2 / totalVar) * 100] }
}

// Untuk f <= 2: pakai koordinat langsung
export function directProjection(data: NumericData): PcaResult {
  const { n, f } = data
  const points2D: [number, number][] = new Array(n)
  for (let i = 0; i < n; i++) {
    points2D[i] = [data.data[i * f], f > 1 ? data.data[i * f + 1] : 0]
  }
  return { points2D, variance: [100, f > 1 ? 100 : 0] }
}