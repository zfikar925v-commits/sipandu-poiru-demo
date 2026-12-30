/* SIPANDU POIRU — skrip kecil tanpa pustaka luar. */
(function () {
  'use strict';

  // Laporan: tampilkan isian tanggal sesuai jenis rekap (per tanggal / rentang) dan saringan R10.
  var saringLaporan = document.querySelector('[data-saring-laporan]');
  if (saringLaporan) {
    var aturLaporan = function () {
      var dipilih = saringLaporan.querySelector('input[name="r"]:checked');
      if (!dipilih) return;
      var periode = dipilih.getAttribute('data-periode');
      saringLaporan.querySelectorAll('[data-periode-blok]').forEach(function (b) {
        b.hidden = b.getAttribute('data-periode-blok') !== periode;
      });
      var r10 = saringLaporan.querySelector('[data-saring-r10]');
      if (r10) r10.hidden = dipilih.value !== 'R10';
    };
    saringLaporan.querySelectorAll('input[name="r"]').forEach(function (r) { r.addEventListener('change', aturLaporan); });
    aturLaporan();
  }

  // Ukuran huruf A+ (disimpan di browser ini saja)
  var html = document.documentElement;
  try { if (localStorage.getItem('sipandu-huruf') === 'besar') html.classList.add('huruf-besar'); } catch (e) {}
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-ubah-huruf]');
    if (!t) return;
    html.classList.toggle('huruf-besar');
    var besar = html.classList.contains('huruf-besar');
    t.setAttribute('aria-pressed', besar ? 'true' : 'false');
    try { localStorage.setItem('sipandu-huruf', besar ? 'besar' : 'biasa'); } catch (e2) {}
  });

  // Menu samping di layar kecil
  document.addEventListener('click', function (e) {
    if (e.target.closest('[data-buka-menu]')) { document.body.classList.toggle('menu-terbuka'); return; }
    if (document.body.classList.contains('menu-terbuka') && !e.target.closest('.samping')) {
      document.body.classList.remove('menu-terbuka');
    }
  });

  // Tampilkan / sembunyikan sandi
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-lihat-sandi]');
    if (!t) return;
    var input = document.getElementById(t.getAttribute('data-lihat-sandi'));
    if (!input) return;
    var lihat = input.type === 'password';
    input.type = lihat ? 'text' : 'password';
    t.setAttribute('aria-label', lihat ? 'Sembunyikan sandi' : 'Tampilkan sandi');
  });

  // Konfirmasi sebelum tindakan penting
  document.addEventListener('submit', function (e) {
    var pesan = e.target.getAttribute('data-konfirmasi');
    if (pesan && !window.confirm(pesan)) e.preventDefault();
  });

  // Layanan: tombol salin isian untuk Daftar Online Dukcapil
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-salin]');
    if (!t) return;
    var teks = t.getAttribute('data-salin');
    var tandai = function () {
      t.textContent = 'Tersalin';
      t.classList.add('tersalin');
      setTimeout(function () { t.textContent = 'Salin'; t.classList.remove('tersalin'); }, 1800);
    };
    var caraLama = function () {
      var area = document.createElement('textarea');
      area.value = teks; area.setAttribute('readonly', ''); area.style.position = 'fixed'; area.style.opacity = '0';
      document.body.appendChild(area); area.select();
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (err) { ok = false; }
      area.remove();
      if (ok) tandai(); else window.prompt('Salin teks ini (Ctrl+C):', teks);
    };
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(teks).then(tandai, caraLama);
    } else {
      caraLama();
    }
  });

  // Layanan: unggah langsung setelah berkas dipilih
  document.addEventListener('change', function (e) {
    var t = e.target;
    if (!t.matches || !t.matches('[data-unggah-otomatis]') || !t.files || !t.files.length) return;
    var tombol = t.form.querySelector('button[type="submit"]');
    if (tombol) { tombol.disabled = true; tombol.textContent = 'Mengunggah…'; }
    t.form.submit();
  });

  // Tombol kirim berat: cegah klik ganda
  document.addEventListener('submit', function (e) {
    if (e.defaultPrevented) return;
    var tombol = e.target.querySelector('button[type="submit"][data-tunggu]');
    if (tombol) { tombol.disabled = true; tombol.textContent = tombol.getAttribute('data-tunggu'); }
  });

  // Jam di halaman masuk (WIT)
  var jam = document.querySelector('[data-jam]');
  if (jam) {
    var tulisJam = function () {
      jam.textContent = new Date().toLocaleString('id-ID', {
        timeZone: 'Asia/Jayapura', weekday: 'long', day: 'numeric', month: 'long',
        year: 'numeric', hour: '2-digit', minute: '2-digit'
      }) + ' WIT';
    };
    tulisJam(); setInterval(tulisJam, 30000);
  }

  // Formulir akun: kampung hanya untuk Staf Kampung, email staf mengikuti kampung
  var formAkun = document.querySelector('[data-form-akun]');
  if (formAkun) {
    var blokKampung = formAkun.querySelector('[data-blok-kampung]');
    var pilihKampung = formAkun.querySelector('select[name="kampung_id"]');
    var username = formAkun.querySelector('input[name="username"]');
    var emailLokal = formAkun.querySelector('input[name="email_lokal"]');
    var aturPeran = function () {
      var peran = (formAkun.querySelector('input[name="role"]:checked') || {}).value;
      blokKampung.classList.toggle('tersembunyi', peran !== 'staf_kampung');
    };
    formAkun.addEventListener('change', function (e) {
      if (e.target.name === 'role') aturPeran();
      if (e.target === pilihKampung && pilihKampung.value) {
        var opsi = pilihKampung.options[pilihKampung.selectedIndex];
        var lokal = opsi.getAttribute('data-email');
        if (lokal && !username.dataset.diubah) username.value = lokal;
        if (lokal && !emailLokal.dataset.diubah) emailLokal.value = lokal;
      }
    });
    [username, emailLokal].forEach(function (el) {
      el.addEventListener('input', function () { el.dataset.diubah = '1'; });
    });
    aturPeran();
  }

  // ---------- Formulir penduduk: umur otomatis, bagian khusus anak ----------
  var formPenduduk = document.querySelector('[data-form-penduduk]');
  if (formPenduduk) {
    var lahir = formPenduduk.querySelector('[data-tanggal-lahir]');
    var pratinjau = formPenduduk.querySelector('[data-umur-pratinjau]');
    var blokAnak = formPenduduk.querySelector('[data-blok-anak]');
    var blokNoKia = formPenduduk.querySelector('[data-blok-no-kia]');

    var hitungUmur = function (teks) {
      var b = teks.split('-').map(Number);
      if (b.length !== 3 || !b[0]) return null;
      var kini = new Date();
      var umur = kini.getFullYear() - b[0];
      if (kini.getMonth() + 1 < b[1] || (kini.getMonth() + 1 === b[1] && kini.getDate() < b[2])) umur--;
      return umur;
    };
    var aturUmur = function () {
      var umur = lahir.value ? hitungUmur(lahir.value) : null;
      if (umur === null || umur < 0) {
        pratinjau.textContent = 'Umur dihitung otomatis.';
        blokAnak.hidden = false;
        return;
      }
      var anak = umur < 17;
      var kelompok = umur <= 4 ? 'Balita' : umur <= 16 ? 'Anak' : umur <= 59 ? 'Dewasa' : 'Lansia';
      pratinjau.innerHTML = '';
      var b = document.createElement('b');
      b.textContent = umur + ' tahun';
      pratinjau.append('Umur ', b, ' · kategori ' + (anak ? 'Anak' : 'Dewasa') + ' · kelompok ' + kelompok);
      blokAnak.hidden = !anak;
    };
    var aturKia = function () {
      var ya = formPenduduk.querySelector('[data-punya-kia][value="1"]');
      blokNoKia.hidden = !(ya && ya.checked);
    };
    var blokPendatang = formPenduduk.querySelector('[data-blok-pendatang]');
    var aturMasuk = function () {
      var dipilih = formPenduduk.querySelector('[data-jenis-masuk]:checked');
      blokPendatang.hidden = !(dipilih && dipilih.value === 'pendatang');
    };
    formPenduduk.querySelectorAll('[data-jenis-masuk]').forEach(function (r) { r.addEventListener('change', aturMasuk); });
    aturMasuk();

    lahir.addEventListener('input', aturUmur);
    lahir.addEventListener('change', aturUmur);
    formPenduduk.querySelectorAll('[data-punya-kia]').forEach(function (r) { r.addEventListener('change', aturKia); });
    aturUmur();
    aturKia();

    // Angka saja untuk NIK, No. KK, RT, RW
    ['nik', 'no_kk', 'rt', 'rw', 'no_kia'].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.addEventListener('input', function () {
        var bersih = el.value.replace(/\D/g, '');
        if (bersih !== el.value) el.value = bersih;
      });
    });
  }

  // ---------- Logout otomatis setelah 30 menit tidak dipakai ----------
  var body = document.body;
  var menitMenganggur = parseInt(body.getAttribute('data-menit-menganggur') || '0', 10);
  if (!menitMenganggur) return;

  var urlPing = body.getAttribute('data-url-ping');
  var formKeluar = document.getElementById('form-keluar-otomatis');
  var token = (document.querySelector('meta[name="csrf-token"]') || {}).content;
  var batas = menitMenganggur * 60 * 1000;
  var peringatanSebelum = 2 * 60 * 1000;
  var terakhirAktif = Date.now();
  var terakhirPing = Date.now();
  var kotak = null;

  function ping() {
    terakhirPing = Date.now();
    fetch(urlPing, {
      method: 'POST', credentials: 'same-origin',
      headers: { 'X-CSRF-TOKEN': token, 'X-Requested-With': 'XMLHttpRequest' }
    }).then(function (r) {
      if (r.status === 401 || r.status === 419) window.location.reload();
    }).catch(function () {});
  }

  function aktif() {
    terakhirAktif = Date.now();
    if (kotak) { kotak.remove(); kotak = null; }
    // Perpanjang sesi di server paling sering tiap 5 menit selama pengguna aktif.
    if (Date.now() - terakhirPing > 5 * 60 * 1000) ping();
  }

  ['click', 'keydown', 'scroll', 'touchstart', 'mousemove'].forEach(function (ev) {
    window.addEventListener(ev, aktif, { passive: true });
  });

  function tampilkanPeringatan(sisaDetik) {
    if (!kotak) {
      kotak = document.createElement('div');
      kotak.className = 'peringatan-sesi';
      kotak.setAttribute('role', 'alertdialog');
      kotak.innerHTML = '<strong>Anda akan keluar otomatis</strong>' +
        '<p>Aplikasi tidak dipakai hampir 30 menit. Sisa waktu <b data-sisa></b>.</p>' +
        '<button type="button" class="tombol">Tetap masuk</button>';
      kotak.querySelector('button').addEventListener('click', function () { aktif(); ping(); });
      body.appendChild(kotak);
    }
    var m = Math.floor(sisaDetik / 60), d = sisaDetik % 60;
    kotak.querySelector('[data-sisa]').textContent = m + ':' + (d < 10 ? '0' : '') + d;
  }

  setInterval(function () {
    var diam = Date.now() - terakhirAktif;
    if (diam >= batas) {
      if (formKeluar) formKeluar.submit(); else window.location.reload();
    } else if (diam >= batas - peringatanSebelum) {
      tampilkanPeringatan(Math.ceil((batas - diam) / 1000));
    }
  }, 1000);
})();

// Tombol cetak (mis. halaman Panduan). CSP melarang onclick di HTML.
(function () {
  document.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('[data-cetak]');
    if (t) { e.preventDefault(); window.print(); }
  });
})();

// Menu tarik (lonceng & profil): satu terbuka sekaligus, tutup saat klik di luar atau Esc.
(function () {
  var semua = function () { return document.querySelectorAll('details[data-tarik]'); };
  document.addEventListener('toggle', function (e) {
    if (!e.target.matches || !e.target.matches('details[data-tarik]') || !e.target.open) return;
    semua().forEach(function (d) { if (d !== e.target) d.open = false; });
  }, true);
  document.addEventListener('click', function (e) {
    semua().forEach(function (d) { if (d.open && !d.contains(e.target)) d.open = false; });
  });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    semua().forEach(function (d) { if (d.open) { d.open = false; d.querySelector('summary').focus(); } });
  });
})();
