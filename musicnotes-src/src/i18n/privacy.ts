import type { Language } from "./translations";

interface PrivacySection {
  title: string;
  paragraphs: readonly string[];
  links?: readonly {
    label: string;
    href: string;
  }[];
}

interface PrivacyContent {
  title: string;
  updated: string;
  close: string;
  clear: string;
  clearConfirm: string;
  clearError: string;
  sections: readonly PrivacySection[];
}

const CONTACT = "https://ivanbeusan.from.hr/";

const GITHUB_PRIVACY =
  "https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement";

const GITHUB_PAGES =
  "https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages";

const FORMSPREE_PRIVACY = "https://formspree.io/legal/privacy-policy/";

const FORMSPREE_SECURITY = "https://formspree.io/security/";

const AZOP = "https://azop.hr/zahtjev-za-utvrdivanje-povrede-prava/";

export const PRIVACY_UPDATED = "2026-12-17";

export const privacyCopy: Record<Language, PrivacyContent> = {
  hr: {
    title: "Politika privatnosti",
    updated: "Zadnja izmjena: 17. prosinca 2026.",
    close: "Zatvori",
    clear: "Obriši lokalne podatke",

    clearConfirm:
      "Datoteke sigurnosnih kopija neće se obrisati. Zatvori ostale kartice MusicNotesa prije brisanja. Obrisati spremljene postavke i statistiku te ponovno pokrenuti aplikaciju? Trenutačna vježba ili ispit bit će prekinuti.",

    clearError:
      "Nije bilo moguće obrisati sve lokalne podatke. Provjeri postavke preglednika.",

    sections: [
      {
        title: "1. Voditelj obrade i kontakt",

        paragraphs: [
          "Voditelj obrade je Ivan Beusan, Hrvatska. Za pitanja o privatnosti i ostvarivanje prava možete koristiti kontaktni obrazac na osobnoj stranici (gumb Kontakt).",

          "Ova politika odnosi se na MusicNotes. Osobna i druge povezane stranice imaju vlastite informacije o privatnosti.",
        ],

        links: [
          {
            label: "Kontakt – osobna stranica",
            href: CONTACT,
          },
        ],
      },

      {
        title: "2. Lokalna obrada i pohrana",

        paragraphs: [
          "MusicNotes radi bez registracije i korisničkog računa. Odgovori, statistika, postavke i sadržaj sigurnosnih kopija obrađuju se u vašem pregledniku, ne šalju se voditelju obrade. Aplikacija sama ne postavlja kolačiće niti koristi analitiku posjeta ili oglašavanje. Zvuk se generira lokalno, bez pristupa mikrofonu.",

          "Aplikacija automatski čuva napredak i postavke u localStorageu radi nastavka vježbanja između posjeta. Koristi musicnotes.v2 (postavke i ukupna statistika vježbanja), musicnotes.ui.v1 (jezik, tema i notacija oktava) te, ako postoji, musicnotes.v1 (obnova podataka prethodne verzije).",

          "Pohrana služi funkcionalnosti pamćenja napretka i postavki, a ne identifikaciji ili praćenju korisnika. Za pohranu nužnu za zatraženu funkcionalnost primjenjuje se iznimka iz članka 43. stavka 4. Zakona o elektroničkim komunikacijama. Ako lokalni zapisi predstavljaju osobne podatke, pravna osnova njihove obrade jest legitimni interes pružanja te funkcionalnosti (čl. 6. st. 1. t. (f) GDPR-a).",

          "Lokalni zapisi nemaju automatski rok isteka. Gumb Obriši lokalne podatke briše ranije spremljene MusicNotes postavke i statistiku te vraća aplikaciju na zadano stanje. Aplikacija zatim može ponovno spremiti zadane podatke. Možete ih obrisati i u pregledniku; brisanje svih podataka iste domene može utjecati na ostale projekte na toj domeni.",

          "Trenutačna sesija i rezultati ispita nisu trajno spremljeni. Izvezene JSON sigurnosne kopije i ispisani ispiti ostaju pod vašom kontrolom. Uvezene datoteke obrađuju se lokalno i ne šalju se na poslužitelj.",
        ],
      },

      {
        title: "3. Hosting i tehnički podaci",

        paragraphs: [
          "Aplikacija se isporučuje putem GitHub Pagesa (GitHub, Inc. odnosno GitHub B.V.). Pri posjetu pružatelj hostinga obrađuje tehničke podatke potrebne za isporuku i sigurnost stranice, uključujući IP adresu. MusicNotes ne vodi vlastitu evidenciju IP adresa posjetitelja.",

          "Pravna osnova za korištenje hostinga je legitimni interes za dostupnu i sigurnu aplikaciju (čl. 6. st. 1. t. (f) GDPR-a). GitHub određuje rokove čuvanja za svoju obradu prema svrsi i pravnim obvezama; njegova dokumentacija ne navodi konkretan rok za sigurnosne IP zapise Pagesa.",

          "GitHub može obrađivati podatke izvan Europskog gospodarskog prostora (EGP), uključujući SAD. U svojoj politici navodi standardne ugovorne klauzule i sudjelovanje u EU–US Data Privacy Frameworku kada je primjenjivo. Informacije o zaštitnim mjerama i ostvarivanju prava dostupne su u njegovoj politici.",
        ],

        links: [
          {
            label: "GitHub Pages",
            href: GITHUB_PAGES,
          },
          {
            label: "GitHub – politika privatnosti",
            href: GITHUB_PRIVACY,
          },
        ],
      },

      {
        title: "4. Kontaktni obrazac",

        paragraphs: [
          "Kontaktni obrazac na osobnoj stranici nije potreban za korištenje MusicNotesa. Ako ga dobrovoljno koristite, podaci koje unesete (ime, e-mail adresa i poruka) obrađuju se radi odgovora na upit ili ostvarivanja prava. Za odgovor je potrebna valjana kontaktna adresa.",

          "Pravna osnova je legitimni interes odgovaranja na upite, odnosno ispunjavanje pravnih obveza pri ostvarivanju prava iz GDPR-a (čl. 6. st. 1. t. (f) odnosno (c)). Primatelji su voditelj obrade, Formspree, Inc., koji prosljeđuje i pohranjuje upite, te pružatelji e-pošte potrebni za komunikaciju.",

          "Formspree može obrađivati podatke u SAD-u i drugim državama izvan EGP-a. Formspree navodi da kao izvršitelj obrade koristi standardne ugovorne klauzule (SCC). Informacije o primjenjivim zaštitnim mjerama, uključujući način dobivanja njihove kopije, možete zatražiti putem kontaktnog obrasca.",

          "Upiti se čuvaju dok je potrebno radi njihova rješavanja i dokazivanja postupanja, ili dulje ako to zahtijevaju pravne obveze ili pravni zahtjevi. Formspree čuva zapise obrazaca dok se ne obrišu. Nemojte slati osjetljive podatke koji nisu potrebni za upit.",
        ],

        links: [
          {
            label: "Formspree – politika privatnosti",
            href: FORMSPREE_PRIVACY,
          },
          {
            label: "Formspree – sigurnost i zaštitne mjere",
            href: FORMSPREE_SECURITY,
          },
        ],
      },

      {
        title: "5. Vaša prava",

        paragraphs: [
          "Kada je primjenjivo, imate pravo na pristup, ispravak, brisanje, ograničenje obrade, prenosivost podataka i prigovor obradi koja se temelji na legitimnom interesu. Zahtjevi se rješavaju bez nepotrebnog odgađanja i u pravilu u roku od mjesec dana.",

          "Možete podnijeti pritužbu Agenciji za zaštitu osobnih podataka (AZOP) ili drugom nadležnom nadzornom tijelu. Statistika vježbi ne služi automatiziranom odlučivanju s pravnim ili slično značajnim učincima.",
        ],

        links: [
          {
            label: "AZOP – podnošenje pritužbe",
            href: AZOP,
          },
        ],
      },

      {
        title: "6. Izmjene politike",

        paragraphs: [
          "Politika se ažurira kada se promijene funkcionalnosti ili obrada podataka. Datum zadnje izmjene naveden je na vrhu.",
        ],
      },
    ],
  },

  en: {
    title: "Privacy policy",
    updated: "Last updated: 17 December 2026.",
    close: "Close",
    clear: "Clear local data",

    clearConfirm:
      "Backup files will not be deleted. Close other MusicNotes tabs before clearing data. Delete saved settings and statistics and restart the application? Your current practice or exam will be interrupted.",

    clearError: "Could not delete all local data. Check your browser settings.",

    sections: [
      {
        title: "1. Data controller and contact",

        paragraphs: [
          "The data controller is Ivan Beusan, Croatia. For privacy enquiries and to exercise your rights, use the contact form on the personal website (Contact button).",

          "This policy applies to MusicNotes. The personal website and other linked sites have their own privacy information.",
        ],

        links: [
          {
            label: "Contact – personal website",
            href: CONTACT,
          },
        ],
      },

      {
        title: "2. Local processing and storage",

        paragraphs: [
          "MusicNotes works without registration or a user account. Answers, statistics, settings and backup contents are processed in your browser and are not sent to the controller. The application itself does not set cookies or use visitor analytics or advertising. Audio is generated locally without microphone access.",

          "The application automatically saves progress and preferences in localStorage so that you can continue practising between visits. It uses musicnotes.v2 (practice settings and all-time statistics), musicnotes.ui.v1 (language, theme and octave notation) and, if present, musicnotes.v1 (restoring data from an earlier version).",

          "Storage is used to remember progress and preferences, not to identify or track users. Storage necessary for the requested functionality is covered by the exception in Article 43(4) of the Croatian Electronic Communications Act. Where local records constitute personal data, the legal basis is the legitimate interest in providing that functionality (Article 6(1)(f) GDPR).",

          "Local records have no automatic expiry. The Clear local data button deletes previously saved MusicNotes preferences and statistics and restores the default state. The application may then save default data again. You can also clear the records in your browser; clearing all data for the same origin may affect other projects on that domain.",

          "Current sessions and exam results are not stored persistently. Exported JSON backups and printed exams remain under your control. Imported files are processed locally and are not uploaded to a server.",
        ],
      },

      {
        title: "3. Hosting and technical data",

        paragraphs: [
          "The application is delivered through GitHub Pages (GitHub, Inc. or GitHub B.V.). When you visit, the hosting provider processes technical data needed to deliver and secure the site, including your IP address. MusicNotes does not maintain its own visitor IP address logs.",

          "The legal basis for using hosting is the legitimate interest in providing an available and secure application (Article 6(1)(f) GDPR). GitHub determines retention periods for its processing according to purpose and legal obligations; its documentation does not specify a particular retention period for Pages security IP logs.",

          "GitHub may process data outside the European Economic Area (EEA), including in the United States. Its statement describes standard contractual clauses and participation in the EU–US Data Privacy Framework where applicable. Information about safeguards and exercising your rights is available in its statement.",
        ],

        links: [
          {
            label: "GitHub Pages",
            href: GITHUB_PAGES,
          },
          {
            label: "GitHub – privacy statement",
            href: GITHUB_PRIVACY,
          },
        ],
      },

      {
        title: "4. Contact form",

        paragraphs: [
          "The contact form on the personal website is not required to use MusicNotes. If you voluntarily use it, the data you provide (name, email address and message) is processed to respond to your enquiry or handle a rights request. A valid contact address is required for a response.",

          "The legal basis is the legitimate interest in responding to enquiries, or compliance with legal obligations when handling GDPR rights requests (Article 6(1)(f) or (c)). Recipients are the controller, Formspree, Inc., which forwards and stores submissions, and email providers needed for communication.",

          "Formspree may process data in the United States and other countries outside the EEA. Formspree states that it uses standard contractual clauses (SCCs) as a data processor. Information on applicable safeguards, including how to obtain a copy, may be requested through the contact form.",

          "Enquiries are retained as long as needed to resolve them and document their handling, or longer where required for legal obligations or legal claims. Formspree retains form submissions until they are deleted. Please do not send sensitive information that is not needed for your enquiry.",
        ],

        links: [
          {
            label: "Formspree – privacy policy",
            href: FORMSPREE_PRIVACY,
          },
          {
            label: "Formspree – security and safeguards",
            href: FORMSPREE_SECURITY,
          },
        ],
      },

      {
        title: "5. Your rights",

        paragraphs: [
          "Where applicable, you have the right to access, rectification, erasure, restriction, data portability and objection to processing based on legitimate interests. Requests are handled without undue delay, normally within one month.",

          "You may lodge a complaint with the Croatian Personal Data Protection Agency (AZOP) or another competent supervisory authority. Practice statistics are not used for automated decision-making with legal or similarly significant effects.",
        ],

        links: [
          {
            label: "AZOP – lodge a complaint",
            href: AZOP,
          },
        ],
      },

      {
        title: "6. Changes to this policy",

        paragraphs: [
          "This policy is updated when application functionality or data processing changes. The date of the latest update is shown at the top.",
        ],
      },
    ],
  },
};
