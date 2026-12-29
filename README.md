# Ruang Foto - Dashboard Admin Studio Foto

Website panel admin untuk studio foto: booking, antrean, ruangan, pembayaran, sesi foto, cetak, dan laporan.

**Link website:** (tempel link GitHub Pages di sini)

## Teknologi
- HTML, CSS, JavaScript
- Bootstrap 5
- Supabase (database PostgreSQL online)
- GitHub Pages (hosting)

## Isi file
| File | Fungsi |
|---|---|
| index.html | Kerangka halaman |
| style.css | Tampilan |
| script.js | Logika dan koneksi database |
| database.sql | Perintah membuat tabel di Supabase |

## Database (11 tabel)
`pelanggan`, `ruangan`, `paket`, `booking`, `pembayaran`, `akses_email`, `sesi_foto`, `cetak_foto`, `penyerahan`, `aktivitas`, `pengaturan`

Tabel `booking` terhubung ke `pelanggan`, `ruangan`, dan `paket`. Setiap booking punya satu baris pembayaran, email akses, sesi, cetak, dan penyerahan.

Catatan: ini proyek latihan tanpa login, isinya data contoh.
