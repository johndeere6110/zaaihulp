// De app in een echte browser, tegen de nagebootste Google-omgeving
const { test, before, after, beforeEach, afterEach } = require("node:test"), assert = require("node:assert/strict");
const fs = require("fs"), path = require("path");
const { start } = require("./hulp"), { SOORTEN, opslag, leesAdviezen } = require("./proefdata");
const AGRI = "Smakelijke weide excellent (Agrifirm)", BAREN = "Smakelijke weide (Barenburg)";
let o;
before(async () => { o = await start(); });
after(() => o.stop());
beforeEach(() => o.nieuweGroep());
afterEach(() => o.controleer());

const kop = (zaad, kg, st, ts = 1) => ({ zaad, kg, st, own: true, ts });
// Een ander in de groep stuurt kopeg-regels, rechtstreeks naar het script
const anderStuurt = (app, regels) => assert.equal(o.google.post({ code: "test-groep", apparaat: app, naam: app, toestel: "test",
  rijen: regels.map(d => ({ id: "kop:" + app + ":" + d.ts, apparaat: app, soort: "kop", van: app, omschrijving: "Kopeg", data: { zaad: d.zaad, kg: d.kg, st: d.st, ts: d.ts } })) }).ok, true);
const startstand = async (t, zaad, norm) => { await t.kopeg(); await t.p.selectOption("#kZaadPick select", zaad); await t.p.fill("#kNorm", norm); return [await t.txt("kStand"), await t.txt("kTop")]; };
const inLijst = (t, lijst, tekst) => t.p.locator("#" + lijst + " li", { hasText: tekst });

test("versienummer op het startscherm is gelijk aan dat in sw.js", async () => {
  const sw = fs.readFileSync(path.join(__dirname, "..", "sw.js"), "utf8").match(/"zaaihulp-v(\d+)"/)[1], t = await o.telefoon();
  assert.equal(await t.txt("versie"), "Zaaihulp versie " + sw); assert.ok(await t.p.locator("#versie").isVisible());
});

// ---------- 1. APV-logboek ----------
const regel = { ts: 1700000000000, zaad: "Mosterd", as: "ff", asName: "ff-ff (alles fijn)", asUit: "", pct: "", uitg: 3, note: "", comp: "", kgha: "20", speed: "8", width: "3" };
const boven = { zaad: "Mosterd", norm: "15", speed: "6", width: "1,6", uitg: 6 };

test("punt 1: zaai-as later aanvullen laat werkbreedte en uitgangen van de regel staan", async () => {
  const t = await o.telefoon({ naam: "Jan", apparaat: "aaa", opslag: { apvLog: [regel], apvZaai: boven } });
  await t.zaaias(); await inLijst(t, "aLog", "Mosterd").locator("button").first().click();
  await t.p.fill("#lPct", "45"); await t.p.click("#lSave");
  const [e] = await t.lees("apvLog");
  assert.deepEqual([e.pct, e.width, e.uitg, e.kgha, e.speed], ["45", "3", 3, "20", "8"]);
  const ap = await t.lees("apvZaai"); assert.deepEqual([ap.width, ap.uitg], ["1,6", 6], "wat bovenin staat verandert niet");
  await t.sync();
  const d = JSON.parse(o.google.rij("apv:aaa:" + regel.ts).data); assert.deepEqual([d.width, d.uitg], ["3", 3], "ook zo naar de groep");
});
test("punt 1: afdraaiproef bewerken houdt de uitgangen, een nieuwe regel krijgt die van bovenin", async () => {
  const proef = { ts: 1700000000000, zaad: "Mosterd", as: "ff", type: "proef", pct: "50", sec: "60", gram: "500", uitg: 3, note: "", comp: "" };
  const t = await o.telefoon({ opslag: { apvLog: [proef], apvZaai: boven } });
  await t.zaaias(); await inLijst(t, "aLog", "Mosterd").locator("button").first().click();
  await t.p.fill("#lGram", "510"); await t.p.click("#lSave");
  let l = await t.lees("apvLog"); assert.deepEqual([l[0].gram, l[0].uitg], ["510", 3]);
  await t.p.click("#lmZaai"); await t.p.fill("#lPct", "40"); await t.p.click("#lSave");
  l = await t.lees("apvLog"); assert.deepEqual([l[1].width, l[1].uitg, l[1].kgha, l[1].speed], ["1,6", 6, "15", "6"]);
});

test("logboek: werkbreedte en uitgangen van een regel verbeteren bij bewerken", async () => {
  const t = await o.telefoon({ opslag: { apvLog: [regel], apvZaai: boven } }), zicht = id => t.p.locator("#" + id).isVisible();
  const open = () => inLijst(t, "aLog", "Mosterd").locator("button").first().click();
  const uitg = () => t.p.locator('#lUitgSeg [aria-pressed="true"]').innerText();
  await t.zaaias(); assert.deepEqual([await zicht("fLWidth"), await zicht("fLUitg")], [false, false], "niet bij een nieuwe regel");
  await open(); assert.deepEqual([await t.p.inputValue("#lWidth"), await uitg()], ["3", "3"]);
  await t.p.fill("#lWidth", "2,5"); await t.p.click('#lUitgSeg [data-v="5"]'); await t.p.click("#lSave");
  let [e] = await t.lees("apvLog"); assert.deepEqual([e.width, e.uitg], ["2,5", 5]);
  const ap = await t.lees("apvZaai"); assert.deepEqual([ap.width, ap.uitg], ["1,6", 6], "bovenin verandert niet");
  assert.equal(await zicht("fLUitg"), false, "weg na het bewaren");
  // Aanpassen en dan toch Nieuwe regel: niks veranderd
  await open(); await t.p.fill("#lWidth", "9"); await t.p.click("#lNew"); await open(); assert.equal(await t.p.inputValue("#lWidth"), "2,5");
  // Afdraaiproef: wel uitgangen, geen werkbreedte
  await t.p.click("#lmProef"); assert.deepEqual([await zicht("fLWidth"), await zicht("fLUitg")], [false, true]);
  await t.p.fill("#lPct", "50"); await t.p.fill("#lGram", "500"); await t.p.click("#lSave");
  [e] = await t.lees("apvLog"); assert.deepEqual([e.type, e.uitg], ["proef", 5]);
  await open(); await t.p.click("#lmZaai"); assert.equal(await t.p.inputValue("#lWidth"), "1,6", "proef wordt zaaien: die van bovenin staat klaar");
});

test("logboek: lege kg/ha en snelheid blijven leeg bij bewerken, tot je zelf iets invult", async () => {
  const t = await o.telefoon({ opslag: { apvLog: [Object.assign({}, regel, { kgha: "", speed: "" })], apvZaai: boven } });
  const open = () => inLijst(t, "aLog", "Mosterd").locator("button").first().click(), velden = () => t.p.evaluate(() => ["lKgha", "lSpeed"].map(i => document.getElementById(i).placeholder));
  await t.zaaias(); assert.deepEqual(await velden(), ["15", "6"], "nieuwe regel: die van bovenin");
  await open(); assert.deepEqual(await velden(), ["–", "–"]); assert.match(await t.txt("fLKgha"), /nog niet ingevuld/);
  await t.p.fill("#lPct", "45"); await t.p.click("#lSave");
  let [e] = await t.lees("apvLog"); assert.deepEqual([e.pct, e.kgha, e.speed], ["45", "", ""]);
  await open(); await t.p.fill("#lKgha", "22"); await t.p.fill("#lSpeed", "7"); await t.p.click("#lSave");
  [e] = await t.lees("apvLog"); assert.deepEqual([e.kgha, e.speed], ["22", "7"]);
  await t.p.fill("#lPct", "40"); await t.p.click("#lSave");
  const l = await t.lees("apvLog"); assert.deepEqual([l[1].kgha, l[1].speed], ["15", "6"], "nieuwe regel: leeg = zoals bovenin");
});
test("logboek: oude regel houdt de indeling van de eigen rol van toen", async () => {
  const rol = { id: "e1", nr: "7", name: "", uit: ["d", "d", "d", "d", "d", "d"] }, oud = Object.assign({}, regel, { as: "e1", asName: "Rol 7", asUit: "E E E E E E" });
  const t = await o.telefoon({ opslag: { apvLog: [oud], apvAssen: [rol], apvZaai: boven } });
  const open = () => inLijst(t, "aLog", "Mosterd").locator("button").first().click();
  await t.zaaias(); await open(); await t.p.fill("#lPct", "45"); await t.p.click("#lSave");
  assert.equal((await t.lees("apvLog"))[0].asUit, "E E E E E E");
  await open(); await t.p.locator("#aAsSeg button", { hasText: "ff-ff" }).click(); await t.p.click("#lSave");
  assert.equal((await t.lees("apvLog"))[0].asUit, "", "andere zaaias: indeling van de oude rol weg");
});

// ---------- 2. Kopeg ----------
test("punt 2: eigen proef gaat voor de praktijkwaarde, ook bij bijna dezelfde kg/ha", async () => {
  for (const kg of [40, 39.6, 40.4, 25]) {
    const t = await o.telefoon({ opslag: { kopegTab: [kop(AGRI, kg, 31)] } });
    const [st, bron] = await startstand(t, AGRI, String(kg).replace(".", ","));
    assert.equal(st, "31", "eigen proef " + kg + " kg/ha"); assert.match(bron, /eigen/);
    await t.dicht();
  }
});
test("punt 2: volgorde eigen, anders groep, anders tabel", async () => {
  anderStuurt("bbb", [kop(AGRI, 40, 28, 1), kop(AGRI, 40, 30, 2), kop(BAREN, 40, 20, 3)]);
  const t = await o.telefoon({ naam: "Jan", apparaat: "aaa", opslag: { kopegTab: [kop(BAREN, 40, 33)] } });
  let r = await startstand(t, AGRI, "40"); assert.equal(r[0], "25", "nog niks opgehaald: de tabel"); assert.match(r[1], /tabel/);
  await t.sync();
  r = await startstand(t, AGRI, "40"); assert.equal(r[0], "29", "groep, gemiddeld bij dezelfde kg/ha"); assert.match(r[1], /groep/);
  r = await startstand(t, BAREN, "40"); assert.equal(r[0], "33", "eigen"); assert.match(r[1], /eigen/);
  assert.equal(await t.p.locator("#kTabList li").count(), 6, "de lijst laat nog steeds alles zien");
});
test("punt 2: tussen twee eigen proeven rekent hij ertussenin", async () => {
  const t = await o.telefoon({ opslag: { kopegTab: [kop(AGRI, 50, 40, 1), kop(AGRI, 30, 20, 2)] } });
  assert.equal((await startstand(t, AGRI, "40"))[0], "30");
  assert.equal((await startstand(t, AGRI, "60"))[0], "48");
});

test("kopeg: waarschuwing als de norm ver van je proeven ligt", async () => {
  const t = await o.telefoon({ opslag: { kopegTab: [kop("Klaver", 20, 10)] } }), zicht = () => t.p.locator("#kAdvice").isVisible();
  assert.equal((await startstand(t, "Klaver", "60"))[0], "30"); assert.match(await t.txt("kAdvice"), /ver van je proef \(20 kg\/ha\)/);
  await t.p.fill("#kNorm", "22"); assert.equal(await zicht(), false);
  await t.p.fill("#kNorm", "8"); assert.equal(await zicht(), true);
  await startstand(t, AGRI, "90"); assert.match(await t.txt("kAdvice"), /ver van de waarde uit de tabel \(40 kg\/ha\)/);
});

// ---------- 3. Back-up ----------
// Jan (aaa) meldt een regel van bbb en keurt een eigen regel goed die bbb meldde
async function janMetMeldingen() {
  anderStuurt("bbb", [kop("Klaver", 12, 7, 5)]);
  const t = await o.telefoon({ naam: "Jan", apparaat: "aaa", opslag: { kopegTab: [kop(AGRI, 40, 31, 9)] } });
  await t.sync();
  const b = await o.telefoon({ naam: "Bea", apparaat: "bea" }); await b.sync(); await b.kopeg();
  await b.p.locator("#kTabList li", { hasText: "groep (Jan)" }).locator(".klopt").evaluate(x => { x.click(); x.click(); });
  await b.sync(); await b.dicht();
  await t.sync(); await t.p.locator("#grGemeldList .klopt").evaluate(x => { x.click(); x.click(); });
  await t.kopeg(); await inLijst(t, "kTabList", "Klaver").locator(".klopt").evaluate(x => { x.click(); x.click(); });
  await t.sync(); staanAan();
  return t;
}
const MELD = "melding:aaa:kop:bbb:5", WEL = "klopt:aaa:kop:aaa:9";
const staanAan = () => [MELD, WEL].forEach(id => assert.equal(o.google.rij(id).weg, "", id + " moet blijven staan"));
const zonder = tekst => { const b = JSON.parse(tekst); delete b.data.groepMeldingen; delete b.data.groepKloptWel; return JSON.stringify(b); };

test("punt 3: back-up met meldingen terugzetten op een nieuwe telefoon", async () => {
  const t = await janMetMeldingen(), bk = await t.backup(); await t.dicht();
  const d = JSON.parse(bk).data; assert.equal(d.groepMeldingen.length, 1); assert.equal(d.groepKloptWel.length, 1);
  const n = await o.telefoon(); await n.terugzetten(bk);
  assert.equal((await n.lees("groepMeldingen")).length, 1);
  await n.sync(); staanAan();
  assert.equal((await n.lees("kopegTab")).length, 1);
  await n.kopeg(); assert.match(await inLijst(n, "kTabList", "Klaver").innerText(), /Klopt niet volgens Jan/);
});
test("punt 3: oude back-up zonder meldingen trekt niks in, en ze komen terug uit de groep", async () => {
  const t = await janMetMeldingen(), bk = zonder(await t.backup()); await t.dicht();
  const n = await o.telefoon(); await n.terugzetten(bk);
  await n.sync(); staanAan();
  assert.equal((await n.lees("groepMeldingen")).length, 1); assert.equal((await n.lees("groepKloptWel")).length, 1);
  await n.sync(); staanAan();
});
test("punt 3: oude tekst-back-up (ZAAIHULP-BACKUP1) trekt ook niks in", async () => {
  const t = await janMetMeldingen(), b = JSON.parse(zonder(await t.backup())); await t.dicht();
  const data = Object.fromEntries(Object.entries(b.data).map(([k, v]) => [k, JSON.stringify(v)]));
  const n = await o.telefoon(); await n.terugzetten("ZAAIHULP-BACKUP1:" + Buffer.from(JSON.stringify({ ts: 1, data })).toString("base64"));
  await n.sync(); staanAan();
});
test("punt 3: oude back-up op dezelfde telefoon houdt een nog niet verstuurde melding", async () => {
  const t = await janMetMeldingen(), bk = zonder(await t.backup());
  anderStuurt("ccc", [kop("Klaver", 14, 8, 6)]); await t.sync();
  o.google.beheer("instelling", { nieuw: "kijken" }); o.google.beheer("zet", { apparaat: "aaa", status: "wacht" });
  await t.kopeg(); await t.p.locator("#kTabList li", { hasText: "groep (ccc)" }).locator(".klopt").evaluate(x => { x.click(); x.click(); });
  await t.terugzetten(bk); assert.equal((await t.lees("groepMeldingen")).length, 2);
  o.google.beheer("zet", { apparaat: "aaa", status: "toegestaan" }); await t.sync(); staanAan();
  assert.equal(o.google.rij("melding:aaa:kop:ccc:6").weg, "");
});
test("punt 3: terugzetten terwijl het bijwerken nog loopt trekt niks in", async () => {
  const t = await janMetMeldingen(), bk = zonder(await t.backup());
  await t.meer("Groep"); await t.p.fill("#grNaam", "Jan P"); // alles moet opnieuw verstuurd worden
  o.vertraging = 700; await t.p.click("#grSync");
  await t.terugzetten(bk); o.vertraging = 0;
  const v = await t.lees("groepVerstuurd"); assert.ok(!(MELD in v) && !(WEL in v));
  await t.sync(); staanAan();
});
test("beschadigd onderdeel in een back-up trekt geen regels in de groep in", async () => {
  const data = { apvLog: [Object.assign({}, regel, { pct: "45" })], kopegTab: [kop("Klaver", 12, 7, 5)], zaadsoorten: ["Proefsoort"],
    mengRecepten: [{ ts: 3, naam: "Mix", mode: "pct", comps: [{ name: "Klaver", pct: "100" }] }], zoconProf: { "geel|0|mosterd": { rol: "Geel", borstel: "0", zaad: "Mosterd", ts: 4, pts: [{ s: 8, gpm: 900, ts: 4 }] } } };
  const t = await o.telefoon({ naam: "Jan", apparaat: "aaa", opslag: data }); await t.sync();
  const b = JSON.parse(await t.backup()); await t.dicht(); assert.equal(o.google.blad("data").length, 5);
  for (const k of Object.keys(data)) b.data[k] = "kapot";
  const n = await o.telefoon(); await n.terugzetten(JSON.stringify(b)); await n.sync();
  assert.deepEqual(o.google.blad("data").filter(r => r.weg).map(r => r.id), []);
  // en ze komen uit de groep terug op de telefoon
  assert.deepEqual([(await n.lees("apvLog")).length, (await n.lees("kopegTab")).length, (await n.lees("zaadsoorten")).length, (await n.lees("mengRecepten")).length, Object.keys(await n.lees("zoconProf")).length], [1, 1, 1, 1, 1]);
});
test("back-up terugzetten: vervangt alles, laat andere apps met rust en kan ongedaan", async () => {
  const a = await o.telefoon({ opslag: { kopegTab: [kop("Klaver", 10, 5)], apvLog: [regel], theme: "dark" } }), bk = await a.backup();
  const b = await o.telefoon({ opslag: { kopegTab: [kop("Mosterd", 20, 9), kop("Sv7", 30, 12, 2)], perceelkaart_x: "blijft" } });
  await b.terugzetten(bk);
  assert.deepEqual([(await b.lees("kopegTab"))[0].zaad, (await b.lees("apvLog")).length, await b.lees("theme"), await b.lees("perceelkaart_x")], ["Klaver", 1, "dark", "blijft"]);
  await b.meer("Bk"); const klaar = b.p.waitForEvent("load"); await b.p.locator("#bkUndo").evaluate(x => { x.click(); x.click(); }); await klaar;
  assert.equal((await b.lees("kopegTab")).length, 2); assert.equal(await b.lees("apvLog"), null);
  await b.meer("Bk"); await b.p.fill("#bkIn", "zomaar tekst"); await b.p.click("#bkRestore"); assert.match(await b.txt("bkInHint"), /Geen back-up gevonden/);
});

// ---------- 4. Snelheid ----------
const zonderSync = t => t.p.evaluate(() => { Object.defineProperty(navigator, "onLine", { get: () => false }); });
test("punt 4: adviezen zijn precies gelijk aan die van vóór de versnelling", async () => {
  const t = await o.telefoon({ naam: "Jan", apparaat: "aaa", opslag: opslag(100) }); await zonderSync(t);
  await t.zaaias();
  const uit = await t.p.evaluate(leesAdviezen, SOORTEN), f = path.join(__dirname, "adviezen.json");
  if (process.env.MAAK_ADVIEZEN) fs.writeFileSync(f, "[\n" + uit.map(x => JSON.stringify(x)).join(",\n") + "\n]\n");
  assert.deepEqual(uit, JSON.parse(fs.readFileSync(f, "utf8")));
});
test("punt 4: per toets worden de groepsregels hooguit één keer nagerekend", async () => {
  const t = await o.telefoon({ naam: "Jan", apparaat: "aaa", opslag: opslag(100) }); await zonderSync(t);
  await t.zaaias(); await t.p.selectOption("#aZaadPick select", "Mosterd"); await t.p.fill("#aSpeed", "8");
  const n = await t.p.evaluate(() => {
    const echt = JSON.stringify; let n = 0; JSON.stringify = function (x) { if (x && x.zaad && x.as && x.ts) n++; return echt.apply(this, arguments); };
    const el = document.getElementById("aNorm"); el.value = "25"; el.dispatchEvent(new Event("input", { bubbles: true }));
    JSON.stringify = echt; return n;
  });
  assert.ok(n <= 110, n + " keer een regel nagerekend (100 groepsregels + eigen)");
});
test("punt 4: na Klopt niet, Toch goed en bijwerken rekent het advies met de nieuwe stand", async () => {
  const rij = (ts, pct) => ({ id: "apv:bbb:" + ts, apparaat: "bbb", soort: "apv", van: "bbb", omschrijving: "APV", data: { zaad: "Sv7", as: "fvfv", type: "zaai", pct, kgha: "20", speed: "6", width: "3", uitg: 6, ts } });
  const post = r => o.google.post({ code: "test-groep", apparaat: "bbb", naam: "bbb", rijen: r });
  post([rij(1, "40"), rij(2, "60")]);
  const t = await o.telefoon({ naam: "Jan", apparaat: "aaa", opslag: { apvZaai: { zaad: "Sv7", norm: "20", speed: "6", width: "3", uitg: 6, grOpen: true } } });
  const val = async () => { await t.zaaias(); return t.txt("aVal"); };
  await t.sync(); assert.equal(await val(), "48 %");
  const knop = t.p.locator("#aGrList li", { hasText: "zaai-as 60 %" }).locator(".klopt");
  await knop.evaluate(x => { x.click(); x.click(); }); assert.equal(await val(), "40 %");
  await knop.click(); assert.equal(await val(), "48 %");
  post([rij(1, "50"), rij(2, "50")]); await t.sync(); assert.equal(await val(), "50 %");
});

// ---------- 5. Groepsscript vanuit de app ----------
test("punt 5: naam die op een formule lijkt werkt gewoon in de app", async () => {
  const t = await o.telefoon({ naam: "=1+1", apparaat: "aaa", opslag: { kopegTab: [kop("Klaver", 12, 7, 5)] } }); await t.sync(); await t.sync();
  assert.deepEqual(o.google.formules, []); assert.equal(o.google.rij("kop:aaa:5").van, "=1+1");
  const b = await o.telefoon({ naam: "Bea", apparaat: "bea" }); await b.sync(); await b.kopeg();
  assert.match(await inLijst(b, "kTabList", "Klaver").innerText(), /groep \(=1\+1\)/);
});

// ---------- Groep bijwerken ----------
test("groep: delen, aanpassen, weghalen, en terugkomen als de beheerder 'weg' leegmaakt", async () => {
  const a = await o.telefoon({ naam: "Jan", apparaat: "aaa", opslag: { kopegTab: [kop("Klaver", 12, 7, 5)], zaadsoorten: ["Proefsoort"],
    mengRecepten: [{ ts: 3, naam: "Mix", mode: "pct", comps: [{ name: "Klaver", pct: "100" }] }],
    zoconProf: { "geel|0|mosterd": { rol: "Geel", borstel: "0", zaad: "Mosterd", ts: 4, pts: [{ s: 8, gpm: 900, ts: 4 }] } } } });
  const b = await o.telefoon({ naam: "Bea", apparaat: "bea" });
  await a.sync(); await b.sync();
  assert.deepEqual((await b.lees("groepData")).rijen.map(r => r.soort).sort(), ["kop", "recept", "soort", "zoc"]);
  assert.match(await b.txt("grStatus"), /4 regels van 1 ander/);
  assert.deepEqual(await b.lees("kopegTab"), null, "regels van een ander komen niet in de eigen lijst");
  await a.kopeg(); await inLijst(a, "kTabList", "Klaver").locator(".del").evaluate(x => { x.click(); x.click(); });
  await a.sync(); await b.sync();
  assert.equal(o.google.rij("kop:aaa:5").weg, "verwijderd"); assert.equal((await b.lees("groepData")).rijen.length, 3);
  o.google.typ("data", "kop:aaa:5", "weg", ""); await a.sync(); await b.sync();
  assert.equal((await a.lees("kopegTab"))[0].st, 7); assert.equal((await b.lees("groepData")).rijen.length, 4);
});
test("groep: zonder naam gaat er niks heen en weer", async () => {
  const t = await o.telefoon({ naam: " ", apparaat: "aaa", opslag: { kopegTab: [kop("Klaver", 12, 7, 5)] } });
  await t.meer("Groep"); assert.ok(await t.p.locator("#grSync").isDisabled()); assert.match(await t.txt("grStatus"), /Vul je naam in/);
  assert.equal(o.google.blad("data").length, 0);
});

// ---------- Groepsbeheer ----------
test("wacht, kijken, toegestaan en geblokkeerd", async () => {
  anderStuurt("bbb", [kop("Klaver", 12, 7, 5)]); o.google.beheer("overgangStop");
  const t = await o.telefoon({ naam: "Jan", apparaat: "aaa", opslag: { kopegTab: [kop("Mosterd", 20, 9, 6)] } });
  const zet = status => o.google.beheer("zet", { apparaat: "aaa", status });
  await t.sync(); assert.match(await t.txt("grStatus"), /Wacht op goedkeuring/); assert.equal(await t.lees("groepData"), null);
  o.google.beheer("instelling", { nieuw: "kijken" });
  await t.sync(); assert.match(await t.txt("grStatus"), /Alleen kijken/);
  assert.equal((await t.lees("groepData")).rijen.length, 1); assert.equal(o.google.rij("kop:aaa:6"), undefined);
  zet("toegestaan"); await t.sync(); assert.equal(o.google.rij("kop:aaa:6").van, "Jan", "wat bewaard bleef gaat alsnog mee");
  zet("geblokkeerd"); await t.kopeg(); await inLijst(t, "kTabList", "Mosterd").locator(".del").evaluate(x => { x.click(); x.click(); });
  await t.sync(); assert.match(await t.txt("grStatus"), /mag niet \(meer\) meedoen/);
  assert.equal(o.google.rij("kop:aaa:6").weg, ""); assert.equal((await t.lees("groepData")).rijen.length, 2, "wat er stond blijft");
});
test("verkeerde groepscode", async () => {
  const t = await o.telefoon({ naam: "Jan", apparaat: "aaa" }); await t.meer("Groep"); await t.p.fill("#grCode", "verzonnen-fout"); await t.sync();
  assert.match(await t.txt("grStatus"), /groepscode klopt niet/);
});

// ---------- Klopt niet / Klopt wel ----------
test("Klopt niet, Klopt wel, Toch goed en aanpassen", async () => {
  const a = await o.telefoon({ naam: "Jan", apparaat: "aaa", opslag: { kopegTab: [kop("Klaver", 12, 7, 5)] } }), b = await o.telefoon({ naam: "Bea", apparaat: "bea" });
  const c = await o.telefoon({ naam: "Cor", apparaat: "cor" }), alle = async () => { for (const t of [b, a, c, b]) await t.sync(); };
  const stand = t => startstand(t, "Klaver", "12").then(r => r[0]);
  const meld = async () => { await b.kopeg(); await inLijst(b, "kTabList", "Klaver").locator(".klopt").evaluate(x => { x.click(); x.click(); }); };
  await a.sync(); await alle(); assert.equal(await stand(c), "7");
  // Bea meldt: telt bij niemand anders meer, Jan ziet het
  await meld(); await alle();
  assert.equal(await stand(c), "–"); assert.match(await inLijst(c, "kTabList", "Klaver").innerText(), /Klopt niet volgens Bea/);
  assert.equal(o.google.blad("twijfel")[0]["klopt niet volgens"], "Bea");
  await a.meer("Groep"); assert.equal(await a.txt("groepTel"), "1");
  // Jan: klopt wel
  await a.p.locator("#grGemeldList .klopt").evaluate(x => { x.click(); x.click(); }); await a.sync(); await alle();
  assert.equal(await stand(c), "7"); assert.equal(await stand(b), "7"); assert.ok(o.google.blad("goed").some(r => r.van === "Jan"));
  // Bea meldt opnieuw en trekt het weer in
  await meld(); await alle(); assert.equal(await stand(c), "–");
  await b.kopeg(); await inLijst(b, "kTabList", "Klaver").locator(".klopt").click(); await alle(); assert.equal(await stand(c), "7");
});
test("Klopt niet vervalt als de eigenaar de regel aanpast", async () => {
  const a = await o.telefoon({ naam: "Jan", apparaat: "aaa", opslag: { apvLog: [Object.assign({}, regel, { pct: "45" })] } }), b = await o.telefoon({ naam: "Bea", apparaat: "bea", opslag: { apvZaai: { grOpen: true } } });
  await a.sync(); await b.sync(); await b.zaaias();
  await b.p.locator("#aGrList .klopt").evaluate(x => { x.click(); x.click(); }); await b.sync(); await a.sync();
  await a.zaaias(); assert.match(await a.txt("aLog"), /Klopt niet volgens Bea/);
  await inLijst(a, "aLog", "Mosterd").locator("button").first().click(); await a.p.fill("#lPct", "50"); await a.p.click("#lSave");
  assert.doesNotMatch(await a.txt("aLog"), /Klopt niet/);
  await a.sync(); await b.sync(); await b.sync();
  assert.equal(o.google.rij("melding:bea:apv:aaa:" + regel.ts).weg, "verwijderd");
});
