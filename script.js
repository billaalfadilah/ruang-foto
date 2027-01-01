// nama menu sama icon, urutannya harus sama
var menu = ["Dashboard", "Manajemen Booking", "Jadwal & Antrean", "Manajemen Ruangan", "Data Pelanggan",
    "Pembayaran & Transaksi", "QR Code & Email", "Manajemen Sesi Foto", "Manajemen Cetak Foto",
    "Penyerahan Hasil Foto", "Paket & Layanan", "Laporan", "Pengaturan"];
var icon = ["grid", "clipboard", "clock", "door-closed", "people", "wallet2", "qr-code",
    "camera", "printer", "box-seam", "tag", "bar-chart", "gear"];

// ====== DATABASE (Supabase) ======
var URL_DB = "https://kwdqzroxsawprilaixkt.supabase.co";
var KUNCI_DB = "sb_publishable_LYzTy0q2XmCuWxAXBVWPHg_YF-n5HTa"; // tempel publishable key di sini
// login tidak diingat, jadi tiap buka web harus masuk lagi
var db = supabase.createClient(URL_DB, KUNCI_DB, { auth: { persistSession: false } });

// isi tabel disimpan sementara di sini setelah diambil dari database
var booking = [], pelanggan = [], paket = [], ruangan = [], aktivitas = [], studio = {};
var halaman = 0; // 0 itu dashboard

// cek hasil dari database, kalau error langsung dilempar
function cek(hasil) {
    if (hasil.error) throw hasil.error;
    return hasil.data;
}

// ambil semua data terbaru dari database
async function muat() {
    // booking diambil sekaligus dengan tabel yang berhubungan
    booking = cek(await db.from("booking")
        .select("*, pelanggan(*), ruangan(*), paket(*), pembayaran(*), akses_email(*), sesi_foto(*), cetak_foto(*), penyerahan(*)")
        .order("id"));
    pelanggan = cek(await db.from("pelanggan").select().order("id"));
    paket = cek(await db.from("paket").select().order("id"));
    ruangan = cek(await db.from("ruangan").select().order("id"));
    aktivitas = cek(await db.from("aktivitas").select().order("id", { ascending: false }).limit(10));
    studio = cek(await db.from("pengaturan").select())[0];
}

// jalankan perubahan, catat di aktivitas, lalu tampilkan data terbaru
async function proses(keterangan, kerja) {
    try {
        await kerja();
        cek(await db.from("aktivitas").insert({ keterangan: keterangan }));
        await muat();
        tutupPopup();
        tampil();
    } catch (e) {
        alert("Gagal: " + e.message);
    }
}

// ubah 1 baris di tabel yang punya kolom booking_id
async function ubahData(namaTabel, idBooking, isi) {
    cek(await db.from(namaTabel).update(isi).eq("booking_id", idBooking));
}

// ====== FUNGSI BANTUAN ======
function ambil(id) {
    return document.getElementById(id);
}

// supaya teks dari database tidak dibaca sebagai kode HTML
function aman(teks) {
    if (teks === null || teks === undefined || teks === "") return "-";
    return String(teks).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

function rupiah(angka) {
    return "Rp " + angka.toLocaleString("id-ID");
}

function waktu(teks) {
    if (!teks) return "-";
    return new Date(teks).toLocaleString("id-ID", { dateStyle: "short", timeStyle: "short" });
}

function sekarang() {
    return new Date().toISOString();
}

function cariBooking(id) {
    return booking.find(function (b) { return b.id == id; });
}

function labelStatus(teks) {
    var warna = "hijau";
    if (["Menunggu", "Belum", "Belum Bayar", "Dipesan"].includes(teks)) warna = "kuning";
    if (["Berlangsung", "Digunakan"].includes(teks)) warna = "biru";
    if (["Gagal", "Batal", "Perbaikan"].includes(teks)) warna = "merah";
    return "<span class='pil " + warna + "'>" + teks + "</span>";
}

function tombol(teks, aksi) {
    return "<button class='btn btn-sm btn-outline-dark me-1' onclick=\"" + aksi + "\">" + teks + "</button>";
}

function tabel(judul, baris) {
    var isi = "<div class='kotak table-responsive mb-3'><table class='table table-hover'><tr>";
    for (var i = 0; i < judul.length; i++) isi += "<th>" + judul[i] + "</th>";
    isi += "</tr>";
    for (var j = 0; j < baris.length; j++) {
        isi += "<tr><td>" + baris[j].join("</td><td>") + "</td></tr>";
    }
    if (baris.length == 0) isi += "<tr><td colspan='" + judul.length + "' class='abu'>Belum ada data</td></tr>";
    return isi + "</table></div>";
}

function kartu(namaIcon, label, nilai) {
    return "<div class='col-6 col-xl-3'><div class='kotak'><div class='ikon'><i class='bi bi-" + namaIcon +
        "'></i></div><div class='abu'>" + label + "</div><div class='angka'>" + nilai + "</div></div></div>";
}

// ====== RINGKASAN ======
function statusRuang(r) {
    if (!r.aktif) return "Perbaikan";
    var hasil = "Tersedia";
    for (var i = 0; i < booking.length; i++) {
        var b = booking[i];
        if (b.ruangan_id != r.id || b.status == "Batal") continue;
        if (b.sesi_foto.status == "Berlangsung") return "Digunakan";
        if (b.sesi_foto.status == "Menunggu" && b.pembayaran.status == "Lunas") hasil = "Dipesan";
    }
    return hasil;
}

// total uang yang sudah lunas, saring = syarat tambahan (boleh kosong)
function totalLunas(saring) {
    var total = 0;
    for (var i = 0; i < booking.length; i++) {
        var b = booking[i];
        if (b.pembayaran.status == "Lunas" && (!saring || saring(b))) total += b.pembayaran.jumlah;
    }
    return total;
}

function statistik() {
    var aktif = booking.filter(function (b) { return b.status != "Batal"; }).length;
    var jalan = booking.filter(function (b) { return b.sesi_foto.status == "Berlangsung"; }).length;
    var kosong = ruangan.filter(function (r) { return statusRuang(r) == "Tersedia"; }).length;
    return "<div class='row g-3 mb-3'>" + kartu("calendar", "Total booking", aktif) +
        kartu("wallet2", "Total pendapatan", rupiah(totalLunas())) + kartu("clock", "Sesi berlangsung", jalan) +
        kartu("door-closed", "Ruangan tersedia", kosong + " / " + ruangan.length) + "</div>";
}

function kamar() {
    var isi = "<div class='row g-3 mb-3'>";
    for (var i = 0; i < ruangan.length; i++) {
        var r = ruangan[i];
        isi += "<div class='col-6 col-xl-3'><div class='kotak'><h6>" + aman(r.nama) + "</h6><p class='abu'>" +
            aman(r.tema) + "<br>Maks. " + r.kapasitas + " orang</p>" + labelStatus(statusRuang(r)) + "<div class='mt-3'>" +
            tombol(r.aktif ? "Set perbaikan" : "Aktifkan", "gantiRuang(" + r.id + ")") + "</div></div></div>";
    }
    return isi + "</div>";
}

// ====== TABEL PER HALAMAN ======
function isiTabel() {
    var kata = ambil("cari") ? ambil("cari").value.toLowerCase() : "";
    var judul = ["Kode", "Pelanggan", "Ruangan", "Paket", "Jadwal", "Total", "Status", "Aksi"];
    if (halaman == 4) judul = ["Nama", "No HP", "Email", "Jumlah Booking", "Total Belanja", "Aksi"];
    if (halaman == 5) judul = ["Kode", "Pelanggan", "Total", "Metode", "Waktu Bayar", "Status", "Aksi"];
    if (halaman == 6) judul = ["Pelanggan", "Kode Akses", "Email Tujuan", "Waktu Kirim", "Status", "Aksi"];
    if (halaman == 7) judul = ["Pelanggan", "Ruangan", "Mulai", "Selesai", "Sisa Waktu", "Sesi", "Aksi"];
    if (halaman == 8) judul = ["Pelanggan", "Jumlah Foto", "Waktu Cetak", "Status", "Aksi"];
    if (halaman == 9) judul = ["Pelanggan", "Cetak", "Penerima", "Waktu Ambil", "Status", "Aksi"];

    var baris = [];
    if (halaman == 4) {
        pelanggan.forEach(function (p) {
            if (!p.nama.toLowerCase().includes(kata)) return;
            var milik = booking.filter(function (b) { return b.pelanggan_id == p.id; });
            baris.push([aman(p.nama), aman(p.hp), aman(p.email), milik.length,
            rupiah(totalLunas(function (b) { return b.pelanggan_id == p.id; })),
            tombol("Ubah", "formPelanggan(" + p.id + ")")]);
        });
        ambil("area").innerHTML = tabel(judul, baris);
        return;
    }

    booking.forEach(function (b) {
        if (!b.pelanggan.nama.toLowerCase().includes(kata)) return;
        var nama = aman(b.pelanggan.nama);
        var bayar = b.pembayaran, email = b.akses_email, sesi = b.sesi_foto, cetak = b.cetak_foto, serah = b.penyerahan;
        var batal = b.status == "Batal";
        var aksi = "";

        if (halaman <= 2) {
            if (halaman == 2 && (sesi.status == "Selesai" || batal)) return;
            var st = sesi.status;
            if (bayar.status != "Lunas") st = "Belum Bayar";
            if (batal) st = "Batal";
            aksi = tombol("Detail", "detail(" + b.id + ")");
            if (halaman == 1 && !batal && bayar.status != "Lunas") aksi += tombol("Batalkan", "batalkan(" + b.id + ")");
            baris.push([email.kode, nama, aman(b.ruangan.nama), aman(b.paket.nama), b.tanggal + " " + aman(b.jam),
            rupiah(bayar.jumlah), labelStatus(st), aksi]);
            return;
        }
        if (batal) return; // booking batal tidak perlu diproses lagi

        if (halaman == 5) {
            if (bayar.status != "Lunas") aksi = tombol("Verifikasi", "formBayar(" + b.id + ")");
            baris.push([email.kode, nama, rupiah(bayar.jumlah), aman(bayar.metode), waktu(bayar.dibayar_pada),
            labelStatus(bayar.status), aksi || "-"]);
        } else if (halaman == 6) {
            if (bayar.status == "Lunas") aksi = tombol(email.status == "Terkirim" ? "Kirim ulang" : "Kirim", "kirim(" + b.id + ")");
            baris.push([nama, email.kode, aman(b.pelanggan.email), waktu(email.dikirim_pada), labelStatus(email.status), aksi || "-"]);
        } else if (halaman == 7) {
            var sisa = "-";
            if (sesi.status == "Berlangsung") {
                var detik = Math.max(0, Math.round((new Date(sesi.selesai_pada) - Date.now()) / 1000));
                sisa = Math.floor(detik / 60) + " menit " + (detik % 60) + " detik";
                aksi = tombol("Akhiri", "akhiri(" + b.id + ")");
            }
            if (sesi.status == "Menunggu" && email.status == "Terkirim") aksi = tombol("Scan QR", "mulai(" + b.id + ")");
            baris.push([nama, aman(b.ruangan.nama), waktu(sesi.mulai_pada), waktu(sesi.selesai_pada), sisa,
                labelStatus(sesi.status), aksi || "-"]);
        } else if (halaman == 8) {
            if (sesi.status != "Selesai") return;
            if (cetak.status != "Dicetak") aksi = tombol("Cetak", "cetakFoto(" + b.id + ")");
            baris.push([nama, cetak.jumlah + " lembar", waktu(cetak.dicetak_pada), labelStatus(cetak.status), aksi || "-"]);
        } else if (halaman == 9) {
            if (sesi.status != "Selesai") return;
            if (cetak.status == "Dicetak" && serah.status == "Belum") aksi = tombol("Serahkan", "serahkan(" + b.id + ")");
            baris.push([nama, labelStatus(cetak.status), aman(serah.penerima), waktu(serah.diserahkan_pada),
                labelStatus(serah.status), aksi || "-"]);
        }
    });
    ambil("area").innerHTML = tabel(judul, baris);
}

// ====== TAMPILAN ======
function tampil() {
    var daftar = "";
    for (var i = 0; i < menu.length; i++) {
        if (i == 0) daftar += "<div class='grup'>UTAMA</div>";
        if (i == 1) daftar += "<div class='grup'>OPERASIONAL</div>";
        if (i == 10) daftar += "<div class='grup'>STUDIO</div>";
        var kelas = i == halaman ? "menu aktif" : "menu";
        daftar += "<button class='" + kelas + "' onclick='pindah(" + i + ")'><i class='bi bi-" + icon[i] + " me-2'></i>" + menu[i] + "</button>";
    }
    ambil("daftarMenu").innerHTML = daftar;
    ambil("jejak").innerHTML = menu[halaman];
    ambil("judul").innerHTML = menu[halaman];
    ambil("ket").innerHTML = aman(studio.nama_studio) + " - " + menu[halaman];

    var konten = ambil("konten");
    var cari = "<input type='text' id='cari' class='form-control mb-3' placeholder='Cari pelanggan...' onkeyup='isiTabel()'>";

    if (halaman == 3) {
        konten.innerHTML = kamar();
    } else if (halaman == 10) {
        konten.innerHTML = tombol("+ Tambah Paket", "formPaket()") + "<br><br>" + tabel(["Paket", "Durasi", "Cetak", "Harga", "Aksi"],
            paket.map(function (p) {
                return [aman(p.nama), p.durasi + " menit", p.cetak + " lembar", rupiah(p.harga), tombol("Ubah", "formPaket(" + p.id + ")")];
            }));
    } else if (halaman == 11) {
        konten.innerHTML = laporan();
    } else if (halaman == 12) {
        konten.innerHTML = "<div class='kotak'>" + input("sNama", "Nama Studio", studio.nama_studio) +
            input("sEmail", "Email", studio.email) + input("sTelepon", "Telepon", studio.telepon) +
            input("sAlamat", "Alamat", studio.alamat) + tombol("Simpan", "simpanPengaturan()") + "</div>";
    } else {
        var atas = halaman == 0 ? statistik() : "";
        if (halaman == 1) atas = tombol("+ Tambah Booking", "formBooking()") + "<br><br>";
        konten.innerHTML = atas + cari + "<div id='area'></div>" +
            (halaman == 0 ? "<h5 class='mt-4'>Status Ruangan</h5>" + kamar() : "");
        isiTabel();
    }
}

function laporan() {
    var perPaket = paket.map(function (p) {
        function punya(b) { return b.paket_id == p.id; }
        var jumlah = booking.filter(function (b) { return punya(b) && b.status != "Batal"; }).length;
        return [aman(p.nama), jumlah, rupiah(totalLunas(punya))];
    });
    var perMetode = ["QRIS", "Tunai", "Transfer"].map(function (m) {
        return [m, rupiah(totalLunas(function (b) { return b.pembayaran.metode == m; }))];
    });
    return statistik() + "<h5>Pendapatan per paket</h5>" + tabel(["Paket", "Jumlah Booking", "Pendapatan"], perPaket) +
        "<h5>Pendapatan per metode bayar</h5>" + tabel(["Metode", "Pendapatan"], perMetode) +
        "<h5>Aktivitas terbaru</h5>" + tabel(["Waktu", "Keterangan"],
            aktivitas.map(function (a) { return [waktu(a.waktu), aman(a.keterangan)]; }));
}

function pindah(i) {
    halaman = i;
    ambil("samping").classList.remove("buka");
    tampil();
}

function bukaSidebar() {
    ambil("samping").classList.toggle("buka");
}

// ====== POPUP DAN FORM ======
function popup(judul, isi) {
    ambil("popupJudul").innerHTML = judul;
    ambil("popupIsi").innerHTML = isi;
    bootstrap.Modal.getOrCreateInstance(ambil("popup")).show();
}

function tutupPopup() {
    bootstrap.Modal.getOrCreateInstance(ambil("popup")).hide();
}

function input(id, label, nilai) {
    var isi = nilai === undefined || nilai === null ? "" : aman(nilai);
    if (nilai === "") isi = "";
    return "<label>" + label + "</label><input id='" + id + "' class='form-control mb-3' value='" + isi + "'>";
}

function pilihan(id, label, daftar) {
    var isi = "<label>" + label + "</label><select id='" + id + "' class='form-select mb-3'>";
    daftar.forEach(function (d) { isi += "<option value='" + d[0] + "'>" + d[1] + "</option>"; });
    return isi + "</select>";
}

function nilai(id) {
    return ambil(id).value.trim();
}

function detail(id) {
    var b = cariBooking(id);
    popup("Detail Booking " + b.akses_email.kode, tabel(["Keterangan", "Isi"], [
        ["Nama", aman(b.pelanggan.nama)], ["No HP", aman(b.pelanggan.hp)], ["Email", aman(b.pelanggan.email)],
        ["Ruangan", aman(b.ruangan.nama)], ["Paket", aman(b.paket.nama)], ["Jadwal", b.tanggal + " " + aman(b.jam)],
        ["Total", rupiah(b.pembayaran.jumlah)], ["Pembayaran", labelStatus(b.pembayaran.status)],
        ["Email akses", labelStatus(b.akses_email.status)], ["Sesi", labelStatus(b.sesi_foto.status)],
        ["Cetak", labelStatus(b.cetak_foto.status)], ["Penyerahan", labelStatus(b.penyerahan.status)]
    ]));
}

// ====== BOOKING ======
function formBooking() {
    popup("Tambah Booking", input("bNama", "Nama pelanggan", "") + input("bHp", "No HP", "") + input("bEmail", "Email", "") +
        pilihan("bPaket", "Paket", paket.map(function (p) { return [p.id, aman(p.nama) + " - " + rupiah(p.harga)]; })) +
        pilihan("bRuang", "Ruangan", ruangan.filter(function (r) { return r.aktif; }).map(function (r) { return [r.id, aman(r.nama)]; })) +
        input("bJam", "Jam (contoh 16:00)", "16:00") + tombol("Simpan", "tambahBooking()"));
}

function tambahBooking() {
    var nama = nilai("bNama"), hp = nilai("bHp"), email = nilai("bEmail"), jam = nilai("bJam");
    var idPaket = nilai("bPaket"), idRuang = nilai("bRuang");
    if (!nama || !hp || !jam) return alert("Nama, No HP, dan jam harus diisi");
    proses("Booking baru: " + nama, async function () {
        // kalau nomor HP sudah ada, pakai pelanggan lama
        var orang = pelanggan.find(function (p) { return p.hp == hp; });
        if (!orang) orang = cek(await db.from("pelanggan").insert({ nama: nama, hp: hp, email: email }).select().single());
        cek(await db.from("booking").insert({ pelanggan_id: orang.id, ruangan_id: idRuang, paket_id: idPaket, jam: jam }));
    });
}

function batalkan(id) {
    if (!confirm("Batalkan booking ini?")) return;
    proses("Booking dibatalkan: " + cariBooking(id).pelanggan.nama, async function () {
        cek(await db.from("booking").update({ status: "Batal" }).eq("id", id));
    });
}

// ====== PELANGGAN, RUANGAN, PAKET, PENGATURAN ======
function formPelanggan(id) {
    var p = pelanggan.find(function (x) { return x.id == id; });
    popup("Ubah Pelanggan", input("pNama", "Nama", p.nama) + input("pHp", "No HP", p.hp) +
        input("pEmail", "Email", p.email || "") + tombol("Simpan", "simpanPelanggan(" + id + ")"));
}

function simpanPelanggan(id) {
    var isi = { nama: nilai("pNama"), hp: nilai("pHp"), email: nilai("pEmail") };
    if (!isi.nama || !isi.hp) return alert("Nama dan No HP harus diisi");
    proses("Data pelanggan diubah: " + isi.nama, async function () {
        cek(await db.from("pelanggan").update(isi).eq("id", id));
    });
}

function gantiRuang(id) {
    var r = ruangan.find(function (x) { return x.id == id; });
    proses("Status " + r.nama + " diubah", async function () {
        cek(await db.from("ruangan").update({ aktif: !r.aktif }).eq("id", id));
    });
}

function formPaket(id) {
    var p = paket.find(function (x) { return x.id == id; }) || { nama: "", durasi: 15, cetak: 4, harga: "" };
    popup(id ? "Ubah Paket" : "Tambah Paket", input("kNama", "Nama paket", p.nama) + input("kDurasi", "Durasi (menit)", p.durasi) +
        input("kCetak", "Jumlah cetak", p.cetak) + input("kHarga", "Harga", p.harga) + tombol("Simpan", "simpanPaket(" + (id || 0) + ")"));
}

function simpanPaket(id) {
    var isi = { nama: nilai("kNama"), durasi: Number(nilai("kDurasi")), cetak: Number(nilai("kCetak")), harga: Number(nilai("kHarga")) };
    if (!isi.nama || !(isi.durasi > 0) || !(isi.cetak > 0) || !(isi.harga > 0)) return alert("Isi semua kolom dengan benar");
    proses("Paket disimpan: " + isi.nama, async function () {
        if (id) cek(await db.from("paket").update(isi).eq("id", id));
        else cek(await db.from("paket").insert(isi));
    });
}

function simpanPengaturan() {
    var isi = { nama_studio: nilai("sNama"), email: nilai("sEmail"), telepon: nilai("sTelepon"), alamat: nilai("sAlamat") };
    if (!isi.nama_studio) return alert("Nama studio harus diisi");
    proses("Pengaturan studio diubah", async function () {
        cek(await db.from("pengaturan").update(isi).eq("id", 1));
    });
}

// ====== PEMBAYARAN, EMAIL, SESI, CETAK, SERAH ======
function formBayar(id) {
    var b = cariBooking(id);
    popup("Verifikasi Pembayaran", "<p>" + aman(b.pelanggan.nama) + " : <b>" + rupiah(b.pembayaran.jumlah) + "</b></p>" +
        pilihan("metode", "Metode bayar", [["QRIS", "QRIS"], ["Tunai", "Tunai"], ["Transfer", "Transfer"]]) +
        tombol("Lunas", "bayar(" + id + ",'Lunas')") + tombol("Gagal", "bayar(" + id + ",'Gagal')"));
}

function bayar(id, status) {
    var metode = nilai("metode");
    proses("Pembayaran " + status + ": " + cariBooking(id).pelanggan.nama, async function () {
        await ubahData("pembayaran", id, { status: status, metode: metode, dibayar_pada: status == "Lunas" ? sekarang() : null });
    });
}

function kirim(id) { // simulasi, belum kirim email sungguhan
    proses("Email akses dikirim: " + cariBooking(id).pelanggan.nama, async function () {
        await ubahData("akses_email", id, { status: "Terkirim", dikirim_pada: sekarang() });
    });
}

function mulai(id) {
    var b = cariBooking(id);
    var status = statusRuang(b.ruangan);
    if (status == "Digunakan" || status == "Perbaikan") return alert("Ruangan sedang " + status.toLowerCase());
    var selesai = new Date(Date.now() + b.paket.durasi * 60000).toISOString();
    proses("Sesi dimulai: " + b.pelanggan.nama, async function () {
        await ubahData("sesi_foto", id, { status: "Berlangsung", mulai_pada: sekarang(), selesai_pada: selesai });
    });
}

function akhiri(id) {
    proses("Sesi selesai: " + cariBooking(id).pelanggan.nama, async function () {
        await ubahData("sesi_foto", id, { status: "Selesai", selesai_pada: sekarang() });
    });
}

function cetakFoto(id) {
    proses("Foto dicetak: " + cariBooking(id).pelanggan.nama, async function () {
        await ubahData("cetak_foto", id, { status: "Dicetak", dicetak_pada: sekarang() });
    });
}

function serahkan(id) {
    var nama = cariBooking(id).pelanggan.nama;
    var penerima = prompt("Nama penerima :", nama);
    if (!penerima) return;
    proses("Hasil diserahkan: " + nama, async function () {
        await ubahData("penyerahan", id, { status: "Diserahkan", penerima: penerima, diserahkan_pada: sekarang() });
    });
}

function notifikasi() {
    var isi = "";
    booking.forEach(function (b) {
        if (b.status == "Batal") return;
        var masalah = [];
        if (b.pembayaran.status == "Gagal") masalah.push("pembayaran gagal");
        if (b.akses_email.status == "Gagal") masalah.push("email gagal");
        if (b.cetak_foto.status == "Gagal") masalah.push("cetak gagal");
        if (masalah.length) isi += "<p>" + aman(b.pelanggan.nama) + " : " + masalah.join(", ") + "</p>";
    });
    popup("Notifikasi", isi || "Tidak ada gangguan");
}

// ====== MULAI ======
ambil("tanggal").innerHTML = new Date().toLocaleDateString("id-ID");

// tiap 1 detik: akhiri sesi yang waktunya habis, dan perbarui hitung mundur
function jalanTimer() {
    var ada = false;
    booking.forEach(function (b) {
        var sesi = b.sesi_foto;
        if (sesi.status != "Berlangsung") return;
        ada = true;
        if (new Date(sesi.selesai_pada) <= Date.now()) {
            sesi.status = "Selesai";
            ubahData("sesi_foto", b.id, { status: "Selesai" }).catch(function (e) { console.log(e.message); });
        }
    });
    if (ada && halaman == 7) isiTabel();
}

async function mulaiAplikasi() {
    ambil("konten").innerHTML = "Memuat data...";
    try {
        await muat();
    } catch (e) {
        ambil("konten").innerHTML = "Gagal terhubung ke database: " + aman(e.message);
        return;
    }
    tampil();
    setInterval(jalanTimer, 1000);
}

// ====== LOGIN ======
function bukaDashboard() {
    ambil("login").classList.add("d-none"); // sembunyikan form login
    mulaiAplikasi();
}

async function masuk(e) {
    e.preventDefault(); // biar halaman tidak reload
    var hasil = await db.auth.signInWithPassword({ email: nilai("lEmail"), password: ambil("lPassword").value });
    if (hasil.error) {
        ambil("pesan").innerHTML = "Email atau password salah";
        return;
    }
    bukaDashboard();
}

async function keluar() {
    await db.auth.signOut();
    location.reload();
}

// kalau sebelumnya sudah login, langsung buka dashboard
db.auth.getSession().then(function (hasil) {
    if (hasil.data.session) bukaDashboard();
});
