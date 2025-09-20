const express = require("express");
const fs = require("fs");
const path = require("path");
const app = express();
const port = 3000;
const dataFile = path.join(__dirname, "data.json");

app.use(express.json());
app.use(express.static("public"));

// Baca data dari file JSON
function bacaData() {
  if (!fs.existsSync(dataFile)) return [];
  const data = fs.readFileSync(dataFile);
  return JSON.parse(data);
}

// Simpan data ke file JSON
function simpanData(data) {
  fs.writeFileSync(dataFile, JSON.stringify(data, null, 2));
}

// Fungsi helper untuk hitung status
function hitungStatus(item) {
  const tanggal = new Date(item.tanggal);
  const batasHari = parseInt(item.sanksi, 10);
  const expireDate = new Date(tanggal);
  expireDate.setDate(tanggal.getDate() + batasHari);

  const now = new Date();
  return now > expireDate ? "Kadaluarsa" : "Aktif";
}

// Ambil semua data
app.get("/data", (req, res) => {
  const semuaData = bacaData();
  semuaData.forEach(item => {
    item.status = hitungStatus(item);
  });
  res.json(semuaData);
});

// Tambah data baru
app.post("/simpan", (req, res) => {
  if (!req.body.nama || !req.body.pelanggaran || !req.body.sanksi) {
    return res.status(400).json({ pesan: "Data tidak lengkap!" });
  }

  const semuaData = bacaData();
  const dataBaru = {
    nama: req.body.nama,
    pelanggaran: req.body.pelanggaran,
    sanksi: req.body.sanksi,
    tanggal: new Date().toISOString().split("T")[0], // yyyy-mm-dd
    status: "Aktif"
  };

  semuaData.push(dataBaru);
  simpanData(semuaData);

  res.json({ pesan: "Data berhasil disimpan!" });
});

// Hapus data (pakai index)
app.delete("/hapus/:index", (req, res) => {
  let semuaData = bacaData();
  const index = parseInt(req.params.index);
  if (index >= 0 && index < semuaData.length) {
    semuaData.splice(index, 1);
    simpanData(semuaData);
    res.json({ pesan: "Data berhasil dihapus!" });
  } else {
    res.status(400).json({ pesan: "Index tidak valid" });
  }
});

// Edit data (pakai index)
app.put("/edit/:index", (req, res) => {
  let semuaData = bacaData();
  const index = parseInt(req.params.index);
  if (index >= 0 && index < semuaData.length) {
    semuaData[index].nama = req.body.nama;
    semuaData[index].pelanggaran = req.body.pelanggaran;
    semuaData[index].sanksi = req.body.sanksi;
    semuaData[index].status = req.body.status || hitungStatus(semuaData[index]);
    simpanData(semuaData);
    res.json({ pesan: "Data berhasil diubah!" });
  } else {
    res.status(400).json({ pesan: "Index tidak valid" });
  }
});

// Route untuk export CSV
app.get("/export", (req, res) => {
  const data = bacaData();

  let csv = "Nama,Pelanggaran,Batas Hari,Status,Tanggal\n";
  data.forEach(item => {
    csv += `${item.nama},${item.pelanggaran},${item.sanksi},${hitungStatus(item)},${item.tanggal}\n`;
  });

  res.setHeader("Content-Type", "text/csv");
  res.setHeader("Content-Disposition", "attachment; filename=laporan.csv");
  res.send(csv);
});

// Jalankan server
app.listen(port, () => {
  console.log(`Server jalan di http://localhost:${port}`);
});