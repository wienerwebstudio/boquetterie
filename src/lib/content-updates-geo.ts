/**
 * GEO (docs/seo/GEO.md, G-2): the FAQ "Welche Zahlungsmöglichkeiten gibt es?" named no payment
 * method at all ("siehst du im letzten Schritt"). Each language gets one leading sentence with the
 * token `{zahlungsarten}`, which src/lib/faq-tokens.ts fills with the methods the checkout offers
 * right now – so the answer can never go stale when a method is switched on or off in the admin.
 *
 * `from` = the first sentence of the previous repository answer; the lead is only added while
 * the stored answer still starts with it (admin edits stay untouched).
 */
import type { Locale } from "@/i18n/config";
import { PAYMENT_METHODS_TOKEN } from "@/lib/faq-tokens";

export interface PaymentFaqUpdate {
  from: string;
  lead: string;
}

const T = PAYMENT_METHODS_TOKEN;

export const PAYMENT_FAQ_UPDATES: Record<Locale, PaymentFaqUpdate> = {
  de: { from: "Die verfügbaren Zahlungsarten siehst du im letzten Schritt der Bestellung.", lead: `Bezahlen kannst du mit ${T}.` },
  en: { from: "You'll see the available payment methods in the last step of your order.", lead: `Payment methods: ${T}.` },
  ar: { from: "ترون طرق الدفع المتاحة في الخطوة الأخيرة من الطلب.", lead: `طرق الدفع: ${T}.` },
  bg: { from: "Наличните начини на плащане ще видите в последната стъпка на поръчката.", lead: `Начини на плащане: ${T}.` },
  bks: { from: "Dostupne načine plaćanja vidjet ćete u posljednjem koraku narudžbe.", lead: `Načini plaćanja: ${T}.` },
  ce: { from: "Мах бала тарлуш болу кепаш заказан тӀаьххьарчу гӀулчахь гур ю шуна.", lead: `Мах бала тарлуш болу кепаш: ${T}.` },
  cs: { from: "Dostupné způsoby platby uvidíte v posledním kroku objednávky.", lead: `Způsoby platby: ${T}.` },
  da: { from: "De tilgængelige betalingsmåder ser du i bestillingens sidste trin.", lead: `Betalingsmåder: ${T}.` },
  es: { from: "Verás las formas de pago disponibles en el último paso del pedido.", lead: `Formas de pago: ${T}.` },
  fa: { from: "روش‌های پرداخت موجود را در آخرین مرحلهٔ سفارش می‌بینید.", lead: `روش‌های پرداخت: ${T}.` },
  fi: { from: "Näet käytettävissä olevat maksutavat tilauksen viimeisessä vaiheessa.", lead: `Maksutavat: ${T}.` },
  fr: { from: "Vous voyez les moyens de paiement disponibles à la dernière étape de la commande.", lead: `Moyens de paiement : ${T}.` },
  hu: { from: "Az elérhető fizetési módokat a rendelés utolsó lépésében látod.", lead: `Fizetési módok: ${T}.` },
  it: { from: "I metodi di pagamento disponibili li vedi nell'ultimo passaggio dell'ordine.", lead: `Metodi di pagamento: ${T}.` },
  nl: { from: "De beschikbare betaalmethoden zie je in de laatste stap van je bestelling.", lead: `Betaalmethoden: ${T}.` },
  no: { from: "De tilgjengelige betalingsmåtene ser du i siste steg av bestillingen.", lead: `Betalingsmåter: ${T}.` },
  pl: { from: "Dostępne metody płatności zobaczysz w ostatnim kroku zamówienia.", lead: `Metody płatności: ${T}.` },
  ro: { from: "Metodele de plată disponibile le vezi în ultimul pas al comenzii.", lead: `Metode de plată: ${T}.` },
  ru: { from: "Доступные способы оплаты вы увидите на последнем шаге оформления заказа.", lead: `Способы оплаты: ${T}.` },
  sk: { from: "Dostupné spôsoby platby uvidíte v poslednom kroku objednávky.", lead: `Spôsoby platby: ${T}.` },
  sl: { from: "Razpoložljive načine plačila vidite v zadnjem koraku naročila.", lead: `Načini plačila: ${T}.` },
  sq: { from: "Mënyrat e disponueshme të pagesës i shihni në hapin e fundit të porosisë.", lead: `Mënyrat e pagesës: ${T}.` },
  sv: { from: "De tillgängliga betalningssätten ser du i beställningens sista steg.", lead: `Betalningssätt: ${T}.` },
  tr: { from: "Kullanılabilir ödeme yöntemlerini siparişin son adımında görürsünüz.", lead: `Ödeme yöntemleri: ${T}.` },
  uk: { from: "Доступні способи оплати ви побачите на останньому кроці замовлення.", lead: `Способи оплати: ${T}.` },
};

type Obj = Record<string, unknown>;

/** One answer: lead sentence in front, only while the answer still starts with the old first sentence. */
export function withPaymentLead(answer: unknown, u: PaymentFaqUpdate): unknown {
  if (typeof answer !== "string" || answer.includes(PAYMENT_METHODS_TOKEN) || !answer.startsWith(u.from)) return answer;
  return `${u.lead} ${answer}`;
}

/** German FAQ list (`faqs`): f-payment answer. Same object when nothing changed. */
export function withPaymentFaqList<T>(doc: T, u: PaymentFaqUpdate = PAYMENT_FAQ_UPDATES.de): T {
  if (!Array.isArray(doc)) return doc;
  let changed = false;
  const next = doc.map((f) => {
    if (!f || typeof f !== "object" || (f as Obj).id !== "f-payment") return f;
    const answer = withPaymentLead((f as Obj).answer, u);
    if (answer === (f as Obj).answer) return f;
    changed = true;
    return { ...(f as Obj), answer };
  });
  return (changed ? next : doc) as T;
}

/** Translation document `i18n-{locale}`: `faqs["f-payment"].answer`. Same object when nothing changed. */
export function withPaymentFaqTranslation<T>(doc: T, u: PaymentFaqUpdate): T {
  if (!doc || typeof doc !== "object" || Array.isArray(doc)) return doc;
  const faqs = (doc as Obj).faqs as Obj | undefined;
  const entry = faqs?.["f-payment"] as Obj | undefined;
  if (!faqs || !entry) return doc;
  const answer = withPaymentLead(entry.answer, u);
  if (answer === entry.answer) return doc;
  return { ...(doc as Obj), faqs: { ...faqs, "f-payment": { ...entry, answer } } } as T;
}

/**
 * GEO (G-6): new FAQ "Kann ich aus dem Ausland Blumen nach Wien schicken?" – owner facts only
 * (ordering from anywhere, shop in 25 languages, all 23 districts, personal WhatsApp service) plus
 * the live payment methods via `{zahlungsarten}`. Chechen has no translation yet (German shown there).
 */
export const ABROAD_FAQ_ID = "f-abroad";

export const ABROAD_FAQ: Partial<Record<Locale, { question: string; answer: string }>> = {
  de: { question: "Kann ich aus dem Ausland Blumen nach Wien schicken?", answer: `Ja. Du bestellst online von überall auf der Welt – der Shop ist in 25 Sprachen verfügbar. Wir liefern in alle 23 Wiener Bezirke, Liefertag und Zeitfenster wählst du selbst. Bezahlen kannst du mit ${T}. Bei Fragen hilft dir unser Team persönlich per WhatsApp.` },
  en: { question: "Can I send flowers to Vienna from abroad?", answer: `Yes. You can order online from anywhere in the world – the shop is available in 25 languages. We deliver to all 23 districts of Vienna, and you choose the delivery day and time slot yourself. Payment methods: ${T}. If you have questions, our team is happy to help you in person on WhatsApp.` },
  tr: { question: "Yurt dışından Viyana'ya çiçek gönderebilir miyim?", answer: `Evet. Dünyanın her yerinden online sipariş verebilirsiniz – mağazamız 25 dilde kullanılabilir. Viyana'nın 23 ilçesinin tamamına teslimat yapıyoruz; teslimat gününü ve saat aralığını siz seçersiniz. Ödeme yöntemleri: ${T}. Sorularınız için ekibimiz WhatsApp üzerinden size bizzat yardımcı olur.` },
  bks: { question: "Mogu li iz inostranstva poslati cvijeće u Beč?", answer: `Da. Možete naručiti online s bilo kojeg mjesta na svijetu – shop je dostupan na 25 jezika. Dostavljamo u sva 23 bečka okruga, a dan dostave i vremenski termin birate sami. Načini plaćanja: ${T}. Za pitanja Vam naš tim lično pomaže putem WhatsAppa.` },
  uk: { question: "Чи можу я надіслати квіти до Відня з-за кордону?", answer: `Так. Ви можете замовити онлайн з будь-якої точки світу – магазин доступний 25 мовами. Ми доставляємо в усі 23 райони Відня, а день доставки та часовий проміжок ви обираєте самі. Способи оплати: ${T}. З питаннями наша команда особисто допоможе вам у WhatsApp.` },
  ru: { question: "Можно ли отправить цветы в Вену из-за границы?", answer: `Да. Вы можете заказать онлайн из любой точки мира – магазин доступен на 25 языках. Мы доставляем во все 23 района Вены, а день доставки и временной интервал вы выбираете сами. Способы оплаты: ${T}. С вопросами наша команда лично поможет вам в WhatsApp.` },
  pl: { question: "Czy mogę wysłać kwiaty do Wiednia z zagranicy?", answer: `Tak. Możesz zamówić online z dowolnego miejsca na świecie – sklep jest dostępny w 25 językach. Dostarczamy do wszystkich 23 dzielnic Wiednia, a dzień dostawy i przedział czasowy wybierasz sam. Metody płatności: ${T}. W razie pytań nasz zespół pomoże ci osobiście przez WhatsApp.` },
  ro: { question: "Pot trimite flori la Viena din străinătate?", answer: `Da. Poți comanda online de oriunde din lume – magazinul este disponibil în 25 de limbi. Livrăm în toate cele 23 de districte ale Vienei, iar ziua livrării și intervalul orar le alegi tu. Metode de plată: ${T}. Pentru întrebări, echipa noastră te ajută personal pe WhatsApp.` },
  hu: { question: "Küldhetek virágot Bécsbe külföldről?", answer: `Igen. A világ bármely pontjáról rendelhetsz online – az üzlet 25 nyelven érhető el. Bécs mind a 23 kerületébe szállítunk, a szállítás napját és az idősávot te választod ki. Fizetési módok: ${T}. Kérdés esetén csapatunk személyesen segít WhatsAppon.` },
  ar: { question: "هل يمكنني إرسال الزهور إلى فيينا من الخارج؟", answer: `نعم. يمكنكم الطلب عبر الإنترنت من أي مكان في العالم – المتجر متاح بـ25 لغة. نوصل إلى جميع أحياء فيينا الـ23، وتختارون بأنفسكم يوم التوصيل والفترة الزمنية. طرق الدفع: ${T}. لأي أسئلة يساعدكم فريقنا شخصيًا عبر واتساب.` },
  bg: { question: "Мога ли да изпратя цветя до Виена от чужбина?", answer: `Да. Можете да поръчате онлайн от всяка точка на света – магазинът е достъпен на 25 езика. Доставяме във всички 23 района на Виена, а деня на доставка и часовия интервал избирате сами. Начини на плащане: ${T}. При въпроси нашият екип ще ви помогне лично в WhatsApp.` },
  fa: { question: "آیا می‌توانم از خارج از کشور به وین گل بفرستم؟", answer: `بله. می‌توانید از هر جای دنیا آنلاین سفارش دهید – فروشگاه به 25 زبان در دسترس است. ما به هر 23 منطقهٔ وین ارسال می‌کنیم و روز تحویل و بازهٔ زمانی را خودتان انتخاب می‌کنید. روش‌های پرداخت: ${T}. برای پرسش‌ها، تیم ما شخصاً از طریق واتس‌اپ کمکتان می‌کند.` },
  sk: { question: "Môžem poslať kvety do Viedne zo zahraničia?", answer: `Áno. Objednať môžete online odkiaľkoľvek na svete – obchod je dostupný v 25 jazykoch. Doručujeme do všetkých 23 viedenských obvodov, deň doručenia a časové okno si vyberiete sami. Spôsoby platby: ${T}. S otázkami vám náš tím osobne pomôže cez WhatsApp.` },
  it: { question: "Posso inviare fiori a Vienna dall'estero?", answer: `Sì. Puoi ordinare online da qualsiasi parte del mondo – il negozio è disponibile in 25 lingue. Consegniamo in tutti i 23 distretti di Vienna, e il giorno di consegna e la fascia oraria li scegli tu. Metodi di pagamento: ${T}. Per qualsiasi domanda il nostro team ti aiuta di persona su WhatsApp.` },
  fr: { question: "Puis-je envoyer des fleurs à Vienne depuis l'étranger ?", answer: `Oui. Vous pouvez commander en ligne depuis n'importe où dans le monde – la boutique est disponible en 25 langues. Nous livrons dans les 23 arrondissements de Vienne, et vous choisissez vous-même le jour de livraison et le créneau horaire. Moyens de paiement : ${T}. Pour toute question, notre équipe vous aide personnellement sur WhatsApp.` },
  es: { question: "¿Puedo enviar flores a Viena desde el extranjero?", answer: `Sí. Puedes pedir online desde cualquier lugar del mundo: la tienda está disponible en 25 idiomas. Entregamos en los 23 distritos de Viena, y tú eliges el día de entrega y la franja horaria. Formas de pago: ${T}. Si tienes preguntas, nuestro equipo te ayuda personalmente por WhatsApp.` },
  sq: { question: "A mund të dërgoj lule në Vjenë nga jashtë vendit?", answer: `Po. Mund të porosisni online nga kudo në botë – dyqani është i disponueshëm në 25 gjuhë. Dorëzojmë në të 23 rrethet e Vjenës, ndërsa ditën e dorëzimit dhe intervalin kohor i zgjidhni vetë. Mënyrat e pagesës: ${T}. Për pyetje, ekipi ynë ju ndihmon personalisht përmes WhatsApp.` },
  sv: { question: "Kan jag skicka blommor till Wien från utlandet?", answer: `Ja. Du kan beställa online var du än befinner dig i världen – butiken finns på 25 språk. Vi levererar till alla Wiens 23 stadsdelar, och leveransdag och tidsfönster väljer du själv. Betalningssätt: ${T}. Har du frågor hjälper vårt team dig personligen via WhatsApp.` },
  no: { question: "Kan jeg sende blomster til Wien fra utlandet?", answer: `Ja. Du kan bestille på nett fra hvor som helst i verden – butikken er tilgjengelig på 25 språk. Vi leverer til alle Wiens 23 bydeler, og leveringsdag og tidsvindu velger du selv. Betalingsmåter: ${T}. Har du spørsmål, hjelper teamet vårt deg personlig på WhatsApp.` },
  da: { question: "Kan jeg sende blomster til Wien fra udlandet?", answer: `Ja. Du kan bestille online fra hvor som helst i verden – butikken findes på 25 sprog. Vi leverer til alle Wiens 23 bydele, og leveringsdag og tidsvindue vælger du selv. Betalingsmåder: ${T}. Har du spørgsmål, hjælper vores team dig personligt på WhatsApp.` },
  fi: { question: "Voinko lähettää kukkia Wieniin ulkomailta?", answer: `Kyllä. Voit tilata verkosta mistä päin maailmaa tahansa – kauppa on saatavilla 25 kielellä. Toimitamme kaikkiin Wienin 23 kaupunginosaan, ja toimituspäivän sekä aikaikkunan valitset itse. Maksutavat: ${T}. Jos sinulla on kysyttävää, tiimimme auttaa sinua henkilökohtaisesti WhatsAppissa.` },
  nl: { question: "Kan ik vanuit het buitenland bloemen naar Wenen sturen?", answer: `Ja. Je kunt van overal ter wereld online bestellen – de shop is beschikbaar in 25 talen. We bezorgen in alle 23 districten van Wenen, en de bezorgdag en het tijdvak kies je zelf. Betaalmethoden: ${T}. Heb je vragen, dan helpt ons team je persoonlijk via WhatsApp.` },
  cs: { question: "Mohu poslat květiny do Vídně ze zahraničí?", answer: `Ano. Objednat můžete online odkudkoli na světě – obchod je dostupný ve 25 jazycích. Doručujeme do všech 23 vídeňských okresů, den doručení a časové okno si vyberete sami. Způsoby platby: ${T}. S dotazy vám náš tým osobně pomůže přes WhatsApp.` },
  sl: { question: "Ali lahko iz tujine pošljem cvetje na Dunaj?", answer: `Da. Naročite lahko prek spleta od koder koli na svetu – trgovina je na voljo v 25 jezikih. Dostavljamo v vseh 23 dunajskih okrajih, dan dostave in časovno okno pa izberete sami. Načini plačila: ${T}. Za vprašanja vam naša ekipa osebno pomaga prek WhatsAppa.` },
};

/** German FAQ list: adds f-abroad right after f-payment (once). */
export function withAbroadFaq<T>(doc: T): T {
  if (!Array.isArray(doc) || doc.some((f) => (f as Obj)?.id === ABROAD_FAQ_ID)) return doc;
  const t = ABROAD_FAQ.de!;
  const list = doc as Obj[];
  const at = list.findIndex((f) => f?.id === "f-payment");
  const prev = at >= 0 ? list[at] : undefined;
  const sortOrder = typeof prev?.sortOrder === "number" ? prev.sortOrder + 0.5 : list.length + 1;
  const entry = { id: ABROAD_FAQ_ID, question: t.question, answer: t.answer, category: "bestellung", sortOrder };
  return (at >= 0 ? [...list.slice(0, at + 1), entry, ...list.slice(at + 1)] : [...list, entry]) as T;
}

/** Translation document: `faqs["f-abroad"]` when it is missing. */
export function withAbroadFaqTranslation<T>(doc: T, locale: Locale): T {
  const t = ABROAD_FAQ[locale];
  if (!t || !doc || typeof doc !== "object" || Array.isArray(doc)) return doc;
  const faqs = ((doc as Obj).faqs as Obj | undefined) ?? {};
  if (faqs[ABROAD_FAQ_ID]) return doc;
  return { ...(doc as Obj), faqs: { ...faqs, [ABROAD_FAQ_ID]: { question: t.question, answer: t.answer, category: "bestellung" } } } as T;
}

/** Topic page list: f-abroad first in the FAQ ids of `slug` (once). */
export function withAbroadFaqOnPage<T>(doc: T, slug: string): T {
  if (!Array.isArray(doc)) return doc;
  let changed = false;
  const next = doc.map((p) => {
    const ids = (p as Obj)?.faqIds;
    if ((p as Obj)?.slug !== slug || !Array.isArray(ids) || ids.includes(ABROAD_FAQ_ID)) return p;
    changed = true;
    return { ...(p as Obj), faqIds: [ABROAD_FAQ_ID, ...ids] };
  });
  return (changed ? next : doc) as T;
}
