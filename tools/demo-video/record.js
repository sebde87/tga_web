// Nimmt den Demo-Rundgang durch TechKalk als Video auf (nur Demodaten).
// Voraussetzung: ./reset.sh, Backend auf :8000, Vite auf :5173.
const { chromium } = require('playwright');
const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const BASE = 'http://127.0.0.1:5173';
const W = 1440, H = 900;
const OUT = path.join(__dirname, 'out');
const LV = path.join(__dirname, 'assets', 'Demo-LV_Kita_Sonnenweg.x83');
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });

// Overlay: Mauszeiger, Klick-Kreis, Untertitel, Titelkarten. Wird bei jedem Seitenaufbau neu angelegt.
const overlayScript = `
(() => {
  const css = \`
  #dv-cursor{position:fixed;left:0;top:0;width:22px;height:22px;z-index:2147483647;pointer-events:none;transform:translate(-100px,-100px);transition:transform .02s linear}
  #dv-cursor svg{filter:drop-shadow(0 1px 2px rgba(0,0,0,.35))}
  .dv-ripple{position:fixed;width:34px;height:34px;margin:-17px 0 0 -17px;border-radius:50%;background:rgba(37,99,235,.35);border:2px solid rgba(37,99,235,.8);z-index:2147483646;pointer-events:none;animation:dvr .5s ease-out forwards}
  @keyframes dvr{from{transform:scale(.3);opacity:1}to{transform:scale(1.4);opacity:0}}
  #dv-cap{position:fixed;left:50%;bottom:26px;transform:translateX(-50%) translateY(20px);opacity:0;z-index:2147483645;pointer-events:none;
    max-width:1000px;background:rgba(15,23,42,.92);color:#fff;border-radius:14px;padding:14px 22px;font:500 21px/1.4 Inter,system-ui,sans-serif;
    box-shadow:0 10px 30px rgba(0,0,0,.25);transition:opacity .35s, transform .35s;display:flex;gap:14px;align-items:center}
  #dv-cap.on{opacity:1;transform:translateX(-50%) translateY(0)}
  #dv-cap b{flex:none;background:#2563eb;border-radius:8px;padding:3px 10px;font-size:14px;font-weight:600;letter-spacing:.02em;white-space:nowrap}
  #dv-card{position:fixed;inset:0;z-index:2147483644;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;
    background:linear-gradient(135deg,#0f172a 0%,#1e3a8a 100%);color:#fff;font-family:Inter,system-ui,sans-serif;opacity:0;transition:opacity .5s;pointer-events:none;text-align:center}
  #dv-card.on{opacity:1}
  #dv-card .logo{display:flex;align-items:center;gap:14px;font-size:30px;font-weight:700}
  #dv-card .logo span{display:inline-flex;width:54px;height:54px;border-radius:14px;background:#2563eb;align-items:center;justify-content:center;font-size:22px}
  #dv-card h1{font-size:46px;margin:6px 0 0;font-weight:700;letter-spacing:-.01em}
  #dv-card p{font-size:22px;margin:0;color:#cbd5e1;max-width:820px}
  #dv-pdf{position:fixed;top:50%;left:50%;z-index:2147483643;transform:translate(-50%,-46%) scale(.96);opacity:0;transition:opacity .45s, transform .45s;pointer-events:none;
    background:#fff;border-radius:6px;box-shadow:0 30px 80px rgba(0,0,0,.45)}
  #dv-pdf.on{opacity:1;transform:translate(-50%,-50%) scale(1)}
  #dv-dim{position:fixed;inset:0;background:rgba(15,23,42,.55);z-index:2147483642;opacity:0;transition:opacity .45s;pointer-events:none}
  #dv-dim.on{opacity:1}
  #main{padding-bottom:280px !important}\`;
  function init() {
    if (document.getElementById('dv-cursor')) return;
    const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    const c = document.createElement('div'); c.id = 'dv-cursor';
    c.innerHTML = '<svg width="22" height="22" viewBox="0 0 24 24"><path d="M4 2l16 9.5-7 1.6-3.7 6.9z" fill="#111" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg>';
    document.body.appendChild(c);
    const cap = document.createElement('div'); cap.id = 'dv-cap'; document.body.appendChild(cap);
    const card = document.createElement('div'); card.id = 'dv-card'; document.body.appendChild(card);
    const dim = document.createElement('div'); dim.id = 'dv-dim'; document.body.appendChild(dim);
    const pdf = document.createElement('img'); pdf.id = 'dv-pdf'; document.body.appendChild(pdf);
    const pos = window.__dvPos || [-100, -100];
    c.style.transform = 'translate(' + pos[0] + 'px,' + pos[1] + 'px)';
  }
  window.addEventListener('mousemove', e => {
    window.__dvPos = [e.clientX, e.clientY];
    const c = document.getElementById('dv-cursor'); if (c) c.style.transform = 'translate(' + e.clientX + 'px,' + e.clientY + 'px)';
  }, true);
  window.addEventListener('mousedown', e => {
    const r = document.createElement('div'); r.className = 'dv-ripple'; r.style.left = e.clientX + 'px'; r.style.top = e.clientY + 'px';
    document.body.appendChild(r); setTimeout(() => r.remove(), 600);
  }, true);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  window.__dvInit = init;
  // Karten mit Anbieter-Namen (Großhändler, KI-Anbieter) im Video ausblenden
  setInterval(() => {
    document.querySelectorAll('h2,h3').forEach(h => {
      const t = h.textContent.trim();
      if (t !== 'Großhändler-Anbindungen' && t !== 'KI-Zuordnung' && !t.startsWith('KI-Zuordnung')) return;
      let el = h;
      while (el.parentElement && !el.parentElement.classList.contains('space-y-6')) el = el.parentElement;
      if (el.parentElement) el.style.display = 'none';
    });
  }, 100);
})();
`;

let PAGE;
const sleep = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  const browser = await chromium.launch();
  const context = await browser.newContext({
    viewport: { width: W, height: H },
    deviceScaleFactor: 1,
    locale: 'de-DE',
    recordVideo: { dir: OUT, size: { width: W, height: H } },
  });
  await context.addInitScript(overlayScript);
  const page = await context.newPage();
  PAGE = page;
  const T0 = Date.now(); const CUES = [];
  let mouse = [W / 2, H / 2];

  // --- OpenData-Suche: auf Demodaten umgeleitet (keine echten Ausschreibungen im Video) ---
  let jobPolls = 0;
  await page.route('**/api/v1/opendata/sync**', route => route.fulfill({
    status: 200, contentType: 'application/json',
    body: JSON.stringify({ status: 'queued', job_id: 'demo-sync', date: new Date().toISOString().slice(0, 10), profile_name: 'TGA Bayern' }),
  }));
  await page.route('**/api/v1/jobs/demo-sync', async route => {
    jobPolls++;
    if (jobPolls < 2) {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ id: 'demo-sync', status: 'running' }) });
    }
    if (jobPolls === 2) execSync(`sudo -u postgres psql -q -d techkalk -f ${path.join(__dirname, 'assets', 'neue-ausschreibungen.sql')}`);
    return route.fulfill({ status: 200, contentType: 'application/json',
      body: JSON.stringify({ id: 'demo-sync', status: 'done', result: { tenders_imported: 3, errors: {} } }) });
  });

  // --- Helfer ---
  async function caption(step, text) {
    if (CUES.length) CUES[CUES.length - 1].end = Date.now() - T0;
    CUES.push({ start: Date.now() - T0 + 250, text: (step ? step + ': ' : '') + text });
    await page.evaluate(([s, t]) => {
      window.__dvInit && window.__dvInit();
      const cap = document.getElementById('dv-cap');
      cap.classList.remove('on');
      setTimeout(() => { cap.innerHTML = (s ? '<b>' + s + '</b>' : '') + '<span>' + t + '</span>'; cap.classList.add('on'); }, 250);
    }, [step, text]);
    await sleep(400);
  }
  async function hideCaption() {
    if (CUES.length && !CUES[CUES.length - 1].end) CUES[CUES.length - 1].end = Date.now() - T0;
    await page.evaluate(() => document.getElementById('dv-cap')?.classList.remove('on'));
  }
  async function card(html, ms) {
    await page.evaluate(h => { window.__dvInit && window.__dvInit(); const c = document.getElementById('dv-card'); c.innerHTML = h; c.classList.add('on'); }, html);
    await sleep(ms);
  }
  async function hideCard() {
    await page.evaluate(() => document.getElementById('dv-card').classList.remove('on'));
    await sleep(600);
  }
  async function moveTo(x, y, steps = 28) {
    const [sx, sy] = mouse;
    for (let i = 1; i <= steps; i++) {
      const t = i / steps, e = t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      await page.mouse.move(sx + (x - sx) * e, sy + (y - sy) * e);
      await sleep(12);
    }
    mouse = [x, y];
  }
  async function point(loc) {
    await loc.scrollIntoViewIfNeeded();
    const b = await loc.boundingBox();
    await moveTo(b.x + b.width / 2, b.y + b.height / 2);
    return b;
  }
  async function click(loc, pause = 250) {
    await point(loc);
    await sleep(pause);
    await page.mouse.down(); await sleep(70); await page.mouse.up();
    await sleep(350);
  }
  async function type(loc, text) {
    await click(loc);
    await loc.press('Control+A');
    await loc.pressSequentially(text, { delay: 75 });
  }
  async function smoothScroll(selector, top, ms = 900) {
    await page.evaluate(([sel, t]) => document.querySelector(sel).scrollTo({ top: t, behavior: 'smooth' }), [selector, top]);
    await sleep(ms);
  }

  // ============ 1. Titel ============
  await page.goto(BASE + '/login');
  await page.waitForLoadState('networkidle');
  await card('<div class="logo"><span>TK</span>TechKalk</div><h1>Von der Ausschreibung zum fertigen Angebot</h1><p>Angebotskalkulation für SHK, Lüftung und Elektro: in Minuten statt Stunden</p>', 3800);
  await hideCard();

  // ============ 2. Anmelden ============
  await caption('Start', 'Sofort loslegen: Der Demo-Zugang startet ohne Anmeldung, mit Beispieldaten.');
  await sleep(1200);
  await click(page.getByRole('button', { name: /Demo starten/ }), 500);
  await page.waitForURL(u => !u.toString().includes('/login'));
  await page.waitForLoadState('networkidle');
  await sleep(600);

  // ============ 3. Dashboard ============
  await caption('Dashboard', 'Alles im Blick: offene Ausschreibungen, Fristen und Angebotsvolumen auf einer Seite.');
  await moveTo(700, 300);
  await sleep(3800);

  // ============ 4. Einstellungen: Ort ============
  await click(page.getByRole('link', { name: 'Einstellungen' }));
  await page.waitForLoadState('networkidle');
  await sleep(700);
  await caption('1 · Einstellungen', 'Einmal einrichten: Firmensitz eintragen, er erscheint im Angebot und ist Ausgangspunkt der Suche.');
  await sleep(800);
  await type(page.getByLabel('PLZ', { exact: true }), '12345');
  await type(page.getByLabel('Ort', { exact: true }), 'Musterstadt');
  await sleep(500);
  const saveCompany = page.getByRole('button', { name: 'Speichern' }).first();
  await click(saveCompany);
  await sleep(1800);

  // ============ 5. Einstellungen: Suchprofil (Branche + Region) ============
  await hideCaption();
  await page.evaluate(() => {
    const h = [...document.querySelectorAll('h2,h3')].find(e => e.textContent.trim() === 'Suchprofile');
    const main = document.getElementById('main');
    main.scrollTo({ top: h.getBoundingClientRect().top + main.scrollTop - 120, behavior: 'instant' });
  });
  await sleep(500);
  await caption('1 · Einstellungen', 'Ihre Branche wählen: Ein Klick übernimmt die TGA-Gewerke Heizung, Sanitär, Lüftung und Elektro.');
  await sleep(1500);
  await click(page.getByRole('button', { name: 'TGA-Gewerke übernehmen' }), 400);
  await sleep(1200);
  await caption('1 · Einstellungen', 'Dann Ihre Region und den Umkreis festlegen. So sehen Sie nur Aufträge, die zu Ihnen passen.');
  const nameField = page.getByPlaceholder('z. B. Elektro Stuttgart');
  await type(nameField, ' Bayern');
  await click(page.locator('#new-profile-nuts'));
  await sleep(500);
  const bayern = page.locator('label').filter({ has: page.locator('span', { hasText: /^DE2$/ }) }).first();
  await bayern.evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'smooth' }));
  await sleep(900);
  await click(bayern.locator('input'), 300);
  await sleep(700);
  await page.keyboard.press('Escape');
  await sleep(300);
  const radius = page.locator('form').filter({ has: page.getByRole('button', { name: 'Profil anlegen' }) }).locator('input[type=number]');
  await type(radius, '80');
  await sleep(500);
  await click(page.getByRole('button', { name: 'Profil anlegen' }));
  await sleep(900);
  await page.evaluate(() => {
    const h = [...document.querySelectorAll('h2,h3')].find(e => e.textContent.trim() === 'Suchprofile');
    const main = document.getElementById('main');
    main.scrollTo({ top: h.getBoundingClientRect().top + main.scrollTop - 200, behavior: 'smooth' });
  });
  await caption('1 · Einstellungen', 'Fertig eingerichtet: Ab jetzt sucht TechKalk anhand dieser Einstellungen selbstständig nach passenden Ausschreibungen.');
  await moveTo(500, 560);
  await sleep(3000);

  // ============ 9. Großhandelspreise ============
  await click(page.getByRole('link', { name: 'Artikelstamm' }));
  await page.waitForLoadState('networkidle');
  await sleep(600);
  await caption('2 · Ihre Preise', 'Ihre Konditionen zählen: Im Artikelstamm stehen Ihre Netto-Einkaufspreise und Montagezeiten.');
  await moveTo(1060, 300);
  await sleep(3200);
  await caption('2 · Ihre Preise', 'Großhandelspreise kommen per DATANORM, CSV oder direkt über die Schnittstelle Ihres Großhändlers.');
  await point(page.getByRole('button', { name: /DATANORM importieren/ }));
  await sleep(3400);

  // ============ 6. Ausschreibungen finden ============
  await click(page.getByRole('link', { name: 'Ausschreibungen' }));
  await page.waitForLoadState('networkidle');
  await sleep(600);
  await caption('3 · Ausschreibungen', 'Nie wieder Portale abklappern: TechKalk durchsucht die Vergabeplattformen selbstständig nach Ihren Gewerken und Ihrer Region.');
  await sleep(1500);
  await click(page.getByRole('button', { name: /Ausschreibungen suchen/ }), 400);
  await page.getByText(/neue Ausschreibungen importiert/).waitFor({ timeout: 20000 });
  await sleep(1000);
  await caption('3 · Ausschreibungen', 'Automatisch gefunden: nur Aufträge, die zu Ihrem Suchprofil passen, mit Frist, Ort und Go/No-Go-Bewertung.');
  await moveTo(560, 270);
  await sleep(3500);
  const kitaRow = page.locator('tr').filter({ hasText: 'Kita Sonnenweg' });
  await caption('3 · Ausschreibungen', 'Interessante Projekte vormerken und direkt mit der Kalkulation starten.');
  await click(kitaRow.getByRole('button').filter({ has: page.locator('svg.lucide-star') }).first()).catch(async () => {
    await click(kitaRow.locator('button[title*="nteress"], button[aria-label*="nteress"]').first());
  });
  await sleep(1300);
  await click(page.locator('tr').filter({ hasText: 'Kita Sonnenweg' }).getByRole('link', { name: /Kalkulieren/ }).first()
    .or(page.locator('tr').filter({ hasText: 'Kita Sonnenweg' }).getByRole('button', { name: /Kalkulieren/ }).first()));
  await page.waitForURL(/\/calculation\//);
  await page.waitForLoadState('networkidle');
  await sleep(1000);

  // ============ 7. LV importieren + automatische Zuordnung ============
  await caption('4 · Kalkulation', 'Leistungsverzeichnis als GAEB-Datei importieren, statt Positionen abzutippen.');
  await sleep(1200);
  const chooser = page.waitForEvent('filechooser');
  await click(page.getByRole('button', { name: 'LV importieren' }), 400);
  await (await chooser).setFiles(LV);
  await page.getByText(/LV importiert/).waitFor({ timeout: 30000 });
  await sleep(800);
  await caption('4 · Kalkulation', 'TechKalk ordnet jeder Position automatisch den passenden Artikel zu, mit Ihrem Preis und Ihrer Montagezeit.');
  await moveTo(470, 420);
  await sleep(4200);
  await caption('4 · Kalkulation', 'Sie behalten die Kontrolle: Unsichere Treffer sind markiert, Alternativen nur einen Klick entfernt.');
  const pruefen = page.locator('tr').filter({ hasText: 'Heizungsregler' }).first();
  await click(pruefen.getByText('Heizungsregler witterungsgeführt'));
  await sleep(3800);

  // ============ 8. Zuschläge ============
  await click(page.getByRole('tab', { name: 'Kalkulation' }));
  await sleep(600);
  await caption('4 · Kalkulation', 'Zuschläge und Stundensätze anpassen: Die Angebotssumme rechnet in Echtzeit mit.');
  const wg = page.getByLabel(/Wagnis/).first();
  await type(wg, '6');
  await page.keyboard.press('Tab');
  await sleep(1200);
  const margin = page.getByLabel(/Materialzuschlag/).filter({ hasNot: page.locator('[type=range]') }).last();
  await type(margin, '22');
  await page.keyboard.press('Tab');
  await sleep(1500);
  await point(page.getByText('Netto', { exact: true }).last());
  await sleep(2200);

  // ============ 10. Angebot ============
  await caption('5 · Angebot', 'Ein Klick zum Angebot: als PDF und für die Abgabe als GAEB-X84-Datei.');
  await sleep(800);
  const download = page.waitForEvent('download');
  await click(page.getByRole('button', { name: 'Angebot als PDF' }), 400);
  const dl = await download;
  const pdfPath = path.join(OUT, 'angebot.pdf');
  await dl.saveAs(pdfPath);
  execSync(`pdftoppm -r 80 -png -f 1 -l 1 ${pdfPath} ${path.join(OUT, 'angebot')}`);
  const png = fs.readdirSync(OUT).find(f => f.startsWith('angebot') && f.endsWith('.png'));
  const dataUrl = 'data:image/png;base64,' + fs.readFileSync(path.join(OUT, png)).toString('base64');
  await page.evaluate(src => {
    const img = document.getElementById('dv-pdf'); img.src = src; img.style.height = '800px';
    document.getElementById('dv-dim').classList.add('on');
    setTimeout(() => img.classList.add('on'), 50);
  }, dataUrl);
  await sleep(1000);
  await caption('5 · Angebot', 'Professionell und versandfertig: mit Ihrem Firmenkopf, allen Positionen und Fabrikaten.');
  await sleep(4200);
  await page.evaluate(() => { document.getElementById('dv-pdf').classList.remove('on'); document.getElementById('dv-dim').classList.remove('on'); });
  await sleep(600);

  // ============ 11. Angebote ============
  // leere Kalkulation, die beim Öffnen vor dem LV-Import entstanden ist, aus der Liste nehmen
  execSync(`sudo -u postgres psql -q -d techkalk -c "DELETE FROM calculations c WHERE NOT EXISTS (SELECT 1 FROM calculation_items i WHERE i.calculation_id = c.id)"`);
  await click(page.getByRole('link', { name: 'Angebote' }));
  await page.waitForLoadState('networkidle');
  await sleep(600);
  await caption('6 · Nachverfolgen', 'Bis zum Zuschlag nachverfolgen und aus jeder Vergabe lernen.');
  await moveTo(700, 330);
  await sleep(4000);
  await hideCaption();

  // ============ 12. Abschluss ============
  await card('<div class="logo"><span>TK</span>TechKalk</div><h1>Mehr Angebote in weniger Zeit</h1><p>Jetzt die Demo starten oder einen Termin vereinbaren</p>', 4200);

  if (CUES.length && !CUES[CUES.length - 1].end) CUES[CUES.length - 1].end = Date.now() - T0;
  fs.writeFileSync(path.join(OUT, 'cues.json'), JSON.stringify(CUES, null, 1));
  const video = page.video();
  await context.close();
  await browser.close();
  const raw = await video.path();
  fs.renameSync(raw, path.join(OUT, 'raw.webm'));
  console.log('Video:', path.join(OUT, 'raw.webm'));
})().catch(async e => { console.error(e); if (PAGE) { await PAGE.screenshot({ path: path.join(OUT, 'error.png') }); console.log(PAGE.url()); } process.exit(1); });
