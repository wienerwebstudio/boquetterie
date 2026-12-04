/**
 * "Strauß selbst binden" (/strauss-binden): the bouquet configurator.
 * Flower, group and paper names are keyed by their id in content/configurator.json; German
 * shows the names from that document (editable in the admin), other languages these.
 */
const configurator = {
  metaTitle: "Strauß selbst binden – Blumen einzeln auswählen",
  metaDescription: "Stell deinen Strauß selbst zusammen: Papier wählen, Blumen einzeln aussuchen – wir binden ihn frisch von Hand und liefern in Wien.",
  eyebrow: "Dein Strauß",
  title: "Strauß selbst binden",
  intro: "Wähle das Papier und stell deine Blumen zusammen. Wir binden den Strauß frisch von Hand.",
  previewBanner: "Vorschau – nur für euch sichtbar. Kund:innen sehen diese Seite erst, wenn der Konfigurator im Admin eingeschaltet ist.",
  pricesMissing: "Die Preise sind noch nicht vollständig hinterlegt. Bestellen ist erst danach möglich.",

  steps: {
    label: "Schritte",
    paper: "Papier",
    flowers: "Blumen",
    summary: "Fertig",
  },

  paper: {
    title: "Wähle dein Papier",
    group: "Papier",
    included: "inklusive",
  },

  flowers: {
    title: "Stell deine Blumen zusammen",
    groups: "Blumenarten",
    perStem: "{price} / Stiel",
    priceMissing: "Preis folgt",
    add: "{name} hinzufügen",
    remove: "{name} entfernen",
    inBouquet: "{count} im Strauß",
    count: { one: "{count} Stiel", other: "{count} Stiele" },
    range: "mind. {min}, max. {max}",
    needMore: { one: "Noch {count} Stiel bis zum Minimum", other: "Noch {count} Stiele bis zum Minimum" },
    maxReached: "Maximum erreicht",
    empty: "Noch keine Blumen gewählt",
    clear: "Auswahl leeren",
    greenNote: "Grün zählt nicht zur Stielzahl.",
  },

  summary: {
    title: "Dein Strauß",
    paperLine: "Papier {name}",
    binding: "Binden von Hand",
    total: "Gesamt",
    edit: "Ändern",
    note: "Die Vorschau ist eine Illustration. Wir binden deinen Strauß von Hand – Farbe und Form können je nach Saison leicht abweichen.",
    substitute: "Ist eine Blume am Liefertag nicht verfügbar, ersetzt unsere Partnerfloristik sie durch eine ähnliche in gleicher Farbwelt.",
    wish: "Wunsch an die Floristik (optional)",
    wishPlaceholder: "z. B. eher rund gebunden",
  },

  bar: {
    parts: "{stems} + Papier + Binden",
    toFlowers: "Weiter zu den Blumen",
    next: "Weiter",
    back: "Zurück",
    addToCart: "In den Warenkorb",
    plusDelivery: "zzgl. Lieferung",
  },

  preview: {
    label: "Vorschau deines Straußes",
    alt: "Strauß im Papier {paper} mit {list}",
    altEmpty: "Papier {paper}, noch ohne Blumen",
  },

  cart: {
    name: "Strauß selbst gebunden",
    added: "Dein selbst gebundener Strauß liegt im Warenkorb.",
  },

  teaser: {
    eyebrow: "Selbst gestalten",
    title: "Strauß selbst binden",
    text: "Papier wählen, Blumen einzeln aussuchen – wir binden deinen Strauß frisch von Hand.",
    cta: "Jetzt zusammenstellen",
  },

  groups: {
    rosen: "Rosen",
    gerbera: "Gerbera",
    lilien: "Lilien",
    inkalilien: "Inkalilien",
    nelken: "Nelken",
    chrysanthemen: "Chrysanthemen",
    santini: "Santini",
    besondere: "Besondere",
    gruen: "Grün",
    deko: "Deko",
  },

  papers: {
    kraft: "Kraft",
  },

  names: {
    "rose-dunkelrot": "Rose Dunkelrot",
    "rose-pink": "Rose Pink",
    "rose-rosa-gefuellt": "Rose Rosa, gefüllt",
    "rose-cremeweiss": "Rose Cremeweiß",
    "rose-creme-rosa-rand": "Rose Creme mit rosa Rand",
    "rose-orange-roter-rand": "Rose Orange mit rotem Rand",
    "sprayrose-apricot": "Sprayrose Apricot",
    "sprayrose-dunkelrot": "Sprayrose Dunkelrot",
    "gerbera-rot": "Gerbera Rot",
    "gerbera-orange": "Gerbera Orange",
    "gerbera-gelb": "Gerbera Gelb",
    "gerbera-rosa": "Gerbera Rosa",
    "gerbera-cremegelb-rosa-mitte": "Gerbera Cremegelb mit rosa Mitte",
    "gerbera-weiss": "Gerbera Weiß",
    "lilie-weiss": "Lilie Weiß",
    "lilie-rosa": "Lilie Rosa",
    "lilie-korallorange": "Lilie Korallorange",
    "inkalilie-lila": "Inkalilie Lila",
    "inkalilie-cremeweiss": "Inkalilie Cremeweiß",
    "inkalilie-orange": "Inkalilie Orange",
    "nelke-rot": "Nelke Rot",
    "nelke-cremeweiss": "Nelke Cremeweiß",
    "nelke-weiss-pinker-rand": "Nelke Weiß mit pinkem Rand",
    "nelke-rosa-creme": "Nelke Rosa-Creme",
    "chrysantheme-weiss-gruene-mitte": "Chrysantheme Weiß",
    "chrysantheme-gelb-gruene-mitte": "Chrysantheme Gelb",
    "chrysantheme-dunkelrot-gelbe-mitte": "Chrysantheme Dunkelrot",
    "chrysantheme-violett-weisser-rand": "Chrysantheme Violett mit weißem Rand",
    "chrysantheme-gefuellt-weiss": "Chrysantheme Weiß, gefüllt",
    "chrysantheme-gefuellt-flieder": "Chrysantheme Flieder, gefüllt",
    "santini-mauve": "Santini Mauve",
    "santini-purpur": "Santini Purpur",
    "santini-limettengruen": "Santini Limettengrün",
    "santini-hellrosa": "Santini Hellrosa",
    "santini-gelb": "Santini Gelb",
    "santini-weiss-gruene-mitte": "Santini Weiß",
    "lisianthus-cremeweiss": "Lisianthus Cremeweiß",
    "levkoje-weiss": "Levkoje Weiß",
    "levkoje-pink": "Levkoje Pink",
    "glockenblume-violett": "Glockenblume Violett",
    "distel-blau": "Distel Blau",
    "nadelkissenprotea-korallorange": "Nadelkissen-Protea Korallorange",
    "leucadendron-bordeaux": "Leucadendron Bordeaux",
    "anthurie-rot": "Anthurie Rot",
    "wachsblume-zartrosa": "Wachsblume Zartrosa",
    "goldrute-gelb": "Goldrute Gelb",
    "limonium-rosa-flieder": "Limonium Rosa-Flieder",
    "ilex-orange": "Ilex Orange",
    "ilex-rot": "Ilex Rot",
    "eukalyptus": "Eukalyptus",
    "schleierkraut-weiss": "Schleierkraut Weiß",
    "bindegruen-schmalblaettrig": "Bindegrün",
    "herzstecker-rot": "Herzstecker Rot",
    "glitzerkugel-stecker-gold": "Glitzerkugel Gold",
  },
};

export default configurator;
