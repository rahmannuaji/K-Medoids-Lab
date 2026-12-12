// Simulator GA-K-Medoids: parameter populasi, konvergensi per generasi, alur satu generasi
import { useMemo, useState } from 'react'
import type { Crossover, GaResult, Selection } from '../algorithms/types'
import { useStore, DEFAULT_GA, GA_PRESETS } from '../store/StoreContext'
import { useSimRun, XO_LABEL } from '../lib/sim'
import { ALGO_COLORS, GOLD, fmt, fmtInt, fmtMs, gapPct, silhouetteTone } from '../lib/constants'
import DataSection from '../components/DataSection'
import { EChart, axis, baseOption } from '../components/EChart'
import { ChoiceRow, Chips, FlowLine, Kpi, KpiRow, PageHead, Param, PlayerBar, Segmented, Stages, StepHead, ToggleRow, usePlayer, type ChipTone } from '../components/ui'
import { BestMedoids, ClusterMap, EmptyResult, ParamPanel, Reading, RunHistory, Stale } from '../components/SimParts'

const C = ALGO_COLORS.GA

const XO_HINT: Record<Crossover, string> = {
  'one-point': 'Potong kromosom di satu titik acak: gen sebelum potongan dari induk 1, sisanya dari induk 2.',
  'two-point': 'Potong di dua titik acak: bagian tengah diambil dari induk 2, kedua ujung dari induk 1.',
  uniform: 'Setiap gen dipilih acak dari induk 1 atau induk 2 dengan peluang 50:50.',
}

export default function GaScene() {
  const s = useStore()
  const { job, run, ready, stale, main, pam } = useSimRun('GA')
  const r = main as GaResult | undefined
  const g = s.ga
  const set = (p: Partial<typeof g>) => s.setGa({ ...g, ...p })
  const preset = GA_PRESETS.find((p) => JSON.stringify(p.v) === JSON.stringify(g))?.id ?? ''

  return (
    <div className="space-y-10">
      <PageHead
        title="GA-K-Medoids"
        lead={
          <>
            Genetic Algorithm menyimpan banyak calon solusi sekaligus. Satu <em>kromosom</em> berisi {s.k} indeks objek yang menjadi medoid, dan kualitasnya diukur dengan Total Distance (TD). Setiap generasi, kromosom yang baik dipilih menjadi induk, disilangkan, lalu dimutasi. Karena populasinya beragam, GA bisa menjelajah beberapa wilayah ruang solusi sekaligus dan tidak bergantung pada satu titik awal seperti PAM.
          </>
        }
      >
        <FlowLine color={C} steps={['Populasi acak', 'Hitung TD', 'Seleksi induk', 'Crossover', 'Mutasi', 'Elitisme', 'Generasi baru']} />
      </PageHead>

      <DataSection />

      <div className="grid gap-6 lg:grid-cols-[340px_minmax(0,1fr)]">
        <ParamPanel
          method="GA"
          busy={job.busy}
          ready={ready}
          error={job.error}
          onRun={run}
          estimate={
            <>
              Tepat (G + 1) × N = <span className="num">{fmtInt((g.G + 1) * g.N)}</span> evaluasi TD.
            </>
          }
          presets={
            <div className="flex flex-wrap items-center gap-2">
              <Segmented value={preset} onChange={(id) => s.setGa({ ...GA_PRESETS.find((p) => p.id === id)!.v })} options={GA_PRESETS.map((p) => ({ v: p.id, label: p.label }))} label="Preset GA" />
            </div>
          }
        >
          <Param label="Ukuran populasi (N)" value={g.N} min={10} max={100} step={2} def={DEFAULT_GA.N} onChange={(N) => set({ N })} hint="Banyak kromosom tiap generasi. Lebih besar berarti eksplorasi lebih luas, tetapi lebih lama." />
          <Param label="Jumlah generasi (G)" value={g.G} min={5} max={200} step={5} def={DEFAULT_GA.G} onChange={(G) => set({ G })} hint="Sumbu-X grafik konvergensi berjalan tepat dari 0 sampai G." />
          <ChoiceRow label="Seleksi induk" hint={g.selection === 'tournament' ? 'Ambil Kt kromosom acak, yang TD-nya terkecil menang menjadi induk.' : g.selection === 'roulette' ? 'Peluang terpilih sebanding 1/TD: makin kecil TD, makin besar peluangnya.' : 'Peluang terpilih sebanding peringkat, sehingga tidak didominasi satu kromosom.'}>
            <Segmented<Selection> value={g.selection} onChange={(selection) => set({ selection })} options={[{ v: 'tournament', label: 'Turnamen' }, { v: 'roulette', label: 'Roulette' }, { v: 'rank', label: 'Rank' }]} label="Seleksi induk" />
          </ChoiceRow>
          {g.selection === 'tournament' && (
            <ChoiceRow label="Ukuran turnamen (Kt)" hint="Kt besar membuat tekanan seleksi lebih kuat: induk hampir selalu kromosom terbaik.">
              <Segmented value={g.Kt} onChange={(Kt) => set({ Kt })} options={[2, 3, 5, 7].map((v) => ({ v, label: <span className="num">{v}</span> }))} label="Ukuran turnamen" />
            </ChoiceRow>
          )}
          <ChoiceRow label="Jenis crossover" hint={XO_HINT[g.crossover]}>
            <Segmented<Crossover> value={g.crossover} onChange={(crossover) => set({ crossover })} options={(Object.keys(XO_LABEL) as Crossover[]).map((v) => ({ v, label: XO_LABEL[v] }))} label="Jenis crossover" />
          </ChoiceRow>
          <Param label="Peluang crossover (Pc)" value={g.Pc} min={0} max={1} step={0.05} def={DEFAULT_GA.Pc} format={(v) => fmt(v)} onChange={(Pc) => set({ Pc })} hint="Seberapa sering dua induk digabung menjadi anak. Bila tidak terjadi, anak menyalin salah satu induk." />
          <Param label="Peluang mutasi (Pm)" value={g.Pm} min={0.01} max={0.5} step={0.01} def={DEFAULT_GA.Pm} format={(v) => fmt(v)} onChange={(Pm) => set({ Pm })} hint="Peluang tiap gen diganti objek acak. Kecil: pencarian halus di sekitar solusi baik. Besar: lompatan jauh, kurva TD terbaik lebih bergerigi." />
          <ToggleRow label="Elitisme" checked={g.elitism} onChange={(elitism) => set({ elitism })} hint={g.elitism ? 'Kromosom terbaik disalin utuh ke generasi berikutnya, jadi solusi terbaik tidak pernah hilang dari populasi.' : 'Nonaktif: semua kursi diisi anak baru, sehingga kromosom terbaik bisa hilang dari populasi. Medoid terbaik sepanjang run tetap dicatat.'} />
        </ParamPanel>

        <section className="min-w-0 space-y-4">
          <StepHead n={3} title="Hasil dan konvergensi" desc="Keluaran GA adalah kromosom terbaik sepanjang run, yaitu susunan medoid dengan TD terkecil. Semua angka di bawah dihitung dari susunan itu. PAM (BUILD + SWAP) dijalankan pada data yang sama sebagai pembanding." />
          <Stale show={stale} />
          {r && pam ? <GaResults r={r} pamTd={pam.td} /> : <EmptyResult busy={job.busy} />}
        </section>
      </div>

      {r && pam && !stale && <GaFlow r={r} pamTd={pam.td} />}

      <RunHistory method="GA" xName="Generasi" />
    </div>
  )
}

function GaResults({ r, pamTd }: { r: GaResult; pamTd: number }) {
  const { dataset } = useStore()
  const [view, setView] = useState<'conv' | 'map'>('conv')
  const [xMode, setXMode] = useState<'gen' | 'eval'>('gen')
  const gap = gapPct(r.td, pamTd)
  const option = useMemo(() => convOption(r, pamTd, xMode, null), [r, pamTd, xMode])
  return (
    <>
      <KpiRow>
        <Kpi label="TD terbaik" value={fmt(r.td)} sub="skor medoid terbaik, makin kecil makin baik" />
        <Kpi label="Selisih vs PAM" value={`${fmt(gap)}%`} tone={gap < -0.005 ? 'good' : gap > 0.005 ? 'bad' : undefined} sub={`PAM: ${fmt(pamTd)}`} />
        <Kpi label="Silhouette" value={fmt(r.silhouette, 3)} sub={silhouetteTone(r.silhouette)} />
        <Kpi label="ARI" value={r.ari == null ? '–' : fmt(r.ari, 3)} sub={r.ari == null ? 'butuh label asli' : 'kecocokan dengan label'} />
        <Kpi label="Evaluasi TD" value={fmtInt(r.evaluations)} sub={`${r.log.length - 1} generasi`} />
        <Kpi label="Waktu" value={fmtMs(r.ms)} sub="di Web Worker" />
      </KpiRow>
      <BestMedoids medoids={r.medoids} td={r.td} data={dataset.data} color={C} />
      <div className="panel p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <Segmented value={view} onChange={setView} options={[{ v: 'conv', label: 'Konvergensi' }, { v: 'map', label: 'Peta klaster' }]} label="Tampilan" />
          {view === 'conv' && <Segmented value={xMode} onChange={setXMode} options={[{ v: 'gen', label: 'Sumbu-X: generasi' }, { v: 'eval', label: 'Evaluasi TD' }]} label="Sumbu-X" />}
        </div>
        {view === 'conv' ? <EChart option={option} height={340} /> : dataset.data && <ClusterMap data={dataset.data} assignment={r.assignment} medoids={r.medoids} />}
      </div>
      <Reading
        items={[
          <>Garis biru tebal: TD dari medoid terbaik sejauh ini. Selalu turun atau datar, tidak pernah naik.</>,
          <>Garis emas: rata-rata TD populasi. Jarak lebar ke garis biru berarti populasi masih beragam (eksplorasi); bila menyatu, populasi sudah seragam (konvergen).</>,
          <>Garis putus-putus abu: TD milik PAM. Garis biru di bawahnya berarti GA menemukan medoid yang lebih baik. Klik «Terburuk» pada legenda untuk menampilkan TD kromosom terburuk tiap generasi.</>,
        ]}
      />
    </>
  )
}

// Opsi grafik konvergensi GA; `active` = generasi yang sedang dibedah (titik emas)
function convOption(r: GaResult, pamTd: number, xMode: 'gen' | 'eval', active: number | null) {
  const x = (i: number) => (xMode === 'gen' ? i : r.log[i].evalCount)
  const line = (name: string, key: 'tdBest' | 'tdMean' | 'tdWorst', color: string, width: number) => ({
    name,
    type: 'line',
    showSymbol: false,
    data: r.log.map((l, i) => [x(i), l[key]]),
    lineStyle: { color, width },
    itemStyle: { color },
  })
  const last = r.log.length - 1
  const series: any[] = [
    line('TD terbaik', 'tdBest', C, 2.5),
    line('Rata-rata populasi', 'tdMean', GOLD, 1.5),
    line('Terburuk', 'tdWorst', '#94A3B8', 1),
    { name: 'PAM', type: 'line', showSymbol: false, data: [[x(0), pamTd], [x(last), pamTd]], lineStyle: { color: ALGO_COLORS.PAM, type: 'dashed', width: 1.5 }, itemStyle: { color: ALGO_COLORS.PAM } },
  ]
  if (active != null) series.push({ name: 'Generasi aktif', type: 'scatter', symbolSize: 12, z: 10, itemStyle: { color: GOLD, borderColor: '#fff', borderWidth: 2 }, data: [[x(active), r.log[active].tdBest]] })
  const mini = active != null
  return baseOption({
    legend: mini ? { show: false } : { top: 0, left: 0, selected: { Terburuk: false }, itemWidth: 14, itemHeight: 8, textStyle: { color: '#51627B', fontSize: 12 } },
    xAxis: axis(xMode === 'gen' ? 'Generasi' : 'Jumlah evaluasi TD', { scale: false, min: 0, max: x(last) }),
    yAxis: axis('Total Distance (TD)', { nameGap: 46 }),
    grid: { left: 64, right: 20, top: mini ? 16 : 40, bottom: 44 },
    series: mini ? series.filter((s) => s.name !== 'Terburuk') : series,
  })
}

const STAGES = ['Seleksi', 'Crossover', 'Mutasi', 'Elitisme & populasi baru']

// Alur satu generasi: dari populasi lama ke populasi baru
function GaFlow({ r, pamTd }: { r: GaResult; pamTd: number }) {
  const { ga } = useStore()
  const max = r.trace.length - 1
  const player = usePlayer(max, STAGES.length + 2)
  const g = player.step
  const tr = r.trace[g]
  const stage = player.stage
  const names = [`G${g}`, ...STAGES, `G${g + 1}`]
  const chartGen = stage === names.length - 1 ? g + 1 : g
  const option = useMemo(() => convOption(r, pamTd, 'gen', chartGen), [r, pamTd, chartGen])
  const fromParent = (_: number, i: number): ChipTone => (tr.src[i] === 1 ? 'p1' : tr.src[i] === 2 ? 'p2' : 'mut')
  const xoText = !tr.crossed
    ? 'crossover tidak terjadi: anak menyalin salah satu induk.'
    : ga.crossover === 'uniform'
      ? 'crossover uniform terjadi: tiap gen anak diambil acak dari induk 1 atau induk 2.'
      : `crossover ${XO_LABEL[ga.crossover].toLowerCase()} terjadi dengan titik potong setelah gen ke-${tr.cuts.join(' dan ke-')}.`
  const repaired = tr.src.filter((x) => x === 0).length

  return (
    <section>
      <StepHead title="Alur satu generasi" desc="Bedah cara populasi lama berubah menjadi populasi baru. Contoh operator di bawah diambil dari anak pertama yang dibentuk pada transisi ini." />
      <div className="panel">
        <div className="border-b border-line px-5 py-4">
          <PlayerBar player={player} max={max} label="Transisi" format={(v) => `G${v} → G${v + 1}`} />
        </div>
        <div className="grid lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="min-w-0 space-y-5 p-5">
            <Stages items={names} active={stage} onPick={player.setStage} color={C} />
            <div className="min-h-[230px]">
              {stage === 0 && <Population title={`Populasi generasi ${g}`} gen={r.log[g]} N={ga.N} elite={false} />}
              {stage === 1 && (
                <div className="space-y-4">
                  <Explain>Dua induk dipilih dari populasi G{g}. {tr.picks[0].participants.length ? `Pada turnamen, ${tr.picks[0].participants.length} kromosom diambil acak dan yang TD-nya terkecil menang.` : 'Peluang terpilih tiap kromosom bergantung pada TD-nya.'}</Explain>
                  {tr.picks.map((pk, i) => (
                    <div key={i}>
                      <p className="label mb-1.5">Induk {i + 1}</p>
                      {pk.participants.length ? (
                        <ul className="space-y-1">
                          {pk.participants.map((pp) => (
                            <li key={pp.idx} className={`flex items-center gap-3 rounded-md px-2 py-1 text-[13px] ${pp.idx === pk.idx ? 'bg-pril' : ''}`}>
                              <span className="num w-12 text-sub">#{pp.idx + 1}</span>
                              <span className="num flex-1">TD {fmt(pp.td)}</span>
                              {pp.idx === pk.idx && <span className="text-xs font-semibold text-prid">menang</span>}
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-[13px]">
                          Terpilih kromosom <span className="num">#{pk.idx + 1}</span> (TD {fmt(pk.td)}) dengan peluang <span className="num">{fmt((pk.prob ?? 0) * 100, 2)}%</span>
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
              {stage === 2 && (
                <div className="space-y-4">
                  <Explain>
                    Nilai acak <span className="num">u = {fmt(tr.u, 3)}</span> {tr.crossed ? '<' : '≥'} Pc = <span className="num">{fmt(ga.Pc)}</span>, maka {xoText} Biru berasal dari induk 1, hijau dari induk 2.{repaired > 0 && ` ${repaired} gen kembar (amber) diganti gen lain agar tidak ada medoid ganda.`}
                  </Explain>
                  <Row label="Induk 1">
                    <Chips ids={tr.p1} tone={() => 'p1'} />
                  </Row>
                  <Row label="Induk 2">
                    <Chips ids={tr.p2} tone={() => 'p2'} />
                  </Row>
                  <Row label="Anak">
                    <Chips ids={tr.child} tone={fromParent} />
                  </Row>
                </div>
              )}
              {stage === 3 && (
                <div className="space-y-4">
                  <Explain>
                    Tiap gen mendapat nilai acak r. Bila <span className="num">r &lt; Pm = {fmt(ga.Pm)}</span>, gen itu diganti objek lain yang belum menjadi medoid. {tr.mut.length ? `${tr.mut.length} gen termutasi pada anak ini.` : 'Tidak ada gen yang termutasi pada anak ini.'}
                  </Explain>
                  <Row label="Sebelum">
                    <Chips ids={tr.child} />
                  </Row>
                  <Row label="Nilai r">
                    <span className="inline-flex flex-wrap gap-1.5">
                      {tr.rs.map((v, i) => (
                        <span key={i} className={`num rounded px-1.5 py-0.5 text-xs ${v < ga.Pm ? 'bg-goldl text-goldd font-semibold' : 'text-sub'}`}>
                          {fmt(v, 2)}
                        </span>
                      ))}
                    </span>
                  </Row>
                  <Row label="Sesudah">
                    <Chips ids={tr.final} tone={(id) => (tr.mut.some((m) => m.after === id) ? 'mut' : 'plain')} />
                  </Row>
                </div>
              )}
              {stage === 4 && (
                <div className="space-y-4">
                  <Explain>{tr.elite ? `Elitisme menyalin kromosom terbaik G${g} (TD ${fmt(tr.elite.td)}) tanpa perubahan. Sisa ${ga.N - 1} kursi diisi anak hasil seleksi, crossover, dan mutasi.` : `Elitisme nonaktif: seluruh ${ga.N} kursi diisi anak baru, sehingga solusi terbaik bisa hilang dari populasi.`}</Explain>
                  {tr.elite && (
                    <Row label="Elit">
                      <Chips ids={tr.elite.medoids} tone={() => 'best'} />
                    </Row>
                  )}
                  <Population title={`Populasi baru generasi ${g + 1}`} gen={r.log[g + 1]} N={ga.N} elite={!!tr.elite} />
                </div>
              )}
              {stage === 5 && <GenSummary r={r} g={g} />}
            </div>
          </div>
          <div className="border-t border-line p-4 lg:border-l lg:border-t-0">
            <p className="label mb-1">Posisi pada kurva</p>
            <p className="hint mb-2">Titik emas menandai generasi yang sedang dibedah.</p>
            <EChart option={option} height={250} />
            <GenSummary r={r} g={g} compact />
          </div>
        </div>
      </div>
    </section>
  )
}

function Explain({ children }: { children: React.ReactNode }) {
  return <p className="max-w-2xl text-[14px] leading-relaxed text-ink">{children}</p>
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[5.5rem_1fr] items-center gap-3">
      <span className="text-xs text-sub">{label}</span>
      <div>{children}</div>
    </div>
  )
}

function Population({ title, gen, N, elite }: { title: string; gen: GaResult['log'][number]; N: number; elite: boolean }) {
  const best = gen.top[0].td
  const worst = gen.tdWorst
  return (
    <div>
      <p className="label mb-2">
        {title} <span className="font-normal text-sub">· {Math.min(12, N)} peringkat teratas dari {N}, rata-rata TD {fmt(gen.tdMean)}</span>
      </p>
      <ul className="space-y-1">
        {gen.top.map((ind, i) => (
          <li key={i} className="grid grid-cols-[2rem_auto_minmax(0,1fr)] items-center gap-3 text-[13px]">
            <span className="num text-sub">{i + 1}.</span>
            <span className="flex min-w-0 items-center gap-2">
              <Chips ids={ind.medoids} tone={() => (i === 0 ? 'best' : 'plain')} />
              {i === 0 && elite && <span className="rounded-full bg-goldl px-2 py-0.5 text-[11px] font-semibold text-goldd">Elit</span>}
            </span>
            <span className="flex max-w-xs items-center gap-2">
              <span className="h-1.5 flex-1 rounded-full bg-soft">
                <span className="block h-1.5 rounded-full bg-pri" style={{ width: `${worst > best ? 15 + 85 * ((worst - ind.td) / (worst - best)) : 100}%` }} />
              </span>
              <span className="num w-14 text-right text-xs">{fmt(ind.td, 1)}</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}

function GenSummary({ r, g, compact }: { r: GaResult; g: number; compact?: boolean }) {
  const a = r.log[g]
  const b = r.log[g + 1]
  const d = b.tdBest - a.tdBest
  return (
    <dl className={`grid grid-cols-2 gap-3 text-[13px] ${compact ? 'mt-3 border-t border-line pt-3' : ''}`}>
      <div>
        <dt className="text-xs text-sub">TD terbaik G{g}</dt>
        <dd className="num font-semibold">{fmt(a.tdBest)}</dd>
      </div>
      <div>
        <dt className="text-xs text-sub">TD terbaik G{g + 1}</dt>
        <dd className={`num font-semibold ${d < 0 ? 'text-ok' : ''}`}>
          {fmt(b.tdBest)} {d < 0 && <span className="text-xs">({fmt(d)})</span>}
        </dd>
      </div>
      <div>
        <dt className="text-xs text-sub">Rata-rata G{g}</dt>
        <dd className="num">{fmt(a.tdMean)}</dd>
      </div>
      <div>
        <dt className="text-xs text-sub">Rata-rata G{g + 1}</dt>
        <dd className="num">{fmt(b.tdMean)}</dd>
      </div>
      {!compact && (
        <p className="col-span-2 max-w-xl text-[14px] text-ink">
          {d < 0 ? `Generasi ${g + 1} menemukan kromosom yang lebih baik: TD turun ${fmt(-d)}.` : `Tidak ada perbaikan TD terbaik pada generasi ${g + 1}; populasi tetap berevolusi dan rata-ratanya ${b.tdMean < a.tdMean ? 'membaik' : 'bergeser'}.`}
        </p>
      )}
    </dl>
  )
}
