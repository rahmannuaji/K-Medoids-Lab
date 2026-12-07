# K-Medoids Metaheuristic Lab

Platform komputasi interaktif berbasis web untuk mengevaluasi dan membandingkan algoritma *Partitioning Around Medoids* (PAM) sebagai *baseline* deterministik terhadap dua pendekatan metaheuristik, yaitu *Genetic Algorithm K-Medoids* (GA-K-Medoids) dan *Simulated Annealing K-Medoids* (SA-K-Medoids). Aplikasi ini dikembangkan sebagai Luaran B pada mata kuliah **Komputasi Statistika Intensif**, Program Magister Statistika, Institut Teknologi Sepuluh Nopember (ITS).

## Ringkasan Ilmiah

Permasalahan *clustering* K-Medoids bertujuan memilih himpunan $k$ objek perwakilan (medoid) $M \subset \{1, \dots, n\}$ yang meminimumkan fungsi tujuan *total distance* ($TD$):

$$TD(M) = \sum_{i=1}^{n} \min_{m \in M} D(i, m)$$

dengan $D$ menyatakan matriks jarak antarobjek (Euclidean, Manhattan, atau *Simple Matching*). Algoritma PAM klasik bekerja melalui tahap inisialisasi *BUILD* dan pertukaran serakah (*SWAP*) sehingga rentan terjebak pada optimum lokal (*local optima*), terutama pada struktur data dengan klaster tidak seimbang, jumlah klaster besar, atau keberadaan pencilan.

Platform ini membandingkan tiga metode tersebut pada matriks jarak $D$ dan pembangkit bilangan acak ber-*seed* (*Mulberry32*) yang identik:

| Metode | Jenis Pencarian | Mekanisme Utama |
|---|---|---|
| PAM | Deterministik | Pencarian lokal serakah (*BUILD* dan *SWAP*) yang hanya menerima pertukaran jika $TD$ turun. |
| GA-K-Medoids | Populasi | Kromosom berisi $k$ indeks medoid dengan seleksi turnamen, *crossover*, mutasi, dan elitisme. |
| SA-K-Medoids | Trajektori dan suhu | Pertukaran tetangga acak dengan kriteria Metropolis $\exp(-\Delta / T)$ dan pendinginan geometrik. |

Untuk keperluan validasi eksperimental, aplikasi menyediakan modul perbandingan beranggaran evaluasi setara, uji konsistensi multi-*seed* (dilengkapi sebaran $TD$, koefisien variasi, serta uji peringkat bertanda Wilcoxon dengan koreksi Bonferroni), analisis sensitivitas parameter, evaluasi koefisien *Silhouette* dan *Adjusted Rand Index* (ARI), serta katalog delapan *instance* uji klasik dan opsi unggah berkas CSV. Seluruh komputasi dijalankan pada sisi klien melalui *Web Worker* (TypeScript, React, Vite, dan ECharts).

## Struktur Folder

```text
.
├── .github/
│   └── workflows/
│       └── deploy.yml              # Alur CI/CD GitHub Actions untuk build dan deploy ke GitHub Pages
├── PAPER/
│   └── 05_K_Medoids/               # Kumpulan artikel ilmiah rujukan K-Medoids, PAM, GA, dan SA
│       ├── Brito2022_BRKGA_GA-KMedoids_RAIRO.pdf
│       ├── Saha2008_GA_dan_SA_vs_KMedoids_IMECS.pdf
│       ├── Schubert2021_FastPAM_FasterPAM_arXiv.pdf
│       └── vanDuinen2026_SA_vs_KMedoids_arXiv.pdf
├── app/                            # Kode sumber aplikasi web interaktif (Vite + React + TypeScript)
│   ├── scripts/
│   │   └── convert_data.cjs        # Skrip konversi dataset mentah UCI ke format JSON
│   ├── src/
│   │   ├── algorithms/             # Implementasi PAM, GA, SA, jarak, metrik, PCA, PRNG, dan uji statistik
│   │   ├── components/             # Komponen antarmuka, panel input data/CSV, tabel, dan grafik ECharts
│   │   ├── data/                   # Generator simulasi, parser CSV, dan JSON instance terkurasi (generated/)
│   │   ├── hooks/                  # Pengelola eksekusi job dan status progres Web Worker
│   │   ├── lib/                    # Konstanta warna metode, pemformat angka, dan utilitas simulasi
│   │   ├── scenes/                 # Sembilan halaman utama (Beranda, Simulator, Eksperimen, Metodologi)
│   │   ├── store/                  # Manajemen state global dan parameter bawaan (StoreContext)
│   │   ├── worker/                 # Eksekutor komputasi paralel di latar belakang (runner.ts)
│   │   ├── App.tsx                 # Kerangka navigasi dan perutean berbasis hash
│   │   └── main.tsx                # Titik masuk aplikasi React
│   ├── .gitignore                  # Pengecualian dependensi lokal (node_modules/), hasil build (dist/), dan .rawdata/
│   ├── index.html                  # Dokumen HTML utama
│   ├── package.json                # Daftar dependensi dan skrip NPM (dev, build, preview, test)
│   ├── tailwind.config.js          # Konfigurasi utilitas gaya Tailwind CSS
│   ├── tsconfig.json               # Konfigurasi kompilator TypeScript
│   ├── vite.config.ts              # Konfigurasi bundler Vite (base './' untuk GitHub Pages)
│   └── README.md                   # Dokumentasi teknis singkat dan panduan demo aplikasi
└── README.md                       # Dokumentasi utama repositori
```

## Eksekusi Lokal

Prasyarat: Node.js (disarankan versi 20 ke atas sesuai konfigurasi alur kerja GitHub Actions).

```bash
cd app
npm install
npm run dev        # Menjalankan server pengembangan lokal
npm run build      # Membangun berkas produksi ke app/dist
npx vitest run     # Menjalankan pengujian unit algoritma
```

## Rujukan Utama

- Brito, J. A., Semaan, G., & Fadel, A. (2022). The effective BRKGA algorithm for the k-medoids clustering problem. *RAIRO - Operations Research*, 56(4), 3137-3153.
- Saha, I., & Mukhopadhyay, A. (2008). Genetic algorithm and simulated annealing based approaches to categorical data clustering. *Proceedings of IMECS*, Vol. I, 534-539.
- Schubert, E., & Rousseeuw, P. J. (2021). Fast and eager k-medoids clustering: O(k) runtime improvement of the PAM, CLARA, and CLARANS algorithms. *arXiv:2008.05171*.
- van Duinen, B., van der Wiel, K., Thorey, J., & Stoop, L. (2026). Bridging the climate to energy data gap: Simulated annealing for representative climate year selection. *arXiv:2605.15958* (pracetak).
