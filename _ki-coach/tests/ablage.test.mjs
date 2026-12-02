// Freigabe vom 02.12.2026: Projekte, dauerhafte Chats, Fotos und PDFs in der Drive-Ablage; Verbrauch in Prozent.
// Ausschliesslich erfundene Daten; Google Drive, Sheets und Claude sind im Harness nachgebildet.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createBackend} from './working-backend-harness.mjs';
import {harness, storage} from './working-ui-harness.mjs';

const foto = Buffer.from('synthetisches Foto').toString('base64');
const pdf = Buffer.from('%PDF-1.7\nsynthetic').toString('base64');
const chat = (id, patch = {}) => ({ id, projekt: '', fach: 'Mathematik', titel: 'Erfundener Chat', erstellt: 1, geaendert: 2,
  nachrichten: [{ rolle: 'user', text: 'Erfundene Frage', zeit: 1, anfrageId: 'a1' }, { rolle: 'assistant', text: 'Erfundene Antwort', zeit: 2 }], ...patch });

test('Login announces the storage; projects, chats and photos are stored per person and survive reloading', () => {
  const e = createBackend();
  const p = body => e.post({ code: e.student, ...body });
  assert.equal(e.post({ aktion: 'login', code: e.student }).ablage, true);
  assert.deepEqual(p({ aktion: 'ablage_laden' }), { ok: true, projekte: [], chats: [] });
  const pr = p({ aktion: 'projekt_speichern', projekt: { id: 'proj01', name: '  Prüfung   Brüche ' } });
  assert.deepEqual(pr.projekte.map(x => x.name), ['Prüfung Brüche']);
  const datei = p({ aktion: 'datei_speichern', chatId: 'chat01', typ: 'image/jpeg', daten: foto, name: 'Aufgabe.jpg' });
  assert.equal(datei.ok, true);
  const gespeichert = p({ aktion: 'chat_speichern', chat: chat('chat01', { projekt: 'proj01', nachrichten: [
    { rolle: 'user', text: 'Erfundene Frage', zeit: 1, anfrageId: 'a1', bild: true, bildAnzahl: 1, dateien: [{ id: datei.id }], vorschauen: ['data:image/jpeg;base64,' + foto] },
    { rolle: 'assistant', text: 'Erfundene Antwort', zeit: 2 }] }) });
  assert.equal(gespeichert.ok, true);
  const liste = p({ aktion: 'ablage_laden' });
  assert.deepEqual(liste.chats.map(c => [c.id, c.projekt, c.titel]), [['chat01', 'proj01', 'Erfundener Chat']]);
  const geladen = p({ aktion: 'chat_laden', chatId: 'chat01' }).chat;
  assert.equal(geladen.nachrichten[0].dateien[0].name, 'Aufgabe.jpg');
  assert.equal(geladen.nachrichten[0].vorschauen.length, 1);
  assert.equal(p({ aktion: 'datei_laden', dateiId: datei.id }).daten, foto);
  // One root folder, one person folder named after the person, nothing in other folders.
  const ordner = [...e.drive.folders.values()];
  assert.equal(ordner.filter(o => !o.parent).length, 1);
  assert.match(ordner.find(o => o.parent).name, /^Testkind Birke \(Schüler\)/);
});

test('A person can never read, save into or delete another person\'s chats and files', () => {
  const e = createBackend();
  const kind = body => e.post({ code: e.student, ...body });
  const lp = body => e.post({ code: e.teacher, ...body });
  const datei = kind({ aktion: 'datei_speichern', chatId: 'chat01', typ: 'application/pdf', daten: pdf, name: 'Blatt.pdf' });
  kind({ aktion: 'chat_speichern', chat: chat('chat01') });
  assert.equal(lp({ aktion: 'chat_laden', chatId: 'chat01' }).fehler, 'ABLAGE_FEHLT');
  assert.equal(lp({ aktion: 'datei_laden', dateiId: datei.id }).fehler, 'ABLAGE_FEHLT');
  assert.equal(lp({ aktion: 'chat_speichern', chat: chat('chat09', { nachrichten: [{ rolle: 'user', text: 'x', dateien: [{ id: datei.id }] }] }) }).fehler, 'ABLAGE_DATEI');
  assert.equal(lp({ aktion: 'chat_loeschen', chatId: 'chat01' }).ok, true);
  assert.equal(kind({ aktion: 'chat_laden', chatId: 'chat01' }).ok, true);
  assert.equal(e.post({ aktion: 'ablage_laden', code: 'LC-ZZZZ-ZZZZ' }).fehler, 'CODE');
  e.sheets.get('Zugänge').rows.find(r => r[3] === e.student)[4] = false;
  assert.equal(kind({ aktion: 'chat_laden', chatId: 'chat01' }).fehler, 'CODE');
});

test('Deleting a chat or a project moves its chats and files to the Drive trash', () => {
  const e = createBackend();
  const p = body => e.post({ code: e.teacher, ...body });
  p({ aktion: 'projekt_speichern', projekt: { id: 'proj01', name: 'Samstag' } });
  const d1 = p({ aktion: 'datei_speichern', chatId: 'chat01', typ: 'image/jpeg', daten: foto });
  p({ aktion: 'chat_speichern', chat: chat('chat01', { projekt: 'proj01', nachrichten: [{ rolle: 'user', text: 'x', dateien: [{ id: d1.id }] }] }) });
  p({ aktion: 'chat_speichern', chat: chat('chat02') });
  assert.equal(p({ aktion: 'chat_loeschen', chatId: 'chat02' }).ok, true);
  assert.deepEqual(p({ aktion: 'ablage_laden' }).chats.map(c => c.id), ['chat01']);
  assert.deepEqual(p({ aktion: 'projekt_loeschen', projektId: 'proj01' }).projekte, []);
  assert.deepEqual(p({ aktion: 'ablage_laden' }).chats, []);
  assert.equal(e.drive.files.get(d1.id).trashed, true);
  assert.equal([...e.drive.files.values()].filter(f => /^chat-/.test(f.name) && !f.trashed).length, 0);
});

test('Storage rejects invalid ids, files and oversized chats; teachers may store longer texts', () => {
  const e = createBackend();
  const kind = body => e.post({ code: e.student, ...body });
  assert.equal(kind({ aktion: 'chat_speichern', chat: chat('../x') }).fehler, 'ABLAGE_ID');
  assert.equal(kind({ aktion: 'datei_speichern', chatId: 'chat01', typ: 'text/html', daten: foto }).fehler, 'ANHANG');
  assert.equal(kind({ aktion: 'chat_speichern', chat: chat('chat01', { nachrichten: [{ rolle: 'system', text: 'x' }] }) }).fehler, 'ABLAGE_FORMAT');
  assert.equal(kind({ aktion: 'chat_speichern', chat: chat('chat01', { nachrichten: [{ rolle: 'user', text: 'x', vorschauen: ['javascript:alert(1)'] }] }) }).fehler, 'ABLAGE_FORMAT');
  const lang = 'Erfundener Text. '.repeat(5000);
  assert.equal(kind({ aktion: 'chat_speichern', chat: chat('chat01', { nachrichten: [{ rolle: 'user', text: lang }] }) }).fehler, 'ABLAGE_GROSS');
  assert.equal(e.post({ code: e.teacher, aktion: 'chat_speichern', chat: chat('chat01', { nachrichten: [{ rolle: 'user', text: lang }] }) }).ok, true);
  assert.equal(kind({ aktion: 'chat_speichern', chat: chat('chat01', { projekt: 'gibtsnicht' }) }).projekt, '');
});

// The page talks to the real backend code through a synthetic fetch.
function verbunden(e, local = storage()) {
  return harness({ local, apiUrl: 'https://script.example.invalid/exec', fetch: async (_url, options) => {
    e.advance(5000);
    const text = JSON.stringify(e.post(JSON.parse(options.body)));
    return { text: async () => text };
  } });
}

test('Chats asked on one device appear with their photos on another device; usage is shown only in percent', async () => {
  const e = createBackend();
  const a = verbunden(e);
  await a.login(e.student);
  assert.equal(a.document.getElementById('projekt-leiste').hidden, false);
  assert.match(a.document.getElementById('meter-text').textContent, /^Monat: \d+ % gebraucht/);
  assert.doesNotMatch(a.document.getElementById('meter').textContent, /USD/);
  a.coach.S.anhaenge = [{ typ: 'image/jpeg', daten: foto, vorschau: 'data:image/jpeg;base64,' + foto }];
  await a.send('Erfundene Frage mit Foto');
  await a.flush();
  const liste = e.post({ aktion: 'ablage_laden', code: e.student });
  assert.equal(liste.chats.length, 1);
  const gespeichert = e.post({ aktion: 'chat_laden', code: e.student, chatId: liste.chats[0].id }).chat;
  assert.equal(gespeichert.nachrichten.length, 2);
  assert.equal(gespeichert.nachrichten[0].dateien.length, 1);
  assert.ok(!JSON.stringify([...a.local.values.values()]).includes(foto), 'photo bytes never in browser storage');

  const b = verbunden(e); // anderes Gerät, leerer Browserspeicher
  await b.login(e.student);
  await b.flush();
  assert.equal(b.coach.S.chats.length, 1);
  b.coach.oeffneChat(b.coach.S.chats[0].id);
  await b.flush();
  const html = b.document.getElementById('verlauf-in').innerHTML;
  assert.match(html, /Erfundene Frage mit Foto/);
  assert.match(html, /data-datei="file-/);
  assert.equal(b.document.getElementById('anhang-kontext').hidden, false, 'last attachment restored for follow-ups');
});

test('Older device-only chats are moved into the storage once; projects group chats', async () => {
  const e = createBackend();
  const alt = verbunden(e);
  await alt.login(e.teacher);
  await alt.send('Erfundene alte Frage');
  // Simulate a chat that so far existed only on the device.
  const key = alt.coach.chatKey();
  const lokal = JSON.parse(alt.local.getItem(key));
  lokal.push({ id: 'nurlokal1', fach: 'Allgemein', titel: 'Nur auf dem Gerät', erstellt: 5, geaendert: 5, nachrichten: [{ rolle: 'user', text: 'Alte Frage', zeit: 5 }] });
  const local = storage({ [key]: JSON.stringify(lokal) });
  const g = verbunden(e, local);
  await g.login(e.teacher);
  await g.flush();
  const ids = e.post({ aktion: 'ablage_laden', code: e.teacher }).chats.map(c => c.id);
  assert.ok(ids.includes('nurlokal1'));
  // Create a project in the dialog; the new chat lands in it.
  g.coach.oeffne('m-projekt');
  g.document.getElementById('projekt-name').value = 'Vorbereitung Samstag';
  g.event(g.document.getElementById('btn-projekt-ok'), 'click');
  await g.flush();
  assert.equal(g.coach.S.projekte.length, 1);
  assert.equal(g.coach.S.projekt, g.coach.S.projekte[0].id);
  await g.send('Erfundene Frage im Projekt');
  await g.flush();
  const chats = e.post({ aktion: 'ablage_laden', code: e.teacher }).chats;
  assert.equal(chats.find(c => c.titel === 'Erfundene Frage im Projekt').projekt, g.coach.S.projekte[0].id);
  assert.equal(g.document.querySelectorAll('#chatliste .chat-item').length, 1, 'list filtered to the project');
});

test('Without a storage-capable server the page keeps the previous device-only behaviour', async () => {
  const h = harness();
  await h.login('DEMO');
  assert.equal(h.coach.S.server, false);
  assert.equal(h.document.getElementById('projekt-leiste').hidden, true);
  assert.match(h.document.getElementById('meter-text').textContent, /% gebraucht/);
});
