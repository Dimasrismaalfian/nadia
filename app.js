const $ = s => document.querySelector(s);
const el = (tag, props = {}) => Object.assign(document.createElement(tag), props);
const fallback = "data:image/svg+xml," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="400" height="500"><rect width="100%" height="100%" fill="#f9d7df"/><text x="200" y="270" font-size="80" text-anchor="middle" fill="#a85d68">♥</text></svg>');

// Ubah link Drive / ID menjadi URL gambar; path lokal dan URL lain dipakai apa adanya.
function photoURL(src, width = 800) {
  if (!src) return fallback;
  const m = src.match(/(?:\/d\/|[?&]id=)([\w-]{20,})/) || src.match(/^([\w-]{25,})$/);
  return m ? `https://drive.google.com/thumbnail?id=${m[1]}&sz=w${width}` : src;
}
function setPhoto(img, src, width) {
  img.referrerPolicy = "no-referrer";
  img.onerror = () => { img.onerror = null; img.src = fallback; };
  img.src = photoURL(src, width);
  return img;
}

$("#name").textContent = CONFIG.name || "Sayang";
document.querySelectorAll("[data-photo]").forEach(i => setPhoto(i, CONFIG[i.dataset.photo]));

const box = $("#box");
CONFIG.galleryPhotos.forEach(p => {
  const b = el("button", { className: "polaroid" });
  b.append(setPhoto(el("img", { alt: p.caption, loading: "lazy" }), p.src, 500), el("p", { textContent: p.caption }));
  b.onclick = () => { setPhoto(box.querySelector("img"), p.src, 1600); box.querySelector("p").textContent = p.caption; box.showModal(); };
  $("#gallery").append(b);
});
box.querySelector("button").onclick = () => box.close();

const a = encodeURIComponent(CONFIG.from), z = encodeURIComponent(CONFIG.to);
$("#route").textContent = `${CONFIG.from} → ${CONFIG.to} · ${CONFIG.distance}`;
$("#maplink").href = `https://www.google.com/maps/dir/?api=1&origin=${a}&destination=${z}&travelmode=driving`;

CONFIG.reasons.forEach(([front, back]) => {
  const c = el("button", { className: "card" }), s = el("span");
  s.append(el("i", { textContent: "♡ " + front }), el("i", { textContent: back }));
  c.append(s); c.onclick = () => c.classList.toggle("flip");
  $("#cards").append(c);
});

$("#envelope").onclick = () => {
  const paper = $("#paper"), chars = Array.from(CONFIG.letter);
  $("#envelope").hidden = true; paper.hidden = false;
  let i = 0;
  const timer = setInterval(() => { paper.textContent += chars[i++] || ""; if (i >= chars.length) clearInterval(timer); }, 30);
  paper.onclick = () => { clearInterval(timer); paper.textContent = CONFIG.letter; };
};

// Selisih kalender: akhir bulan dibulatkan ke hari terakhir bulan tujuan.
function since(start, now = new Date()) {
  const [y, m, d] = start.split("-").map(Number);
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const plus = n => Date.UTC(y, m - 1 + n, Math.min(d, new Date(Date.UTC(y, m + n, 0)).getUTCDate()));
  if (today < plus(0)) return [0, 0, 0, 0];
  let n = (now.getFullYear() - y) * 12 + now.getMonth() - (m - 1);
  if (plus(n) > today) n--;
  return [Math.floor(n / 12), n % 12, Math.round((today - plus(n)) / 864e5), Math.round((today - plus(0)) / 864e5)];
}
function countUp() {
  const values = since(CONFIG.anniversary), t0 = performance.now();
  const step = t => {
    const k = Math.max(0, Math.min((t - t0) / 1500, 1));
    ["y", "m", "d", "total"].forEach((id, i) => $("#" + id).textContent = Math.round(values[i] * k));
    if (k < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

// Musik: file dari config, atau melodi lembut buatan browser bila file gagal.
const audio = new Audio(); audio.loop = true;
let ctx, gain, synthTimer, playing = false, muted = false;
function synth() {
  if (!ctx) {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    gain = ctx.createGain(); gain.gain.value = muted ? 0 : 1; gain.connect(ctx.destination);
    let n = 0; const notes = [262, 330, 392, 494, 440, 392, 330, 294];
    synthTimer = setInterval(() => {
      if (ctx.state !== "running") return;
      const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime;
      o.frequency.value = notes[n++ % notes.length];
      g.gain.setValueAtTime(.08, t); g.gain.exponentialRampToValueAtTime(.001, t + 1.4);
      o.connect(g).connect(gain); o.start(t); o.stop(t + 1.5);
    }, 650);
  }
  ctx.resume();
}
let useSynth = !CONFIG.music;
function toSynth() { useSynth = true; if (playing) synth(); }
audio.onerror = toSynth;
if (CONFIG.music) audio.src = CONFIG.music;
function setPlaying(on) {
  playing = on;
  if (useSynth) { on ? synth() : ctx && ctx.suspend(); }
  else if (on) audio.play().catch(e => { if (e.name === "NotSupportedError") toSynth(); });
  else audio.pause();
  $("#play").textContent = on ? "⏸ Jeda" : "▶ Putar";
}
$("#play").onclick = () => setPlaying(!playing);
$("#mute").onclick = () => {
  muted = !muted; audio.muted = muted; if (gain) gain.gain.value = muted ? 0 : 1;
  $("#mute").textContent = muted ? "🔇 Suarakan" : "🔊 Bisukan";
};

// Peta Leaflet (OpenStreetMap), dibuat saat bagiannya terlihat agar ukurannya sudah benar.
function showRoute() {
  if (!window.L) return;
  setTimeout(async () => {
    const a = [-6.2383, 106.9756], z = [-6.8694, 109.1402]; // Bekasi, Tegal
    const map = L.map("map", { scrollWheelZoom: false });
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { attribution: "© OpenStreetMap" }).addTo(map);
    [[a, CONFIG.from], [z, CONFIG.to]].forEach(([p, name]) =>
      L.circleMarker(p, { radius: 8, color: "#a85d68", fillOpacity: 1 }).addTo(map).bindTooltip(name, { permanent: true, direction: "top" }));
    map.fitBounds([a, z], { padding: [40, 40] });
    let line = [a, z], dashed = "8 8"; // garis lurus putus-putus jika rute jalan gagal dimuat
    try {
      const r = await fetch(`https://router.project-osrm.org/route/v1/driving/${a[1]},${a[0]};${z[1]},${z[0]}?overview=full&geometries=geojson`);
      line = (await r.json()).routes[0].geometry.coordinates.map(([x, y]) => [y, x]);
      dashed = null;
    } catch (e) {}
    map.fitBounds(L.polyline(line, { color: "#a85d68", weight: 5, dashArray: dashed }).addTo(map).getBounds(), { padding: [30, 30] });
  }, 900);
}

const seen = new IntersectionObserver(list => list.forEach(e => {
  if (!e.isIntersecting) return;
  e.target.classList.add("show"); seen.unobserve(e.target);
  if (e.target.id === "counter") countUp();
  if (e.target.id === "story") showRoute();
}), { threshold: 0.05 });

$("#open").onclick = () => {
  setPlaying(true);
  $("#opening").classList.add("out");
  setTimeout(() => {
    $("#opening").hidden = true; $("#main").hidden = false; $("#player").hidden = false;
    document.body.classList.remove("locked"); scrollTo(0, 0);
    document.querySelectorAll(".reveal").forEach(s => seen.observe(s));
  }, 900);
};
$("#back").onclick = () => {
  setPlaying(false);
  $("#main").hidden = true; $("#player").hidden = true;
  $("#opening").hidden = false; $("#opening").classList.remove("out");
  document.body.classList.add("locked"); scrollTo(0, 0);
};

$("#send").onclick = () => {
  if (!/^62\d{8,13}$/.test(CONFIG.whatsapp)) return alert("Nomor WhatsApp di config.js belum diisi dengan benar.");
  const text = $("#text").value.trim() || CONFIG.defaultMessage;
  const query = `phone=${CONFIG.whatsapp}&text=${encodeURIComponent(text)}`;
  // HP: langsung buka aplikasi WhatsApp. Laptop: langsung buka chat di WhatsApp Web.
  const mobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
  location.href = mobile ? `whatsapp://send?${query}` : `https://web.whatsapp.com/send?${query}`;
};

for (let i = 0; i < 18; i++) {
  const h = el("i", { textContent: i % 3 ? "♥" : "✦" });
  h.style.cssText = `left:${Math.random() * 100}%;font-size:${10 + Math.random() * 14}px;animation-duration:${9 + Math.random() * 10}s;animation-delay:-${Math.random() * 15}s`;
  $("#fx").append(h);
}