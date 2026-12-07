// Metrik evaluasi: silhouette dan Adjusted Rand Index (ARI)
import type { BaseResult, Method, Problem } from './types'
import { assignToMedoids } from './distance'

// Rata-rata silhouette seluruh objek terhadap assignment & matriks jarak
export function silhouetteScore(
  D: Float64Array,
  n: number,
  medoids: number[],
  assignment: number[],
): number {
  const k = medoids.length
  if (k <= 1 || k >= n) return 0

  // a(i): jarak rerata ke sesama klaster; b(i): jarak rerata ke klaster terdekat lain
  const a = new Float64Array(n)
  const b = new Float64Array(n).fill(Infinity)
  const size = new Array<number>(k).fill(0)
  for (let i = 0; i < n; i++) size[assignment[i]]++

  for (let i = 0; i < n; i++) {
    const ci = assignment[i]
    if (size[ci] <= 1) {
      a[i] = 0
      continue
    }
    let sum = 0
    for (let j = 0; j < n; j++) if (assignment[j] === ci) sum += D[i * n + j]
    a[i] = sum / (size[ci] - 1)
  }
  for (let i = 0; i < n; i++) {
    const ci = assignment[i]
    const sumOther = new Array<number>(k).fill(0)
    const cntOther = new Array<number>(k).fill(0)
    for (let j = 0; j < n; j++) {
      const cj = assignment[j]
      if (cj === ci) continue
      sumOther[cj] += D[i * n + j]
      cntOther[cj]++
    }
    for (let c = 0; c < k; c++) {
      if (cntOther[c] > 0) {
        const mean = sumOther[c] / cntOther[c]
        if (mean < b[i]) b[i] = mean
      }
    }
  }
  let total = 0
  for (let i = 0; i < n; i++) {
    const mx = Math.max(a[i], b[i])
    total += mx === 0 ? 0 : (b[i] - a[i]) / mx
  }
  return total / n
}

// Adjusted Rand Index antara dua vektor label (assignment vs label asli)
export function adjustedRandIndex(labels1: number[], labels2: number[]): number {
  const n = labels1.length
  const comb = (x: number) => (x * (x - 1)) / 2

  // tabel kontingensi
  const u1 = Array.from(new Set(labels1))
  const u2 = Array.from(new Set(labels2))
  const table = new Map<string, number>()
  labels1.forEach((l1, i) => {
    const key = `${l1}|${labels2[i]}`
    table.set(key, (table.get(key) ?? 0) + 1)
  })

  let sumComb = 0
  const a = new Map(u1.map((v) => [v, 0]))
  const b = new Map(u2.map((v) => [v, 0]))
  for (let i = 0; i < n; i++) {
    a.set(labels1[i], (a.get(labels1[i]) ?? 0) + 1)
    b.set(labels2[i], (b.get(labels2[i]) ?? 0) + 1)
  }
  for (const v of table.values()) sumComb += comb(v)
  const sumA = Array.from(a.values()).reduce((s, v) => s + comb(v), 0)
  const sumB = Array.from(b.values()).reduce((s, v) => s + comb(v), 0)
  const expected = (sumA * sumB) / comb(n)
  const maxIndex = (sumA + sumB) / 2
  if (maxIndex - expected === 0) return 0
  return (sumComb - expected) / (maxIndex - expected)
}

// Ringkasan metrik lengkap untuk sebuah hasil clustering
export function evaluateResult(
  D: Float64Array,
  n: number,
  medoids: number[],
  assignment: number[],
  labels: (number | null)[] | undefined,
): { silhouette: number; ari: number | null } {
  const silhouette = silhouetteScore(D, n, medoids, assignment)
  let ari: number | null = null
  if (labels && labels.every((l) => l !== null)) {
    ari = adjustedRandIndex(assignment, labels as number[])
  }
  return { silhouette, ari }
}
// Lengkapi hasil akhir sebuah metode: partisi, silhouette, ARI, dan waktu
export function finishResult(
  p: Problem,
  method: Method,
  medoids: number[],
  evaluations: number,
  started: number,
  curve: number[],
  curveEvals: number[],
): Omit<BaseResult, 'td'> & { td: number } {
  const assignment = assignToMedoids(p.D, p.n, medoids)
  const { silhouette, ari } = evaluateResult(p.D, p.n, medoids, assignment, p.labels)
  let td = 0
  for (let i = 0; i < p.n; i++) td += p.D[i * p.n + medoids[assignment[i]]]
  return { method, medoids, assignment, td, evaluations, silhouette, ari, ms: performance.now() - started, curve, curveEvals }
}
