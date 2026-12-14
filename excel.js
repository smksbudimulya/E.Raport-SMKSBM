// Export & import master: seluruh data dalam satu file Excel (banyak sheet)
const KP = ['Tahun Ajaran', 'Semester', 'NISN', 'Nama', 'Kelas'];
const SEKOLAH = { nama: 'Nama Sekolah', npsn: 'NPSN', alamat: 'Alamat', kota: 'Kota', kepsek: 'Kepala Sekolah', nip: 'NIP Kepala Sekolah' };
const REKAP = { s: 'Sakit', i: 'Izin', a: 'Tanpa Keterangan', catatan: 'Catatan Wali Kelas', kokur: 'Kokurikuler', naik: 'Keputusan Kenaikan' };
const PKL = { dudi: 'Nama DU/DI', lokasi: 'Lokasi', bulan: 'Lamanya (Bulan)', nilai: 'Nilai PKL', ket: 'Keterangan PKL' };
const TTD = { wali: 'Wali Kelas', nip: 'NIP Wali', tanggal: 'Tanggal Rapor' };

function kartuExcel() {
  tambah(`<div class="card"><h2 class="font-bold">Excel (semua data)</h2><p class="text-sm">File hasil export bisa dilihat, dilengkapi, lalu diimpor lagi. Sel kosong tidak menghapus data. Sheet Leger hanya untuk dilihat. Logo dan foto hanya ikut di backup .json.</p>
  <div class="mt-3 space-x-2"><button class="btn" onclick="eksporExcel()">Export ke Excel / Template Master</button><label class="btn alt">Import Data Master<input type="file" accept=".xlsx" hidden onchange="imporMaster(this.files[0])"></label></div></div>`);
}

function eksporExcel() {
  const wb = XLSX.utils.book_new(), asli = [S.ta, S.smt];
  const sheet = (nama, head, rows) => {
    const ws = XLSX.utils.aoa_to_sheet([head, ...rows]);
    ws['!cols'] = head.map(() => ({ wch: 20 }));
    XLSX.utils.book_append_sheet(wb, ws, nama);
  };
  const periode = [...new Set([asli.join('|'), ...Object.keys(S.nilai).map(k => k.split('|').slice(0, 2).join('|'))])];
  const leger = [], nilai = [], rekap = [], eks = [];
  periode.forEach(p => {
    [S.ta, S.smt] = p.split('|');
    S.siswa.forEach(s => {
      const ada = S.nilai[kunci(s.id)];
      if (!ada && p != asli.join('|')) return;
      const d = ada || { n: {}, e: {}, pkl: {} }, kls = kelasPada(s, S.ta), id = [S.ta, S.smt, s.nisn, s.nama, kls];
      const angka = S.mapel.map(m => d.n[m.id]?.[0] ?? ''), isi = angka.filter(v => v !== '').map(Number);
      leger.push([...id, ...angka, isi.length ? +(isi.reduce((a, b) => a + b, 0) / isi.length).toFixed(2) : '', d.s ?? '', d.i ?? '', d.a ?? '']);
      S.mapel.filter(m => d.n[m.id]?.[0] || mapelUntuk(kls).includes(m)).forEach(m => nilai.push([...id, m.nama, d.n[m.id]?.[0] ?? '', d.n[m.id]?.[1] ?? '', capaianAuto(d.n[m.id]?.[0], m, kls)]));
      rekap.push([...id, ...Object.keys(REKAP).map(k => d[k] ?? ''), ...Object.keys(PKL).map(k => d.pkl[k] ?? '')]);
      S.ekskul.forEach(e => eks.push([...id, e.nama, d.e[e.id] ?? '']));
    });
  });
  [S.ta, S.smt] = asli;
  sheet('Leger', [...KP, ...S.mapel.map(m => m.nama), 'Rata-rata', 'Sakit', 'Izin', 'Tanpa Keterangan'], leger);
  sheet('Sekolah', ['Isian', 'Data'], [...Object.entries(SEKOLAH).map(([k, l]) => [l, S.sekolah[k] || '']), ['Tahun Ajaran', S.ta], ['Semester', S.smt]]);
  sheet('Siswa', KOLOM.map(k => k[1]), S.siswa.map(s => KOLOM.map(([k]) => s[k] || '')));
  sheet('Riwayat Kelas', ['Tahun Ajaran', 'NISN', 'Nama', 'Kelas'], S.siswa.flatMap(s => Object.entries(s.riwayat || {}).map(([ta, k]) => [ta, s.nisn, s.nama, k])));
  sheet('Mapel', ['Nama Mapel', 'Kelompok'], S.mapel.map(m => [m.nama, m.kel]));
  sheet('Ekskul', ['Nama Ekstrakurikuler'], S.ekskul.map(e => [e.nama]));
  sheet('Nilai', [...KP, 'Mapel', 'Nilai', 'Capaian Manual', 'Capaian Otomatis (info)'], nilai);
  sheet('Rekap', [...KP, ...Object.values(REKAP), ...Object.values(PKL)], rekap);
  sheet('Nilai Ekskul', [...KP, 'Ekstrakurikuler', 'Keterangan'], eks);
  sheet('Materi', ['Tahun Ajaran', 'Semester', 'Kelas', 'Mapel', 'Materi'], Object.entries(S.materi || {}).flatMap(([k, v]) => S.mapel.map(m => [...k.split('|'), m.nama, v[m.id] || ''])));
  sheet('TTD', ['Tahun Ajaran', 'Semester', 'Kelas', ...Object.values(TTD), 'Tampilkan Kepsek'], Object.entries(S.ttd).map(([k, v]) => [...k.split('|'), ...Object.keys(TTD).map(x => v[x] || ''), v.kepsek ? 'Ya' : 'Tidak']));
  sheet('Kalimat Capaian', ['Batas Nilai', 'Kalimat'], RUMUS.map(([min], i) => [min, kalimat(i)]));
  XLSX.writeFile(wb, `data-erapor-${new Date().toISOString().slice(0, 10)}.xlsx`);
}

async function imporMaster(file) {
  if (!file || !confirm('Sheet di file ini akan MENGGANTI data yang ada (data lama yang tidak ada di Excel dihapus). Backup otomatis disarankan. Lanjutkan?')) return;
  const cadangan = JSON.stringify(S);
  try {
    const wb = XLSX.read(await file.arrayBuffer(), { type: 'array' });
    const baca = n => wb.Sheets[n] ? XLSX.utils.sheet_to_json(wb.Sheets[n], { defval: '', raw: false }) : [];
    const teks = v => String(v ?? '').trim();
    if (!['Sekolah', 'Siswa', 'Nilai'].some(n => wb.Sheets[n])) throw Error('sheet data tidak ditemukan');
    baca('Sekolah').forEach(r => {
      const v = teks(r.Data); if (!v) return;
      const k = Object.keys(SEKOLAH).find(k => SEKOLAH[k] == r.Isian);
      if (k) S.sekolah[k] = v;
      else if (r.Isian == 'Tahun Ajaran') gantiTa(v);
      else if (r.Isian == 'Semester') S.smt = /genap/i.test(v) ? 'Genap' : 'Ganjil';
    });
    ['mapel', 'ekskul'].forEach(j => {
      const sh = j == 'mapel' ? 'Mapel' : 'Ekskul', p = wb.Sheets[sh] && rencanaDaftar(j, baca(sh));
      if (p?.plan.length) terapkanDaftar(j, p);
    });
    const ps = wb.Sheets.Siswa && rencanaSiswa(baca('Siswa'));
    if (ps?.plan.length) terapkanSiswa(ps);
    baca('Riwayat Kelas').forEach(r => {
      const s = S.siswa.find(s => teks(r.NISN) ? s.nisn == teks(r.NISN) : s.nama == teks(r.Nama));
      const ta = teks(r['Tahun Ajaran']), k = teks(r.Kelas);
      if (!s || !ta || !k) return;
      (s.riwayat ||= {})[ta] = k;
      if (ta == S.ta) s.kelas = k;
    });
    // sheet yang ada di file menggantikan data lama; rincian sumatif dipertahankan bila nilai rapornya sama
    Object.values(S.nilai).forEach(d => {
      if (wb.Sheets.Nilai) { d._sm = d.sm; d.n = {}; d.sm = {}; }
      if (wb.Sheets.Rekap) { ['s', 'i', 'a', 'catatan', 'kokur', 'naik'].forEach(k => delete d[k]); d.pkl = {}; }
      if (wb.Sheets['Nilai Ekskul']) d.e = {};
    });
    if (wb.Sheets.Materi) S.materi = {};
    if (wb.Sheets.TTD) S.ttd = {};
    let lewat = 0;
    const per = r => `${teks(r['Tahun Ajaran']) || S.ta}|${/genap/i.test(r.Semester) ? 'Genap' : teks(r.Semester) ? 'Ganjil' : S.smt}`;
    const record = r => {
      const s = S.siswa.find(s => teks(r.NISN) ? s.nisn == teks(r.NISN) : s.nama == teks(r.Nama) && kelasPada(s, per(r).split('|')[0]) == teks(r.Kelas));
      return s && (S.nilai[`${per(r)}|${s.id}`] ||= { n: {}, e: {}, pkl: {} });
    };
    const mapel = r => S.mapel.find(m => m.nama == teks(r.Mapel));
    baca('Nilai').forEach(r => {
      const v = teks(r.Nilai); if (!v) return;
      const m = mapel(r), d = m && +v >= 0 && +v <= 100 && record(r);
      if (!d) return lewat++;
      const sm0 = d._sm?.[m.id];
      if (sm0 && hitung(sm0)[2] == +v) d.sm[m.id] = sm0;
      d.n[m.id] = [v, teks(r['Capaian Manual'])];
    });
    baca('Rekap').forEach(r => {
      const isi = (peta, kol) => Object.entries(kol).forEach(([k, l]) => { if (teks(r[l])) peta[k] = teks(r[l]); });
      if (![...Object.values(REKAP), ...Object.values(PKL)].some(l => teks(r[l]))) return;
      const d = record(r);
      if (!d) return lewat++;
      isi(d, REKAP); isi(d.pkl, PKL);
    });
    baca('Nilai Ekskul').forEach(r => {
      const v = teks(r.Keterangan); if (!v) return;
      const e = S.ekskul.find(e => e.nama == teks(r.Ekstrakurikuler)), d = e && record(r);
      d ? d.e[e.id] = v : lewat++;
    });
    baca('Materi').forEach(r => {
      const m = mapel(r); if (!m || !teks(r.Materi)) return;
      ((S.materi ||= {})[`${per(r)}|${teks(r.Kelas)}`] ||= {})[m.id] = teks(r.Materi);
    });
    baca('TTD').forEach(r => {
      const t = S.ttd[`${per(r)}|${teks(r.Kelas)}`] ||= {};
      Object.entries(TTD).forEach(([k, l]) => { if (teks(r[l])) t[k] = teks(r[l]); });
      t.kepsek = /^ya$/i.test(teks(r['Tampilkan Kepsek']));
    });
    baca('Kalimat Capaian').forEach(r => {
      const i = RUMUS.findIndex(x => x[0] == r['Batas Nilai']);
      if (i >= 0 && teks(r.Kalimat)) (S.rumus ||= RUMUS.map(x => x[1]))[i] = teks(r.Kalimat);
    });
    Object.values(S.nilai).forEach(d => delete d._sm);
    await simpan(); buka('backup'); alert(`Import selesai. ${lewat} baris dilewati karena siswa/mapel tidak cocok atau nilai tidak valid.`);
  } catch (e) { S = JSON.parse(cadangan); alert('Import gagal: ' + e.message); }
}
