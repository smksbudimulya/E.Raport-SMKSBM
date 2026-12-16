// Input nilai per mapel (semua siswa sekaligus) + Excel satu sheet per mapel
const KOL = [...Array.from({ length: 10 }, (_, i) => 'Sumatif ' + (i + 1)), 'Non Tes', 'Tes'];
const kosong = v => String(v ?? '').trim() === '';
const angkaSah = v => kosong(v) || (+v >= 0 && +v <= 100);
const rata = a => { const x = a.filter(v => !kosong(v)).map(Number); return x.length ? Math.round(x.reduce((p, q) => p + q, 0) / x.length) : ''; };
// [NA lingkup materi, NA sumatif akhir semester, nilai rapor]
const hitung = v => { const lm = rata(v.slice(0, 10)), as = rata(v.slice(10, 12)); return [lm, as, rata([lm, as])]; };
const sumatif = (d, id) => d.sm?.[id] || [d.n[id]?.[0] ?? ''];

function input() {
  const tab = (m, t) => `<button class="btn ${pilih.mode == m ? '' : 'alt'}" onclick="pilih.mode='${m}';buka('input')">${t}</button>`;
  pilih.mode ||= 'mapel';
  tambah(`<div class="noprint flex flex-wrap gap-2 mb-4">${tab('mapel', 'Nilai per Mapel')}${tab('absen', 'Absensi & Catatan')}${tab('kokur', 'Kokurikuler')}${tab('siswa', 'Ekskul & PKL per Siswa')}</div>`);
  ({ mapel: perMapel, absen: perAbsen, kokur: perKokur, siswa: perSiswa })[pilih.mode]();
}
const kkm = () => S.kkm ?? 75;
async function ubahKkm(v) { S.kkm = Math.max(0, Math.min(100, +v || 0)); await simpan(); buka('input'); }
function ringkasan() {
  const el = $('#ringkas');
  if (!el) return;
  const v = S.siswa.filter(s => s.kelas == pilih.kelas).map(s => nilaiSiswa(s.id).n[pilih.mapel]?.[0]).filter(x => !kosong(x)).map(Number);
  const chip = (j, a, w = '') => `<span class="px-3 py-1 rounded-full bg-white shadow-sm ${w}">${j}: <b>${a}</b></span>`;
  const rendah = v.filter(x => x < kkm()).length;
  el.innerHTML = v.length ? chip('Terisi', v.length) + chip('Rata-rata', (v.reduce((a, b) => a + b, 0) / v.length).toFixed(1)) + chip('Tertinggi', Math.max(...v)) + chip('Terendah', Math.min(...v)) + chip('Di bawah ' + kkm(), rendah, rendah ? 'text-red-700' : '') : '<span class="text-slate-500">Belum ada nilai.</span>';
}

function perAbsen() {
  const list = pemilih(false);
  if (!list.length) return tambah('<div class="card">Isi Data Siswa terlebih dahulu.</div>');
  const genap = S.smt == 'Genap';
  const sel = (k, v) => `<td class="!p-0"><input class="w-16 px-1 py-1.5 text-center" inputmode="numeric" data-k="${k}" value="${esc(v)}" onchange="simpanAbsen(this.closest('tr'))"></td>`;
  tambah(`<div class="card space-x-2">Import absensi: ${tombolImpor('templatNilai()', 'imporAbsen')}</div>
  <div class="card"><p class="text-sm mb-2">Tersimpan otomatis. Isi 0 bila nihil. Blok angka dari Excel bisa di-paste ke kolom Sakit, Izin, dan Alpa; Enter pindah ke bawah.</p>
  <div class="gulir"><table class="tbl nil" onpaste="tempel(event)" onkeydown="turun(event)"><tr><th>No</th><th class="min-w-[180px]">Nama Siswa</th><th>Sakit</th><th>Izin</th><th>Alpa</th><th class="min-w-[320px]">Catatan Wali Kelas</th>${genap ? '<th class="min-w-[190px]">Keputusan</th>' : ''}</tr>
  ${list.map((s, i) => { const d = nilaiSiswa(s.id); return `<tr data-id="${s.id}" data-simpan="simpanAbsen"><td>${i + 1}</td><td>${esc(s.nama)}</td>${sel('s', d.s)}${sel('i', d.i)}${sel('a', d.a)}<td><textarea class="inp" rows="1" data-k="catatan" onchange="simpanAbsen(this.closest('tr'))">${esc(d.catatan)}</textarea></td>${genap ? `<td><select class="inp" data-k="naik" onchange="simpanAbsen(this.closest('tr'))">${opsi([['', 'Belum diputuskan'], ...pilihanNaik(pilih.kelas).map(v => [v, v])], d.naik)}</select></td>` : ''}</tr>`; }).join('')}</table></div></div>`);
}
async function simpanAbsen(tr) {
  const v = k => tr.querySelector(`[data-k="${k}"]`)?.value.trim() ?? '';
  let sah = true;
  tr.querySelectorAll('input').forEach(x => { const ok = /^\d{0,3}$/.test(x.value.trim()); x.style.background = ok ? '' : '#fecaca'; sah &&= ok; });
  if (!sah) return;
  const d = rekam(tr.dataset.id);
  d.s = v('s'); d.i = v('i'); d.a = v('a'); d.catatan = v('catatan');
  if (S.smt == 'Genap') d.naik = v('naik');
  await simpan();
}

function perMapel() {
  const list = pemilih(false);
  const mapel = mapelUntuk(pilih.kelas);
  if (!list.length || !mapel.length) return tambah('<div class="card">Isi Data Siswa dan Mapel terlebih dahulu.</div>');
  const m = mapel.find(x => x.id == pilih.mapel) || mapel[0];
  pilih.mapel = m.id;
  const sel = v => `<td class="!p-0"><input class="w-14 px-1 py-1.5 text-center" inputmode="decimal" value="${esc(v)}" onchange="simpanBaris(this.closest('tr'))"></td>`;
  tambah(`<div class="card grid md:grid-cols-2 gap-3"><label>Mata pelajaran<select class="inp" onchange="pilih.mapel=this.value;buka('input')">${opsi(mapel.map(x => [x.id, x.nama]), m.id)}</select></label>
  <label>Materi (dipakai di deskripsi)<input class="inp" value="${esc(materiKelas(pilih.kelas)[m.id])}" onchange="ubahMateri(this.value)"></label>
  <label>Batas minimal nilai (KKM)<input class="inp" type="number" min="0" max="100" value="${kkm()}" onchange="ubahKkm(this.value)"></label>
  <div class="md:col-span-2 flex flex-wrap gap-2"><button class="btn alt" onclick="unduhNilai()">Template Excel (semua mapel)</button><button class="btn alt" onclick="unduhNilai(pilih.mapel)">Template mapel ini</button>
  <label class="btn">Import Excel Nilai<input type="file" accept=".xlsx" hidden onchange="imporNilaiSheet(this.files[0])"></label></div></div>
  <div class="card"><p class="text-sm mb-2">Tersimpan otomatis. Blok nilai dari Excel bisa langsung di-paste ke tabel; tekan Enter untuk pindah ke bawah.</p>
  <div class="gulir"><table class="tbl nil" onpaste="tempel(event)" onkeydown="turun(event)"><tr><th>No</th><th class="min-w-[180px]">Nama Siswa</th>${KOL.map((k, i) => `<th>${i < 10 ? 'S' + (i + 1) : k}</th>`).join('')}<th>NA Materi</th><th>NA Akhir</th><th>Nilai Rapor</th><th class="min-w-[320px]">Deskripsi</th></tr>
  ${list.map((s, i) => {
    const d = nilaiSiswa(s.id), v = sumatif(d, m.id), [lm, as] = hitung(v), n = d.n[m.id] || [];
    const auto = capaianAuto(n[0], m, pilih.kelas);
    return `<tr data-id="${s.id}" data-simpan="simpanBaris"><td>${i + 1}</td><td>${esc(s.nama)}</td>${KOL.map((_, j) => sel(v[j] ?? '')).join('')}<td>${lm}</td><td>${as}</td><td class="font-bold ${!kosong(n[0]) && +n[0] < kkm() ? 'rendah' : ''}">${esc(n[0])}</td><td><textarea class="inp" rows="2" data-auto="${esc(auto)}" onchange="simpanBaris(this.closest('tr'))">${esc(n[1] || auto)}</textarea></td></tr>`;
  }).join('')}</table></div><div id="ringkas" class="mt-3 flex flex-wrap gap-2 text-sm"></div></div>`);
  ringkasan();
}

async function simpanBaris(tr) {
  const kotak = [...tr.querySelectorAll('input')], v = kotak.map(x => x.value.trim().replace(',', '.'));
  kotak.forEach((x, i) => x.style.background = angkaSah(v[i]) ? '' : '#fecaca');
  if (!v.every(angkaSah)) return; // sel merah: nilai di luar 0-100, baris belum disimpan
  const id = pilih.mapel, d = rekam(tr.dataset.id), area = tr.querySelector('textarea');
  const [lm, as, akhir] = hitung(v), manual = area.value === area.dataset.auto ? '' : area.value;
  d.sm ||= {};
  if (akhir === '') { delete d.sm[id]; delete d.n[id]; } else { d.sm[id] = v; d.n[id] = [String(akhir), manual]; }
  const auto = capaianAuto(akhir, S.mapel.find(m => m.id == id), pilih.kelas);
  [lm, as, akhir].forEach((x, i) => tr.cells[14 + i].textContent = x);
  area.dataset.auto = auto; area.value = (akhir !== '' && manual) || auto;
  tr.cells[16].classList.toggle('rendah', akhir !== '' && +akhir < kkm());
  ringkasan();
  await simpan();
}
async function ubahMateri(v) {
  ((S.materi ||= {})[kunci(pilih.kelas)] ||= {})[pilih.mapel] = v;
  await simpan(); buka('input');
}
function tempel(e) {
  const teks = e.clipboardData.getData('text').replace(/\r/g, '').replace(/\n$/, '');
  if (e.target.tagName != 'INPUT' || !/[\t\n]/.test(teks)) return;
  e.preventDefault();
  let tr = e.target.closest('tr');
  const mulaiKol = e.target.closest('td').cellIndex - 2;
  teks.split('\n').forEach(baris => {
    if (!tr) return;
    const kotak = tr.querySelectorAll('input');
    baris.split('\t').forEach((v, i) => { if (kotak[mulaiKol + i]) kotak[mulaiKol + i].value = v; });
    window[tr.dataset.simpan](tr); tr = tr.nextElementSibling;
  });
}
function turun(e) {
  if (e.key != 'Enter' || e.target.tagName != 'INPUT') return;
  e.preventDefault();
  e.target.closest('tr').nextElementSibling?.cells[e.target.closest('td').cellIndex].firstElementChild.focus();
}

// ---------- Excel: satu sheet per mapel ----------
function rumusDeskripsi(r) {
  const q = t => `"${t.replace(/"/g, '""')}"`, materi = 'IF($B$2="","mata pelajaran "&$B$1,$B$2)';
  let f = '"-"';
  for (let i = RUMUS.length - 1; i >= 0; i--) f = `IF(R${r}>=${RUMUS[i][0]},${kalimat(i).split('{materi}').map(q).join('&' + materi + '&')},${f})`;
  return `IF(R${r}="","",${f})`;
}
function unduhNilai(hanya) {
  const wb = XLSX.utils.book_new(), dipakai = new Set();
  const list = S.siswa.filter(s => s.kelas == pilih.kelas);
  mapelUntuk(pilih.kelas).filter(m => !hanya || m.id == hanya).forEach(m => {
    const baris = list.map((s, i) => { const v = sumatif(nilaiSiswa(s.id), m.id); return [i + 1, s.nisn, s.nama, ...KOL.map((_, j) => kosong(v[j]) ? '' : +v[j])]; });
    const ws = XLSX.utils.aoa_to_sheet([['Mata Pelajaran', m.nama], ['Materi', materiKelas(pilih.kelas)[m.id] || ''], ['Kelas', pilih.kelas], ['Periode', `${S.ta} ${S.smt}`], [],
      ['No', 'NISN', 'Nama Siswa', ...KOL, 'NA Lingkup Materi', 'NA Akhir Semester', 'Nilai Rapor', 'Deskripsi Otomatis', 'Deskripsi Manual (kosong = otomatis)'], ...baris]);
    list.forEach((s, i) => {
      const r = i + 7, d = nilaiSiswa(s.id), h = hitung(sumatif(d, m.id));
      const isi = (kol, f, v) => ws[kol + r] = { t: typeof v == 'number' ? 'n' : 's', v, f };
      isi('P', `IFERROR(ROUND(AVERAGE(D${r}:M${r}),0),"")`, h[0]);
      isi('Q', `IFERROR(ROUND(AVERAGE(N${r}:O${r}),0),"")`, h[1]);
      isi('R', `IFERROR(ROUND(AVERAGE(P${r}:Q${r}),0),"")`, h[2]);
      isi('S', rumusDeskripsi(r), capaianAuto(h[2], m, pilih.kelas));
      ws['T' + r] = { t: 's', v: d.n[m.id]?.[1] || '' };
    });
    ws['!ref'] = 'A1:T' + (list.length + 6);
    ws['!cols'] = [14, 14, 32, ...Array(12).fill(10), 12, 12, 12, 80, 40].map(wch => ({ wch }));
    let nama = m.nama.replace(/[\[\]:*?\/\\]/g, ' ').slice(0, 28), n = nama, i = 2;
    while (dipakai.has(n.toLowerCase())) n = nama + ' ' + i++;
    dipakai.add(n.toLowerCase());
    XLSX.utils.book_append_sheet(wb, ws, n);
  });
  if (!wb.SheetNames.length || !list.length) return alert('Belum ada siswa atau mapel di kelas ini');
  XLSX.writeFile(wb, `nilai-${pilih.kelas}-${S.smt}.xlsx`.replace(/[\\/\s]+/g, '-'));
}
async function imporNilaiSheet(file) {
  if (!file || !confirm('Nilai di Excel akan menimpa data yang ada (baris kosong = nilai dikosongkan). Lanjutkan?')) return;
  const cadangan = JSON.stringify(S);
  try {
    const wb = XLSX.read(await file.arrayBuffer(), { type: 'array' });
    let masuk = 0, lewat = 0, sheet = 0;
    for (const nama of wb.SheetNames) {
      const rows = XLSX.utils.sheet_to_json(wb.Sheets[nama], { header: 1, defval: '' });
      const teks = v => String(v ?? '').trim();
      if (rows[0]?.[0] != 'Mata Pelajaran') continue;
      const m = S.mapel.find(m => m.nama == teks(rows[0][1])), kelas = teks(rows[2]?.[1]);
      if (!m) throw Error('Mapel tidak dikenal: ' + rows[0][1]);
      if (teks(rows[3]?.[1]) != `${S.ta} ${S.smt}`) throw Error(`File untuk periode ${rows[3]?.[1]}, sedangkan aplikasi ${S.ta} ${S.smt}`);
      sheet++;
      if (teks(rows[1]?.[1])) ((S.materi ||= {})[kunci(kelas)] ||= {})[m.id] = teks(rows[1][1]);
      rows.slice(6).forEach(r => {
        const v = KOL.map((_, j) => teks(r[3 + j])), langsung = teks(r[17]);
        const s = S.siswa.find(s => s.kelas == kelas && (teks(r[1]) ? s.nisn == teks(r[1]) : s.nama == teks(r[2])));
        if (!s) return (v.some(x => !kosong(x)) || langsung) ? lewat++ : 0;
        if (!v.every(angkaSah) || !angkaSah(langsung)) return lewat++;
        const d = rekam(s.id), akhir = hitung(v)[2];
        d.sm ||= {};
        if (akhir === '' && kosong(langsung)) { delete d.sm[m.id]; delete d.n[m.id]; return masuk++; } // baris kosong = nilai dikosongkan
        if (akhir === '') delete d.sm[m.id]; else d.sm[m.id] = v;
        d.n[m.id] = [String(akhir === '' ? langsung : akhir), teks(r[19])];
        masuk++;
      });
    }
    if (!sheet) throw Error('bukan template nilai per mapel');
    await simpan(); buka('input'); alert(`${sheet} mapel: ${masuk} nilai diimpor, ${lewat} baris dilewati.`);
  } catch (e) { S = JSON.parse(cadangan); alert('Import gagal: ' + e.message); }
}

// ---------- Template import PKL, kokurikuler & ekskul ----------
const FPKL = [['dudi', 'Nama DU/DI'], ['lokasi', 'Lokasi'], ['bulan', 'Lamanya (Bulan)'], ['nilai', 'Nilai'], ['ket', 'Keterangan']];
const siswaKelas = () => S.siswa.filter(s => s.kelas == pilih.kelas);
const isiTeks = v => String(v ?? '').trim();
function templatPkl() {
  if (!kelasXII(pilih.kelas)) return alert('Nilai PKL hanya untuk kelas XII. Pilih kelas XII terlebih dahulu.');
  templat('pkl', ['NISN', 'Nama', ...FPKL.map(f => f[1])], siswaKelas().map(s => [s.nisn, s.nama, ...FPKL.map(([k]) => nilaiSiswa(s.id).pkl[k] || '')]));
}
const imporPkl = r => {
  const s = cari(r);
  if (!s) return false;
  const p = rekam(s.id).pkl;
  FPKL.forEach(([k, l]) => { if (l in r) p[k] = isiTeks(r[l]); });
  return true;
};
function templatKokur() {
  templat('kokurikuler-ekskul', ['NISN', 'Nama', 'Kokurikuler', ...S.ekskul.map(e => e.nama)],
    siswaKelas().map(s => { const d = nilaiSiswa(s.id); return [s.nisn, s.nama, d.kokur || '', ...S.ekskul.map(e => d.e[e.id] || '')]; }));
}
const imporKokur = r => {
  const s = cari(r);
  if (!s) return false;
  const d = rekam(s.id);
  if ('Kokurikuler' in r) d.kokur = isiTeks(r.Kokurikuler);
  S.ekskul.forEach(e => { if (e.nama in r) d.e[e.id] = isiTeks(r[e.nama]); });
  return true;
};
