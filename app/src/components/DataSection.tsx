// Langkah 1: pilih sumber data (instance literatur, simulasi, CSV) dan atur klaster; dipakai bersama semua simulator
import { useState, type ReactNode } from 'react'
import { ChevronDown, Dices, Minus, Plus } from 'lucide-react'
import { useStore, type Scale, type Source } from '../store/StoreContext'
import { listInstances } from '../data/instances'
import { SIM_PRESETS } from '../data/simulation'
import type { Metric } from '../algorithms/types'
import { Note } from './ui'
import CsvPanel from './CsvPanel'

const SOURCES: { v: Source; label: string; hint: string }[] = [
  { v: 'instance', label: 'A. Instance literatur', hint: 'Dataset publik yang sering dipakai di literatur clustering.' },
  { v: 'sim', label: 'B. Simulasi kustom', hint: 'Bangkitkan klaster Gaussian sendiri: atur jumlah objek, sebaran, dan pencilan.' },
  { v: 'csv', label: 'C. Unggah CSV', hint: 'Pakai data Anda sendiri. Kolom numerik dipakai sebagai fitur.' },
]
export const METRIC_LABEL: Record<Metric, string> = { euclidean: 'Euclidean', manhattan: 'Manhattan', matching: 'Simple Matching' }
export const SCALE_LABEL: Record<Scale, string> = { raw: 'Tanpa skala', zscore: 'Z-Score', minmax: 'Min-Max' }

let openState = true // bertahan saat berpindah antar-simulator

export default function DataSection() {
  const s = useStore()
  const [open, setOpenRaw] = useState(openState)
  const setOpen = (v: boolean) => {
    openState = v
    setOpenRaw(v)
  }
  const d = s.dataset.data

  return (
    <section className="panel">
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="flex w-full flex-wrap items-center justify-between gap-3 px-5 py-4 text-left">
        <div className="flex min-w-0 flex-wrap items-baseline gap-x-3 gap-y-1">
          <span className="num text-sm text-sub">Langkah 1</span>
          <span className="font-serif text-lg font-semibold">Pilih data dan atur klaster</span>
          {!open && d && (
            <span className="text-[13px] text-sub">
              {s.dataset.name} · {d.n} objek · {d.f} fitur · k = {s.k} · {METRIC_LABEL[s.metric]} · {SCALE_LABEL[s.scale]}
            </span>
          )}
        </div>
        <span className="inline-flex items-center gap-1 text-[13px] font-semibold text-pri">
          {open ? 'Tutup' : 'Ubah data'}
          <ChevronDown className={`h-4 w-4 transition-transform duration-300 ease-out ${open ? 'rotate-180' : ''}`} />
        </span>
      </button>

      {open && (
        <div className="border-t border-line px-5 pb-5 pt-4">
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
            <div className="min-w-0">
              <label className="label mb-1.5 block" htmlFor="source">
                Sumber data
              </label>
              <select id="source" className="field font-medium" value={s.source} onChange={(e) => s.setSource(e.target.value as Source)}>
                {SOURCES.map((o) => (
                  <option key={o.v} value={o.v}>
                    {o.label}
                  </option>
                ))}
              </select>
              <p className="hint mt-1.5">{SOURCES.find((o) => o.v === s.source)!.hint}</p>
              <div className="mt-4">{s.source === 'instance' ? <InstancePick /> : s.source === 'sim' ? <SimPick /> : <CsvSummary />}</div>
            </div>
            <ClusterSettings />
          </div>
          {s.source === 'csv' && (
            <div className="mt-6 border-t border-line pt-5">
              <CsvPanel />
            </div>
          )}
        </div>
      )}
    </section>
  )
}

function Profile({ items }: { items: [string, ReactNode][] }) {
  return (
    <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-line bg-line sm:grid-cols-4">
      {items.map(([k, v]) => (
        <div key={k} className="bg-white px-3 py-2">
          <dt className="text-[11px] text-sub">{k}</dt>
          <dd className={`text-sm font-semibold ${typeof v === 'number' ? 'num' : ''}`}>{v}</dd>
        </div>
      ))}
    </dl>
  )
}

function InstancePick() {
  const s = useStore()
  const list = listInstances()
  const m = s.dataset.meta
  return (
    <div className="space-y-3">
      <label className="label mb-1.5 block" htmlFor="instance">
        Dataset
      </label>
      <select id="instance" className="field font-medium" value={s.instanceId} onChange={(e) => s.pickInstance(e.target.value)}>
        {list.map((x) => (
          <option key={x.id} value={x.id}>
            {x.name} (n = {x.n}, f = {x.f}, k = {x.k})
          </option>
        ))}
      </select>
      {m && (
        <>
          <Profile items={[['Objek (n)', m.n], ['Fitur (f)', m.f], ['Klaster bawaan', m.k], ['Label asli', s.dataset.data?.labels ? 'Ada, ARI aktif' : 'Tidak ada']]} />
          <p className="text-[13px] text-ink">{m.description}.</p>
          <dl className="space-y-1 text-[13px]">
            <div className="flex gap-2">
              <dt className="w-20 shrink-0 text-sub">Sumber</dt>
              <dd className="text-ink">{m.source}</dd>
            </div>
            {m.benchmark && (
              <div className="flex gap-2">
                <dt className="w-20 shrink-0 text-sub">Dipakai di</dt>
                <dd className="text-ink">{m.benchmark}</dd>
              </div>
            )}
          </dl>
          <a href="#katalog" className="btn-link !text-[13px]">
            Lihat semua dataset di Katalog Instance
          </a>
        </>
      )}
    </div>
  )
}

function SimPick() {
  const { sim, setSim, dataset } = useStore()
  const set = (p: Partial<typeof sim>) => setSim({ ...sim, ...p })
  const row = (label: string, key: 'n' | 'k' | 'f' | 'sigma' | 'outlierPct', min: number, max: number, step: number, f: (v: number) => string = String) => (
    <label className="grid grid-cols-[7.5rem_1fr_3.5rem] items-center gap-3 text-[13px]">
      <span className="text-sub">{label}</span>
      <input type="range" min={min} max={max} step={step} value={sim[key]} onChange={(e) => set({ [key]: Number(e.target.value) })} />
      <span className="num text-right font-semibold">{f(sim[key])}</span>
    </label>
  )
  return (
    <div className="space-y-4">
      <div className="grid gap-2 sm:grid-cols-2">
        {SIM_PRESETS.map((p) => {
          const on = Object.entries(p.cfg).every(([k, v]) => sim[k as keyof typeof sim] === v)
          return (
            <button key={p.id} type="button" onClick={() => set(p.cfg)} className={`rounded-lg border px-3 py-2.5 text-left transition duration-200 ease-out ${on ? 'border-pri bg-pril' : 'border-line bg-white hover:border-line2'}`}>
              <span className="block text-[13px] font-semibold">{p.label}</span>
              <span className="block text-xs text-sub leading-snug">{p.desc}</span>
            </button>
          )
        })}
      </div>
      <div className="space-y-2.5 rounded-lg border border-line bg-white p-3.5">
        {row('Objek (n)', 'n', 30, 400, 10)}
        {row('Klaster asli (k)', 'k', 2, 12, 1)}
        {row('Fitur (f)', 'f', 2, 8, 1)}
        {row('Sebaran σ', 'sigma', 0.3, 2.5, 0.1, (v) => v.toFixed(1))}
        {row('Pencilan', 'outlierPct', 0, 25, 1, (v) => `${v}%`)}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-[13px]">
          <label className="inline-flex items-center gap-2">
            <input type="checkbox" checked={sim.imbalance} onChange={(e) => set({ imbalance: e.target.checked })} /> Ukuran klaster timpang
          </label>
          <label className="inline-flex items-center gap-2 text-sub">
            Seed data
            <input type="number" className="field num !w-24 !py-1" value={sim.seed} onChange={(e) => set({ seed: Number(e.target.value) || 1 })} />
          </label>
        </div>
      </div>
      {dataset.data && <p className="hint">{dataset.desc} Label asli tersedia sehingga ARI dapat dihitung.</p>}
    </div>
  )
}

function CsvSummary() {
  const { dataset, csv } = useStore()
  if (!csv) return <p className="hint">Unggah berkas di panel bawah, atau klik «Coba dengan contoh ini» untuk mencoba alurnya.</p>
  const d = dataset.data
  return (
    <div className="space-y-3">
      {d && <Profile items={[['Objek (n)', d.n], ['Fitur (f)', d.f], ['Berkas', <span className="font-sans text-xs" key="f">{csv.table.fileName}</span>], ['Label asli', d.labels ? 'Ada, ARI aktif' : 'Tidak ada']]} />}
      {dataset.note && <Note>{dataset.note}</Note>}
      {dataset.error && <Note tone="warn">{dataset.error}</Note>}
    </div>
  )
}

function ClusterSettings() {
  const s = useStore()
  const metricWarn = s.source === 'instance' && s.dataset.meta?.metric && s.dataset.meta.metric !== s.metric
  return (
    <div className="min-w-0">
      <p className="label mb-3">Pengaturan klaster dan jarak</p>
      <div className="grid grid-cols-2 gap-x-4 gap-y-4">
        <div>
          <p className="text-xs text-sub mb-1.5">Jumlah klaster (k)</p>
          <div className="flex items-center gap-1.5">
            <button type="button" aria-label="Kurangi k" onClick={() => s.setK(s.k - 1)} className="grid h-9 w-9 place-items-center rounded-lg border border-line bg-white text-sub hover:text-ink">
              <Minus className="h-4 w-4" />
            </button>
            <input type="number" aria-label="Jumlah klaster" className="field num !w-16 text-center" min={2} max={s.kMax} value={s.k} onChange={(e) => s.setK(Number(e.target.value))} />
            <button type="button" aria-label="Tambah k" onClick={() => s.setK(s.k + 1)} className="grid h-9 w-9 place-items-center rounded-lg border border-line bg-white text-sub hover:text-ink">
              <Plus className="h-4 w-4" />
            </button>
          </div>
          <p className="mt-1 text-[11px] text-sub">rentang 2 sampai {s.kMax}</p>
        </div>
        <div>
          <label className="text-xs text-sub mb-1.5 block" htmlFor="metric">
            Metrik jarak
          </label>
          <select id="metric" className="field" value={s.metric} onChange={(e) => s.setMetric(e.target.value as Metric)}>
            {(Object.keys(METRIC_LABEL) as Metric[]).map((m) => (
              <option key={m} value={m}>
                {METRIC_LABEL[m]}
              </option>
            ))}
          </select>
          <p className="mt-1 text-[11px] text-sub">berlaku untuk PAM, GA, dan SA</p>
        </div>
        <div>
          <label className="text-xs text-sub mb-1.5 block" htmlFor="scale">
            Standardisasi fitur
          </label>
          <select id="scale" className="field" value={s.scale} onChange={(e) => s.setScale(e.target.value as Scale)}>
            {(Object.keys(SCALE_LABEL) as Scale[]).map((m) => (
              <option key={m} value={m}>
                {SCALE_LABEL[m]}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="text-xs text-sub mb-1.5 block" htmlFor="seed">
            Seed acak
          </label>
          <div className="flex gap-1.5">
            <input id="seed" type="number" className="field num" value={s.seed} onChange={(e) => s.setSeed(Number(e.target.value) || 1)} />
            <button type="button" aria-label="Seed acak baru" title="Seed acak baru" onClick={() => s.setSeed(1 + Math.floor(Math.random() * 99999))} className="grid h-9 w-10 shrink-0 place-items-center rounded-lg border border-line bg-white text-sub hover:text-ink">
              <Dices className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
      {metricWarn && (
        <div className="mt-4">
          <Note tone="warn">Data ini berisi atribut kategorik; jarak {METRIC_LABEL[s.dataset.meta!.metric!]} lebih tepat.</Note>
        </div>
      )}
      <p className="hint mt-4">
        Ketiga metode memakai satu matriks jarak yang sama, sehingga Total Distance (TD) mereka dapat dibandingkan langsung. Seed yang sama menghasilkan run yang sama persis.
      </p>
    </div>
  )
}
