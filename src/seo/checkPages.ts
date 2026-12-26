export interface SeoFaqItem {
  question: string;
  answer: string;
}

export interface CheckLandingPage {
  slug: string;
  ruleGroup: "EmpCo" | "GPSR" | "EUDR" | "DPP / Batteriepass";
  deadlineLabel: string;
  title: string;
  metaDescription: string;
  h1: string;
  intro: string;
  defaultPreset: "demo://kaffee-roesterei" | "demo://ebike-shop" | "demo://holz-manufaktur";
  checklistTitle: string;
  checklistItems: string[];
  faqs: SeoFaqItem[];
  relatedSlugs: string[];
}

/**
 * Data-driven catalog of programmatic EU compliance scanner pages.
 * Background agents can append new vertical/regulation entries here to grow organic Google & AI Search traffic.
 */
export const CHECK_LANDING_PAGES: CheckLandingPage[] = [
  {
    slug: "empco-shopify",
    ruleGroup: "EmpCo",
    deadlineLabel: "Aktiv seit 27.09.2026",
    title: "Shopify EmpCo Green Claims Check (EU-RL 2024/825) — Kostenloser 30s-Scanner",
    metaDescription:
      "Prüfe deinen Shopify-Shop kostenlos in 30 Sekunden auf abmahnfähige Umwelt-Claims nach EU-RL 2024/825 (EmpCo): klimaneutral, nachhaltig, eco-friendly & Eigen-Siegel.",
    h1: "Shopify EmpCo Green Claims Check (RL 2024/825)",
    intro:
      "Seit dem 27. September 2026 verbietet die EU-EmpCo-Richtlinie pauschale Umweltaussagen wie „klimaneutral“, „nachhaltig“ oder „eco-friendly“ ohne überprüfbaren Nachweis. Prüfe deinen Shop jetzt kostenlos in 30 Sekunden.",
    defaultPreset: "demo://kaffee-roesterei",
    checklistTitle: "Was der EmpCo-Scanner auf deinen Shopify-Seiten prüft",
    checklistItems: [
      "Kompensationsbasierte Aussagen („klimaneutral“, „CO2-neutral“, „carbon neutral“) — per se verboten gem. Anhang I Nr. 4c",
      "Allgemeine Umweltaussagen („umweltfreundlich“, „100 % nachhaltig“, „eco-friendly“) ohne anerkannten Nachweis",
      "Selbst erstellte Nachhaltigkeits- oder Öko-Siegel ohne unabhängige Dritt-Zertifizierung (Anhang I Nr. 2a)",
      "Pauschale Verpackungs-Claims („grüne Verpackung“, „biologisch abbaubar“) ohne genaue Normangabe",
    ],
    faqs: [
      {
        question: "Gilt die EU-EmpCo-Richtlinie auch für Schweizer Shops, die in die EU liefern?",
        answer:
          "Ja. Nach dem Marktortprinzip müssen auch Shops mit Sitz in der Schweiz, die aktiv an Verbraucher in Deutschland, Österreich oder anderen EU-Staaten verkaufen, die EmpCo-Vorgaben (z. B. deutsches UWG) einhalten.",
      },
      {
        question: "Muss ich alle Umwelt-Aussagen im Shopify-Shop löschen?",
        answer:
          "Nein. Spezifische, belegbare Aussagen (z. B. RWS-, GOTS- oder FSC-zertifiziert mit verlinktem Nachweis im Produktpass) bleiben erlaubt. KredoPass hilft dir, riskante Floskeln mit 1 Klick umzuformulieren oder mit Lieferantenzertifikaten zu belegen.",
      },
      {
        question: "Ändert der kostenlose 30-Sekunden-Scanner etwas an meinem Shop?",
        answer:
          "Nein, der öffentliche Web-Check liest ausschließlich öffentlich sichtbare Shop-Seiten (Read-Only). Änderungen erfolgen erst auf deinen Wunsch mit Vorschau und Undo-Funktion in der Shopify App.",
      },
    ],
    relatedSlugs: ["empco-mode", "empco-kosmetik", "gpsr-shopify"],
  },
  {
    slug: "empco-mode",
    ruleGroup: "EmpCo",
    deadlineLabel: "Aktiv seit 27.09.2026",
    title: "EmpCo & Greenwashing Check für Shopify Mode- & Textil-Shops",
    metaDescription:
      "Kostenloser EmpCo-Scanner für Fashion- & Textil-Marken auf Shopify: Finde riskante Claims wie „nachhaltige Mode“, „eco-friendly“ & prüfe RWS/GOTS-Nachweise.",
    h1: "EmpCo Greenwashing-Check für Mode- & Textil-Shops",
    intro:
      "Gerade Fashion-, Outdoor- und Textil-Brands verwenden häufig Begriffe wie „nachhaltig“, „fair & grün“ oder „klimaneutral produziert“. Scanne deine Produktseiten kostenlos auf Abmahnrisiken nach EmpCo (2024/825).",
    defaultPreset: "demo://kaffee-roesterei",
    checklistTitle: "Typische Abmahnfallen in Mode- & Textil-Shops",
    checklistItems: [
      "Pauschale Aussagen wie „nachhaltige Kollektion“ oder „eco-friendly Fashion“ ohne Zertifikats-Beleg",
      "Fehlende Verlinkung auf echte Zertifizierungen (z. B. GOTS, RWS, OEKO-TEX) direkt am Produkt",
      "Vorbereitung auf strukturierte Material- & Herkunftsdaten für den kommenden Textil-Produktpass (ESPR)",
      "GPSR-Hersteller- und Pflege-/Sicherheitsangaben auf allen Produktseiten",
    ],
    faqs: [
      {
        question: "Darf ich GOTS- oder RWS-zertifizierte Stoffe weiter bewerben?",
        answer:
          "Ja, sofern das Zertifikat gültig ist, die genaue Zertifikatsnummer vorliegt und klar ist, auf welchen Bestandteil des Kleidungsstücks es sich bezieht. Mit KredoPass archivierst du das Lieferanten-PDF mit SHA-256-Hash und verlinkst den Nachweis im Produktpass.",
      },
      {
        question: "Wann wird der Digitale Produktpass (DPP) für Textilien Pflicht?",
        answer:
          "Der delegierte Rechtsakt für Textilien wird voraussichtlich Ende 2027 verabschiedet, mit anschließender Übergangsfrist bis ca. 2028/2029. Strukturierte Material- und Lieferantendaten schon jetzt zu sammeln, deckt heute EmpCo/GPSR ab und macht dich DPP-ready.",
      },
    ],
    relatedSlugs: ["empco-shopify", "digitaler-produktpass-shopify", "gpsr-shopify"],
  },
  {
    slug: "empco-kosmetik",
    ruleGroup: "EmpCo",
    deadlineLabel: "Aktiv seit 27.09.2026",
    title: "EmpCo Green Claims Check für Kosmetik- & Naturkosmetik-Shops (Shopify)",
    metaDescription:
      "Prüfe deinen Shopify Kosmetik-Shop kostenlos auf riskante Umwelt- und Nachhaltigkeits-Claims nach EmpCo (EU 2024/825) sowie GPSR-Herstellerangaben.",
    h1: "EmpCo-Scanner für Kosmetik- & Naturkosmetik-Shops",
    intro:
      "Begriffe wie „umweltfreundliche Verpackung“, „biologisch abbaubar“ oder „CO2-neutrale Pflege“ stehen seit September 2026 im Fokus von Abmahnvereinen. Prüfe deine Shopify-Produkttexte kostenlos in 30 Sekunden.",
    defaultPreset: "demo://kaffee-roesterei",
    checklistTitle: "Häufige Risiken in Kosmetik-Onlineshops",
    checklistItems: [
      "„Biologisch abbaubar“ oder „plastikfrei & öko“ ohne konkretes Prüfverfahren",
      "„Klimaneutraler Versand“ oder „klimaneutrale Produktion“ auf Basis von Kompensationszertifikaten",
      "Eigene „Clean Beauty“ oder „100 % Eco“ Badges ohne unabhängige Prüfstelle",
      "Lücken bei Herstellerkontakt & verantwortlicher Person im EWR",
    ],
    faqs: [
      {
        question: "Sind Begriffe wie „Clean Beauty“ oder „Öko-Verpackung“ riskant?",
        answer:
          "Ja, sobald sie einen pauschalen Umweltvorteil suggerieren, der nicht konkret und nachweisbar belegt ist. Der Scanner markiert solche Passagen und schlägt sachliche, rechtssicherere Formulierungen vor.",
      },
      {
        question: "Wie dokumentiere ich Lieferanten-Zertifikate für Behörden?",
        answer:
          "Lade Zertifikate im KredoPass Dokumenten-Agent hoch oder fordere sie über einen einmaligen Lieferanten-Link an. KredoPass speichert jedes Dokument mit Zeitstempel und SHA-256-Hash im 1-Klick-Audit-ZIP.",
      },
    ],
    relatedSlugs: ["empco-shopify", "gpsr-shopify", "empco-mode"],
  },
  {
    slug: "gpsr-shopify",
    ruleGroup: "GPSR",
    deadlineLabel: "Aktiv seit 13.12.2024",
    title: "Shopify GPSR Pflichtangaben Check (VO (EU) 2023/988) — Kostenlos prüfen",
    metaDescription:
      "Prüfe deinen Shopify-Shop kostenlos auf fehlende GPSR-Herstellerangaben, EU-Verantwortliche Person & Warnhinweise. Zero-JS Shopify Theme Block ohne Speed-Verlust.",
    h1: "Shopify GPSR Check (Produktsicherheitsverordnung EU 2023/988)",
    intro:
      "Jede EU-Produktseite muss Herstellername, Postanschrift, elektronischen Kontakt sowie – bei Nicht-EU-Herstellern – eine EU-Verantwortliche Person anzeigen. Prüfe deinen Shop jetzt kostenlos.",
    defaultPreset: "demo://holz-manufaktur",
    checklistTitle: "GPSR Art. 19 Pflichtangaben auf jeder Shopify-Produktseite",
    checklistItems: [
      "Vollständiger Name / eingetragene Marke des Herstellers",
      "Postanschrift und elektronische Kontaktadresse (E-Mail oder Kontakt-URL) des Herstellers",
      "Bei Herstellern außerhalb der EU (z. B. China, USA, UK, CH): Name, Postanschrift & Kontakt der EU-Verantwortlichen Person",
      "Produktidentifikation (Typ, Chargen-/Seriennummer, GTIN) sowie Sicherheits- & Warnhinweise in der Landessprache",
    ],
    faqs: [
      {
        question: "Verlangsamt der KredoPass GPSR-Block meinen Shopify-Shop?",
        answer:
          "Nein. KredoPass schreibt geprüfte GPSR-Daten in native Shopify-Metafelder und zeigt sie über eine reine Liquid Theme App Extension an – mit 0 KB externem JavaScript und 0 Punkten Lighthouse-Verlust.",
      },
      {
        question: "Wie bekomme ich die GPSR-Daten von meinen Lieferanten ohne ständiges Nachfragen?",
        answer:
          "Erstelle in KredoPass einen Lieferanten-Magic-Link (ohne Login) oder lade vorhandene Lieferanten-PDFs hoch. Unser Dokumenten-Agent liest Hersteller, Adresse und Warnhinweise automatisch aus.",
      },
    ],
    relatedSlugs: ["gpsr-schmuck", "gpsr-spielzeug", "empco-shopify"],
  },
  {
    slug: "gpsr-schmuck",
    ruleGroup: "GPSR",
    deadlineLabel: "Aktiv seit 13.12.2024",
    title: "GPSR Check für Schmuck- & Accessoire-Shops auf Shopify",
    metaDescription:
      "GPSR-Pflichtangaben für Schmuck, Uhren & Accessoires im Shopify-Shop prüfen: Herstelleradresse, EU-Verantwortlicher & Warnhinweise automatisch einbinden.",
    h1: "GPSR-Check für Schmuck- & Accessoire-Shops",
    intro:
      "Schmuck- und Accessoire-Shops haben oft hunderte Varianten und wechselnde Manufakturen oder Import-Lieferanten. Prüfe kostenlos, ob auf deinen Produktseiten alle GPSR-Angaben sichtbar sind.",
    defaultPreset: "demo://holz-manufaktur",
    checklistTitle: "GPSR-Anforderungen speziell für Schmuck & Accessoires",
    checklistItems: [
      "Hersteller- bzw. Eigenmarken-Angaben (wenn du unter eigenem Namen verkaufst, giltst du rechtlich als Hersteller)",
      "Bei Direktimport aus Drittstaaten: Benennung der EU-Verantwortlichen Person",
      "Material- & Allergie-/Kleinteile-Warnhinweise klar sichtbar vor dem Kauf",
      "Saubere Zuordnung nach Vendor/Lieferant für hunderte SKUs in einem Schritt",
    ],
    faqs: [
      {
        question: "Gilt GPSR auch für handgemachten Schmuck von Kleinunternehmen?",
        answer:
          "Ja. Die GPSR kennt keine Kleinunternehmer-Ausnahme. Wer Produkte an EU-Verbraucher verkauft, muss die Kontakt- und Sicherheitsangaben bereitstellen.",
      },
    ],
    relatedSlugs: ["gpsr-shopify", "gpsr-spielzeug", "empco-shopify"],
  },
  {
    slug: "gpsr-spielzeug",
    ruleGroup: "GPSR",
    deadlineLabel: "Aktiv seit 13.12.2024",
    title: "GPSR & Sicherheits-Check für Spielzeug- & Baby-Shops (Shopify)",
    metaDescription:
      "Kostenloser Compliance-Check für Spielzeug- und Baby-Shops auf Shopify: GPSR-Herstellerdaten, Warnhinweise, CE-Nachweise & EUDR-Holzprüfung.",
    h1: "GPSR- & Sicherheits-Check für Spielzeug- & Baby-Shops",
    intro:
      "Spielzeug, Holzspielzeug und Babyartikel unterliegen besonders strengen Sicherheits-, Warnhinweis- und (bei Holz) EUDR-Anforderungen. Scanne deinen Shopify-Shop jetzt kostenlos.",
    defaultPreset: "demo://holz-manufaktur",
    checklistTitle: "Was bei Spielzeug- und Babyprodukten besonders kritisch ist",
    checklistItems: [
      "Altersempfehlungen & Erstickungs-/Kleinteile-Warnhinweise direkt auf der Produktseite",
      "Hersteller & EU-Verantwortliche Person (insbesondere bei Importware)",
      "Archivierte CE-Konformitätserklärungen & Prüfberichte mit Ablauf-Überwachung",
      "Bei Holzspielzeug: Prüfung auf EUDR-Dokumentationspflichten (Frist 30.06.2027 für KMU)",
    ],
    faqs: [
      {
        question: "Kann ich CE-Erklärungen und Prüfberichte direkt pro Produkt archivieren?",
        answer:
          "Ja. Der KredoPass Dokumenten-Agent speichert jedes Lieferanten-PDF mit SHA-256-Hash, verknüpft es mit den passenden SKUs und exportiert bei Bedarf ein fertiges Behörden-Audit-ZIP.",
      },
    ],
    relatedSlugs: ["gpsr-shopify", "eudr-holz-moebel", "empco-shopify"],
  },
  {
    slug: "eudr-kaffee",
    ruleGroup: "EUDR",
    deadlineLabel: "Frist: 30.12.2026 / 30.06.2027 (KMU)",
    title: "EUDR Kaffee & Espresso Check 2027 für Shopify-Röstereien (HS 0901)",
    metaDescription:
      "Verkaufst du Kaffee oder Espresso über Shopify? Prüfe kostenlos deine EUDR-Pflichten (DDS-Referenznummer, 5-Jahres-Nachweis) & EmpCo-Claims wie „klimaneutral“.",
    h1: "EUDR Kaffee & Espresso Check 2027 für Shopify-Shops",
    intro:
      "Kaffee (HS 0901) gehört zu den 7 regulierten Rohstoffen der EU-Entwaldungsverordnung (EUDR). Für KMU endet die Übergangsfrist am 30. Juni 2027 – gleichzeitig drohen seit 09/2026 EmpCo-Abmahnungen für „klimaneutralen Kaffee“.",
    defaultPreset: "demo://kaffee-roesterei",
    checklistTitle: "EUDR- & EmpCo-Pflichten für Kaffeeröstereien & Händler",
    checklistItems: [
      "Erfassung der DDS-Referenznummer (Due Diligence Statement) je Kaffee-Charge / Lieferant",
      "5-Jahres-Dokumentationspflicht über Lieferanten & Rohkaffee-Herkunft (auch als nachgelagerter Händler)",
      "Prüfung von Produkttexten auf unzulässige Aussagen wie „100 % klimaneutral“ oder „nachhaltig“ ohne Nachweis",
      "Exportierbares Audit-Paket für Behörden- & Zollprüfungen auf Knopfdruck",
    ],
    faqs: [
      {
        question: "Betrifft EUDR auch kleine Kaffeeröstereien, die Rohkaffee innerhalb der EU zukaufen?",
        answer:
          "Als nachgelagerter KMU-Händler musst du keine eigene Geolokalisierungs-Sorgfaltserklärung beim Zoll abgeben, bleibst aber verpflichtet, Lieferanten-, Kunden- und Referenzdaten 5 Jahre lang strukturiert aufzubewahren. Importierst du selbst in die EU, brauchst du eine eigene DDS-Referenz.",
      },
      {
        question: "Wie automatisiert KredoPass das Sammeln der DDS-Referenznummern?",
        answer:
          "Schicke deinem Rohkaffee-Importeur einfach einen einmaligen KredoPass Magic-Link (ohne Login) oder leite seine EUDR-Bestätigungs-PDFs weiter. Der Agent ordnet DDS-Nummer, Lot und Herkunft automatisch deinen Shopify-Kaffeesorten zu.",
      },
    ],
    relatedSlugs: ["eudr-schokolade", "empco-shopify", "eudr-holz-moebel"],
  },
  {
    slug: "eudr-schokolade",
    ruleGroup: "EUDR",
    deadlineLabel: "Frist: 30.12.2026 / 30.06.2027 (KMU)",
    title: "EUDR Kakao & Schokolade Check 2027 für Shopify-Shops (HS 1801–1806)",
    metaDescription:
      "Kostenloser EUDR- & EmpCo-Scanner für Schokoladen-, Pralinen- und Kakao-Shops auf Shopify: DDS-Referenznummern, Chargen-Archiv & Green-Claims-Check.",
    h1: "EUDR-Check 2027 für Kakao-, Schokoladen- & Pralinen-Shops",
    intro:
      "Kakao und Schokoladenprodukte (HS 1801–1806) fallen direkt unter die EU-Entwaldungsverordnung (EUDR). Prüfe jetzt in 30 Sekunden deine Katalog-Betroffenheit und eventuelle EmpCo-Textrisiken.",
    defaultPreset: "demo://kaffee-roesterei",
    checklistTitle: "Was Kakao- & Schokoladen-Marken bis Juni 2027 brauchen",
    checklistItems: [
      "Zuordnung von EUDR-DDS-Referenznummern und Chargen zu jedem Kakao-/Schokoladen-SKU",
      "Manipulationssicheres 5-Jahres-Lieferantenarchiv mit SHA-256-Nachweisen",
      "Saubere Trennung zwischen belegbaren Fairtrade-/Bio-Zertifikaten und unzulässigen pauschalen Eco-Claims",
      "Automatische Warnung bei neuen saisonalen Sorten ohne hinterlegten Lieferanten-Nachweis",
    ],
    faqs: [
      {
        question: "Wie hoch sind die Strafen bei EUDR-Verstößen?",
        answer:
          "Die Verordnung sieht empfindliche Sanktionen vor – bis hin zu Geldbußen von mindestens 4 % des EU-weiten Jahresumsatzes sowie möglichen Verkaufsverboten für nicht dokumentierte Chargen.",
      },
    ],
    relatedSlugs: ["eudr-kaffee", "empco-shopify", "eudr-papier"],
  },
  {
    slug: "eudr-holz-moebel",
    ruleGroup: "EUDR",
    deadlineLabel: "Frist: 30.12.2026 / 30.06.2027 (KMU)",
    title: "EUDR Holz, Möbel & Homeware Check 2027 für Shopify (HS 44)",
    metaDescription:
      "Verkaufst du Holzwaren, Schneidebretter oder Möbel auf Shopify? Prüfe kostenlos EUDR-Pflichten (DDS-Referenzen), GPSR-Herstellerangaben & EmpCo-Claims.",
    h1: "EUDR- & GPSR-Check für Holz-, Möbel- & Homeware-Shops",
    intro:
      "Holzprodukte (HS 44) – von Massivholzmöbeln bis zu Küchen- und Dekoartikeln – stehen im Zentrum der EUDR. Für Produkte aus der bisherigen EU-Holzhandelsverordnung gilt der Stichtag bereits ab 30.12.2026.",
    defaultPreset: "demo://holz-manufaktur",
    checklistTitle: "Checkliste für Holz- & Möbel-Brands auf Shopify",
    checklistItems: [
      "Erkennung aller holzhaltigen SKUs im Shopify-Katalog",
      "Speicherung von EUDR-DDS-Referenznummer, Holzart, Herkunftsland & Lieferanten-Lot",
      "Sichtbare GPSR-Hersteller- und Pflege-/Sicherheitsangaben auf der Produktseite",
      "Prüfung von Werbetexten („100 % nachhaltiges Holz“) auf EmpCo-Konformität inkl. FSC/PEFC-Beleg",
    ],
    faqs: [
      {
        question: "Reicht ein FSC- oder PEFC-Zertifikat allein für die EUDR aus?",
        answer:
          "Nein. Zertifizierungen helfen als unterstützender Nachweis, ersetzen aber nicht die gesetzliche EUDR-Sorgfaltspflicht bzw. die Dokumentation der DDS-Referenznummer und Herkunftsdaten.",
      },
    ],
    relatedSlugs: ["eudr-papier", "gpsr-shopify", "digitaler-produktpass-shopify"],
  },
  {
    slug: "eudr-papier",
    ruleGroup: "EUDR",
    deadlineLabel: "Frist: 30.12.2026 / 30.06.2027 (KMU)",
    title: "EUDR Papier, Notizbücher & Papeterie Check 2027 für Shopify (HS 48)",
    metaDescription:
      "Prüfe deinen Papeterie- oder Notizbuch-Shop auf Shopify kostenlos auf EUDR-Pflichten (HS 48), GPSR-Angaben und EmpCo-Verpackungs-Claims.",
    h1: "EUDR-Check 2027 für Papier-, Notizbuch- & Papeterie-Shops",
    intro:
      "Unbedruckte Papier- und Kartonwaren (HS 48) wie Notizbücher, Kalender und Bastelpapiere fallen unter die EUDR (während klassische gedruckte Bücher ausgenommen sind). Prüfe dein Sortiment kostenlos.",
    defaultPreset: "demo://holz-manufaktur",
    checklistTitle: "Worauf Papeterie- & Schreibwaren-Shops achten müssen",
    checklistItems: [
      "Abgrenzung betroffener HS-48-Artikel (Notizbücher, Kartonagen, Kraftpapier)",
      "Lieferanten-Nachweise & DDS-Referenzen zentral im 5-Jahres-Archiv verwalten",
      "Keine pauschalen „öko“ / „grün“ / „biologisch abbaubar“ Aussagen ohne Standard-Nachweis",
      "GPSR-Herstellerkontakt direkt auf jeder Produktseite",
    ],
    faqs: [
      {
        question: "Fallen Versandkartons meines Online-Shops unter die EUDR?",
        answer:
          "Verpackungsmaterial, das ausschließlich zum Schutz oder Transport eines anderen Produkts dient, ist in der Regel ausgenommen – eigenständig verkaufte Papier- und Kartonprodukte (HS 48) sind dagegen erfasst.",
      },
    ],
    relatedSlugs: ["eudr-holz-moebel", "empco-shopify", "gpsr-shopify"],
  },
  {
    slug: "batteriepass-ebike",
    ruleGroup: "DPP / Batteriepass",
    deadlineLabel: "Harte Frist: 18.02.2027",
    title: "EU-Batteriepass 2027 Check für E-Bike & E-Scooter Shopify-Shops (VO 2023/1542)",
    metaDescription:
      "Ab 18. Februar 2027 ist der elektronische QR-Batteriepass für E-Bike-, E-Scooter- (LMT) & Industriebatterien (>2 kWh) Pflicht. Prüfe deinen Shopify-Shop kostenlos.",
    h1: "EU-Batteriepass Check (Frist 18. Februar 2027)",
    intro:
      "Die erste harte Pflichtfrist des EU Digitalen Produktpasses trifft am 18. Februar 2027 alle E-Bike- & E-Scooter-Batterien (LMT), EV-Akkus sowie Industriebatterien über 2 kWh. Prüfe deinen Shop jetzt kostenlos.",
    defaultPreset: "demo://ebike-shop",
    checklistTitle: "Pflichtdaten laut EU-Batterieverordnung 2023/1542 Anhang XIII",
    checklistItems: [
      "Öffentlich per QR-Code abrufbarer Batteriepass je Modell / Serien-Charge",
      "Nennkapazität (Wh/Ah), Spannung (V), Zellchemie & erwartete Lebensdauer (Ladezyklen)",
      "CO2-Fußabdruck der Batterie sowie Rezyklatanteile (Kobalt, Lithium, Nickel, Blei)",
      "GPSR-Hersteller, EU-Verantwortlicher (wichtig bei Import-Akkus!) & Sicherheits-/Entsorgungshinweise",
    ],
    faqs: [
      {
        question: "Betrifft der EU-Batteriepass auch Händler, die E-Bikes oder Ersatzakkus importieren?",
        answer:
          "Ja. Wer LMT-Batterien (E-Bike/E-Scooter) oder Akkus >2 kWh erstmals in der EU in Verkehr bringt, ist hauptverantwortlich – und auch nachgelagerte Händler müssen prüfen, ob der Batteriepass verfügbar ist.",
      },
      {
        question: "Erzeugt KredoPass druckfertige QR-Codes für meine Batterien und Produktseiten?",
        answer:
          "Ja. KredoPass generiert für jedes Produkt eine 5-sprachige öffentliche Batteriepass-Seite (GS1-kompatible URL) sowie druckfertige SVG- und PNG-QR-Codes und bindet den Pass ohne JavaScript auf deiner Shopify-Produktseite ein.",
      },
    ],
    relatedSlugs: ["digitaler-produktpass-shopify", "gpsr-shopify", "empco-shopify"],
  },
  {
    slug: "digitaler-produktpass-shopify",
    ruleGroup: "DPP / Batteriepass",
    deadlineLabel: "Rollout 2027–2029 (ESPR)",
    title: "EU Digitaler Produktpass (DPP / ESPR) für Shopify — Readiness-Check",
    metaDescription:
      "Bereite deinen Shopify-Shop auf den EU Digitalen Produktpass (ESPR 2024/1781) vor: Strukturierte Lieferantendaten, 5-sprachige QR-Pässe & GS1-Links.",
    h1: "EU Digitaler Produktpass (DPP / ESPR) für Shopify",
    intro:
      "Das EU-DPP-Register ist seit Juli 2026 aktiv, Batterien starten im Februar 2027, Textilien, Möbel und Elektronik folgen schrittweise. Sammle deine Lieferantendaten schon heute strukturiert statt in Excel-Chaos.",
    defaultPreset: "demo://ebike-shop",
    checklistTitle: "So machst du deinen Shopify-Katalog schrittweise DPP-ready",
    checklistItems: [
      "Saubere GTINs, SKUs & eindeutige Produkt-IDs (GS1 Digital Link kompatibel)",
      "Strukturierte Material-, Herkunfts- und Zertifikatsdaten direkt in Shopify-Metafeldern",
      "Mehrsprachige öffentliche QR-Produktpass-Seiten (DE, EN, FR, IT, ES) mit SVG/PNG-Export",
      "Lieferanten-Upload-Portal (Magic-Link) zum einfachen Einsammeln von Nachweisen ohne Login",
    ],
    faqs: [
      {
        question: "Lohnt sich ein Produktpass heute schon, wenn meine Branche erst 2028/2029 Pflicht wird?",
        answer:
          "Nur wenn die Daten dir heute schon direkten Nutzen bringen – genau das macht KredoPass: Dieselben Lieferantendaten füllen heute deine Pflicht-GPSR-Angaben, sichern deine EmpCo-Nachweise ab und bilden automatisch deinen fertigen QR-Produktpass.",
      },
    ],
    relatedSlugs: ["batteriepass-ebike", "empco-mode", "gpsr-shopify"],
  },
];

export function findCheckPageBySlug(slug: string): CheckLandingPage | undefined {
  return CHECK_LANDING_PAGES.find((p) => p.slug === slug);
}
