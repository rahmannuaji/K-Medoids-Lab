// Uji invarian PRD: metrik jarak konsisten, panjang log = input, TD terbaik tak pernah naik
import { describe, it, expect } from 'vitest'
import { runPam } from './pam'
import { runGa, crossover } from './ga'
import { runSa } from './sa'
import { makeProblem, computeTD } from './distance'
import { wilcoxon } from './stats'
import { mulberry32 } from './rng'
import { getInstance } from '../data/instances'
import type { GaParams, Metric, SaParams } from './types'

const GA: GaParams = { N: 20, G: 15, selection: 'tournament', Kt: 3, crossover: 'one-point', Pc: 0.8, Pm: 0.1, elitism: true }
const SA: SaParams = { init: 'random', iterations: 300, L: 20, alpha: 0.92, t0Mode: 'auto', p0: 0.8, T0: 1, useTmin: false, Tmin: 0.01 }
const iris = getInstance('iris')!

describe('kesesuaian metrik jarak', () => {
  for (const metric of ['euclidean', 'manhattan', 'matching'] as Metric[]) {
    it(`PAM, GA, SA memakai matriks ${metric} yang sama`, () => {
      const p = makeProblem(iris.data, metric)
      for (const r of [runPam(p, 3, { init: 'build' }, 1), runGa(p, 3, GA, 1), runSa(p, 3, SA, 1)]) {
        expect(r.td).toBeCloseTo(computeTD(p.D, p.n, r.medoids), 6)
        expect(new Set(r.medoids).size).toBe(3)
      }
    })
  }
})

describe('sumbu-X konvergensi mengikuti input', () => {
  const p = makeProblem(iris.data, 'euclidean')
  it('GA mencatat tepat G + 1 generasi', () => {
    const r = runGa(p, 3, GA, 2)
    expect(r.log).toHaveLength(GA.G + 1)
    expect(r.trace).toHaveLength(GA.G)
    expect(r.evaluations).toBe((GA.G + 1) * GA.N)
  })
  it('SA tanpa henti dini mencatat iterasi 0..Total', () => {
    const r = runSa(p, 3, SA, 2)
    expect(r.log).toHaveLength(SA.iterations + 1)
    expect(r.log[r.log.length - 1].t).toBe(SA.iterations)
  })
  it('SA dengan Tmin boleh berhenti lebih awal', () => {
    const r = runSa(p, 3, { ...SA, useTmin: true, Tmin: 1e9 }, 2)
    expect(r.info.stoppedEarly).toBe(true)
  })
})

describe('monotonisitas TD terbaik', () => {
  const p = makeProblem(iris.data, 'euclidean')
  it('GA dan SA tidak pernah naik; PAM SWAP selalu turun', () => {
    for (const curve of [runGa(p, 3, GA, 3).curve, runSa(p, 3, SA, 3).curve, runPam(p, 3, { init: 'random' }, 3).curve]) {
      for (let i = 1; i < curve.length; i++) expect(curve[i]).toBeLessThanOrEqual(curve[i - 1] + 1e-9)
    }
  })
  it('PAM BUILD mencapai partisi iris yang masuk akal', () => {
    const r = runPam(p, 3, { init: 'build' }, 1)
    expect(r.ari!).toBeGreaterThan(0.6)
  })
})

describe('uji Wilcoxon', () => {
  it('selisih identik memberi p = 1, selisih konsisten memberi p kecil', () => {
    expect(wilcoxon([1, 2, 3], [1, 2, 3]).p).toBe(1)
    const a = Array.from({ length: 20 }, (_, i) => 10 + i)
    expect(wilcoxon(a, a.map((x) => x - 1 - (x % 3) * 0.1)).p).toBeLessThan(0.001)
  })
})

describe('crossover GA', () => {
  it('one-point, two-point, uniform selalu memberi k medoid unik dari 0..n-1', () => {
    const rng = mulberry32(7)
    for (const type of ['one-point', 'two-point', 'uniform'] as const) {
      for (const k of [2, 3, 5, 8]) {
        for (let t = 0; t < 200; t++) {
          const n = 40
          const p1 = Array.from({ length: k }, (_, i) => (i * 3 + t) % n).sort((a, b) => a - b)
          const p2 = Array.from({ length: k }, (_, i) => (i * 3 + t + 1 + (t % 3)) % n).sort((a, b) => a - b)
          const { child, src, cuts } = crossover(type, p1, p2, n, rng)
          expect(new Set(child).size).toBe(k)
          expect(child.every((g) => g >= 0 && g < n)).toBe(true)
          child.forEach((g, i) => src[i] === 1 && expect(g).toBe(p1[i]))
          child.forEach((g, i) => src[i] === 2 && expect(g).toBe(p2[i]))
          expect(cuts.length).toBe(type === 'uniform' ? 0 : type === 'one-point' || k === 2 ? 1 : 2)
        }
      }
    }
  })
})
