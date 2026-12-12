// Beranda: apa yang dicari K-Medoids, kapan PAM berhenti terlalu cepat, cara kerja GA & SA, perbandingan, alur kerja, cara pakai
import type { ReactNode } from 'react'
import { ArrowRight } from 'lucide-react'
import { ALGO_COLORS } from '../lib/constants'
import { mulberry32 } from '../algorithms/rng'
import CompareTable from '../components/CompareTable'

function Block({ id, title, lead, children }: { id?: string; title: string; lead?: ReactNode; children?: ReactNode }) {
  return (
    <section id={id} className="grid gap-x-12 gap-y-4 border-t border-line pt-10 lg:grid-cols-[260px_minmax(0,1fr)]">
      <div>
        <h2 className="text-[1.6rem] lg:sticky lg:top-24">{title}</h2>
      </div>
      <div className="min-w-0 space-y-5">
        {lead && <div className="max-w-[68ch] text-[15.5px] leading-relaxed text-ink">{lead}</div>}
        {children}
      </div>
    </section>
  )
}

export default function HomeScene() {
  return (
    <div className="space-y-16">
      <header className="grid items-center gap-10 pt-4 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <div>
          <p className="mb-4 inline-flex rounded-full bg-pril px-3 py-1 text-[12px] font-semibold text-prid">PAM · GA · SA untuk K-Medoids</p>
          <h1 className="text-[2.3rem] leading-[1.1] sm:text-[3rem]">Mencari medoid terbaik: kapan PAM sudah cukup, kapan perlu GA atau SA?</h1>
          <p className="mt-5 max-w-[60ch] text-[16px] leading-relaxed text-sub">
            Web app ini membandingkan PAM, algoritma standar K-Medoids, dengan dua metaheuristik: Genetic Algorithm (GA) dan Simulated Annealing (SA). Pilih data, atur parameter, lalu ikuti langkah demi langkah cara tiap metode mencari medoid. Semua berjalan langsung di browser dan hasilnya muncul dalam hitungan detik.
          </p>
          <div className="mt-7">
            <a href="#sim-pam" className="btn-primary !px-5 !py-3">
              Mulai Simulator <ArrowRight className="h-4 w-4" />
            </a>
          </div>
        </div>
        <ClusterArt />
      </header>

      <Block
        title="Apa yang dicari K-Medoids?"
        lead={
          <>
            <p>
              K-Medoids membagi n objek ke dalam k klaster. Setiap klaster diwakili satu <strong>medoid</strong>, yaitu objek data yang benar-benar ada, bukan titik rata-rata seperti pada K-Means. Karena itu K-Medoids tahan terhadap pencilan dan bisa dipakai dengan jarak apa pun, termasuk jarak kategorik.
            </p>
            <p className="mt-3">
              Kualitas satu susunan medoid diukur dengan <strong>Total Distance (TD)</strong>: jumlah jarak setiap objek ke medoid terdekatnya. Tujuannya mencari k medoid dengan TD sekecil mungkin. Masalahnya, banyaknya kemungkinan susunan medoid adalah kombinasi C(n, k), yang tumbuh sangat cepat.
            </p>
          </>
        }
      >
        <div className="grid max-w-3xl gap-px overflow-hidden rounded-xl border border-line bg-line sm:grid-cols-3">
          {[
            ['n = 75, k = 4', '1,2 juta', 'Ruspini'],
            ['n = 200, k = 5', '2,5 miliar', 'ukuran data menengah'],
            ['n = 788, k = 7', '≈ 3,6 × 10¹⁶', 'Aggregation'],
          ].map(([a, b, c]) => (
            <div key={a} className="bg-card px-4 py-3">
              <p className="num text-xs text-sub">{a}</p>
              <p className="num mt-0.5 text-lg font-semibold">{b}</p>
              <p className="text-xs text-sub">kemungkinan susunan medoid, {c}</p>
            </div>
          ))}
        </div>
        <p className="max-w-[68ch] text-[14px] text-sub">Mencoba semuanya satu per satu jelas tidak mungkin. Karena itu kita butuh algoritma yang cerdas memilih susunan mana yang layak dicoba.</p>
      </Block>

      <Block
        title="Saat PAM berhenti terlalu cepat"
        lead={
          <>
            <p>
              PAM (Partitioning Around Medoids) memulai dari medoid hasil tahap BUILD, lalu pada tahap SWAP mencoba semua pertukaran satu medoid dengan satu non-medoid. Pertukaran hanya diambil bila TD turun. Cara ini cepat dan hasilnya selalu sama, tetapi bersifat <em>serakah</em>.
            </p>
            <p className="mt-3">
              Bayangkan pendaki dalam kabut yang hanya mau melangkah turun. Ia akan berhenti di lembah pertama yang ditemuinya, padahal mungkin ada lembah yang lebih dalam di balik bukit. Lembah pertama itu disebut <strong>optimum lokal</strong>. Risikonya makin besar bila k besar, ukuran klaster timpang, klaster saling tumpang tindih, atau banyak pencilan.
            </p>
            <p className="mt-3">GA dan SA menawarkan dua cara berbeda untuk melewati bukit itu, seperti dijelaskan di bawah.</p>
          </>
        }
      />

      <Block title="Tiga metode yang dibandingkan" lead="Ketiganya meminimumkan fungsi tujuan yang sama (TD) pada matriks jarak yang sama. Perbedaannya hanya pada cara mencari.">
        <div className="grid gap-8 md:grid-cols-3">
          <Method
            color={ALGO_COLORS.PAM}
            name="PAM"
            role="Baseline tanpa metaheuristik"
            body="BUILD memilih medoid awal secara serakah, lalu SWAP menukar medoid selama TD masih turun. Deterministik: data dan k yang sama selalu memberi hasil yang sama."
            params="Inisialisasi BUILD atau acak"
            href="#sim-pam"
          />
          <Method
            color={ALGO_COLORS.GA}
            name="GA-K-Medoids"
            role="Pencarian berbasis populasi"
            body="Puluhan kromosom (calon susunan medoid) berevolusi bersama. Kromosom ber-TD kecil lebih sering dipilih sebagai induk, gen kedua induk disilangkan, lalu sebagian gen dimutasi acak. Keragaman populasi membuat GA menjelajah banyak lembah sekaligus."
            params="N, G, seleksi, jenis crossover, Pc, Pm, elitisme"
            href="#sim-ga"
          />
          <Method
            color={ALGO_COLORS.SA}
            name="SA-K-Medoids"
            role="Pencarian satu solusi dengan suhu"
            body="Meniru pendinginan logam. SA mencoba menukar satu medoid secara acak. Langkah yang memperburuk TD masih bisa diterima dengan peluang exp(−ΔTD / T). Saat suhu T tinggi SA berani melompati bukit, dan saat T turun ia makin selektif."
            params="T0 (p0), α, L, total iterasi"
            href="#sim-sa"
          />
        </div>
      </Block>

      <Block title="Perbandingan ketiga metode" lead="Ringkasan perbedaan konsepnya. Untuk melihat angkanya pada data pilihan Anda, buka halaman Perbandingan Metode.">
        <CompareTable />
        <a href="#sim-compare" className="btn-link">
          Buka Perbandingan Metode <ArrowRight className="h-4 w-4" />
        </a>
      </Block>

      <Block title="Pertanyaan yang bisa Anda jawab di sini">
        <dl className="grid max-w-4xl gap-x-10 gap-y-6 md:grid-cols-2">
          <Question q="Apakah GA atau SA memberi TD lebih kecil dari PAM?" a="Jalankan ketiganya pada data dan seed yang sama, dengan anggaran evaluasi setara." href="#sim-compare" link="Perbandingan Metode" />
          <Question q="Apakah keunggulan itu konsisten, bukan kebetulan?" a="Ulangi 10 sampai 50 seed, lihat sebaran TD, persentase menang atas PAM, dan uji Wilcoxon." href="#konsistensi" link="Uji konsistensi multi-seed" />
          <Question q="Bagaimana bila mutasi kecil dibanding besar?" a="Coba beberapa nilai Pm (atau N) sekaligus dan lihat median TD beserta rentang kuartilnya." href="#sensitivitas" link="Sensitivitas parameter" />
          <Question q="Bagaimana bila pendinginan cepat dibanding lambat?" a="Coba beberapa nilai α atau p0 pada SA, atau bandingkan run di riwayat simulator SA." href="#sensitivitas" link="Sensitivitas parameter" />
        </dl>
      </Block>

      <Block title="Bagaimana perbandingannya dibuat adil" lead="Supaya hasil ketiga metode bisa dibandingkan langsung, web app ini mengikuti urutan kerja yang sama untuk semuanya.">
        <ol className="max-w-3xl space-y-4">
          {[
            ['Siapkan data', 'Pilih satu dari 8 dataset publik (Ruspini, Iris, Outliers, Wine, Glass, New-Thyroid, Aggregation, Zoo), bangkitkan data simulasi, atau unggah CSV Anda sendiri.'],
            ['Hitung jarak sekali', 'Jarak Euclidean, Manhattan, atau Simple Matching dihitung satu kali, lalu dipakai bersama oleh PAM, GA, dan SA.'],
            ['Jalankan metodenya', 'Tiap metode punya simulator sendiri lengkap dengan parameter, grafik konvergensi, dan alur proses per langkah.'],
            ['Nilai hasilnya', 'TD menjadi ukuran utama, dilengkapi Silhouette, ARI bila label tersedia, jumlah evaluasi TD, dan waktu.'],
            ['Cek konsistensinya', 'Ulangi dengan banyak seed, lalu uji perbedaannya dengan Wilcoxon signed-rank yang dikoreksi Bonferroni.'],
            ['Lihat pengaruh parameter', 'Ubah satu parameter dalam satu waktu untuk melihat dampaknya pada kualitas solusi.'],
          ].map(([t, d], i) => (
            <li key={t} className="grid grid-cols-[2rem_minmax(0,1fr)] gap-3">
              <span className="num pt-0.5 text-sm text-sub">{i + 1}</span>
              <div>
                <p className="font-semibold">{t}</p>
                <p className="text-[14px] text-sub">{d}</p>
              </div>
            </li>
          ))}
        </ol>
      </Block>

      <Block title="Cara menilai hasil">
        <dl className="grid max-w-4xl gap-x-10 gap-y-5 md:grid-cols-2">
          {[
            ['Total Distance (TD)', 'Jumlah jarak tiap objek ke medoid terdekat. Ukuran utama: makin kecil makin baik. Hanya bermakna bila dibandingkan pada data dan metrik yang sama.'],
            ['Silhouette', 'Rentang −1 sampai 1. Mengukur seberapa dekat objek ke klasternya dibanding ke klaster lain. Di atas 0,5 berarti batas klaster tegas.'],
            ['Adjusted Rand Index (ARI)', 'Kecocokan klaster dengan label kelas asli, 1 berarti sama persis dan sekitar 0 berarti seperti acak. Hanya tersedia bila data berlabel.'],
            ['Evaluasi TD', 'Berapa kali fungsi tujuan dihitung. Dipakai sebagai ukuran biaya yang adil antarmetode, lebih stabil daripada waktu.'],
          ].map(([t, d]) => (
            <div key={t}>
              <dt className="font-semibold">{t}</dt>
              <dd className="mt-1 text-[14px] text-sub">{d}</dd>
            </div>
          ))}
        </dl>
      </Block>

      <Block title="Cara memakai simulator">
        <ol className="grid max-w-4xl gap-6 md:grid-cols-2">
          {[
            ['Pilih data', 'Di Langkah 1, pilih sumber data dari dropdown: instance literatur, simulasi, atau CSV. Lalu atur k, metrik jarak, standardisasi, dan seed.'],
            ['Atur parameter', 'Di Langkah 2, pakai preset Cepat, Seimbang, atau Teliti, atau geser parameter satu per satu. Klik "bawaan" untuk kembali ke nilai awal.'],
            ['Ikuti alurnya', 'Langkah 3 menampilkan hasil dan konvergensi. Panel alur di bawahnya memutar proses per langkah, generasi, atau iterasi.'],
            ['Bandingkan run', 'Langkah 4 menyimpan setiap run. Ubah satu parameter, jalankan ulang, dan lihat perbedaannya pada grafik dan tabel.'],
          ].map(([t, d], i) => (
            <li key={t} className="grid grid-cols-[2rem_minmax(0,1fr)] gap-3">
              <span className="num pt-0.5 text-sm text-sub">{i + 1}</span>
              <div>
                <p className="font-semibold">{t}</p>
                <p className="text-[14px] text-sub">{d}</p>
              </div>
            </li>
          ))}
        </ol>
        <div className="flex flex-wrap gap-3 pt-2">
          <a href="#sim-pam" className="btn-quiet">
            Simulator PAM
          </a>
          <a href="#sim-ga" className="btn-quiet">
            Simulator GA
          </a>
          <a href="#sim-sa" className="btn-quiet">
            Simulator SA
          </a>
        </div>
      </Block>
    </div>
  )
}

function Method({ color, name, role, body, params, href }: { color: string; name: string; role: string; body: string; params: string; href: string }) {
  return (
    <div className="flex flex-col border-t-2 pt-4" style={{ borderColor: color }}>
      <h3 className="text-xl">{name}</h3>
      <p className="text-[13px] font-semibold" style={{ color }}>
        {role}
      </p>
      <p className="mt-3 flex-1 text-[14px] leading-relaxed text-ink">{body}</p>
      <p className="mt-3 text-[13px] text-sub">
        Parameter: <span className="text-ink">{params}</span>
      </p>
      <a href={href} className="btn-link mt-3">
        Coba simulatornya <ArrowRight className="h-4 w-4" />
      </a>
    </div>
  )
}

function Question({ q, a, href, link }: { q: string; a: string; href: string; link: string }) {
  return (
    <div>
      <dt className="font-semibold">{q}</dt>
      <dd className="mt-1 text-[14px] text-sub">
        {a}{' '}
        <a href={href} className="font-semibold text-pri hover:underline">
          {link}
        </a>
      </dd>
    </div>
  )
}

// Grafis hero tanpa teks: titik data berkelompok, garis tipis ke medoid (berlian). Deterministik lewat seed tetap.
const ART = (() => {
  const rng = mulberry32(11)
  const gauss = () => (rng() + rng() + rng() - 1.5) * 1.15
  const centers: [number, number][] = [
    [110, 92],
    [300, 70],
    [235, 205],
    [380, 220],
    [80, 230],
  ]
  return centers.map(([cx, cy], c) => {
    const pts = Array.from({ length: 20 }, () => [cx + gauss() * 46, cy + gauss() * 38] as [number, number])
    const med = pts.reduce((a, b) => ((a[0] - cx) ** 2 + (a[1] - cy) ** 2 <= (b[0] - cx) ** 2 + (b[1] - cy) ** 2 ? a : b))
    return { c, pts, med }
  })
})()
const ART_TONES = ['#2563EB', '#60A5FA', '#1E40AF', '#3B82F6', '#93C5FD']

function ClusterArt() {
  return (
    <div className="hidden rounded-[1.5rem] border border-line bg-card p-2 shadow-[0_20px_50px_-30px_rgba(15,31,56,0.35)] sm:block">
      <div className="rounded-[calc(1.5rem-0.5rem)] bg-[radial-gradient(circle_at_1px_1px,#DCE5F0_1px,transparent_0)] [background-size:18px_18px] bg-soft/60">
        <svg viewBox="0 0 460 300" className="w-full" aria-hidden="true" focusable="false">
          {ART.map(({ c, pts, med }) => (
            <g key={c}>
              {pts.map(([x, y], i) => (
                <line key={`l${i}`} x1={x} y1={y} x2={med[0]} y2={med[1]} stroke={ART_TONES[c]} strokeOpacity={0.22} strokeWidth={1} />
              ))}
              {pts.map(([x, y], i) => (
                <circle key={`p${i}`} cx={x} cy={y} r={3.6} fill={ART_TONES[c]} fillOpacity={0.85} />
              ))}
              <rect x={med[0] - 7} y={med[1] - 7} width={14} height={14} rx={2.5} transform={`rotate(45 ${med[0]} ${med[1]})`} fill="#F59E0B" stroke="#fff" strokeWidth={2} />
            </g>
          ))}
        </svg>
      </div>
    </div>
  )
}
