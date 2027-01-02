// Nagebootste Google-omgeving: draait het echte groep/apps-script.gs in Node, met een sheet in het geheugen.
// Er gaat niks naar buiten: mails en pushmeldingen worden alleen onthouden (zie .mails en .pushes).
const fs = require("fs"), path = require("path"), vm = require("vm"), crypto = require("crypto");
const SCRIPT = path.join(__dirname, "..", "groep", "apps-script.gs");

function maakGoogle(eigenschappen) {
  const props = new Map(Object.entries(Object.assign({ GROEPSCODE: "test-groep", BEHEERCODE: "test-beheer" }, eigenschappen)));
  const bladen = new Map(), mails = [], pushes = [], formules = [];
  const ctx = vm.createContext({ console });
  const CtxDate = vm.runInContext("Date", ctx);

  // Zoals Google een waarde in een cel zet: een apostrof vooraan = altijd tekst (en de apostrof zelf zie je niet terug),
  // = + - @ vooraan = formule (strenger dan Google: daar hangt het bij + - @ van de rest af), cijfers worden een getal.
  function cel(v, waar) {
    if (v === null || v === undefined) return "";
    if (Object.prototype.toString.call(v) === "[object Date]") return new CtxDate(v.getTime());
    if (typeof v !== "string") return v;
    if (v[0] === "'") return v.slice(1);
    if (/^-?\d+([.,]\d+)?$/.test(v)) return Number(v.replace(",", "."));
    if (/^\s*[=+\-@]/.test(v)) { formules.push({ waar, tekst: v }); return "#ERROR!"; }
    return v;
  }
  class Blad {
    constructor(naam) { this.naam = naam; this.r = []; }
    getName() { return this.naam; }
    getLastRow() { let n = this.r.length; while (n && this.r[n - 1].every(x => x === "")) n--; return n; }
    breedte() { return Math.max(1, ...this.r.map(x => x.length)); }
    appendRow(rij) { const n = this.getLastRow(); this.r.length = n; this.r.push(Array.from(rij, v => cel(v, this.naam))); return this; }
    deleteRow(n) { if (n < 1 || n > this.r.length) throw new Error("deleteRow buiten het blad: " + n); this.r.splice(n - 1, 1); }
    clearContents() { this.r = []; return this; }
    setFrozenRows() {} setColumnWidth() {}
    getDataRange() { return this.getRange(1, 1, Math.max(1, this.getLastRow()), this.breedte()); }
    getRange(rij, kol, nr = 1, nk = 1) {
      const b = this;
      if (!(rij >= 1 && kol >= 1 && nr >= 1 && nk >= 1)) throw new Error("getRange: ongeldig bereik");
      const zet = (i, j, v) => { while (b.r.length < i) b.r.push([]); const x = b.r[i - 1]; while (x.length < j) x.push(""); x[j - 1] = cel(v, b.naam); };
      return {
        getSheet: () => b,
        getValues: () => Array.from({ length: nr }, (_, i) => Array.from({ length: nk }, (_, j) => {
          const v = (b.r[rij - 1 + i] || [])[kol - 1 + j];
          return v === undefined ? "" : typeof v === "object" ? new CtxDate(v.getTime()) : v;
        })),
        setValues(w) {
          if (w.length !== nr || w.some(x => x.length !== nk)) throw new Error("setValues: maat klopt niet");
          w.forEach((x, i) => x.forEach((v, j) => zet(rij + i, kol + j, v))); return this;
        },
        setValue(v) { for (let i = 0; i < nr; i++) for (let j = 0; j < nk; j++) zet(rij + i, kol + j, v); return this; }
      };
    }
  }
  const ss = {
    getSheetByName: n => bladen.get(n) || null,
    insertSheet: n => { if (bladen.has(n)) throw new Error("blad bestaat al"); const b = new Blad(n); bladen.set(n, b); return b; }
  };
  const slot = () => { let vast = false; return {
    waitLock() { if (vast) throw new Error("slot is al bezet"); vast = true; }, releaseLock() { vast = false; } }; };
  const scriptSlot = slot(), docSlot = slot();
  const teken = b => Array.from(b, x => x > 127 ? x - 256 : x), buf = b => Buffer.from(Array.from(b, x => x & 255));
  const P = { getProperty: k => props.has(k) ? props.get(k) : null, setProperty: (k, v) => { props.set(k, String(v)); },
    setProperties: o => Object.entries(o).forEach(([k, v]) => props.set(k, String(v))), deleteProperty: k => { props.delete(k); } };
  const http = code => ({ getResponseCode: () => code, getContentText: () => "" });
  Object.assign(ctx, {
    SpreadsheetApp: { getActiveSpreadsheet: () => ss },
    PropertiesService: { getScriptProperties: () => P },
    LockService: { getScriptLock: () => scriptSlot, getDocumentLock: () => docSlot },
    ContentService: { MimeType: { JSON: "json" }, createTextOutput: t => ({ tekst: t, setMimeType() { return this; } }) },
    MailApp: { sendEmail: (aan, onderwerp, tekst) => { mails.push({ onderwerp, tekst }); }, getRemainingDailyQuota: () => 100 },
    Session: { getEffectiveUser: () => ({ getEmail: () => "beheerder@example.com" }) },
    UrlFetchApp: { fetch: () => http(200), fetchAll: l => Array.from(l, v => { pushes.push(v.url); return http(201); }) },
    Utilities: {
      DigestAlgorithm: { SHA_256: "sha256" },
      computeDigest: (a, b) => teken(crypto.createHash(a).update(buf(b)).digest()),
      computeHmacSha256Signature: (data, key) => teken(crypto.createHmac("sha256", buf(key)).update(buf(data)).digest()),
      newBlob: s => ({ getBytes: () => teken(Buffer.from(s, "utf8")) }),
      base64EncodeWebSafe: b => buf(b).toString("base64").replace(/\+/g, "-").replace(/\//g, "_"),
      getUuid: () => crypto.randomUUID(), formatDate: d => d.toISOString()
    }
  });
  vm.runInContext(fs.readFileSync(SCRIPT, "utf8"), ctx, { filename: "apps-script.gs" });
  const uit = r => JSON.parse(r.tekst);
  const g = {
    props, mails, pushes, formules,
    get: q => uit(ctx.doGet({ parameter: q })),
    postRuw: tekst => uit(ctx.doPost({ postData: { contents: tekst } })),
    post: o => g.postRuw(JSON.stringify(o)),
    beheer: (actie, o) => g.post(Object.assign({ beheer: props.get("BEHEERCODE"), actie }, o)),
    // Blad als lijst objecten (kolomnaam → waarde)
    blad: naam => { const b = bladen.get(naam); if (!b) return []; const [kop, ...r] = b.getDataRange().getValues(); return r.map(x => Object.fromEntries(kop.map((k, i) => [k, x[i]]))); },
    wisBlad: naam => bladen.delete(naam),
    rij: id => g.blad("data").find(r => r.id === id),
    // De beheerder typt zelf iets in een cel van blad data of apparaten (met onEdit, zoals in de sheet)
    typ(naam, sleutel, kolom, waarde) {
      const b = bladen.get(naam), v = b.getDataRange().getValues(), i = v.findIndex((r, n) => n && r[0] === sleutel);
      if (i < 0) throw new Error("niet gevonden: " + sleutel);
      const cel = b.getRange(i + 1, v[0].indexOf(kolom) + 1); cel.setValue(waarde); ctx.onEdit({ range: cel });
    }
  };
  return g;
}
module.exports = { maakGoogle };
