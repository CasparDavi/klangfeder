// Bild „Man sieht die KI arbeiten“ (1.1, Jörg 21.12.2026: „natürlich muss es vollständig sein“): ein echter KI-Lauf der
// Übersetzung, festgehalten, während die Feder im Logo leuchtet, oben Auftrag und Laufzeit stehen und die Zeilen orange einlaufen.
//
//   URL=http://127.0.0.1:8792/ SPR=de TEXT=<texte>/erlkoenig.txt node werkzeug/aufnahme/ki-arbeit.mjs
//
// Ergebnis: docs/img/kiarbeit-<sprache>.webp, mit der Fensterleiste „KlangFeder“ (Regel „Kein Bild ohne Namen“).
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { starte, warte, DIR } from './cdp.mjs';

const SPR = process.env.SPR || 'de', TEXT = fs.readFileSync(process.env.TEXT, 'utf8');
const TITEL = { de: 'Erlkönig', en: 'The Erlking', ru: 'Лесной царь' }[SPR], ZIEL = process.env.ZIEL || { de: 'en', en: 'de', ru: 'de' }[SPR];
const ART = process.env.ART || 'woertlich';
const IMG = new URL('../../docs/img/', import.meta.url).pathname, W = 1440, H = 1000, DPR = 2, J = JSON.stringify;
const K = await starte({ w: W, h: H, mobile: false, touch: false, coarse: false });
await K.sende('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: DPR, mobile: false });
const ev = K.ev;

await ev(`spracheSetzen(${J(SPR)}); await new Promise(r => setTimeout(r, 1500)); $('neuKnopf').click(); await new Promise(r => setTimeout(r, 1200));
  const f = document.querySelector('#frage button.haupt'); if (f && f.getClientRects().length) f.click(); await new Promise(r => setTimeout(r, 800));
  text.value = ${J(TEXT)}; text.dispatchEvent(new Event('input', { bubbles: true }));
  const h = $('songtitel'); h.textContent = ${J(TITEL)}; h.dispatchEvent(new Event('input', { bubbles: true }));
  if ($('kiDrawer').dataset.zu !== '1') $('kdAuf').click(); document.querySelectorAll('[id^=sec].offen > .sechd').forEach(x => x.click()); return 1`);
await warte(4000);
await ev(`document.querySelector('#ansicht [data-ansicht="ueb"]').click(); return 1`); await warte(2000);
await ev(`try { spannSetzen(SPANN.vor || '', ''); } catch {} await new Promise(r => setTimeout(r, 800)); return 1`);   // frühere Übersetzungen im Abspann weg, sonst läuft keine KI
await ev(`ueSpracheSetzen(${J(ZIEL)}); UE.art = ${J(ART)}; ueBlockSchreiben(${J(ZIEL)}, ueOriginal().map(() => ''), ${J(ART)}, ''); ueStandZeigen(); ueZeichnen(); await new Promise(r => setTimeout(r, 800)); $('ueKi').click(); return ueStand(${J(ZIEL)}, ${J(ART)}).n`);

// warten, bis die KI läuft und schon einige Zeilen stehen, aber noch nicht fertig ist
let stand;
for (let i = 0; i < 400; i++) { await warte(500);
  stand = await ev(`const z = ueStand(${J(ZIEL)}, ${J(ART)}); const n = z.n;
    return [document.body.classList.contains('kilaeuft'), n, !!z.fertig, ($('kiLaeuft')?.textContent || '').trim()]`);
  if (i % 10 === 0) console.log('KI', stand);
  if (stand[0] && stand[1] >= 6) break; }   // die Übersetzung kommt in einem Stück; danach läuft die Rückübersetzung, und die neuen Zeilen stehen noch orange
await warte(+(process.env.NACH || 1600));   // die Umblende der neuen Zeilen abwarten; die Rückübersetzung läuft da noch
const s = await K.sende('Page.captureScreenshot', { format: 'png', fromSurface: true });
const voll = `${DIR}/voll.png`; fs.writeFileSync(voll, Buffer.from(s.result.data, 'base64'));
console.log('aufgenommen bei', stand);

// Ausschnitt 1136/640 der Seite (obere 1440 × 811 Punkte), darüber die Fensterleiste
const hoehe = Math.round(W * 640 / 1136), ziel = `${IMG}kiarbeit-${SPR}.webp`, b = W * DPR, lh = Math.round(22 * 1440 / 1136 * DPR);
const r = Math.round(lh * 0.17), y = Math.round(lh / 2), x0 = Math.round(lh * 0.62), dx = Math.round(lh * 0.62);
execFileSync('magick', [voll, '-crop', `${b}x${hoehe * DPR - lh}+0+0`, '+repage', `${DIR}/schnitt.png`]);
execFileSync('magick', ['-size', `${b}x${lh}`, 'xc:#232326',
  '-fill', '#ff5f57', '-draw', `circle ${x0},${y} ${x0 + r},${y}`, '-fill', '#febc2e', '-draw', `circle ${x0 + dx},${y} ${x0 + dx + r},${y}`,
  '-fill', '#28c840', '-draw', `circle ${x0 + 2 * dx},${y} ${x0 + 2 * dx + r},${y}`,
  '-fill', '#d8d8dc', '-font', 'Helvetica', '-pointsize', String(Math.round(lh * 0.5)), '-gravity', 'center', '-annotate', '+0+0', 'KlangFeder', `${DIR}/leiste.png`]);
execFileSync('magick', [`${DIR}/leiste.png`, `${DIR}/schnitt.png`, '-append', '-quality', '82', ziel]);
console.log('→', ziel);
await K.ende();
process.exit(0);
