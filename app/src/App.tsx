// Kerangka web app: navigasi atas dengan dropdown, routing berbasis hash, breadcrumb, footer
import { useEffect, useRef, useState, type ComponentType } from 'react'
import { ChevronDown, Menu, X } from 'lucide-react'
import { StoreProvider } from './store/StoreContext'
import { ALGO_COLORS } from './lib/constants'
import HomeScene from './scenes/HomeScene'
import PamScene from './scenes/PamScene'
import GaScene from './scenes/GaScene'
import SaScene from './scenes/SaScene'
import CompareScene from './scenes/CompareScene'
import ConsistencyScene from './scenes/ConsistencyScene'
import BenchmarkScene from './scenes/BenchmarkScene'
import SensitivityScene from './scenes/SensitivityScene'
import MethodologyScene from './scenes/MethodologyScene'

interface Route {
  id: string
  label: string
  desc: string
  group?: 'Simulator' | 'Hasil Eksperimen'
  dot?: string
  Scene: ComponentType
}

const ROUTES: Route[] = [
  { id: 'beranda', label: 'Beranda', desc: '', Scene: HomeScene },
  { id: 'sim-pam', label: 'PAM (baseline)', desc: 'Inisialisasi BUILD dan pertukaran SWAP deterministik', group: 'Simulator', dot: ALGO_COLORS.PAM, Scene: PamScene },
  { id: 'sim-ga', label: 'GA-K-Medoids', desc: 'Populasi kromosom: seleksi, crossover, mutasi per generasi', group: 'Simulator', dot: ALGO_COLORS.GA, Scene: GaScene },
  { id: 'sim-sa', label: 'SA-K-Medoids', desc: 'Tetangga acak, suhu T, peluang Metropolis per iterasi', group: 'Simulator', dot: ALGO_COLORS.SA, Scene: SaScene },
  { id: 'sim-compare', label: 'Perbandingan Metode', desc: 'PAM, GA, dan SA pada data yang sama dengan anggaran setara', group: 'Simulator', Scene: CompareScene },
  { id: 'konsistensi', label: 'Uji konsistensi multi-seed', desc: 'Sebaran TD dari banyak seed dan uji Wilcoxon', group: 'Hasil Eksperimen', Scene: ConsistencyScene },
  { id: 'katalog', label: 'Katalog Instance', desc: 'Delapan dataset publik siap pakai beserta sumbernya', group: 'Hasil Eksperimen', Scene: BenchmarkScene },
  { id: 'sensitivitas', label: 'Sensitivitas parameter', desc: 'Pengaruh Pm, N, α, atau p0 terhadap kualitas solusi', group: 'Hasil Eksperimen', Scene: SensitivityScene },
  { id: 'metodologi', label: 'Metodologi', desc: '', Scene: MethodologyScene },
]

function useHashRoute(): Route {
  const read = () => ROUTES.find((r) => r.id === window.location.hash.slice(1)) ?? ROUTES[0]
  const [route, setRoute] = useState(read)
  useEffect(() => {
    const on = () => {
      setRoute(read())
      window.scrollTo({ top: 0 })
    }
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  useEffect(() => {
    document.title = route.id === 'beranda' ? 'K-Medoids Lab · PAM, GA, dan SA' : `${route.label} · K-Medoids Lab`
  }, [route])
  return route
}

export default function App() {
  return (
    <StoreProvider>
      <Shell />
    </StoreProvider>
  )
}

function Shell() {
  const route = useHashRoute()
  const [mobile, setMobile] = useState(false)
  useEffect(() => setMobile(false), [route])
  const { Scene } = route

  return (
    <div className="flex min-h-screen flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-card focus:px-3 focus:py-2">
        Lewati ke konten
      </a>
      <header className="sticky top-0 z-30 border-b border-line bg-canvas/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-page items-center justify-between gap-4 px-5">
          <a href="#beranda" className="flex items-center gap-2.5">
            <Mark />
            <span className="font-serif text-[17px] font-semibold">K-Medoids Lab</span>
          </a>
          <nav className="hidden items-center gap-1 md:flex" aria-label="Navigasi utama">
            <NavLink route={ROUTES[0]} active={route.id === 'beranda'} />
            <Dropdown group="Simulator" current={route} />
            <Dropdown group="Hasil Eksperimen" current={route} />
            <NavLink route={ROUTES[ROUTES.length - 1]} active={route.id === 'metodologi'} />
          </nav>
          <button type="button" className="grid h-10 w-10 place-items-center rounded-lg text-ink md:hidden" aria-label={mobile ? 'Tutup menu' : 'Buka menu'} aria-expanded={mobile} onClick={() => setMobile(!mobile)}>
            {mobile ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
        {mobile && (
          <nav className="max-h-[calc(100dvh-4rem)] overflow-y-auto border-t border-line bg-canvas px-4 py-3 md:hidden" aria-label="Navigasi seluler">
            <MobileLink r={ROUTES[0]} current={route} />
            {(['Simulator', 'Hasil Eksperimen'] as const).map((g) => (
              // Grup sebagai dropdown lipat; grup halaman aktif terbuka otomatis
              <details key={g} open={route.group === g} className="group border-t border-line">
                <summary className="flex min-h-[48px] cursor-pointer list-none items-center justify-between rounded-md px-3 text-[15px] font-semibold text-ink [&::-webkit-details-marker]:hidden">
                  {g}
                  <ChevronDown className="h-4 w-4 text-sub transition-transform duration-200 ease-out group-open:rotate-180" />
                </summary>
                <div className="pb-2 pl-2">
                  {ROUTES.filter((r) => r.group === g).map((r) => (
                    <MobileLink key={r.id} r={r} current={route} />
                  ))}
                </div>
              </details>
            ))}
            <div className="border-t border-line">
              <MobileLink r={ROUTES[ROUTES.length - 1]} current={route} />
            </div>
          </nav>
        )}
      </header>

      {route.group && (
        <div className="mx-auto w-full max-w-page px-5 pt-5">
          <nav aria-label="Breadcrumb" className="text-[13px] text-sub">
            <a href="#beranda" className="hover:text-ink">
              Beranda
            </a>
            <span className="mx-2 text-line2">/</span>
            <span>{route.group}</span>
            <span className="mx-2 text-line2">/</span>
            <span className="text-ink">{route.label}</span>
          </nav>
        </div>
      )}

      <main id="main" key={route.id} className="page-enter mx-auto w-full max-w-page flex-1 px-5 pb-20 pt-8">
        <Scene />
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto grid max-w-page gap-6 px-5 py-8 text-[13px] text-sub md:grid-cols-[1.4fr_1fr_1fr]">
          <div>
            <p className="font-serif text-[15px] font-semibold text-ink">K-Medoids Lab</p>
            <p className="mt-1 max-w-sm">Web app untuk mencoba dan membandingkan PAM, GA, dan SA pada K-Medoids. Semua perhitungan berjalan di browser Anda, data tidak dikirim ke mana pun.</p>
          </div>
          {(['Simulator', 'Hasil Eksperimen'] as const).map((g) => (
            <div key={g}>
              <p className="mb-1.5 font-semibold text-ink">{g}</p>
              <ul className="space-y-1">
                {ROUTES.filter((r) => r.group === g).map((r) => (
                  <li key={r.id}>
                    <a href={`#${r.id}`} className="hover:text-ink">
                      {r.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </footer>
    </div>
  )
}

function MobileLink({ r, current }: { r: Route; current: Route }) {
  const on = current.id === r.id
  return (
    <a href={`#${r.id}`} aria-current={on ? 'page' : undefined} className={`flex min-h-[44px] items-center gap-2.5 rounded-md px-3 text-[15px] ${on ? 'bg-pril font-semibold text-prid' : 'text-ink'}`}>
      {r.dot && <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: r.dot }} />}
      {r.label}
    </a>
  )
}

function NavLink({ route, active }: { route: Route; active: boolean }) {
  return (
    <a href={`#${route.id}`} aria-current={active ? 'page' : undefined} className={`rounded-md px-3 py-2 text-[14px] font-semibold transition duration-200 ease-out ${active ? 'text-prid' : 'text-sub hover:text-ink'}`}>
      {route.label}
    </a>
  )
}

// Menu dropdown ke bawah: judul + deskripsi satu baris per item; tutup saat klik luar atau Esc
function Dropdown({ group, current }: { group: 'Simulator' | 'Hasil Eksperimen'; current: Route }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const items = ROUTES.filter((r) => r.group === group)
  useEffect(() => setOpen(false), [current])
  useEffect(() => {
    if (!open) return
    const click = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false)
    const key = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', click)
    document.addEventListener('keydown', key)
    return () => {
      document.removeEventListener('mousedown', click)
      document.removeEventListener('keydown', key)
    }
  }, [open])
  const active = current.group === group
  return (
    <div ref={ref} className="relative">
      <button type="button" aria-expanded={open} aria-haspopup="true" onClick={() => setOpen(!open)} className={`inline-flex items-center gap-1 rounded-md px-3 py-2 text-[14px] font-semibold transition duration-200 ease-out ${active ? 'text-prid' : 'text-sub hover:text-ink'}`}>
        {group}
        <ChevronDown className={`h-4 w-4 transition-transform duration-200 ease-out ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div className={`absolute top-full mt-2 w-[340px] ${group === 'Hasil Eksperimen' ? 'right-0' : 'left-0'} rounded-xl border border-line bg-card p-1.5 shadow-[0_12px_32px_rgba(15,31,56,0.10)]`}>
          {items.map((r) => (
            <a key={r.id} href={`#${r.id}`} className={`flex gap-3 rounded-lg px-3 py-2.5 transition duration-150 ease-out ${current.id === r.id ? 'bg-pril' : 'hover:bg-soft'}`}>
              <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full" style={{ background: r.dot ?? '#C3D1E3' }} />
              <span>
                <span className="block text-[14px] font-semibold text-ink">{r.label}</span>
                <span className="block text-[12.5px] leading-snug text-sub">{r.desc}</span>
              </span>
            </a>
          ))}
        </div>
      )}
    </div>
  )
}

// Logo: tiga titik klaster dengan satu medoid berbentuk berlian
function Mark() {
  return (
    <svg width="26" height="26" viewBox="0 0 26 26" aria-hidden>
      <rect x="0.5" y="0.5" width="25" height="25" rx="6" fill="#1E40AF" />
      <circle cx="8" cy="9" r="2.2" fill="#E4EDFD" />
      <circle cx="18" cy="8" r="2.2" fill="#E4EDFD" />
      <circle cx="9" cy="18" r="2.2" fill="#E4EDFD" />
      <path d="M17.5 14 L21 17.5 L17.5 21 L14 17.5 Z" fill="#FBBF24" />
    </svg>
  )
}
