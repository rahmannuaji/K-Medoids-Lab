// Komponen antarmuka dasar: judul langkah, kartu parameter, segmented, toggle, KPI, chip medoid, pemutar alur
import { useEffect, useState, type ReactNode } from 'react'
import { Info, Minus, Plus, Pause, Play, RotateCcw } from 'lucide-react'

// Judul halaman tanpa eyebrow: judul serif + paragraf pengantar
export function PageHead({ title, lead, children }: { title: string; lead: ReactNode; children?: ReactNode }) {
  return (
    <header className="max-w-3xl">
      <h1 className="text-[2rem] sm:text-[2.5rem]">{title}</h1>
      <div className="mt-3 text-[15.5px] text-sub leading-relaxed">{lead}</div>
      {children && <div className="mt-5">{children}</div>}
    </header>
  )
}

// Judul bagian bernomor: nomor langkah membawa informasi urutan kerja
export function StepHead({ n, title, desc, aside }: { n?: number; title: string; desc?: ReactNode; aside?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3 mb-4">
      <div className="min-w-0">
        <h2 className="text-xl flex items-baseline gap-2.5">
          {n != null && <span className="num text-sm font-medium text-sub shrink-0">Langkah {n}</span>}
          <span>{title}</span>
        </h2>
        {desc && <p className="hint mt-1 max-w-2xl">{desc}</p>}
      </div>
      {aside}
    </div>
  )
}

// Alur ringkas metode: daftar tahap yang dihubungkan panah tipis
export function FlowLine({ steps, color }: { steps: string[]; color: string }) {
  return (
    <ol className="flex flex-wrap items-center gap-x-2 gap-y-2 text-[13px]">
      {steps.map((s, i) => (
        <li key={s} className="flex items-center gap-2">
          <span className="rounded-md border border-line bg-card px-2.5 py-1 text-ink">
            <span className="num mr-1.5 text-xs" style={{ color }}>
              {i + 1}
            </span>
            {s}
          </span>
          {i < steps.length - 1 && <span className="text-line2" aria-hidden>→</span>}
        </li>
      ))}
    </ol>
  )
}

// Kartu parameter: tombol −, slider, tombol +, nilai, keterangan, pintasan nilai bawaan
export function Param(props: {
  label: string
  value: number
  min: number
  max: number
  step: number
  def: number
  onChange: (v: number) => void
  format?: (v: number) => string
  hint?: ReactNode
  disabled?: boolean
}) {
  const { label, value, min, max, step, def, onChange, format = String, hint, disabled } = props
  const clamp = (v: number) => Math.min(max, Math.max(min, +(Math.round(v / step) * step).toFixed(6)))
  const changed = Math.abs(value - def) > step / 2
  return (
    <div className={`py-3.5 border-b border-line last:border-b-0 ${disabled ? 'opacity-50 pointer-events-none' : ''}`}>
      <div className="flex items-center justify-between gap-2">
        <label className="label">{label}</label>
        <span className="flex items-center gap-2">
          <button type="button" onClick={() => onChange(def)} className={`num text-[11px] rounded px-1.5 py-0.5 transition ${changed ? 'bg-goldl text-goldd hover:bg-gold/20' : 'text-sub hover:text-ink'}`} title="Kembalikan ke nilai bawaan">
            bawaan {format(def)}
          </button>
          <span className="num text-sm font-semibold text-prid">{format(value)}</span>
        </span>
      </div>
      <div className="mt-2 flex items-center gap-2">
        <button type="button" aria-label={`Kurangi ${label}`} onClick={() => onChange(clamp(value - step))} className="grid h-7 w-7 shrink-0 place-items-center rounded-md border border-line bg-white text-sub hover:text-ink hover:border-line2">
          <Minus className="h-3.5 w-3.5" />
        </button>
        <input type="range" aria-label={label} className="w-full" min={min} max={max} step={step} value={value} onChange={(e) => onChange(clamp(Number(e.target.value)))} />
        <button type="button" aria-label={`Tambah ${label}`} onClick={() => onChange(clamp(value + step))} className="grid h-7 w-7 shrink-0 place-items-center rounded-md border border-line bg-white text-sub hover:text-ink hover:border-line2">
          <Plus className="h-3.5 w-3.5" />
        </button>
      </div>
      {hint && <p className="hint mt-1.5">{hint}</p>}
    </div>
  )
}

// Pilihan bersegmen (radio visual). Di layar HP, pilihan 3+ opsi berubah jadi dropdown native agar tidak berdesakan.
export function Segmented<T extends string | number>({ options, value, onChange, label }: { options: { v: T; label: ReactNode }[]; value: T; onChange: (v: T) => void; label?: string }) {
  const asSelect = options.length >= 3
  return (
    <>
      {asSelect && (
        <select className="field font-medium sm:hidden" aria-label={label} value={String(value)} onChange={(e) => onChange(options.find((o) => String(o.v) === e.target.value)!.v)}>
          {value === '' && <option value="">Pilih…</option>}
          {options.map((o) => (
            <option key={String(o.v)} value={String(o.v)}>
              {typeof o.label === 'string' ? o.label : String(o.v)}
            </option>
          ))}
        </select>
      )}
      <div role="radiogroup" aria-label={label} className={`rounded-lg border border-line bg-soft p-0.5 ${asSelect ? 'hidden sm:inline-flex' : 'inline-flex'}`}>
        {options.map((o) => {
          const on = o.v === value
          return (
            <button key={String(o.v)} type="button" role="radio" aria-checked={on} onClick={() => onChange(o.v)} className={`rounded-md px-3 py-1.5 text-[13px] font-semibold transition duration-200 ease-out ${on ? 'bg-card text-prid shadow-[0_1px_2px_rgba(15,31,56,0.08)]' : 'text-sub hover:text-ink'}`}>
              {o.label}
            </button>
          )
        })}
      </div>
    </>
  )
}

// Baris parameter pilihan: label + segmented + keterangan
export function ChoiceRow({ label, hint, children }: { label: string; hint?: ReactNode; children: ReactNode }) {
  return (
    <div className="py-3.5 border-b border-line last:border-b-0">
      <p className="label mb-2">{label}</p>
      {children}
      {hint && <p className="hint mt-1.5">{hint}</p>}
    </div>
  )
}

// Saklar aktif/nonaktif. Kenop diposisikan absolut dari kiri (left-0.5) supaya tidak ikut text-align tengah bawaan tombol.
export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} onClick={() => onChange(!checked)} className="group inline-flex shrink-0 items-center gap-2">
      <span className={`relative block h-6 w-11 rounded-full transition-colors duration-200 ease-out ${checked ? 'bg-pri' : 'bg-line2'}`}>
        <span className={`absolute left-0.5 top-0.5 block h-5 w-5 rounded-full bg-white shadow-sm transition-transform duration-200 ease-out ${checked ? 'translate-x-5' : 'translate-x-0'}`} />
      </span>
      <span className={`w-14 text-left text-[12px] font-semibold ${checked ? 'text-prid' : 'text-sub'}`}>{checked ? 'Aktif' : 'Nonaktif'}</span>
    </button>
  )
}

export function ToggleRow({ label, hint, checked, onChange }: { label: string; hint?: ReactNode; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-start justify-between gap-4 py-3.5 border-b border-line last:border-b-0">
      <div>
        <p className="label">{label}</p>
        {hint && <p className="hint mt-0.5">{hint}</p>}
      </div>
      <Toggle checked={checked} onChange={onChange} label={label} />
    </div>
  )
}

// Angka ringkasan hasil
export function Kpi({ label, value, sub, tone }: { label: string; value: ReactNode; sub?: ReactNode; tone?: 'good' | 'bad' }) {
  return (
    <div className="min-w-0 bg-card px-4 py-3">
      <p className="text-xs text-sub">{label}</p>
      <p className={`num mt-0.5 text-lg font-semibold ${tone === 'good' ? 'text-ok' : tone === 'bad' ? 'text-bad' : 'text-ink'}`}>{value}</p>
      {sub && <p className="text-xs text-sub leading-snug mt-0.5">{sub}</p>}
    </div>
  )
}

export function KpiRow({ children }: { children: ReactNode }) {
  return <div className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-line bg-line sm:grid-cols-3 xl:grid-cols-6">{children}</div>
}

export type ChipTone = 'out' | 'in' | 'mut' | 'p1' | 'p2' | 'best' | 'plain'
const CHIP: Record<ChipTone, string> = {
  plain: 'bg-white border-line text-ink',
  best: 'bg-pril border-pri/30 text-prid',
  p1: 'bg-pril border-pri/40 text-prid',
  p2: 'bg-steell border-steel/40 text-[#0B5953]',
  out: 'bg-badl border-bad/30 text-bad line-through decoration-1',
  in: 'bg-okl border-ok/40 text-ok',
  mut: 'bg-goldl border-gold text-goldd ring-1 ring-gold',
}

// Chip indeks medoid, mis. [12] [45] [78]
export function Chips({ ids, tone }: { ids: number[]; tone?: (id: number, pos: number) => ChipTone }) {
  return (
    <span className="inline-flex flex-wrap gap-1.5">
      {ids.map((id, i) => (
        <span key={`${id}-${i}`} className={`num rounded-md border px-1.5 py-0.5 text-xs ${CHIP[tone ? tone(id, i) : 'plain']}`}>
          {id}
        </span>
      ))}
    </span>
  )
}

export function Note({ children, tone = 'info' }: { children: ReactNode; tone?: 'info' | 'warn' }) {
  return (
    <div className={`flex gap-2.5 rounded-lg border px-3.5 py-2.5 text-[13px] leading-relaxed ${tone === 'warn' ? 'border-gold/40 bg-goldl text-ink' : 'border-line bg-soft text-ink'}`}>
      <Info className={`mt-0.5 h-4 w-4 shrink-0 ${tone === 'warn' ? 'text-goldd' : 'text-sub'}`} />
      <div>{children}</div>
    </div>
  )
}

export function Badge({ children, tone = 'plain' }: { children: ReactNode; tone?: 'plain' | 'good' | 'bad' | 'warn' | 'pri' }) {
  const c = { plain: 'bg-soft text-sub', good: 'bg-okl text-ok', bad: 'bg-badl text-bad', warn: 'bg-goldl text-goldd', pri: 'bg-pril text-prid' }[tone]
  return <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold ${c}`}>{children}</span>
}

// Tahap klikable pada panel alur proses
export function Stages({ items, active, onPick, color }: { items: string[]; active: number; onPick: (i: number) => void; color: string }) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {items.map((s, i) => (
        <div key={s} className="flex items-center gap-1.5">
          <button type="button" onClick={() => onPick(i)} className={`rounded-full border px-3 py-1 text-[13px] font-semibold transition duration-200 ease-out ${i === active ? 'text-white border-transparent' : 'border-line bg-white text-sub hover:text-ink'}`} style={i === active ? { background: color } : undefined}>
            {s}
          </button>
          {i < items.length - 1 && <span className="text-line2" aria-hidden>→</span>}
        </div>
      ))}
    </div>
  )
}

const SPEED = { Lambat: 1400, Sedang: 750, Cepat: 300 } as const
export type Speed = keyof typeof SPEED

// Pemutar otomatis: maju per tahap, lalu per langkah, berhenti di akhir
export function usePlayer(maxStep: number, stageCount: number) {
  const [step, setStep] = useState(0)
  const [stage, setStage] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState<Speed>('Sedang')
  useEffect(() => {
    setStep((s) => Math.min(s, maxStep))
  }, [maxStep])
  useEffect(() => {
    if (!playing) return
    const id = setTimeout(() => {
      if (stage < stageCount - 1) setStage(stage + 1)
      else if (step < maxStep) {
        setStep(step + 1)
        setStage(0)
      } else setPlaying(false)
    }, SPEED[speed])
    return () => clearTimeout(id)
  }, [playing, stage, step, maxStep, stageCount, speed])
  return { step, setStep: (v: number) => setStep(Math.max(0, Math.min(maxStep, v))), stage, setStage, playing, setPlaying, speed, setSpeed }
}

export function PlayerBar({ player, max, label, format, jump }: { player: ReturnType<typeof usePlayer>; max: number; label: string; format: (v: number) => string; jump?: number }) {
  const { step, setStep, playing, setPlaying, speed, setSpeed, setStage } = player
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
      <button type="button" className="btn-quiet !py-2" onClick={() => (step >= max && !playing ? (setStep(0), setStage(0), setPlaying(true)) : setPlaying(!playing))}>
        {playing ? <Pause className="h-4 w-4" /> : step >= max ? <RotateCcw className="h-4 w-4" /> : <Play className="h-4 w-4" />}
        {playing ? 'Jeda' : 'Putar alur'}
      </button>
      <div className="flex min-w-[220px] flex-1 items-center gap-3">
        <label className="text-xs text-sub shrink-0">{label}</label>
        {jump && (
          <button type="button" className="num text-xs text-sub hover:text-ink" onClick={() => setStep(step - jump)}>
            −{jump}
          </button>
        )}
        <input type="range" aria-label={label} className="w-full" min={0} max={max} value={step} onChange={(e) => (setStep(Number(e.target.value)), setStage(0))} />
        {jump && (
          <button type="button" className="num text-xs text-sub hover:text-ink" onClick={() => setStep(step + jump)}>
            +{jump}
          </button>
        )}
        <span className="num shrink-0 text-sm font-semibold text-ink">{format(step)}</span>
      </div>
      <Segmented options={(Object.keys(SPEED) as Speed[]).map((v) => ({ v, label: v }))} value={speed} onChange={setSpeed} label="Kecepatan" />
    </div>
  )
}
