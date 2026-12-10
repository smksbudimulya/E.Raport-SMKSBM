let opsiCetak = { kertas: 'A4', identitas: false, semua: false };
const ttdKelas = () => S.ttd[`${S.ta}|${S.smt}|${pilih.kelas}`] || { kepsek: true };

function cetak() {
  const list = pemilih(true);
  if (!list.length) return tambah('<div class="card">Isi Data Siswa terlebih dahulu.</div>');
  const t = ttdKelas(), o = opsiCetak;
  tambah(`<form class="card noprint grid md:grid-cols-3 gap-3" onsubmit="simpanTtd(event)">
  ${field('wali', 'Wali Kelas', t.wali)}${field('nip', 'NIP Wali Kelas', t.nip)}${field('tanggal', 'Tanggal rapor (mis. 19 Desember 2026)', t.tanggal)}
  <label class="!text-sm"><input type="checkbox" name="kepsek" ${t.kepsek ? 'checked' : ''}> Tampilkan TTD Kepala Sekolah (kelas & semester ini)</label>
  <div><button class="btn">Simpan pengaturan TTD</button></div></form>
  <div class="card noprint flex flex-wrap items-center gap-3 text-sm">
  <select class="inp !w-24" onchange="opsiCetak.kertas=this.value;buka('cetak')">${opsi([['A4', 'A4'], ['F4', 'F4']], o.kertas)}</select>
  ${[['identitas', 'Sertakan identitas murid'], ['semua', 'Semua siswa di kelas']].map(([k, l]) => `<span><input type="checkbox" ${o[k] ? 'checked' : ''} onchange="opsiCetak.${k}=this.checked;buka('cetak')"> ${l}</span>`).join('')}
  <button class="btn" onclick="window.print()">Cetak / Simpan PDF</button></div>
  <style>@page{size:${o.kertas == 'F4' ? '215mm 330mm' : 'A4'};margin:12mm}</style>
  ${(o.semua ? list : list.filter(s => s.id == pilih.siswa)).map(s => (o.identitas ? halIdentitas(s) : '') + halRapor(s)).join('')}`);
}
async function simpanTtd(e) {
  e.preventDefault();
  const f = data(e.target);
  S.ttd[`${S.ta}|${S.smt}|${pilih.kelas}`] = { ...f, kepsek: !!f.kepsek };
  await simpan(); buka('cetak');
}
const wm = () => S.sekolah.logo ? `<img class="wm" src="${esc(S.sekolah.logo)}">` : '';
const blokKepsek = () => `Kepala Sekolah<div class="sp"></div><b><u>${esc(S.sekolah.kepsek || '................')}</u></b><br>NIP. ${esc(S.sekolah.nip || '-')}`;

function halIdentitas(s) {
  const baris = KOLOM.filter(([k]) => k != 'kelas').map(([k, l], i) => `<tr><td>${i + 1}.</td><td>${l}</td><td>:</td><td>${esc(s[k])}</td></tr>`).join('');
  const t = ttdKelas();
  return `<section class="rapor">${wm()}<h2 class="c" style="font-weight:bold;font-size:14px;margin-bottom:12px">IDENTITAS MURID</h2><table class="id">${baris}</table>
  ${t.kepsek ? `<div style="margin-left:60%">${esc(S.sekolah.kota)}, ${esc(s.ditgl)}<br>${blokKepsek()}</div>` : ''}</section>`;
}

function halRapor(s) {
  const d = nilaiSiswa(s.id), t = ttdKelas(), sk = S.sekolah;
  const tabel = (head, rows) => `<table class="grid"><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr>${rows}</table>`;
  const mapel = ['Umum', 'Kejuruan'].map(k => `<tr><td colspan="4"><b>Mata Pelajaran ${k}</b></td></tr>` +
    S.mapel.filter(m => m.kel == k && d.n[m.id]?.[0]).map((m, i) => `<tr><td class="c">${i + 1}</td><td>${esc(m.nama)}</td><td class="c">${esc(d.n[m.id][0])}</td><td>${esc(d.n[m.id][1])}</td></tr>`).join('')).join('');
  const eks = S.ekskul.filter(e => d.e[e.id]).map((e, i) => `<tr><td class="c">${i + 1}</td><td>${esc(e.nama)}</td><td>${esc(d.e[e.id])}</td></tr>`).join('') || '<tr><td class="c">-</td><td>-</td><td>-</td></tr>';
  const p = d.pkl;
  const info = [['Nama Murid', s.nama, 'Kelas', s.kelas], ['NIS/NISN', `${s.nis || '-'} / ${s.nisn || '-'}`, 'Fase', /^\s*(X|10)(?![A-Z0-9])/i.test(s.kelas) ? 'E' : 'F'], ['Sekolah', sk.nama, 'Semester', S.smt == 'Ganjil' ? 1 : 2], ['Alamat', sk.alamat, 'Tahun Ajaran', S.ta]]
    .map(r => `<tr><td>${r[0]}</td><td>: ${esc(r[1])}</td><td>${r[2]}</td><td>: ${esc(r[3])}</td></tr>`).join('');
  // thead membuat identitas berulang di setiap halaman cetak
  return `<section class="rapor">${wm()}<table><thead><tr><td style="border-bottom:1px solid #000"><table class="info">${info}</table></td></tr></thead><tbody><tr style="break-inside:auto"><td style="padding-top:12px">
  <h2 style="text-align:center;font-weight:bold;margin-bottom:8px">LAPORAN HASIL BELAJAR</h2>
  ${tabel(['No', 'Mata Pelajaran', 'Nilai Akhir', 'Capaian Kompetensi'], mapel)}
  ${tabel(['Kokurikuler'], `<tr><td>${esc(d.kokur || '-')}</td></tr>`)}
  ${tabel(['No', 'Ekstrakurikuler', 'Keterangan'], eks)}
  ${kelasXI(s.kelas) ? tabel(['Nama DU/DI', 'Lokasi', 'Lamanya (Bulan)', 'Nilai', 'Keterangan'], `<tr>${['dudi', 'lokasi', 'bulan', 'nilai', 'ket'].map(k => `<td>${esc(p[k] || '-')}</td>`).join('')}</tr>`) : ''}
  ${tabel(['Ketidakhadiran', 'Hari'], [['Sakit', d.s], ['Izin', d.i], ['Tanpa Keterangan', d.a]].map(r => `<tr><td>${r[0]}</td><td style="width:20%">${esc(r[1] || 0)} hari</td></tr>`).join(''))}
  ${tabel(['Catatan Wali Kelas'], `<tr><td style="height:40px">${esc(d.catatan)}</td></tr>`)}
  ${tabel(['Tanggapan Orang Tua/Wali Murid'], '<tr><td style="height:60px"></td></tr>')}
  <table class="ttd" style="break-inside:avoid"><tr><td><br>Orang Tua/Wali Murid<div class="sp"></div>................................</td>
  <td><br>${t.kepsek ? blokKepsek() : ''}</td>
  <td>${esc(sk.kota)}, ${esc(t.tanggal)}<br>Wali Kelas<div class="sp"></div><b><u>${esc(t.wali || '................')}</u></b><br>NIP. ${esc(t.nip || '-')}</td></tr></table>
  </td></tr></tbody></table></section>`;
}
