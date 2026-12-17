const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
let db, S, hal = 'beranda', pilih = { kelas: '', siswa: '' };

const awal = () => ({
  sekolah: {}, ta: '2026/2027', smt: 'Ganjil', siswa: [], nilai: {}, ttd: {},
  mapel: [
    ...['Pendidikan Agama dan Budi Pekerti', 'Pendidikan Pancasila', 'Bahasa Indonesia', 'Muatan Lokal Bahasa Daerah', 'Sejarah', 'PJOK', 'Seni Budaya'].map(nama => ({ id: uid(), nama, kel: 'Umum' })),
    ...['Matematika', 'Bahasa Inggris', 'Informatika', 'Projek IPAS', 'Dasar-Dasar Program Keahlian'].map(nama => ({ id: uid(), nama, kel: 'Kejuruan' }))
  ],
  ekskul: [{ id: uid(), nama: 'Pramuka' }]
});

// IndexedDB: seluruh data disimpan sebagai satu dokumen
const idb = (mode, fn) => new Promise((ok, no) => {
  const t = db.transaction('data', mode), r = fn(t.objectStore('data'));
  t.oncomplete = () => ok(r.result); t.onerror = t.onabort = () => no(t.error);
});
const simpan = () => {
  S.siswa.forEach(s => (s.riwayat ||= {})[S.ta] = s.kelas);
  return idb('readwrite', s => s.put(S, 'state')).catch(e => alert('Gagal menyimpan: ' + e));
};
async function mulai() {
  try {
    db = await new Promise((ok, no) => {
      const r = indexedDB.open('erapor-smk', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('data');
      r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
    });
    S = (await idb('readonly', s => s.get('state'))) || awal();
    await simpan();
    buka(hal);
  } catch (e) { $('#main').textContent = 'Database browser tidak bisa dibuka: ' + e; }
}

const MENU = { beranda: 'Beranda', sekolah: 'Sekolah & Semester', siswa: 'Data Siswa', master: 'Mapel & Ekskul', input: 'Input Nilai', status: 'Kelengkapan', cetak: 'TTD & Cetak', dataxl: 'Export Data (Excel)', backup: 'Backup & Restore' };
function buka(h) {
  hal = h;
  merek();
  $('#periode').textContent = `${S.ta} ${S.smt}`;
  $('#nav').innerHTML = Object.entries(MENU).map(([k, v]) => `<button class="nav flex items-center gap-2 md:w-full ${k == h ? 'on' : ''}" onclick="buka('${k}')">${ikon(k)}${v}</button>`).join('');
  $('#main').innerHTML = `<h1 class="noprint text-xl font-bold mb-4">${MENU[h]}</h1>`;
  ({ beranda, sekolah, siswa, master, input, status, cetak, dataxl: halamanEkspor, backup })[h]();
}
const tambah = html => $('#main').insertAdjacentHTML('beforeend', html);
const field = (k, l, v, type = 'text') => `<label>${l}<input class="inp" type="${type}" name="${k}" value="${esc(v)}"></label>`;
const opsi = (list, val) => list.map(([v, t]) => `<option value="${esc(v)}" ${v == val ? 'selected' : ''}>${esc(t)}</option>`).join('');
const data = form => Object.fromEntries(new FormData(form));

// ---------- Excel ----------
function templat(nama, kolom, rows = []) {
  const ws = XLSX.utils.aoa_to_sheet([kolom, ...rows]), wb = XLSX.utils.book_new();
  ws['!cols'] = kolom.map(() => ({ wch: 20 }));
  XLSX.utils.book_append_sheet(wb, ws, 'Data');
  XLSX.writeFile(wb, `template-${nama}.xlsx`);
}
function imporExcel(file, proses) {
  if (!file || !confirm('Isi Excel akan menimpa data yang sudah ada pada baris yang cocok (sel kosong = dikosongkan). Lanjutkan?')) return;
  const r = new FileReader();
  r.onload = async () => {
    try {
      const wb = XLSX.read(r.result, { type: 'array' });
      const rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: '', raw: false });
      const n = rows.filter(proses).length;
      await simpan(); alert(`${n} baris diimpor, ${rows.length - n} dilewati.`); buka(hal);
    } catch (e) { alert('File Excel tidak bisa dibaca: ' + e.message); }
  };
  r.readAsArrayBuffer(file);
}
const GANTI = { imporSiswa: 'siswa', imporMapel: 'mapel', imporEkskul: 'ekskul' };
const tombolImpor = (unduh, proses) => `<button type="button" class="btn alt" onclick="${unduh}">Download Template Excel</button>
 <label class="btn">${GANTI[proses] ? 'Import Excel (ganti data)' : 'Import Excel'}<input type="file" accept=".xlsx,.xls" hidden onchange="${GANTI[proses] ? `imporGanti(this.files[0],'${GANTI[proses]}')` : `imporExcel(this.files[0],${proses})`}"></label>`;

// ---------- Sekolah ----------
function sekolah() {
  const s = S.sekolah;
  tambah(`<form class="card grid md:grid-cols-2 gap-3" onsubmit="simpanSekolah(event)">
  ${[['nama', 'Nama sekolah'], ['npsn', 'NPSN'], ['alamat', 'Alamat Sekolah'], ['kota', 'Kota/kecamatan (tempat tanda tangan)'], ['kepsek', 'Kepala Sekolah'], ['nip', 'NIP Kepala Sekolah (kosongkan jika tidak ada)'], ['kodepos', 'Kode Pos'], ['desa', 'Desa / Kelurahan'], ['kecamatan', 'Kecamatan'], ['kabupaten', 'Kabupaten / Kota'], ['provinsi', 'Provinsi'], ['website', 'Website'], ['email', 'E-mail'], ['kementerian', 'Teks kementerian di sampul (kosong = bawaan)']].map(([k, l]) => field(k, l, s[k])).join('')}
  ${field('ta', 'Tahun Ajaran', S.ta)}<label>Semester<select class="inp" name="smt">${opsi([['Ganjil', 'Ganjil'], ['Genap', 'Genap']], S.smt)}</select></label>
  <label>Logo sekolah (PNG/JPG)<input class="inp" type="file" accept="image/*" onchange="logo(this.files[0])"></label>
  <div>${s.logo ? `<img src="${esc(s.logo)}" class="h-20">` : 'Belum ada logo'}</div>
  <div><button class="btn">Simpan</button></div></form>`);
}
async function simpanSekolah(e) {
  e.preventDefault();
  const { ta, smt, ...s } = data(e.target);
  Object.assign(S.sekolah, s); gantiTa(ta.trim() || S.ta); S.smt = smt;
  await simpan(); buka('sekolah'); alert('Tersimpan');
}
function logo(f) {
  const r = new FileReader();
  r.onload = async () => { S.sekolah.logo = r.result; await simpan(); $('form img')?.remove(); alert('Logo tersimpan'); };
  r.readAsDataURL(f);
}

// ---------- Siswa ----------
const KOLOM = Object.entries({ kelas: 'Kelas', nama: 'Nama Lengkap', nis: 'Nomor Induk', nisn: 'NISN', tempat: 'Tempat Lahir', tgl: 'Tanggal Lahir', jk: 'Jenis Kelamin', agama: 'Agama', status: 'Status dalam Keluarga', anak: 'Anak ke', alamat: 'Alamat Murid', telp: 'Telepon Rumah', asal: 'Sekolah Asal', dikelas: 'Diterima di Kelas', ditgl: 'Diterima Tanggal', ayah: 'Nama Ayah', ibu: 'Nama Ibu', alamatOrtu: 'Alamat Orang Tua', telpOrtu: 'Telepon Orang Tua', kerjaAyah: 'Pekerjaan Ayah', kerjaIbu: 'Pekerjaan Ibu', wali: 'Nama Wali', alamatWali: 'Alamat Wali', telpWali: 'Telepon Wali', kerjaWali: 'Pekerjaan Wali' });
const daftarKelas = () => [...new Set(S.siswa.map(s => s.kelas))].sort();
const imporSiswa = r => {
  const x = {}; KOLOM.forEach(([k, l]) => x[k] = String(r[l] ?? '').trim());
  if (!x.nama || !x.kelas) return false;
  const lama = S.siswa.find(s => x.nisn ? s.nisn == x.nisn : s.nama == x.nama && s.kelas == x.kelas);
  lama ? Object.assign(lama, x) : S.siswa.push({ id: uid(), ...x });
  return true;
};
function siswa() {
  tambah(`<div class="card space-x-2">${tombolImpor("templat('siswa',KOLOM.map(k=>k[1]))", 'imporSiswa')}<button class="btn" onclick="formSiswa()">Tambah siswa</button></div><div id="fs"></div>
  <div class="card"><div class="flex flex-wrap gap-2 mb-3"><input class="inp !w-64" placeholder="Cari nama atau NISN" value="${esc(pilih.cari)}" oninput="pilih.cari=this.value;tabelSiswa()">
  <select class="inp !w-56" onchange="pilih.fk=this.value;tabelSiswa()">${opsi([['', 'Semua kelas'], ...daftarKelas().map(k => [k, k])], pilih.fk)}</select><span id="jmlSiswa" class="text-sm text-slate-500 self-center"></span></div>
  <div class="overflow-x-auto"><table class="tbl" id="tbSiswa"></table></div></div>`);
  tabelSiswa();
}
function tabelSiswa() {
  const q = (pilih.cari || '').toLowerCase().trim();
  const cocok = S.siswa.filter(s => (!pilih.fk || s.kelas == pilih.fk) && (!q || `${s.nama} ${s.nisn}`.toLowerCase().includes(q)));
  $('#jmlSiswa').textContent = `${cocok.length} dari ${S.siswa.length} siswa` + (cocok.length > 100 ? ' (100 pertama, persempit pencarian)' : '');
  $('#tbSiswa').innerHTML = '<tr><th>Nama</th><th>NISN</th><th>Kelas</th><th>Aksi</th></tr>' + (cocok.slice(0, 100).map(s => `<tr><td>${esc(s.nama)}</td><td>${esc(s.nisn)}</td><td>${esc(s.kelas)}</td><td class="whitespace-nowrap"><button class="text-blue-700 mr-3" onclick="formSiswa('${s.id}')">Ubah</button><button class="text-red-700" onclick="hapus('siswa','${s.id}')">Hapus</button></td></tr>`).join('') || '<tr><td colspan="4">Tidak ada siswa yang cocok.</td></tr>');
}
function formSiswa(id = '') {
  const s = S.siswa.find(x => x.id == id) || {};
  $('#fs').innerHTML = `<form class="card grid md:grid-cols-3 gap-3" onsubmit="simpanSiswa(event,'${id}')">${KOLOM.map(([k, l]) => field(k, l, s[k])).join('')}<div><button class="btn">Simpan siswa</button></div></form>`;
  $('#fs').scrollIntoView();
}
async function simpanSiswa(e, id) {
  e.preventDefault();
  const x = data(e.target);
  if (!x.nama.trim() || !x.kelas.trim()) return alert('Nama dan Kelas wajib diisi');
  id ? Object.assign(S.siswa.find(s => s.id == id), x) : S.siswa.push({ id: uid(), ...x });
  await simpan(); buka('siswa');
}
async function hapus(jenis, id) {
  if (!confirm('Hapus data ini?')) return;
  S[jenis] = S[jenis].filter(x => x.id != id);
  await simpan(); buka(hal);
}

// ---------- Mapel & Ekskul ----------
const imporMapel = r => {
  const nama = String(r['Nama Mapel'] || '').trim(), kel = /kejuruan/i.test(r.Kelompok) ? 'Kejuruan' : 'Umum';
  if (!nama || S.mapel.some(m => m.nama == nama)) return false;
  return S.mapel.push({ id: uid(), nama, kel });
};
const imporEkskul = r => {
  const nama = String(r['Nama Ekstrakurikuler'] || '').trim();
  if (!nama || S.ekskul.some(m => m.nama == nama)) return false;
  return S.ekskul.push({ id: uid(), nama });
};
function master() {
  if (!S.cekMapel) { S.cekMapel = true; simpan(); }
  const blok = (jenis, judul, list, extra, imp, kol) => tambah(`<div class="card"><h2 class="font-bold mb-2">${judul}<span class="text-xs font-normal text-slate-500 ml-2">urutan di sini = urutan di rapor</span></h2>
  <form class="flex flex-wrap gap-2 mb-3" onsubmit="tambahMaster(event,'${jenis}')"><input class="inp !w-64" name="nama" placeholder="Nama" required>${extra}<button class="btn">Tambah</button>${tombolImpor(`templat('${jenis}',${kol})`, imp)}</form>
  <table class="tbl">${list.map(m => `<tr><td>${esc(m.nama)}</td><td>${esc(m.kel || '')}</td><td class="w-52 whitespace-nowrap"><button class="px-1 text-slate-600" title="Naikkan" onclick="geser('${jenis}','${m.id}',-1)">▲</button><button class="px-1 text-slate-600 mr-3" title="Turunkan" onclick="geser('${jenis}','${m.id}',1)">▼</button><button class="text-blue-700 mr-3" onclick="ubahNama('${jenis}','${m.id}',this)">Ubah</button><button class="text-red-700" onclick="hapus('${jenis}','${m.id}')">Hapus</button></td></tr>`).join('')}</table></div>`);
  tambah(`<form class="card space-y-2" onsubmit="simpanRumus(event)"><h2 class="font-bold">Kalimat capaian otomatis</h2><p class="text-sm">Tulis {materi} di tempat materi pelajaran akan muncul. Nilai di bawah 70 menghasilkan tanda "-".</p>
  ${RUMUS.map(([min], i) => field('r' + i, 'Nilai ' + min + (i ? '–' + (RUMUS[i - 1][0] - 1) : '–100'), kalimat(i))).join('')}<button class="btn">Simpan kalimat</button></form>`);
  blok('mapel', 'Mata pelajaran', [...S.mapel].sort((a, b) => b.kel.localeCompare(a.kel)), `<select class="inp !w-40" name="kel">${opsi([['Umum', 'Umum'], ['Kejuruan', 'Kejuruan']])}</select>`, 'imporMapel', "['Nama Mapel','Kelompok']");
  blok('ekskul', 'Ekstrakurikuler', S.ekskul, '', 'imporEkskul', "['Nama Ekstrakurikuler']");
  kartuMapelKelas();
}
async function tambahMaster(e, j) { e.preventDefault(); S[j].push({ id: uid(), ...data(e.target) }); await simpan(); buka('master'); }
async function geser(j, id, arah) {
  const a = S[j], i = a.findIndex(x => x.id == id);
  let k = i + arah;
  while (a[k] && a[k].kel !== a[i].kel) k += arah; // tukar hanya dengan mapel sekelompok
  if (!a[k]) return;
  [a[i], a[k]] = [a[k], a[i]];
  await simpan(); buka('master');
}
function ubahNama(j, id, tombol) {
  const m = S[j].find(x => x.id == id);
  const kel = j == 'mapel' ? `<select class="inp !w-40" name="kel">${opsi([['Umum', 'Umum'], ['Kejuruan', 'Kejuruan']], m.kel)}</select>` : '';
  tombol.closest('tr').innerHTML = `<td colspan="3"><form class="flex flex-wrap gap-2" onsubmit="simpanUbah(event,'${j}','${id}')"><input class="inp !w-64" name="nama" value="${esc(m.nama)}" required>${kel}<button class="btn">Simpan</button><button type="button" class="btn alt" onclick="buka('master')">Batal</button></form></td>`;
}
async function simpanUbah(e, j, id) {
  e.preventDefault();
  const x = data(e.target);
  if (!x.nama.trim()) return alert('Nama wajib diisi');
  Object.assign(S[j].find(m => m.id == id), { ...x, nama: x.nama.trim() });
  await simpan(); buka('master');
}

// ---------- Capaian otomatis ----------
const RUMUS = [
  [85, 'Menunjukkan penguasaan materi dan praktek yang sangat baik dalam {materi}.'],
  [80, 'Menunjukkan penguasaan materi dan praktek yang baik dalam {materi}.'],
  [75, 'Menunjukkan penguasaan materi dan praktek cukup baik dalam {materi}.'],
  [70, 'Perlu bimbingan materi dan praktek dalam {materi}.']
];
const kalimat = i => S.rumus?.[i] ?? RUMUS[i][1];
const materiKelas = kelas => S.materi?.[kunci(kelas)] || {};
function capaianAuto(nilai, m, kelas) {
  if (String(nilai ?? '').trim() === '') return '';
  const i = RUMUS.findIndex(([min]) => +nilai >= min);
  return i < 0 ? '-' : kalimat(i).replaceAll('{materi}', materiKelas(kelas)[m.id]?.trim() || 'mata pelajaran ' + m.nama);
}
function isiOtomatis(el, id) {
  const area = el.form['c_' + id], baru = capaianAuto(el.value, S.mapel.find(m => m.id == id), pilih.kelas);
  if (!area.value || area.value === area.dataset.auto) area.value = baru;
  area.dataset.auto = baru;
}
async function simpanMateri(e) {
  e.preventDefault();
  (S.materi ||= {})[kunci(pilih.kelas)] = data(e.target);
  await simpan(); buka('input');
}
async function simpanRumus(e) {
  e.preventDefault();
  S.rumus = RUMUS.map((_, i) => e.target['r' + i].value);
  await simpan(); alert('Kalimat capaian tersimpan');
}

// ---------- Input nilai ----------
const kunci = id => `${S.ta}|${S.smt}|${id}`;
const nilaiSiswa = id => S.nilai[kunci(id)] || { n: {}, e: {}, pkl: {} };
const kelasXI = k => /^\s*(XI|11)(?![A-Z0-9])/i.test(k);
const kelasXII = k => /^\s*(XII|12)(?![A-Z0-9])/i.test(k);
function pemilih(denganSiswa) {
  const ks = daftarKelas();
  if (!ks.includes(pilih.kelas)) pilih.kelas = ks[0] || '';
  const list = S.siswa.filter(s => s.kelas == pilih.kelas);
  if (!list.some(s => s.id == pilih.siswa)) pilih.siswa = list[0]?.id || '';
  tambah(`<div class="card noprint grid md:grid-cols-2 gap-3"><label>Kelas<select class="inp" onchange="pilih.kelas=this.value;buka(hal)">${opsi(ks.map(k => [k, k]), pilih.kelas)}</select></label>
  ${denganSiswa ? `<label>Siswa<select class="inp" onchange="pilih.siswa=this.value;buka(hal)">${opsi(list.map(s => [s.id, s.nama]), pilih.siswa)}</select></label>` : ''}</div>`);
  return list;
}
const KA = ['NISN', 'Nama', 'Sakit', 'Izin', 'Tanpa Keterangan', 'Catatan Wali Kelas'];
function templatNilai() {
  templat('absensi', KA, S.siswa.filter(s => s.kelas == pilih.kelas).map(s => [s.nisn, s.nama]));
}
const cari = r => S.siswa.find(s => s.kelas == pilih.kelas && (r.NISN ? s.nisn == String(r.NISN).trim() : s.nama == r.Nama));
const rekam = id => S.nilai[kunci(id)] ||= { n: {}, e: {}, pkl: {} };
const imporAbsen = r => {
  const s = cari(r); if (!s) return false;
  return Object.assign(rekam(s.id), { s: r.Sakit, i: r.Izin, a: r['Tanpa Keterangan'], catatan: r['Catatan Wali Kelas'] });
};
function perSiswa() {
  const list = pemilih(true);
  if (!list.length) return tambah('<div class="card">Isi Data Siswa terlebih dahulu.</div>');
  const d = nilaiSiswa(pilih.siswa);
  const area = (n, v) => `<textarea class="inp" rows="2" name="${n}">${esc(v)}</textarea>`;
  const judul = t => `<h2 class="font-bold mt-4 mb-2">${t}</h2>`;
  tambah(`<div class="card space-y-3"><div>PKL (kelas XII): ${tombolImpor('templatPkl()', 'imporPkl')}</div><div>Kokurikuler & Ekskul: ${tombolImpor('templatKokur()', 'imporKokur')}</div></div>
  <form class="card" onsubmit="simpanNilai(event)">
  ${judul('Kokurikuler (kosongkan = otomatis dari tab Kokurikuler)')}${area('kokur', d.kokur)}
  ${judul('Ekstrakurikuler (kosongkan jika tidak ikut)')}${S.ekskul.map(e => `<label>${esc(e.nama)}${area('e_' + e.id, d.e[e.id])}</label>`).join('')}
  ${kelasXII(pilih.kelas) ? judul('Praktik Kerja Lapangan') + `<div class="grid md:grid-cols-2 gap-2">${[['dudi', 'Nama DU/DI'], ['lokasi', 'Lokasi'], ['bulan', 'Lamanya (bulan)'], ['nilai', 'Nilai'], ['ket', 'Keterangan']].map(([k, l]) => field('p_' + k, l, d.pkl[k])).join('')}</div>` : ''}
  <button class="btn mt-4">Simpan</button></form>`);
}
async function simpanNilai(e) {
  e.preventDefault();
  const f = data(e.target), d = rekam(pilih.siswa);
  S.ekskul.forEach(x => d.e[x.id] = f['e_' + x.id]);
  if (kelasXII(pilih.kelas)) ['dudi', 'lokasi', 'bulan', 'nilai', 'ket'].forEach(k => d.pkl[k] = f['p_' + k]);
  d.kokur = f.kokur;
  await simpan(); alert('Tersimpan');
}

// ---------- Backup ----------
function backup() {
  tambah(`<div class="card">Data hanya tersimpan di browser perangkat ini. Unduh backup secara rutin.<div class="mt-1 font-medium">${infoBackup().teks}</div><div class="mt-3 space-x-2"><button class="btn" onclick="ekspor()">Backup Data (.json)</button><label class="btn alt">Restore Data<input type="file" accept=".json" hidden onchange="pulih(this.files[0])"></label></div></div>`);
  kartuKelas();
  kartuExcel();
  kartuHapus();
}
function ekspor() {
  S.backupTerakhir = Date.now(); simpan();
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(S)], { type: 'application/json' }));
  a.download = `backup-erapor-${new Date().toISOString().slice(0, 10)}.json`;
  a.click(); URL.revokeObjectURL(a.href);
  alert('Backup diunduh'); if (hal == 'beranda' || hal == 'backup') buka(hal);
}
async function pulih(f) {
  try {
    const x = JSON.parse(await f.text());
    if (!['siswa', 'mapel', 'ekskul'].every(k => Array.isArray(x[k])) || !x.sekolah || !x.nilai) throw Error('bukan file backup e-Rapor');
    if (!confirm('Semua data saat ini akan diganti. Lanjutkan?')) return;
    S = { ...awal(), ...x }; await simpan(); buka('backup'); alert('Data dipulihkan');
  } catch (e) { alert('Restore gagal: ' + e.message); }
}
