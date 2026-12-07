// SA-K-Medoids: satu solusi, tetangga = tukar satu medoid, penerimaan Metropolis, pendinginan geometrik
import type { Problem, SaIter, SaParams, SaResult } from './types'
import { computeTD } from './distance'
import { finishResult } from './metrics'
import { buildInit } from './pam'
import { mulberry32, sampleUnique, sampleExcluding } from './rng'

export function runSa(p: Problem, k: number, prm: SaParams, seed: number): SaResult {
  const started = performance.now()
  const { D, n } = p
  const rng = mulberry32(seed)

  let cur = prm.init === 'build' ? buildInit(D, n, k).medoids : sampleUnique(rng, n, k)
  let curTd = computeTD(D, n, cur)
  let best = [...cur]
  let bestTd = curTd
  let evals = 1

  // Kalibrasi T0 otomatis: 30 tetangga acak, T0 = -rerata(ΔTD > 0) / ln(p0)
  let T0 = prm.T0
  let meanDeltaPos = 0
  let samples = 0
  if (prm.t0Mode === 'auto') {
    const pos: number[] = []
    for (let i = 0; i < 30; i++) {
      const trial = [...cur]
      trial[Math.floor(rng() * k)] = sampleExcluding(rng, n, trial)
      const d = computeTD(D, n, trial) - curTd
      if (d > 0) pos.push(d)
    }
    evals += 30
    samples = 30
    meanDeltaPos = pos.length ? pos.reduce((a, b) => a + b, 0) / pos.length : 1e-3
    T0 = -meanDeltaPos / Math.log(prm.p0)
  }
  T0 = Math.max(T0, 1e-9)

  const log: SaIter[] = [
    { t: 0, level: 0, T: T0, tdCurrent: curTd, tdBest: bestTd, delta: 0, p: 1, u: 0, accepted: true, pos: -1, out: -1, in: -1, before: [...cur] },
  ]
  let stoppedEarly = false

  for (let t = 1; t <= prm.iterations; t++) {
    const level = Math.floor((t - 1) / prm.L)
    const T = T0 * Math.pow(prm.alpha, level)
    if (prm.useTmin && T < prm.Tmin) {
      stoppedEarly = true
      break
    }
    const pos = Math.floor(rng() * k)
    const h = sampleExcluding(rng, n, cur)
    const nb = [...cur]
    nb[pos] = h
    const nbTd = computeTD(D, n, nb)
    evals++
    const delta = nbTd - curTd
    const pr = delta <= 0 ? 1 : Math.exp(-delta / T)
    const u = rng()
    const accepted = delta <= 0 || u < pr
    const before = cur
    if (accepted) {
      cur = nb
      curTd = nbTd
      if (curTd < bestTd) {
        bestTd = curTd
        best = [...cur]
      }
    }
    log.push({ t, level, T, tdCurrent: curTd, tdBest: bestTd, delta, p: pr, u, accepted, pos, out: before[pos], in: h, before })
  }

  const base = finishResult(p, 'SA', best, evals, started, log.map((l) => l.tdBest), log.map((l) => l.t))
  return { ...base, method: 'SA', log, info: { T0, meanDeltaPos, samples, stoppedEarly } }
}
