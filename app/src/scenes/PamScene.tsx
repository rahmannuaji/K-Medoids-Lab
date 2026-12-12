// Simulator PAM: baseline BUILD + SWAP, konvergensi per langkah SWAP, alur pertukaran medoid
import { useMemo, useState } from 'react'
import type { PamResult } from '../algorithms/types'
import { useStore } from '../store/StoreContext'
import { assignByData, useSimRun } from '../lib/sim'
import { ALGO_COLORS, GOLD, fmt, fmtInt, fmtMs, silhouetteTone } from '../lib/constants'
import DataSection from '../components/DataSection'
import { EChart, axis, baseOption } from '../components/EChart'
import { ChoiceRow, Chips, FlowLine, Kpi, KpiRow, Note, PageHead, PlayerBar, Segmented, Stages, StepHead, usePlayer } from '../components/ui'
import { BestMedoids, ClusterMap, EmptyResult, ParamPanel, Reading, RunHistory, Stale } from '../components/SimParts'

const C = ALGO_COLORS.PAM

export default function PamScene() {
  const s = useStore()
  const { job, run, ready, stale, main } = useSimRun('PAM')
  const r = main as PamResult | undefined
  const n = s.dataset.data?.n ?? 0

  return (
    <div className="space-y-10">
      <PageHead
        title="PAM (Partitioning Around Medoids)"
        lead={
          <>
            PAM adalah algoritma baku K-Medoids dari Kaufman dan Rousseeuw dan menjadi pembanding (baseline) bagi GA dan SA. Tahap <strong>BUILD</strong> memilih medoid awal satu per satu secara serakah. Tahap <strong>SWAP</strong> lalu menguji semua pertukaran medoid dengan non-medoid dan mengambil yang paling menurunkan TD, berulang sampai tidak ada pertukaran yang membantu. PAM hanya mau melangkah turun, sehingga ia bisa berhenti di optimum lokal.
          </>
        }
      >
        <FlowLine color={C} steps={['BUILD medoid awal', 'Uji semua pertukaran', 'Ambil ΔTD paling negatif', 'Ulangi hingga ΔTD ≥ 0']} />
      </PageHead>

      <DataSection />

      <div className="grid gap-6 lg:grid-cols-[340px_minmax(0,1fr)]">
        <ParamPanel
          method="PAM"
          busy={job.busy}
          ready={ready}
          error={job.error}
          onRun={run}
          estimate={
            <>
              Satu putaran SWAP menguji k × (n − k) = <span className="num">{fmtInt(s.k * Math.max(0, n - s.k))}</span> pertukaran.
            </>
          }
        >
          <ChoiceRow
            label="Inisialisasi awal"
            hint={s.pam.init === 'build' ? 'BUILD adalah langkah standar PAM: hasilnya deterministik, seed tidak berpengaruh.' : 'Mulai dari k objek acak (memakai seed di Langkah 1). Coba beberapa seed untuk melihat PAM berhenti di optimum lokal yang berbeda.'}
          >
            <Segmented value={s.pam.init} onChange={(init) => s.setPam({ init })} options={[{ v: 'build', label: 'BUILD (standar)' }, { v: 'random', label: 'Acak (eksperimen)' }]} label="Inisialisasi" />
          </ChoiceRow>
          <div className="py-3.5">
            <Note>PAM tidak punya parameter metaheuristik. Perilakunya ditentukan oleh data, jumlah klaster k, dan metrik jarak di Langkah 1.</Note>
          </div>
        </ParamPanel>

        <section className="min-w-0 space-y-4">
          <StepHead n={3} title="Hasil dan konvergensi" desc="Setiap titik pada grafik adalah satu pertukaran SWAP yang diterima. Langkah 0 adalah hasil inisialisasi." />
          <Stale show={stale} />
          {r ? <PamResults r={r} /> : <EmptyResult busy={job.busy} />}
        </section>
      </div>

      {r && !stale && <PamFlow r={r} />}

      <RunHistory method="PAM" xName="Langkah" />
    </div>
  )
}

function convOption(r: PamResult, active: number | null) {
  const series: any[] = [
    { name: 'TD', type: 'line', symbol: 'circle', symbolSize: 6, data: r.log.map((s) => [s.step, s.tdAfter]), lineStyle: { color: C, width: 2.5 }, itemStyle: { color: C } },
  ]
  if (active != null) series.push({ name: 'Langkah aktif', type: 'scatter', symbolSize: 13, z: 10, itemStyle: { color: GOLD, borderColor: '#fff', borderWidth: 2 }, data: [[active, r.log[active].tdAfter]] })
  return baseOption({
    legend: { show: false },
    xAxis: axis('Langkah (0 = inisialisasi, 1.. = SWAP)', { scale: false, min: 0, max: Math.max(1, r.log.length - 1), minInterval: 1 }),
    yAxis: axis('Total Distance (TD)', { nameGap: 46 }),
    grid: { left: 64, right: 20, top: 20, bottom: 44 },
    series,
  })
}

function PamResults({ r }: { r: PamResult }) {
  const { dataset } = useStore()
  const [view, setView] = useState<'conv' | 'map'>('conv')
  const option = useMemo(() => convOption(r, null), [r])
  const drop = r.log[0].tdAfter - r.td
  return (
    <>
      <KpiRow>
        <Kpi label="TD akhir" value={fmt(r.td)} sub={`skor medoid akhir; awal ${fmt(r.log[0].tdAfter)}`} />
        <Kpi label="Silhouette" value={fmt(r.silhouette, 3)} sub={silhouetteTone(r.silhouette)} />
        <Kpi label="ARI" value={r.ari == null ? '–' : fmt(r.ari, 3)} sub={r.ari == null ? 'butuh label asli' : 'kecocokan dengan label'} />
        <Kpi label="Langkah SWAP" value={r.log.length - 1} sub={`TD turun ${fmt(drop)}`} />
        <Kpi label="Evaluasi TD" value={fmtInt(r.evaluations)} sub="BUILD + semua uji SWAP" />
        <Kpi label="Waktu" value={fmtMs(r.ms)} sub="di Web Worker" />
      </KpiRow>
      <BestMedoids medoids={r.medoids} td={r.td} data={dataset.data} color={C} />
      <div className="panel p-4">
        <div className="mb-3">
          <Segmented value={view} onChange={setView} options={[{ v: 'conv', label: 'Konvergensi' }, { v: 'map', label: 'Peta klaster' }]} label="Tampilan" />
        </div>
        {view === 'conv' ? <EChart option={option} height={320} /> : dataset.data && <ClusterMap data={dataset.data} assignment={r.assignment} medoids={r.medoids} />}
      </div>
      <Reading
        items={[
          <>Kurva PAM selalu turun lalu berhenti: begitu tidak ada pertukaran yang menurunkan TD, algoritma selesai.</>,
          <>Sedikit langkah SWAP berarti BUILD sudah dekat dengan optimum lokal. Optimum lokal belum tentu optimum global; GA dan SA dirancang untuk mencari di luarnya.</>,
          <>Evaluasi TD PAM jauh lebih banyak per langkah karena setiap langkah menguji seluruh k × (n − k) pertukaran.</>,
        ]}
      />
    </>
  )
}

const STAGES = ['Medoid sebelum', 'Kandidat pertukaran', 'Hitung ΔTD', 'Medoid sesudah']

function PamFlow({ r }: { r: PamResult }) {
  const { dataset, k, metric } = useStore()
  const steps = r.log.length - 1
  const player = usePlayer(Math.max(0, steps - 1), STAGES.length)
  const option = useMemo(() => convOption(r, steps ? player.step + 1 : 0), [r, steps, player.step])
  const stMedoids = r.log[Math.min(player.step + 1, steps)].medoids
  const assignment = useMemo(() => (dataset.data ? assignByData(dataset.data, stMedoids, metric) : []), [dataset.data, stMedoids, metric])
  if (steps === 0) {
    return (
      <section>
        <StepHead title="Alur proses PAM" />
        <Note>Tidak ada pertukaran yang menurunkan TD setelah inisialisasi: medoid hasil {r.log[0].phase} sudah merupakan optimum lokal bagi SWAP.</Note>
      </section>
    )
  }
  const st = r.log[player.step + 1]
  const before = r.log[player.step].medoids
  const stage = player.stage
  const n = dataset.data?.n ?? 0
  return (
    <section className="space-y-6">
      <StepHead title="Alur proses PAM" desc="Bedah setiap pertukaran SWAP: medoid mana yang keluar, objek mana yang masuk, dan berapa TD turun." />
      <div className="panel">
        <div className="border-b border-line px-5 py-4">
          <PlayerBar player={player} max={steps - 1} label="Langkah SWAP" format={(v) => `${v + 1} dari ${steps}`} />
        </div>
        <div className="grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <div className="min-w-0 space-y-5 p-5">
            <Stages items={STAGES} active={stage} onPick={player.setStage} color={C} />
            <div className="min-h-[170px] space-y-4 text-[14px]">
              {stage === 0 && (
                <>
                  <p>
                    Sebelum langkah {st.step}, PAM memegang {k} medoid dengan TD <span className="num font-semibold">{fmt(st.tdBefore)}</span>.
                  </p>
                  <Chips ids={before} />
                </>
              )}
              {stage === 1 && (
                <p>
                  PAM mencoba menukar setiap medoid dengan setiap non-medoid: {k} × {n - k} = <span className="num">{fmtInt(k * (n - k))}</span> kandidat. Pertukaran terbaik pada langkah ini: objek <span className="num font-semibold text-bad">{st.out}</span> keluar, objek <span className="num font-semibold text-ok">{st.in}</span> masuk.
                </p>
              )}
              {stage === 2 && (
                <p>
                  ΔTD = <span className="num">{fmt(st.tdAfter)}</span> − <span className="num">{fmt(st.tdBefore)}</span> = <span className="num font-semibold text-ok">{fmt(st.tdAfter - st.tdBefore, 3)}</span>. Ini nilai paling negatif di antara semua kandidat, jadi pertukaran diterima.
                </p>
              )}
              {stage === 3 && (
                <>
                  <div className="space-y-2">
                    <div className="flex items-center gap-3">
                      <span className="w-16 text-xs text-sub">Sebelum</span>
                      <Chips ids={before} tone={(id) => (id === st.out ? 'out' : 'plain')} />
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="w-16 text-xs text-sub">Sesudah</span>
                      <Chips ids={st.medoids} tone={(id) => (id === st.in ? 'in' : 'plain')} />
                    </div>
                  </div>
                  <p className="hint">{st.step === steps ? 'Ini langkah terakhir: setelahnya tidak ada pertukaran yang menurunkan TD, sehingga PAM berhenti.' : 'PAM mengulang pencarian dari susunan medoid baru ini.'}</p>
                </>
              )}
            </div>
            <EChart option={option} height={200} />
          </div>
          <div className="border-t border-line p-4 lg:border-l lg:border-t-0">
            <p className="label mb-1">Peta klaster sesudah langkah {st.step}</p>
            <p className="hint mb-2">Lingkaran merah: medoid keluar. Lingkaran emas: medoid masuk.</p>
            {dataset.data && <ClusterMap data={dataset.data} assignment={assignment} medoids={st.medoids} mark={{ out: st.out, in: st.in }} height={340} />}
          </div>
        </div>
      </div>
      <div className="panel overflow-x-auto">
        <table className="table-clean">
          <thead>
            <tr>
              <th>Langkah</th>
              <th>Fase</th>
              <th>Keluar → masuk</th>
              <th className="!text-right">TD sebelum</th>
              <th className="!text-right">TD sesudah</th>
              <th className="!text-right">ΔTD</th>
              <th className="!text-right">Evaluasi kumulatif</th>
            </tr>
          </thead>
          <tbody>
            {r.log.map((x) => (
              <tr key={x.step} className={x.step === st.step ? 'bg-goldl/60' : ''}>
                <td className="num">{x.step}</td>
                <td>{x.phase}</td>
                <td className="num">{x.out == null ? '–' : `${x.out} → ${x.in}`}</td>
                <td className="num text-right">{fmt(x.tdBefore)}</td>
                <td className="num text-right">{fmt(x.tdAfter)}</td>
                <td className="num text-right">{x.step ? fmt(x.tdAfter - x.tdBefore, 3) : '–'}</td>
                <td className="num text-right">{fmtInt(x.evalCount)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}
