"use strict";

/* Aufgabenhelfer
 * Aufbau: 1. Grundlagen  2. Speicherung  3. Navigation  4. Einrichtungsseiten
 *         5. Ablauf      6. Zeitanzeige  7. Töne, Vorlesen, Wake Lock
 *         8. Eltern-Menü 9. Abschluss   10. Ereignisse und Programmstart */

/* ==================== 1. Grundlagen ==================== */

// Groß-/Kleinschreibung muss exakt zum Ordner passen, sonst fehlen die Bilder
// auf GitHub Pages (Windows ist dabei nachsichtig, GitHub Pages nicht).
const BILDER_ORDNER = "Bilder/";
const SPEICHER_SCHLUESSEL = "aufgabenhelfer_vorlagen";
const MINUTE = 60000;
const TIPP_SPERRE_MS = 800;       // ein Doppeltipp soll nicht zwei Aufgaben abhaken
const ECKE_HALTEN_MS = 1500;

// Stufen der Restzeit. Sie bestimmen die Töne und die Balkenfarbe.
const STUFE_GRUEN = 0;
const STUFE_HALB = 1;             // unter 50 % Restzeit, Balken bleibt grün
const STUFE_GELB = 2;             // unter 33 % Restzeit
const STUFE_ROT = 3;              // unter 10 % Restzeit
const STUFE_ZEIT_UM = 4;
const TOENE_BEI_HALB = 3;
const TOENE_BEI_GELB = 3;
const TOENE_BEI_ROT = 10;
const TON_ABSTAND_S = 0.18;       // Sekunden von Tonbeginn zu Tonbeginn
const TON_DAUER_S = 0.13;

const MINUTEN_AUSWAHL = [0.5, 1, 1.5, 2, 3, 4, 5]; // Knöpfe bei "Countdown je Aufgabe"

const ZEITMODI = {
  gesamt: "Gesamtzeit für alle Aufgaben",
  je_aufgabe: "Countdown je Aufgabe",
  keine: "Keine Zeitvorgabe"
};

// Der gesamte Zustand der App. Die Ansichten werden daraus gerendert.
const zustand = {
  seite: "vorlagen",
  meldung: { text: "", fehler: false },
  vorlagen: [],
  entwurf: neuerEntwurf(), // das, was gerade eingerichtet wird
  kategorieIndex: 0,       // geöffneter Reiter auf Seite 3
  minutenIndex: -1,        // Aufgabe, deren Minuten auf Seite 3 bearbeitet werden
  ablauf: null             // laufender Ablauf, siehe startAblauf()
};

function neuerEntwurf() {
  return { zeitmodus: "keine", gesamtMinuten: null, vorlesen: false, aufgaben: [] };
}

function $(id) {
  return document.getElementById(id);
}

function element(tag, klasse, text) {
  const knoten = document.createElement(tag);
  if (klasse) knoten.className = klasse;
  if (text !== undefined) knoten.textContent = text;
  return knoten;
}

function leeren(knoten) {
  while (knoten.firstChild) knoten.removeChild(knoten.firstChild);
}

/** Liefert die Kategorien aus manifest.js oder [], wenn die Datei fehlerhaft ist. */
function leseKategorien() {
  try {
    return AUFGABEN.filter(function (k) { return k && Array.isArray(k.aufgaben); });
  } catch (fehler) {
    return [];
  }
}

/** Alle Aufgaben aller Kategorien in einer Liste. */
function leseManifest() {
  return leseKategorien().reduce(function (alle, k) { return alle.concat(k.aufgaben); }, [])
    .filter(Boolean);
}

/** Wandelt eine Eingabe in ganze Minuten um; null, wenn sie ungültig ist. */
function leseMinuten(wert) {
  const text = String(wert).trim();
  if (!/^\d+$/.test(text)) return null;
  const zahl = Number(text);
  return Number.isSafeInteger(zahl) && zahl >= 1 ? zahl : null;
}

/** Prüft gespeicherte Minuten einer Aufgabe; hier sind auch halbe erlaubt. */
function pruefeAufgabenMinuten(wert) {
  return MINUTEN_AUSWAHL.indexOf(wert) >= 0 ? wert : leseMinuten(wert);
}

/** Minuten mit deutschem Komma, z. B. "1,5". */
function formatiereMinuten(minuten) {
  return String(minuten).replace(".", ",");
}

/** Aufgabenbild, das bei einem Ladefehler durch den Namen ersetzt wird. */
function erstelleBild(aufgabe) {
  const bild = element("img", "bild");
  bild.alt = aufgabe.name;
  bild.draggable = false;
  bild.onerror = function () {
    if (bild.parentNode) {
      bild.parentNode.replaceChild(element("span", "bild-ersatz", aufgabe.name), bild);
    }
  };
  bild.src = BILDER_ORDNER + aufgabe.datei.split("/").map(encodeURIComponent).join("/");
  return bild;
}

function erstelleIcon(aufgabe) {
  const icon = element("span", "icon");
  icon.appendChild(erstelleBild(aufgabe));
  return icon;
}

function zeitmodusText(vorlage) {
  const text = ZEITMODI[vorlage.zeitmodus];
  return vorlage.zeitmodus === "gesamt" ? text + ": " + vorlage.gesamtMinuten + " min" : text;
}

/* ==================== 2. Speicherung ==================== */

/** Liest alle Vorlagen. Wirft einen Fehler, wenn der Speicher nicht nutzbar ist. */
function leseVorlagen() {
  const roh = localStorage.getItem(SPEICHER_SCHLUESSEL);
  if (roh === null) return [];
  let liste = null;
  try { liste = JSON.parse(roh); } catch (fehler) { /* wird unten behandelt */ }
  if (!Array.isArray(liste)) {
    // Beschädigte Daten beiseitelegen, damit neues Speichern wieder möglich ist
    localStorage.setItem(SPEICHER_SCHLUESSEL + "_defekt", roh);
    localStorage.removeItem(SPEICHER_SCHLUESSEL);
    throw new Error("Unerwartetes Format");
  }
  return liste.map(bereinigeVorlage).filter(Boolean);
}

/** Prüft eine gespeicherte Vorlage und ersetzt ungültige Werte. */
function bereinigeVorlage(vorlage) {
  if (!vorlage || typeof vorlage.name !== "string" || !Array.isArray(vorlage.aufgaben)) return null;
  const modusBekannt = Object.prototype.hasOwnProperty.call(ZEITMODI, vorlage.zeitmodus);
  return {
    name: vorlage.name,
    zeitmodus: modusBekannt ? vorlage.zeitmodus : "keine",
    gesamtMinuten: leseMinuten(vorlage.gesamtMinuten),
    vorlesen: vorlage.vorlesen === true,
    aufgaben: vorlage.aufgaben.filter(Boolean)
  };
}

function ladeVorlagenInZustand() {
  try {
    zustand.vorlagen = leseVorlagen();
  } catch (fehler) {
    zustand.vorlagen = [];
    setzeMeldung("Die gespeicherten Vorlagen konnten nicht gelesen werden.", true);
  }
}

/** Ändert die gespeicherte Liste; gibt bei Erfolg true zurück. */
function aendereVorlagen(aenderung) {
  try {
    const neu = aenderung(leseVorlagen());
    localStorage.setItem(SPEICHER_SCHLUESSEL, JSON.stringify(neu));
    zustand.vorlagen = neu;
    return true;
  } catch (fehler) {
    setzeMeldung("Das hat nicht geklappt. Der Browser konnte die Vorlagen nicht speichern.", true);
    return false;
  }
}

function vergleichsname(name) {
  return name.trim().toLowerCase();
}

function speichereAlsVorlage(eingabe) {
  const name = eingabe.trim();
  if (!name) {
    setzeMeldung("Bitte gib einen Namen ein.", true);
    return;
  }
  let vorhanden = false;
  const erfolg = aendereVorlagen(function (liste) {
    vorhanden = liste.some(function (v) { return vergleichsname(v.name) === vergleichsname(name); });
    return vorhanden ? liste : liste.concat(Object.assign({ name: name }, erstelleKonfiguration()));
  });
  if (vorhanden) setzeMeldung("Dieser Name ist schon vorhanden.", true);
  else if (erfolg) setzeMeldung("Die Vorlage „" + name + "“ ist gespeichert.");
}

function loescheVorlage(name) {
  if (!window.confirm("Wirklich löschen?")) return;
  aendereVorlagen(function (liste) {
    return liste.filter(function (v) { return v.name !== name; });
  });
  if (zustand.vorlagen.length) render();
  else beginneNeu();
}

/** Dateiname ohne Unterordner. */
function ohneOrdner(datei) {
  return String(datei).split("/").pop();
}

/** Sucht die Manifest-Aufgabe zu einem gespeicherten Eintrag. */
function findeAufgabe(eintrag) {
  let treffer = leseManifest().filter(function (a) { return a.datei === eintrag.datei; });
  if (!treffer.length) {
    // Das Bild wurde in einen anderen Ordner verschoben: über den Dateinamen suchen
    treffer = leseManifest().filter(function (a) { return ohneOrdner(a.datei) === ohneOrdner(eintrag.datei); });
  }
  const genau = treffer.filter(function (a) { return a.name === eintrag.name; });
  return genau[0] || treffer[0] || null;
}

/** Ergänzt gespeicherte Einträge um den Namen; unbekannte Dateien entfallen. */
function loeseAufgabenAuf(eintraege) {
  const ergebnis = [];
  eintraege.forEach(function (eintrag) {
    const aufgabe = findeAufgabe(eintrag);
    if (aufgabe) {
      ergebnis.push({ datei: aufgabe.datei, name: aufgabe.name, minuten: pruefeAufgabenMinuten(eintrag.minuten) });
    }
  });
  return ergebnis;
}

/** Baut aus dem Entwurf die Konfiguration für Vorlage und Ablauf. */
function erstelleKonfiguration() {
  const entwurf = zustand.entwurf;
  return {
    zeitmodus: entwurf.zeitmodus,
    gesamtMinuten: entwurf.zeitmodus === "gesamt" ? entwurf.gesamtMinuten : null,
    vorlesen: entwurf.vorlesen,
    aufgaben: entwurf.aufgaben.map(function (aufgabe) {
      const eintrag = {
        datei: aufgabe.datei,
        minuten: entwurf.zeitmodus === "je_aufgabe" ? aufgabe.minuten : null
      };
      // Teilen sich mehrere Aufgaben ein Bild (Hose an-/ausziehen), reicht die
      // Datei nicht zur Unterscheidung. Nur dann kommt der Name dazu.
      if (istDateiMehrdeutig(aufgabe.datei)) eintrag.name = aufgabe.name;
      return eintrag;
    })
  };
}

function istDateiMehrdeutig(datei) {
  return leseManifest().filter(function (a) { return a.datei === datei; }).length > 1;
}

/* ==================== 3. Navigation ==================== */

function setzeMeldung(text, fehler) {
  zustand.meldung = { text: text, fehler: Boolean(fehler) };
  renderMeldung();
}

function geheZu(seite) {
  zustand.seite = seite;
  zustand.meldung = { text: "", fehler: false };
  render();
  window.scrollTo(0, 0);
}

/** Die Einrichtungsseiten, die beim aktuellen Stand wirklich vorkommen. */
function seitenfolge() {
  const folge = ["zeitmodus", "aufgaben"];
  if (zustand.vorlagen.length) folge.unshift("vorlagen");
  if (zustand.entwurf.zeitmodus === "gesamt") folge.push("gesamtzeit");
  folge.push("speichern");
  return folge;
}

function blaettere(richtung) {
  const folge = seitenfolge();
  const ziel = folge[folge.indexOf(zustand.seite) + richtung];
  if (!ziel) return;
  if (ziel === "aufgaben") waehleMinutenIndex();
  geheZu(ziel);
}

/** Zurück an den Anfang: Seite 1 oder, ohne Vorlagen, Seite 2. */
function beginneNeu() {
  setzeEntwurf(neuerEntwurf());
  zustand.ablauf = null;
  geheZu("vorlagen");
  ladeVorlagenInZustand();
  if (!zustand.vorlagen.length) zustand.seite = "zeitmodus";
  render();
}

function setzeEntwurf(entwurf) {
  zustand.entwurf = entwurf;
  zustand.kategorieIndex = 0;
  $("vorlagen-name").value = "";
}

function render() {
  const seiten = document.querySelectorAll("main");
  for (let i = 0; i < seiten.length; i++) {
    seiten[i].hidden = seiten[i].id !== "seite-" + zustand.seite;
  }
  renderMeldung();
  const ansicht = ANSICHTEN[zustand.seite];
  if (ansicht) ansicht();
}

function renderMeldung() {
  const felder = document.querySelectorAll(".meldung");
  for (let i = 0; i < felder.length; i++) {
    felder[i].textContent = zustand.meldung.text;
    felder[i].classList.toggle("fehler", zustand.meldung.fehler);
  }
}

/* ==================== 4. Einrichtungsseiten ==================== */

const ANSICHTEN = {
  vorlagen: renderVorlagen,
  zeitmodus: renderZeitmodus,
  aufgaben: renderAufgabenwahl,
  gesamtzeit: renderGesamtzeit,
  speichern: renderSpeichern,
  ablauf: renderAblauf,
  abschluss: renderAbschluss
};

/* ----- Seite 1 ----- */

function renderVorlagen() {
  const liste = $("vorlagen-liste");
  leeren(liste);
  zustand.vorlagen.forEach(function (vorlage) {
    liste.appendChild(erstelleVorlagenKarte(vorlage));
  });
}

function erstelleVorlagenKarte(vorlage) {
  const karte = element("li");
  karte.appendChild(element("h2", "", vorlage.name));
  karte.appendChild(element("p", "zeitmodus-text", zeitmodusText(vorlage)));
  const icons = element("div", "icons");
  loeseAufgabenAuf(vorlage.aufgaben).forEach(function (a) { icons.appendChild(erstelleIcon(a)); });
  karte.appendChild(icons);

  const knoepfe = element("div", "karten-knoepfe");
  const laden = element("button", "knopf haupt", "Laden");
  laden.onclick = function () { ladeVorlage(vorlage); };
  const loeschen = element("button", "knopf gefahr", "Löschen");
  loeschen.onclick = function () { loescheVorlage(vorlage.name); };
  knoepfe.appendChild(laden);
  knoepfe.appendChild(loeschen);
  karte.appendChild(knoepfe);
  return karte;
}

function ladeVorlage(vorlage) {
  const aufgaben = loeseAufgabenAuf(vorlage.aufgaben);
  const fehlend = vorlage.aufgaben.length - aufgaben.length;
  setzeEntwurf({
    zeitmodus: vorlage.zeitmodus,
    gesamtMinuten: vorlage.gesamtMinuten,
    vorlesen: vorlage.vorlesen,
    aufgaben: aufgaben
  });
  geheZu("zeitmodus");
  if (fehlend) {
    setzeMeldung((fehlend === 1 ? "Eine Aufgabe" : fehlend + " Aufgaben") +
      " aus dieser Vorlage gibt es nicht mehr. Der Rest wurde geladen.");
  }
}

/* ----- Seite 2 ----- */

function renderZeitmodus() {
  const felder = document.getElementsByName("zeitmodus");
  for (let i = 0; i < felder.length; i++) {
    felder[i].checked = felder[i].value === zustand.entwurf.zeitmodus;
  }
  $("zeitmodus-zurueck").hidden = !zustand.vorlagen.length;
}

/* ----- Seite 3 ----- */

function brauchtMinuten() {
  return zustand.entwurf.zeitmodus === "je_aufgabe";
}

/** Index der ersten Aufgabe ohne gültige Minuten, sonst -1. */
function ersteOhneMinuten() {
  if (!brauchtMinuten()) return -1;
  return zustand.entwurf.aufgaben.findIndex(function (a) { return a.minuten === null; });
}

/** Bearbeitet wird die erste Aufgabe ohne Minuten, sonst die letzte. */
function waehleMinutenIndex() {
  const offen = ersteOhneMinuten();
  zustand.minutenIndex = offen >= 0 ? offen : zustand.entwurf.aufgaben.length - 1;
}

function renderAufgabenwahl() {
  renderReiter();
  renderRaster();
  renderAuswahl();
}

/** Alles außer dem Raster, damit beim Antippen die Kacheln stehen bleiben. */
function renderAuswahl() {
  renderAuswahlLeiste();
  renderMinutenKnoepfe();
  renderAufgabenKnoepfe();
}

/** Ein Reiter je Kategorie im Manifest. */
function renderReiter() {
  const leiste = $("reiter-leiste");
  const scrollStand = leiste.scrollLeft;
  leeren(leiste);
  leseKategorien().forEach(function (kategorie, index) {
    const aktiv = index === zustand.kategorieIndex;
    const reiter = element("button", "reiter", kategorie.kategorie || "Ohne Namen");
    reiter.type = "button";
    reiter.classList.toggle("aktiv", aktiv);
    reiter.setAttribute("aria-pressed", String(aktiv));
    reiter.onclick = function () { waehleKategorie(index); };
    leiste.appendChild(reiter);
  });
  leiste.scrollLeft = scrollStand;
}

function waehleKategorie(index) {
  zustand.kategorieIndex = index;
  renderReiter();
  // Einen angeschnittenen Reiter ganz ins Bild holen
  $("reiter-leiste").children[index].scrollIntoView({ block: "nearest", inline: "nearest" });
  renderRaster();
}

/** Zeigt die Aufgaben der geöffneten Kategorie. */
function renderRaster() {
  const raster = $("aufgaben-raster");
  leeren(raster);
  const aufgaben = leseKategorien()[zustand.kategorieIndex].aufgaben.filter(Boolean);
  if (!aufgaben.length) {
    raster.appendChild(element("p", "raster-leer", "In dieser Kategorie gibt es noch keine Aufgaben."));
  }
  aufgaben.forEach(function (aufgabe) {
    const kachel = element("button", "kachel");
    kachel.type = "button";
    const rahmen = element("span", "kachel-bild");
    rahmen.appendChild(erstelleBild(aufgabe));
    kachel.appendChild(rahmen);
    kachel.appendChild(element("span", "kachel-name", aufgabe.name));
    kachel.onclick = function () { fuegeAufgabeHinzu(aufgabe); };
    raster.appendChild(kachel);
  });
}

function renderAuswahlLeiste() {
  const leiste = $("auswahl-leiste");
  const scrollStand = leiste.scrollLeft;
  leeren(leiste);
  if (!zustand.entwurf.aufgaben.length) {
    leiste.appendChild(element("span", "leiste-leer", "Tippe unten auf die erste Aufgabe."));
    return;
  }
  zustand.entwurf.aufgaben.forEach(function (aufgabe, index) {
    leiste.appendChild(erstelleGewaehlte(aufgabe, index));
  });
  leiste.scrollLeft = scrollStand;
}

function erstelleGewaehlte(aufgabe, index) {
  if (!brauchtMinuten()) {
    const einfach = element("span", "gewaehlt");
    einfach.appendChild(erstelleIcon(aufgabe));
    return einfach;
  }
  // Antippen wählt die Aufgabe aus, um ihre Minuten zu ändern.
  const knopf = element("button", "gewaehlt");
  knopf.type = "button";
  knopf.setAttribute("aria-label", aufgabe.name + ", Minuten ändern");
  knopf.classList.toggle("aktiv", index === zustand.minutenIndex);
  knopf.classList.toggle("fehlt", aufgabe.minuten === null);
  knopf.appendChild(erstelleIcon(aufgabe));
  knopf.appendChild(element("span", "minuten-schild", aufgabe.minuten === null ? "?" : formatiereMinuten(aufgabe.minuten) + " min"));
  knopf.onclick = function () { bearbeiteMinuten(index); };
  return knopf;
}

function renderMinutenKnoepfe() {
  const aufgabe = zustand.entwurf.aufgaben[zustand.minutenIndex];
  const sichtbar = brauchtMinuten() && Boolean(aufgabe);
  $("minuten-zeile").hidden = !sichtbar;
  if (!sichtbar) return;
  $("minuten-text").textContent = "Minuten für „" + aufgabe.name + "“";
  const bereich = $("minuten-knoepfe");
  leeren(bereich);
  MINUTEN_AUSWAHL.forEach(function (minuten) {
    const gewaehlt = minuten === aufgabe.minuten;
    const knopf = element("button", "minuten-knopf", formatiereMinuten(minuten));
    knopf.type = "button";
    knopf.classList.toggle("aktiv", gewaehlt);
    knopf.setAttribute("aria-pressed", String(gewaehlt));
    knopf.onclick = function () { setzeAufgabenMinuten(minuten); };
    bereich.appendChild(knopf);
  });
}

function renderAufgabenKnoepfe() {
  const anzahl = zustand.entwurf.aufgaben.length;
  $("letzte-entfernen").disabled = anzahl === 0;
  $("aufgaben-fertig").disabled = anzahl === 0 || ersteOhneMinuten() >= 0;
}

function bearbeiteMinuten(index) {
  zustand.minutenIndex = index;
  renderAuswahl();
}

function fuegeAufgabeHinzu(aufgabe) {
  const offen = ersteOhneMinuten();
  if (offen >= 0) {
    bearbeiteMinuten(offen);
    setzeMeldung("Bitte wähle zuerst die Minuten aus.", true);
    return;
  }
  setzeMeldung("");
  zustand.entwurf.aufgaben.push({ datei: aufgabe.datei, name: aufgabe.name, minuten: null });
  zustand.minutenIndex = zustand.entwurf.aufgaben.length - 1;
  renderAuswahl();
  $("auswahl-leiste").scrollLeft = $("auswahl-leiste").scrollWidth;
  // Im Querformat scrollt der Kopf mit; die Minutenknöpfe dann ins Bild holen
  if (brauchtMinuten()) $("minuten-zeile").scrollIntoView({ block: "nearest" });
}

function entferneLetzteAufgabe() {
  zustand.entwurf.aufgaben.pop();
  waehleMinutenIndex();
  setzeMeldung("");
  renderAuswahl();
}

function setzeAufgabenMinuten(minuten) {
  zustand.entwurf.aufgaben[zustand.minutenIndex].minuten = minuten;
  setzeMeldung("");
  renderAuswahl();
}

/* ----- Seite 4 ----- */

function renderGesamtzeit() {
  const minuten = zustand.entwurf.gesamtMinuten;
  $("gesamt-minuten").value = minuten === null ? "" : minuten;
  $("gesamtzeit-weiter").disabled = minuten === null;
}

function uebernehmeGesamtMinuten(wert) {
  zustand.entwurf.gesamtMinuten = leseMinuten(wert);
  $("gesamtzeit-weiter").disabled = zustand.entwurf.gesamtMinuten === null;
}

/* ----- Seite 5 ----- */

function renderSpeichern() {
  const entwurf = zustand.entwurf;
  $("zusammenfassung-zeit").textContent = zeitmodusText(entwurf);
  $("vorlesen").checked = entwurf.vorlesen;
  const bereich = $("zusammenfassung-aufgaben");
  leeren(bereich);
  entwurf.aufgaben.forEach(function (aufgabe) {
    const eintrag = element("span", "gewaehlt");
    eintrag.appendChild(erstelleIcon(aufgabe));
    if (brauchtMinuten()) eintrag.appendChild(element("span", "minuten-schild", formatiereMinuten(aufgabe.minuten) + " min"));
    bereich.appendChild(eintrag);
  });
}

/* ==================== 5. Ablauf ==================== */

/** Startet den Ablauf. Muss direkt in einem Klick laufen (Ton und Sprache). */
function startAblauf(konfiguration) {
  const jetzt = Date.now();
  zustand.ablauf = {
    zeitmodus: konfiguration.zeitmodus,
    gesamtMinuten: konfiguration.gesamtMinuten,
    vorlesen: konfiguration.vorlesen,
    aufgaben: loeseAufgabenAuf(konfiguration.aufgaben),
    ergebnisse: [],            // je erledigter Aufgabe "puenktlich" oder "verspaetet"
    index: 0,
    ablaufStart: jetzt,        // Pausen verschieben die Startzeiten nach hinten
    aufgabenStart: jetzt,
    pauseSeit: null,           // Zeitstempel, solange pausiert ist
    menueOffen: false,
    letzterWechsel: jetzt,     // für die Tippsperre
    tonStufe: STUFE_GRUEN,     // letzte Stufe, deren Töne schon erklungen sind
    takt: null,
    gesamtdauer: 0
  };
  bereiteAudioVor();
  sperreZurueckTaste();
  geheZu("ablauf");
  fordereWakeLockAn();
  liesAktuelleAufgabeVor();
  zustand.ablauf.takt = setInterval(aktualisiereZeit, 250);
}

function laeuftAblauf() {
  return zustand.seite === "ablauf" && zustand.ablauf !== null;
}

/** Stoppt alles, was im Hintergrund läuft. */
function beendeAblauf() {
  clearInterval(zustand.ablauf.takt);
  stoppeToene();
  stoppeVorlesen();
  gibWakeLockFrei();
}

function renderAblauf() {
  const ablauf = zustand.ablauf;
  const aufgabe = ablauf.aufgaben[ablauf.index];
  renderUebersicht();
  leeren($("grosses-bild"));
  const bild = erstelleBild(aufgabe);
  bild.onload = passeBreiteAn; // erst jetzt ist das Seitenverhältnis bekannt
  $("grosses-bild").appendChild(bild);
  $("grosser-name").textContent = aufgabe.name;
  $("eltern-menue").hidden = !ablauf.menueOffen;
  $("pause-anzeige").hidden = ablauf.menueOffen || ablauf.pauseSeit === null;
  $("menue-vorherige").disabled = ablauf.index === 0;
  aktualisiereZeit();
}

/** Macht Bild, Zeitbalken und "Fertig" gleich breit, so groß wie der Platz erlaubt. */
function passeBreiteAn() {
  if (!laeuftAblauf()) return;
  const platz = $("grosses-bild");
  const bild = platz.querySelector("img");
  const verhaeltnis = bild && bild.naturalHeight ? bild.naturalWidth / bild.naturalHeight : 1;
  const breite = Math.floor(Math.min(platz.clientWidth, platz.clientHeight * verhaeltnis));
  $("seite-ablauf").style.setProperty("--bildbreite", breite + "px");
}

function renderUebersicht() {
  const ablauf = zustand.ablauf;
  const leiste = $("ablauf-leiste");
  leeren(leiste);
  ablauf.aufgaben.forEach(function (aufgabe, index) {
    const icon = erstelleIcon(aufgabe);
    icon.classList.add("schritt");
    if (index < ablauf.index) icon.appendChild(erstelleAbzeichen(ablauf.ergebnisse[index]));
    else icon.classList.add(index === ablauf.index ? "aktuell" : "kommend");
    leiste.appendChild(icon);
  });
  // Bei vielen Aufgaben die aktuelle in die Mitte der Leiste holen
  const aktuell = leiste.children[ablauf.index];
  const mitte = aktuell.getBoundingClientRect().left - leiste.getBoundingClientRect().left;
  leiste.scrollLeft += mitte - (leiste.clientWidth - aktuell.offsetWidth) / 2;
}

const UHR_SVG =
  '<svg viewBox="0 0 24 24" fill="#fff" stroke="#2a3f58" stroke-width="3" stroke-linecap="round">' +
  '<circle cx="12" cy="12" r="10"/><path d="M12 7v5l4 2" fill="none"/></svg>';
const STERN_SVG =
  '<svg viewBox="0 0 100 100" fill="#f0b429" stroke="#2a3f58" stroke-width="5" stroke-linejoin="round">' +
  '<path d="M50 8 L62 36 L93 39 L70 60 L77 91 L50 75 L23 91 L30 60 L7 39 L38 36 Z"/></svg>';

/** Grüner Haken oder kleine Uhr. */
function erstelleAbzeichen(ergebnis) {
  const abzeichen = element("span", "abzeichen " + ergebnis);
  abzeichen.innerHTML = ergebnis === "verspaetet"
    ? UHR_SVG
    : '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="12" fill="#2f7d4a"/>' +
      '<path d="M6 12.5l4 4 8-9" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/></svg>';
  return abzeichen;
}

/** Tipp auf "Fertig" oder auf das Bild. */
function tippeFertig() {
  const ablauf = zustand.ablauf;
  if (!laeuftAblauf() || ablauf.pauseSeit !== null) return;
  if (Date.now() - ablauf.letzterWechsel < TIPP_SPERRE_MS) return;
  schliesseAufgabeAb();
}

function schliesseAufgabeAb() {
  const ablauf = zustand.ablauf;
  ablauf.ergebnisse[ablauf.index] = istZeitUm() ? "verspaetet" : "puenktlich";
  if (ablauf.index + 1 < ablauf.aufgaben.length) wechsleZuAufgabe(ablauf.index + 1);
  else schliesseAblaufAb();
}

function wechsleZuAufgabe(index) {
  const ablauf = zustand.ablauf;
  ablauf.index = index;
  ablauf.ergebnisse.length = index;
  ablauf.aufgabenStart = Date.now();
  ablauf.letzterWechsel = Date.now();
  if (ablauf.zeitmodus === "je_aufgabe") {
    ablauf.tonStufe = STUFE_GRUEN;
    stoppeToene();
  }
  render();
  liesAktuelleAufgabeVor();
}

/** Die Zurück-Taste von Android soll den Ablauf nicht beenden. */
function sperreZurueckTaste() {
  if (!history.state || !history.state.ablauf) history.pushState({ ablauf: true }, "");
}

/* ==================== 6. Zeitanzeige ==================== */

/** Vergangene Millisekunden seit einem Startzeitpunkt; steht in der Pause still. */
function vergangenSeit(start) {
  const pauseSeit = zustand.ablauf.pauseSeit;
  return (pauseSeit === null ? Date.now() : pauseSeit) - start;
}

/** Zeitlimit und vergangene Zeit; null ohne Zeitvorgabe. */
function leseUhr() {
  const ablauf = zustand.ablauf;
  if (ablauf.zeitmodus === "gesamt") {
    return { limit: ablauf.gesamtMinuten * MINUTE, vergangen: vergangenSeit(ablauf.ablaufStart) };
  }
  if (ablauf.zeitmodus === "je_aufgabe") {
    const minuten = ablauf.aufgaben[ablauf.index].minuten;
    return { limit: minuten * MINUTE, vergangen: vergangenSeit(ablauf.aufgabenStart) };
  }
  return null;
}

function istZeitUm() {
  const uhr = leseUhr();
  return uhr !== null && uhr.vergangen >= uhr.limit;
}

/** Wird viermal pro Sekunde aufgerufen; gerechnet wird mit Zeitstempeln. */
function aktualisiereZeit() {
  if (!laeuftAblauf()) return;
  const uhr = leseUhr();
  $("zeit").hidden = uhr === null;
  $("zeit-hinweis").hidden = zustand.ablauf.zeitmodus !== "gesamt" || !istZeitUm();
  passeBreiteAn(); // Hinweis und Balken verändern den Platz für das Bild
  if (uhr === null) return;
  renderBalken(uhr);
  if (zustand.ablauf.pauseSeit === null) spieleFaelligeToene(uhr);
}

/** Stufe der Restzeit, siehe Konstanten STUFE_... */
function ermittleStufe(uhr) {
  const anteil = (uhr.limit - uhr.vergangen) / uhr.limit;
  if (anteil <= 0) return STUFE_ZEIT_UM;
  if (anteil < 0.1) return STUFE_ROT;
  if (anteil < 0.33) return STUFE_GELB;
  if (anteil < 0.5) return STUFE_HALB;
  return STUFE_GRUEN;
}

function renderBalken(uhr) {
  const rest = uhr.limit - uhr.vergangen;
  const anteil = rest / uhr.limit;
  const stufe = ermittleStufe(uhr);
  const fuellung = $("balken-fuellung");
  // Nach Ablauf ist der ganze Balken rot statt unsichtbar leer.
  fuellung.style.width = (anteil > 0 ? Math.min(anteil, 1) * 100 : 100) + "%";
  fuellung.classList.toggle("gelb", stufe === STUFE_GELB);
  fuellung.classList.toggle("rot", stufe >= STUFE_ROT);
  $("restzeit").textContent = formatiereRestzeit(rest);
}

function formatiereRestzeit(millisekunden) {
  const sekunden = Math.ceil(millisekunden / 1000);
  const betrag = Math.abs(sekunden);
  return (sekunden < 0 ? "-" : "") + zweistellig(Math.floor(betrag / 60)) + ":" + zweistellig(betrag % 60);
}

function zweistellig(zahl) {
  return zahl < 10 ? "0" + zahl : String(zahl);
}

/** Spielt beim Wechsel in eine neue Stufe einmalig die passenden Töne. */
function spieleFaelligeToene(uhr) {
  const ablauf = zustand.ablauf;
  const stufe = ermittleStufe(uhr);
  if (stufe <= ablauf.tonStufe) return;
  ablauf.tonStufe = stufe;
  if (stufe === STUFE_HALB) spieleKurzeToene(TOENE_BEI_HALB);
  else if (stufe === STUFE_GELB) spieleKurzeToene(TOENE_BEI_GELB);
  else if (stufe === STUFE_ROT) spieleKurzeToene(TOENE_BEI_ROT);
  else spieleZeitendeTon();
}

/* ==================== 7. Töne, Vorlesen, Wake Lock ==================== */

let audio = null;             // AudioContext, wird beim Start angelegt
let aktiveToene = [];         // geplante und klingende Oszillatoren
let aktuelleAusgabe = null;   // Referenz halten, sonst bricht Chrome manchmal ab
let wakeLock = null;

function bereiteAudioVor() {
  try {
    if (!audio) audio = new (window.AudioContext || window.webkitAudioContext)();
    if (audio.state !== "running") audio.resume();
  } catch (fehler) {
    audio = null; // ohne Ton geht der Ablauf trotzdem
  }
}

/** Ein weicher Sinuston, der sanft ein- und ausklingt. */
function spieleTon(frequenz, startIn, dauer) {
  if (!audio) return;
  const beginn = audio.currentTime + startIn;
  const oszillator = audio.createOscillator();
  const lautstaerke = audio.createGain();
  oszillator.type = "sine";
  oszillator.frequency.value = frequenz;
  lautstaerke.gain.setValueAtTime(0.0001, beginn);
  lautstaerke.gain.linearRampToValueAtTime(0.3, beginn + 0.05);
  lautstaerke.gain.exponentialRampToValueAtTime(0.0001, beginn + dauer);
  oszillator.connect(lautstaerke);
  lautstaerke.connect(audio.destination);
  oszillator.onended = function () {
    aktiveToene = aktiveToene.filter(function (ton) { return ton !== oszillator; });
  };
  oszillator.start(beginn);
  oszillator.stop(beginn + dauer);
  aktiveToene.push(oszillator);
}

function spieleKurzeToene(anzahl) {
  bereiteAudioVor();
  for (let i = 0; i < anzahl; i++) spieleTon(660, i * TON_ABSTAND_S, TON_DAUER_S);
}

function spieleZeitendeTon() {
  bereiteAudioVor();
  spieleTon(523, 0, 0.9);
  spieleTon(392, 0.5, 1.2);
}

/** Kleine Fanfare für die Feier am Schluss. */
function spieleJubel() {
  bereiteAudioVor();
  [523, 659, 784, 1047, 784, 1047].forEach(function (frequenz, i) { spieleTon(frequenz, i * 0.16, 0.3); });
  [523, 659, 784].forEach(function (frequenz) { spieleTon(frequenz, 1.1, 1.4); });
  [1319, 1568, 2093].forEach(function (frequenz, i) { spieleTon(frequenz, 1.5 + i * 0.14, 0.5); });
}

function stoppeToene() {
  aktiveToene.forEach(function (ton) {
    try { ton.stop(); } catch (fehler) { /* war schon beendet */ }
  });
  aktiveToene = [];
}

function liesAktuelleAufgabeVor() {
  const ablauf = zustand.ablauf;
  if (!ablauf.vorlesen) return;
  try {
    stoppeVorlesen();
    aktuelleAusgabe = new SpeechSynthesisUtterance(ablauf.aufgaben[ablauf.index].name);
    aktuelleAusgabe.lang = "de-DE";
    window.speechSynthesis.speak(aktuelleAusgabe);
  } catch (fehler) { /* keine Sprachausgabe verfügbar: still weitermachen */ }
}

function stoppeVorlesen() {
  try {
    const sprache = window.speechSynthesis;
    if (sprache.speaking || sprache.pending) sprache.cancel();
  } catch (fehler) { /* keine Sprachausgabe verfügbar */ }
}

/** Hält den Bildschirm wach. Fehlt die API, passiert nichts. */
async function fordereWakeLockAn() {
  try {
    const sperre = await navigator.wakeLock.request("screen");
    if (!laeuftAblauf() || wakeLock) { // Ablauf inzwischen beendet oder doppelt angefordert
      sperre.release();
      return;
    }
    wakeLock = sperre;
    sperre.addEventListener("release", function () {
      if (wakeLock === sperre) wakeLock = null;
    });
  } catch (fehler) { /* nicht unterstützt oder abgelehnt */ }
}

function gibWakeLockFrei() {
  try {
    if (wakeLock) wakeLock.release();
  } catch (fehler) { /* war schon freigegeben */ }
  wakeLock = null;
}

/* ==================== 8. Eltern-Menü ==================== */

function pausiere() {
  if (zustand.ablauf.pauseSeit === null) zustand.ablauf.pauseSeit = Date.now();
  stoppeToene();
  stoppeVorlesen();
}

/** Verschiebt die Startzeiten um die Pausendauer, damit die Uhr dort weiterläuft. */
function setzeFort() {
  const ablauf = zustand.ablauf;
  if (ablauf.pauseSeit === null) return;
  const dauer = Date.now() - ablauf.pauseSeit;
  ablauf.ablaufStart += dauer;
  ablauf.aufgabenStart += dauer;
  ablauf.pauseSeit = null;
}

function oeffneMenue() {
  if (!laeuftAblauf()) return;
  pausiere();
  zustand.ablauf.menueOffen = true;
  render();
}

function schliesseMenue(pausiertBleiben) {
  zustand.ablauf.menueOffen = false;
  if (!pausiertBleiben) setzeFort();
  render();
}

function menueVorherige() {
  schliesseMenue();
  wechsleZuAufgabe(zustand.ablauf.index - 1);
}

function menueNaechste() {
  schliesseMenue();
  schliesseAufgabeAb();
}

function menueAbbrechen() {
  if (!window.confirm("Ablauf wirklich abbrechen?")) return;
  beendeAblauf();
  zustand.ablauf = null;
  geheZu("speichern");
}

/** Öffnet das Menü erst nach langem Drücken der Ecke. */
function verbindeElternEcke() {
  const ecke = $("eltern-ecke");
  let timer = null;
  function loslassen() { clearTimeout(timer); }
  ecke.addEventListener("pointerdown", function () {
    clearTimeout(timer);
    timer = setTimeout(oeffneMenue, ECKE_HALTEN_MS);
  });
  ["pointerup", "pointercancel", "pointerleave"].forEach(function (name) {
    ecke.addEventListener(name, loslassen);
  });
}

/* ==================== 9. Abschluss ==================== */

function schliesseAblaufAb() {
  zustand.ablauf.letzterWechsel = Date.now();
  zustand.ablauf.gesamtdauer = vergangenSeit(zustand.ablauf.ablaufStart);
  beendeAblauf();
  geheZu("abschluss");
  if (warAllesPuenktlich()) spieleJubel();
}

function warAllesPuenktlich() {
  return zustand.ablauf.ergebnisse.every(function (e) { return e === "puenktlich"; });
}

/** Ein Doppeltipp auf "Fertig" soll die Lobseite nicht gleich wieder schließen. */
function verlasseAbschluss() {
  if (Date.now() - zustand.ablauf.letzterWechsel < TIPP_SPERRE_MS) return;
  stoppeToene();
  beginneNeu();
}

/** Feier, wenn alles in der Zeit war; sonst Sterne und Uhren ohne Konfetti. */
function renderAbschluss() {
  const feier = warAllesPuenktlich();
  $("seite-abschluss").classList.toggle("feier", feier);
  $("lob").textContent = feier ? "Super gemacht!" : "Geschafft!";
  $("gesamtdauer").textContent = "Gesamtzeit: " + formatiereDauer(zustand.ablauf.gesamtdauer);
  renderErgebnisse(feier);
  leeren($("konfetti"));
  if (feier) renderKonfetti();
}

/** Ein Stern je pünktlicher, eine Uhr je verspäteter Aufgabe, in Reihenfolge. */
function renderErgebnisse(feier) {
  const ergebnisse = zustand.ablauf.ergebnisse;
  const bereich = $("ergebnisse");
  leeren(bereich);
  bereich.style.setProperty("--groesse", symbolGroesse(ergebnisse.length) + "px");
  ergebnisse.forEach(function (ergebnis, index) {
    const symbol = element("span", "ergebnis " + ergebnis);
    symbol.innerHTML = ergebnis === "verspaetet" ? UHR_SVG : STERN_SVG;
    symbol.style.setProperty("--richtung", index % 2 ? "-1" : "1");
    symbol.style.animationDelay = index * (feier ? 0.35 : 0.2) + "s";
    bereich.appendChild(symbol);
  });
  const sterne = ergebnisse.filter(function (e) { return e === "puenktlich"; }).length;
  bereich.setAttribute("aria-label", "Sterne: " + sterne + ", Uhren: " + (ergebnisse.length - sterne));
}

/** Je mehr Aufgaben, desto kleiner die Symbole, damit alle Platz haben. */
function symbolGroesse(anzahl) {
  if (anzahl === 1) return 150;
  if (anzahl <= 3) return 90;
  if (anzahl <= 9) return 68;
  if (anzahl <= 24) return 44;
  return 28;
}

function formatiereDauer(millisekunden) {
  const gesamt = Math.round(millisekunden / 1000);
  const minuten = Math.floor(gesamt / 60);
  const sekunden = gesamt % 60;
  const teile = [];
  if (minuten) teile.push(minuten + (minuten === 1 ? " Minute" : " Minuten"));
  if (sekunden || !minuten) teile.push(sekunden + (sekunden === 1 ? " Sekunde" : " Sekunden"));
  return teile.join(" und ");
}

function renderKonfetti() {
  const farben = ["#f0b429", "#cf4436", "#45a266", "#5b93c7", "#8f6bb3"];
  const flaeche = $("konfetti");
  for (let i = 0; i < 50; i++) {
    const schnipsel = element("i");
    schnipsel.style.left = Math.random() * 100 + "%";
    schnipsel.style.background = farben[i % farben.length];
    schnipsel.style.animationDelay = Math.random() * 4 + "s";
    schnipsel.style.animationDuration = 3 + Math.random() * 3 + "s";
    flaeche.appendChild(schnipsel);
  }
}

/* ==================== 10. Ereignisse und Programmstart ==================== */

function beiKlick(id, funktion) {
  $(id).addEventListener("click", function () { funktion(); });
}

function verbindeEinrichtung() {
  beiKlick("neue-vorlage", function () {
    setzeEntwurf(neuerEntwurf());
    geheZu("zeitmodus");
  });
  document.querySelectorAll("[data-zurueck]").forEach(function (knopf) {
    knopf.addEventListener("click", function () { blaettere(-1); });
  });
  document.querySelectorAll("[data-weiter]").forEach(function (knopf) {
    knopf.addEventListener("click", function () { blaettere(1); });
  });
  document.getElementsByName("zeitmodus").forEach(function (feld) {
    feld.addEventListener("change", function () { zustand.entwurf.zeitmodus = feld.value; });
  });
  beiKlick("letzte-entfernen", entferneLetzteAufgabe);
  $("gesamt-minuten").addEventListener("input", function () { uebernehmeGesamtMinuten(this.value); });
  $("vorlesen").addEventListener("change", function () { zustand.entwurf.vorlesen = this.checked; });
  $("vorlagen-name").addEventListener("input", function () { setzeMeldung(""); });
  $("speichern-formular").addEventListener("submit", function (ereignis) {
    ereignis.preventDefault();
    speichereAlsVorlage($("vorlagen-name").value);
  });
  beiKlick("start", function () { startAblauf(erstelleKonfiguration()); });
}

function verbindeAblauf() {
  beiKlick("fertig", tippeFertig);
  beiKlick("aktuelle-aufgabe", tippeFertig);
  beiKlick("fortsetzen", function () { schliesseMenue(false); });
  beiKlick("menue-pause", function () { schliesseMenue(true); });
  beiKlick("menue-vorherige", menueVorherige);
  beiKlick("menue-naechste", menueNaechste);
  beiKlick("menue-abbrechen", menueAbbrechen);
  beiKlick("menue-schliessen", function () { schliesseMenue(false); });
  beiKlick("zum-anfang", verlasseAbschluss);
  verbindeElternEcke();
  // Langes Drücken auf Bilder soll kein Browser-Menü öffnen
  $("seite-ablauf").addEventListener("contextmenu", function (e) { e.preventDefault(); });
  window.addEventListener("resize", passeBreiteAn);
  window.addEventListener("popstate", function () {
    if (laeuftAblauf()) sperreZurueckTaste();
  });
  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState !== "visible" || !laeuftAblauf()) return;
    fordereWakeLockAn();
    aktualisiereZeit();
  });
}

function starteApp() {
  if (!leseManifest().length) {
    zustand.seite = "fehler";
    render();
    return;
  }
  verbindeEinrichtung();
  verbindeAblauf();
  beginneNeu();
}

starteApp();
