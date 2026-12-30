/* Demo statis: halaman yang belum ada dan formulir hanya memunculkan keterangan. */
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
    jeda = setTimeout(function () { kotak.classList.remove('tampil'); }, 3200);
  }

  document.addEventListener('click', function (e) {
    var a = e.target.closest('a[data-demo-belum]');
    if (!a) return;
    e.preventDefault();
    pesan('Halaman ini hanya tersedia di aplikasi SIPANDU yang sebenarnya.');
  });

  document.addEventListener('submit', function (e) {
    var f = e.target;
    if (f.hasAttribute('data-form-masuk')) return; // halaman masuk demo menuju beranda
    e.preventDefault();
    var tujuan = f.getAttribute('action') || '';
    if (tujuan === 'index.html') { window.location.href = 'index.html'; return; }
    pesan('Di demo ini data tidak bisa disimpan, dicari, atau diubah. Semua data di sini fiktif.');
  }, true);
})();
