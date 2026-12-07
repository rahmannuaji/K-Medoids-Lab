// GA-K-Medoids: kromosom = k indeks medoid; seleksi, crossover, mutasi per gen, elitisme
import type { GaGen, GaParams, GaPick, GaResult, GaTrace, Problem } from './types'
import { computeTD } from './distance'
import { finishResult } from './metrics'
import { mulberry32, sampleUnique, sampleExcluding, type Rng } from './rng'

const byNum = (a: number, b: number) => a - b

// Buat fungsi seleksi induk sesuai metode yang dipilih
function makeSelector(fit: number[], prm: GaParams, rng: Rng): () => GaPick {
  const N = fit.length
  if (prm.selection === 'tournament') {
    return () => {
      const parts = sampleUnique(rng, N, Math.min(prm.Kt, N)).map((idx) => ({ idx, td: fit[idx] }))
      const win = parts.reduce((a, b) => (b.td < a.td ? b : a))
      return { idx: win.idx, td: win.td, participants: parts, prob: null }
    }
  }
  // roulette: bobot 1/TD; rank: bobot linear (terbaik = N, terburuk = 1)
  let w: number[]
  if (prm.selection === 'roulette') {
    w = fit.map((f) => 1 / Math.max(f, 1e-12))
  } else {
    const order = fit.map((_, i) => i).sort((a, b) => fit[a] - fit[b])
    w = new Array(N)
    order.forEach((idx, r) => (w[idx] = N - r))
  }
  const total = w.reduce((a, b) => a + b, 0)
  return () => {
    let r = rng() * total
    let idx = 0
    while (idx < N - 1 && r >= w[idx]) r -= w[idx++]
    return { idx, td: fit[idx], participants: [], prob: w[idx] / total }
  }
}

export function runGa(p: Problem, k: number, prm: GaParams, seed: number): GaResult {
  const started = performance.now()
  const { D, n } = p
  const { N, G, Pc, Pm, elitism } = prm
  const rng = mulberry32(seed)

  let pop: number[][] = Array.from({ length: N }, () => sampleUnique(rng, n, k).sort(byNum))
  let fit = pop.map((ch) => computeTD(D, n, ch))
  let evals = N
  let bestTd = Infinity
  let best: number[] = []
  const log: GaGen[] = []
  const trace: GaTrace[] = []

  for (let g = 0; ; g++) {
    const order = fit.map((_, i) => i).sort((a, b) => fit[a] - fit[b])
    const top = order[0]
    if (fit[top] < bestTd) {
      bestTd = fit[top]
      best = [...pop[top]]
    }
    log.push({
      gen: g,
      evalCount: evals,
      tdBest: bestTd,
      tdGenBest: fit[top],
      tdMean: fit.reduce((a, b) => a + b, 0) / N,
      tdWorst: fit[order[N - 1]],
      best: [...best],
      top: order.slice(0, 12).map((i) => ({ medoids: pop[i], td: fit[i] })),
    })
    if (g === G) break

    const select = makeSelector(fit, prm, rng)
    const next: number[][] = []
    if (elitism) next.push([...pop[top]])
    let tr: GaTrace | null = null
    while (next.length < N) {
      const s1 = select()
      const s2 = select()
      const p1 = pop[s1.idx]
      const p2 = pop[s2.idx]
      const u = rng()
      const crossed = u < Pc
      let child: number[]
      if (crossed) {
        // Crossover gabungan: ambil k gen acak dari gabungan medoid kedua induk (tanpa duplikat)
        const pool = Array.from(new Set([...p1, ...p2]))
        child = sampleUnique(rng, pool.length, k).map((i) => pool[i]).sort(byNum)
      } else {
        child = [...(rng() < 0.5 ? p1 : p2)]
      }
      const before = [...child]
      // Mutasi per gen: tiap gen diganti objek non-medoid acak bila r < Pm
      const rs: number[] = []
      const mut: GaTrace['mut'] = []
      for (let pos = 0; pos < k; pos++) {
        const r = rng()
        rs.push(r)
        if (r < Pm) {
          const after = sampleExcluding(rng, n, child)
          mut.push({ pos, before: child[pos], after })
          child[pos] = after
        }
      }
      child.sort(byNum)
      if (!tr) {
        tr = {
          picks: [s1, s2],
          p1: [...p1],
          p2: [...p2],
          u,
          crossed,
          child: before,
          rs,
          mut,
          final: [...child],
          elite: elitism ? { medoids: [...pop[top]], td: fit[top] } : null,
        }
      }
      next.push(child)
    }
    trace.push(tr!)
    pop = next
    fit = pop.map((ch) => computeTD(D, n, ch))
    evals += N
  }

  const base = finishResult(p, 'GA', best, evals, started, log.map((l) => l.tdBest), log.map((l) => l.evalCount))
  return { ...base, method: 'GA', log, trace }
}
