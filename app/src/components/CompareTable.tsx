// Tabel konsep perbandingan PAM vs GA vs SA (dipakai di Beranda dan halaman Perbandingan)
import { ALGO_COLORS, ALGO_LABEL, METHODS } from '../lib/constants'

const ROWS: [string, string, string, string][] = [
  ['Jenis pencarian', 'Lokal dan serakah (greedy), deterministik', 'Berbasis populasi, stokastik', 'Satu solusi, stokastik'],
  ['Yang dipegang', 'Satu susunan k medoid', 'N kromosom sekaligus, masing-masing k medoid', 'Satu solusi saat ini dan catatan solusi terbaik'],
  ['Cara bergerak', 'Uji semua pertukaran medoid dan non-medoid, ambil ΔTD paling negatif', 'Seleksi induk, crossover gen kedua induk, mutasi gen acak', 'Tukar satu medoid acak untuk membentuk tetangga'],
  ['Menghadapi optimum lokal', 'Berhenti begitu tidak ada pertukaran yang menurunkan TD', 'Keragaman populasi dan mutasi membawa pencarian ke wilayah lain', 'Menerima langkah memburuk dengan peluang exp(−ΔTD / T)'],
  ['Parameter kunci', 'k dan metrik jarak (inisialisasi BUILD atau acak)', 'N, G, Pc, Pm, metode seleksi, elitisme', 'Suhu awal T0 (lewat p0), α, L, total iterasi'],
  ['Peran seed', 'Tidak berpengaruh bila memakai BUILD', 'Menentukan populasi awal dan semua operator acak', 'Menentukan solusi awal, tetangga, dan keputusan acak'],
  ['Biaya per langkah', 'k × (n − k) evaluasi TD per langkah SWAP', 'N evaluasi TD per generasi', '1 evaluasi TD per iterasi'],
  ['Sumbu-X konvergensi', 'Langkah SWAP', 'Generasi 0 sampai G', 'Iterasi 0 sampai total iterasi'],
  ['Cocok untuk', 'Data terpisah jelas, n kecil, butuh hasil yang dapat diulang persis', 'Ruang solusi besar, k besar, butuh eksplorasi luas', 'Anggaran kecil, butuh lolos dari optimum lokal dengan langkah murah'],
  ['Kelemahan', 'Rentan optimum lokal; mahal untuk n besar', 'Banyak parameter; satu generasi relatif mahal', 'Peka terhadap jadwal pendinginan; hasil bervariasi antar-seed'],
]

export default function CompareTable() {
  return (
    <div className="panel overflow-x-auto">
      <table className="table-clean">
        <thead>
          <tr>
            <th className="w-44">Aspek</th>
            {METHODS.map((m) => (
              <th key={m}>
                <span className="mr-2 inline-block h-2 w-2 rounded-full" style={{ background: ALGO_COLORS[m] }} />
                {ALGO_LABEL[m]}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {ROWS.map(([aspect, ...cells]) => (
            <tr key={aspect}>
              <td className="font-semibold text-ink">{aspect}</td>
              {cells.map((c, i) => (
                <td key={i} className="min-w-[200px] text-[13px] text-sub">
                  {c}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
