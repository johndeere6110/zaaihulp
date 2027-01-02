// Start de app in een echte browser tegen de nagebootste Google-omgeving. Alles buiten deze testserver is geblokkeerd.
const http = require("http"), fs = require("fs"), path = require("path"), assert = require("node:assert/strict");
const { chromium } = require("playwright");
const { maakGoogle } = require("./nep-google");
const ROOT = path.join(__dirname, "..");
const SOORT = { ".html": "text/html", ".js": "text/javascript", ".webmanifest": "application/json", ".png": "image/png", ".jpg": "image/jpeg", ".woff2": "font/woff2" };

async function start() {
  const o = { google: maakGoogle(), vertraging: 0, bezig: 0 };
  const server = http.createServer((req, res) => {
    const u = new URL(req.url, "http://localhost");
    if (u.pathname === "/nep-groep") {
      let t = ""; o.bezig++;
      req.on("data", d => t += d).on("end", () => setTimeout(() => {
        let uit; try { uit = req.method === "POST" ? o.google.postRuw(t) : o.google.get(Object.fromEntries(u.searchParams)); }
        catch (e) { console.error(e); res.writeHead(500); o.bezig--; return res.end("fout"); }
        o.bezig--; res.writeHead(200, { "Content-Type": "application/json" }); res.end(JSON.stringify(uit));
      }, o.vertraging));
      return;
    }
    if (u.pathname === "/leeg") { res.writeHead(200, { "Content-Type": "text/html" }); return res.end("leeg"); }
    const f = path.join(ROOT, u.pathname === "/" ? "index.html" : decodeURIComponent(u.pathname));
    if (!f.startsWith(ROOT) || !fs.existsSync(f)) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { "Content-Type": SOORT[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(res);
  });
  await new Promise(r => server.listen(0, "127.0.0.1", r));
  o.url = "http://127.0.0.1:" + server.address().port;
  const browser = await chromium.launch();
  const naarBuiten = [], fouten = [], open = [];

  // Een telefoon met eigen opslag. opslag = localStorage-sleutels; naam = doet mee met de groep.
  o.telefoon = async ({ naam, apparaat, opslag } = {}) => {
    const c = await browser.newContext({ serviceWorkers: "block", viewport: { width: 400, height: 800 } }); open.push(c);
    await c.route(x => x.origin !== o.url, r => { naarBuiten.push(r.request().url()); return r.abort(); });
    const p = await c.newPage(); p.on("pageerror", e => fouten.push(e.message)); p.on("dialog", d => { fouten.push("pop-up: " + d.message()); d.dismiss(); });
    const ls = Object.assign({ groepUrl: o.url + "/nep-groep" }, naam ? { groep: { aan: true, code: "test-groep", naam, apparaat } } : {}, opslag);
    await p.goto(o.url + "/leeg");
    await p.evaluate(l => Object.entries(l).forEach(([k, v]) => localStorage.setItem(k, JSON.stringify(v))), ls);
    const tel = {
      p,
      herlaad: () => p.goto(o.url + "/index.html"),
      lees: k => p.evaluate(x => JSON.parse(localStorage.getItem(x)), k),
      txt: id => p.locator("#" + id).innerText(),
      // Startscherm → machine, of Instellingen → tab (Groep, Bk, Soort)
      naar: async id => { if (await p.locator("#pHome").isHidden()) await p.locator(await p.locator("#pMeer").isVisible() ? "#meerTerug" : "#mSwitch").click(); await p.click("#" + id); },
      zaaias: async () => { await tel.naar("mApv"); await p.click("#tabZaai"); },
      kopeg: async () => { await tel.naar("mKop"); await p.click("#tabKop"); },
      meer: async tab => { if (await p.locator("#pMeer").isHidden()) await tel.naar("meerOpen"); await p.click("#tMeer" + tab); },
      // Nu bijwerken, en wachten tot het klaar is
      sync: async () => {
        await tel.meer("Groep");
        await p.waitForFunction(() => !document.getElementById("grSync").disabled);
        await p.click("#grSync");
        await p.waitForFunction(() => !document.getElementById("grSync").disabled);
      },
      zekerKlik: async loc => { await loc.click(); await loc.click(); },
      backup: async () => { await tel.meer("Bk"); await p.click("#bkCopy"); return p.inputValue("#bkOut"); },
      terugzetten: async tekst => {
        await tel.meer("Bk"); await p.fill("#bkIn", tekst); await p.click("#bkRestore");
        const klaar = p.waitForEvent("load"); await p.click("#bkJa"); await klaar;
      },
      dicht: () => c.close()
    };
    await tel.herlaad();
    return tel;
  };
  o.nieuweGroep = async () => { await Promise.all(open.splice(0).map(c => c.close())); o.google = maakGoogle(); o.vertraging = 0; };
  o.controleer = () => { assert.deepEqual(fouten.splice(0), []); assert.deepEqual(naarBuiten.splice(0), [], "niks mag naar buiten"); };
  o.stop = async () => { await browser.close(); server.closeAllConnections(); await new Promise(r => server.close(r)); };
  return o;
}
module.exports = { start };
