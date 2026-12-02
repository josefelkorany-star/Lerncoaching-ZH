import test from 'node:test';
import assert from 'node:assert/strict';
import {createBackend as originalBackend} from './backend-harness.mjs';
import {createBackend as workingBackend} from './working-backend-harness.mjs';
const plain = value => JSON.parse(JSON.stringify(value));

// Freigabe vom 29.11.2026: Lehrpersonen erhalten den allgemeinen Claude-Assistenten ohne Coaching.
// Dafür gibt es genau eine zusätzliche Einstellung (Chatinhalte Lehrpersonen speichern, Standard «Nein»).
// Alle ursprünglichen Einstellungen, Preise und Limits der Schüler:innen bleiben unverändert.
test('Working backend retains every chosen original setting, model price and configured limit',()=>{
  const original=originalBackend(), working=workingBackend();
  const alle=plain(working.context.EINSTELLUNGEN);
  assert.deepEqual(alle.filter(r=>r[0]!=='speichernLp'),plain(original.context.EINSTELLUNGEN));
  const neu=alle.filter(r=>r[0]==='speichernLp');
  assert.equal(neu.length,1);
  assert.equal(neu[0][1],'Chatinhalte Lehrpersonen speichern');
  assert.equal(neu[0][2],'Nein');
  assert.deepEqual(neu[0][4],['Nein','Ja']);
  for(const key of ['API_URL','API_VERSION','ZEITZONE','PREISE','PREIS_UNBEKANNT','HAIKU_LANG_SCHWELLE','MAX_VERLAUF','MAX_ZEICHEN_NACHRICHT','MAX_ZEICHEN_VERLAUF','MAX_BILD_ZEICHEN','ABSTAND_SEKUNDEN','MELDUNGEN_TAGE']) {
    assert.deepEqual(plain(working.context.KONFIG[key]),plain(original.context.KONFIG[key]),key);
  }
});

test('Working student learning instructions retain the original; teacher mode is the authorized general assistant',()=>{
  const original=originalBackend(), working=workingBackend();
  const settings={zusatz:'Erfundener zusätzlicher Hinweis'};
  for(const fach of ['Mathematik','Französisch','Unterrichtsvorbereitung']) {
    const schueler={rolle:'Schüler',stufe:'5. Primar'};
    // Freigabe 2.12.2026: einziger gewollter Zusatz ist, dass Anbieter und Modell nicht genannt werden.
    assert.equal(working.context.systemAnweisung_(schueler,fach,settings),original.context.systemAnweisung_(schueler,fach,settings).replace('Kommt ein Foto einer Aufgabe:', 'Kommt ein Foto oder PDF einer Aufgabe:').replace('Wenn jemand fragt, sagst du das ehrlich.', 'Wenn jemand fragt, sagst du das ehrlich. '+working.context.ANBIETER_HINWEIS));
    const lp=working.context.systemAnweisung_({rolle:'Lehrperson',stufe:'Team'},fach,settings);
    assert.match(lp,/Du bist der KI-Assistent von Lerncoaching ZH/);
    assert.doesNotMatch(lp,/Claude|Anthropic/);
    assert.match(lp,/kein Lerncoach/);
    assert.ok(lp.includes(fach));
    assert.doesNotMatch(lp,/zuerst einen Tipp|Hilfe zur Selbsthilfe|Erfundener zusätzlicher Hinweis/);
  }
});
