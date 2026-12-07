// PAM (Partitioning Around Medoids): baseline deterministik BUILD + SWAP
import type { PamParams, PamResult, PamStep, Problem } from './types'
import { computeTD } from './distance'
import { finishResult } from './metrics'
import { mulberry32, sampleUnique } from './rng'

// BUILD: medoid ke-1 = objek dengan total jarak terkecil, lalu tambah yang memberi penurunan TD terbesar
export function buildInit(D: Float64Array, n: number, k: number): { medoids: number[]; evals: number } {
  const medoids: number[] = []
  const nearest = new Float64Array(n)
  let first = 0
  let firstSum = Infinity
  for (let i = 0; i < n; i++) {
    let s = 0
    for (let j = 0; j < n; j++) s += D[i * n + j]
    if (s < firstSum) {
      firstSum = s
      first = i
    }
  }
  medoids.push(first)
  for (let i = 0; i < n; i++) nearest[i] = D[i * n + first]
  let evals = n
  while (medoids.length < k) {
    let best = -1
    let bestGain = -Infinity
    for (let c = 0; c < n; c++) {
      if (medoids.includes(c)) continue
      evals++
      let gain = 0
      for (let i = 0; i < n; i++) {
        const d = D[i * n + c]
        if (d < nearest[i]) gain += nearest[i] - d
      }
      if (gain > bestGain) {
        bestGain = gain
        best = c
      }
    }
    medoids.push(best)
    for (let i = 0; i < n; i++) nearest[i] = Math.min(nearest[i], D[i * n + best])
  }
  return { medoids, evals }
}

export function runPam(p: Problem, k: number, params: PamParams, seed: number): PamResult {
  const started = performance.now()
  const { D, n } = p
  let medoids: number[]
  let evals: number
  if (params.init === 'random') {
    medoids = sampleUnique(mulberry32(seed), n, k)
    evals = 1
  } else {
    const b = buildInit(D, n, k)
    medoids = b.medoids
    evals = b.evals
  }
  let td = computeTD(D, n, medoids)
  const log: PamStep[] = [
    { step: 0, phase: params.init === 'random' ? 'ACAK' : 'BUILD', medoids: [...medoids], out: null, in: null, tdBefore: td, tdAfter: td, evalCount: evals },
  ]

  // SWAP steepest descent: uji semua pasangan (m, h), ambil penurunan TD terbesar, ulang hingga tak ada perbaikan
  const isMed = new Uint8Array(n)
  for (;;) {
    isMed.fill(0)
    medoids.forEach((m) => (isMed[m] = 1))
    let bestTd = td
    let bestPos = -1
    let bestIn = -1
    const trial = [...medoids]
    for (let pos = 0; pos < k; pos++) {
      for (let h = 0; h < n; h++) {
        if (isMed[h]) continue
        trial[pos] = h
        const t = computeTD(D, n, trial)
        evals++
        if (t < bestTd - 1e-9) {
          bestTd = t
          bestPos = pos
          bestIn = h
        }
      }
      trial[pos] = medoids[pos]
    }
    if (bestPos < 0) break
    const out = medoids[bestPos]
    medoids = [...medoids]
    medoids[bestPos] = bestIn
    log.push({ step: log.length, phase: 'SWAP', medoids: [...medoids], out, in: bestIn, tdBefore: td, tdAfter: bestTd, evalCount: evals })
    td = bestTd
  }

  const base = finishResult(p, 'PAM', medoids, evals, started, log.map((s) => s.tdAfter), log.map((s) => s.evalCount))
  return { ...base, method: 'PAM', log }
}
