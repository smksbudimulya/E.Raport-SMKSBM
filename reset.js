// ---------- Import yang MENGGANTI data + hapus data ----------
const norm = v => String(v ?? '').trim().toLowerCase().replace(/\s+/g, ' ');
const digit = v => String(v ?? '').replace(/\D/g, '').replace(/^0+/, ''); // NISN 0096728829 dan 96728829 dianggap sama

function rencanaSiswa(rows) {
  const pakai = new Set(), kunci = new Set(), plan = [];
  rows.forEach(r => {
    const x = {}; KOLOM.forEach(([k, l]) => x[k] = String(r[l] ?? '').trim());
    if (!x.nama || !x.kelas) return;
    const kd = digit(x.nisn) ? 'n' + digit(x.nisn) : `m${norm(x.nama)}|${norm(x.kelas)}`;
    if (kunci.has(kd)) return; // baris ganda di Excel
    kunci.add(kd);
    const bebas = S.siswa.filter(s => !pakai.has(s)), sama = bebas.filter(s => norm(s.nama) == norm(x.nama));
    const cocok = (digit(x.nisn) && bebas.find(s => digit(s.nisn) == digit(x.nisn))) || sama.find(s => norm(s.kelas) == norm(x.kelas)) || (sama.length == 1 ? sama[0] : null);
    if (cocok) pakai.add(cocok);
    plan.push({ x, cocok });
  });
  return { plan, hapus: S.siswa.filter(s => !pakai.has(s)) };
}
function terapkanSiswa(p) {
  const baru = p.plan.map(({ x, cocok }) => cocok ? Object.assign(cocok, x) : { id: uid(), ...x });
  p.hapus.forEach(s => Object.keys(S.nilai).filter(k => k.endsWith('|' + s.id)).forEach(k => delete S.nilai[k]));
  S.siswa = baru;
}
function rencanaDaftar(jenis, rows) {
  const kolom = jenis == 'mapel' ? 'Nama Mapel' : 'Nama Ekstrakurikuler', pakai = new Set(), ada = new Set(), plan = [];
  rows.forEach(r => {
    const nama = String(r[kolom] ?? '').trim();
    if (!nama || ada.has(norm(nama))) return;
    ada.add(norm(nama));
    const cocok = S[jenis].find(m => !pakai.has(m) && norm(m.nama) == norm(nama));
    if (cocok) pakai.add(cocok);
    plan.push({ nama, cocok, kel: /kejuruan/i.test(r.Kelompok) ? 'Kejuruan' : /umum/i.test(r.Kelompok) ? 'Umum' : cocok?.kel || 'Umum' });
  });
  return { plan, hapus: S[jenis].filter(m => !pakai.has(m)) };
}
function terapkanDaftar(jenis, p) {
  S[jenis] = p.plan.map(({ nama, cocok, kel }) => { const o = cocok || { id: uid() }; o.nama = nama; if (jenis == 'mapel') o.kel = kel; return o; });
  const ids = new Set(p.hapus.map(m => m.id));
  Object.values(S.nilai).forEach(d => ids.forEach(id => { delete d.n?.[id]; delete d.sm?.[id]; delete d.e?.[id]; }));
  Object.values(S.materi || {}).forEach(v => ids.forEach(id => delete v[id]));
  Object.keys(S.tanpa || {}).forEach(k => S.tanpa[k] = S.tanpa[k].filter(i => !ids.has(i)));
}
async function imporGanti(file, jenis) {
  if (!file) return;
  const cadangan = JSON.stringify(S);
  try {
    const wb = XLSX.read(await file.arrayBuffer(), { type: 'array' });
    const rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: '', raw: false });
    const p = jenis == 'siswa' ? rencanaSiswa(rows) : rencanaDaftar(jenis, rows);
    if (!p.plan.length) throw Error('tidak ada baris yang valid. Pakai template dan jangan ubah judul kolom');
    const nama = { siswa: 'siswa', mapel: 'mata pelajaran', ekskul: 'ekstrakurikuler' }[jenis], baru = p.plan.filter(x => !x.cocok).length;
    if (!confirm(`Ganti seluruh data ${nama} dengan isi Excel?\n• Baru: ${baru}\n• Diperbarui: ${p.plan.length - baru}\n• Dihapus (tidak ada di Excel): ${p.hapus.length}${p.hapus.length ? ', beserta nilainya' : ''}`)) return;
    jenis == 'siswa' ? terapkanSiswa(p) : terapkanDaftar(jenis, p);
    await simpan(); buka(hal); alert(`Import selesai: ${p.plan.length} ${nama} (baru ${baru}, dihapus ${p.hapus.length}).`);
  } catch (e) { S = JSON.parse(cadangan); alert('Import gagal: ' + e.message); }
}

function kartuHapus() {
  tambah(`<div class="card !border-red-300"><h2 class="font-bold text-red-700">Hapus data</h2><p class="text-sm mb-3">Sebelum menghapus, backup .json diunduh otomatis. Jadi masih bisa dipulihkan lewat Restore.</p>
  <div class="flex flex-wrap gap-2">${[['nilai', 'Hapus nilai & absensi'], ['siswa', 'Hapus siswa + nilainya'], ['semua', 'Hapus SEMUA data']].map(([j, t]) => `<button class="btn !bg-red-700 hover:!bg-red-800" onclick="hapusData('${j}')">${t}</button>`).join('')}</div></div>`);
}
async function hapusData(jenis) {
  const info = { nilai: 'seluruh nilai, absensi, catatan, kokurikuler, ekskul siswa, dan PKL (siswa, mapel, dan sekolah tetap)', siswa: 'seluruh data siswa beserta nilainya (sekolah dan mapel tetap)', semua: 'SEMUA data: sekolah, siswa, mapel, ekskul, nilai, dan pengaturan' }[jenis];
  if (!confirm(`Hapus ${info}?\nBackup otomatis diunduh lebih dulu.`)) return;
  if (jenis == 'semua' && prompt('Ketik HAPUS (huruf besar) untuk memastikan') !== 'HAPUS') return alert('Dibatalkan. Data tidak dihapus.');
  ekspor();
  if (jenis == 'nilai') { S.nilai = {}; S.materi = {}; S.kegiatan = {}; }
  else if (jenis == 'siswa') { S.siswa = []; S.nilai = {}; }
  else { S = awal(); S.mapel = []; S.ekskul = []; pilih = { kelas: '', siswa: '' }; }
  await simpan(); buka('beranda'); alert('Data dihapus.');
}
