// ---------- Notifikasi pojok (pengganti pop-up alert) ----------
window.alert = pesan => {
  const galat = /gagal|tidak|wajib|belum/i.test(pesan) && !/selesai|diimpor/i.test(pesan);
  const el = document.createElement('div');
  el.className = 'noprint toast' + (galat ? ' galat' : '');
  el.textContent = pesan;
  el.onclick = () => el.remove();
  let wadah = document.getElementById('toasts');
  if (!wadah) { wadah = document.createElement('div'); wadah.id = 'toasts'; document.body.append(wadah); }
  wadah.append(el);
  setTimeout(() => el.remove(), galat ? 8000 : 3000);
};

// ---------- Identitas sekolah di sidebar ----------
function merek() {
  const logo = $('#logoSb');
  $('#namaSb').textContent = S.sekolah.nama || 'e-Rapor SMK';
  logo.classList.toggle('hidden', !S.sekolah.logo);
  if (S.sekolah.logo) logo.src = S.sekolah.logo;
}

// ---------- Beranda ----------
function beranda() {
  const baris = daftarKelas().map(k => {
    const siswa = S.siswa.filter(s => s.kelas == k), mapel = mapelUntuk(k);
    const isi = siswa.reduce((t, s) => t + mapel.filter(m => !kosong(nilaiSiswa(s.id).n[m.id]?.[0])).length, 0);
    const total = siswa.length * mapel.length;
    return { k, jml: siswa.length, persen: total ? Math.floor(isi / total * 100) : 0 };
  });
  const kartu = (judul, angka) => `<div class="card !mb-0"><div class="text-sm text-slate-500">${judul}</div><div class="text-3xl font-bold text-blue-900">${angka}</div></div>`;
  tambah(`<div class="grid grid-cols-3 gap-3 mb-4">${kartu('Siswa', S.siswa.length)}${kartu('Kelas', baris.length)}${kartu('Mata pelajaran', S.mapel.length)}</div>
  <div class="card"><h2 class="font-bold mb-3">Kelengkapan nilai per kelas</h2>${baris.map((b, i) => `<button class="block w-full text-left mb-3" onclick="bukaKelas(${i})">
    <div class="flex justify-between text-sm"><span>${esc(b.k)} (${b.jml} siswa)</span><span>${b.persen}%</span></div>
    <div class="h-2 bg-slate-200 rounded"><div class="h-2 rounded ${b.persen == 100 ? 'bg-green-600' : 'bg-blue-700'}" style="width:${b.persen}%"></div></div></button>`).join('') || '<p class="text-sm">Belum ada siswa. Mulai dari menu Data Siswa.</p>'}</div>`);
}
function bukaKelas(i) { pilih.kelas = daftarKelas()[i]; buka('status'); }
