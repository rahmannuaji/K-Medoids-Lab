// Identitas bersama: warna tiap metode, palet klaster, format angka Indonesia

import type { Method } from '../algorithms/types'
export type { Method }

export const METHODS: Method[] = ['PAM', 'GA', 'SA']

export const ALGO_COLORS: Record<Method, string> = { PAM: '#64748B', GA: '#2563EB', SA: '#B85038' }
export const ALGO_TINT: Record<Method, string> = { PAM: '#E9EDF2', GA: '#E4EDFD', SA: '#F6E3DD' }
export const ALGO_LABEL: Record<Method, string> = { PAM: 'PAM', GA: 'GA-K-Medoids', SA: 'SA-K-Medoids' }
export const GOLD = '#B8914F'
export const STEEL = '#0F766E'

export const CLUSTER_COLORS = ['#4E79A7', '#F28E2B', '#59A14F', '#E15759', '#B07AA1', '#EDC949', '#76B7B2', '#FF9DA7', '#9C755F', '#BAB0AB', '#86BCB6', '#D37295']

const nf = (d: number) => new Intl.NumberFormat('id-ID', { minimumFractionDigits: d, maximumFractionDigits: d })
const cache = new Map<number, Intl.NumberFormat>()
// Format angka gaya Indonesia (koma desimal)
export function fmt(v: number | null | undefined, d = 2): string {
  if (v == null || !Number.isFinite(v)) return '–'
  if (!cache.has(d)) cache.set(d, nf(d))
  return cache.get(d)!.format(v)
}
export const fmtInt = (v: number) => fmt(v, 0)
// Waktu dalam ms: satu desimal bila sangat cepat
export const fmtMs = (v: number) => `${v < 10 ? fmt(v, 1) : fmt(v, 0)} ms`

// Selisih persen TD metode terhadap PAM (negatif = lebih baik dari PAM)
export const gapPct = (td: number, pamTd: number) => ((td - pamTd) / pamTd) * 100

export function silhouetteTone(v: number): string {
  if (v > 0.5) return 'batas klaster tegas'
  if (v > 0.25) return 'batas cukup tegas'
  return 'klaster tumpang tindih'
}
