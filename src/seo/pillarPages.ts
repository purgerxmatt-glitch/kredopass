export interface PillarFaqItem {
  question: string;
  answer: string;
}

export interface PillarTableRow {
  col1: string;
  col2: string;
  col3: string;
}

export interface PillarPage {
  path: string;
  lang: "de" | "en";
  eyebrow: string;
  badge: string;
  title: string;
  metaDescription: string;
  h1: string;
  lead: string;
  defaultPreset: "demo://kaffee-roesterei" | "demo://ebike-shop" | "demo://holz-manufaktur";
  countdownDateIso?: string;
  countdownLabel?: string;
  keyFactsTitle: string;
  keyFacts: Array<{ label: string; text: string }>;
  tableTitle: string;
  tableLead: string;
  tableHeaders: [string, string, string];
  tableRows: PillarTableRow[];
  stepsTitle: string;
  steps: Array<{ title: string; text: string }>;
  faqs: PillarFaqItem[];
  ctaTitle: string;
  ctaText: string;
  samplePassportUrl?: string;
  samplePassportLabel?: string;
  relatedPaths: string[];
}

export const PILLAR_PAGES: PillarPage[] = [
  {
    path: "/empco-shopify-check",
    lang: "de",
    eyebrow: "EU-RL 2024/825 (EmpCo) · Seit 27.09.2026 aktiv · Gratis 30s-Check",
    badge: "Abmahn-Check 2026",
    title: "EmpCo 2026 Shopify Check — Verbotene Green Claims kostenlos prüfen | KredoPass",
    metaDescription:
      "Prüfe deinen Shopify-Shop kostenlos in 30 Sekunden auf abmahnfähige Green Claims nach EU-RL 2024/825 (EmpCo): klimaneutral, nachhaltig, eco-friendly & Eigen-Siegel.",
    h1: "EmpCo 2026 für Shopify: Verbotene Green Claims in 30 Sekunden finden",
    lead: "Seit dem 27. September 2026 verbietet die EU-EmpCo-Richtlinie (2024/825) pauschale Umweltaussagen wie „klimaneutral“, „umweltfreundlich“ oder „100 % nachhaltig“ ohne unabhängigen Nachweis. Prüfe deinen Shop jetzt kostenlos, bevor Abmahnvereine es tun.",
    defaultPreset: "demo://kaffee-roesterei",
    keyFactsTitle: "Warum EmpCo für Shopify-Shops jetzt akut ist",
    keyFacts: [
      {
        label: "Seit 27.09.2026",
        text: "Neue Schwarze Liste (Anhang I UWG/EmpCo) gilt unmittelbar im gesamten EU-Binnenmarkt — auch für Schweizer & UK-Shops, die in die EU liefern.",
      },
      {
        label: "Per se verboten",
        text: "Kompensations-Claims wie „klimaneutral“ oder „CO2-neutral“ durch Ausgleichsprojekte sind ohne Ausnahme unzulässig (Anhang I Nr. 4c).",
      },
      {
        label: "1-Klick-Lösung",
        text: "KredoPass erkennt riskante Wörter im gesamten Shopify-Katalog, schlägt sicherere Alternativen vor und bietet jederzeit 1-Klick-Undo.",
      },
      {
        label: "Beleg statt Löschung",
        text: "Für echte Zertifikate (GOTS, FSC, RWS, EU-Bio) lädst du das Lieferanten-PDF hoch — KredoPass verknüpft den Nachweis im Produktpass.",
      },
    ],
    tableTitle: "Die 8 häufigsten EmpCo-Abmahnfallen in Shopify-Shops (mit Alternativen)",
    tableLead: "Diese Formulierungen führen in deutschen, österreichischen und EU-Shops aktuell am häufigsten zu Beanstandungen — und so formulierst du sie sauber um:",
    tableHeaders: ["Riskante Formulierung", "EmpCo-Rechtsgrundlage", "Sicherere Alternative / Maßnahme"],
    tableRows: [
      {
        col1: "„100 % klimaneutral“ / „CO2-neutral“",
        col2: "EU-RL 2024/825 Anhang I Nr. 4c (Kompensationsverbot)",
        col3: "Konkrete Reduktion nennen (z. B. „Produktion mit 100 % Ökostrom, Nachweis im Produktpass“).",
      },
      {
        col1: "„Umweltfreundlich“ / „Eco-friendly“",
        col2: "Anhang I Nr. 4a (allgemeine Umweltaussage ohne Beleg)",
        col3: "Spezifisches Merkmal benennen (z. B. „Gehäuse aus 80 % recyceltem Aluminium“).",
      },
      {
        col1: "„Nachhaltig produziert“ / „Grün“",
        col2: "Anhang I Nr. 4a / UWG § 5 (unbestimmter Global-Claim)",
        col3: "Auf konkretes Dritt-Zertifikat verweisen (z. B. „GOTS-zertifizierte Baumwolle, Zertifikat Nr. …“).",
      },
      {
        col1: "Eigenes „Eco-Siegel“ / selbst erstelltes Badge",
        col2: "Anhang I Nr. 2a (unzulässiges Nachhaltigkeitssiegel)",
        col3: "Eigen-Badge entfernen; nur offiziell akkreditierte Dritt-Siegel (Blauer Engel, EU Ecolabel, FSC) zeigen.",
      },
      {
        col1: "„Klimapositiv“ / „Net-Zero Produkt“",
        col2: "Anhang I Nr. 4c (irreführende Treibhausgas-Kompensation)",
        col3: "Streichung oder geprüfter Produkt-CO2-Fußabdruck in kg CO2e nach ISO 14067.",
      },
      {
        col1: "„Biologisch abbaubar“ (ohne Norm)",
        col2: "Art. 6 EmpCo (fehlende Rahmenbedingungen / Zeitraum)",
        col3: "Norm & Bedingungen präzisieren (z. B. „Industriell kompostierbar nach EN 13432“).",
      },
      {
        col1: "„100 % recycelbar“ (Gesamtprodukt gemeint)",
        col2: "Anhang I Nr. 4b (Teil-Eigenschaft als Gesamt-Claim)",
        col3: "Klar abgrenzen (z. B. „Außenkarton aus FSC-Mix-Papier, im Altpapier recycelbar“).",
      },
      {
        col1: "„Bis 2030 klimaneutral“ (ohne Prüfplan)",
        col2: "Art. 6 Abs. 2 lit. d (Zukunftsversprechen ohne Meilensteine)",
        col3: "Nur mit öffentlich zugänglichem, unabhängig geprüftem Umsetzungsplan verwenden.",
      },
    ],
    stepsTitle: "So bereinigst du deinen Shopify-Shop in 3 Minuten",
    steps: [
      {
        title: "1. Kostenlosen 30s-Web-Scan starten",
        text: "Gib oben deine Shop-Domain ein — KredoPass prüft öffentlich sichtbare Seiten sofort Read-Only ohne Anmeldung.",
      },
      {
        title: "2. Gesamten Shopify-Katalog automatisch scannen",
        text: "Nach Installation der Shopify App scannt KredoPass alle Produktbeschreibungen, Titel und Metadaten über die GraphQL Admin API 2026-10.",
      },
      {
        title: "3. 1-Klick sicher umformulieren oder Zertifikat verknüpfen",
        text: "Jeden Treffer kannst du mit 1 Klick sauber umschreiben (inkl. sofortigem Undo & SHA-256-Protokoll) oder mit deinem Lieferanten-PDF rechtssicher belegen.",
      },
    ],
    faqs: [
      {
        question: "Gilt EmpCo auch für kleine Shopify-Shops und Einzelunternehmen?",
        answer:
          "Ja. Die EmpCo-Richtlinie kennt keine Kleinunternehmer-Ausnahme im Verbraucherschutzrecht — auch kleine D2C-Marken und Shops aus der Schweiz mit Versand in die EU fallen darunter.",
      },
      {
        question: "Was kostet eine EmpCo-Abmahnung im Vergleich zur Automatisierung?",
        answer:
          "Wettbewerbsrechtliche Abmahnungen inklusive Vertragsstrafe und Anwaltskosten bewegen sich schnell im vier- bis fünfstelligen Euro-Bereich. Der KredoPass-Risikoscan bis 50 Produkte ist dauerhaft kostenlos, der Starter-Tarif kostet 29 USD/Monat mit 14 Tagen Gratis-Test.",
      },
      {
        question: "Ersetzt KredoPass eine anwaltliche Rechtsberatung?",
        answer:
          "Nein. KredoPass ist ein technisches Automatisierungs- und Dokumentationswerkzeug für EU-Compliance, keine individuelle Rechtsberatung.",
      },
    ],
    ctaTitle: "Jetzt deinen kompletten Shopify-Katalog automatisch absichern",
    ctaText: "Kostenloser Basis-Scan für bis zu 50 Produkte · 14 Tage gratis testen · EU-Serverstandort Deutschland · keine Endkundendaten.",
    relatedPaths: ["/gpsr-shopify-app", "/eu-batteriepass-shopify", "/eudr-shopify-dds", "/en/shopify-eu-compliance"],
  },
  {
    path: "/eu-batteriepass-shopify",
    lang: "de",
    eyebrow: "EU-Batterieverordnung (VO 2023/1542) · Pflicht ab 18.02.2027",
    badge: "Countdown 18.02.2027",
    title: "EU-Batteriepass für Shopify — Pflicht ab 18.02.2027 (QR-Pass & App) | KredoPass",
    metaDescription:
      "Am 18. Februar 2027 wird der digitale EU-Batteriepass nach VO (EU) 2023/1542 Pflicht für E-Bike-, LMT- & Industriebatterien. QR-Batteriepass für Shopify in 5 Sprachen.",
    h1: "EU-Batteriepass für Shopify: Pflicht ab 18. Februar 2027",
    lead: "Verkaufst du E-Bikes, E-Scooter, Ersatzakkus (LMT-Batterien) oder Industriebatterien >2 kWh in der EU? Ab dem 18. Februar 2027 schreibt Art. 77 der EU-Batterieverordnung (2023/1542) einen digitalen QR-Batteriepass vor. Mit KredoPass erstellst du ihn direkt aus Lieferanten-PDFs.",
    defaultPreset: "demo://ebike-shop",
    countdownDateIso: "2027-02-18",
    countdownLabel: "bis zur EU-Batteriepass-Pflicht (18.02.2027)",
    keyFactsTitle: "Was ab 18. Februar 2027 gesetzlich verlangt wird",
    keyFacts: [
      {
        label: "Betroffene Akkus",
        text: "Alle LMT-Batterien (E-Bikes, E-Scooter, Pedelecs), Industriebatterien über 2 kWh sowie EV-Antriebsbatterien auf dem EU-Markt.",
      },
      {
        label: "Pflicht-QR-Code",
        text: "Jede Batterie benötigt einen eindeutig lesbaren QR-Code (GS1-Link-kompatibel), der auf den digitalen Batteriepass verweist.",
      },
      {
        label: "Pflichtdaten",
        text: "Nennkapazität (Wh), Spannung, Zellchemie, CO2-Fußabdruck, Hersteller & EU-Verantwortlicher, Sicherheits- und Entsorgungshinweise.",
      },
      {
        label: "Zero-JS Storefront",
        text: "KredoPass synchronisiert die Daten in native Shopify-Metafelder und stellt druckfertige SVG/PNG-QR-Codes sowie 5-sprachige Pass-Seiten bereit.",
      },
    ],
    tableTitle: "Pflichtfelder im EU-Batteriepass (VO 2023/1542 Anhang XIII) & Umsetzung in KredoPass",
    tableLead: "Alle zentralen Datenfelder, die Händler und Importeure im öffentlichen Teil des Batteriepasses bereithalten müssen:",
    tableHeaders: ["Datenfeld nach VO 2023/1542", "Typischer Inhalt (Beispiel E-Bike-Akku)", "Automatisierung in KredoPass"],
    tableRows: [
      {
        col1: "Batteriekategorie & Modellkennung",
        col2: "LMT (Light Means of Transport), GTIN / SKU / Charge",
        col3: "Automatisch aus Shopify-Produktvarianten & Barcode importiert.",
      },
      {
        col1: "Technische Kerndaten (Wh, V, Chemie)",
        col2: "500 Wh · 36 V · Lithium-Ionen (NMC/LFP)",
        col3: "Dokumenten-Agent extrahiert Werte direkt aus Datenblatt-PDFs.",
      },
      {
        col1: "CO2-Fußabdruck & Konformität",
        col2: "kg CO2e / kWh, CE-Konformität, UN 38.3 Prüfbericht",
        col3: "Original-Zertifikat wird mit SHA-256-Hash im 5-Jahres-Vault abgelegt.",
      },
      {
        col1: "Hersteller & EU-Verantwortlicher (GPSR)",
        col2: "Name, Postanschrift, elektronische Kontaktadresse in der EU",
        col3: "Kein Login für Lieferanten nötig: Magic-Link-Formular + 1-Klick-Freigabe.",
      },
      {
        col1: "QR-Code für Verpackung & Produktseite",
        col2: "Druckfertiger QR-Code (SVG / 512px PNG) + 5 EU-Sprachen",
        col3: "Sofort-Download pro SKU + 0-KB-JS Liquid Block im Shopify-Theme.",
      },
    ],
    stepsTitle: "In 4 einfachen Schritten zum fertigen Batteriepass im Shopify-Shop",
    steps: [
      {
        title: "1. Datenblatt hochladen oder Magic-Link an Lieferanten senden",
        text: "Lade das Akku-Datenblatt (PDF) hoch oder sende deinem Hersteller einen kostenlosen Upload-Link ohne Account-Pflicht.",
      },
      {
        title: "2. KI-Dokumenten-Agent extrahiert alle Pflichtfelder",
        text: "Kapazität, Chemie, CO2-Wert, Hersteller und Warnhinweise werden automatisch ausgelesen und deinem Shopify-Produkt zugeordnet.",
      },
      {
        title: "3. 1-Klick-Freigabe → Metafelder & öffentlicher QR-Pass live",
        text: "Deine Produktseite zeigt automatisch den schnellen Zero-JS Compliance-Block, und dein 5-sprachiger QR-Pass ist sofort online.",
      },
      {
        title: "4. QR-Code drucken & SHA-256-Prüfarchiv sichern",
        text: "Lade den druckfertigen SVG/PNG QR-Code herunter und exportiere bei Kontrollen das manipulationssichere Audit-ZIP.",
      },
    ],
    faqs: [
      {
        question: "Gilt die Batteriepass-Pflicht auch für Ersatzakkus von E-Bikes?",
        answer:
          "Ja. E-Bike- und E-Scooter-Akkus fallen unter LMT-Batterien (Light Means of Transport) und unterliegen ab dem 18. Februar 2027 der digitalen Batteriepass-Pflicht gem. Art. 77 VO (EU) 2023/1542.",
      },
      {
        question: "Kann ich mir einen echten KredoPass Batteriepass live ansehen?",
        answer:
          "Ja! Unser Live-Beispiel für einen 500Wh-LMT-E-Bike-Akku in 5 Sprachen (DE/EN/FR/IT/ES) ist jederzeit öffentlich abrufbar.",
      },
      {
        question: "Wie lange müssen Prüfberichte und Lieferantennachweise aufbewahrt werden?",
        answer:
          "KredoPass speichert hochgeladene Nachweise und Änderungsprotokolle revisionssicher mit kryptografischer SHA-256-Hash-Kette auf EU-Servern in Deutschland.",
      },
    ],
    ctaTitle: "Schau dir jetzt unseren Live-EU-Batteriepass in 5 Sprachen an",
    ctaText: "Erlebe in 10 Sekunden, was deine Kunden und Marktüberwachungsbehörden beim Scan des QR-Codes sehen.",
    samplePassportUrl: "/p/kp-voltcraft-lmt-500wh",
    samplePassportLabel: "Live-Batteriepass (500Wh E-Bike) ansehen →",
    relatedPaths: ["/digitaler-produktpass-shopify", "/gpsr-shopify-app", "/empco-shopify-check", "/en/shopify-eu-compliance"],
  },
  {
    path: "/gpsr-shopify-app",
    lang: "de",
    eyebrow: "EU-Produktsicherheitsverordnung (GPSR 2023/988) · Zero-JS Shopify Block",
    badge: "0 KB Externes JS",
    title: "GPSR für Shopify: Hersteller & EU-Verantwortlicher ohne Speed-Verlust | KredoPass",
    metaDescription:
      "Erfülle die EU-GPSR (VO 2023/988) Art. 19 in Shopify mit nativen Metafeldern & 0-KB-JavaScript Liquid Block. Inkl. Lieferanten-Magic-Links & PDF-Extraktion.",
    h1: "GPSR für Shopify: Alle Pflichtangaben nach Art. 19 — mit 0 KB JavaScript",
    lead: "Seit Dezember 2024 muss jede EU-Produktseite Herstellername, Postanschrift, elektronischen Kontakt, EU-Verantwortliche Person und Sicherheitswarnungen zeigen. Viele GPSR-Apps bremsen deinen Shop mit schwerem JavaScript aus — KredoPass rendert zu 100 % nativ über Shopify Liquid Metafelder.",
    defaultPreset: "demo://ebike-shop",
    keyFactsTitle: "GPSR Art. 19 Pflichtangaben auf jeder Shopify-Produktseite",
    keyFacts: [
      {
        label: "Hersteller",
        text: "Vollständiger Name, eingetragener Handelsname oder Marke sowie vollständige Postanschrift und E-Mail/URL.",
      },
      {
        label: "EU-Verantwortlicher",
        text: "Pflicht für alle Produkte von Herstellern außerhalb der EU (z. B. Schweiz, UK, USA, China).",
      },
      {
        label: "Identifikation",
        text: "Produktabbildung, Typ-, Chargen-, Seriennummer oder GTIN/SKU zur eindeutigen Zuordnung.",
      },
      {
        label: "Warnhinweise",
        text: "Sicherheits- und Warnhinweise in der jeweiligen Landessprache der belieferten EU-Kunden.",
      },
    ],
    tableTitle: "Vergleich: Klassische GPSR-Apps vs. KredoPass Zero-JS Autopilot",
    tableLead: "Warum moderne Shopify-Shops auf native Metafelder statt JavaScript-Widgets setzen:",
    tableHeaders: ["Kriterium", "Herkömmliche GPSR-Apps", "KredoPass (2026 Built-for-Shopify-Architektur)"],
    tableRows: [
      {
        col1: "Storefront-Ladegeschwindigkeit",
        col2: "Lädt externe JS-Skripte & API-Aufrufe bei jedem Seitenaufruf",
        col3: "0 KB externes JavaScript — reiner Liquid Theme App Block aus Shopify Metafeldern.",
      },
      {
        col1: "Datenbeschaffung bei Lieferanten",
        col2: "Manuelles Abtippen in CSV-Tabellen oder E-Mail-Pingpong",
        col3: "PDF-Dokumenten-Agent + No-Login Lieferanten-Magic-Links.",
      },
      {
        col1: "Mehrsprachige Sicherheitshinweise",
        col2: "Oft nur eine Sprache oder manuelle Übersetzung nötig",
        col3: "Öffentlicher 5-sprachiger Produktpass (DE/EN/FR/IT/ES) automatisch inklusive.",
      },
      {
        col1: "Zusätzliche EU-Pflichten (2026/2027)",
        col2: "Nur GPSR — separate Apps für EmpCo, EUDR & Batteriepass nötig",
        col3: "Alles in einer App: EmpCo + GPSR + EUDR + QR-Produkt- & Batteriepass.",
      },
      {
        col1: "Datenschutz & Hosting",
        col2: "Oft US-Cloud / Drittanbieter-Tracker",
        col3: "EU-Server in Deutschland (Hetzner), null Endkundendaten (Zero PII).",
      },
    ],
    stepsTitle: "GPSR in Shopify in unter 5 Minuten einrichten",
    steps: [
      {
        title: "1. Katalog automatisch auf GPSR-Lücken scannen",
        text: "KredoPass erkennt sofort, bei welchen Produkten Herstelleradresse, E-Mail oder EU-Verantwortlicher fehlen.",
      },
      {
        title: "2. Lieferanten-PDFs reinwerfen oder Magic-Link teilen",
        text: "Der Dokumenten-Agent liest Hersteller-, Adress- und Sicherheitsdaten aus PDFs aus — du gibst sie mit 1 Klick frei.",
      },
      {
        title: "3. Zero-JS Theme-Block im Shopify-Editor aktivieren",
        text: "Füge im Theme-Customizer einmalig den Block „KredoPass EU Compliance“ zur Produktvorlage hinzu — fertig für alle Produkte.",
      },
    ],
    faqs: [
      {
        question: "Brauche ich als Schweizer Shopify-Händler eine EU-Verantwortliche Person?",
        answer:
          "Ja. Wenn du als Unternehmen mit Sitz in der Schweiz (Nicht-EU/EWR) Verbraucherprodukte direkt an Kunden in Deutschland, Österreich oder anderen EU-Ländern verkaufst, verlangt die GPSR eine verantwortliche Person mit Sitz in der EU.",
      },
      {
        question: "Verlangsamt der KredoPass GPSR-Block meinen Shopify-Shop?",
        answer:
          "Nein! Der Theme App Block nutzt ausschließlich native Shopify-Metafelder (`kredopass.compliance_passport`) und lädt 0 KB externes JavaScript — perfekt für Google Core Web Vitals.",
      },
      {
        question: "Bleiben meine GPSR-Daten in Shopify gespeichert?",
        answer:
          "Ja, alle freigegebenen Daten werden sauber als strukturierte JSON-Metafelder direkt an deinen Shopify-Produkten gespeichert.",
      },
    ],
    ctaTitle: "Prüfe jetzt kostenlos, wo deinem Shop GPSR-Pflichtangaben fehlen",
    ctaText: "30-Sekunden-Check ohne Login · Zero-JS Shopify Liquid Block · EU-Hosting in Deutschland.",
    relatedPaths: ["/empco-shopify-check", "/eu-batteriepass-shopify", "/digitaler-produktpass-shopify", "/en/shopify-eu-compliance"],
  },
  {
    path: "/eudr-shopify-dds",
    lang: "de",
    eyebrow: "EU-Entwaldungsverordnung (EUDR 2023/1115) · DDS & 5-Jahres-Archiv",
    badge: "EUDR Autopilot",
    title: "EUDR für Shopify-Händler: DDS-Referenznummern & Lieferanten-Nachweise | KredoPass",
    metaDescription:
      "Automatisiere EUDR-Sorgfaltspflichten (VO 2023/1115) in Shopify für Kaffee, Kakao, Holz, Papier, Leder & Kautschuk. DDS-Extraktion & 5-Jahres-SHA-256-Archiv.",
    h1: "EUDR für Shopify: DDS-Referenznummern & Lieferanten-Nachweise automatisieren",
    lead: "Verkaufst du Kaffee, Schokolade/Kakao, Holzprodukte, Papier/Bücher, Lederwaren oder Naturkautschuk in der EU? Die EU-Entwaldungsverordnung (EUDR) verlangt lückenlose DDS-Referenznummern und eine 5-jährige Aufbewahrungspflicht — KredoPass erledigt Einsammlung, Extraktion und Archivierung.",
    defaultPreset: "demo://holz-manufaktur",
    keyFactsTitle: "Die 4 Bausteine für EUDR-Sicherheit im E-Commerce",
    keyFacts: [
      {
        label: "Rohstoff-Erkennung",
        text: "KredoPass erkennt automatisch potenziell EUDR-relevante Produkte in deinem Shopify-Katalog (Kaffee, Kakao, Holz, Leder, Kautschuk).",
      },
      {
        label: "DDS-Extraktion",
        text: "Lade Lieferanten-Bestätigungen als PDF hoch oder leite sie per E-Mail an deinen persönlichen KredoPass-Vault weiter.",
      },
      {
        label: "No-Login Portal",
        text: "Schicke Lieferanten einen Magic-Link — sie tragen DDS-Nummer, Herkunftsland und Charge direkt ein.",
      },
      {
        label: "5-Jahres-Audit-ZIP",
        text: "Jedes Dokument wird mit SHA-256-Hash-Kette gesichert und lässt sich bei Behördenanfragen mit 1 Klick als Prüf-ZIP exportieren.",
      },
    ],
    tableTitle: "Welche Shopify-Produktgruppen unter die EUDR (VO 2023/1115) fallen",
    tableLead: "Übersicht der 7 EUDR-Rohstoffe und typischer Produkte im Shopify-Handel:",
    tableHeaders: ["EUDR-Rohstoff (HS-Codes)", "Typische Shopify-Produkte", "Was KredoPass automatisch erfasst"],
    tableRows: [
      {
        col1: "Kaffee (HS 0901)",
        col2: "Röstkaffee, Espresso-Bohnen, Kaffeekapseln",
        col3: "DDS-Referenz, Ursprungsland, Chargen-/Lot-Nummer, Bio/Fairtrade-PDF.",
      },
      {
        col1: "Kakao (HS 1801–1806)",
        col2: "Schokolade, Kakaopulver, Pralinen, Backzutaten",
        col3: "Lieferanten-DDS, Produktionslos, Gültigkeitsdauer & Verknüpfung zur SKU.",
      },
      {
        col1: "Holz & Papier (HS 44, 48, 49, 94)",
        col2: "Schneidebretter, Möbel, Holzspielzeug, Bücher, Kartonagen",
        col3: "DDS-Nummer, FSC/PEFC-Zertifikate, Herkunftsregion & Audit-Hash.",
      },
      {
        col1: "Rind & Leder (HS 41, 42)",
        col2: "Ledertaschen, Gürtel, Geldbörsen, Schuhe",
        col3: "Lieferanten-Magic-Link für Gerberei/Großhändler + Nachweis-Archiv.",
      },
      {
        col1: "Kautschuk (HS 40)",
        col2: "Fahrradreifen, Yoga-Matten, Gummistiefel, Dichtungen",
        col3: "Automatische Zuordnung zur Produkt-SKU & Ablauf-Erinnerung.",
      },
    ],
    stepsTitle: "So baust du dein EUDR-5-Jahres-Archiv ohne Excel-Chaos",
    steps: [
      {
        title: "1. Katalog scannen → EUDR-Produkte automatisch markieren",
        text: "KredoPass kennzeichnet sofort alle betroffenen SKUs und zeigt fehlende DDS-Referenzen direkt im Dashboard.",
      },
      {
        title: "2. Lieferanten-Link senden oder PDF weiterleiten",
        text: "Dein Lieferant lädt die DDS-Bestätigung ohne Registrierung hoch — oder du leitest seine Mail an deine KredoPass-Vault-Adresse weiter.",
      },
      {
        title: "3. 1-Klick-Freigabe & manipulationssicheres Audit-ZIP",
        text: "Nach deiner Freigabe sind alle DDS-Daten am Produkt verknüpft und jederzeit als SHA-256-verifiziertes Prüfpaket exportierbar.",
      },
    ],
    faqs: [
      {
        question: "Wie lange müssen EUDR-Sorgfaltserklärungen und DDS-Nummern gespeichert werden?",
        answer:
          "Die EUDR schreibt eine Aufbewahrungsfrist von mindestens 5 Jahren vor. KredoPass archiviert Nachweise inklusive Zeitstempel und SHA-256-Prüfsumme direkt exportierbar als ZIP.",
      },
      {
        question: "Müssen meine Lieferanten für KredoPass einen Account anlegen?",
        answer:
          "Nein! Über die KredoPass Supplier Magic Links öffnen Lieferanten ein simples Web-Formular ohne Passwort und laden ihre DDS-Nummer + Zertifikat in 60 Sekunden hoch.",
      },
      {
        question: "Ersetzt KredoPass die Einreichung im EU-TRACES-System?",
        answer:
          "Als nachgelagerter Händler/Importeur sammelst, prüfst und archivierst du mit KredoPass die DDS-Referenznummern deiner Vorlieferanten bzw. deiner eigenen TRACES-Meldungen geordnet pro Shopify-SKU.",
      },
    ],
    ctaTitle: "Teste den EUDR- & EmpCo-Scanner jetzt an deinem Shopify-Shop",
    ctaText: "30-Sekunden-Check kostenlos · Keine Installation nötig · SHA-256 Audit-Archiv in der EU.",
    relatedPaths: ["/empco-shopify-check", "/gpsr-shopify-app", "/digitaler-produktpass-shopify", "/en/shopify-eu-compliance"],
  },
  {
    path: "/digitaler-produktpass-shopify",
    lang: "de",
    eyebrow: "EU ESPR & Digitaler Produktpass (DPP) · 5-sprachige QR-Pässe",
    badge: "DPP-Ready",
    title: "Digitaler Produktpass (DPP) für Shopify — QR-Codes & 5 EU-Sprachen | KredoPass",
    metaDescription:
      "Erstelle mehrsprachige Digitale Produktpässe (DPP) mit druckfertigen SVG/PNG QR-Codes direkt für deinen Shopify-Shop. Für GPSR, EmpCo, EUDR & EU-Batteriepass.",
    h1: "Digitaler Produktpass (DPP) für Shopify: QR-Pässe auf Knopfdruck",
    lead: "Die EU-Ökodesign-Verordnung (ESPR) und die Batterieverordnung machen den Digitalen Produktpass schrittweise zum Standard im europäischen Handel. Mit KredoPass bekommt jedes Shopify-Produkt sofort eine 5-sprachige Pass-Seite (DE/EN/FR/IT/ES) plus druckfertigen QR-Code.",
    defaultPreset: "demo://ebike-shop",
    keyFactsTitle: "Was dein KredoPass Produktpass sofort löst",
    keyFacts: [
      {
        label: "1 QR-Code, 4 Pflichten",
        text: "Bündelt GPSR-Hersteller & Warnhinweise, EmpCo-Zertifikatsbelege, EUDR-Herkunft und Batteriepass-Daten auf einer sauberen Seite.",
      },
      {
        label: "5 EU-Sprachen sofort",
        text: "Kunden und Behörden wechseln per Klick zwischen Deutsch, Englisch, Französisch, Italienisch und Spanisch.",
      },
      {
        label: "Druckfertige QR-Codes",
        text: "Jede SKU erhält sofort einen gestochen scharfen SVG- und 512px-PNG-QR-Code für Verpackung, Etikett und Beipackzettel.",
      },
      {
        label: "GS1-Digital-Link-Struktur",
        text: "Saubere GTIN/SKU-Zuordnung und dauerhaft stabile URLs auf EU-Servern in Deutschland.",
      },
    ],
    tableTitle: "EU-Zeitplan für Produktpässe & Compliance im Shopify-Handel (2026–2029)",
    tableLead: "Warum es sich lohnt, strukturierte Produkt- und Lieferantendaten schon heute zentral aufzubauen:",
    tableHeaders: ["Frist", "EU-Regelwerk", "Auswirkung für Shopify-Händler"],
    tableRows: [
      {
        col1: "Aktiv (seit 12/2024)",
        col2: "GPSR (VO 2023/988)",
        col3: "Hersteller, EU-Verantwortlicher & Sicherheitshinweise auf jeder EU-Produktseite Pflicht.",
      },
      {
        col1: "Aktiv (seit 27.09.2026)",
        col2: "EmpCo (RL 2024/825)",
        col3: "Verbot unbelegter Green Claims („klimaneutral“, „nachhaltig“) & selbst gebastelter Öko-Siegel.",
      },
      {
        col1: "Ab 18.02.2027",
        col2: "EU-Batterieverordnung (2023/1542)",
        col3: "Digitaler QR-Batteriepass Pflicht für LMT- (E-Bike/E-Scooter), EV- & Industriebatterien >2 kWh.",
      },
      {
        col1: "2027 (gestaffelt)",
        col2: "EUDR (VO 2023/1115)",
        col3: "Entwaldungsfreie Lieferketten & DDS-Nachweispflicht für Kaffee, Kakao, Holz, Papier, Leder, Kautschuk.",
      },
      {
        col1: "2027–2029",
        col2: "ESPR Produktpässe (Textilien, Möbel, Elektronik)",
        col3: "Schrittweise Einführung digitaler Material-, Reparatur- & Recycling-Pässe per QR-Code.",
      },
    ],
    stepsTitle: "So startest du heute mit Digitalen Produktpässen in Shopify",
    steps: [
      {
        title: "1. Shop mit KredoPass verbinden",
        text: "Deine Shopify-Produkte inklusive SKU und GTIN werden über GraphQL automatisch importiert — jeder Artikel erhält sofort seinen eigenen Produktpass-Link.",
      },
      {
        title: "2. Zertifikate & Herstellerdaten per KI übernehmen",
        text: "Dokumenten-Agent liest PDFs aus oder sammelt sie per Magic-Link direkt von deinen Lieferanten ein.",
      },
      {
        title: "3. Im Shop anzeigen & auf Verpackung drucken",
        text: "Zero-JS Theme-Block verlinkt den Produktpass automatisch auf der Shopify-Produktseite; SVG/PNG QR-Codes stehen sofort zum Druck bereit.",
      },
    ],
    faqs: [
      {
        question: "Brauchen meine Kunden eine App, um den QR-Produktpass zu öffnen?",
        answer:
          "Nein. Jede Smartphone-Kamera öffnet direkt die schnelle, mobile KredoPass-Produktpass-Seite im Browser — ganz ohne Login und ohne Tracking-Banner.",
      },
      {
        question: "Sind die Produktpässe schon im kostenlosen Tarif enthalten?",
        answer:
          "Ja! Bereits im Free-Tarif (bis 50 Produkte) kannst du deinen Katalog scannen, den Zero-JS GPSR-Block nutzen und öffentliche QR-Produktpässe testen.",
      },
      {
        question: "Wo werden die Produktpass-Seiten gehostet?",
        answer:
          "Alle Produktpass-Seiten und Nachweis-Archive laufen auf EU-Servern in Deutschland (Hetzner) ohne Google-Tracking und ohne Speicherung von Endkundendaten.",
      },
    ],
    ctaTitle: "Sieh dir jetzt einen echten 5-sprachigen KredoPass Produktpass live an",
    ctaText: "Inklusive QR-Code, GPSR-Angaben, Batterie-Daten und sofortigem Sprachwechsel (DE/EN/FR/IT/ES).",
    samplePassportUrl: "/p/kp-voltcraft-lmt-500wh",
    samplePassportLabel: "Öffentlichen Produktpass live ansehen →",
    relatedPaths: ["/eu-batteriepass-shopify", "/gpsr-shopify-app", "/empco-shopify-check", "/en/shopify-eu-compliance"],
  },
  {
    path: "/en/shopify-eu-compliance",
    lang: "en",
    eyebrow: "EU Market-Location Rule · EmpCo, GPSR, EUDR & Battery Passport (2026/2027)",
    badge: "Free 30s EU Check",
    title: "Shopify EU Compliance App — EmpCo Green Claims, GPSR, EUDR & QR Product Passports | KredoPass",
    metaDescription:
      "Selling into the EU on Shopify from the US, UK, Switzerland, or EU? Scan EmpCo green claims, GPSR gaps, EUDR DDS & 2027 Battery Passports in 30 seconds.",
    h1: "Shopify EU Compliance & Digital Product Passports on Autopilot",
    lead: "Selling to European customers from the EU, Switzerland, UK, or US? Four overlapping EU regulations now apply to your Shopify storefront: EmpCo Green Claims (active since Sept 2026), GPSR product safety, the EU Battery Passport (mandatory Feb 18, 2027), and EUDR. Scan your store free in 30 seconds.",
    defaultPreset: "demo://ebike-shop",
    countdownDateIso: "2027-02-18",
    countdownLabel: "until the mandatory EU Battery Passport deadline (Feb 18, 2027)",
    keyFactsTitle: "Built for Shopify merchants selling across Europe",
    keyFacts: [
      {
        label: "EmpCo (2024/825)",
        text: "Detects risky terms like 'climate neutral', 'eco-friendly', or self-made eco badges — with 1-click safe rewrites and instant undo.",
      },
      {
        label: "GPSR Zero-JS Block",
        text: "Syncs manufacturer, EU Responsible Person & safety warnings into native Shopify metafields with 0 KB external JavaScript.",
      },
      {
        label: "No-Login Supplier Links",
        text: "Upload supplier PDFs or send a 1-click Magic Link so suppliers submit GPSR, EUDR DDS & battery data without creating an account.",
      },
      {
        label: "5-Language QR Passports",
        text: "Every SKU gets a multilingual EU Digital Product Passport (EN/DE/FR/IT/ES), printable SVG/PNG QR codes & a SHA-256 audit ZIP.",
      },
    ],
    tableTitle: "4 EU Regulations Covered in One Lightweight Shopify App",
    tableLead: "Stop stitching together four separate plugins that slow down your storefront:",
    tableHeaders: ["EU Regulation", "Enforcement Status", "How KredoPass Automates It"],
    tableRows: [
      {
        col1: "EmpCo Directive (EU) 2024/825",
        col2: "Active since Sept 27, 2026",
        col3: "Scans product descriptions for banned green claims, suggests safe rewrites with 1-click undo, or links verified certificates.",
      },
      {
        col1: "GPSR Regulation (EU) 2023/988",
        col2: "Active since Dec 2024",
        col3: "Extracts manufacturer & EU Responsible Person data from PDFs and displays a 0 KB JS Liquid storefront block.",
      },
      {
        col1: "EU Battery Regulation (EU) 2023/1542",
        col2: "QR Passport mandatory Feb 18, 2027",
        col3: "Generates public 5-language Battery Passports + print-ready SVG/PNG QR codes for LMT, e-bike & industrial batteries.",
      },
      {
        col1: "EUDR Regulation (EU) 2023/1115",
        col2: "Phased enforcement 2027",
        col3: "Flags wood, coffee, cocoa, paper, leather & rubber SKUs, collects DDS references via Magic Links & archives 5-year SHA-256 ZIPs.",
      },
    ],
    stepsTitle: "Go from compliance risk to audit-ready in 3 simple steps",
    steps: [
      {
        title: "1. Run the free 30-second public check",
        text: "Test any live Shopify storefront URL above (read-only, no login required) to spot immediate EmpCo and GPSR gaps.",
      },
      {
        title: "2. Install KredoPass & upload supplier PDFs",
        text: "Auto-sync products via Shopify GraphQL API (2026-10), extract compliance data from PDFs or Magic Links, and approve in one click.",
      },
      {
        title: "3. Publish your Zero-JS block & QR Product Passports",
        text: "Add the native Liquid app block to your product template, download print-ready QR codes, and export SHA-256 audit packs anytime.",
      },
    ],
    faqs: [
      {
        question: "Do US, UK, or Swiss Shopify stores need to comply with EU GPSR and EmpCo?",
        answer:
          "Yes. Under the EU market-location principle, any merchant actively targeting or shipping consumer goods to EU buyers must comply with GPSR (including an EU Responsible Person) and EmpCo green-claim rules.",
      },
      {
        question: "Does KredoPass slow down my Shopify theme or collect customer PII?",
        answer:
          "No. KredoPass uses a 0 KB external JavaScript Liquid Theme App Extension powered by native Shopify metafields, stores zero customer PII, and is hosted strictly in Germany (EU).",
      },
      {
        question: "What does KredoPass cost?",
        answer:
          "KredoPass includes a Free plan (up to 50 products), plus Starter ($29/mo), Growth ($79/mo), and Scale ($149/mo) — all managed natively through Shopify App Pricing with a 14-day free trial and 20% annual discount.",
      },
    ],
    ctaTitle: "Explore the live EU Product Passport or interactive Admin Demo",
    ctaText: "Hosted in Germany (EU) · Zero customer PII · 14-day free trial via Shopify App Pricing · Technical tool, not legal advice.",
    samplePassportUrl: "/p/kp-voltcraft-lmt-500wh?lang=en",
    samplePassportLabel: "View Live English QR Passport →",
    relatedPaths: ["/empco-shopify-check", "/eu-batteriepass-shopify", "/gpsr-shopify-app", "/digitaler-produktpass-shopify"],
  },
];

export function findPillarPageByPath(pathname: string): PillarPage | undefined {
  const clean = pathname.replace(/\/+$/, "") || "/";
  return PILLAR_PAGES.find((p) => p.path === clean);
}
