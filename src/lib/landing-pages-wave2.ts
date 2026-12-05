import type { LandingPage } from "@/types";

/**
 * SEO topic pages, second wave (2026-12-05): only pages with their own search intent that the
 * owners named as a strength – deliveries to hospitals and to hotels/restaurants. No district,
 * colour, size or budget pages (doorway risk, same assortment – see docs/seo/INDEXIERBARKEIT.md).
 *
 * The same pages are in content/landing-pages.json and content/landing-pages-en.json; the
 * content migration `2026-12-05-seo-landing-wave2` adds them to a database that was seeded
 * earlier (only slugs that are missing – a page edited in the admin is never overwritten).
 *
 * Facts only from the shop's own content: delivery to all 23 districts Monday to Sunday,
 * hourly windows 9–22 Uhr, same day while a window is free (Mon–Sat until 18:30, Sun until
 * 17:45), express in 1–2 hours without surcharge on the earliest window of the day (FAQ
 * f-express), hotels: delivery to reception (FAQ f-business), delivery note in the checkout
 * (FAQ f-nobody), no greeting cards yet. Hospital rules are not invented: the pages say to ask
 * the ward first. Every page has to pass all hard and soft criteria of the indexability gate.
 */
export const LANDING_PAGES_WAVE2_DE: LandingPage[] = [
  {
    slug: "blumen-ins-krankenhaus-liefern-wien",
    title: "Blumen ins Krankenhaus liefern",
    headline: "Blumen ins Krankenhaus liefern lassen in Wien.",
    intro: "Wer im Spital liegt, freut sich über ein Zeichen von draußen. Wir bringen von Hand gebundene Sträuße in Wiener Krankenhäuser – in alle 23 Bezirke, an allen sieben Tagen der Woche.",
    image: "/images/products/sortiment/gelb-bouquet-1.jpg",
    productFilter: { occasions: ["gute-besserung", "einfach-so"], colors: ["gelb", "orange", "rosa"], limit: 8 },
    sections: [
      {
        heading: "Vorher kurz auf der Station nachfragen",
        paragraphs: [
          "Ob Schnittblumen im Zimmer erlaubt sind, regelt jedes Krankenhaus selbst – oft sogar jede Station. Frag deshalb vorher bei der Patientin oder dem Patienten, bei Angehörigen oder direkt auf der Station nach. So kommt der Strauß dort an, wo er Freude macht.",
          "Topfpflanzen haben wir hier bewusst weggelassen: Ob Pflanzen mit Erde im Patientenzimmer stehen dürfen, ist unterschiedlich geregelt. Ein Strauß lässt sich dagegen einfach ins Wasser stellen.",
        ],
      },
      {
        heading: "So findet der Strauß ins richtige Zimmer",
        paragraphs: [
          "Gib im Checkout als Empfänger den vollen Namen der Patientin oder des Patienten an und als Adresse die Anschrift des Krankenhauses. Station und Zimmernummer schreibst du in den Hinweis für die Zustellung, damit der Kurier den Strauß richtig zuordnen kann.",
          "Wie die Übergabe im jeweiligen Haus abläuft – am Empfang oder direkt auf der Station –, hängt von den Regeln des Krankenhauses ab. Über den Status deiner Bestellung informieren wir dich per E-Mail.",
        ],
      },
      {
        heading: "Heute noch oder zum Wunschtermin",
        paragraphs: [
          "Im Kalender wählst du den Liefertag und ein einstündiges Zeitfenster zwischen 9 und 22 Uhr, auch am Wochenende. Nimm lieber ein Fenster tagsüber als spät am Abend, damit der Strauß noch in Ruhe ins Zimmer kommen kann.",
          "Soll es schnell gehen: Bestellst du Montag bis Samstag bis 18:30 Uhr oder sonntags bis 17:45 Uhr, ist eine Lieferung am selben Tag möglich, solange für die Adresse ein Zeitfenster frei ist. Das früheste Fenster des Tages ist im Checkout als „Express“ markiert – Lieferung in 1–2 Stunden, ohne Aufpreis.",
        ],
      },
      {
        heading: "Welcher Strauß passt",
        paragraphs: [
          "Helle, freundliche Farben wie Gelb, Orange und zartes Rosa bringen Farbe in ein Krankenzimmer. Ein kleiner oder mittlerer Strauß passt besser auf das Nachtkästchen als ein ausladendes Bouquet.",
          "Alle Sträuße für den Anlass findest du unter [Gute Besserung](/anlaesse/gute-besserung). Für das Team, das sich kümmert, gibt es eigene Ideen: [Blumen für Ärzt:innen und Praxisteam](/blumen-fuer-aerzte-und-praxisteam).",
        ],
      },
    ],
    faqIds: ["f-today", "f-express", "f-window", "f-anon"],
    seo: {
      title: "Blumen ins Krankenhaus liefern lassen – Wien",
      description: "Blumen ins Krankenhaus in Wien liefern lassen: Sträuße mit Wunschtermin und Zeitfenster 9–22 Uhr, auch am selben Tag. Tipps zu Station und Zimmer.",
    },
  },
  {
    slug: "blumen-ins-hotel-liefern-wien",
    title: "Blumen ins Hotel liefern",
    headline: "Blumen ins Hotel oder Restaurant liefern lassen in Wien.",
    intro: "Ein Willkommensgruß für Gäste von weit her, eine Überraschung zum Jahrestag oder ein Strauß zum Geburtstagsessen: Wir liefern von Hand gebundene Blumen an Hotels und Restaurants in ganz Wien.",
    image: "/images/editorial/strauss-wiener-kaffeehaus.jpg",
    productFilter: { occasions: ["jahrestag", "geburtstag", "liebe", "einfach-so"], colors: ["weiss", "creme"], diversify: 1, limit: 8 },
    sections: [
      {
        heading: "Lieferung ins Hotel",
        paragraphs: [
          "Gib im Checkout Name und Adresse des Hotels an und den vollen Namen des Gastes, so wie er in der Buchung steht. Kennst du die Zimmernummer, schreib sie dazu. Zugestellt wird an die Rezeption; wie der Strauß ins Zimmer kommt, entscheidet das Hotel.",
          "Wähle einen Liefertag ab dem Anreisetag. Ist der Gast an diesem Tag noch nicht da, frag am besten vorher beim Hotel, ob die Rezeption den Strauß bis zur Ankunft aufbewahrt. Ein Hinweis für die Zustellung, etwa „Gast reist am Abend an“, hilft dem Team am Empfang.",
        ],
      },
      {
        heading: "Lieferung ins Restaurant",
        paragraphs: [
          "Zum Essen am Jahrestag oder zum Geburtstag kann der Strauß direkt ins Restaurant kommen. Gib Name und Adresse des Restaurants an, dazu den Namen, auf den der Tisch reserviert ist, und wähle ein Zeitfenster vor der Reservierung.",
          "Sag dem Restaurant vorher Bescheid, dass Blumen kommen – dann weiß das Team, für wen der Strauß ist, und kann ihn bis zu eurer Ankunft ins Wasser stellen.",
        ],
      },
      {
        heading: "Termine – auch wenn du nicht in Wien bist",
        paragraphs: [
          "Wir liefern in alle 23 Wiener Bezirke, von Montag bis Sonntag, in einstündigen Zeitfenstern zwischen 9 und 22 Uhr Wiener Zeit. Bestellst du Montag bis Samstag bis 18:30 Uhr oder sonntags bis 17:45 Uhr, kann der Strauß noch am selben Tag kommen, solange ein Zeitfenster frei ist.",
          "Bezahlt wird sicher über einen Zahlungsdienstleister. Den Shop gibt es in 25 Sprachen – praktisch, wenn Gäste aus dem Ausland selbst bestellen. Fragen beantworten wir persönlich, auch per WhatsApp.",
        ],
      },
      {
        heading: "Welche Blumen passen",
        paragraphs: [
          "Weiß und Creme wirken im Hotelzimmer wie auf dem gedeckten Tisch ruhig und festlich. Für einen längeren Aufenthalt oder als Dank an das Team eines Hauses ist eine Orchidee im Topf eine Alternative zum Strauß.",
          "Für Geschäftspartner und Firmengäste findest du weitere Ideen unter [Kundengeschenke](/kundengeschenke-blumen) und auf der Seite für [Firmenkunden](/firmenkunden).",
        ],
      },
    ],
    faqIds: ["f-business", "f-window", "f-date", "f-today"],
    seo: {
      title: "Blumen ins Hotel oder Restaurant liefern – Wien",
      description: "Blumen ins Hotel oder Restaurant in Wien liefern lassen: Zustellung an die Rezeption, Zeitfenster 9–22 Uhr, Lieferung in alle 23 Bezirke.",
    },
  },
];

export const LANDING_PAGES_WAVE2_EN: LandingPage[] = [
  {
    slug: "hospital-flower-delivery-vienna",
    title: "Flowers to a hospital in Vienna",
    headline: "Hospital flower delivery in Vienna.",
    intro: "Someone you love is in hospital in Vienna and you can't be there? Send a hand-tied bouquet: we deliver to hospitals in all 23 districts, seven days a week – also when you order from abroad.",
    image: "/images/products/sortiment/gelb-bouquet-1.jpg",
    productFilter: { occasions: ["gute-besserung", "einfach-so"], colors: ["gelb", "orange", "rosa"], limit: 8 },
    sections: [
      {
        heading: "Check with the ward first",
        paragraphs: [
          "Whether cut flowers are allowed in a patient's room is up to each hospital, often to each ward. Please ask the patient, a relative or the ward before you order, so the bouquet ends up where it brings joy.",
          "We have left potted plants out of this selection on purpose: rules for plants with soil in patient rooms differ. A bouquet simply goes into a vase of water.",
        ],
      },
      {
        heading: "How the bouquet finds the right room",
        paragraphs: [
          "At checkout, enter the patient's full name as the recipient and the hospital's address as the delivery address. Put the ward and room number into the note for the courier, so the flowers can be matched to the right person.",
          "How the handover works – at the main reception or on the ward – depends on the hospital's own rules. We keep you informed about the status of your order by e-mail.",
        ],
      },
      {
        heading: "Today or on the day you choose",
        paragraphs: [
          "Pick the delivery date in the calendar and a one-hour time slot between 9:00 and 22:00 Vienna time, weekends included. A daytime slot is usually a better choice than a late evening one, so the flowers can be brought to the room calmly.",
          "In a hurry? Order Monday to Saturday by 18:30 or on Sunday by 17:45 (Vienna time) and same-day delivery is possible while a time slot is free for the address. The earliest slot of the day is marked \"Express\" at checkout – delivery within 1–2 hours at no extra charge.",
        ],
      },
      {
        heading: "Ordering from abroad",
        paragraphs: [
          "The shop is available in 25 languages, prices are in euros, and payment is handled securely by a payment provider. If you have a question, we answer personally, also on WhatsApp.",
          "Bright, friendly colours – yellow, orange, soft pink – work well in a hospital room, and a small or medium bouquet fits a bedside table better than a large one. More ideas: [send flowers from abroad](/send-flowers-from-abroad).",
        ],
      },
    ],
    faqIds: ["f-today", "f-express", "f-window", "f-anon"],
    seo: {
      title: "Hospital Flower Delivery Vienna – Get-Well Flowers",
      description: "Send flowers to a patient in a Vienna hospital: hand-tied bouquets, one-hour slots from 9:00 to 22:00, same-day delivery possible. Tips on ward and room.",
    },
  },
];
