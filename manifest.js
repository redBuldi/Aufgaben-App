/* Aufgaben, sortiert nach Kategorien.
 *
 * Jede Kategorie wird auf der Seite "Aufgaben wählen" ein eigener Reiter.
 * Die Reihenfolge hier ist auch die Reihenfolge in der App.
 *
 * datei:                Unterordner und Dateiname, genau wie im Ordner "Bilder"
 *                       (auch Groß- und Kleinschreibung), z. B. "Waschen/toilette.jpg".
 *                       Ein Bild darf in mehreren Kategorien vorkommen.
 * Aufgabe verschieben:  die ganze Zeile { datei: ..., name: ... } in eine andere
 *                       Kategorie setzen. Das Bild kann in seinem Ordner bleiben.
 * Neue Kategorie:       einen Block von { kategorie: ... bis ]}, kopieren und anpassen.
 * Wichtig:              Einträge und Blöcke mit einem Komma trennen.
 */
const AUFGABEN = [

  { kategorie: "Waschen", aufgaben: [
    { datei: "Waschen/toilette.jpg", name: "Auf die Toilette gehen" },
    { datei: "Waschen/haendewaschen.jpg", name: "Hände waschen" },
    { datei: "Waschen/tabletten_nehmen.jpg", name: "Tabletten nehmen" },
    { datei: "Waschen/zahnpasta.jpg", name: "Zahnpasta auf die Zahnbürste" },
    { datei: "Waschen/zaehneputzen.jpg", name: "Zähne putzen" },
    { datei: "Waschen/zaehne_nachputzen_lassen.jpg", name: "Zähne nachputzen lassen" },
    { datei: "Waschen/mund_waschen.jpg", name: "Mund waschen" },
    { datei: "Waschen/zahnbuerste_und_zahnpasta_wegraeumen.jpg", name: "Zahnbürste und Zahnpasta wegräumen" },
    { datei: "Waschen/haarekaemmen.jpg", name: "Haare kämmen" },
    { datei: "Waschen/haare_nachkaemmen_lassen.jpg", name: "Haare nachkämmen lassen" },
    { datei: "Waschen/haarbuerste_wegraeumen.jpg", name: "Haarbürste wegräumen" },
    { datei: "Waschen/handtuch_aufhängen.jpg", name: "Handtuch aufhängen" },
  ]},

  { kategorie: "Anziehen", aufgaben: [
    { datei: "Anziehen/windel.jpg", name: "Windel anziehen" },
    { datei: "Anziehen/unterhose.jpg", name: "Unterhose anziehen" },
    { datei: "Anziehen/unterhemd.jpg", name: "Unterhemd anziehen" },
    { datei: "Anziehen/tshirt.jpg", name: "T-Shirt anziehen" },
    { datei: "Anziehen/pullover.jpg", name: "Pullover anziehen" },
    { datei: "Anziehen/hose.jpg", name: "Hose anziehen" },
    { datei: "Anziehen/socken.jpg", name: "Socken anziehen" },
    { datei: "Anziehen/kleid.jpg", name: "Kleid anziehen" },
    { datei: "Anziehen/pyjama.jpg", name: "Schlafanzug anziehen" },
    { datei: "Anziehen/schuhe.jpg", name: "Schuhe anziehen" },
    { datei: "Anziehen/muetze_und_schal.jpg", name: "Mütze und Schal anziehen" },
    { datei: "Anziehen/jacke.jpg", name: "Jacke anziehen" },
  ]},

  // Nutzt größtenteils dieselben Bilder wie "Anziehen"
  { kategorie: "Ausziehen", aufgaben: [
    { datei: "Anziehen/hose.jpg", name: "Hose ausziehen" },
    { datei: "Anziehen/unterhose.jpg", name: "Unterhose ausziehen" },
    { datei: "Anziehen/socken.jpg", name: "Socken ausziehen" },
    { datei: "Anziehen/pullover.jpg", name: "Pullover ausziehen" },
    { datei: "Anziehen/tshirt.jpg", name: "T-Shirt ausziehen" },
    { datei: "Anziehen/unterhemd.jpg", name: "Unterhemd ausziehen" },
    { datei: "Anziehen/pyjama.jpg", name: "Schlafanzug ausziehen" },
    { datei: "Anziehen/windel.jpg", name: "Windel ausziehen" },
    { datei: "Anziehen/kleid.jpg", name: "Kleid ausziehen" },
    { datei: "Ausziehen/Klamotten_auf_stuhl.jpg", name: "Kleidung auf den Stuhl legen" },
  ]},

  { kategorie: "Aufräumen", aufgaben: [
    { datei: "Aufräumen/lego.jpg", name: "Lego aufräumen" },
    { datei: "Aufräumen/playmobil.jpg", name: "Playmobil aufräumen" },
    { datei: "Aufräumen/playmboilgroß.jpg", name: "Playmobil-Häuser aufräumen" },
    { datei: "Aufräumen/barbie_wegräumen.jpg", name: "Barbie wegräumen" },
    { datei: "Aufräumen/pollypocket_wegraeumen.jpg", name: "Polly Pocket wegräumen" },
    { datei: "Aufräumen/Stall_wegraeumen.jpg", name: "Stall wegräumen" },
    { datei: "Aufräumen/arztsachen_wegraeumen.jpg", name: "Arztsachen wegräumen" },
    { datei: "Aufräumen/verkleidungssachen_wegraeumen.jpg", name: "Verkleidung wegräumen" },
    { datei: "Aufräumen/sofe_wegraeumen.jpg", name: "Sofa wegräumen" },
    { datei: "Aufräumen/stifte.jpg", name: "Stifte und Scheren aufräumen" },
    { datei: "Aufräumen/bastelsachen.jpg", name: "Bastelsachen wegräumen" },
    { datei: "Aufräumen/bilder_und_basteleien.jpg", name: "Bilder und Basteleien wegräumen" },
    { datei: "Aufräumen/papierschnipsel_in_muell.jpg", name: "Papierschnipsel in den Müll" },
  ]},

];
