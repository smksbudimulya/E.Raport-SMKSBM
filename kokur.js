// ---------- Deskripsi kokurikuler otomatis (format e-Rapor) ----------
const DIM_BAWAAN = [
  ['keimanan dan ketakwaan terhadap Tuhan Yang Maha Esa', ['hubungan dengan Tuhan Yang Maha Esa']],
  ['kewargaan', ['lokal', 'nasional', 'global']],
  ['penalaran kritis', ['penyampaian argumentasi', 'pengambilan keputusan', 'penyelesaian masalah']],
  ['kreativitas', ['gagasan baru']],
  ['kolaborasi', ['berbagi']],
  ['kemandirian', ['bertanggung jawab', 'kepemimpinan', 'pengembangan diri']],
  ['kesehatan', ['hidup bersih dan sehat', 'kebugaran, kesehatan fisik dan kesehatan mental', 'kesehatan lingkungan']],
  ['komunikasi', ['membaca']]
];
const LV_BAWAAN = ['cakap', 'sangat cakap', 'cukup cakap', 'perlu pendampingan'];
const dimK = () => S.kokurDim || DIM_BAWAAN, lvK = () => S.kokurLv || LV_BAWAAN;
const kegiatanKelas = kelas => S.kegiatan?.[`${S.ta}|${S.smt}|${kelas}`] || '';

function kokurAuto(d, kelas) {
  const dipilih = dimK().map(([n], i) => [n, d.kd?.[i]]).filter(([, sub]) => sub);
  if (!dipilih.length) return '';
  const kg = kegiatanKelas(kelas).trim();
  return [`Pada semester ini, ananda menunjukkan capaian yang baik dalam penguatan profil lulusan${kg ? ', yang ditunjukkan melalui kegiatan kokurikuler ' + kg : ''}.`,
    ...dipilih.map(([n, sub]) => `Pada dimensi ${n}, ananda ${d.lvKokur || lvK()[0]} dalam subdimensi ${sub}.`)].join('\n');
}
const kalimatKokur = (d, kelas) => kosong(d.kokur) ? kokurAuto(d, kelas) : d.kokur;

function perKokur() {
  const list = pemilih(false), dim = dimK();
  if (!list.length) return tambah('<div class="card">Isi Data Siswa terlebih dahulu.</div>');
  const opt = (i, v) => '<option value="">-</option>' + [...new Set([...dim[i][1], v].filter(Boolean))].map(x => `<option value="${esc(x)}" ${x == v ? 'selected' : ''}>${esc(x)}</option>`).join('');
  const optLv = v => lvK().map(x => `<option ${x == v ? 'selected' : ''}>${esc(x)}</option>`).join('');
  tambah(`<div class="card grid md:grid-cols-2 gap-3"><label>Kegiatan kokurikuler (${esc(pilih.kelas)}, ${S.smt} ${esc(S.ta)})<input class="inp" value="${esc(kegiatanKelas(pilih.kelas))}" placeholder="mis. Kewirausahaan Muda dan Ekonomi Kreatif" onchange="ubahKegiatan(this.value)"></label>
  <div class="flex items-end"><button class="btn alt" onclick="document.getElementById('pgKokur').classList.toggle('hidden')">Atur subdimensi & predikat</button></div></div>
  <form id="pgKokur" class="card hidden space-y-2" onsubmit="simpanPengKokur(event)"><h3 class="font-bold">Subdimensi tiap dimensi (satu per baris)</h3>
  ${dim.map(([n, subs], i) => `<label>${esc(n)}<textarea class="inp" rows="3" name="d${i}">${esc(subs.join('\n'))}</textarea></label>`).join('')}
  <label>Daftar predikat (baris pertama = bawaan)<textarea class="inp" rows="3" name="lv">${esc(lvK().join('\n'))}</textarea></label><button class="btn">Simpan</button></form>
  <div class="card"><p class="text-sm mb-2">Pilih subdimensi tiap dimensi; kotak di bawah nama dimensi mengisi semua siswa sekaligus. Deskripsi tersusun otomatis seperti e-Rapor dan boleh diedit manual.</p>
  <div class="gulir"><table class="tbl nil"><tr><th>No</th><th class="min-w-[180px]">Nama Siswa</th>${dim.map(([n], i) => `<th class="min-w-[190px] capitalize">${esc(n)}<select class="block w-full mt-1 text-xs text-black rounded" onchange="isiSemuaKokur(${i},this.value)">${opt(i, '')}</select></th>`).join('')}<th>Predikat<select class="block w-full mt-1 text-xs text-black rounded" onchange="isiSemuaKokur(-1,this.value)">${optLv('')}</select></th><th class="min-w-[420px]">Deskripsi</th></tr>
  ${list.map((s, n) => { const d = nilaiSiswa(s.id), auto = kokurAuto(d, pilih.kelas); return `<tr data-id="${s.id}" data-simpan="simpanKokur"><td>${n + 1}</td><td>${esc(s.nama)}</td>${dim.map((_, i) => `<td class="!p-0"><select class="w-full px-1 py-1.5 text-xs bg-transparent" data-i="${i}" onchange="simpanKokur(this.closest('tr'))">${opt(i, d.kd?.[i])}</select></td>`).join('')}<td class="!p-0"><select class="w-full px-1 py-1.5 text-xs bg-transparent" data-k="lv" onchange="simpanKokur(this.closest('tr'))">${optLv(d.lvKokur)}</select></td><td><textarea class="inp" rows="4" data-auto="${esc(auto)}" onchange="simpanKokur(this.closest('tr'))">${esc(d.kokur || auto)}</textarea></td></tr>`; }).join('')}</table></div></div>`);
}
function terapKokur(tr) {
  const d = rekam(tr.dataset.id), area = tr.querySelector('textarea');
  d.kd = {};
  tr.querySelectorAll('select[data-i]').forEach(x => { if (x.value) d.kd[x.dataset.i] = x.value; });
  d.lvKokur = tr.querySelector('[data-k="lv"]').value;
  d.kokur = area.value === area.dataset.auto ? '' : area.value; // sama dengan otomatis = tidak dianggap manual
  const auto = kokurAuto(d, pilih.kelas);
  area.dataset.auto = auto; area.value = d.kokur || auto;
}
const simpanKokur = tr => { terapKokur(tr); return simpan(); };
function isiSemuaKokur(i, v) {
  document.querySelectorAll('tr[data-simpan="simpanKokur"]').forEach(tr => {
    const sel = i < 0 ? tr.querySelector('[data-k="lv"]') : tr.querySelector(`select[data-i="${i}"]`);
    sel.value = v; terapKokur(tr);
  });
  simpan();
}
async function ubahKegiatan(v) { ((S.kegiatan ||= {}))[`${S.ta}|${S.smt}|${pilih.kelas}`] = v.trim(); await simpan(); buka('input'); }
async function simpanPengKokur(e) {
  e.preventDefault();
  const f = data(e.target), baris = t => t.split('\n').map(x => x.trim()).filter(Boolean);
  S.kokurDim = dimK().map(([n], i) => [n, baris(f['d' + i])]);
  if (baris(f.lv).length) S.kokurLv = baris(f.lv);
  await simpan(); buka('input'); alert('Pengaturan kokurikuler tersimpan');
}
