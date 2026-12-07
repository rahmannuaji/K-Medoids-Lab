// Katalog instance literatur + angka benchmark dari paper rujukan (baca-saja)
import { useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { listInstances } from '../data/instances'
import { useStore } from '../store/StoreContext'
import { Badge, Note, PageHead, Segmented, StepHead } from '../components/ui'

const DIFF: Record<string, 'good' | 'warn' | 'bad'> = { Mudah: 'good', Menengah: 'warn', Sulit: 'bad' }

export default function BenchmarkScene() {
  const { pickInstance, instanceId, source } = useStore()
  const [filter, setFilter] = useState('Semua')
  const list = listInstances().filter((m) => filter === 'Semua' || m.difficulty === filter)

  return (
    <div className="space-y-12">
      <PageHead
        title="Katalog instance dan benchmark"
        lead={
          <>
            <em>Instance</em> adalah satu kasus uji lengkap: dataset, jumlah objek n, jumlah fitur f, jumlah klaster k, metrik jarak, dan label acuan bila ada. Memakai instance yang sama dengan literatur membuat hasil aplikasi ini dapat dibandingkan dengan paper rujukan. Pilih satu instance untuk dimuat ke semua simulator.
          </>
        }
      />

      <section>
        <StepHead title="Delapan instance terkurasi" aside={<Segmented value={filter} onChange={setFilter} options={['Semua', 'Mudah', 'Menengah', 'Sulit'].map((v) => ({ v, label: v }))} label="Filter kesulitan" />} />
        <div className="panel overflow-x-auto">
          <table className="table-clean">
            <thead>
              <tr>
                <th>Instance</th>
                <th className="!text-right">n</th>
                <th className="!text-right">f</th>
                <th className="!text-right">k</th>
                <th>Kesulitan</th>
                <th>Keterangan</th>
                <th>Sumber</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {list.map((m) => {
                const active = source === 'instance' && instanceId === m.id
                return (
                  <tr key={m.id} className={active ? 'bg-pril/50' : ''}>
                    <td className="font-semibold">{m.name}</td>
                    <td className="num text-right">{m.n}</td>
                    <td className="num text-right">{m.f}</td>
                    <td className="num text-right">{m.k}</td>
                    <td>
                      <Badge tone={DIFF[m.difficulty]}>{m.difficulty}</Badge>
                    </td>
                    <td className="min-w-[260px] text-[13px] text-sub">{m.description}</td>
                    <td className="whitespace-nowrap text-[13px] text-sub">{m.source}</td>
                    <td className="text-right">
                      {active ? (
                        <span className="text-[13px] text-sub">Sedang dipakai</span>
                      ) : (
                        <a href="#sim-compare" onClick={() => pickInstance(m.id)} className="btn-link whitespace-nowrap !text-[13px]">
                          Muat ke simulator <ArrowRight className="h-3.5 w-3.5" />
                        </a>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <StepHead title="Angka dari paper rujukan" desc="Disalin dari tabel paper sebagai acuan baca-saja, bukan hasil hitungan aplikasi ini." />
        <div className="grid gap-8 lg:grid-cols-3">
          <Paper title="Brito, Semaan & Fadel (2022)" venue="RAIRO – Operations Research 56(4)" metric="Persentase run yang mencapai optimum global, BRKGAMED (GA berkunci acak) vs PAM">
            <table className="table-clean">
              <thead>
                <tr>
                  <th>Skenario</th>
                  <th className="!text-right">BRKGAMED</th>
                  <th className="!text-right">PAM</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>k = 3</td>
                  <td className="num text-right font-semibold">100,0%</td>
                  <td className="num text-right">72,9%</td>
                </tr>
                <tr>
                  <td>k = 5</td>
                  <td className="num text-right font-semibold">95,8%</td>
                  <td className="num text-right">58,3%</td>
                </tr>
              </tbody>
            </table>
          </Paper>
          <Paper title="Saha & Mukhopadhyay (2008)" venue="Proc. IMECS, Vol. I" metric="Minkowski Score pada data kategorik Zoo; makin kecil makin baik">
            <table className="table-clean">
              <tbody>
                <tr>
                  <td>K-Medoids</td>
                  <td className="num text-right">0,6920</td>
                </tr>
                <tr>
                  <td>GAC (berbasis GA)</td>
                  <td className="num text-right font-semibold">0,4832</td>
                </tr>
                <tr>
                  <td>SAC (berbasis SA)</td>
                  <td className="num text-right">0,5340</td>
                </tr>
              </tbody>
            </table>
          </Paper>
          <Paper title="van Duinen dkk. (2026)" venue="arXiv:2605.15958 (pracetak)" metric="SA vs K-Medoids untuk memilih tahun iklim representatif">
            <p className="text-[13px] text-ink">SA memberi solusi 3 sampai 15% lebih baik daripada K-Medoids, dengan <em>luck factor</em> dan <em>fragility factor</em> terendah sekitar 0,04 sampai 0,07. Paper ini belum melalui peer review.</p>
          </Paper>
        </div>
        <div className="mt-6">
          <Note>
            Skala TD pada paper berbeda dari aplikasi ini karena normalisasi koordinat dan metrik yang dipakai tidak selalu sama. Bandingkan pola relatif (selisih persen terhadap PAM, CV%, persentase menang), bukan angka TD mentah. Saha (2008) bekerja pada data kategorik, sedangkan sebagian besar instance di sini numerik dengan jarak Euclidean.
          </Note>
        </div>
      </section>
    </div>
  )
}

function Paper({ title, venue, metric, children }: { title: string; venue: string; metric: string; children: React.ReactNode }) {
  return (
    <div className="border-t border-line pt-4">
      <h3 className="text-lg">{title}</h3>
      <p className="text-xs text-sub">{venue}</p>
      <p className="mb-3 mt-2 text-[13px] text-sub">{metric}</p>
      {children}
    </div>
  )
}
