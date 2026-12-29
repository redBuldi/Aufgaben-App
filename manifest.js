/* Aufgaben, sortiert nach Kategorien.
 *
 * Jede Kategorie wird auf der Seite "Aufgaben wählen" ein eigener Reiter.
 * Die Reihenfolge hier ist auch die Reihenfolge in der App.
 *
 * Aufgabe verschieben:  die ganze Zeile { datei: ..., name: ... } in eine andere
 *                       Kategorie setzen.
 * Neue Kategorie:       einen Block von { kategorie: ... bis ]}, kopieren und anpassen.
 * Wichtig:              Einträge und Blöcke mit einem Komma trennen. Den Dateinamen
 *                       genau wie im Ordner "Bilder" schreiben.
 */
const AUFGABEN = [

  { kategorie: "Waschen", aufgaben: [
    { datei: "haendewaschen.jpg", name: "Hände waschen" },
    { datei: "zahnpasta.jpg", name: "Zahnpasta auf die Zahnbürste" },
    { datei: "zaehneputzen.jpg", name: "Zähne putzen" },
    { datei: "haarekaemmen.jpg", name: "Haare kämmen" },
  ]},

  { kategorie: "Anziehen", aufgaben: [
    { datei: "windel.jpg", name: "Windel anziehen" },
    { datei: "unterhose.jpg", name: "Unterhose anziehen" },
    { datei: "unterhemd.jpg", name: "Unterhemd anziehen" },
    { datei: "socken.jpg", name: "Socken anziehen" },
    { datei: "hose.jpg", name: "Hose anziehen" },
    { datei: "hose.jpg", name: "Hose ausziehen" },
    { datei: "tshirt.jpg", name: "T-Shirt anziehen" },
    { datei: "pullover.jpg", name: "Pullover anziehen" },
    { datei: "kleid.jpg", name: "Kleid anziehen" },
    { datei: "pyjama.jpg", name: "Schlafanzug anziehen" },
  ]},

  { kategorie: "Aufräumen", aufgaben: [
    { datei: "lego.jpg", name: "Lego aufräumen" },
    { datei: "playmobil.jpg", name: "Playmobil aufräumen" },
    { datei: "playmboilgroß.jpg", name: "Playmobil-Häuser aufräumen" },
    { datei: "stifte.jpg", name: "Stifte und Scheren aufräumen" },
  ]},

];
