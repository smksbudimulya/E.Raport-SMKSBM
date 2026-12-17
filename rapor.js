let opsiCetak = { kertas: 'A4', identitas: false, semua: false, dok: 'rapor', sampul: false, idsek: false };
const ttdKelas = () => S.ttd[`${S.ta}|${S.smt}|${pilih.kelas}`] || { kepsek: S.smt == 'Genap' };

// data yang masih kosong pada siswa: nilai mapel dan absensi
function kurang(s) {
  const d = nilaiSiswa(s.id);
  return { nilai: mapelUntuk(s.kelas).filter(m => kosong(d.n[m.id]?.[0])), absensi: ![d.s, d.i, d.a].every(v => !kosong(v)) };
}
function peringatan(target) {
  const belum = target.map(s => [s, kurang(s)]).filter(([, k]) => k.nilai.length || k.absensi);
  window.belumCetak = belum.length;
  if (!belum.length) return '<div class="noprint card text-sm !bg-green-50 !border-green-300 text-green-900">Semua nilai dan absensi siswa yang akan dicetak sudah lengkap.</div>';
  return `<div class="noprint card !bg-amber-50 !border-amber-300 text-sm text-amber-900"><b>${belum.length} siswa belum lengkap.</b> Klik nama untuk melengkapi.<ul class="mt-2 space-y-1">${belum.map(([s, k]) => `<li><button class="text-blue-800 underline" onclick="lengkapi('${s.id}')">${esc(s.nama)}</button>: ${[k.nilai.length ? 'nilai ' + k.nilai.map(m => esc(m.nama)).join(', ') : '', k.absensi ? 'absensi' : ''].filter(Boolean).join('; ')}</li>`).join('')}</ul></div>`;
}
function lengkapi(id) {
  const k = kurang(S.siswa.find(s => s.id == id));
  pilih.siswa = id;
  if (k.nilai.length) { pilih.mode = 'mapel'; pilih.mapel = k.nilai[0].id; } else pilih.mode = 'absen';
  buka('input');
}
function cetakAman() {
  if (window.belumCetak && !confirm(`${window.belumCetak} siswa masih belum lengkap. Tetap cetak?`)) return;
  S.pernahCetak = true; simpan();
  window.print();
}

function cetak() {
  const list = pemilih(true);
  if (!list.length) return tambah('<div class="card">Isi Data Siswa terlebih dahulu.</div>');
  const t = ttdKelas(), o = opsiCetak, target = o.semua || o.dok == 'leger' ? list : list.filter(s => s.id == pilih.siswa);
  tambah(`<form class="card noprint grid md:grid-cols-3 gap-3" onsubmit="simpanTtd(event)">
  ${field('wali', 'Wali Kelas', t.wali)}${field('nip', 'NIP Wali Kelas (kosongkan jika tidak ada)', t.nip)}${field('tanggal', 'Tanggal rapor (mis. 19 Desember 2026)', t.tanggal)}
  <label class="!text-sm"><input type="checkbox" name="kepsek" onchange="this.form.requestSubmit()" ${t.kepsek ? 'checked' : ''}> Tampilkan TTD Kepala Sekolah (kelas & semester ini)</label>
  <div><button class="btn">Simpan pengaturan TTD</button></div></form>
  <div class="card noprint flex flex-wrap items-center gap-3 text-sm">
  <select class="inp !w-24" onchange="opsiCetak.kertas=this.value;buka('cetak')">${opsi([['A4', 'A4'], ['F4', 'F4']], o.kertas)}</select>
  <select class="inp !w-40" onchange="opsiCetak.dok=this.value;buka('cetak')">${opsi([['rapor', 'Rapor siswa'], ['leger', 'Leger kelas']], o.dok)}</select>
  ${o.dok == 'leger' ? '' : [['sampul', 'Sertakan sampul'], ['idsek', 'Sertakan identitas sekolah'], ['identitas', 'Sertakan identitas murid'], ['semua', 'Semua siswa di kelas']].map(([k, l]) => `<span><input type="checkbox" ${o[k] ? 'checked' : ''} onchange="opsiCetak.${k}=this.checked;buka('cetak')"> ${l}</span>`).join('')}
  <label>Foto 3x4 siswa terpilih<input type="file" accept="image/*" onchange="pasangFoto(this.files[0])"></label>
  <button class="btn" onclick="cetakAman()">Cetak / Simpan PDF</button></div>
  ${peringatan(target)}
  ${S.sekolah.logo ? `<img class="wm-cetak" src="${esc(S.sekolah.logo)}">` : ''}
  <style>.rapor.sampul,.rapor.idsek{height:${o.kertas == 'F4' ? '298mm' : '265mm'}}</style>
  <style>@page{size:${o.kertas == 'F4' ? (o.dok == 'leger' ? '330mm 215mm' : '215mm 330mm') : (o.dok == 'leger' ? 'A4 landscape' : 'A4')};margin:12mm}</style>
  ${o.dok == 'leger' ? halLeger(list) : target.map(s => (o.sampul ? halSampul(s) : '') + (o.idsek ? halIdSekolah() : '') + (o.identitas ? halIdentitas(s) : '') + halRapor(s)).join('')}`);
}
async function simpanTtd(e) {
  e.preventDefault();
  const f = data(e.target);
  S.ttd[`${S.ta}|${S.smt}|${pilih.kelas}`] = { ...f, kepsek: !!f.kepsek };
  await simpan(); buka('cetak');
}
const wm = () => S.sekolah.logo ? `<img class="wm" src="${esc(S.sekolah.logo)}">` : '';
const adaNip = n => String(n ?? '').trim() !== '' && String(n).trim() != '-';
// nama bergaris bawah; NIP rata kiri dengan huruf pertama nama, dan tidak tampil bila kosong
const namaTtd = (nama, nip) => `<span style="display:inline-block;text-align:left"><b><u>${esc(nama)}</u></b>${adaNip(nip) ? `<br>NIP. ${esc(String(nip).trim())}` : ''}</span>`;
const blokKepsek = () => `Kepala Sekolah<div class="sp"></div>${namaTtd(S.sekolah.kepsek || '................', S.sekolah.nip)}`;

const SILUET = '<svg viewBox="0 0 30 40" width="100%" height="100%"><g fill="#a9a9a9"><circle cx="15" cy="13" r="7"/><path d="M0 40v-9l11-5v-8h8v8l11 5v9z"/></g></svg>';

function halIdentitas(s) {
  // [nomor, label, nilai]; nilai null = judul kelompok tanpa titik dua
  const rows = [
    ['1.', 'Nama Lengkap', s.nama], ['2.', 'Nomor Induk/NISN', `${s.nis || '-'} / ${s.nisn || '-'}`],
    ['3.', 'Tempat, Tanggal Lahir', [s.tempat, s.tgl].filter(Boolean).join(', ')], ['4.', 'Jenis Kelamin', s.jk],
    ['5.', 'Agama', s.agama], ['6.', 'Status dalam Keluarga', s.status], ['7.', 'Anak ke', s.anak],
    ['8.', 'Alamat Murid', s.alamat], ['9.', 'Nomor Telepon Rumah', s.telp], ['10.', 'Sekolah Asal', s.asal],
    ['11.', 'Diterima di sekolah ini', ''], ['', 'Di kelas', s.dikelas], ['', 'Pada tanggal', s.ditgl],
    ['12.', 'Nama Orang Tua', null], ['', 'a. Ayah', s.ayah], ['', 'b. Ibu', s.ibu],
    ['13.', 'Alamat Orang Tua', s.alamatOrtu], ['', 'Nomor Telepon Rumah', s.telpOrtu],
    ['14.', 'Pekerjaan Orang Tua :', null], ['', 'a. Ayah', s.kerjaAyah], ['', 'b. Ibu', s.kerjaIbu],
    ['15.', 'Nama Wali Murid', s.wali], ['16.', 'Alamat Wali Murid', s.alamatWali], ['', '', null],
    ['', 'Nomor Telepon Rumah', s.telpWali], ['17.', 'Pekerjaan Wali Murid', s.kerjaWali]
  ].map(([n, l, v]) => `<tr><td>${n}</td><td>${l}</td><td>${v === null ? '' : ':'}</td><td>${esc(v)}</td></tr>`).join('');
  return `<section class="rapor identitas">${wm()}<h2>IDENTITAS MURID</h2>
  <table class="idm"><colgroup><col style="width:10.5mm"><col style="width:55.5mm"><col style="width:5mm"><col></colgroup>${rows}</table>
  <div class="bawah">
  <div class="foto">${s.foto ? `<img src="${esc(s.foto)}">` : SILUET}</div>
  <div class="ks">${esc(S.sekolah.kota)}, ${esc(s.ditgl)}<br>${blokKepsek()}</div></div></section>`;
}

function pasangFoto(file) {
  const img = new Image();
  img.onload = async () => {
    const c = document.createElement('canvas'); c.width = 354; c.height = 472; // rasio 3x4
    const k = Math.max(c.width / img.width, c.height / img.height), w = img.width * k, h = img.height * k;
    c.getContext('2d').drawImage(img, (c.width - w) / 2, (c.height - h) / 2, w, h);
    URL.revokeObjectURL(img.src);
    S.siswa.find(s => s.id == pilih.siswa).foto = c.toDataURL('image/jpeg', 0.85);
    await simpan(); buka('cetak');
  };
  img.src = URL.createObjectURL(file);
}

function halRapor(s) {
  const d = nilaiSiswa(s.id), t = ttdKelas(), sk = S.sekolah;
  const tabel = (head, rows, lebar = []) => `<table class="kotak ${head.includes('Mata Pelajaran') ? 'panjang' : ''}"><colgroup>${lebar.map(w => `<col style="width:${w}">`).join('')}</colgroup><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr>${rows}</table>`;
  const mapel = ['Umum', 'Kejuruan'].map(k => `<tr><td colspan="4"><b>Mata Pelajaran ${k}</b></td></tr>` +
    S.mapel.filter(m => m.kel == k && d.n[m.id]?.[0]).map((m, i) => `<tr><td class="c">${i + 1}</td><td>${esc(m.nama)}</td><td class="c">${esc(d.n[m.id][0])}</td><td>${esc(d.n[m.id][1] || capaianAuto(d.n[m.id][0], m, s.kelas))}</td></tr>`).join('')).join('');
  const eks = S.ekskul.filter(e => d.e[e.id]).map((e, i) => `<tr><td class="c">${i + 1}</td><td>${esc(e.nama)}</td><td>${esc(d.e[e.id])}</td></tr>`).join('') || '<tr><td class="c">-</td><td>-</td><td>-</td></tr>';
  const p = d.pkl;
  const info = [['Nama Murid', s.nama, 'Kelas', s.kelas], ['NIS/NISN', `${s.nis || '-'} / ${s.nisn || '-'}`, 'Fase', /^\s*(X|10)(?![A-Z0-9])/i.test(s.kelas) ? 'E' : 'F'], ['Sekolah', sk.nama, 'Semester', S.smt], ['Alamat', sk.alamat, 'Tahun Ajaran', S.ta]]
    .map(r => `<tr><td>${r[0]}</td><td>: ${esc(r[1])}</td><td>${r[2]}</td><td>: ${esc(r[3])}</td></tr>`).join('');
  // thead membuat identitas berulang di setiap halaman cetak
  return `<section class="rapor">${wm()}<table><thead><tr><td style="border-bottom:1px solid #000"><table class="info">${info}</table></td></tr></thead><tbody><tr style="break-inside:auto"><td style="padding-top:12px">
  <h2 style="text-align:center;font-weight:bold;margin-bottom:8px">LAPORAN HASIL BELAJAR</h2>
  ${tabel(['No', 'Mata Pelajaran', 'Nilai Akhir', 'Capaian Kompetensi'], mapel, ['6%', '23%', '11%'])}
  ${tabel(['Kokurikuler'], `<tr><td class="teks">${esc(kalimatKokur(d, s.kelas) || '-')}</td></tr>`)}
  ${tabel(['No', 'Ekstrakurikuler', 'Keterangan'], eks, ['6%', '30%'])}
  ${kelasXII(s.kelas) ? tabel(['Nama DU/DI', 'Lokasi', 'Lamanya (Bulan)', 'Nilai', 'Keterangan'], `<tr>${['dudi', 'lokasi', 'bulan', 'nilai', 'ket'].map(k => `<td>${esc(p[k] || '-')}</td>`).join('')}</tr>`) : ''}
  <div class="duo">${tabel(['<span>Ketidakhadiran</span>'], [['Sakit', d.s], ['Izin', d.i], ['Tanpa Keterangan', d.a]].map(r => `<tr><td>${r[0]}</td><td>: ${esc(r[1] || 0)} hari</td></tr>`).join(''), ['60%', '40%']).replace('<th>', '<th colspan="2">')}
  ${tabel(['Catatan Wali Kelas'], `<tr><td class="teks">${esc(d.catatan)}</td></tr>`)}</div>
  ${S.smt == 'Genap' && d.naik ? tabel(['Keputusan'], `<tr><td><b>${esc(d.naik)}</b></td></tr>`) : ''}
  ${tabel(['Tanggapan Orang Tua/Wali Murid'], '<tr><td style="height:60px"></td></tr>')}
  <table class="ttd" style="break-inside:avoid"><tr><td><br>Orang Tua Murid<div class="sp"></div>................................</td>
  <td><br>${t.kepsek ? blokKepsek() : ''}</td>
  <td>${esc(sk.kota || '..........')}, ${esc(t.tanggal || '..........')}<br>Wali Kelas<div class="sp"></div>${namaTtd(t.wali || '................', t.nip)}</td></tr></table>
  </td></tr></tbody></table></section>`;
}

function halLeger(list) {
  const sk = S.sekolah, t = ttdKelas();
  const mapel = ['Umum', 'Kejuruan'].flatMap(k => mapelUntuk(pilih.kelas).filter(m => m.kel == k));
  const baris = list.map(s => {
    const d = nilaiSiswa(s.id), v = mapel.map(m => d.n[m.id]?.[0]), a = v.filter(x => !kosong(x)).map(Number);
    return { s, d, v, jml: a.length ? a.reduce((p, q) => p + q, 0) : null, n: a.length };
  });
  const rank = b => b.jml === null ? '-' : 1 + baris.filter(x => x.jml !== null && x.jml > b.jml).length;
  const sel = x => kosong(x) ? '' : (+x < kkm() ? `<span style="color:#b91c1c;font-weight:bold">${esc(x)}</span>` : esc(x));
  const stat = (nama, f) => `<tr><td colspan="3"><b>${nama}</b></td>${mapel.map((m, i) => { const a = baris.map(b => b.v[i]).filter(x => !kosong(x)).map(Number); return `<td class="c">${a.length ? f(a) : ''}</td>`; }).join('')}<td colspan="6"></td></tr>`;
  const v = t => `<th class="v"><div>${t}</div></th>`;
  return `<section class="rapor leger">${wm()}<h2 style="text-align:center;font-weight:bold;font-size:14px;margin-bottom:6px">LEGER NILAI</h2>
  <table class="info" style="width:auto;margin-bottom:8px"><tr><td>Sekolah</td><td>: ${esc(sk.nama)}</td></tr><tr><td>Kelas</td><td>: ${esc(pilih.kelas)}</td></tr><tr><td>Semester / Tahun Ajaran</td><td>: ${S.smt} / ${esc(S.ta)}</td></tr></table>
  <table class="kotak panjang"><tr><th>No</th><th>Nama Siswa</th><th>NISN</th>${mapel.map(m => v(esc(m.nama))).join('')}${v('Jumlah')}${v('Rata-rata')}${v('Peringkat')}${v('Sakit')}${v('Izin')}${v('Alpa')}</tr>
  ${baris.map((b, i) => `<tr><td class="c">${i + 1}</td><td>${esc(b.s.nama)}</td><td>${esc(b.s.nisn)}</td>${b.v.map(x => `<td class="c">${sel(x)}</td>`).join('')}<td class="c">${b.jml ?? ''}</td><td class="c">${b.n ? (b.jml / b.n).toFixed(2) : ''}</td><td class="c">${rank(b)}</td><td class="c">${esc(b.d.s)}</td><td class="c">${esc(b.d.i)}</td><td class="c">${esc(b.d.a)}</td></tr>`).join('')}
  ${stat('Rata-rata', a => (a.reduce((p, q) => p + q, 0) / a.length).toFixed(1))}${stat('Tertinggi', a => Math.max(...a))}${stat('Terendah', a => Math.min(...a))}</table>
  <table class="ttd" style="break-inside:avoid"><tr><td>${t.kepsek ? blokKepsek() : ''}</td><td></td><td>${esc(sk.kota || '..........')}, ${esc(t.tanggal || '..........')}<br>Wali Kelas<div class="sp"></div>${namaTtd(t.wali || '................', t.nip)}</td></tr></table></section>`;
}

// ---------- Sampul dan identitas sekolah ----------
function halSampul(s) {
  const sk = S.sekolah, kem = (sk.kementerian || 'KEMENTERIAN PENDIDIKAN DAN KEBUDAYAAN REPUBLIK INDONESIA').replace(/\s+REPUBLIK INDONESIA/i, '\nREPUBLIK INDONESIA');
  const kotak = t => `<div class="kt">${esc(t)}</div>`;
  return `<section class="rapor sampul">${sk.logo ? `<img src="${esc(sk.logo)}">` : '<div style="height:40mm"></div>'}
  <div class="jd"><div class="rp">RAPOR</div><div>PESERTA DIDIK</div><div>SEKOLAH MENENGAH KEJURUAN</div><div>${esc((sk.nama || '').toUpperCase())}</div></div>
  <div class="lb">Nama Peserta Didik :</div>${kotak(s.nama)}<div class="lb" style="margin-top:6mm">NIS / NISN</div>${kotak(`${s.nis || '-'} / ${s.nisn || '-'}`)}
  <div class="km">${esc(kem)}</div></section>`;
}
function halIdSekolah() {
  const sk = S.sekolah;
  const baris = [['Nama Sekolah', sk.nama], ['NPSN', sk.npsn], ['Alamat Sekolah', sk.alamat], ['Kode Pos', sk.kodepos], ['Desa / Kelurahan', sk.desa], ['Kecamatan', sk.kecamatan], ['Kabupaten / Kota', sk.kabupaten], ['Provinsi', sk.provinsi], ['Website', sk.website], ['E-mail', sk.email]];
  return `<section class="rapor idsek"><div class="jd"><div class="rp">RAPOR</div><div>PESERTA DIDIK</div><div>SEKOLAH MENENGAH KEJURUAN (SMK)</div></div>
  <table>${baris.map(([l, v]) => `<tr><td>${l}</td><td>: ${esc(v)}</td></tr>`).join('')}</table></section>`;
}
