// Het echte groep/apps-script.gs, in de nagebootste Google-omgeving
const { test } = require("node:test"), assert = require("node:assert/strict");
const { maakGoogle } = require("./nep-google");
const CODE = "test-groep";
const KOP = (app, ts, kg, st, meer) => Object.assign({ id: "kop:" + app + ":" + ts, apparaat: app, soort: "kop", van: app, omschrijving: "Kopeg " + kg, data: { zaad: "Testgras", kg, st, ts } }, meer);
const stuur = (g, app, rijen, meer) => g.post(Object.assign({ code: CODE, apparaat: app, naam: app, toestel: "test", rijen }, meer));
const haal = (g, app) => g.get({ code: CODE, apparaat: app, naam: app, toestel: "test" });

test("versturen, ophalen, bijwerken en weghalen van eigen regels", () => {
  const g = maakGoogle();
  assert.equal(stuur(g, "aaa", [KOP("aaa", 1, 40, 25)]).ok, true);
  assert.equal(haal(g, "bbb").rijen.length, 1);
  stuur(g, "aaa", [KOP("aaa", 1, 40, 26)]);
  assert.equal(JSON.parse(haal(g, "bbb").rijen[0].data).st, 26);
  stuur(g, "aaa", [{ id: "kop:aaa:1", apparaat: "aaa", weg: true }]);
  assert.equal(g.rij("kop:aaa:1").weg, "verwijderd");
  assert.equal(haal(g, "bbb").rijen.length, 0);
  stuur(g, "aaa", [KOP("aaa", 1, 40, 27)]);
  assert.equal(haal(g, "bbb").rijen.length, 1, "zelf weggehaald en opnieuw gestuurd: weer terug");
});

test("punt 5: een ander apparaat kan een regel niet wijzigen of weghalen", () => {
  const g = maakGoogle();
  stuur(g, "aaa", [KOP("aaa", 1, 40, 25)]);
  const voor = JSON.stringify(g.rij("kop:aaa:1"));
  assert.equal(stuur(g, "bbb", [KOP("aaa", 1, 99, 1, { apparaat: "bbb" })]).ok, true, "gewoon ok, anders blijft de app het proberen");
  assert.equal(JSON.stringify(g.rij("kop:aaa:1")), voor);
  // Ook niet door in de regel zelf het apparaat van de eigenaar te zetten
  stuur(g, "bbb", [KOP("aaa", 1, 99, 1), { id: "kop:aaa:1", apparaat: "aaa", weg: true }]);
  assert.equal(JSON.stringify(g.rij("kop:aaa:1")), voor);
  // Eigen regels in hetzelfde pakket komen wel aan
  stuur(g, "bbb", [{ id: "kop:aaa:1", weg: true }, KOP("bbb", 2, 50, 30)]);
  assert.equal(JSON.stringify(g.rij("kop:aaa:1")), voor);
  assert.equal(g.rij("kop:bbb:2").apparaat, "bbb");
});

test("punt 5: een nieuwe regel staat altijd op naam van het apparaat dat hem stuurt", () => {
  const g = maakGoogle();
  stuur(g, "bbb", [KOP("bbb", 1, 40, 25, { apparaat: "aaa" })]);
  assert.equal(g.rij("kop:bbb:1").apparaat, "bbb");
});

test("oude app zonder apparaat in de aanvraag werkt in de overgang nog, met het apparaat uit de regel", () => {
  const g = maakGoogle(), oud = rijen => g.post({ code: CODE, rijen });
  oud([KOP("aaa", 1, 40, 25)]); oud([KOP("aaa", 1, 40, 26)]);
  assert.equal(JSON.parse(g.rij("kop:aaa:1").data).st, 26);
  oud([{ id: "kop:aaa:1", apparaat: "bbb", weg: true }]);
  assert.equal(g.rij("kop:aaa:1").weg, "");
});

test("dezelfde nieuwe id twee keer in één pakket gaat goed", () => {
  const g = maakGoogle();
  assert.equal(stuur(g, "aaa", [KOP("aaa", 1, 40, 25), KOP("aaa", 1, 40, 26)]).ok, true);
  assert.equal(g.blad("data").length, 1);
  assert.equal(JSON.parse(g.rij("kop:aaa:1").data).st, 26);
});

for (const t of ["=1+1", "+31 6", "-A1", "@SUM(A1)", " =1+1", "\t=1+1", "'=1+1", "'t Hof"])
  test("punt 5: tekst " + JSON.stringify(t) + " wordt nooit een formule en komt heel terug", () => {
    const g = maakGoogle(), rij = KOP("aaa", 1, 40, 25, { van: t, omschrijving: t });
    const doe = () => stuur(g, "aaa", [rij, { id: t, soort: t, van: t, omschrijving: t, data: {} }], { naam: t, toestel: t });
    doe(); doe(); // nieuw en bijwerken
    stuur(g, t, [KOP("x", 9, 1, 1)], { naam: "x" }); // ook als apparaat-id
    g.get({ code: CODE, apparaat: "aaa", naam: t + "2", toestel: t + "2" }); // naam bijwerken in blad apparaten
    g.beheer("abonnement", { abonnement: { endpoint: "https://push.example/1", keys: { p256dh: t, auth: t } } });
    assert.deepEqual(g.formules, []);
    assert.equal(g.rij("kop:aaa:1").van, t);
    assert.equal(g.rij("kop:aaa:1").omschrijving, t);
    assert.ok(g.blad("goed").some(r => r.van === t && r.omschrijving === t), "ook goed in blad goed");
    assert.equal(g.blad("apparaten").find(r => r.apparaat === "aaa").naam, (t + "2").trim());
  });

test("punt 5: geen formules bij het vullen van blad apparaten uit blad data", () => {
  const g = maakGoogle();
  stuur(g, "aaa", [KOP("aaa", 1, 40, 25, { van: "=1+1" })]);
  g.wisBlad("apparaten"); // zoals een oude sheet: wel blad data, nog geen blad apparaten
  assert.equal(g.beheer("lijst").apparaten[0].naam, "=1+1");
  assert.deepEqual(g.formules, []);
});

test("weg van de beheerder blijft staan, ook als de telefoon hem opnieuw stuurt", () => {
  const g = maakGoogle();
  stuur(g, "aaa", [KOP("aaa", 1, 40, 25)]);
  g.typ("data", "kop:aaa:1", "weg", "ja");
  stuur(g, "aaa", [KOP("aaa", 1, 40, 26)]);
  assert.equal(g.rij("kop:aaa:1").weg, "ja");
  assert.equal(haal(g, "bbb").rijen.length, 0);
  g.typ("data", "kop:aaa:1", "weg", "");
  assert.equal(haal(g, "bbb").rijen.length, 1);
});

test("toegang: overgang, wacht, kijken, geblokkeerd en toestaan", () => {
  const g = maakGoogle();
  assert.equal(haal(g, "oud").ok, true, "in de overgang vanzelf toegestaan");
  g.beheer("overgangStop");
  assert.deepEqual(haal(g, "nieuw"), { ok: false, fout: "wacht" });
  assert.equal(stuur(g, "nieuw", [KOP("nieuw", 1, 1, 1)]).fout, "wacht");
  g.beheer("instelling", { nieuw: "kijken" });
  assert.equal(haal(g, "nieuw").alleenKijken, true);
  assert.equal(stuur(g, "nieuw", [KOP("nieuw", 1, 1, 1)]).fout, "kijken");
  g.beheer("zet", { apparaat: "nieuw", status: "geblokkeerd" });
  assert.equal(haal(g, "nieuw").fout, "geblokkeerd");
  assert.equal(g.blad("data").length, 0);
  g.beheer("zet", { apparaat: "nieuw", status: "toegestaan" });
  assert.equal(stuur(g, "nieuw", [KOP("nieuw", 1, 1, 1)]).ok, true);
  const l = g.beheer("lijst");
  assert.equal(l.apparaten.find(a => a.apparaat === "nieuw").namen, 1);
});

test("meldingen: mail en push bij een nieuwe telefoon, en berichten ophalen", () => {
  const g = maakGoogle();
  const l = g.beheer("abonnement", { endpoint: "https://push.example/1", abonnement: { endpoint: "https://push.example/1", keys: { p256dh: "-x", auth: "y" } } });
  assert.equal(l.aangemeld, true);
  haal(g, "aaa");
  assert.equal(g.mails.length, 1); assert.deepEqual(g.pushes, ["https://push.example/1"]);
  assert.match(g.beheer("berichten", { sinds: 0 }).berichten[0].tekst, /^aaa \(test\)/);
  haal(g, "aaa"); assert.equal(g.mails.length, 1, "alleen de eerste keer");
});

test("verkeerde codes: groepscode geweigerd, beheer na 10 keer dicht, app werkt door", () => {
  const g = maakGoogle();
  assert.equal(g.get({ code: "fout", apparaat: "aaa" }).fout, "code");
  for (let i = 0; i < 9; i++) assert.equal(g.post({ beheer: "verkeerd" }).fout, "beheercode");
  assert.equal(g.post({ beheer: "verkeerd" }).fout, "dicht");
  assert.equal(g.beheer("lijst").fout, "dicht");
  assert.equal(haal(g, "aaa").ok, true);
});
