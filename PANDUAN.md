# Panduan

## Struktur folder
    website/
    ├── index.html
    ├── style.css
    ├── config.js      <- yang Anda edit
    ├── app.js
    └── assets/        <- buat sendiri: music.mp3 (dan foto lokal bila perlu)

## Foto Google Drive
1. Tiap folder/file harus "Anyone with the link" → Viewer.
2. config.js butuh link per FILE, bukan link folder. Cara cepat mengambil semuanya: buka script.google.com → New project, tempel kode ini, klik Run, izinkan akses, lalu salin ID dari log.

       function daftarFoto() {
         ['1j-mZILIyWCu65ZRxhbJVXpPhQyy5VXZU','1aXzUFZ25u_e3309K820YXZYlSFXWAKow'].forEach(function (id) {
           var f = DriveApp.getFolderById(id), files = f.getFiles();
           while (files.hasNext()) { var x = files.next(); Logger.log(f.getName() + ' | ' + x.getName() + ' | ' + x.getId()); }
         });
       }

3. Tempel ID ke openingPhoto, finalPhoto, galleryPhotos[].src, dan timeline[].photo. Galeri bisa sampai 15: salin satu baris lalu ganti isinya.
4. Jika foto tidak muncul (ikon hati), periksa akses berbagi, atau unduh fotonya ke assets/ dan tulis "assets/1.jpg". Cara lokal ini paling stabil. Perkecil ke lebar ±1200 px.

## WhatsApp, surat, musik
- Nomor: `whatsapp`, contoh format 6281234567890.
- Surat: `letter` (di antara tanda ` `).
- Musik: simpan MP3 sebagai assets/music.mp3. Link halaman Drive/YouTube/Spotify tidak bisa dipakai.
- Tanggal jadian: `anniversary`, format 2024-02-14.

## Menjalankan lokal
Klik dua kali index.html, atau: `python -m http.server 8000` lalu buka http://localhost:8000

## Deploy (link publik)
- Netlify: buka app.netlify.com/drop, seret folder website.
- GitHub Pages: unggah file ke repository, Settings → Pages → Deploy from a branch → main.

Catatan: siapa pun yang punya link bisa melihat isinya, termasuk nomor WhatsApp dan foto.
