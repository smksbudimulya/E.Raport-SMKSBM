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

// ---------- Ikon menu ----------
const IKON = {
  beranda: '<path d="M3 10.5 12 3l9 7.5V21H3z"/><path d="M9 21v-6h6v6"/>',
  sekolah: '<path d="M3 21h18M5 21V7l7-4 7 4v14"/><path d="M9 21v-5h6v5"/>',
  siswa: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.5 3-6 6.5-6s6.5 2.5 6.5 6"/><circle cx="17.5" cy="9" r="2.5"/><path d="M17 14c2.5 0 4.5 2 4.5 5"/>',
  master: '<path d="M4 4.5A2.5 2.5 0 0 1 6.5 2H20v17H6.5A2.5 2.5 0 0 0 4 21.5z"/><path d="M4 21.5V4.5"/>',
  input: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
  status: '<path d="M4 6l2 2 3-3M4 14l2 2 3-3"/><path d="M12 7h8M12 15h8"/>',
  cetak: '<path d="M7 9V3h10v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M7 14h10v7H7z"/>',
  backup: '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5"/><path d="M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>'
};
const ikon = k => `<svg class="shrink-0" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${IKON[k] || ''}</svg>`;
