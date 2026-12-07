// Web Worker: bangun matriks jarak sekali, jalankan daftar job (PAM/GA/SA), laporkan progres
/// <reference lib="webworker" />
import { makeProblem, runPam, runGa, runSa } from '../algorithms'
import type { AnyResult, GaParams, Metric, NumericData, PamParams, SaParams } from '../algorithms/types'

export interface Job {
  method: 'PAM' | 'GA' | 'SA'
  seed: number
  pam?: PamParams
  ga?: GaParams
  sa?: SaParams
}

export interface WorkerRequest {
  data: NumericData
  metric: Metric
  k: number
  jobs: Job[]
  lite?: boolean // buang log rinci (untuk multi-seed & sensitivitas)
}

export type WorkerMessage =
  | { type: 'progress'; done: number; total: number }
  | { type: 'done'; results: AnyResult[] }
  | { type: 'error'; error: string }

const post = (m: WorkerMessage) => (self as unknown as Worker).postMessage(m)

self.onmessage = (ev: MessageEvent<WorkerRequest>) => {
  const { data, metric, k, jobs, lite } = ev.data
  try {
    const p = makeProblem(data, metric)
    const results: AnyResult[] = []
    jobs.forEach((j, i) => {
      let r: AnyResult
      if (j.method === 'PAM') r = runPam(p, k, j.pam!, j.seed)
      else if (j.method === 'GA') r = runGa(p, k, j.ga!, j.seed)
      else r = runSa(p, k, j.sa!, j.seed)
      if (lite) {
        const slim = { ...r, log: [], assignment: [] } as AnyResult
        if (slim.method === 'GA') slim.trace = []
        r = slim
      }
      results.push(r)
      if (jobs.length > 1) post({ type: 'progress', done: i + 1, total: jobs.length })
    })
    post({ type: 'done', results })
  } catch (err) {
    post({ type: 'error', error: err instanceof Error ? err.message : String(err) })
  }
}
