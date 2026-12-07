// Jalankan job di Web Worker baru per permintaan; bisa dibatalkan (worker dihentikan)
import { useEffect, useRef, useState } from 'react'
import type { AnyResult } from '../algorithms/types'
import type { WorkerMessage, WorkerRequest } from '../worker/runner'

export function runJobs(req: WorkerRequest, onProgress?: (done: number, total: number) => void) {
  const worker = new Worker(new URL('../worker/runner.ts', import.meta.url), { type: 'module' })
  let reject: (e: Error) => void = () => {}
  const promise = new Promise<AnyResult[]>((res, rej) => {
    reject = rej
    worker.onmessage = (ev: MessageEvent<WorkerMessage>) => {
      const m = ev.data
      if (m.type === 'progress') return onProgress?.(m.done, m.total)
      worker.terminate()
      if (m.type === 'done') res(m.results)
      else rej(new Error(m.error))
    }
    worker.onerror = (e) => {
      worker.terminate()
      rej(new Error(e.message || 'Worker gagal dijalankan.'))
    }
  })
  worker.postMessage(req)
  return {
    promise,
    cancel: () => {
      worker.terminate()
      reject(new Error('Dibatalkan'))
    },
  }
}

// Hook status untuk satu tombol "Jalankan": loading, progres, error, batal
export function useJob() {
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null)
  const [error, setError] = useState<string | null>(null)
  const cancelRef = useRef<(() => void) | null>(null)
  const tokenRef = useRef(0)
  useEffect(() => () => cancelRef.current?.(), [])

  const start = async (req: WorkerRequest): Promise<AnyResult[] | null> => {
    cancelRef.current?.()
    const token = ++tokenRef.current
    setBusy(true)
    setError(null)
    setProgress(null)
    const job = runJobs(req, (done, total) => setProgress({ done, total }))
    cancelRef.current = job.cancel
    try {
      return await job.promise
    } catch (e) {
      const msg = (e as Error).message
      if (msg !== 'Dibatalkan' && token === tokenRef.current) setError(msg)
      return null
    } finally {
      if (token === tokenRef.current) {
        cancelRef.current = null
        setBusy(false)
        setProgress(null)
      }
    }
  }
  const cancel = () => cancelRef.current?.()
  return { busy, progress, error, start, cancel }
}
