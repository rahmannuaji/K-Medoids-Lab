// Katalog instance: dataset literatur yang bisa dimuat ke semua simulator
import { ArrowRight } from 'lucide-react'
import { listInstances } from '../data/instances'
import { useStore } from '../store/StoreContext'
import { PageHead } from '../components/ui'

export default function BenchmarkScene() {
  const { pickInstance, instanceId, source } = useStore()
  const list = listInstances()

  return (
    <div className="space-y-10">
      <PageHead
        title="Katalog Instance"
        lead={
          <>
            <em>Instance</em> adalah satu kasus uji lengkap: dataset, jumlah objek n, jumlah fitur f, jumlah klaster k, dan label kelas asli bila ada. Semua dataset di bawah berasal dari sumber publik, jadi hasilnya bisa dicek ulang siapa saja. Klik «Pakai dataset ini» untuk memuatnya ke semua simulator.
          </>
        }
      />

      <div className="panel overflow-x-auto">
        <table className="table-clean">
          <thead>
            <tr>
              <th>Dataset</th>
              <th className="!text-right">n</th>
              <th className="!text-right">f</th>
              <th className="!text-right">k</th>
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
                  <td className="min-w-[240px] text-[13px] text-sub">{m.description}</td>
                  <td className="min-w-[220px] text-[13px] text-sub">{m.source}</td>
                  <td className="text-right">
                    {active ? (
                      <span className="whitespace-nowrap text-[13px] text-sub">Sedang dipakai</span>
                    ) : (
                      <a href="#sim-compare" onClick={() => pickInstance(m.id)} className="btn-link whitespace-nowrap !text-[13px]">
                        Pakai dataset ini <ArrowRight className="h-3.5 w-3.5" />
                      </a>
                    )}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
