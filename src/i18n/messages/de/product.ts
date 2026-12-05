/** UI texts – product page: configurator, delivery date, gallery, details, reviews (German source). */
const product = {
  notFound: "Produkt nicht gefunden",
  /** Small word before the lowest price ("ab 39 €"). */
  priceFrom: "ab",

  size: {
    title: "Größe wählen",
    recommended: "Empfohlen",
    soldOut: "Ausverkauft",
  },

  color: {
    title: "Farbe wählen",
    required: "(Pflicht)",
    notChosen: "Noch nicht gewählt",
    error: "Bitte wähle eine Farbe.",
  },

  delivery: {
    title: "Wann sollen die Blumen ankommen?",
    formLabel: "Lieferprüfung",
    postalCodeLabel: "Postleitzahl des Empfängers",
    postalCodePlaceholder: "PLZ des Empfängers",
    check: "Prüfen",
    prompt: "PLZ eingeben, um Lieferdatum zu wählen",
    notAvailable: "Leider liefern wir an {plz} noch nicht.",
    notAvailableHint: "Alle aktuellen Gebiete findest du unter {link}. Für eine andere Empfängeradresse einfach eine neue PLZ eingeben.",
    deliveryLink: "Lieferung & Versand",
    available: "Wir liefern an diese Adresse.",
    fee: "Lieferung nach {plz} {region}: {fee}",
    free: "gratis",
    freeFrom: "gratis ab {price}",
    dateGroup: "Lieferdatum",
    today: "Heute",
    orderUntil: "bis {time} Uhr bestellen",
    tomorrow: "Morgen",
    chooseDate: "Datum wählen",
    openCalendar: "Kalender öffnen",
    deliveryOn: "Lieferung am {date}",
    todaySuffix: "· heute",
    noDays: "Derzeit sind keine Liefertage verfügbar.",
  },

  calendar: {
    previousMonth: "Vorheriger Monat",
    nextMonth: "Nächster Monat",
    weekdays: {
      mon: { short: "Mo", long: "Montag" },
      tue: { short: "Di", long: "Dienstag" },
      wed: { short: "Mi", long: "Mittwoch" },
      thu: { short: "Do", long: "Donnerstag" },
      fri: { short: "Fr", long: "Freitag" },
      sat: { short: "Sa", long: "Samstag" },
      sun: { short: "So", long: "Sonntag" },
    },
    daySameDay: "{date}, heute lieferbar",
    dayAvailable: "{date}, lieferbar",
    dayUnavailable: "{date}, nicht lieferbar",
    legendSameDay: "Heute lieferbar",
    legendToday: "Heute",
    legendUnavailable: "Ausgegraute Tage sind nicht lieferbar.",
  },

  card: {
    unavailableTitle: "Persönliche Grußkarte",
    unavailableText: "Dein Strauß wird vorerst ohne Karte geliefert.",
    comingSoon: "Kommt bald!",
    addMessage: "Persönliche Nachricht hinzufügen",
    included: "Grußkarte inklusive",
    handwritten: "Handgeschriebene Grußkarte",
    saved: "Nachricht gespeichert",
    messageLabel: "Deine Nachricht",
    messagePlaceholder: "Alles Liebe zum Geburtstag …",
    maxChars: "Maximal {max} Zeichen.",
    senderGroup: "Absender",
    showSender: "Absender anzeigen",
    anonymous: "Ohne Namen senden",
    senderName: "Dein Name",
    optional: "(optional)",
    senderPlaceholder: "z. B. Anna",
  },

  extras: {
    title: "Noch etwas dazu?",
    deliveredTogether: "Wird gemeinsam geliefert",
    addLabel: "{name} für {price} hinzufügen",
    add: "Hinzufügen",
    quantity: "{name} Anzahl",
    less: "{name}: eins weniger",
    more: "{name}: eins mehr",
  },

  floristNote: {
    title: "Wünsche an unsere Florist:innen",
    optional: "(optional)",
    hint: "Kleine Änderungen am Strauß, z. B. „statt gelber bitte weiße Rosen“. Wir setzen sie um, wenn die Blumen verfügbar sind. Hinweise für die Lieferung gibst du im Checkout an.",
    placeholder: "Dein Wunsch an die Floristik",
  },

  cta: {
    total: "Gesamt",
    comingSoon: "Bald bestellbar",
    unavailable: "Derzeit nicht verfügbar",
    addToCart: "In den Warenkorb",
    fresh: "Frisch gebunden",
    cardIncluded: "Grußkarte inklusive",
    securePayment: "Sichere Zahlung",
    /** Screen-reader announcement; {options} = size (and colour). */
    added: "{name} ({options}) wurde in den Warenkorb gelegt.",
  },

  gallery: {
    kinds: {
      front: "Vorderansicht",
      detail: "Detail",
      size: "Größenvergleich",
      packaging: "Verpackung",
      lifestyle: "Ambiente",
    },
    status: "Bild {index} von {total}: {alt}",
    carousel: "Karussell",
    imagesOf: "Bilder von {name}",
    slide: "Bild",
    slideOf: "{index} von {total}",
    choose: "Bild auswählen",
    show: "{label} anzeigen",
    thumb: "{label}: {alt}",
    previous: "Vorheriges Bild",
    next: "Nächstes Bild",
    colorAlt: "{name} in {color}",
    colorLabel: "Farbe {color}",
    sizeAlt: "{name} in Größe {size}",
    sizeDetailAlt: "{name} in Größe {size}, Nahaufnahme",
    sizeLabel: "Größe {size}",
    sizeDetailLabel: "Größe {size} · Nahaufnahme",
  },

  details: {
    eyebrow: "Gut zu wissen",
    title: "Alles über {name}",
    description: "Beschreibung",
    plant: "Pflanze",
    flowers: "Enthaltene Blumen",
    care: "Pflegehinweise",
    delivery: "Lieferung",
    deliveryText: "Deine Blumen kommen von einer Wiener Floristik, mit der wir fest zusammenarbeiten. Sträuße werden dort für deine Bestellung von Hand gebunden. Ein Kurier holt sie ab und fährt ohne Zwischenstopp zur Empfängeradresse.",
    deliveryAreas: "Wir liefern in alle 23 Wiener Bezirke. Die Liefergebühr richtet sich nach dem Bezirk und wird nach Eingabe der Postleitzahl angezeigt. Liefergebiete, Zeitfenster und Bestellfristen findest du unter {link}.",
    deliveryLink: "Lieferung & Versand",
    looksPlant: "Sieht die Pflanze genau so aus?",
    looksBouquet: "Sieht der Strauß genau so aus?",
    looksOther: "Sieht es genau so aus wie am Foto?",
    naturalPlant: "Fast. Pflanzen sind Naturprodukte: Wuchs, Größe und Blüte können vom Foto abweichen. Auch der Übertopf kann je nach Verfügbarkeit anders aussehen.",
    naturalFlowers: "Fast. Blumen sind Naturprodukte: Je nach Saison kann eine Sorte oder Farbnuance abweichen. Unsere Partnerfloristik achtet darauf, dass Stil und Farbwelt erhalten bleiben.",
  },

  /** Bouquets "auf Bestellung" (partner bouquets): request instead of cart. */
  requestOnly: {
    badge: "Auf Anfrage",
    exact: "Du bekommst genau diesen Strauß – gebunden wie auf dem Foto, ohne Größenauswahl.",
    howTitle: "So funktioniert's",
    step1: "Du sendest eine unverbindliche Anfrage mit Wunschtermin und Adresse.",
    step2: "Wir prüfen die Verfügbarkeit und melden uns in der Regel innerhalb von 1–2 Stunden.",
    step3: "Du zahlst bequem über den Link, den wir dir schicken.",
    step4: "Die Blumen werden eigens für dich bestellt.",
    cta: "Anfrage senden",
    ctaNote: "Kostenlos und unverbindlich.",
    instantTitle: "Lieber heute?",
    instantText: "Alle Sträuße in unserem Sortiment kannst du sofort bestellen – viele sind noch heute lieferbar.",
    instantCta: "Zum Sortiment",
    looksExact: "Ja – genau dieser Strauß wird für dich gebunden. Nur die Vase auf dem Foto ist nicht dabei.",
  },

  pricePending: {
    status: "Preis folgt",
    sizes: "Größen",
    sizesLabel: "Verfügbare Größen",
    soonTitle: "Bald bestellbar",
    soonText: "Wir legen gerade die Preise für unser Sortiment fest. Sobald sie feststehen, kannst du diesen Strauß hier direkt bestellen.",
    contact: "Fragen? Schreib uns",
  },

  related: {
    eyebrow: "Weiter stöbern",
    title: "Das könnte auch gefallen",
    allFlowers: "Alle Blumen ansehen",
  },

  /** Internal link modules on the product page (src/components/product/context-links.tsx, color-siblings.tsx). */
  links: {
    occasions: "Passt zu diesen Anlässen",
    delivery: "Passende Lieferoptionen",
    colors: "In anderen Farben",
  },

  reviews: {
    eyebrow: "Stimmen",
    title: "Bewertungen zu {name}",
    demoNote: "Beispielbewertungen – echte Bewertungen folgen",
    quote: "„{text}“",
    verified: "Verifizierter Kauf",
    demo: "Beispiel",
  },

  reviewPhotos: {
    photosOf: "Fotos von {author}",
    enlarge: "{alt} – Foto {index} von {total} vergrößern",
    dialogTitle: "Kundenfoto von {author}",
    dialogCount: "({index} von {total})",
    close: "Foto schließen",
    show: "Foto {index} zeigen",
  },
  reviewVideo: {
    videoOf: "Video von {author}",
    caption: "Kundenvideo · {duration}",
  },
};
export default product;
