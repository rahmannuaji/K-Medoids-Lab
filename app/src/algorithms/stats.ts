// Statistik ringkas untuk uji multi-seed: kuantil dan uji Wilcoxon signed-rank (aproksimasi normal)

export function quantile(xs: number[], q: number): number {
  if (xs.length === 0) return NaN
  const s = [...xs].sort((a, b) => a - b)
  const pos = (s.length - 1) * q
  const lo = Math.floor(pos)
  const hi = Math.ceil(pos)
  return s[lo] + (s[hi] - s[lo]) * (pos - lo)
}

export function mean(xs: number[]): number {
  return xs.reduce((a, b) => a + b, 0) / xs.length
}

export function sd(xs: number[]): number {
  if (xs.length < 2) return 0
  const m = mean(xs)
  return Math.sqrt(xs.reduce((a, b) => a + (b - m) ** 2, 0) / (xs.length - 1))
}

// CDF normal baku (Abramowitz-Stegun 7.1.26 via erf)
function phi(z: number): number {
  const t = 1 / (1 + 0.3275911 * Math.abs(z) / Math.SQRT2)
  const y = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-(z * z) / 2)
  return z >= 0 ? (1 + y) / 2 : (1 - y) / 2
}

// Wilcoxon signed-rank dua sisi untuk sampel berpasangan a vs b (selisih nol dibuang, rank seri dirata-rata)
export function wilcoxon(a: number[], b: number[]): { n: number; W: number; z: number; p: number } {
  const d = a.map((x, i) => x - b[i]).filter((v) => Math.abs(v) > 1e-9)
  const n = d.length
  if (n === 0) return { n: 0, W: 0, z: 0, p: 1 }
  const idx = d.map((_, i) => i).sort((i, j) => Math.abs(d[i]) - Math.abs(d[j]))
  const rank = new Array<number>(n)
  let tieAdj = 0
  for (let i = 0; i < n; ) {
    let j = i
    while (j + 1 < n && Math.abs(Math.abs(d[idx[j + 1]]) - Math.abs(d[idx[i]])) < 1e-9) j++
    const r = (i + j + 2) / 2
    for (let m = i; m <= j; m++) rank[idx[m]] = r
    const t = j - i + 1
    tieAdj += t * t * t - t
    i = j + 1
  }
  const W = d.reduce((s, v, i) => s + (v > 0 ? rank[i] : 0), 0)
  const mu = (n * (n + 1)) / 4
  const v = (n * (n + 1) * (2 * n + 1)) / 24 - tieAdj / 48
  if (v <= 0) return { n, W, z: 0, p: 1 }
  const z = (W - mu - Math.sign(W - mu) * 0.5) / Math.sqrt(v)
  return { n, W, z, p: Math.min(1, 2 * (1 - phi(Math.abs(z)))) }
}
