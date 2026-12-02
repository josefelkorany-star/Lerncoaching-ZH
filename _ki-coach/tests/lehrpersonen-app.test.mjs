// Freigabe vom 29.11.2026: Lehrpersonen-Modus (allgemeiner Claude-Assistent) und installierbare App.
// Ausschliesslich erfundene Daten; Google- und Claude-Dienste sind im Harness nachgebildet.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {createBackend} from './working-backend-harness.mjs';
import {harness,workingHtml} from './working-ui-harness.mjs';

const root = new URL('../../', import.meta.url);
const teacherChat = (e, patch = {}) => e.chat({ code: e.teacher, fach: 'Allgemein', ...patch });
const pngSize = bytes => [bytes.readUInt32BE(16), bytes.readUInt32BE(20)];

test('Teacher codes get the general KI assistant without coaching rules, provider name or the student add-on', () => {
  const e = createBackend();
  e.settings({ zusatz: 'Erfundene Zusatzanweisung für Kinder' });
  assert.equal(teacherChat(e, { nachrichten: [{ rolle: 'user', text: 'Schreib ein kurzes Gedicht über den Herbst.' }] }).ok, true);
  const body = e.requests[0].body;
  assert.match(body.system, /Du bist der KI-Assistent von Lerncoaching ZH/);
  assert.match(body.system, /Nenne keinen KI-Anbieter/);
  assert.doesNotMatch(body.system, /Claude|Anthropic/);
  assert.match(body.system, /kein Lerncoach/);
  assert.match(body.system, /Heute ist der \d\d\.\d\d\.\d{4}\./);
  assert.match(body.system, /keinen Internetzugang/);
  assert.doesNotMatch(body.system, /zuerst einen Tipp|Hilfe zur Selbsthilfe|Erfundene Zusatzanweisung/);
  assert.equal(body.model, 'claude-sonnet-5-5');
  assert.equal(body.max_tokens, 2000);
});

test('Up-front thinking is switched off where the model allows it, so thinking cannot use up max_tokens', () => {
  const e = createBackend();
  assert.equal(e.chat().ok, true);
  assert.deepEqual(e.requests[0].body.thinking, { type: 'between_tools' });
  e.advance();
  assert.equal(teacherChat(e).ok, true);
  assert.deepEqual(e.requests[1].body.thinking, { type: 'between_tools' });
  assert.equal(e.countRequests[0].body.thinking, undefined);
  const h = createBackend();
  h.settings({ modellS: 'claude-haiku-5-5' });
  assert.equal(h.chat().ok, true);
  assert.deepEqual(h.requests[0].body.thinking, { type: 'disabled' });
  const o = createBackend();
  o.settings({ modellS: 'claude-opus-5-5' });
  assert.equal(o.chat().ok, true);
  assert.equal(o.requests[0].body.thinking, undefined);
});

test('Student codes keep the unchanged coach including the add-on instruction', () => {
  const e = createBackend();
  e.settings({ zusatz: 'Erfundene Zusatzanweisung für Kinder' });
  assert.equal(e.chat().ok, true);
  const body = e.requests[0].body;
  assert.match(body.system, /KI-Lerncoach/);
  assert.match(body.system, /zuerst einen Tipp/);
  assert.match(body.system, /Erfundene Zusatzanweisung für Kinder/);
  assert.equal(body.max_tokens, 900);
});

test('Teachers may send long texts; students keep the original 6000-character limit', () => {
  const lang = 'Erfundener Text. '.repeat(1200); // etwa 20'000 Zeichen
  const e = createBackend();
  assert.equal(teacherChat(e, { nachrichten: [{ rolle: 'user', text: lang }] }).ok, true);
  assert.equal(e.requests[0].body.messages[0].content, lang.trim());
  const s = createBackend();
  assert.equal(s.chat({ nachrichten: [{ rolle: 'user', text: lang }] }).ok, true);
  assert.equal(s.requests[0].body.messages[0].content.length, 6000);
});

test('Teacher chat contents are not stored by default and never auto-flagged; students stay protected', () => {
  const e = createBackend();
  assert.equal(teacherChat(e, { nachrichten: [{ rolle: 'user', text: 'Wie spreche ich Mobbing in einer Klasse an?' }] }).ok, true);
  let row = e.sheets.get('Protokoll').rows.at(-1);
  assert.equal(row[2], 'Lehrperson');
  assert.equal(row[9], '');
  assert.equal(row[10], '(nicht gespeichert)');
  assert.equal(row[11], '(nicht gespeichert)');
  assert.equal(e.mail.length, 0);
  e.settings({ speichernLp: 'Ja' });
  e.advance();
  assert.equal(teacherChat(e, { nachrichten: [{ rolle: 'user', text: 'Erfundene gespeicherte Lehrpersonenfrage' }] }).ok, true);
  row = e.sheets.get('Protokoll').rows.at(-1);
  assert.equal(row[10], 'Erfundene gespeicherte Lehrpersonenfrage');

  const s = createBackend();
  assert.equal(s.chat({ nachrichten: [{ rolle: 'user', text: 'Ich werde in der Schule gemobbt.' }] }).ok, true);
  const srow = s.sheets.get('Protokoll').rows.at(-1);
  assert.equal(srow[9], 'JA');
  assert.equal(srow[10], 'Ich werde in der Schule gemobbt.');
  assert.ok(s.sheets.get('Meldungen').rows.length >= 2);
});

test('Teacher view shows the neutral KI mode, general examples and «Allgemein» as default topic; student view unchanged', async () => {
  const h = harness();
  await h.login('DEMO-LP');
  assert.equal(h.document.getElementById('modus-pill').textContent, 'KI');
  assert.equal(h.coach.aktuellerChat().fach, 'Allgemein');
  assert.match(h.document.getElementById('verlauf-in').textContent, /Frag mich alles/);
  assert.match(h.document.getElementById('verlauf-in').textContent, /Text überarbeiten/);
  assert.match(h.document.getElementById('composer-note').textContent, /Du schreibst mit einer KI/);
  assert.doesNotMatch(h.document.body.textContent, /Claude|Anthropic/);
  await h.send('Nur erfundene Testfrage');
  assert.equal(h.document.querySelector('.msg-ai .msg-label').textContent, 'KI');
  assert.doesNotMatch(h.document.getElementById('verlauf-in').textContent, /Claude|Anthropic/);
  h.coach.abmelden(false);
  assert.equal(h.document.getElementById('modus-pill').textContent, 'KI-Coach');
  await h.login('DEMO');
  assert.equal(h.document.getElementById('modus-pill').textContent, 'KI-Coach');
  assert.match(h.document.getElementById('verlauf-in').textContent, /Wähl zuerst dein Fach/);
  assert.match(h.document.getElementById('composer-note').textContent, /prüfe Wichtiges mit deiner Lehrperson/);
});

test('Answers render Markdown tables while keeping all text escaped', () => {
  const h = harness();
  const html = h.coach.md('Vorher\n\n| Fach | Note |\n|---|:---:|\n| Mathe | **5.5** |\n| <b>x</b> | 4 |\n\nNachher');
  assert.match(html, /<div class="tabelle"><table><thead><tr><th>Fach<\/th><th>Note<\/th><\/tr><\/thead>/);
  assert.match(html, /<td>Mathe<\/td><td><strong>5.5<\/strong><\/td>/);
  assert.ok(!html.includes('<b>x</b>'));
  assert.ok(html.includes('&lt;b&gt;x&lt;/b&gt;'));
  assert.match(html, /<p>Vorher<\/p>/);
  assert.match(html, /<p>Nachher<\/p>$/);
  assert.equal(h.coach.md('a | b'), '<p>a | b</p>');
});

test('Install link opens the instructions, or the browser prompt when one is offered', async () => {
  const h = harness();
  const knopf = h.document.querySelector('[data-app]');
  assert.equal(knopf.hidden, false);
  h.event(knopf, 'click');
  assert.equal(h.document.getElementById('m-app').hidden, false);
  h.coach.schliesse(h.document.getElementById('m-app'));
  let angeboten = 0;
  h.windowEvent('beforeinstallprompt', { preventDefault() {}, prompt() { angeboten++; }, userChoice: Promise.resolve({ outcome: 'dismissed' }) });
  h.event(knopf, 'click');
  assert.equal(angeboten, 1);
  assert.equal(h.document.getElementById('m-app').hidden, true);
});

test('Served coach files never name the AI provider or a model', async () => {
  for (const datei of ['coach.html', 'coach-sw.js', 'coach.webmanifest']) {
    const text = await fs.readFile(new URL(datei, root), 'utf8');
    assert.doesNotMatch(text, /claude|anthropic|sonnet|haiku|opus/i, datei);
  }
});

test('Installable app: manifest, icons and links are complete; the worker never handles server or POST requests', async () => {
  const manifest = JSON.parse(await fs.readFile(new URL('coach.webmanifest', root), 'utf8'));
  assert.equal(manifest.start_url, '/coach.html');
  assert.equal(manifest.scope, '/coach.html');
  assert.equal(manifest.display, 'standalone');
  assert.ok(manifest.name && manifest.short_name);
  const gesucht = { '192x192|any': false, '512x512|any': false, '512x512|maskable': false };
  for (const icon of manifest.icons) {
    const [w, h] = pngSize(await fs.readFile(new URL(icon.src, root)));
    assert.equal(`${w}x${h}`, icon.sizes, icon.src);
    gesucht[`${icon.sizes}|${icon.purpose}`] = true;
  }
  assert.deepEqual(Object.values(gesucht), [true, true, true]);
  assert.deepEqual(pngSize(await fs.readFile(new URL('assets/app/icon-180.png', root))), [180, 180]);
  assert.match(workingHtml, /<link rel="manifest" href="coach.webmanifest">/);
  assert.match(workingHtml, /<link rel="apple-touch-icon" href="assets\/app\/icon-180.png">/);
  const sw = await fs.readFile(new URL('coach-sw.js', root), 'utf8');
  assert.match(sw, /if \(anfrage\.method !== 'GET'\) return;/);
  assert.match(sw, /if \(new URL\(anfrage\.url\)\.origin !== self\.location\.origin\) return;/);
  for (const datei of sw.match(/var DATEIEN = \[([\s\S]*?)\]/)[1].match(/'[^']+'/g).map(x => x.slice(1, -1))) {
    await fs.access(new URL(datei, root));
  }
});
