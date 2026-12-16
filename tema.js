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
  $('#sekSb').textContent = S.sekolah.nama || '';
  logo.classList.toggle('hidden', !S.sekolah.logo);
  if (S.sekolah.logo) logo.src = S.sekolah.logo;
}

// ---------- Beranda (dashboard grafik) ----------
const WARNA = ['#2f80ed', '#8892a0', '#3cc9a0'];
const potong = (t, n) => t.length > n ? t.slice(0, n - 1) + '…' : t;

function donut(segmen, tengah, sub, total) {
  const jml = total || segmen.reduce((t, s) => t + s[0], 0) || 1, C = 2 * Math.PI * 42;
  let geser = 0;
  const busur = segmen.filter(s => s[0] > 0).map(([v, w]) => {
    const len = v / jml * C, el = `<circle cx="60" cy="60" r="42" fill="none" stroke="${w}" stroke-width="14" stroke-dasharray="${len} ${C - len}" stroke-dashoffset="${-geser}" transform="rotate(-90 60 60)"/>`;
    geser += len; return el;
  }).join('');
  return `<svg viewBox="0 0 120 120" class="w-full max-w-[170px] mx-auto"><circle cx="60" cy="60" r="42" fill="none" stroke="#e5eaf2" stroke-width="14"/>${busur}
  <text x="60" y="${sub ? 60 : 67}" text-anchor="middle" font-size="22" font-weight="700" fill="#0f2a5c">${tengah}</text>${sub ? `<text x="60" y="75" text-anchor="middle" font-size="8" fill="#64748b">${sub}</text>` : ''}</svg>`;
}

function garis(titik) {
  const W = 520, H = 230, L = 34, T = 12, gw = W - L - 12, gh = H - T - 66;
  const x = i => titik.length > 1 ? L + gw * i / (titik.length - 1) : L + gw / 2, y = p => T + gh * (1 - p / 100);
  let d = `M${x(0)} ${y(titik[0].p)}`;
  titik.slice(1).forEach((t, i) => { const m = (x(i) + x(i + 1)) / 2; d += ` C${m} ${y(titik[i].p)} ${m} ${y(t.p)} ${x(i + 1)} ${y(t.p)}`; });
  const dasar = T + gh;
  return `<svg viewBox="0 0 ${W} ${H}" class="w-full"><defs><linearGradient id="gArea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2f80ed" stop-opacity=".25"/><stop offset="1" stop-color="#2f80ed" stop-opacity="0"/></linearGradient></defs>
  ${[0, 25, 50, 75, 100].map(g => `<line x1="${L}" x2="${W - 12}" y1="${y(g)}" y2="${y(g)}" stroke="#e5eaf2"/><text x="${L - 6}" y="${y(g) + 3}" text-anchor="end" font-size="9" fill="#94a3b8">${g}%</text>`).join('')}
  <path d="${d} L${x(titik.length - 1)} ${dasar} L${x(0)} ${dasar} Z" fill="url(#gArea)"/><path d="${d}" fill="none" stroke="#2f80ed" stroke-width="2.5"/>
  ${titik.map((t, i) => `<circle cx="${x(i)}" cy="${y(t.p)}" r="4" fill="${t.p == 100 ? '#3cc9a0' : '#2f80ed'}" stroke="#fff" stroke-width="2"><title>${esc(t.n)}: ${t.p}%</title></circle>
  <text transform="translate(${x(i)} ${dasar + 12}) rotate(-35)" text-anchor="end" font-size="9" fill="#64748b">${esc(potong(t.n, 16))}</text>`).join('')}</svg>`;
}

function batang(data) {
  const W = 300, H = 200, L = 26, T = 18, gw = W - L - 8, gh = H - T - 56, maks = Math.max(...data.map(b => b.v), 1);
  const lebar = Math.min(34, gw / data.length * 0.6), y = v => T + gh * (1 - v / maks);
  return `<svg viewBox="0 0 ${W} ${H}" class="w-full">${[0, .5, 1].map(g => `<line x1="${L}" x2="${W - 8}" y1="${y(maks * g)}" y2="${y(maks * g)}" stroke="#e5eaf2"/><text x="${L - 4}" y="${y(maks * g) + 3}" text-anchor="end" font-size="9" fill="#94a3b8">${Math.round(maks * g)}</text>`).join('')}
  ${data.map((b, i) => { const cx = L + gw * (i + .5) / data.length; return `<rect x="${cx - lebar / 2}" y="${y(b.v)}" width="${lebar}" height="${T + gh - y(b.v)}" rx="3" fill="${WARNA[i % 3]}"/>
  <text x="${cx}" y="${y(b.v) - 4}" text-anchor="middle" font-size="10" font-weight="700" fill="#0f2a5c">${b.v}</text>
  <text transform="translate(${cx} ${T + gh + 12}) rotate(-35)" text-anchor="end" font-size="9" fill="#64748b">${esc(potong(b.n, 12))}</text>`; }).join('')}</svg>`;
}

function beranda() {
  const kartuKecil = (j, a) => `<div class="bg-white rounded-2xl shadow-sm p-4"><div class="text-xs text-slate-500">${j}</div><div class="text-2xl font-bold text-blue-900">${a}</div></div>`;
  const kelas = daftarKelas();
  const pd = panduan(); if (pd) tambah(pd);
  if (S.siswa.length) tambah(bannerBackup());
  tambah(`<div class="grid grid-cols-3 gap-4 mb-4">${kartuKecil('Siswa', S.siswa.length)}${kartuKecil('Kelas', kelas.length)}${kartuKecil('Mata pelajaran', S.mapel.length)}</div>`);
  if (!S.siswa.length) return tambah('<div class="card">Belum ada siswa. Mulai dari menu Data Siswa.</div>');

  const per = S.mapel.map(m => {
    let tot = 0, isi = 0;
    S.siswa.forEach(s => { if (mapelUntuk(s.kelas).includes(m)) { tot++; if (!kosong(nilaiSiswa(s.id).n[m.id]?.[0])) isi++; } });
    return { n: m.nama, tot, isi, p: tot ? Math.round(isi / tot * 100) : 0 };
  }).filter(x => x.tot);
  const T = per.reduce((t, x) => t + x.tot, 0), I = per.reduce((t, x) => t + x.isi, 0), persen = T ? Math.round(I / T * 100) : 0;
  const lengkap = f => Math.round(S.siswa.filter(f).length / S.siswa.length * 100);
  const ada = v => !kosong(v);
  const pil = [[persen, 'Nilai terisi', '#2f80ed'], [lengkap(s => { const d = nilaiSiswa(s.id); return [d.s, d.i, d.a].every(ada); }), 'Absensi terisi', '#3cc9a0'],
    [lengkap(s => ada(nilaiSiswa(s.id).catatan)), 'Catatan wali kelas', '#8892a0'], [lengkap(s => ada(s.nisn)), 'NISN terisi', '#2f80ed']];
  const perKelas = kelas.map(k => {
    const sw = S.siswa.filter(s => s.kelas == k), mp = mapelUntuk(k), tot = sw.length * mp.length;
    const isi = sw.reduce((t, s) => t + mp.filter(m => ada(nilaiSiswa(s.id).n[m.id]?.[0])).length, 0);
    return { n: k, v: sw.length, p: tot ? Math.floor(isi / tot * 100) : 0 };
  });
  const jk = { L: 0, P: 0, '?': 0 };
  S.siswa.forEach(s => jk[/^l/i.test(s.jk) ? 'L' : /^p/i.test(s.jk) ? 'P' : '?']++);
  const kartu = (judul, isi, kaki) => `<div class="bg-white rounded-2xl shadow-sm p-4"><h3 class="text-[11px] font-bold tracking-wide uppercase text-slate-700 mb-3">${judul}</h3>${isi}${kaki ? `<div class="mt-3 text-center"><span class="inline-block px-6 py-1 text-[11px] rounded-full bg-slate-200 text-slate-600">${kaki}</span></div>` : ''}</div>`;
  const rata = per.length ? Math.round(per.reduce((t, x) => t + x.p, 0) / per.length) : 0;
  const legenda = (w, t, v) => `<div class="flex items-center gap-2 text-xs"><span class="w-2.5 h-2.5 rounded-full" style="background:${w}"></span>${t}<b class="ml-auto">${v}</b></div>`;

  tambah(`<div class="grid gap-4 lg:grid-cols-[1.5fr_1fr_1fr]">
  ${kartu('Pengisian nilai per mapel', garis(per), 'Rata-rata ' + rata + '% per mapel')}
  ${kartu('Kelengkapan nilai', donut([[persen, '#3cc9a0']], persen + '%', 'terisi', 100), `${I} dari ${T} nilai`)}
  ${kartu('Siswa per kelas', batang(perKelas), kelas.length + ' kelas')}
  <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 content-start">${pil.map(([p, l, w]) => `<div class="flex items-center gap-3 bg-white rounded-full shadow-sm pr-4"><span class="w-12 h-12 rounded-full text-white text-sm font-bold flex items-center justify-center shrink-0" style="background:${w}">${p}%</span><span class="text-sm font-semibold">${l}</span></div>`).join('')}</div>
  ${kartu('Progres per kelas', perKelas.map((b, i) => `<button class="block w-full text-left mb-3" onclick="bukaKelas(${i})"><div class="flex items-center gap-2 text-xs mb-1"><span class="w-2.5 h-2.5 rounded-full" style="background:${WARNA[i % 3]}"></span>${esc(b.n)}<b class="ml-auto">${b.p}%</b></div><div class="h-2 rounded bg-slate-200"><div class="h-2 rounded" style="width:${b.p}%;background:${WARNA[i % 3]}"></div></div></button>`).join(''))}
  ${kartu('Komposisi siswa', `<div class="flex items-center gap-4"><div class="w-1/2">${donut([[jk.L, '#2f80ed'], [jk.P, '#3cc9a0'], [jk['?'], '#8892a0']], S.siswa.length, 'siswa')}</div><div class="flex-1 space-y-2">${legenda('#2f80ed', 'Laki-laki', jk.L)}${legenda('#3cc9a0', 'Perempuan', jk.P)}${jk['?'] ? legenda('#8892a0', 'Belum diisi', jk['?']) : ''}</div></div>`)}
  </div>`);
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
  dataxl: '<path d="M12 3v12m0 0l-4-4m4 4l4-4"/><path d="M4 17v3h16v-3"/>',
  backup: '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5"/><path d="M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>'
};
const ikon = k => `<svg class="shrink-0" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${IKON[k] || ''}</svg>`;

// ---------- Pengingat backup ----------
function infoBackup() {
  if (!S.backupTerakhir) return { teks: 'Belum pernah backup. Data hanya tersimpan di browser ini.', lama: true };
  const hari = Math.floor((Date.now() - S.backupTerakhir) / 864e5);
  return { teks: 'Backup terakhir: ' + (hari < 1 ? 'hari ini' : hari + ' hari lalu') + (hari > 7 ? '. Sudah waktunya backup lagi.' : '.'), lama: hari > 7 };
}
function bannerBackup() {
  const { teks, lama } = infoBackup();
  return `<div class="noprint flex flex-wrap items-center gap-3 rounded-2xl px-4 py-3 mb-4 text-sm ${lama ? 'bg-amber-50 border border-amber-300 text-amber-900' : 'bg-white shadow-sm text-slate-600'}">
  <span class="flex-1">${teks}</span><button class="btn ${lama ? '' : 'alt'}" onclick="ekspor()">Backup sekarang</button></div>`;
}

// ---------- Panduan langkah awal ----------
function panduan() {
  if (S.panduanTutup) return;
  const langkah = [
    [!!(S.sekolah.nama && S.sekolah.kepsek), 'Isi data sekolah', 'Nama, kepala sekolah, logo, tahun ajaran', 'sekolah'],
    [S.siswa.length > 0, 'Masukkan data siswa', 'Import dari Excel atau tambah manual', 'siswa'],
    [!!S.cekMapel, 'Cek mapel & ekskul', 'Sesuaikan daftar mapel dan kelompoknya', 'master'],
    [S.siswa.some(s => Object.keys(nilaiSiswa(s.id).n).length > 0), 'Isi nilai & absensi', 'Per mapel untuk semua siswa sekaligus', 'input'],
    [!!S.pernahCetak, 'Cetak rapor', 'Periksa kelengkapan, lalu cetak atau simpan PDF', 'cetak']
  ];
  if (langkah.every(l => l[0])) return;
  return `<div class="noprint bg-white rounded-2xl shadow-sm p-4 mb-4"><div class="flex justify-between items-center mb-3"><h3 class="text-[11px] font-bold tracking-wide uppercase text-slate-700">Langkah awal (${langkah.filter(l => l[0]).length}/5)</h3><button class="text-xs text-slate-500" onclick="tutupPanduan()">Sembunyikan</button></div>
  <div class="grid gap-2 md:grid-cols-5">${langkah.map(([ok, j, k, m], i) => `<button class="text-left rounded-xl border p-3 ${ok ? 'bg-green-50 border-green-300' : 'border-slate-200 hover:bg-slate-50'}" onclick="buka('${m}')"><span class="inline-flex w-6 h-6 rounded-full items-center justify-center text-xs font-bold text-white ${ok ? 'bg-green-600' : 'bg-blue-700'}">${ok ? '✓' : i + 1}</span><div class="font-semibold text-sm mt-2">${j}</div><div class="text-xs text-slate-500">${k}</div></button>`).join('')}</div></div>`;
}
async function tutupPanduan() { S.panduanTutup = true; await simpan(); buka('beranda'); }
