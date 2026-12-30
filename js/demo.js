/* Demo statis: formulir dan tautan yang butuh server memakai contoh yang sudah disiapkan. */
(function () {
  var kotak, jeda;
  function pesan(teks) {
    if (!kotak) {
      kotak = document.createElement('div');
      kotak.className = 'pesan-demo';
      kotak.setAttribute('role', 'status');
      document.body.appendChild(kotak);
    }
    kotak.textContent = teks;
    kotak.classList.add('tampil');
    clearTimeout(jeda);
    jeda = setTimeout(function () { kotak.classList.remove('tampil'); }, 3600);
  }

  document.addEventListener('click', function (e) {
    var a = e.target.closest('a[data-demo-belum]');
    if (!a) return;
    e.preventDefault();
    pesan('Di aplikasi sebenarnya, tombol ini menjalankan prosesnya. Di demo ini tidak ada data yang diubah.');
  });

  // Unggah berkas otomatis (Layanan) tidak dijalankan di demo.
  document.addEventListener('change', function (e) {
    var t = e.target;
    if (!t.matches || !t.matches('[data-unggah-otomatis]')) return;
    e.stopImmediatePropagation();
    t.value = '';
    pesan('Di aplikasi sebenarnya, berkas langsung terunggah ke pengajuan. Di demo ini berkas tidak dikirim.');
  }, true);

  document.addEventListener('submit', function (e) {
    var f = e.target;
    if (f.hasAttribute('data-form-masuk')) return; // halaman masuk demo menuju beranda
    e.preventDefault();
    var tujuan = f.getAttribute('action') || '';

    if (/index\.html$/.test(tujuan)) { window.location.href = tujuan; return; }

    // Laporan: tampilkan pratinjau rekap yang dipilih, atau buka PDF contoh.
    if (/\.pdf$/.test(tujuan)) {
      window.open(tujuan, '_blank', 'noopener');
      pesan('Membuka contoh laporan PDF, dengan kop dan tanda tangan QR.');
      return;
    }
    if (/\.xlsx$/.test(tujuan)) {
      window.location.href = tujuan;
      pesan('Mengunduh contoh laporan Excel.');
      return;
    }
    if (/laporan(-r\d+)?\.html$/.test(tujuan)) {
      var pilih = f.querySelector('[name="r"]:checked') || f.querySelector('[name="r"]');
      var r = pilih && pilih.value ? String(pilih.value).replace(/\D/g, '') : '1';
      window.location.href = tujuan.replace(/laporan(-r\d+)?\.html$/, 'laporan-r' + (r || '1') + '.html');
      return;
    }

    pesan('Di demo ini data tidak bisa disimpan, dicari, atau disaring. Semua data di sini fiktif.');
  }, true);
})();
