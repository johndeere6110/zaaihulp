// Vaste, verzonnen groepsregels en APV-invoer, voor de test van de adviezen en de snelheid
const SOORTEN = ["Mosterd", "Italiaans raaigras", "Japanse haver", "Phacelia (Angelia)", "Klaver", "Sv7"];
const ASSEN = ["flex20", "ff", "ffb", "fvfv", "fvfb", "v1", "v1d", "v2", "v2d"];
function regel(i) {
  const d = { zaad: SOORTEN[i % 6], as: ASSEN[(i * 5 + (i % 7)) % 9], pct: String(15 + (i * 13) % 80), uitg: i % 4 ? 6 : 3, comp: "", note: "", ts: 1700000000000 + i * 1000 };
  return i % 3 ? Object.assign(d, { type: "zaai", kgha: String(8 + (i * 7) % 60), speed: String(5 + i % 6), width: i % 5 ? "1,6" : "3", sec: "", gram: "" })
    : Object.assign(d, { type: "proef", sec: i % 2 ? "60" : "30", gram: String(200 + (i * 37) % 1500), kgha: "", speed: "", width: "" });
}
// n regels van drie anderen; elke 9e is door een ander gemeld als "klopt niet"
function groepRijen(n, hash) {
  const uit = [];
  for (let i = 0; i < n; i++) {
    const app = "ander" + (i % 3), d = regel(i), id = "apv:" + app + ":" + d.ts;
    uit.push({ id, soort: "apv", van: "Ander " + (i % 3), apparaat: app, bijgewerkt: d.ts, data: d });
    if (i % 9 === 4) { const m = "ander" + ((i + 1) % 3);
      uit.push({ id: "melding:" + m + ":" + id, soort: "melding", van: "Ander", apparaat: m, bijgewerkt: d.ts, data: { over: id, hash: hash(d), ts: d.ts } }); }
  }
  return uit;
}
const hash = d => { const t = JSON.stringify(d); let h = 5381; for (let i = 0; i < t.length; i++) h = (h * 33 + t.charCodeAt(i)) | 0; return (h >>> 0).toString(36); };
const eigenLog = [201, 206, 213, 220].map(regel);
const opslag = n => ({ groepData: { rijen: groepRijen(n, hash), ts: 1700000000000 }, apvLog: eigenLog,
  apvAssen: [{ id: "e1", nr: "7", name: "eigen", uit: ["e", "d", "e", "d", "x", "e"] }] });

// In de browser: alle combinaties invullen en het advies teruglezen
function leesAdviezen(soorten) {
  const $ = id => document.getElementById(id), uit = [];
  const typ = (id, v) => { $(id).value = v; $(id).dispatchEvent(new Event("input", { bubbles: true })); };
  const sel = document.querySelector("#aZaadPick select");
  for (const s of soorten) {
    sel.value = s; sel.dispatchEvent(new Event("change", { bubbles: true }));
    for (const u of [6, 3]) {
      document.querySelector('#aUitgSeg button[data-v="' + u + '"]').click();
      for (const [n, v, w] of [["12,5", "8", "1,6"], ["40", "6", "3"], ["150", "10", "3"]]) {
        typ("aNorm", n); typ("aSpeed", v); typ("aWidth", w);
        uit.push([s, u, n, v, w, $("aVal").textContent, $("aTop").textContent, $("aNote").textContent, $("aAdvice").textContent]);
      }
    }
  }
  return uit;
}
module.exports = { SOORTEN, opslag, leesAdviezen };
