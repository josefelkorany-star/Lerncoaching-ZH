// Lernzentrale (Freigabe 20.12.2026): Startseite, Fach-Seite, interaktive Übungen, Lernstand, Blitzrechnen.
// Ausschliesslich erfundene Daten und nachgebildete Serverantworten. Kein Browser, kein echter KI-Aufruf.
import test from 'node:test';
import assert from 'node:assert/strict';
import {harness,storage,workingHtml} from './working-ui-harness.mjs';

const reply=value=>({text:async()=>JSON.stringify(value)});
const block=(art,daten)=>'Los geht’s!\n```'+art+'\n'+JSON.stringify(daten)+'\n```';
const QUIZ={titel:'Erfundenes Quiz',fragen:[
  {f:'Erfundene Frage 1',a:['richtig 1','falsch 1','falsch 2'],r:0,e:'Erfundene Erklärung 1'},
  {f:'Erfundene Frage 2',a:['falsch 3','richtig 2','falsch 4'],r:1,e:'Erfundene Erklärung 2'},
  {f:'Erfundene Frage 3',a:['falsch 5','falsch 6','richtig 3'],r:2,e:''}]};

function verbunden({stufe='1. Sek A',rolle='Schüler',antworten=[],local=storage()}={}) {
  const queue=[...antworten];
  return harness({local,apiUrl:'https://synthetic.invalid/exec',fetch:async(_url,opt)=>{
    const d=JSON.parse(opt.body);
    if(d.aktion==='login')return reply({ok:true,status:'AKTIV',nutzer:{name:'Erfundene Person',vorname:'Erfunden',rolle,stufe},verbrauch:{heute:1,tagesLimit:40,monatProzent:5,monatUsd:0.2,monatBudget:5}});
    if(d.aktion==='chat')return reply({ok:true,anfrageId:d.anfrageId,antwort:queue.length?queue.shift():'Erfundene Antwort',verbrauch:{heute:2,tagesLimit:40,monatProzent:6,monatUsd:0.3,monatBudget:5}});
    return reply({ok:true});
  }});
}
const $=(h,sel)=>h.document.querySelector(sel);
const $$=(h,sel)=>[...h.document.querySelectorAll(sel)];
function klick(h,sel){const el=$(h,sel);assert.ok(el,'fehlt: '+sel);h.event(el,'click');return el;}
const verlauf=h=>h.document.getElementById('verlauf-in').textContent;
const chatCalls=h=>h.calls.filter(c=>c.payload.aktion==='chat');
const lernKey=h=>h.coach.chatKey().replace('lcCoach.v1.chats.','lcCoach.v1.lernstand.');
const lernstand=h=>JSON.parse(h.local.getItem(lernKey(h))||'null');
function tippe(h,feld,wert){feld.value=wert;h.event(feld,'input');}

test('Students start on the Lernzentrale with level-based subject tiles; teacher view stays unchanged',async()=>{
  const h=harness();await h.login('DEMO');
  assert.ok($(h,'.lz-hero'));
  assert.match(verlauf(h),/Hallo Demo!/);assert.match(verlauf(h),/Was lernst du heute\?/);assert.match(verlauf(h),/Wähl zuerst dein Fach/);
  assert.match(verlauf(h),/Heute für dich/);assert.match(verlauf(h),/Tipps und Leitfragen/);
  const faecher=$$(h,'#verlauf-in [data-fach]').map(e=>e.getAttribute('data-fach'));
  for(const f of ['Mathematik','Deutsch','Englisch','Französisch','NMG / Natur und Technik','Geografie / Geschichte','Lernen und Organisation','Allgemein'])assert.ok(faecher.includes(f),f);
  for(const f of ['Unterrichtsvorbereitung','Elternkommunikation','Biologie'])assert.equal(faecher.includes(f),false,f);
  assert.equal(h.document.getElementById('chat-title').textContent,'Lernzentrale');
  assert.equal(h.coach.aktuellerChat().fach,'Allgemein');
  const lp=harness();await lp.login('DEMO-LP');
  assert.equal(!!$(lp,'.lz-hero'),false);assert.match(verlauf(lp),/Frag mich alles/);assert.ok($(lp,'[data-fach="Unterrichtsvorbereitung"]'));
});

test('Subjects, topics and the training modes follow the level from the access list',async()=>{
  const p4=verbunden({stufe:'4. Klasse'});await p4.login('LCAB12CD34');
  assert.equal(!!$(p4,'.lz-fach[data-fach="Französisch"]'),false,'Französisch erst ab der 5. Klasse');
  assert.ok($(p4,'.lz-fach[data-fach="NMG / Natur und Technik"]'));
  klick(p4,'.lz-fach[data-fach="Mathematik"]');
  assert.match(verlauf(p4),/11er- und 12er-Reihe/);assert.match(verlauf(p4),/4\. Klasse/);
  assert.equal(p4.document.getElementById('chat-title').textContent,'Übung wählen');
  assert.equal(p4.document.getElementById('eingabe').placeholder,'Deine Frage zu Mathe …');
  const sek2=verbunden({stufe:'Passerelle'});await sek2.login('LCAB12CD34');
  for(const f of ['Biologie','Chemie','Physik'])assert.ok($(sek2,`.lz-fach[data-fach="${f}"]`),f);
  klick(sek2,'.lz-fach[data-fach="Mathematik"]');assert.match(verlauf(sek2),/Vektoren/);
  const lehre=verbunden({stufe:'FaGe EFZ 1. Lehrjahr'});await lehre.login('LCAB12CD34');
  klick(lehre,'.lz-fach[data-fach="Mathematik"]');assert.match(verlauf(lehre),/Dreisatz/);
  const leer=verbunden({stufe:''});await leer.login('LCAB12CD34');
  klick(leer,'.lz-fach[data-fach="Deutsch"]');assert.match(verlauf(leer),/«das» oder «dass»/);
  klick(leer,'[data-lz="home"]');assert.ok($(leer,'.lz-hero'));
});

test('A quiz is requested with a one-turn instruction, stored as a short line and played interactively',async()=>{
  const h=verbunden({antworten:[block('quiz',QUIZ),'Erfundene Erklärung der Fehler']});await h.login('LCAB12CD34');
  klick(h,'.lz-fach[data-fach="Mathematik"]');klick(h,'[data-lz="thema"][data-x="Negative Zahlen"]');
  klick(h,'.lz-art[data-x="quiz"]');await h.flush();
  const anfrage=chatCalls(h)[0].payload,letzte=anfrage.nachrichten.at(-1).text;
  assert.equal(anfrage.fach,'Mathematik');
  assert.match(letzte,/^🎯 Quiz: Negative Zahlen\n\n---\nAuftrag der Lernapp/);
  assert.match(letzte,/Stufe: 1\. Sek A/);assert.match(letzte,/```quiz/);assert.match(letzte,/5 Fragen/);assert.match(letzte,/richtige Antwort immer an erster Stelle/);
  const chat=h.coach.aktuellerChat();
  assert.equal(chat.titel,'Quiz: Negative Zahlen');assert.equal(chat.nachrichten[0].text,'🎯 Quiz: Negative Zahlen');
  assert.ok(!JSON.stringify(JSON.parse(h.local.getItem(h.coach.chatKey()))).includes('Auftrag der Lernapp'),'Auftrag nie im Speicher');
  assert.match($(h,'.msg-user .bubble.lz-auftrag').textContent,/Quiz: Negative Zahlen/);
  assert.equal($$(h,'.lz-w .lz-opt').length,3);assert.match(verlauf(h),/Frage 1 von 3/);
  klick(h,'[data-wa="q-wahl"][data-x="0"]');assert.ok($(h,'.lz-rueck.ok'));assert.match(verlauf(h),/Erfundene Erklärung 1/);
  klick(h,'[data-wa="q-weiter"]');klick(h,'[data-wa="q-wahl"][data-x="0"]');assert.ok($(h,'.lz-rueck.nein'));assert.match(verlauf(h),/Richtig ist «richtig 2»/);
  klick(h,'[data-wa="q-weiter"]');klick(h,'[data-wa="q-wahl"][data-x="2"]');klick(h,'[data-wa="q-weiter"]');
  assert.match(verlauf(h),/2 von 3 richtig/);
  const erg=lernstand(h).erg.at(-1);
  assert.deepEqual([erg.f,erg.t,erg.a,erg.r,erg.n],['Mathematik','Negative Zahlen','quiz',2,3]);
  // Fehler besprechen: Antworten gehen mit, der Auftrag nur in der Anfrage
  klick(h,'[data-wa="fehler"]');await h.flush();
  // Im Chat lesbar, an die KI nur Nummern (keine Übungstexte, die eine Sicherheitsmeldung auslösen könnten)
  const zweite=chatCalls(h)[1].payload.nachrichten.at(-1).text;
  assert.match(zweite,/^🔍 Fehler besprechen: Negative Zahlen\nIch hatte 2 von 3 richtig\. Falsch waren \(Nummern wie in deiner Liste «a», ab 1 gezählt\): Frage 2: meine Antwort Nr\. 1, richtig Nr\. 2\./);
  assert.doesNotMatch(zweite,/Erfundene Frage 2|falsch 3/);assert.match(zweite,/```aufgabe/);
  const gespeichert=h.coach.aktuellerChat().nachrichten[2].text;
  assert.match(gespeichert,/^🔍 Fehler besprechen: Negative Zahlen\nIch hatte 2 von 3 richtig\. Falsch waren:\n• «Erfundene Frage 2» – ich: «falsch 3», richtig: «richtig 2»/);
  assert.equal(gespeichert.includes('```'),false);assert.match(verlauf(h),/ich: «falsch 3»/);
  // Nochmals spielen setzt die Übung lokal zurück, ohne Serveranfrage
  const vorher=chatCalls(h).length;klick(h,'[data-wa="q-nochmal"]');assert.match(verlauf(h),/Frage 1 von 3/);assert.equal(chatCalls(h).length,vorher);
});

test('Exercise content is always escaped; broken or truncated exercises fall back safely; teachers see plain code',async()=>{
  const boese={titel:'<img src=x onerror=alert(1)>',fragen:[{f:'<script>alert(1)</script>',a:['<b>x</b>','" onmouseover="alert(1)'],r:0,e:'<img src=y>'}]};
  const h=verbunden({antworten:[block('quiz',boese),'Kurz:\n```quiz\n{"titel":"abgeschnitten","fragen":[{"f":"','Text\n```karten\n{kein json}\n```','Code:\n```js\nlet a = 1;\n```']});await h.login('LCAB12CD34');
  klick(h,'.lz-fach[data-fach="Mathematik"]');klick(h,'.lz-art[data-x="quiz"]');await h.flush();
  assert.equal(!!$(h,'#verlauf-in img'),false);assert.equal(!!$(h,'#verlauf-in script'),false);
  assert.equal($$(h,'#verlauf-in [onerror],#verlauf-in [onmouseover]').length,0);
  assert.ok($(h,'.lz-w').innerHTML.includes('&lt;b&gt;x&lt;/b&gt;'));
  assert.match($(h,'.lz-w').innerHTML,/&lt;script&gt;/);
  assert.equal($$(h,'.lz-opt').some(o=>o.hasAttribute('onmouseover')),false);
  h.document.getElementById('eingabe').value='Noch eine erfundene Frage';h.event(h.document.getElementById('composer'),'submit');await h.flush();
  assert.ok($(h,'.lz-kaputt'),'abgeschnittene Übung');assert.doesNotMatch(verlauf(h),/"fragen"/);
  klick(h,'[data-wa="kaputt"]');await h.flush();
  const kurz=chatCalls(h)[2].payload.nachrichten.at(-1).text;
  assert.match(kurz,/^🎯 Quiz: .+ \(kürzer\)/);assert.match(kurz,/3 Fragen/);
  assert.equal($$(h,'.lz-kaputt').length,2,'ungültiges JSON mit Abschluss wird ebenfalls abgefangen');
  assert.match($$(h,'.lz-kaputt')[1].textContent,/konnte nicht angezeigt werden/);assert.match($$(h,'.lz-kaputt')[1].textContent,/Nochmals erstellen/);
  h.document.getElementById('eingabe').value='Zeig Code';h.event(h.document.getElementById('composer'),'submit');await h.flush();
  assert.ok($(h,'#verlauf-in pre code'));
  const lp=harness({fetch:async(_u,opt)=>{const d=JSON.parse(opt.body);return reply({ok:true,anfrageId:d.anfrageId,antwort:block('quiz',QUIZ)});}});
  await lp.login('DEMO-LP');lp.coach.KONFIG.API_URL='https://synthetic.invalid/exec';await lp.send('Erfundene Lehrfrage');
  assert.equal(!!$(lp,'.lz-w'),false);assert.ok($(lp,'#verlauf-in pre code'));
  assert.equal(chatCalls(lp)[0].payload.nachrichten.at(-1).text,'Erfundene Lehrfrage');
});

test('Flashcards flip, repeat unknown cards and record the first-try result',async()=>{
  const karten={titel:'Erfundene Karten',karten:[{v:'vorne A',h:'hinten A'},{v:'vorne B',h:'hinten B'},{v:'vorne C',h:'hinten C'}]};
  const h=verbunden({antworten:[block('karten',karten)]});await h.login('LCAB12CD34');
  klick(h,'.lz-fach[data-fach="Französisch"]');klick(h,'.lz-art[data-x="karten"]');await h.flush();
  assert.match(chatCalls(h)[0].payload.nachrichten.at(-1).text,/Rückseite auf Französisch/);
  assert.match(verlauf(h),/vorne A/);assert.equal($(h,'.lz-karte').className.includes('gedreht'),false);
  klick(h,'[data-wa="k-dreh"]');assert.ok($(h,'.lz-karte.gedreht'));
  klick(h,'[data-wa="k-nein"]');klick(h,'[data-wa="k-dreh"]');klick(h,'[data-wa="k-ja"]');klick(h,'[data-wa="k-dreh"]');klick(h,'[data-wa="k-ja"]');
  assert.match(verlauf(h),/Karte 4 von 4/);assert.match(verlauf(h),/vorne A/);
  klick(h,'[data-wa="k-dreh"]');klick(h,'[data-wa="k-ja"]');
  assert.match(verlauf(h),/2 von 3 richtig/);assert.match(verlauf(h),/Schwierige nochmals \(1\)/);
  const erg=lernstand(h).erg.at(-1);assert.deepEqual([erg.a,erg.r,erg.n],['karten',2,3]);
  klick(h,'[data-wa="k-schwer"]');assert.match(verlauf(h),/Karte 1 von 1/);
});

test('Gap texts accept numbers with a decimal comma, flag accents and keep German capitalisation strict',async()=>{
  const mathe={titel:'Erfundene Rechnungen',saetze:[{t:'7 : 2 = ___',l:['3.5']},{t:'10 · 10 = ___',l:['100']}]};
  const franz={titel:'Erfundene Wörter',saetze:[{t:'la ___ (Schule)',l:['école']},{t:'le ___ (Hund)',l:['chien'],tipp:'Erfundener Tipp'}]};
  const deutsch={titel:'Erfundene Sätze',saetze:[{t:'___ Buch ist neu.',l:['Das']},{t:'Ich hoffe, ___ du kommst.',l:['dass']}]};
  const h=verbunden({antworten:[block('luecken',mathe),block('luecken',franz),block('luecken',deutsch)]});await h.login('LCAB12CD34');
  klick(h,'.lz-fach[data-fach="Mathematik"]');klick(h,'.lz-art[data-x="luecken"]');await h.flush();
  assert.match(chatCalls(h)[0].payload.nachrichten.at(-1).text,/nur die Zahl/);
  let felder=$$(h,'.lz-lu');tippe(h,felder[0],' 3,5 ');tippe(h,felder[1],'99');klick(h,'[data-wa="l-pruefen"]');
  felder=$$(h,'.lz-lu');assert.ok(felder[0].className.includes(' ok'));assert.ok(felder[1].className.includes(' nein'));assert.match(verlauf(h),/→ 100/);
  h.document.getElementById('btn-neu').click();klick(h,'.lz-fach[data-fach="Französisch"]');klick(h,'.lz-art[data-x="luecken"]');await h.flush();
  klick(h,'[data-wa="l-tipp"]');assert.match(verlauf(h),/Erfundener Tipp/);
  felder=$$(h,'.lz-lu');tippe(h,felder[0],'ecole');tippe(h,felder[1],'Chien');klick(h,'[data-wa="l-pruefen"]');
  assert.match(verlauf(h),/Achte auf die Akzente: école/);assert.match(verlauf(h),/2 von 2 richtig/);
  h.document.getElementById('btn-neu').click();klick(h,'.lz-fach[data-fach="Deutsch"]');klick(h,'.lz-art[data-x="luecken"]');await h.flush();
  felder=$$(h,'.lz-lu');tippe(h,felder[0],'das');tippe(h,felder[1],'dass');
  h.event(felder[1],'keydown',{key:'Enter'});
  assert.match(verlauf(h),/Gross- oder Kleinschreibung: Das/);assert.match(verlauf(h),/1 von 2 richtig/);
});

test('A puzzle task gives tips first and the solution only after an own attempt',async()=>{
  const aufgabe={titel:'Erfundene Knobelaufgabe',aufgabe:'Erfundene Aufgabe: 6 · 7 = ?',tipps:['Erfundener Tipp eins','Erfundener Tipp zwei'],loesung:'6 · 7 = 42',antwort:'42'};
  const h=verbunden({antworten:[block('aufgabe',aufgabe)]});await h.login('LCAB12CD34');
  klick(h,'.lz-fach[data-fach="Mathematik"]');klick(h,'.lz-art[data-x="aufgabe"]');await h.flush();
  assert.ok($(h,'[data-wa="a-loesung"]').hasAttribute('disabled'));
  klick(h,'[data-wa="a-tipp"]');assert.match(verlauf(h),/Tipp 1: Erfundener Tipp eins/);assert.doesNotMatch(verlauf(h),/Erfundener Tipp zwei/);
  const feld=$(h,'.lz-antwort input');tippe(h,feld,'41');klick(h,'[data-wa="a-pruefen"]');
  assert.ok($(h,'.lz-rueck.nein'));assert.equal($(h,'[data-wa="a-loesung"]').hasAttribute('disabled'),false);
  tippe(h,$(h,'.lz-antwort input'),'42');klick(h,'[data-wa="a-pruefen"]');
  assert.ok($(h,'.lz-rueck.ok'));const erg=lernstand(h).erg.at(-1);assert.deepEqual([erg.a,erg.r,erg.n],['aufgabe',1,1]);
  klick(h,'[data-wa="a-loesung"]');assert.match(verlauf(h),/6 · 7 = 42/);
});

test('A study plan for an exam date can be ticked off and stays ticked after re-rendering',async()=>{
  const plan={titel:'Erfundener Lernplan',tage:[{tag:'Tag 1',aufgaben:['Erfundene Aufgabe A','Erfundene Aufgabe B']},{tag:'Tag 2',aufgaben:['Erfundene Aufgabe C']}]};
  const h=verbunden({antworten:[block('plan',plan)]});await h.login('LCAB12CD34');
  klick(h,'.lz-fach[data-fach="Deutsch"]');klick(h,'.lz-art[data-x="plan"]');
  const datum=$(h,'#lz-datum');tippe(h,datum,'2027-01-15');klick(h,'[data-lz="plan-los"]');await h.flush();
  const text=chatCalls(h)[0].payload.nachrichten.at(-1).text;
  assert.match(text,/^📅 Prüfung vorbereiten: .+ \(Prüfung am 15\.01\.2027\)/);assert.match(text,/bis zur Prüfung am 15\.01\.2027/);
  klick(h,'[data-wa="p-check"][data-x="1"]');assert.match(verlauf(h),/1 von 3 erledigt/);
  h.coach.renderChat();assert.ok($(h,'[data-wa="p-check"][data-x="1"]').className.includes(' an'));
  klick(h,'[data-wa="p-check"][data-x="1"]');assert.match(verlauf(h),/0 von 3 erledigt/);
});

test('Own requests to practise get the format hint only for this turn; normal questions and teachers stay untouched',async()=>{
  const h=verbunden();await h.login('LCAB12CD34');
  await h.send('Kannst du mich Wörter abfragen?');
  const t=chatCalls(h)[0].payload.nachrichten.at(-1).text;
  assert.match(t,/^Kannst du mich Wörter abfragen\?\n\n---\nHinweis der Lernapp/);assert.match(t,/```karten/);
  assert.equal(h.coach.aktuellerChat().nachrichten[0].text,'Kannst du mich Wörter abfragen?');
  await h.send('Wie geht das?');assert.equal(chatCalls(h)[1].payload.nachrichten.at(-1).text,'Wie geht das?');
  const lp=verbunden({rolle:'Lehrperson'});await lp.login('LCAB12CD34');await lp.send('Mach ein Quiz zum Üben');
  assert.equal(chatCalls(lp)[0].payload.nachrichten.at(-1).text,'Mach ein Quiz zum Üben');
});

test('«Heute für dich» picks a weak topic and the next request adapts its difficulty',async()=>{
  const h=verbunden({antworten:[block('luecken',{titel:'x',saetze:[{t:'a ___',l:['b']}]})]});await h.login('LCAB12CD34');
  assert.match($(h,'.lz-heute').textContent,/Quiz: Terme und Variablen/);
  h.local.setItem(lernKey(h),JSON.stringify({erg:[{f:'Deutsch',t:'Kommaregeln',a:'luecken',r:1,n:4,z:Date.now()-3600e3}],tage:[],rekord:{},plan:{}}));
  h.coach.neuerChat();
  assert.match($(h,'.lz-heute').textContent,/Lückentext: Kommaregeln/);assert.match($(h,'.lz-heute').textContent,/Beim letzten Mal 1 von 4 richtig/);
  assert.match($(h,'.lz-fach[data-fach="Deutsch"]').textContent,/1 Thema üben/);
  klick(h,'.lz-heute');await h.flush();
  const anfrage=chatCalls(h)[0].payload;
  assert.equal(anfrage.fach,'Deutsch');
  assert.match(anfrage.nachrichten.at(-1).text,/Dieses Thema fiel mir beim letzten Mal noch schwer\. Fang einfacher an/);
  assert.doesNotMatch(anfrage.nachrichten.at(-1).text,/1 von 4/,'keine Punktzahl an den Server');
});

test('Blitzrechnen runs locally without any server request and keeps a personal record',async()=>{
  const h=verbunden({stufe:'4. Klasse'});await h.login('LCAB12CD34');
  const vorher=h.calls.length;
  klick(h,'[data-lz="blitz"]');assert.equal(h.document.getElementById('m-blitz').hidden,false);
  klick(h,'[data-bz="modus"][data-x="einmaleins"]');klick(h,'[data-bz="reihe"][data-x="12"]');klick(h,'[data-bz="start"]');
  const rechne=()=>{const [a,b]=$(h,'#blitz-aufgabe').textContent.replace(' =','').split(' · ').map(Number);return String(a*b);};
  for(const z of rechne())klick(h,`[data-bz="taste"][data-x="${z}"]`);
  klick(h,'[data-bz="taste"][data-x="ok"]');assert.match($(h,'#blitz-inhalt').textContent,/✅ 1/);
  klick(h,'[data-bz="taste"][data-x="0"]');klick(h,'[data-bz="taste"][data-x="ok"]');assert.match($(h,'#blitz-inhalt').textContent,/Vorher: /);
  const echt=h.sandbox.Date||Date;
  h.sandbox.Date=class extends Date{static now(){return echt.now()+61000;}};
  klick(h,'[data-bz="taste"][data-x="1"]');
  assert.match($(h,'#blitz-inhalt').textContent,/1 richtig, 1 falsch/);
  const l=lernstand(h);assert.equal(l.rekord['einmaleins-12'],1);assert.equal(l.erg.at(-1).t,'Blitzrechnen: Einmaleins (12er)');
  assert.equal(h.calls.length,vorher,'keine Serveranfrage');
});

test('Results stay per code on the device and are deleted with «Abmelden und Kopie löschen»',async()=>{
  const local=storage();
  const a=verbunden({local,antworten:[block('quiz',QUIZ)]});await a.login('LCAB12CD34');
  klick(a,'.lz-fach[data-fach="Mathematik"]');klick(a,'.lz-art[data-x="quiz"]');await a.flush();
  klick(a,'[data-wa="q-wahl"][data-x="0"]');klick(a,'[data-wa="q-weiter"]');klick(a,'[data-wa="q-wahl"][data-x="1"]');klick(a,'[data-wa="q-weiter"]');klick(a,'[data-wa="q-wahl"][data-x="2"]');klick(a,'[data-wa="q-weiter"]');
  const key=lernKey(a);assert.ok(local.getItem(key));
  a.coach.abmelden(false);assert.ok(local.getItem(key),'normales Abmelden behält die Ergebnisse');
  const b=verbunden({local});await b.login('LCZZ99YY88');
  assert.notEqual(lernKey(b),key);assert.match($(b,'.lz-hero').textContent,/Starte heute deine erste Übung/);
  b.coach.abmelden(false);
  const c=verbunden({local});await c.login('LCAB12CD34');assert.match($(c,'.lz-hero').textContent,/1 Übung diese Woche/);
  c.coach.abmelden(true);assert.equal(local.getItem(key),null);
});

test('Privacy and tips texts describe the local results; the API address is unchanged',()=>{
  assert.match(workingHtml,/Stand: 20\. Dezember 2026/);
  assert.match(workingHtml,/Übungsergebnisse \(zum Beispiel «4 von 5 richtig»\): nur auf deinem Gerät/);
  assert.match(workingHtml,/höchstens einen kurzen Hinweis wie «einfacher anfangen» mit/);
  assert.match(workingHtml,/Auf deinem Gerät liegen nur eine Kopie der Chattexte und deine Übungsergebnisse/);
  assert.match(workingHtml,/Blitzrechnen läuft ganz ohne KI/);
  assert.match(workingHtml,/API_URL: 'https:\/\/script\.google\.com\/macros\/s\/AKfycbzRvUzoLAwWCO9ZO2shz78o599LLZqpXctwPD95GIiuv6sg6yFcYFjui27mOJvxSg20\/exec'/);
});

test('Exercises are also recognised in a json block or without a line break after the language',async()=>{
  const h=verbunden({antworten:['Hier:```quiz{"titel":"Eine Zeile","fragen":[{"f":"Erfundene Frage","a":["a","b"],"r":1}]}```','Und so:\n```json\n{"titel":"Als JSON","karten":[{"v":"vorne","h":"hinten"}]}\n```']});
  await h.login('LCAB12CD34');
  await h.send('Erfundene erste Frage');assert.match(verlauf(h),/Eine Zeile/);assert.equal($$(h,'.lz-opt').length,2);
  await h.send('Erfundene zweite Frage');assert.ok($(h,'.lz-karte'));assert.match(verlauf(h),/Als JSON/);
});

test('Level labels such as «8. Klasse», «1. Gymi», «2. Oberstufe» or «Gymivorbereitung» get fitting topics',async()=>{
  for(const [stufe,thema,franz] of [['8. Klasse','Potenzen',true],['1. Gymi','Potenzen',true],['2. Oberstufe','Potenzen',true],['6. Klasse Gymivorbereitung','Brüche',true],['3. Klasse Gymnasium','Vektoren',true],['4. Klasse','Einmaleins',false]]){
    const h=verbunden({stufe});await h.login('LCAB12CD34');
    assert.equal(!!$(h,'.lz-fach[data-fach="Französisch"]'),franz,stufe);
    klick(h,'.lz-fach[data-fach="Mathematik"]');assert.match(verlauf(h),new RegExp(thema),stufe);
  }
});

test('Answer checks: several solutions, punctuation gaps, umlauts in German, single numbers in puzzle answers',async()=>{
  const deutsch={titel:'Erfundene Zeichen',saetze:[{t:'Er kam___ sah und siegte.',l:[',']},{t:'___ Haus ist alt.',l:['Das','das']},{t:'Der ___ (Bär) brummt.',l:['Bär']}]};
  const nurZeichen={titel:'Nur Zeichen',saetze:[{t:'Ja___ ich komme.',l:[',']},{t:'Komm her___',l:['!']}]};
  const aufgabe={titel:'Erfundene Murmeln',aufgabe:'Erfundene Aufgabe',tipps:['Tipp'],loesung:'Weg',antwort:'16 Murmeln'};
  const h=verbunden({antworten:[block('luecken',deutsch),block('luecken',nurZeichen),block('aufgabe',aufgabe)]});await h.login('LCAB12CD34');
  klick(h,'.lz-fach[data-fach="Deutsch"]');klick(h,'.lz-art[data-x="luecken"]');await h.flush();
  let felder=$$(h,'.lz-lu');tippe(h,felder[0],',');tippe(h,felder[1],'das');tippe(h,felder[2],'Bar');klick(h,'[data-wa="l-pruefen"]');
  felder=$$(h,'.lz-lu');assert.ok(felder[0].className.includes(' ok'));assert.ok(felder[1].className.includes(' ok'));assert.ok(felder[2].className.includes(' nein'),'Umlaut zählt im Deutschen');
  h.document.getElementById('btn-neu').click();klick(h,'.lz-fach[data-fach="Deutsch"]');klick(h,'.lz-art[data-x="luecken"]');await h.flush();
  felder=$$(h,'.lz-lu');tippe(h,felder[0],',');tippe(h,felder[1],'!');klick(h,'[data-wa="l-pruefen"]');assert.match(verlauf(h),/2 von 2 richtig/);
  h.document.getElementById('btn-neu').click();klick(h,'.lz-fach[data-fach="Mathematik"]');klick(h,'.lz-art[data-x="aufgabe"]');await h.flush();
  const feld=$(h,'.lz-antwort input');assert.equal(feld.getAttribute('autocapitalize'),'off');assert.equal(feld.getAttribute('spellcheck'),'false');
  tippe(h,feld,'16');klick(h,'[data-wa="a-pruefen"]');assert.ok($(h,'.lz-rueck.ok'),'Zahl ohne Einheit');
});

test('Quiz answers may come with the correct one first; the page mixes them and also accepts letters as index',async()=>{
  const ohneR={titel:'Erste richtig',fragen:[{f:'F1',a:['richtig A','falsch B','falsch C','falsch D']},{f:'F2',a:['richtig E','falsch F','falsch G','falsch H']},{f:'F3',a:['richtig I','falsch J','falsch K','falsch L']},{f:'F4',a:['falsch M','richtig N','falsch O'],r:'B'}]};
  const h=verbunden({antworten:[block('quiz',ohneR)]});await h.login('LCAB12CD34');
  await h.send('Mach mir ein Quiz');
  const erste=[];
  for(let k=0;k<4;k++){
    const opts=$$(h,'.lz-opt');erste.push(opts[0].getAttribute('data-x'));
    klick(h,k===3?'[data-wa="q-wahl"][data-x="1"]':'[data-wa="q-wahl"][data-x="0"]');assert.ok($(h,'.lz-rueck.ok'),'Frage '+(k+1));klick(h,'[data-wa="q-weiter"]');
  }
  assert.ok(erste.some(x=>x!=='0'),'die richtige Antwort steht nicht immer oben');
  assert.match(verlauf(h),/4 von 4 richtig/);
});

test('Complete but slightly broken JSON is repaired: raw line breaks and text after the object',async()=>{
  const roh='Hier:\n```aufgabe\n{"titel":"Mit Umbruch","aufgabe":"Zeile eins\nZeile zwei","tipps":["T"],"loesung":"A\nB","antwort":"2"}\nViel Erfolg!\n```';
  const h=verbunden({antworten:[roh]});await h.login('LCAB12CD34');
  await h.send('Gib mir eine Übung');
  assert.equal(!!$(h,'.lz-kaputt'),false);assert.match($(h,'.lz-aufgabe').textContent,/Zeile eins\nZeile zwei/);
});

test('Format hint triggers on practice wishes only, not on «Rüben», «drüben» or «ich frag mich»',async()=>{
  const h=verbunden();await h.login('LCAB12CD34');
  for(const t of ['Wie viele Rüben braucht ein Hase?','Was ist da drüben los?','Ich frag mich, warum der Himmel blau ist.'])await h.send(t);
  for(const t of ['Frag mich die Wörter ab','Ich will Brüche üben','Gib mir ein Übungsblatt'])await h.send(t);
  const texte=chatCalls(h).map(c=>c.payload.nachrichten.at(-1).text);
  assert.deepEqual(texte.map(t=>t.includes('Hinweis der Lernapp')),[false,false,false,true,true,true]);
});

test('Blitzrechnen accepts a trailing comma; its announcements are cleared at logout; teacher announcements stay raw',async()=>{
  const h=verbunden({stufe:'5. Klasse'});await h.login('LCAB12CD34');
  klick(h,'[data-lz="blitz"]');klick(h,'[data-bz="modus"][data-x="einmaleins"]');klick(h,'[data-bz="reihe"][data-x="5"]');klick(h,'[data-bz="start"]');
  const [a,b]=$(h,'#blitz-aufgabe').textContent.replace(' =','').split(' · ').map(Number);
  for(const z of String(a*b))klick(h,`[data-bz="taste"][data-x="${z}"]`);klick(h,'[data-bz="taste"][data-x=","]');klick(h,'[data-bz="taste"][data-x="ok"]');
  assert.match($(h,'#blitz-inhalt').textContent,/✅ 1/);assert.equal(h.document.getElementById('blitz-ansage').textContent,'Richtig.');
  h.coach.abmelden(false);assert.equal(h.document.getElementById('blitz-ansage').textContent,'');
  const lp=verbunden({rolle:'Lehrperson',antworten:[block('quiz',QUIZ)]});await lp.login('LCAB12CD34');await lp.send('Erfundene Lehrfrage');
  assert.match(lp.document.getElementById('ansage').textContent,/```quiz/);
});

test('A long level entry is shortened on screen, while the request keeps the full level',async()=>{
  const stufe='Berufsmaturität TAL, 2. Semester (Erfundene Prüfungen im Januar)';
  const h=verbunden({stufe,antworten:[block('quiz',QUIZ)]});await h.login('LCAB12CD34');
  assert.equal($(h,'.lz-stufe').textContent,'Berufsmaturität TAL');
  klick(h,'.lz-fach[data-fach="Mathematik"]');assert.match($(h,'.lz-fachkopf').textContent,/Berufsmaturität TAL · Rechnen/);assert.doesNotMatch($(h,'.lz-fachkopf').textContent,/Semester/);
  klick(h,'.lz-art[data-x="quiz"]');await h.flush();
  assert.ok(chatCalls(h)[0].payload.nachrichten.at(-1).text.includes('Stufe: '+stufe));
  const lang=verbunden({stufe:'Gymnasium mit einem sehr langen erfundenen Zusatz'});await lang.login('LCAB12CD34');
  assert.ok($(lang,'.lz-stufe').textContent.length<=25);assert.match($(lang,'.lz-stufe').textContent,/ …$/);
});
