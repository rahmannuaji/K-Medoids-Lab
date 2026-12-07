# K-Medoids Metaheuristic Lab

Platform web interaktif untuk membandingkan tiga metode *clustering* **K-Medoids** pada fungsi tujuan, matriks jarak, dan seed yang sama:

| Metode | Warna | Sifat |
|---|---|---|
| **PAM** (Partitioning Around Medoids) | `#64748B` | Baseline deterministik (BUILD + SWAP), rentan optimum lokal |
| **GA-K-Medoids** (Genetic Algorithm) | `#2F6F6A` | Berbasis populasi: seleksi, crossover, mutasi, elitisme |
| **SA-K-Medoids** (Simulated Annealing) | `#B85038` | Satu solusi + suhu: tetangga acak, pendinginan geometrik, kriteria Metropolis |

Aplikasi ini adalah **Luaran B** Final Project mata kuliah **Komputasi Statistika Intensif**, Magister Statistika ITS.

---

## 1. Cara Menjalankan (Lokal)

```bash
cd app
npm install
npm run dev        # mode pengembangan di http://localhost:5173
npm run build      # build produksi ke app/dist
npx vitest run     # uji fungsional algoritma
```

> Data *instance* tertanam sebagai JSON di `app/src/data/generated/*.json`.
> Untuk membuat ulang dari data mentah UCI: `node scripts/convert_data.cjs`.

---

## 2. Peta Halaman

Navigasi atas memakai dropdown; setiap halaman punya alamat sendiri (`#sim-ga`, `#konsistensi`, ...).

| Menu | Halaman | Isi |
|---|---|---|
| Beranda | `#beranda` | Masalah K-Medoids, kenapa PAM tersangkut, tiga metode, tabel perbandingan konsep, alur penelitian |
| Simulator | `#sim-pam` | Inisialisasi BUILD/acak, kurva per langkah SWAP, bedah tiap pertukaran |
| | `#sim-ga` | Parameter N, G, seleksi, Kt, Pc, Pm, elitisme; kurva per generasi; bedah satu generasi |
| | `#sim-sa` | Total iterasi, L, α, T0 (otomatis via p0 / manual), Tmin; kurva per iterasi + suhu; bedah satu iterasi |
| | `#sim-compare` | Ketiga metode sekaligus, opsi anggaran evaluasi setara, peringkat dan peta klaster |
| Hasil Eksperimen | `#konsistensi` | 10–50 seed, boxplot TD, CV%, persentase menang vs PAM, uji Wilcoxon + Bonferroni |
| | `#benchmark` | Katalog 8 instance dan angka paper rujukan |
| | `#sensitivitas` | Sapuan satu parameter (Pm, N, α, p0): median dan rentang kuartil TD |
| Metodologi | `#metodologi` | Fungsi tujuan, pseudokode, parameter bawaan, kamus istilah, pustaka |

Setiap simulator mengikuti pola yang sama: **Langkah 1** data dan klaster (dipakai bersama semua halaman; sumber: instance literatur, simulasi kustom, atau unggah CSV), **Langkah 2** parameter, **Langkah 3** hasil dan konvergensi, lalu **Alur** proses dan **Langkah 4** riwayat run.

---

## 3. Arsitektur

```
src/data/generated/*.json ─┐   src/data/simulation.ts   src/data/csv.ts
                           └──────────────┬──────────────────────┘
                                          ▼
                      store/StoreContext.tsx  (data aktif + skala, k, metrik, seed,
                                               parameter PAM/GA/SA, hasil, riwayat)
                                          │ runJobs()  (hooks/useRunner.ts)
                                          ▼
                      worker/runner.ts  (Web Worker: makeProblem → daftar job)
                                          │
                      algorithms/  distance · pam · ga · sa · metrics · stats · pca · rng
                                          │ hasil + log per langkah/generasi/iterasi
                                          ▼
                      scenes/*.tsx  +  components/*  (ECharts)
```

- Satu matriks jarak `D` (Euclidean, Manhattan, atau Simple Matching) dihitung sekali per run dan dipakai ketiga metode, sehingga TD dapat dibandingkan langsung.
- Sumbu-X konvergensi tepat mengikuti input: PAM per langkah SWAP, GA generasi 0..G, SA iterasi 0..total.
- Semua acak memakai Mulberry32 ber-seed: seed sama, hasil sama.
- Uji multi-seed dan sensitivitas memakai mode `lite` (log rinci dibuang) agar ringan.

**Kenapa ada R dan TypeScript?** *(catatan jawaban dosen)*
- **R** dipakai pada tahap kurasi/pra-komputasi untuk memvalidasi hasil `cluster::pam` dan uji statistik; di aplikasi ini representasinya menggantikan dengan dataset UCI klasik dan mesin TypeScript yang reproduksibel.
- **TypeScript/React** dipakai agar mesin algoritma yang sama persis berjalan di browser (Web Worker) tanpa server, sehingga aplikasi dapat di-deploy statis ke GitHub Pages.

---

## 4. Struktur Folder Utama

```
app/src/
├── App.tsx                  # navbar dropdown, routing hash, breadcrumb, footer
├── index.css                # token desain + komponen dasar (panel, btn, field)
├── store/StoreContext.tsx   # state global & preset parameter
├── algorithms/              # mesin PAM / GA / SA + statistik (Wilcoxon)
├── worker/runner.ts         # Web Worker
├── hooks/useRunner.ts       # runJobs + useJob (progres, batal)
├── lib/                     # konstanta warna/format, helper simulator
├── data/                    # instance, simulasi, parser CSV
├── components/              # DataSection, CsvPanel, SimParts, CompareTable, ui, EChart
└── scenes/                  # 9 halaman
```

---

## 5. Panduan Demo Presentasi 3 Menit

1. **Beranda** (0:00): masalah optimum lokal lewat ilustrasi lanskap TD.
2. **Simulator PAM** pada Glass, k = 6 (0:30): BUILD + SWAP dan titik henti PAM.
3. **Simulator GA** (1:00): putar alur satu generasi, naikkan Pm 0,10 → 0,40, bandingkan di riwayat run.
4. **Simulator SA** (1:45): putar alur satu iterasi, tunjukkan langkah memburuk yang diterima saat suhu tinggi.
5. **Perbandingan head-to-head** dengan anggaran setara, lalu **Uji konsistensi** 20 seed dan hasil Wilcoxon (2:20).

---

## 6. Evaluasi & Metrik

| Metrik | Arah baik | Makna awam |
|---|---|---|
| Total Distance (TD) | kecil | total jarak semua titik ke pusatnya |
| Silhouette | → 1 | kejelasan batas antar-klaster |
| Adjusted Rand Index (ARI) | → 1 | kecocokan vs label asli (jika ada) |

---

## 7. Daftar Instance Terkurasi

| ID | n | f | k | Tingkat | Sumber |
|---|---|---|---|---|---|
| ruspini | 75 | 2 | 4 | Mudah | Ruspini (1970) |
| iris | 150 | 4 | 3 | Mudah | Fisher (1936) / UCI |
| outliers | 120 | 2 | 4 | Menengah | Simulasi deterministik |
| wine | 178 | 13 | 3 | Menengah | UCI Wine |
| glass | 214 | 9 | 6 | Menengah | UCI Glass |
| newthyroid | 215 | 5 | 3 | Mudah | UCI Thyroid |
| aggregation | 788 | 2 | 7 | Sulit | Gionis dkk. (2007) |
| zoo | 101 | 16 | 7 | Sulit | UCI Zoo |