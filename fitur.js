// ---------- Riwayat kelas per tahun ajaran ----------
// s.kelas selalu berisi kelas pada tahun ajaran aktif; arsipnya di s.riwayat
function kelasPada(s, ta) {
  const r = s.riwayat || {};
  return r[ta] ?? r[Object.keys(r).sort().pop()] ?? s.kelas;
}
function gantiTa(baru) {
  S.siswa.forEach(s => (s.riwayat ||= {})[S.ta] = s.kelas);
  S.ta = baru;
  S.siswa.forEach(s => s.kelas = kelasPada(s, baru));
}

// ---------- Mapel per kelas (disimpan yang TIDAK diajarkan) ----------
const mapelUntuk = kelas => S.mapel.filter(m => !S.tanpa?.[kelas]?.includes(m.id));
function kartuMapelKelas() {
  const ks = daftarKelas();
  if (!ks.length) return;
  if (!ks.includes(pilih.kelas)) pilih.kelas = ks[0];
  const aktif = mapelUntuk(pilih.kelas);
  tambah(`<form class="card" onsubmit="simpanMapelKelas(event)"><h2 class="font-bold mb-2">Mapel yang diajarkan per kelas</h2>
  <select class="inp !w-64 mb-3" onchange="pilih.kelas=this.value;buka('master')">${opsi(ks.map(k => [k, k]), pilih.kelas)}</select>
  <div class="grid md:grid-cols-3 gap-2 mb-3">${S.mapel.map(m => `<label class="!text-sm"><input type="checkbox" name="${m.id}" ${aktif.includes(m) ? 'checked' : ''}> ${esc(m.nama)}</label>`).join('')}</div>
  <button class="btn">Simpan mapel kelas ini</button></form>`);
}
async function simpanMapelKelas(e) {
  e.preventDefault();
  const f = data(e.target);
  (S.tanpa ||= {})[pilih.kelas] = S.mapel.filter(m => !f[m.id]).map(m => m.id);
  await simpan(); alert('Tersimpan');
}

// ---------- Kenaikan kelas ----------
function pilihanNaik(kelas) {
  if (/^\s*(XII|12)(?![A-Z0-9])/i.test(kelas)) return ['Lulus', 'Tidak lulus'];
  return kelasXI(kelas) ? ['Naik ke kelas XII', 'Tinggal di kelas XI'] : ['Naik ke kelas XI', 'Tinggal di kelas X'];
}

// ---------- Status kelengkapan ----------
function status() {
  const list = pemilih(false), mapel = mapelUntuk(pilih.kelas);
  const tanda = ok => ok ? '<span class="text-green-700">Lengkap</span>' : '<span class="text-red-700 font-medium">Belum</span>';
  const ada = v => String(v ?? '').trim() !== '';
  const kolom = ['Nilai', 'Absensi', 'Catatan', ...(kelasXII(pilih.kelas) ? ['PKL'] : []), ...(S.smt == 'Genap' ? ['Kenaikan'] : []), 'NISN'];
  tambah(`<div class="card overflow-x-auto"><p class="text-sm mb-2">Klik nama siswa untuk melengkapi. Absensi dianggap lengkap jika ketiga kolom terisi (isi 0 bila nihil).</p>
  <table class="tbl"><tr><th>Nama</th>${kolom.map(k => `<th>${k}</th>`).join('')}</tr>${list.map(s => {
    const d = nilaiSiswa(s.id), n = mapel.filter(m => ada(d.n[m.id]?.[0])).length;
    const cek = { Nilai: `${tanda(n == mapel.length)} (${n}/${mapel.length})`, Absensi: tanda([d.s, d.i, d.a].every(ada)), Catatan: tanda(ada(d.catatan)), PKL: tanda(ada(d.pkl.dudi) && ada(d.pkl.nilai)), Kenaikan: tanda(ada(d.naik)), NISN: tanda(ada(s.nisn)) };
    return `<tr><td><button class="text-blue-700 text-left" onclick="pilih.siswa='${s.id}';pilih.mode='absen';buka('input')">${esc(s.nama)}</button></td>${kolom.map(k => `<td>${cek[k]}</td>`).join('')}</tr>`;
  }).join('') || '<tr><td>Belum ada siswa.</td></tr>'}</table></div>`);
}

// ---------- Gabung data antar wali kelas ----------
function kartuKelas() {
  const ks = daftarKelas();
  if (!ks.includes(pilih.kelas)) pilih.kelas = ks[0] || '';
  tambah(`<div class="card"><h2 class="font-bold">Kirim & gabungkan data per kelas</h2><p class="text-sm mb-3">Wali kelas mengekspor kelasnya (${esc(S.ta)} ${S.smt}), lalu admin menggabungkannya. Data sekolah dan kelas lain tidak diubah.</p>
  <div class="flex flex-wrap gap-2"><select class="inp !w-56" onchange="pilih.kelas=this.value">${opsi(ks.map(k => [k, k]), pilih.kelas)}</select><button class="btn" onclick="eksporKelas()">Export Data Kelas</button>
  <label class="btn alt">Gabungkan File Kelas<input type="file" accept=".json" hidden onchange="gabungKelas(this.files[0])"></label></div></div>`);
}
function eksporKelas() {
  const kelas = pilih.kelas, p = `${S.ta}|${S.smt}`, siswa = S.siswa.filter(s => s.kelas == kelas);
  if (!siswa.length) return alert('Belum ada siswa di kelas ini');
  const paket = { jenis: 'erapor-kelas', ta: S.ta, smt: S.smt, kelas, siswa, mapel: S.mapel, ekskul: S.ekskul,
    nilai: Object.fromEntries(siswa.map(s => [s.id, S.nilai[`${p}|${s.id}`]])), ttd: S.ttd[`${p}|${kelas}`], materi: S.materi?.[`${p}|${kelas}`], tanpa: S.tanpa?.[kelas] };
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(paket)], { type: 'application/json' }));
  a.download = `kelas-${kelas}-${S.smt}-${S.ta}.json`.replace(/[\\/\s]+/g, '-');
  a.click(); URL.revokeObjectURL(a.href);
}
async function gabungKelas(file) {
  if (!file) return;
  const cadangan = JSON.stringify(S);
  try {
    const x = JSON.parse(await file.text());
    if (x.jenis != 'erapor-kelas') throw Error('bukan file data kelas');
    if (!confirm(`Gabungkan ${x.kelas}, ${x.ta} ${x.smt}? Nilai siswa kelas ini pada periode tersebut akan ditimpa isi file.`)) return;
    const p = `${x.ta}|${x.smt}`;
    // cocokkan mapel/ekskul berdasarkan nama karena id bisa berbeda antar perangkat
    const peta = jenis => Object.fromEntries(x[jenis].map(m => {
      let ada = S[jenis].find(y => y.nama == m.nama);
      if (!ada) S[jenis].push(ada = { ...m });
      return [m.id, ada.id];
    }));
    const pm = peta('mapel'), pe = peta('ekskul');
    const ubah = (obj, p2) => Object.fromEntries(Object.entries(obj || {}).filter(([k]) => p2[k]).map(([k, v]) => [p2[k], v]));
    x.siswa.forEach(({ id, riwayat, kelas, ...isi }) => {
      let s = S.siswa.find(s => isi.nisn ? s.nisn == isi.nisn : s.nama == isi.nama && kelasPada(s, x.ta) == x.kelas);
      if (!s) S.siswa.push(s = { id: uid(), kelas: x.kelas });
      Object.entries(isi).forEach(([k, v]) => { if (v) s[k] = v; });
      (s.riwayat ||= {})[x.ta] = x.kelas;
      if (x.ta == S.ta) s.kelas = x.kelas;
      const d = x.nilai[id];
      if (d) S.nilai[`${p}|${s.id}`] = { ...d, n: ubah(d.n, pm), sm: ubah(d.sm, pm), e: ubah(d.e, pe) };
    });
    if (x.ttd) S.ttd[`${p}|${x.kelas}`] = x.ttd;
    if (x.materi) (S.materi ||= {})[`${p}|${x.kelas}`] = ubah(x.materi, pm);
    if (x.tanpa) (S.tanpa ||= {})[x.kelas] = x.tanpa.map(i => pm[i]).filter(Boolean);
    await simpan(); buka('backup'); alert(`${x.siswa.length} siswa digabungkan.`);
  } catch (e) { S = JSON.parse(cadangan); alert('Gagal menggabungkan: ' + e.message); }
}
