-- login admin: data tidak dihapus, cuma izinnya diganti

-- yang belum login tidak boleh akses
revoke all on pengaturan, ruangan, paket, pelanggan, booking, pembayaran,
    akses_email, sesi_foto, cetak_foto, penyerahan, aktivitas from anon;

-- yang sudah login boleh lihat, tambah, ubah
grant select, insert, update on pengaturan, ruangan, paket, pelanggan, booking, pembayaran,
    akses_email, sesi_foto, cetak_foto, penyerahan, aktivitas to authenticated;

-- tabel pengaturan
drop policy if exists "demo" on pengaturan;
drop policy if exists "admin" on pengaturan;
create policy "admin" on pengaturan for all to authenticated using (true) with check (true);

-- tabel ruangan
drop policy if exists "demo" on ruangan;
drop policy if exists "admin" on ruangan;
create policy "admin" on ruangan for all to authenticated using (true) with check (true);

-- tabel paket
drop policy if exists "demo" on paket;
drop policy if exists "admin" on paket;
create policy "admin" on paket for all to authenticated using (true) with check (true);

-- tabel pelanggan
drop policy if exists "demo" on pelanggan;
drop policy if exists "admin" on pelanggan;
create policy "admin" on pelanggan for all to authenticated using (true) with check (true);

-- tabel booking
drop policy if exists "demo" on booking;
drop policy if exists "admin" on booking;
create policy "admin" on booking for all to authenticated using (true) with check (true);

-- tabel pembayaran
drop policy if exists "demo" on pembayaran;
drop policy if exists "admin" on pembayaran;
create policy "admin" on pembayaran for all to authenticated using (true) with check (true);

-- tabel akses_email
drop policy if exists "demo" on akses_email;
drop policy if exists "admin" on akses_email;
create policy "admin" on akses_email for all to authenticated using (true) with check (true);

-- tabel sesi_foto
drop policy if exists "demo" on sesi_foto;
drop policy if exists "admin" on sesi_foto;
create policy "admin" on sesi_foto for all to authenticated using (true) with check (true);

-- tabel cetak_foto
drop policy if exists "demo" on cetak_foto;
drop policy if exists "admin" on cetak_foto;
create policy "admin" on cetak_foto for all to authenticated using (true) with check (true);

-- tabel penyerahan
drop policy if exists "demo" on penyerahan;
drop policy if exists "admin" on penyerahan;
create policy "admin" on penyerahan for all to authenticated using (true) with check (true);

-- tabel aktivitas
drop policy if exists "demo" on aktivitas;
drop policy if exists "admin" on aktivitas;
create policy "admin" on aktivitas for all to authenticated using (true) with check (true);
