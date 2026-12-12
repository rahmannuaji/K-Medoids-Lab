// GA-K-Medoids: kromosom = k indeks medoid; seleksi, crossover (one-point / two-point / uniform), mutasi per gen, elitisme
import type { Crossover, GaGen, GaParams, GaPick, GaResult, GaTrace, Problem } from './types'
import { computeTD } from './distance'
import { finishResult } from './metrics'
import { mulberry32, sampleUnique, sampleExcluding, type Rng } from './rng'

const byNum = (a: number, b: number) => a - b

// Crossover posisional pada kromosom terurut. Gen dari induk lain yang menjadi duplikat
// diperbaiki: diganti gen induk lain yang belum dipakai, atau objek acak bila tidak ada.
export function crossover(type: Crossover, p1: number[], p2: number[], n: number, rng: Rng): { child: number[]; cuts: number[]; src: (1 | 2 | 0)[] } {
  const k = p1.length
  let cuts: number[] = []
  let from: (1 | 2)[]
  if (type === 'uniform') {
    from = p1.map(() => (rng() < 0.5 ? 1 : 2))
  } else {
    // titik potong c (1..k-1): gen sebelum potongan pertama dari induk 1, lalu bergantian induk 2, induk 1
    // two-point butuh k >= 3; pada k = 2 hanya ada satu titik potong sehingga sama dengan one-point
    cuts = sampleUnique(rng, k - 1, type === 'one-point' ? 1 : Math.min(2, k - 1)).map((c) => c + 1).sort(byNum)
    from = p1.map((_, i) => (cuts.filter((c) => i >= c).length % 2 === 0 ? 1 : 2))
  }
  const child = from.map((f, i) => (f === 1 ? p1[i] : p2[i]))
  const src: (1 | 2 | 0)[] = [...from]
  const spare = [...p1, ...p2]
  for (let i = 0; i < k; i++) {
    if (child.indexOf(child[i]) === i) continue
    const alt = spare.find((g) => !child.includes(g))
    child[i] = alt ?? sampleExcluding(rng, n, child)
    src[i] = 0
  }
  return { child, cuts, src }
}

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
      let cuts: number[] = []
      let src: (1 | 2 | 0)[]
      if (crossed) {
        ;({ child, cuts, src } = crossover(prm.crossover, p1, p2, n, rng))
      } else {
        const one = rng() < 0.5
        child = [...(one ? p1 : p2)]
        src = child.map(() => (one ? 1 : 2))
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
          cuts,
          src,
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
