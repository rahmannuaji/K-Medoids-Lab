// Beranda: masalah K-Medoids, kenapa PAM tersangkut, cara kerja GA & SA, perbandingan, alur penelitian, cara pakai
import type { ReactNode } from 'react'
import { ArrowRight } from 'lucide-react'
import { ALGO_COLORS, GOLD } from '../lib/constants'
import CompareTable from '../components/CompareTable'

function Block({ id, title, lead, children }: { id?: string; title: string; lead?: ReactNode; children: ReactNode }) {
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
      <header className="grid items-center gap-10 pt-4 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        <div>
          <h1 className="text-[2.4rem] leading-[1.1] sm:text-[3.1rem]">Memilih medoid terbaik: kapan PAM cukup, kapan perlu GA atau SA?</h1>
          <p className="mt-5 max-w-[60ch] text-[16px] leading-relaxed text-sub">
            Aplikasi ini membandingkan algoritma baku K-Medoids (PAM) dengan dua metaheuristik, Genetic Algorithm dan Simulated Annealing, pada data yang sama. Anda dapat menjalankan masing-masing metode, mengubah parameternya, dan mengikuti prosesnya per langkah, per generasi, atau per iterasi. Setiap run selesai dalam hitungan detik di browser.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <a href="#sim-pam" className="btn-primary">
              Mulai dari simulator PAM <ArrowRight className="h-4 w-4" />
            </a>
            <a href="#sim-compare" className="btn-quiet">
              Bandingkan ketiganya
            </a>
          </div>
          <p className="mt-6 text-[13px] text-sub">Final Project Luaran B · Komputasi Statistika Intensif · Magister Statistika ITS · Gasal 2026</p>
        </div>
        <Landscape />
      </header>

      <Block
        title="Masalahnya: memilih k wakil dari n objek"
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
        <p className="max-w-[68ch] text-[14px] text-sub">Memeriksa semuanya tidak mungkin dilakukan, sehingga dibutuhkan algoritma yang pintar memilih susunan mana yang dicoba.</p>
      </Block>

      <Block
        title="Kenapa PAM bisa tersangkut"
        lead={
          <>
            <p>
              PAM (Partitioning Around Medoids) memulai dari medoid hasil tahap BUILD, lalu pada tahap SWAP mencoba semua pertukaran satu medoid dengan satu non-medoid. Pertukaran hanya diambil bila TD turun. Cara ini cepat dan hasilnya selalu sama, tetapi bersifat <em>serakah</em>.
            </p>
            <p className="mt-3">
              Bayangkan pendaki dalam kabut yang hanya mau melangkah turun. Ia akan berhenti di lembah pertama yang ditemuinya, padahal mungkin ada lembah yang lebih dalam di balik bukit. Lembah pertama itu disebut <strong>optimum lokal</strong>. Risikonya makin besar bila k besar, ukuran klaster timpang, klaster saling tumpang tindih, atau banyak pencilan.
            </p>
          </>
        }
      >
        <p className="max-w-[68ch] text-[14px] text-sub">Ilustrasi di bagian atas halaman menggambarkan ide ini: sumbu datar adalah ruang susunan medoid, sumbu tegak adalah TD. GA dan SA menawarkan dua cara berbeda untuk melewati bukit tersebut.</p>
      </Block>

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
            params="N, G, Pc, Pm, seleksi, elitisme"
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

      <Block title="Perbandingan ketiga metode" lead="Ringkasan perbedaan konsep. Untuk perbandingan angka pada data Anda sendiri, buka halaman Perbandingan head-to-head.">
        <CompareTable />
        <a href="#sim-compare" className="btn-link">
          Buka perbandingan head-to-head <ArrowRight className="h-4 w-4" />
        </a>
      </Block>

      <Block title="Pertanyaan yang dijawab aplikasi ini">
        <dl className="grid max-w-4xl gap-x-10 gap-y-6 md:grid-cols-2">
          <Question q="Apakah GA atau SA memberi TD lebih kecil dari PAM?" a="Jalankan ketiganya pada data dan seed yang sama, dengan anggaran evaluasi setara." href="#sim-compare" link="Perbandingan head-to-head" />
          <Question q="Apakah keunggulan itu konsisten, bukan kebetulan?" a="Ulangi 10 sampai 50 seed, lihat sebaran TD, persentase menang atas PAM, dan uji Wilcoxon." href="#konsistensi" link="Uji konsistensi multi-seed" />
          <Question q="Bagaimana bila mutasi kecil dibanding besar?" a="Sapu nilai Pm (atau N) dan lihat median TD beserta rentang kuartilnya." href="#sensitivitas" link="Sensitivitas parameter" />
          <Question q="Bagaimana bila pendinginan cepat dibanding lambat?" a="Sapu nilai α atau p0 pada SA, atau bandingkan run di riwayat simulator SA." href="#sensitivitas" link="Sensitivitas parameter" />
        </dl>
      </Block>

      <Block title="Alur penelitian">
        <ol className="max-w-3xl space-y-4">
          {[
            ['Data', '8 instance literatur (Ruspini, Iris, Outliers, Wine, Glass, New-Thyroid, Aggregation, Zoo), 4 skenario simulasi, atau CSV milik Anda.'],
            ['Matriks jarak tunggal', 'Jarak Euclidean, Manhattan, atau Simple Matching dihitung sekali dan dipakai bersama oleh PAM, GA, dan SA.'],
            ['Jalankan metode', 'Setiap metode punya simulator sendiri dengan parameter, grafik konvergensi, dan alur proses per langkah.'],
            ['Ukur hasil', 'TD sebagai ukuran utama, ditambah Silhouette, ARI bila label tersedia, jumlah evaluasi TD, dan waktu.'],
            ['Uji ketahanan', 'Ulangi banyak seed dan uji perbedaan dengan Wilcoxon signed-rank berkoreksi Bonferroni.'],
            ['Analisis parameter', 'Ubah satu parameter dalam satu waktu untuk melihat pengaruhnya terhadap kualitas solusi.'],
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

      <Block title="Ukuran yang dipakai">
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
            ['Pilih data', 'Di Langkah 1, pilih instance literatur, bangkitkan data simulasi, atau unggah CSV. Atur k, metrik jarak, standardisasi, dan seed.'],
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

// Ilustrasi lanskap TD: PAM berhenti di lembah lokal, SA melompati bukit, GA menyebar ke banyak lembah
function Landscape() {
  const path = 'M10,70 C40,70 50,150 85,150 C115,150 120,95 150,95 C180,95 185,190 225,195 C262,200 270,110 300,105 C330,100 340,160 370,158 C392,156 400,120 410,118'
  return (
    <figure className="panel p-5">
      <svg viewBox="0 0 420 240" className="w-full" role="img" aria-label="Lanskap TD dengan optimum lokal dan global">
        <line x1="10" y1="225" x2="410" y2="225" stroke="#D9CDBB" />
        <line x1="10" y1="20" x2="10" y2="225" stroke="#D9CDBB" />
        <text x="14" y="16" fontSize="10" fill="#5C6A6B">TD</text>
        <text x="300" y="238" fontSize="10" fill="#5C6A6B">ruang susunan medoid</text>
        <path d={path} fill="none" stroke="#22302F" strokeWidth="2" />
        <circle cx="85" cy="150" r="7" fill={ALGO_COLORS.PAM} />
        <text x="44" y="172" fontSize="11" fill={ALGO_COLORS.PAM} fontWeight="600">PAM berhenti</text>
        <path d="M92,140 C120,40 180,40 218,180" fill="none" stroke={ALGO_COLORS.SA} strokeWidth="1.8" strokeDasharray="5 4" />
        <text x="122" y="52" fontSize="11" fill={ALGO_COLORS.SA} fontWeight="600">SA melompati bukit</text>
        {[150, 225, 300, 370].map((x, i) => (
          <circle key={x} cx={x} cy={[95, 195, 105, 158][i] - 9} r="4.5" fill={ALGO_COLORS.GA} opacity={0.85} />
        ))}
        <text x="300" y="86" fontSize="11" fill={ALGO_COLORS.GA} fontWeight="600">GA menyebar</text>
        <circle cx="225" cy="195" r="5" fill="none" stroke={GOLD} strokeWidth="2" />
        <text x="196" y="215" fontSize="11" fill="#7E5F2C" fontWeight="600">optimum global</text>
      </svg>
      <figcaption className="mt-2 text-[13px] text-sub">Ilustrasi konsep. PAM hanya mau turun sehingga berhenti di lembah pertama. SA sesekali menerima langkah naik. GA memegang banyak calon solusi di lembah berbeda.</figcaption>
    </figure>
  )
}
