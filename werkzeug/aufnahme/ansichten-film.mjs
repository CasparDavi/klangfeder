// Film „Ein Text, vier Ansichten“ für die Fahrt im Abschnitt Ansichten (Jörg, 20.12.2026: „animierte Snippets, die man mit dem
// Mausrad weiterdreht“ · „das kann ruhig so ein Film sein“ · „eines der wenigen dynamischen UIs, die das ganze ziemlich unaufgeregt machen“).
// Zeigt die echten Übergänge Entwurf → Arbeitsblatt → Übersetzung → Wortwolke. Die Animationen laufen bei der Aufnahme auf ¼ der
// Geschwindigkeit (CDP Animation.setPlaybackRate) und werden danach ×4 gerechnet: 50 Bilder/s statt der rund 12, die headless Chrome
// sonst liefert. Je Sprache das Lied der übrigen Bilder (Erlkönig von Caspar_D, Bowring, Schukowski) mit einer Übersetzung der KI.
//
//   URL=http://127.0.0.1:8792/ SPR=de TEXT=<texte>/erlkoenig.txt node werkzeug/aufnahme/ansichten-film.mjs
//
// Ergebnis in docs/img/: ansichten-<sprache>.mp4 (Leiste „KlangFeder“ oben, alle 6 Bilder ein Schlüsselbild, damit das Spulen nicht stockt)
// und ansicht-<entwurf|blatt|uebersetzung|wolke>-<sprache>.webp (Standbilder für „Bewegung reduzieren“ und das Plus-Fenster).
// Am Ende druckt es die Zeilen für film.stufen und film.ende in docs/inhalt.js.
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { starte, warte, DIR } from './cdp.mjs';

const SPR = process.env.SPR || 'de', TEXT = fs.readFileSync(process.env.TEXT, 'utf8');
// Das Lied ist in allen drei Filmen dasselbe deutsche Lied mit echtem Chorus – „Licht“ (Jörg, 20.12.2026: der Erlkönig hat keinen Chorus,
// „nimm Licht“). Die Seite spricht die Sprache des Films; übersetzt wird ins Englische, auf der russischen Seite ins Russische.
const TITEL = process.env.TITEL || 'Licht', ZIEL = { de: 'en', en: 'en', ru: 'ru' }[SPR];
const IMG = new URL('../../docs/img/', import.meta.url).pathname, W = 1600, H = 1000, BREIT = 1440, RATE = 0.25;
const J = JSON.stringify;
const K = await starte({ w: W, h: H, mobile: false, touch: false, coarse: false });
await K.sende('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false });
const ev = K.ev;

// 1. Lied hinein, in der Sprache der Seite
await ev(`spracheSetzen(${J(SPR)}); await new Promise(r => setTimeout(r, 1500)); $('neuKnopf').click(); await new Promise(r => setTimeout(r, 1200));
  const f = document.querySelector('#frage button.haupt'); if (f && f.getClientRects().length) f.click(); await new Promise(r => setTimeout(r, 800));
  text.value = ${J(TEXT)}; text.dispatchEvent(new Event('input', { bubbles: true }));
  const h = $('songtitel'); h.textContent = ${J(TITEL)}; h.dispatchEvent(new Event('input', { bubbles: true })); return 1`);
await warte(4000);

// 2. Übersetzung der KI (inhaltlich), samt Rückübersetzung
await ev(`document.querySelector('#ansicht [data-ansicht="ueb"]').click(); return 1`); await warte(2000);
await ev(`ueSpracheSetzen(${J(ZIEL)}); UE.art = 'woertlich'; ueStandZeigen(); ueZeichnen(); $('ueKi').click(); return 1`);
for (let i = 0; i < 240; i++) { await warte(2500);
  const s = await ev(`return [document.body.classList.contains('kilaeuft'), ueStand(${J(ZIEL)}, 'woertlich').fertig, ueRueck(${J(ZIEL)}, 'woertlich').filter(Boolean).length]`);
  if (i % 8 === 0) console.log('KI', s); if (!s[0] && s[1] && s[2] > 5) break; }
await warte(3000);

// 3. Aufräumen und an den Anfang: Entwurf, KI-Bereich zu, alle Schritte zu
await ev(`if ($('kiDrawer').dataset.zu !== '1') $('kdAuf').click(); document.querySelectorAll('[id^=sec].offen > .sechd').forEach(x => x.click());
  document.querySelector('#ansicht [data-ansicht="entwurf"]').click(); return 1`);
await warte(4000);

// Die Werkbank zeigt Reime auf ein Wort des Lieds, statt leer zu stehen (Jörg, 20.12.2026: „Befülle einfach die werkbank mit einem Reimwort“).
// Der Film bleibt in voller Breite – die Wortwolke braucht sie.
const WORT = process.env.WORT || 'Wacht';
console.log('Werkbank', await ev(`document.querySelector('#ansicht [data-ansicht="ein"]').click(); await new Promise(r => setTimeout(r, 1500));
  const t = $('text'), p = t.value.indexOf(${J(WORT)}); if (p < 0) return 'nicht im Text';
  t.setSelectionRange(p + 1, p + 1); await wahlNachMarkierung(p + 1, p + 1); await new Promise(r => setTimeout(r, 6000));
  document.querySelector('#ansicht [data-ansicht="entwurf"]').click(); await new Promise(r => setTimeout(r, 3000));
  return $('wbInhalt').hidden ? 'ZU' : $('wbInhalt').textContent.trim().slice(0, 60)`));
// Der Masterchorus ist verschiebbar; vor der Aufnahme dorthin, wo er nichts verdeckt: rechts im Entwurf, unter dem Titel (Jörg, 20.12.2026)
console.log('Masterchorus', await ev(`const m = $('ewMaster'); if (m.hidden) return 'kein Masterchorus';
  const r = $('entwurf').getBoundingClientRect(), t = document.querySelector('#entwurf .ew-titel').getBoundingClientRect(), g = m.getBoundingClientRect();
  EW.mpos = { x: Math.round(r.right - g.width - 16), y: Math.round(t.bottom + 12) }; ewMasterLage(); await new Promise(r => setTimeout(r, 800));
  const n = m.getBoundingClientRect(); return [Math.round(n.left), Math.round(n.top), Math.round(n.width), Math.round(n.height), 'Titel bis', Math.round(t.right)].join(' ')`));
// 4. Aufnahme: Bilder mit Zeitstempel (Sekunden der Seite), Klickzeiten in derselben Uhr
const bilder = [], klicks = [];
K.horcher['Page.screencastFrame'] = p => { bilder.push({ t: p.metadata.timestamp, d: p.data }); K.sende('Page.screencastFrameAck', { sessionId: p.sessionId }); };
await K.sende('Animation.enable'); await K.sende('Animation.setPlaybackRate', { playbackRate: RATE });
await K.sende('Page.startScreencast', { format: 'jpeg', quality: 90, everyNthFrame: 1 }); await warte(1500);
for (const [a, ms] of [['ein', 9000], ['ueb', 9000], ['wolke', 16000]]) {
  const t = await ev(`return Date.now() / 1000`); klicks.push(t);
  await ev(`document.querySelector('#ansicht [data-ansicht="${a}"]').click(); return 1`); await warte(ms); }
await K.sende('Page.stopScreencast'); await K.sende('Animation.setPlaybackRate', { playbackRate: 1 }); await warte(500);
if (bilder.length < 100) throw new Error('zu wenige Bilder: ' + bilder.length);

// 5. Film bauen: Bilder → Video (×4 schneller), Leiste darüber
const T0 = bilder[0].t, D = fs.mkdtempSync(DIR + '/film-');
bilder.forEach((b, i) => fs.writeFileSync(`${D}/${String(i).padStart(5, '0')}.jpg`, Buffer.from(b.d, 'base64')));
fs.writeFileSync(`${D}/liste.txt`, bilder.map((b, i) => `file '${D}/${String(i).padStart(5, '0')}.jpg'\nduration ${Math.max(0.001, (bilder[i + 1] ? bilder[i + 1].t : b.t + 0.5) - b.t).toFixed(4)}`).join('\n') + `\nfile '${D}/${String(bilder.length - 1).padStart(5, '0')}.jpg'\n`);
const FB = BREIT, lh = Math.round(FB * 22 / 344), r = Math.round(lh * 17 / 100), y = Math.round(lh / 2), x0 = Math.round(lh * 62 / 100);   // wie leiste.sh
execFileSync('magick', ['-size', `${FB}x${lh}`, 'xc:#232326', '-fill', '#ff5f57', '-draw', `circle ${x0},${y} ${x0 + r},${y}`, '-fill', '#febc2e', '-draw', `circle ${2 * x0},${y} ${2 * x0 + r},${y}`,
  '-fill', '#28c840', '-draw', `circle ${3 * x0},${y} ${3 * x0 + r},${y}`, '-fill', '#d6d6da', '-font', '/System/Library/Fonts/SFNS.ttf', '-pointsize', String(Math.round(lh * 46 / 100)), '-gravity', 'center', '-annotate', '+0+0', 'KlangFeder', `${D}/leiste.png`]);
const ende = (bilder[bilder.length - 1].t - T0) * RATE, film = `${IMG}ansichten-${SPR}.mp4`;
execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', `${D}/liste.txt`, '-i', `${D}/leiste.png`, '-filter_complex',
  `[0]setpts=${RATE}*PTS,fps=50,scale=${FB}:-2[v];[1][v]vstack,format=yuv420p,setsar=1`, '-c:v', 'libx264', '-g', '6', '-crf', '27', '-preset', 'slow', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-movflags', '+faststart', film]);
// Stufen: eine Ansicht gilt ab der Mitte ihres Übergangs (Klick + 0,3 s Seitenzeit = Übergang 0,6 s bei voller Geschwindigkeit … ×¼)
const stufen = [0, ...klicks.map(k => Math.max(0, (k - T0) * RATE + 0.3))].map(x => Math.round(x * 100) / 100);
const mitten = stufen.map((s, i) => (i + 1 < stufen.length ? (s + stufen[i + 1]) / 2 : ende - 0.3));
// Standbilder nur auf Wunsch (Jörg, 20.12.2026: die Standbilder der Kachel bleiben beim Erlkönig)
if (process.env.STANDBILDER) ['entwurf', 'blatt', 'uebersetzung', 'wolke'].forEach((n, i) => {
  execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-ss', String(Math.max(0, mitten[i])), '-i', film, '-frames:v', '1', `${D}/s.png`]);
  execFileSync('magick', [`${D}/s.png`, '-quality', '82', `${IMG}ansicht-${n}-${SPR}.webp`]); });
const groesse = (fs.statSync(film).size / 1e6).toFixed(1);
console.log(`${film}: ${bilder.length} Bilder, ${ende.toFixed(2)} s, ${groesse} MB`);
console.log(`inhalt.js: stufen.${SPR} = [${stufen.join(', ')}], ende.${SPR} = ${(ende - 0.2).toFixed(2)}, seite = ${FB}/${Math.round(FB * H / W) + lh}`);
if (K.fehler.length) console.log('Fehler in der Seite:', K.fehler.slice(0, 5));
await K.ende();
