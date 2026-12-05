import type { Locale } from "@/i18n/config";

/**
 * Home page titles and descriptions per language (SEO, 2026-12-05, docs/seo/INTERNATIONAL.md I-3).
 *
 * The brand is new and not searched yet, so the title starts with the generic keyword of each
 * language ("Flower Delivery Vienna, Austria", "Viyana Çiçek Siparişi" …) and ends with
 * "| Blumora"; French names Austria ("Vienne" alone is also a city in France). Descriptions over
 * ~160 characters were shortened; where a description is rewritten, express delivery carries the
 * owners' qualifier "subject to availability". Chechen (ce) stays as it is.
 *
 * [from, to] pairs: the migration "2026-12-05-seo-home-titles" changes a value only while it still
 * equals `from`, so texts edited in the admin stay untouched. The repository's content files
 * already hold `to`.
 */
export interface HomeSeoUpdate {
  title?: [from: string, to: string];
  description?: [from: string, to: string];
}

export const HOME_SEO_UPDATES: Partial<Record<Locale, HomeSeoUpdate>> = {
  de: {
    title: ["Blumora – Blumen liefern lassen in Wien", "Blumen bestellen & liefern in Wien – auch sonntags | Blumora"],
    description: ["Blumen liefern lassen in ganz Wien: frisch gebundene Sträuße in alle 23 Bezirke. Same Day bis 18:30 Uhr (sonntags bis 17:45), Express in 1–2 Stunden ohne Aufpreis.", "Frisch gebundene Sträuße in alle 23 Bezirke Wiens liefern lassen. Same Day bis 18:30 Uhr (sonntags 17:45), Express in 1–2 Stunden je nach Verfügbarkeit."],
  },
  en: {
    title: ["Blumora – Flower Delivery in Vienna, Austria", "Flower Delivery Vienna, Austria – Same Day & Sundays | Blumora"],
    description: ["Flower delivery across all of Vienna: freshly tied bouquets to all 23 districts. Same day until 6:30 pm (Sundays until 5:45 pm), express in 1–2 hours at no extra cost.", "Flowers delivered to all 23 districts of Vienna, Austria. Same day: order by 6:30 pm (Sun 5:45 pm); express in 1–2 hours at no extra cost, where available."],
  },
  fr: {
    title: ["Blumora – livraison de fleurs à Vienne", "Livraison de fleurs à Vienne (Autriche) – 7 j/7 | Blumora"],
    description: ["Livraison de fleurs dans tout Vienne : bouquets fraîchement composés dans les 23 arrondissements. Le jour même jusqu’à 18 h 30 (dimanche 17 h 45), express en 1 à 2 heures sans supplément.", "Livraison de fleurs dans tout Vienne (Autriche), dans les 23 arrondissements. Le jour même avant 18 h 30 (dim. 17 h 45), express en 1 à 2 h selon disponibilité."],
  },
  tr: {
    title: ["Blumora – Viyana'da çiçek teslimatı", "Viyana Çiçek Siparişi – Aynı Gün ve Pazar Teslimat | Blumora"],
    description: ["Viyana'nın her yerine çiçek teslimatı: taze hazırlanmış buketler 23 bölgenin tamamına. Aynı gün 18:30'a kadar (pazar 17:45'e kadar), 1–2 saatte ekspres, ek ücret yok.", "Viyana'nın 23 bölgesine taze buketler. Aynı gün teslimat için 18:30'a kadar (pazar 17:45) sipariş verin; müsaitliğe göre 1–2 saatte ekspres."],
  },
  bks: {
    title: ["Blumora – dostava cvijeća u Beču", "Dostava cvijeća Beč – isti dan i nedjeljom | Blumora"],
    description: ["Dostava cvijeća u cijelom Beču: svježe aranžirani buketi u sva 23 okruga. Isti dan do 18:30 sati (nedjeljom do 17:45), ekspres za 1–2 sata bez doplate.", "Svježi buketi u sva 23 bečka okruga. Za dostavu isti dan naručite do 18:30 (nedjeljom do 17:45), ekspres za 1–2 sata ovisno o dostupnosti."],
  },
  ru: {
    title: ["Blumora – доставка цветов по Вене", "Доставка цветов в Вене – в день заказа и в воскресенье | Blumora"],
    description: ["Доставка цветов по всей Вене: свежесобранные букеты во все 23 района. В тот же день до 18:30 (в воскресенье до 17:45), экспресс за 1–2 часа без доплаты.", "Свежие букеты во все 23 района Вены. Доставка в день заказа при заказе до 18:30 (в воскресенье до 17:45), экспресс за 1–2 часа – по возможности."],
  },
  uk: {
    title: ["Blumora – доставка квітів у Відні", "Доставка квітів у Відні – в день замовлення і в неділю | Blumora"],
    description: ["Доставка квітів по всьому Відню: свіжозібрані букети в усі 23 райони. Того ж дня до 18:30 (у неділю до 17:45), експрес за 1–2 години без доплати.", "Свіжі букети в усі 23 райони Відня. Доставка в день замовлення при замовленні до 18:30 (у неділю до 17:45), експрес за 1–2 години – за можливості."],
  },
  ro: {
    title: ["Blumora – livrare de flori în Viena", "Livrare flori Viena – în aceeași zi și duminica | Blumora"],
    description: ["Livrare de flori în toată Viena: buchete legate proaspăt în toate cele 23 de districte. În aceeași zi până la 18:30 (duminica până la 17:45), express în 1–2 ore fără cost suplimentar.", "Buchete proaspete în toate cele 23 de districte ale Vienei. Comandă până la 18:30 (duminica 17:45) pentru livrare azi; express în 1–2 ore, după disponibilitate."],
  },
  pl: {
    title: ["Blumora – kwiaty z dostawą w Wiedniu", "Kwiaty z dostawą w Wiedniu – tego samego dnia | Blumora"],
    description: ["Dostawa kwiatów w całym Wiedniu: świeżo wiązane bukiety do wszystkich 23 dzielnic. Tego samego dnia do 18:30 (w niedzielę do 17:45), ekspres w 1–2 godziny bez dopłaty.", "Świeże bukiety do wszystkich 23 dzielnic Wiednia. Tego samego dnia przy zamówieniu do 18:30 (w niedzielę 17:45), ekspres w 1–2 godziny w miarę możliwości."],
  },
  hu: {
    title: ["Blumora – virágküldés Bécsben", "Virágküldés Bécsbe – aznap és vasárnap is | Blumora"],
  },
  bg: {
    title: ["Blumora – цветя с доставка във Виена", "Доставка на цветя във Виена – в същия ден и в неделя | Blumora"],
  },
  sk: {
    title: ["Blumora – doručenie kvetov vo Viedni", "Doručenie kvetov vo Viedni – aj v ten istý deň | Blumora"],
  },
  cs: {
    title: ["Blumora – rozvoz květin ve Vídni", "Rozvoz květin ve Vídni – týž den i v neděli | Blumora"],
  },
  it: {
    title: ["Blumora – consegna fiori a domicilio a Vienna", "Consegna fiori a Vienna – in giornata e la domenica | Blumora"],
  },
  es: {
    title: ["Blumora – flores a domicilio en Viena", "Enviar flores a Viena (Austria) – en el día y domingos | Blumora"],
  },
  ar: {
    title: ["Blumora – توصيل الزهور في فيينا", "توصيل ورد في فيينا – في نفس اليوم ويوم الأحد | Blumora"],
  },
  fa: {
    title: ["Blumora – ارسال گل در وین", "ارسال گل در وین – همان روز و یکشنبه | Blumora"],
  },
  sq: {
    title: ["Blumora – dërgesë lulesh në Vjenë", "Dërgo lule në Vjenë – po atë ditë dhe të dielën | Blumora"],
  },
  sl: {
    title: ["Blumora – dostava rož na Dunaju", "Dostava rož na Dunaju – isti dan in ob nedeljah | Blumora"],
  },
  nl: {
    title: ["Blumora – bloemen laten bezorgen in Wenen", "Bloemen bezorgen in Wenen – dezelfde dag en op zondag | Blumora"],
  },
  sv: {
    title: ["Blumora – blomsterleverans i Wien", "Skicka blommor till Wien – samma dag och söndag | Blumora"],
  },
  no: {
    title: ["Blumora – blomsterlevering i Wien", "Send blomster til Wien – samme dag og søndag | Blumora"],
  },
  da: {
    title: ["Blumora – blomsterlevering i Wien", "Send blomster til Wien – samme dag og søndag | Blumora"],
    description: ["Få blomster leveret i hele Wien: friskbundne buketter til alle 23 bydele. Samme dag ved bestilling inden kl. 18.30 (søndag inden 17.45), ekspres på 1–2 timer uden ekstra betaling.", "Friskbundne buketter til alle 23 bydele i Wien. Levering samme dag ved bestilling inden kl. 18.30 (søndag 17.45), ekspres på 1–2 timer efter tilgængelighed."],
  },
  fi: {
    title: ["Blumora – kukkatoimitus Wienissä", "Lähetä kukkia Wieniin – samana päivänä | Blumora"],
    description: ["Kukkatoimitus koko Wieniin: tuoreeltaan sidottuja kimppuja kaikkiin 23 kaupunginosaan. Samana päivänä klo 18:30 asti (sunnuntaisin 17:45), pikatoimitus 1–2 tunnissa ilman lisämaksua.", "Tuoreet kimput kaikkiin Wienin 23 kaupunginosaan. Samana päivänä, kun tilaat klo 18:30 mennessä (su 17:45), pikatoimitus 1–2 tunnissa saatavuuden mukaan."],
  },
};

/**
 * Titles of the delivery-hub topic page where it repeated the home page's keyword (I-4: one page
 * per intent). The home page targets "flower delivery vienna" / "viyana çiçek siparişi"; the topic
 * page keeps its own keyword ("send flowers to vienna", "viyana'ya çiçek gönder") and explains how
 * delivery works. Other languages: only after Search Console shows which URL ranks for what.
 */
export const DELIVERY_PAGE_TITLE_UPDATES: { locale: Locale; slug: string; title: [from: string, to: string] }[] = [
  { locale: "en", slug: "send-flowers-vienna", title: ["Send Flowers to Vienna, Austria – Flower Delivery", "Send Flowers to Vienna, Austria – How It Works"] },
  { locale: "tr", slug: "viyanaya-cicek-gonder", title: ["Viyana'ya çiçek gönder – Viyana çiçek siparişi", "Viyana'ya çiçek gönder – teslimat nasıl işler"] },
];
