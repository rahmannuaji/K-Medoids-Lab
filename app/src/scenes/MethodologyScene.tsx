// Panduan & metodologi: fungsi tujuan, pseudokode, tabel parameter, kamus istilah, demo 3 menit, pustaka
import { DEFAULT_GA, DEFAULT_SA } from '../store/StoreContext'
import { ALGO_COLORS } from '../lib/constants'
import { PageHead } from '../components/ui'

const PSEUDO = [
  {
    name: 'PAM',
    color: ALGO_COLORS.PAM,
    code: `BUILD:
  m1 ← objek dengan total jarak terkecil
  ulangi hingga |M| = k:
    tambah objek yang paling menurunkan TD
SWAP:
  ulangi:
    untuk setiap m ∈ M, h ∉ M:
      Δ(m,h) ← TD(M − m + h) − TD(M)
    jika min Δ < 0: tukar pasangan itu
    selain itu: berhenti`,
  },
  {
    name: 'GA-K-Medoids',
    color: ALGO_COLORS.GA,
    code: `P ← N kromosom acak (k indeks medoid)
untuk g = 0 .. G:
  hitung TD setiap kromosom; catat terbaik
  jika g = G: berhenti
  P' ← {kromosom terbaik} jika elitisme
  selama |P'| < N:
    p1, p2 ← seleksi (turnamen Kt / roulette / rank)
    anak ← k gen acak dari p1 ∪ p2   jika u < Pc
           salinan p1 atau p2         selain itu
    untuk tiap gen: ganti acak jika r < Pm
    P' ← P' ∪ {anak}
  P ← P'`,
  },
  {
    name: 'SA-K-Medoids',
    color: ALGO_COLORS.SA,
    code: `M ← acak (atau hasil BUILD); M* ← M
T0 ← −rerata(Δ+) / ln(p0)   (30 tetangga acak)
untuk t = 1 .. total iterasi:
  T ← T0 · α^⌊(t−1)/L⌋
  M' ← tukar satu medoid acak dengan non-medoid
  Δ ← TD(M') − TD(M)
  jika Δ ≤ 0 atau u < exp(−Δ/T): M ← M'
  jika TD(M) < TD(M*): M* ← M`,
  },
]

const PARAMS: [string, string, string, string, string][] = [
  ['GA', 'Ukuran populasi', 'N', String(DEFAULT_GA.N), '10 – 100'],
  ['GA', 'Jumlah generasi', 'G', String(DEFAULT_GA.G), '5 – 200'],
  ['GA', 'Seleksi induk', '–', 'Turnamen', 'Turnamen, Roulette, Rank'],
  ['GA', 'Ukuran turnamen', 'Kt', String(DEFAULT_GA.Kt), '2, 3, 5, 7'],
  ['GA', 'Peluang crossover', 'Pc', '0,80', '0 – 1'],
  ['GA', 'Peluang mutasi per gen', 'Pm', '0,10', '0,01 – 0,50'],
  ['GA', 'Elitisme', '–', 'Aktif (1 individu)', 'Aktif / nonaktif'],
  ['SA', 'Solusi awal', '–', 'Acak', 'Acak, hasil BUILD'],
  ['SA', 'Total iterasi', '–', String(DEFAULT_SA.iterations), '50 – 3.000'],
  ['SA', 'Langkah per level suhu', 'L', String(DEFAULT_SA.L), '5 – 100'],
  ['SA', 'Laju pendinginan', 'α', '0,920', '0,750 – 0,995'],
  ['SA', 'Target peluang awal', 'p0', '0,80', '0,20 – 0,95'],
  ['SA', 'Henti dini suhu minimum', 'Tmin', 'Nonaktif', 'Opsional'],
]

const GLOSSARY: [string, string][] = [
  ['Medoid', 'Objek data nyata yang menjadi wakil klaster; berbeda dengan centroid K-Means yang berupa rata-rata.'],
  ['Total Distance (TD)', 'Jumlah jarak setiap objek ke medoid terdekatnya. Fungsi tujuan yang diminimumkan ketiga metode.'],
  ['Optimum lokal', 'Solusi yang tidak bisa diperbaiki dengan satu pertukaran, padahal masih ada solusi lain yang lebih baik.'],
  ['Instance', 'Satu kasus uji lengkap: dataset, n, f, k, metrik jarak, dan label acuan.'],
  ['Kromosom', 'Satu calon solusi pada GA: k indeks objek yang dijadikan medoid.'],
  ['Crossover', 'Operator GA yang membentuk anak dari gabungan gen dua induk.'],
  ['Mutasi', 'Operator GA yang mengganti gen dengan objek acak untuk menjaga keragaman.'],
  ['Elitisme', 'Menyalin kromosom terbaik ke generasi berikutnya agar tidak hilang.'],
  ['Suhu (T)', 'Parameter SA yang mengatur seberapa mudah langkah memburuk diterima.'],
  ['Kriteria Metropolis', 'Aturan SA: terima tetangga bila Δ ≤ 0, atau dengan peluang exp(−Δ/T) bila Δ > 0.'],
  ['Silhouette', 'Ukuran kekompakan dan keterpisahan klaster, rentang −1 sampai 1.'],
  ['ARI', 'Adjusted Rand Index: kecocokan partisi dengan label asli setelah dikoreksi faktor kebetulan.'],
]

const REFS = [
  'Brito, J. A., Semaan, G., & Fadel, A. (2022). The effective BRKGA algorithm for the k-medoids clustering problem. RAIRO – Operations Research, 56(4), 3137–3153.',
  'Kaufman, L., & Rousseeuw, P. J. (1990). Finding Groups in Data: An Introduction to Cluster Analysis. Wiley.',
  'Saha, I., & Mukhopadhyay, A. (2008). Genetic algorithm and simulated annealing based approaches to categorical data clustering. Proceedings of IMECS, Vol. I, 534–539.',
  'Schubert, E., & Rousseeuw, P. J. (2021). Fast and eager k-medoids clustering: O(k) runtime improvement of the PAM, CLARA, and CLARANS algorithms. arXiv:2008.05171.',
  'Scrucca, L. (2013). GA: A package for genetic algorithms in R. Journal of Statistical Software, 53(4), 1–37.',
  'van Duinen, B., dkk. (2026). Simulated annealing for representative climate year selection. arXiv:2605.15958 (pracetak).',
]

export default function MethodologyScene() {
  return (
    <div className="space-y-14">
      <PageHead title="Panduan dan metodologi" lead="Landasan matematis, pseudokode, nilai parameter bawaan, dan istilah yang dipakai di seluruh aplikasi. Bagian ini dapat dijadikan lampiran panduan aplikasi pada laporan." />

      <section className="grid gap-x-12 gap-y-4 lg:grid-cols-[260px_minmax(0,1fr)]">
        <h2 className="text-[1.5rem]">Fungsi tujuan</h2>
        <div className="max-w-[70ch] space-y-4 text-[15px]">
          <p>Ketiga metode meminimumkan fungsi yang sama pada matriks jarak D yang sama:</p>
          <div className="panel num overflow-x-auto px-5 py-4 text-[15px]">
            TD(M) = Σ<sub>i=1..n</sub> min<sub>m∈M</sub> D(i, m), &nbsp; M ⊂ {'{'}1, …, n{'}'}, &nbsp; |M| = k
          </div>
          <p className="text-[14px] text-sub">
            Jarak yang tersedia: Euclidean √Σ(x<sub>ir</sub> − x<sub>jr</sub>)², Manhattan Σ|x<sub>ir</sub> − x<sub>jr</sub>|, dan Simple Matching Σ 1[x<sub>ir</sub> ≠ x<sub>jr</sub>] untuk atribut kategorik. Matriks D dihitung sekali di Web Worker sebelum algoritma berjalan. Semua bilangan acak memakai PRNG Mulberry32 ber-seed, sehingga run dapat diulang persis.
          </p>
        </div>
      </section>

      <section className="grid gap-x-12 gap-y-4 lg:grid-cols-[260px_minmax(0,1fr)]">
        <h2 className="text-[1.5rem]">Pseudokode</h2>
        <div className="grid gap-5 xl:grid-cols-3">
          {PSEUDO.map((p) => (
            <div key={p.name} className="panel overflow-hidden">
              <p className="border-b border-line px-4 py-2.5 text-sm font-semibold" style={{ color: p.color }}>
                {p.name}
              </p>
              <pre className="num overflow-x-auto whitespace-pre px-4 py-3 text-[12px] leading-relaxed text-ink">{p.code}</pre>
            </div>
          ))}
        </div>
      </section>

      <section className="grid gap-x-12 gap-y-4 lg:grid-cols-[260px_minmax(0,1fr)]">
        <div>
          <h2 className="text-[1.5rem]">Parameter bawaan</h2>
          <p className="hint mt-2">Nilai bawaan mengikuti rekomendasi umum literatur GA dan SA untuk K-Medoids, lalu disesuaikan agar setiap run selesai dalam hitungan detik.</p>
        </div>
        <div className="panel overflow-x-auto">
          <table className="table-clean">
            <thead>
              <tr>
                <th>Metode</th>
                <th>Parameter</th>
                <th>Simbol</th>
                <th>Bawaan</th>
                <th>Rentang</th>
              </tr>
            </thead>
            <tbody>
              {PARAMS.map(([m, p, sym, d, r]) => (
                <tr key={p}>
                  <td className="font-semibold" style={{ color: m === 'GA' ? ALGO_COLORS.GA : ALGO_COLORS.SA }}>
                    {m}
                  </td>
                  <td>{p}</td>
                  <td className="num">{sym}</td>
                  <td className="num">{d}</td>
                  <td className="num text-sub">{r}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="grid gap-x-12 gap-y-4 lg:grid-cols-[260px_minmax(0,1fr)]">
        <h2 className="text-[1.5rem]">Demo presentasi 3 menit</h2>
        <ol className="max-w-[70ch] space-y-3 text-[14px]">
          {[
            ['0:00', 'Beranda: jelaskan masalah optimum lokal memakai ilustrasi lanskap TD.'],
            ['0:30', 'Simulator PAM pada Glass (k = 6): tunjukkan BUILD + SWAP dan titik henti PAM.'],
            ['1:00', 'Simulator GA: putar alur satu generasi, lalu naikkan Pm dari 0,10 ke 0,40 dan bandingkan di riwayat run.'],
            ['1:45', 'Simulator SA: putar alur satu iterasi, tunjukkan langkah memburuk yang diterima saat suhu tinggi.'],
            ['2:20', 'Perbandingan head-to-head dengan anggaran setara, lalu Uji konsistensi 20 seed dan hasil Wilcoxon.'],
          ].map(([t, d]) => (
            <li key={t} className="grid grid-cols-[3rem_minmax(0,1fr)] gap-3">
              <span className="num text-sub">{t}</span>
              <span>{d}</span>
            </li>
          ))}
        </ol>
      </section>

      <section className="grid gap-x-12 gap-y-4 lg:grid-cols-[260px_minmax(0,1fr)]">
        <h2 className="text-[1.5rem]">Kamus istilah</h2>
        <dl className="grid gap-x-10 gap-y-4 md:grid-cols-2">
          {GLOSSARY.map(([t, d]) => (
            <div key={t}>
              <dt className="font-semibold">{t}</dt>
              <dd className="text-[14px] text-sub">{d}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="grid gap-x-12 gap-y-4 lg:grid-cols-[260px_minmax(0,1fr)]">
        <h2 className="text-[1.5rem]">Daftar pustaka</h2>
        <ul className="max-w-[75ch] space-y-2.5 text-[14px] text-ink">
          {REFS.map((r) => (
            <li key={r} className="pl-6 -indent-6">
              {r}
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
