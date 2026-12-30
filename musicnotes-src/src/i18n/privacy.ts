import type { Language } from "./translations";
import { MAX_MISTAKES } from "../domain/mistakes";
import { PROGRESS_RETENTION_DAYS } from "../domain/progress";

interface PrivacySection {
  title: string;
  paragraphs: readonly string[];
  links?: readonly { label: string; href: string }[];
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

// Maintainer references (not displayed in the application):
// GDPR, Articles 5, 6, 12, 13, 21, 28 and 44–49:
// https://eur-lex.europa.eu/eli/reg/2016/679/oj
// AZOP – privacy notices:
// https://azop.hr/informiranje-ispitanika-o-obradi-njegovih-osobnih-podataka-politika-privatnosti/
// EDPB – transparency guidelines:
// https://www.edpb.europa.eu/system/files/2023-09/wp260rev01_en.pdf
// Croatian Electronic Communications Act, Article 43(4):
// https://narodne-novine.nn.hr/clanci/sluzbeni/2022_07_76_1116.html
// Local storage: musicnotes.v2, musicnotes.ui.v1, legacy musicnotes.v1.
// The exemption from consent applies only to storage strictly necessary
// for a service explicitly requested by the user.
// GitHub Pages – security IP logs:
// https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages
// Formspree – safeguards and submission retention:
// https://formspree.io/security/
// https://help.formspree.io/articles/account-management/account-limits

const CONTACT = "https://ivanbeusan.from.hr/";
const GITHUB_PRIVACY =
  "https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement";
const FORMSPREE_PRIVACY = "https://formspree.io/legal/privacy-policy/";
const AZOP = "https://azop.hr/zahtjev-za-utvrdivanje-povrede-prava/";

export const PRIVACY_UPDATED = "2026-12-30";

export const privacyCopy: Record<Language, PrivacyContent> = {
  hr: {
    title: "Politika privatnosti",
    updated: "Zadnja izmjena: 30. prosinca 2026.",
    close: "Zatvori",
    clear: "Obriši lokalne podatke",
    clearConfirm:
      "Zatvorite ostale kartice MusicNotesa. Obrisati spremljene postavke, statistiku i pogreške te prekinuti trenutačnu vježbu, ponavljanje ili ispit? Izvezene kopije ostaju sačuvane.",
    clearError:
      "Nije bilo moguće obrisati sve lokalne podatke. Provjerite postavke preglednika.",
    sections: [
      {
        title: "1. Voditelj obrade i kontakt",
        paragraphs: [
          "Voditelj obrade je Ivan Beusan, Hrvatska. Za pitanja o privatnosti ili ostvarivanje prava koristite kontaktni obrazac na dnu MusicNotesa ili na osobnoj stranici (gumb Kontakt). Ova politika odnosi se na MusicNotes.",
        ],
        links: [{ label: "Kontakt", href: CONTACT }],
      },
      {
        title: "2. Lokalna obrada i pohrana",
        paragraphs: [
          "MusicNotes ne zahtijeva registraciju, ne postavlja kolačiće i ne koristi analitiku posjeta ni oglašavanje. Odgovori, statistika, postavke i sigurnosne kopije obrađuju se u pregledniku i ne šalju se na poslužitelj. Zvuk se generira lokalno, bez pristupa mikrofonu.",
          "Napredak i postavke automatski se spremaju u lokalnu pohranu preglednika (localStorage) radi nastavka vježbanja, a ne praćenja korisnika. Ako ti zapisi predstavljaju osobne podatke, osnova obrade je legitimni interes za pružanje te funkcionalnosti.",
          "Osim povijesti napretka, spremljeni podaci nemaju automatski rok isteka. Možete ih obrisati gumbom Obriši lokalne podatke ili u pregledniku. Nakon brisanja aplikacija može ponovno spremiti zadane podatke.",
          `Za ponavljanje se lokalno čuva najviše ${MAX_MISTAKES} pogrešno riješenih pitanja i pripadajući kontekst vježbe, bez unesenog teksta odgovora. Ispravnim odgovorom u ponavljanju pitanje se uklanja; podaci su uključeni u sigurnosne kopije.`,
          `Povijest napretka čuva dnevne sažetke točnih i pogrešnih odgovora te nizova po načinu vježbanja, bez pojedinačnih odgovora. Čuva se najviše ${PROGRESS_RETENTION_DAYS} dnevnih zapisa po načinu; zapisi stariji od tog razdoblja uklanjaju se pri učitavanju ili bilježenju odgovora. Povijest je uključena u sigurnosne kopije.`,
          "Trenutačne sesije vježbanja i ponavljanja te rezultati ispita ne spremaju se trajno. Izvezene kopije i ispisi ostaju pod vašom kontrolom.",
        ],
      },
      {
        title: "3. Hosting i tehnički podaci",
        paragraphs: [
          "GitHub Pages isporučuje aplikaciju i bilježi IP adrese radi sigurnosti. MusicNotes ne vodi vlastite zapise IP adresa. Osnova je legitimni interes za sigurnu i dostupnu aplikaciju.",
          "GitHub određuje rokove čuvanja prema svrsi obrade i pravnim obvezama (točan rok za IP zapise nije objavljen). Podaci se mogu obrađivati izvan Europskog gospodarskog prostora (EGP), uključujući SAD. GitHub navodi odluku EU-a o primjerenosti (EU–US Data Privacy Framework) i standardne ugovorne klauzule kao mehanizme prijenosa kada su primjenjivi.",
        ],
        links: [
          { label: "GitHub – politika privatnosti", href: GITHUB_PRIVACY },
        ],
      },
      {
        title: "4. Kontaktni obrazac",
        paragraphs: [
          "Uporaba obrasca je dobrovoljna. E-mail, poruka i ime (ako je uneseno) obrađuju se radi odgovora na upit (legitimni interes) ili ostvarivanja prava (pravna obveza). Za odgovor je potrebna valjana kontaktna adresa. Obrazac ne šalje statistiku ni podatke o vježbanju.",
          "Podatke primaju voditelj obrade, Formspree i pružatelji e-pošte. Formspree može obrađivati podatke izvan EGP-a, uključujući SAD, te navodi standardne ugovorne klauzule kao zaštitnu mjeru.",
          "Upiti se čuvaju do njihova rješavanja, a dulje samo radi dokazivanja postupanja, pravnih obveza ili pravnih zahtjeva. Zapisi u Formspreeju ostaju do brisanja.",
        ],
        links: [
          {
            label: "Formspree – politika privatnosti",
            href: FORMSPREE_PRIVACY,
          },
        ],
      },
      {
        title: "5. Vaša prava",
        paragraphs: [
          "Kada je primjenjivo, imate pravo na pristup, ispravak, brisanje, ograničenje obrade i prenosivost podataka.",
          "Imate pravo prigovoriti obradi koja se temelji na legitimnom interesu.",
          "Putem kontakta možete ostvariti prava i zatražiti kopiju primjenjivih zaštitnih mjera za međunarodne prijenose. Odgovor se pruža u pravilu u roku od mjesec dana. Imate pravo na pritužbu AZOP-u ili drugom nadležnom nadzornom tijelu. MusicNotes ne donosi automatizirane odluke s pravnim ili slično značajnim učincima.",
        ],
        links: [{ label: "AZOP – podnošenje pritužbe", href: AZOP }],
      },
      {
        title: "6. Izmjene politike",
        paragraphs: [
          "Politika se ažurira kada se promijene funkcionalnosti ili obrada podataka.",
        ],
      },
    ],
  },
  en: {
    title: "Privacy policy",
    updated: "Last updated: 30 December 2026.",
    close: "Close",
    clear: "Clear local data",
    clearConfirm:
      "Close other MusicNotes tabs. Delete saved settings, statistics and mistakes and interrupt your current practice, review or exam? Exported backups are not deleted.",
    clearError: "Could not delete all local data. Check your browser settings.",
    sections: [
      {
        title: "1. Data controller and contact",
        paragraphs: [
          "The data controller is Ivan Beusan, Croatia. For privacy enquiries or to exercise your rights, use the contact form at the bottom of MusicNotes or on the personal website (Contact button). This policy applies to MusicNotes.",
        ],
        links: [{ label: "Contact", href: CONTACT }],
      },
      {
        title: "2. Local processing and storage",
        paragraphs: [
          "MusicNotes requires no registration, sets no cookies and uses no visitor analytics or advertising. Answers, statistics, settings and backups are processed in your browser and are not sent to a server. Audio is generated locally without microphone access.",
          "Progress and preferences are saved automatically in browser storage (localStorage) to resume practice, not to track users. Where these records constitute personal data, the legal basis is the legitimate interest in providing that functionality.",
          "Except for progress history, saved data has no automatic expiry. You can delete it using Clear local data or through your browser. The application may save default data again after clearing.",
          `Up to ${MAX_MISTAKES} incorrectly answered questions and their exercise context are stored locally for review, without the entered answer text. Correct answers during review remove the corresponding questions; these data are included in backups.`,
          `Progress history stores daily summaries of correct and incorrect answers and streaks by practice mode, without individual answers. Up to ${PROGRESS_RETENTION_DAYS} daily records per mode are kept; records older than that period are removed when loading or recording answers. History is included in backups.`,
          "Current practice and review sessions and exam results are not stored persistently. Exported backups and printouts remain under your control.",
        ],
      },
      {
        title: "3. Hosting and technical data",
        paragraphs: [
          "GitHub Pages delivers the application and logs IP addresses for security. MusicNotes keeps no IP address logs of its own. The legal basis is the legitimate interest in providing a secure and available application.",
          "GitHub determines retention according to processing purposes and legal obligations (no specific period is published for IP logs). Data may be processed outside the European Economic Area (EEA), including in the US. GitHub identifies the EU adequacy decision (EU–US Data Privacy Framework) and standard contractual clauses as transfer mechanisms where applicable.",
        ],
        links: [{ label: "GitHub – privacy statement", href: GITHUB_PRIVACY }],
      },
      {
        title: "4. Contact form",
        paragraphs: [
          "Using the form is voluntary. Your email, message and name (if provided) are processed to respond to enquiries (legitimate interest) or handle rights requests (legal obligation). A valid contact address is required for a response. The form does not send statistics or practice data.",
          "Recipients are the controller, Formspree and email providers. Formspree may process data outside the EEA, including in the US, and states that it uses standard contractual clauses as a safeguard.",
          "Enquiries are kept until resolved, and longer only to document their handling or meet legal obligations or claims. Formspree submissions remain stored until deleted.",
        ],
        links: [
          { label: "Formspree – privacy policy", href: FORMSPREE_PRIVACY },
        ],
      },
      {
        title: "5. Your rights",
        paragraphs: [
          "Where applicable, you have the right to access, rectification, erasure, restriction and data portability.",
          "You have the right to object to processing based on legitimate interests.",
          "Submit requests or ask for a copy of applicable international transfer safeguards through the contact form. Responses are normally provided within one month. You may lodge a complaint with AZOP, the Croatian data protection authority, or another competent supervisory authority. MusicNotes does not make automated decisions with legal or similarly significant effects.",
        ],
        links: [{ label: "AZOP – lodge a complaint", href: AZOP }],
      },
      {
        title: "6. Changes to this policy",
        paragraphs: [
          "This policy is updated when application functionality or data processing changes.",
        ],
      },
    ],
  },
};
