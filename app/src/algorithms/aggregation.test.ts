// Klaim inti pada instance sulit (Aggregation): GA/SA berjalan valid dan tidak jauh lebih buruk dari PAM
import { describe, it, expect } from 'vitest'
import { runPam } from './pam'
import { runGa } from './ga'
import { runSa } from './sa'
import { makeProblem } from './distance'
import { getInstance } from '../data/instances'

describe('GA/SA vs PAM pada Aggregation', () => {
  const p = makeProblem(getInstance('aggregation')!.data, 'euclidean')
  const k = 7
  const pam = runPam(p, k, { init: 'build' }, 1)

  it('PAM valid', () => {
    expect(pam.medoids).toHaveLength(k)
    expect(pam.ari!).toBeGreaterThan(0.5)
  })

  it('GA dan SA mendekati PAM', () => {
    const ga = runGa(p, k, { N: 40, G: 60, selection: 'tournament', Kt: 3, crossover: 'one-point', Pc: 0.8, Pm: 0.1, elitism: true }, 1)
    const sa = runSa(p, k, { init: 'random', iterations: 2500, L: 25, alpha: 0.95, t0Mode: 'auto', p0: 0.8, T0: 1, useTmin: false, Tmin: 0.01 }, 1)
    expect(ga.td).toBeLessThan(pam.td * 1.25)
    expect(sa.td).toBeLessThan(pam.td * 1.25)
  })
})
