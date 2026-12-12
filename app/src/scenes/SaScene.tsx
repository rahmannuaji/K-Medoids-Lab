// Simulator SA-K-Medoids: suhu & pendinginan, konvergensi per iterasi, alur satu iterasi (Metropolis)
import { useMemo, useState } from 'react'
import type { SaResult } from '../algorithms/types'
import { useStore, DEFAULT_SA, SA_PRESETS } from '../store/StoreContext'
import { useSimRun } from '../lib/sim'
import { ALGO_COLORS, GOLD, fmt, fmtInt, fmtMs, gapPct, silhouetteTone } from '../lib/constants'
import DataSection from '../components/DataSection'
import { EChart, axis, baseOption } from '../components/EChart'
import { ChoiceRow, Chips, FlowLine, Kpi, KpiRow, Note, PageHead, Param, PlayerBar, Segmented, Stages, StepHead, ToggleRow, usePlayer } from '../components/ui'
import { BestMedoids, ClusterMap, EmptyResult, ParamPanel, Reading, RunHistory, Stale } from '../components/SimParts'

const C = ALGO_COLORS.SA

export default function SaScene() {
  const s = useStore()
  const { job, run, ready, stale, main, pam } = useSimRun('SA')
  const r = main as SaResult | undefined
  const p = s.sa
  const set = (x: Partial<typeof p>) => s.setSa({ ...p, ...x })
  const preset = SA_PRESETS.find((x) => JSON.stringify(x.v) === JSON.stringify(p))?.id ?? ''
  const levels = Math.ceil(p.iterations / p.L)
  const endRatio = Math.pow(p.alpha, levels - 1)

  return (
    <div className="space-y-10">
      <PageHead
        title="SA-K-Medoids"
        lead={
          <>
            Simulated Annealing hanya menyimpan satu solusi. Setiap iterasi, satu medoid ditukar dengan objek acak untuk membentuk <em>tetangga</em>. Tetangga yang lebih baik selalu diterima. Tetangga yang lebih buruk masih bisa diterima dengan peluang exp(−ΔTD / T), dan peluang itu mengecil saat suhu T turun. Di awal SA berani melompat keluar dari optimum lokal, lalu makin lama makin selektif.
          </>
        }
      >
        <FlowLine color={C} steps={['Solusi awal', 'Kalibrasi T0', 'Buat tetangga', 'Hitung ΔTD', 'Terima / tolak', 'Turunkan suhu']} />
      </PageHead>

      <DataSection />

      <div className="grid gap-6 lg:grid-cols-[340px_minmax(0,1fr)]">
        <ParamPanel
          method="SA"
          busy={job.busy}
          ready={ready}
          error={job.error}
          onRun={run}
          estimate={
            <>
              Tepat <span className="num">{fmtInt(p.iterations)}</span> iterasi = {fmtInt(p.iterations)} evaluasi TD{p.t0Mode === 'auto' ? ' (+30 untuk kalibrasi T0)' : ''}.
            </>
          }
          presets={<Segmented value={preset} onChange={(id) => s.setSa({ ...SA_PRESETS.find((x) => x.id === id)!.v })} options={SA_PRESETS.map((x) => ({ v: x.id, label: x.label }))} label="Preset SA" />}
        >
          <ChoiceRow label="Solusi awal" hint={p.init === 'random' ? 'Mulai dari k objek acak; menguji kemampuan SA keluar dari titik awal yang buruk.' : 'Mulai dari hasil BUILD PAM, lalu SA mencoba memperbaikinya.'}>
            <Segmented value={p.init} onChange={(init) => set({ init })} options={[{ v: 'random', label: 'Acak' }, { v: 'build', label: 'Hasil BUILD PAM' }]} label="Solusi awal" />
          </ChoiceRow>
          <Param label="Total iterasi" value={p.iterations} min={50} max={3000} step={50} def={DEFAULT_SA.iterations} onChange={(iterations) => set({ iterations })} format={fmtInt} hint="Sumbu-X grafik konvergensi berjalan tepat dari 0 sampai nilai ini." />
          <Param label="Langkah per level suhu (L)" value={p.L} min={5} max={100} step={5} def={DEFAULT_SA.L} onChange={(L) => set({ L })} hint={<>Suhu diturunkan setiap L iterasi, sehingga ada <span className="num">{levels}</span> level suhu.</>} />
          <Param label="Laju pendinginan (α)" value={p.alpha} min={0.75} max={0.995} step={0.005} def={DEFAULT_SA.alpha} format={(v) => fmt(v, 3)} onChange={(alpha) => set({ alpha })} hint={<>T baru = α × T lama. Di level terakhir suhu tinggal <span className="num">{fmt(endRatio * 100, 1)}%</span> dari T0. Mendekati 1 berarti pendinginan lambat dan eksploratif.</>} />
          <ChoiceRow label="Suhu awal (T0)" hint={p.t0Mode === 'auto' ? 'Dikalibrasi dari 30 tetangga acak: T0 = −rerata(ΔTD positif) / ln(p0), sehingga menyesuaikan skala data.' : 'Isi T0 sendiri. Skalanya mengikuti nilai ΔTD pada data ini.'}>
            <Segmented value={p.t0Mode} onChange={(t0Mode) => set({ t0Mode })} options={[{ v: 'auto', label: 'Otomatis (p0)' }, { v: 'manual', label: 'Manual' }]} label="Mode T0" />
          </ChoiceRow>
          {p.t0Mode === 'auto' ? (
            <Param label="Target peluang awal (p0)" value={p.p0} min={0.2} max={0.95} step={0.05} def={DEFAULT_SA.p0} format={(v) => fmt(v)} onChange={(p0) => set({ p0 })} hint="Peluang menerima langkah memburuk rata-rata di awal run. Makin besar, makin panas." />
          ) : (
            <div className="py-3.5 border-b border-line">
              <label className="label" htmlFor="t0">
                Suhu awal T0
              </label>
              <input id="t0" type="number" min={0.001} step="any" className="field num mt-2" value={p.T0} onChange={(e) => set({ T0: Math.max(0.001, Number(e.target.value) || 0.001) })} />
              {r && <p className="hint mt-1.5">Kalibrasi otomatis run terakhir memberi T0 ≈ {fmt(r.info.T0)}.</p>}
            </div>
          )}
          <ToggleRow label="Berhenti di suhu minimum (Tmin)" checked={p.useTmin} onChange={(useTmin) => set({ useTmin })} hint={p.useTmin ? 'SA berhenti lebih awal begitu suhu T turun di bawah Tmin. Isi nilai Tmin di bawah.' : 'Nonaktif: SA berjalan penuh sampai total iterasi yang diisi.'} />
          {p.useTmin && (
            <div className="pb-3.5">
              <label className="text-xs text-sub" htmlFor="tmin">
                Nilai Tmin
              </label>
              <input id="tmin" type="number" min={0} step="any" className="field num mt-1" value={p.Tmin} onChange={(e) => set({ Tmin: Math.max(0, Number(e.target.value) || 0) })} />
            </div>
          )}
        </ParamPanel>

        <section className="min-w-0 space-y-4">
          <StepHead n={3} title="Hasil dan konvergensi" desc="Keluaran SA adalah solusi terbaik (M*) yang pernah dikunjungi, yaitu susunan medoid dengan TD terkecil. TD terbaik dicatat setiap iterasi. PAM (BUILD + SWAP) dijalankan pada data yang sama sebagai pembanding." />
          <Stale show={stale} />
          {r && pam ? <SaResults r={r} pamTd={pam.td} /> : <EmptyResult busy={job.busy} />}
        </section>
      </div>

      {r && pam && !stale && <SaFlow r={r} pamTd={pam.td} />}

      <RunHistory method="SA" xName="Iterasi" />
    </div>
  )
}

function SaResults({ r, pamTd }: { r: SaResult; pamTd: number }) {
  const { dataset } = useStore()
  const [view, setView] = useState<'conv' | 'map'>('conv')
  const gap = gapPct(r.td, pamTd)
  const acc = r.log.slice(1).filter((l) => l.accepted).length / Math.max(1, r.log.length - 1)
  const conv = useMemo(() => convOption(r, pamTd, null), [r, pamTd])
  const temp = useMemo(() => tempOption(r, null), [r])
  return (
    <>
      <KpiRow>
        <Kpi label="TD terbaik" value={fmt(r.td)} sub="skor medoid terbaik, makin kecil makin baik" />
        <Kpi label="Selisih vs PAM" value={`${fmt(gap)}%`} tone={gap < -0.005 ? 'good' : gap > 0.005 ? 'bad' : undefined} sub={`PAM: ${fmt(pamTd)}`} />
        <Kpi label="Silhouette" value={fmt(r.silhouette, 3)} sub={silhouetteTone(r.silhouette)} />
        <Kpi label="ARI" value={r.ari == null ? '–' : fmt(r.ari, 3)} sub={r.ari == null ? 'butuh label asli' : 'kecocokan dengan label'} />
        <Kpi label="Suhu awal T0" value={fmt(r.info.T0)} sub={`akhir ${fmt(r.log[r.log.length - 1].T, 3)}`} />
        <Kpi label="Langkah diterima" value={`${fmt(acc * 100, 1)}%`} sub={`${fmtInt(r.log.length - 1)} iterasi, ${fmtMs(r.ms)}`} />
      </KpiRow>
      <BestMedoids medoids={r.medoids} td={r.td} data={dataset.data} color={C} />
      {r.info.stoppedEarly && <Note tone="warn">Run berhenti di iterasi {r.log.length - 1} karena suhu turun di bawah Tmin.</Note>}
      <div className="panel p-4">
        <div className="mb-3">
          <Segmented value={view} onChange={setView} options={[{ v: 'conv', label: 'Konvergensi dan suhu' }, { v: 'map', label: 'Peta klaster' }]} label="Tampilan" />
        </div>
        {view === 'conv' ? (
          <div className="grid gap-4 xl:grid-cols-2">
            <EChart option={conv} height={320} />
            <EChart option={temp} height={320} />
          </div>
        ) : (
          dataset.data && <ClusterMap data={dataset.data} assignment={r.assignment} medoids={r.medoids} />
        )}
      </div>
      <Reading
        items={[
          <>Garis terakota tebal: TD dari medoid terbaik sejauh ini. Garis tipis bergerigi: TD solusi yang sedang dipegang SA; ia sempat naik saat SA menerima langkah memburuk di suhu tinggi.</>,
          <>Grafik kanan: suhu T turun bertahap tiap L iterasi, dan persentase langkah diterima per level ikut turun. Saat rasio terima mendekati 0%, SA praktis membeku.</>,
          <>Garis putus-putus abu: TD milik PAM sebagai pembanding.</>,
        ]}
      />
    </>
  )
}

function convOption(r: SaResult, pamTd: number, active: number | null) {
  const last = r.log.length - 1
  const series: any[] = [
    { name: 'TD saat ini', type: 'line', showSymbol: false, data: r.log.map((l) => [l.t, l.tdCurrent]), lineStyle: { color: '#D9A08F', width: 1 }, itemStyle: { color: '#D9A08F' } },
    { name: 'TD terbaik', type: 'line', showSymbol: false, data: r.log.map((l) => [l.t, l.tdBest]), lineStyle: { color: C, width: 2.5 }, itemStyle: { color: C } },
    { name: 'PAM', type: 'line', showSymbol: false, data: [[0, pamTd], [r.log[last].t, pamTd]], lineStyle: { color: ALGO_COLORS.PAM, type: 'dashed', width: 1.5 }, itemStyle: { color: ALGO_COLORS.PAM } },
  ]
  if (active != null) series.push({ name: 'Iterasi aktif', type: 'scatter', symbolSize: 12, z: 10, itemStyle: { color: GOLD, borderColor: '#fff', borderWidth: 2 }, data: [[active, r.log[active].tdCurrent]] })
  return baseOption({
    legend: active != null ? { show: false } : undefined,
    xAxis: axis('Iterasi', { scale: false, min: 0, max: r.log[last].t }),
    yAxis: axis('Total Distance (TD)', { nameGap: 46 }),
    grid: { left: 64, right: 16, top: active != null ? 16 : 40, bottom: 44 },
    series,
  })
}

function tempOption(r: SaResult, active: number | null) {
  const levels = new Map<number, { end: number; acc: number; cnt: number }>()
  r.log.slice(1).forEach((l) => {
    const v = levels.get(l.level) ?? { end: l.t, acc: 0, cnt: 0 }
    v.end = l.t
    v.cnt++
    if (l.accepted) v.acc++
    levels.set(l.level, v)
  })
  const series: any[] = [
    { name: 'Suhu T', type: 'line', step: 'end', showSymbol: false, data: r.log.map((l) => [l.t, l.T]), lineStyle: { color: C, width: 2 }, itemStyle: { color: C } },
    { name: 'Diterima per level (%)', type: 'line', yAxisIndex: 1, symbolSize: 4, data: [...levels.values()].map((v) => [v.end, +((v.acc / v.cnt) * 100).toFixed(1)]), lineStyle: { color: GOLD, width: 1.5 }, itemStyle: { color: GOLD } },
  ]
  if (active != null) series.push({ name: 'Iterasi aktif', type: 'scatter', symbolSize: 12, z: 10, itemStyle: { color: GOLD, borderColor: '#fff', borderWidth: 2 }, data: [[active, r.log[active].T]] })
  return baseOption({
    legend: active != null ? { show: false } : undefined,
    xAxis: axis('Iterasi', { scale: false, min: 0, max: r.log[r.log.length - 1].t }),
    yAxis: [axis('Suhu T', { nameGap: 46, scale: false, min: 0 }), axis('Diterima (%)', { min: 0, max: 100, scale: false, splitLine: { show: false }, nameGap: 36 })],
    grid: { left: 64, right: 52, top: active != null ? 16 : 40, bottom: 44 },
    series,
  })
}

const STAGES = ['Solusi saat ini', 'Buat tetangga', 'Hitung ΔTD', 'Peluang Metropolis', 'Keputusan']

// Alur satu iterasi: dari solusi sekarang ke keputusan terima/tolak
function SaFlow({ r, pamTd }: { r: SaResult; pamTd: number }) {
  const max = r.log.length - 2
  const player = usePlayer(max, STAGES.length)
  const t = player.step + 1
  const it = r.log[t]
  const prev = r.log[t - 1]
  const stage = player.stage
  const conv = useMemo(() => convOption(r, pamTd, t), [r, pamTd, t])
  const temp = useMemo(() => tempOption(r, t), [r, t])
  const neighbor = it.before.map((m, i) => (i === it.pos ? it.in : m))
  const heat = it.T / r.info.T0

  return (
    <section>
      <StepHead title="Alur satu iterasi" desc="Bedah satu langkah SA: bagaimana tetangga dibentuk, dinilai, lalu diterima atau ditolak." />
      <div className="panel">
        <div className="border-b border-line px-5 py-4 space-y-3">
          <PlayerBar player={player} max={max} label="Iterasi" format={(v) => `t = ${v + 1}`} jump={10} />
          {r.info.samples > 0 && (
            <p className="hint">
              Kalibrasi suhu awal: rerata ΔTD positif dari {r.info.samples} tetangga acak = <span className="num">{fmt(r.info.meanDeltaPos, 3)}</span>, sehingga T0 = <span className="num">{fmt(r.info.T0, 3)}</span>.
            </p>
          )}
        </div>
        <div className="grid lg:grid-cols-[minmax(0,1fr)_auto_320px]">
          <div className="min-w-0 space-y-5 p-5">
            <Stages items={STAGES} active={stage} onPick={player.setStage} color={C} />
            <div className="min-h-[200px] space-y-4 text-[14px]">
              {stage === 0 && (
                <>
                  <p>
                    Iterasi {t}, level suhu {it.level + 1}. SA memegang satu solusi dengan TD <span className="num font-semibold">{fmt(prev.tdCurrent)}</span>. TD terbaik sejauh ini <span className="num">{fmt(prev.tdBest)}</span>.
                  </p>
                  <Chips ids={it.before} />
                </>
              )}
              {stage === 1 && (
                <>
                  <p>
                    Medoid pada posisi {it.pos + 1} (objek <span className="num">{it.out}</span>) ditukar dengan objek acak <span className="num">{it.in}</span> yang belum menjadi medoid.
                  </p>
                  <div className="space-y-2">
                    <div className="flex items-center gap-3">
                      <span className="w-20 text-xs text-sub">Sekarang</span>
                      <Chips ids={it.before} tone={(_, i) => (i === it.pos ? 'out' : 'plain')} />
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="w-20 text-xs text-sub">Tetangga</span>
                      <Chips ids={neighbor} tone={(_, i) => (i === it.pos ? 'in' : 'plain')} />
                    </div>
                  </div>
                </>
              )}
              {stage === 2 && (
                <p>
                  ΔTD = TD(tetangga) − TD(sekarang) = <span className={`num font-semibold ${it.delta <= 0 ? 'text-ok' : 'text-bad'}`}>{it.delta > 0 ? '+' : ''}{fmt(it.delta, 3)}</span>. {it.delta <= 0 ? 'Tetangga lebih baik atau sama, jadi pasti diterima.' : 'Tetangga lebih buruk; keputusannya bergantung pada suhu.'}
                </p>
              )}
              {stage === 3 && (
                <div className="space-y-2">
                  <p>
                    P(terima) = {it.delta <= 0 ? '1, karena ΔTD ≤ 0' : <>exp(−ΔTD / T) = exp(−{fmt(it.delta, 3)} / {fmt(it.T, 3)})</>} = <span className="num font-semibold">{fmt(it.p, 3)}</span>
                  </p>
                  <p className="hint">Pada suhu tinggi peluang ini besar; saat T mendekati nol, langkah memburuk hampir pasti ditolak.</p>
                </div>
              )}
              {stage === 4 && (
                <div className="space-y-3">
                  <span className={`inline-flex rounded-md px-3 py-1 text-sm font-bold tracking-wide ${it.accepted ? 'bg-okl text-ok' : 'bg-badl text-bad'}`}>{it.accepted ? 'DITERIMA' : 'DITOLAK'}</span>
                  <p>
                    {it.delta <= 0
                      ? 'Tetangga tidak lebih buruk, jadi langsung dipakai.'
                      : it.accepted
                        ? `Bilangan acak u = ${fmt(it.u, 3)} lebih kecil dari P = ${fmt(it.p, 3)}, jadi langkah memburuk ini tetap diambil. Inilah cara SA keluar dari optimum lokal.`
                        : `Bilangan acak u = ${fmt(it.u, 3)} tidak lebih kecil dari P = ${fmt(it.p, 3)}, jadi SA tetap memegang solusi lama.`}
                  </p>
                  <p className="hint">
                    TD saat ini menjadi <span className="num">{fmt(it.tdCurrent)}</span>, TD terbaik <span className="num">{fmt(it.tdBest)}</span>.
                  </p>
                </div>
              )}
            </div>
          </div>
          <Thermo heat={heat} T={it.T} />
          <div className="space-y-2 border-t border-line p-4 lg:border-l lg:border-t-0">
            <EChart option={conv} height={200} />
            <EChart option={temp} height={200} />
          </div>
        </div>
      </div>
    </section>
  )
}

// Pengukur suhu vertikal: tinggi = T/T0, warna dari oranye hangat ke biru dingin
function Thermo({ heat, T }: { heat: number; T: number }) {
  const h = Math.max(0.03, Math.min(1, heat))
  const mix = (a: number[], b: number[]) => a.map((v, i) => Math.round(b[i] + (v - b[i]) * h))
  const [rr, gg, bb] = mix([196, 98, 45], [79, 113, 148])
  return (
    <div className="flex flex-row items-center gap-3 border-t border-line px-5 py-4 lg:flex-col lg:justify-center lg:border-l lg:border-t-0 lg:px-4">
      <div className="relative h-32 w-4 overflow-hidden rounded-full bg-soft lg:h-40" aria-hidden>
        <div className="absolute bottom-0 left-0 w-full rounded-full transition-[height,background-color] duration-500 ease-out" style={{ background: `rgb(${rr},${gg},${bb})`, height: `${h * 100}%` }} />
      </div>
      <div className="text-center">
        <p className="text-[11px] text-sub">T / T0</p>
        <p className="num text-sm font-semibold">{fmt(heat * 100, 1)}%</p>
        <p className="num text-[11px] text-sub">T = {fmt(T, 3)}</p>
      </div>
    </div>
  )
}
