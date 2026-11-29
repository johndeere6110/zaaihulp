/**
 * Zaaihulp – groepsopslag in een Google Sheet.
 * Plak dit in de sheet via Uitbreidingen (of Extensies) > Apps Script (vervang wat er staat) en volg groep/HANDLEIDING.md.
 * Het script kan alleen bij deze ene sheet (zie @OnlyCurrentDoc), niet bij de rest van het account.
 *
 * Blad "data", één regel per gedeelde proef of logboekregel:
 *   id | soort | omschrijving | van | apparaat | bijgewerkt | weg | data
 * Klopt een regel niet? Zet in kolom "weg" iets (bv. "ja"): dan verdwijnt hij bij iedereen bij het volgende bijwerken.
 *
 * Bladen "goed" en "twijfel": overzicht om te lezen, wordt na elke keer bijwerken opnieuw gemaakt (wijzigen heeft geen zin).
 *   goed    = alle actieve regels zonder open melding "klopt niet"
 *   twijfel = regels met een open melding (tot de eigenaar hem goedkeurt of aanpast, of de melder "Toch goed" tikt)
 * Eerste keer meteen zien: kies hierboven de functie overzichtNu en klik op Uitvoeren.
 * Pas je zelf iets aan in blad "data", dan worden ze meteen bijgewerkt (onEdit).
 *
 * Blad "apparaten": elke telefoon (app-installatie) die met de groep praat, met status toegestaan / wacht / geblokkeerd.
 *   Nieuwe telefoons komen op "wacht" en krijgen niks (of alleen kijken) tot de beheerder ze toestaat. Beheren gaat in de
 *   beheerapp https://johndeere6110.github.io/groepsbeheer/ (met de BEHEERCODE uit de scripteigenschappen), of hier met de
 *   hand in de kolom status. Een nieuwe telefoon geeft een seintje aan het meldpunt van de Perceelkaart (MELD_URL en
 *   MELD_CODE), of anders een mail. Zie groep/HANDLEIDING.md en de afspraak in de Perceelkaart (groep/BEHEER-AFSPRAAK.md).
 * Slot: na 10 verkeerde beheercodes binnen een uur is het beheer een uur dicht (fout "dicht", met tot) en komt er een mail.
 *
 * @OnlyCurrentDoc
 */
const BLAD = 'data';
const KOP = ['id', 'soort', 'omschrijving', 'van', 'apparaat', 'bijgewerkt', 'weg', 'data'];
const APPBLAD = 'apparaten';
const APPKOP = ['apparaat', 'naam', 'toestel', 'status', 'eerst gezien', 'laatst gezien', 'opmerking'];
const APPNAAM = 'Zaaihulp';
const SITE_URL = 'https://johndeere6110.github.io/zaaihulp/';
const BEHEER_URL = 'https://johndeere6110.github.io/groepsbeheer/';
const DAG = 86400000;
const OVERGANG_DAGEN = 14; // na het overstappen: zolang worden onbekende telefoons vanzelf toegestaan (wie al meedeed)
const STATUSSEN = ['toegestaan', 'wacht', 'geblokkeerd'];

function blad_(naam, kop) {
  naam = naam || BLAD; kop = kop || KOP;
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(naam);
  if (!sh) { sh = ss.insertSheet(naam); sh.appendRow(kop); sh.setFrozenRows(1); }
  return sh;
}
function props_() { return PropertiesService.getScriptProperties(); }
function codeOk_(c) {
  const g = props_().getProperty('GROEPSCODE');
  return !!g && String(c || '').trim() === g.trim();
}
function beheerOk_(c) {
  const b = props_().getProperty('BEHEERCODE'), g = props_().getProperty('GROEPSCODE');
  return !!b && b.trim().length >= 6 && String(c || '').trim() === b.trim() && (!g || b.trim() !== g.trim());
}
// Slot op de beheercode: na SLOT_POGINGEN verkeerde codes binnen een uur gaat het beheer SLOT_UUR uur dicht (ook met de
// goede code) en krijgt de eigenaar een mail. De app zelf (met de groepscode) werkt gewoon door.
const SLOT_POGINGEN = 10, SLOT_UUR = 1;
function slotDicht_() { const t = Number(props_().getProperty('BEHEER_DICHT_TOT') || 0); return t > Date.now() ? t : 0; }
function beheerToegang_(c) {
  const dicht = slotDicht_();
  if (dicht) return { fout: 'dicht', tot: dicht };
  if (beheerOk_(c)) return {};
  if (!props_().getProperty('BEHEERCODE')) return { fout: 'geenbeheercode' };
  const p = props_(), nu = Date.now();
  let f = {}; try { f = JSON.parse(p.getProperty('BEHEER_FOUT') || '{}') || {}; } catch (x) {}
  if (!f.t0 || nu - f.t0 > 3600000) f = { t0: nu, n: 0 };
  f.n++;
  if (f.n >= SLOT_POGINGEN) {
    const tot = nu + SLOT_UUR * 3600000;
    p.setProperty('BEHEER_DICHT_TOT', String(tot)); p.deleteProperty('BEHEER_FOUT');
    try { MailApp.sendEmail(Session.getEffectiveUser().getEmail(), APPNAAM + '-groep: beheer een uur dicht',
      SLOT_POGINGEN + ' keer een verkeerde beheercode binnen een uur. Het beheer is tot ' + Utilities.formatDate(new Date(tot), 'Europe/Amsterdam', 'HH:mm') +
      ' dicht (ook met de goede code). Was jij dat niet, verander dan de BEHEERCODE in de scripteigenschappen.'); } catch (x) {}
    return { fout: 'dicht', tot: tot };
  }
  p.setProperty('BEHEER_FOUT', JSON.stringify(f));
  return { fout: 'beheercode' };
}
function antwoord_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

// ---------- Toegang per telefoon ----------
// Nieuwe telefoons: instelling NIEUW = "wacht" (niks tot toegestaan, standaard) of "kijken" (alleen ophalen tot toegestaan).
function nieuwStand_() { return props_().getProperty('NIEUW') === 'kijken' ? 'kijken' : 'wacht'; }
function overgangTot_() { return Number(props_().getProperty('OVERGANG_TOT') || 0); }
// Blad apparaten; de eerste keer gevuld met de telefoons die al in blad data staan (die deden al mee)
function appBlad_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(APPBLAD);
  if (sh) return sh;
  sh = blad_(APPBLAD, APPKOP);
  const v = blad_().getDataRange().getValues(), al = {}, nu = new Date();
  for (let i = 1; i < v.length; i++) {
    const id = String(v[i][4] || '').trim();
    if (!id || al[id]) continue;
    al[id] = true;
    sh.appendRow([id, String(v[i][3] || ''), '', 'toegestaan', v[i][5] instanceof Date ? v[i][5] : nu, v[i][5] instanceof Date ? v[i][5] : nu, 'was al lid']);
  }
  if (!props_().getProperty('OVERGANG_TOT')) props_().setProperty('OVERGANG_TOT', String(Date.now() + OVERGANG_DAGEN * DAG));
  return sh;
}
// Controleer (en registreer) de telefoon. Geeft { fout } (wacht / geblokkeerd / kijken) of { alleenKijken } of {}.
// Moet binnen het scriptslot draaien (schrijft in blad apparaten).
function toegang_(info, schrijven) {
  const id = String(info.apparaat || '').trim().slice(0, 60), naam = String(info.naam || '').trim().slice(0, 40), toestel = String(info.toestel || '').trim().slice(0, 60);
  const sh = appBlad_(), v = sh.getDataRange().getValues(), nu = Date.now(), overgang = nu < overgangTot_();
  let rij = 0;
  if (id) for (let i = 1; i < v.length; i++) if (String(v[i][0]) === id) { rij = i + 1; break; }
  let status;
  if (!rij) {
    // Oude app-versie zonder apparaat-id: alleen tijdens de overgang (daarna eerst de app bijwerken)
    if (!id) return overgang ? {} : { fout: 'wacht' };
    status = overgang ? 'toegestaan' : 'wacht';
    sh.appendRow([id, naam, toestel, status, new Date(nu), new Date(nu), overgang ? 'vanzelf toegestaan (overgang)' : '']);
    meldNieuw_(naam, toestel, status);
  } else {
    const r = v[rij - 1];
    status = STATUSSEN.indexOf(String(r[3]).trim().toLowerCase()) >= 0 ? String(r[3]).trim().toLowerCase() : 'wacht';
    const laatst = r[5] instanceof Date ? r[5].getTime() : 0;
    if ((naam && naam !== String(r[1])) || (toestel && toestel !== String(r[2])) || nu - laatst > 10 * 60000)
      sh.getRange(rij, 2, 1, 2).setValues([[naam || String(r[1]), toestel || String(r[2])]]), sh.getRange(rij, 6).setValue(new Date(nu));
  }
  if (status === 'toegestaan') return {};
  if (status === 'geblokkeerd') return { fout: 'geblokkeerd' };
  if (nieuwStand_() === 'kijken') return schrijven ? { fout: 'kijken' } : { alleenKijken: true };
  return { fout: 'wacht' };
}
// Nieuwe telefoon: seintje naar het meldpunt (Perceelkaart-script: push en mail), of anders zelf mailen.
// Altijd in try/catch: een melding mag het bijwerken van de app nooit laten mislukken.
function meldNieuw_(naam, toestel, status) {
  try {
    const wie = (naam || 'Iemand zonder naam') + (toestel ? ' (' + toestel + ')' : '');
    const wat = status === 'toegestaan' ? 'vanzelf toegestaan (overgangstijd)' : nieuwStand_() === 'kijken' ? 'mag alleen kijken tot jij hem toestaat' : 'wacht op jouw goedkeuring';
    const tekst = wie + ': ' + wat + '.', mail = props_().getProperty('MAIL') !== 'nee';
    const url = props_().getProperty('MELD_URL'), code = props_().getProperty('MELD_CODE');
    if (url && code) {
      UrlFetchApp.fetch(url, { method: 'post', contentType: 'text/plain', muteHttpExceptions: true,
        payload: JSON.stringify({ beheer: code, actie: 'melding', app: APPNAAM, titel: 'nieuwe telefoon', tekst: tekst, mail: mail }) });
    } else if (mail) {
      MailApp.sendEmail(Session.getEffectiveUser().getEmail(), APPNAAM + ': nieuwe telefoon in de groep', tekst + '\n\nToestaan of blokkeren: ' + BEHEER_URL);
    }
  } catch (x) { /* melding mag het bijwerken nooit tegenhouden */ }
}

// Ophalen: alle regels die niet "weg" zijn (alleen voor toegestane telefoons, of alleen kijken)
function doGet(e) {
  const p = (e && e.parameter) || {};
  if (!codeOk_(p.code)) return antwoord_({ ok: false, fout: 'code' });
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  let t;
  try { t = toegang_(p, false); } finally { lock.releaseLock(); }
  if (t.fout) return antwoord_({ ok: false, fout: t.fout });
  if (!SpreadsheetApp.getActiveSpreadsheet().getSheetByName('goed')) overzicht_();
  const v = blad_().getDataRange().getValues(), rijen = [];
  for (let i = 1; i < v.length; i++) {
    const r = v[i];
    if (!r[0] || String(r[6]).trim()) continue;
    rijen.push({ id: String(r[0]), soort: String(r[1]), van: String(r[3]), apparaat: String(r[4]),
      bijgewerkt: r[5] instanceof Date ? r[5].getTime() : 0, data: String(r[7]) });
  }
  const uit = { ok: true, rijen: rijen };
  if (t.alleenKijken) uit.alleenKijken = true;
  return antwoord_(uit);
}

// Versturen: nieuwe regels erbij, bestaande bijwerken, door de telefoon weggehaalde regels op "verwijderd".
// Zette jij zelf iets in "weg", dan blijft hij weg, ook als de telefoon hem later opnieuw stuurt.
function doPost(e) {
  let b;
  try { b = JSON.parse(e.postData.contents); } catch (x) { return antwoord_({ ok: false, fout: 'json' }); }
  if (b && b.beheer != null) return beheer_(b);
  if (!codeOk_(b && b.code)) return antwoord_({ ok: false, fout: 'code' });
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const t = toegang_(b, true);
    if (t.fout) return antwoord_({ ok: false, fout: t.fout });
    const sh = blad_(), v = sh.getDataRange().getValues(), waar = {};
    for (let i = 1; i < v.length; i++) if (v[i][0]) waar[String(v[i][0])] = i + 1;
    (Array.isArray(b.rijen) ? b.rijen : []).slice(0, 500).forEach(function (r) {
      if (!r || !r.id) return;
      const id = String(r.id).slice(0, 200), n = waar[id];
      const oudWeg = n ? String(v[n - 1][6]).trim() : '';
      if (r.weg) {
        if (n && !oudWeg) sh.getRange(n, 6, 1, 2).setValues([[new Date(), 'verwijderd']]);
        return;
      }
      const weg = oudWeg && oudWeg !== 'verwijderd' ? oudWeg : '';
      const rij = [id, String(r.soort || '').slice(0, 20), String(r.omschrijving || '').slice(0, 300), String(r.van || '').slice(0, 40),
        String(r.apparaat || '').slice(0, 40), new Date(), weg, JSON.stringify(r.data || {}).slice(0, 40000)];
      if (n) sh.getRange(n, 1, 1, KOP.length).setValues([rij]);
      else { sh.appendRow(rij); waar[id] = sh.getLastRow(); }
    });
    overzicht_();
  } finally { lock.releaseLock(); }
  return antwoord_({ ok: true });
}

// ---------- Beheer (de beheerapp, met de BEHEERCODE) ----------
// Acties: lijst (standaard), zet {apparaat, status}, weg {apparaat}, instelling {nieuw, mail}, overgangStop.
// Antwoord altijd de lijst. "namen" = aantal actieve regels in blad data van dat apparaat.
function beheer_(b) {
  const bt = beheerToegang_(b.beheer);
  if (bt.fout) return antwoord_({ ok: false, fout: bt.fout, tot: bt.tot });
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sh = appBlad_(), actie = String(b.actie || 'lijst');
    if (actie === 'zet' || actie === 'weg') {
      const v = sh.getDataRange().getValues(), id = String(b.apparaat || '');
      for (let i = v.length - 1; i >= 1; i--) if (String(v[i][0]) === id) {
        if (actie === 'weg') sh.deleteRow(i + 1);
        else if (STATUSSEN.indexOf(b.status) >= 0) sh.getRange(i + 1, 4).setValue(b.status);
      }
    } else if (actie === 'instelling') {
      if (b.nieuw === 'wacht' || b.nieuw === 'kijken') props_().setProperty('NIEUW', b.nieuw);
      if (b.mail === 'ja' || b.mail === 'nee') props_().setProperty('MAIL', b.mail);
    } else if (actie === 'overgangStop') {
      props_().setProperty('OVERGANG_TOT', String(Date.now() - 1));
    }
    const v = sh.getDataRange().getValues(), d = blad_().getDataRange().getValues(), aantal = {}, apparaten = [];
    for (let i = 1; i < d.length; i++) if (d[i][0] && !String(d[i][6]).trim()) { const a = String(d[i][4]); aantal[a] = (aantal[a] || 0) + 1; }
    for (let i = 1; i < v.length; i++) {
      const r = v[i]; if (!r[0]) continue;
      apparaten.push({ apparaat: String(r[0]), naam: String(r[1]), toestel: String(r[2]), status: STATUSSEN.indexOf(String(r[3]).trim().toLowerCase()) >= 0 ? String(r[3]).trim().toLowerCase() : 'wacht',
        eerst: r[4] instanceof Date ? r[4].getTime() : 0, laatst: r[5] instanceof Date ? r[5].getTime() : 0, opmerking: String(r[6] || ''), namen: aantal[String(r[0])] || 0 });
    }
    return antwoord_({ ok: true, apparaten: apparaten, nieuw: nieuwStand_(), mail: props_().getProperty('MAIL') !== 'nee', overgangTot: overgangTot_(), nu: Date.now() });
  } finally { lock.releaseLock(); }
}

// ---------- Overzicht: bladen "goed" en "twijfel" ----------
// Zelfde controle als de app: een melding telt alleen zolang de regel nog precies zo is (zelfde hash van de data)
// en de eigenaar hem daarna niet als "klopt wel" goedkeurde (alleen geldig vanaf het apparaat van de eigenaar).
function hash_(t) { let h = 5381; for (let i = 0; i < t.length; i++) h = (h * 33 + t.charCodeAt(i)) | 0; return (h >>> 0).toString(36); }
const SOORT_NAAM = { apv: 'APV', zoc: 'Zocon', kop: 'Kopeg', recept: 'Recept', soort: 'Soort' };
function overzicht_() {
  try {
    const v = blad_().getDataRange().getValues(), actief = [], perId = {}, goedk = {}, meld = [];
    for (let i = 1; i < v.length; i++) {
      const r = v[i];
      if (!r[0] || String(r[6]).trim()) continue;
      let d = null; try { d = JSON.parse(String(r[7])); } catch (x) {}
      const rij = { id: String(r[0]), soort: String(r[1]), oms: String(r[2]), van: String(r[3]), app: String(r[4]), tijd: r[5], d: d, h: hash_(String(r[7])) };
      if (rij.soort === 'klopt') {
        if (d && d.over && rij.app === String(d.over).split(':')[1]) { const k = d.over + '|' + d.hash; goedk[k] = Math.max(goedk[k] || 0, +d.ts || 0); }
      } else if (rij.soort === 'melding') { if (d && d.over) meld.push(rij); }
      else { actief.push(rij); perId[rij.id] = rij; }
    }
    const twijfel = {};
    meld.forEach(function (m) {
      const doel = perId[m.d.over], k = m.d.over + '|' + m.d.hash;
      if (!doel || doel.h !== String(m.d.hash) || m.app === doel.app) return;
      if (goedk[k] !== undefined && goedk[k] >= (+m.d.ts || 0)) return;
      const t = twijfel[doel.id] || (twijfel[doel.id] = { doel: doel, wie: [], tijd: null });
      if (twijfel[doel.id].wie.indexOf(m.van) < 0) t.wie.push(m.van);
      if (!t.tijd || (m.tijd instanceof Date && m.tijd > t.tijd)) t.tijd = m.tijd;
    });
    const volg = ['apv', 'zoc', 'kop', 'recept', 'soort'], plek = s => { const n = volg.indexOf(s); return n < 0 ? 99 : n; };
    const goed = actief.filter(r => !twijfel[r.id]).sort((a, b) => plek(a.soort) - plek(b.soort) || a.van.localeCompare(b.van) || a.oms.localeCompare(b.oms));
    schrijf_('goed', ['van', 'soort', 'omschrijving', 'bijgewerkt'], goed.map(r => [r.van, SOORT_NAAM[r.soort] || r.soort, r.oms, r.tijd]));
    const tw = Object.keys(twijfel).map(id => twijfel[id]).sort((a, b) => plek(a.doel.soort) - plek(b.doel.soort) || a.doel.van.localeCompare(b.doel.van));
    schrijf_('twijfel', ['van', 'omschrijving', 'klopt niet volgens', 'gemeld'], tw.map(t => [t.doel.van, t.doel.oms, t.wie.join(', '), t.tijd || '']));
  } catch (x) { /* overzicht mag het bijwerken nooit tegenhouden */ }
}
function schrijf_(naam, kop, rijen) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(naam);
  if (!sh) { sh = ss.insertSheet(naam); sh.setFrozenRows(1); sh.setColumnWidth(1, 140); sh.setColumnWidth(2, naam === 'goed' ? 80 : 520); sh.setColumnWidth(3, naam === 'goed' ? 520 : 160); sh.setColumnWidth(4, 150); }
  sh.clearContents();
  const alles = [kop].concat(rijen.length ? rijen : [[naam === 'goed' ? '(nog niks)' : '(niks in twijfel)', '', '', '']]);
  sh.getRange(1, 1, alles.length, kop.length).setValues(alles);
}
// Met de hand starten vanuit de editor (eerste keer, of als je de bladen kwijt bent)
function overzichtNu() { overzicht_(); }
// Eén keer met de hand uitvoeren na het plakken: maakt blad apparaten (met wie er al meedoet, 14 dagen overgang) en vraagt
// alvast de toestemmingen voor mail en externe verzoeken (het seintje naar het meldpunt).
function beheerInstellen() {
  appBlad_();
  try { MailApp.getRemainingDailyQuota(); UrlFetchApp.fetch(SITE_URL, { muteHttpExceptions: true }); } catch (x) {}
}
// Jij past iets aan in blad "data" (bv. kolom weg): overzicht meteen bijwerken. Werkt na opslaan, zonder nieuwe implementatie.
// (Een hele rij verwijderen telt hier niet als wijziging: dan bij het volgende bijwerken, of overzichtNu uitvoeren.)
function onEdit(e) { if (e && e.range && e.range.getSheet().getName() === BLAD) overzicht_(); }
