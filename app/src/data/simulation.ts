// Generator data simulasi: klaster Gaussian sintetik + pencilan, untuk skenario rawan optimum lokal
import type { NumericData } from '../algorithms/types'
import { mulberry32 } from '../algorithms/rng'

export interface SimConfig {
  n: number // total objek
  k: number // jumlah klaster sebenarnya
  f: number // dimensi fitur
  sigma: number // simpangan baku tiap klaster
  outlierPct: number // persentase pencilan (0..25)
  imbalance: boolean // ukuran klaster timpang
  seed: number
}

export const SIM_PRESETS: { id: string; label: string; desc: string; cfg: Omit<SimConfig, 'seed'> }[] = [
  { id: 'terpisah', label: 'Terpisah jelas', desc: 'Klaster rapat dan berjauhan. Ketiga metode biasanya sama baik.', cfg: { n: 150, k: 5, f: 2, sigma: 0.6, outlierPct: 0, imbalance: false } },
  { id: 'banyak', label: 'Banyak klaster', desc: 'k = 10 membuat ruang pencarian besar; PAM mulai rawan berhenti di optimum lokal.', cfg: { n: 240, k: 10, f: 2, sigma: 0.9, outlierPct: 0, imbalance: false } },
  { id: 'tumpang', label: 'Tumpang tindih', desc: 'Sebaran lebar dan 5% pencilan; batas klaster kabur.', cfg: { n: 200, k: 6, f: 2, sigma: 1.6, outlierPct: 5, imbalance: false } },
  { id: 'pencilan', label: 'Ekstrem pencilan', desc: 'Ukuran klaster timpang dan 15% pencilan jauh.', cfg: { n: 180, k: 5, f: 2, sigma: 0.8, outlierPct: 15, imbalance: true } },
]

// Normal baku via Box-Muller pada RNG ber-seed
function gauss(rng: () => number): number {
  return Math.sqrt(-2 * Math.log(Math.max(rng(), 1e-12))) * Math.cos(2 * Math.PI * rng())
}

export function generateSimulation(cfg: SimConfig): NumericData {
  const rng = mulberry32(cfg.seed)
  const { n, k, f, sigma } = cfg
  const data = new Float64Array(n * f)
  const labels: number[] = new Array(n)
  const centers = Array.from({ length: k }, () => Array.from({ length: f }, () => (rng() - 0.5) * 20))
  // bobot ukuran klaster: seragam atau geometrik (timpang)
  const w = Array.from({ length: k }, (_, c) => (cfg.imbalance ? Math.pow(0.6, c) : 1))
  const wSum = w.reduce((a, b) => a + b, 0)
  const nOut = Math.round((n * cfg.outlierPct) / 100)
  for (let i = 0; i < n - nOut; i++) {
    let r = rng() * wSum
    let c = 0
    while (c < k - 1 && r >= w[c]) r -= w[c++]
    labels[i] = c
    for (let j = 0; j < f; j++) data[i * f + j] = centers[c][j] + gauss(rng) * sigma
  }
  // pencilan: titik jauh di luar area klaster, diberi label tersendiri
  for (let i = n - nOut; i < n; i++) {
    labels[i] = k
    for (let j = 0; j < f; j++) data[i * f + j] = (rng() < 0.5 ? -1 : 1) * (14 + rng() * 16)
  }
  return { n, f, data, labels }
}
