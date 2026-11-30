const hr = {
  back: "← Natrag",

  language: "Jezik",
  appearance: "Tema",
  themeSystem: "Sustav",
  themeLight: "Svijetla",
  themeDark: "Tamna",

  practiceLabel: "PREPOZNAJ NOTU",
  question: "Koja je ovo nota?",

  clefTreble: "Violinski ključ",
  clefBass: "Basovski ključ",
  clefAlto: "Altovski ključ",
  clefTenor: "Tenorski ključ",

  staffDescription: "Notno crtovlje. Ključ:",
  staffInstruction: "Prepoznaj notu.",

  play: "▶ Reproduciraj (P / Alt+P)",
  keyboardHint:
    "Enter — provjeri ili nastavi. P — nakon odgovora. Alt+P — reproduciraj bilo kada.",

  audioError: "Nije moguće reproducirati zvuk.",

  yourAnswer: "Tvoj odgovor",
  placeholderLetter: "Npr. C, cis ili es",
  placeholderOctave: "Npr. cis4 ili es3",
  check: "Provjeri",
  next: "Sljedeća nota",

  invalidLetter: "Upiši valjan naziv note, npr. C, cis ili es.",
  invalidOctave: "Upiši naziv i oktavu, npr. cis4 ili es3.",

  correctFeedback: "Točno!",
  incorrectFeedback: "Netočno.",
  answerIs: "Odgovor je",
  correctAnswer: "Točan odgovor:",
  waiting: "Upiši naziv note i pritisni Enter.",
  notationHint: "Nazivi nota: hrvatski sustav (H, cis, es, hes...).",

  stats: "Statistika",
  session: "Trenutačna sesija",
  totalStats: "Ukupna statistika",
  correct: "Točno",
  incorrect: "Pogrešno",
  attempts: "Pokušaja",
  totalAttempts: "Ukupno",
  accuracy: "Točnost",
  streak: "Niz",
  bestStreak: "Najbolji niz",
  record: "Rekord",

  settings: "Postavke",
  clef: "Glazbeni ključ",
  clefRandom: "Nasumično (sva četiri)",
  clefTrebleBass: "Violinski i basovski",

  difficulty: "Težina",
  difficultyBasic: "Osnovna — bez pomoćnih crta",
  difficultyExtended: "Proširena — do 2 pomoćne crte",
  difficultyAdvanced: "Napredna — do 4 pomoćne crte",

  answerMode: "Način odgovaranja",
  answerLetter: "Samo naziv note",
  answerLetterOctave: "Naziv i oktava",

  accidentals: "Predznaci",
  accidentalOff: "Bez predznaka",
  accidentalSingle: "Jednostruki (♯, ♭, ♮)",
  accidentalDouble: "Svi (♯, ♭, ♮, 𝄪, 𝄫)",

  settingsHelp:
  "Promjena glazbenih postavki započinje novu sesiju. Uključivanje slušnog prepoznavanja ne resetira sesiju. Ukupna statistika ostaje spremljena.",
  reset: "Resetiranje",
  resetSession: "Resetiraj sesiju",
  resetAll: "Obriši statistiku ovog načina",
  resetConfirm:
    "Obrisati ukupnu statistiku trenutačnog načina vježbanja? Ova radnja ne može se poništiti.",

  footer: "MusicNotes - vježbanje glazbene notacije",
  storageNotice: "Statistika se sprema lokalno.",

  practiceMode: "Način vježbanja",
  modeNotes: "Prepoznavanje nota",
  modeIntervals: "Prepoznavanje intervala",

  intervalPracticeLabel: "PREPOZNAJ INTERVAL",
  intervalQuestion: "Koji je ovo interval?",
  intervalLevel: "Skup intervala",
  intervalCommon: "Osnovni (15 intervala)",
  intervalAll: "Svi (27 intervala)",
  placeholderInterval: "Npr. č5, m3 ili pov4",
  invalidInterval: "Upiši valjanu oznaku, npr. č5, sm5 ili pov4.",
  waitingInterval: "Upiši oznaku intervala i pritisni Enter.",
  intervalHint:
    "Note čitaj slijeva nadesno. č = čista, m = mala, v = velika, sm = smanjena, pov = povećana.",
  staffInstructionInterval: "Prepoznaj interval između dviju nota.",
  legacyStats: "Ranija zajednička statistika",
  legacyStatsHelp: "Nije je moguće točno rasporediti po načinima vježbanja.",

  modeNotesShort: "Note",
  modeIntervalsShort: "Intervali",
  modeScales: "Prepoznavanje ljestvica",
  modeScalesShort: "Ljestvice",

  scalePracticeLabel: "PREPOZNAJ LJESTVICU",
  scaleQuestion: "Koja je ovo ljestvica?",
  scaleLevel: "Vrste ljestvica",
  scaleBasic: "Dur i prirodni mol",
  scaleAll: "Dur i sve tri vrste mola",

  placeholderScale: "Npr. A dur ili a harmonijski mol",
  invalidScale: "Upiši valjan naziv ljestvice i, ako je potrebno, vrstu mola.",
  waitingScale: "Odredi toniku i vrstu ljestvice pa pritisni Enter.",
  scaleHint:
    "Prirodni, harmonijski i melodijski mol razlikuju se po VI. i VII. stupnju.",
  staffInstructionScale:
    "Prepoznaj ljestvicu prema ključu, predznacima i notama.",
  nextQuestion: "Sljedeće pitanje",

  modeModes: "Prepoznavanje modusa",
  modeModesShort: "Modusi",
  modePracticeLabel: "PREPOZNAJ MODUS",
  modeQuestion: "Koji je ovo modus?",
  placeholderMode: "Npr. D dorski ili G miksolidijski",
  waitingMode: "Odredi toniku i modus pa pritisni Enter.",
  modeHint:
    "Jonski, dorski, frigijski, lidijski, miksolidijski, eolski i lokrijski modus.",
  staffInstructionMode: "Prepoznaj toniku i modus prikazane ljestvice.",

  intervalStructure: "Građa intervala",
  diatonicNumber: "dijatonski broj",
  semitones: "polutonova",

  modeChords: "Prepoznavanje akorada",
  modeChordsShort: "Akordi",

  chordPracticeLabel: "PREPOZNAJ AKORD",
  chordQuestion: "Koji je ovo akord?",
  chordLevel: "Skup akorada",
  chordBasic: "Durski i molski (6 oblika)",
  chordTriads: "Svi kvintakordi (12 oblika)",

  placeholderChord: "Npr. D53, M6, D64 ili VD7",
  invalidChord: "Upiši valjanu oznaku akorda, npr. D53, M6, D64 ili VD7.",
  waitingChord: "Odredi vrstu i obrat akorda pa pritisni Enter.",
  chordTriadHint:
    "D = durski, M = molski, S/Sm = smanjeni, P/Pov = povećani. Obrati: 53 = kvintakord, 6 = sekstakord, 64 = kvartsekstakord.",

  chordHint:
    "D/MD = mali durski, VD = veliki durski, MM = mali molski, VM = veliki molski, MS/MSm = mali smanjeni, S/Sm = smanjeni, P/Pov = povećani septakord. Obrati: 7, 65, 43 i 2.",
  staffInstructionChord:
    "Prepoznaj vrstu akorda i njegov obrat prema istodobno zapisanim notama.",

  chordSevenths: "Samo septakordi (28 oblika)",

  documentTitle: "MusicNotes | Vježbanje glazbene teorije",
  subtitle:
    "Vježbaj prepoznavanje nota, intervala, ljestvica, modusa, akorada i tonaliteta.",
  appTag: "Vježbanje glazbene teorije",
  chordAll: "Svi akordi (40 oblika)",

  modeKeys: "Key signature recognition",
  modeKeysShort: "Keys",

  keyPracticeLabel: "IDENTIFY THE KEY",
  keyQuestion: "Which key is this?",
  keyQuestionMajor: "Which major key is this?",
  keyQuestionMinor: "Which minor key is this?",

  keyLevel: "Key type",
  keyMajor: "Major only (15 keys)",
  keyMinor: "Minor only (15 keys)",
  keyMixed: "Major and minor (30 keys)",

  placeholderKey: "E.g. A-dur or fis-mol",
  invalidKey: "Enter a valid major or minor key name.",
  waitingKey: "Identify the key signature and press Enter.",
  keyHint:
    "Relative major and minor keys share the same key signature. Answer the key type requested by the question.",
  staffInstructionKey:
    "Only the clef and key signature are shown. Identify the requested key.",

  keyboardHintKeys:
    "Enter — check your answer or continue to the next question.",

  earTraining: "Ear training",
  earTrainingHelp:
    "Hide the notation while answering. The staff is revealed after checking your answer.",
  earTrainingPrompt:
    "Listen and identify the answer without looking at the notes.",
} as const;

const en: Record<keyof typeof hr, string> = {
  back: "← Back",

  language: "Language",
  appearance: "Theme",
  themeSystem: "System",
  themeLight: "Light",
  themeDark: "Dark",

  practiceLabel: "IDENTIFY THE NOTE",
  question: "Which note is this?",

  clefTreble: "Treble clef",
  clefBass: "Bass clef",
  clefAlto: "Alto clef",
  clefTenor: "Tenor clef",

  staffDescription: "Music staff. Clef:",
  staffInstruction: "Identify the note.",

  play: "▶ Play (P / Alt+P)",
  keyboardHint:
    "Enter — check or continue. P — after answering. Alt+P — play anytime.",

  audioError: "Unable to play the note.",

  yourAnswer: "Your answer",
  placeholderLetter: "E.g. C, cis or es",
  placeholderOctave: "E.g. cis4 or es3",
  check: "Check",
  next: "Next note",

  invalidLetter: "Enter a valid note name, e.g. C, cis or es.",
  invalidOctave: "Enter a note name and octave, e.g. cis4 or es3.",

  correctFeedback: "Correct!",
  incorrectFeedback: "Incorrect.",
  answerIs: "The answer is",
  correctAnswer: "Correct answer:",
  waiting: "Type the note name and press Enter.",
  notationHint: "Note names use Croatian notation (H, cis, es, hes...).",

  stats: "Statistics",
  session: "Current session",
  totalStats: "All-time statistics",
  correct: "Correct",
  incorrect: "Incorrect",
  attempts: "Attempts",
  totalAttempts: "Total",
  accuracy: "Accuracy",
  streak: "Streak",
  bestStreak: "Best streak",
  record: "Record",

  settings: "Settings",
  clef: "Clef",
  clefRandom: "Random (all four)",
  clefTrebleBass: "Treble and bass",

  difficulty: "Difficulty",
  difficultyBasic: "Basic — no ledger lines",
  difficultyExtended: "Extended — up to 2 ledger lines",
  difficultyAdvanced: "Advanced — up to 4 ledger lines",

  answerMode: "Answer mode",
  answerLetter: "Note name only",
  answerLetterOctave: "Note name and octave",

  accidentals: "Accidentals",
  accidentalOff: "No accidentals",
  accidentalSingle: "Single (♯, ♭, ♮)",
  accidentalDouble: "All (♯, ♭, ♮, 𝄪, 𝄫)",

  settingsHelp:
  "Promjena glazbenih postavki započinje novu sesiju. Uključivanje slušnog prepoznavanja ne resetira sesiju. Ukupna statistika ostaje spremljena.",

  reset: "Reset",
  resetSession: "Reset session",
  resetAll: "Clear this mode's statistics",
  resetConfirm:
    "Clear the all-time statistics for the current practice mode? This action cannot be undone.",

  footer: "MusicNotes — music notation practice",
  storageNotice: "Statistics are stored in this browser.",

  practiceMode: "Practice mode",
  modeNotes: "Note recognition",
  modeIntervals: "Interval recognition",

  intervalPracticeLabel: "IDENTIFY THE INTERVAL",
  intervalQuestion: "Which interval is this?",
  intervalLevel: "Interval set",
  intervalCommon: "Common (15 intervals)",
  intervalAll: "All (27 intervals)",
  placeholderInterval: "E.g. č5, m3 or pov4",
  invalidInterval: "Enter a valid interval code, e.g. č5, sm5 or pov4.",
  waitingInterval: "Enter the interval code and press Enter.",
  intervalHint:
    "Read notes from left to right. č = perfect, m = minor, v = major, sm = diminished, pov = augmented.",
  staffInstructionInterval: "Identify the interval between the two notes.",
  legacyStats: "Previous shared statistics",
  legacyStatsHelp:
    "These results cannot be reliably assigned to individual practice modes.",

  modeNotesShort: "Notes",
  modeIntervalsShort: "Intervals",
  modeScales: "Scale recognition",
  modeScalesShort: "Scales",

  scalePracticeLabel: "IDENTIFY THE SCALE",
  scaleQuestion: "Which scale is this?",
  scaleLevel: "Scale types",
  scaleBasic: "Major and natural minor",
  scaleAll: "Major and all three minor forms",

  placeholderScale: "E.g. A dur or a harmonijski mol",
  invalidScale: "Enter a valid scale name and, when required, the minor form.",
  waitingScale: "Identify the tonic and scale type, then press Enter.",
  scaleHint:
    "Natural, harmonic and melodic minor differ in their sixth and seventh degrees.",
  staffInstructionScale:
    "Identify the scale from the clef, key signature and notes.",
  nextQuestion: "Next question",

  modeModes: "Mode recognition",
  modeModesShort: "Modes",
  modePracticeLabel: "IDENTIFY THE MODE",
  modeQuestion: "Which mode is this?",
  placeholderMode: "E.g. D dorski or G miksolidijski",
  waitingMode: "Identify the tonic and mode, then press Enter.",
  modeHint:
    "Ionian, Dorian, Phrygian, Lydian, Mixolydian, Aeolian and Locrian.",
  staffInstructionMode: "Identify the tonic and mode of the written scale.",

  intervalStructure: "Interval structure",
  diatonicNumber: "diatonic number",
  semitones: "semitones",

  modeChords: "Chord recognition",
  modeChordsShort: "Chords",

  chordPracticeLabel: "IDENTIFY THE CHORD",
  chordQuestion: "Which chord is this?",
  chordLevel: "Chord set",
  chordBasic: "Major and minor (6 forms)",
  chordTriads: "All triads (12 forms)",

  placeholderChord: "E.g. D53, M6, D64 or VD7",
  invalidChord: "Enter a valid chord code, e.g. D53, M6, D64 or VD7.",
  waitingChord: "Identify the chord type and inversion, then press Enter.",
  chordTriadHint:
    "D = major, M = minor, S/Sm = diminished, P/Pov = augmented. Inversions: 53 = root position, 6 = first inversion, 64 = second inversion.",

  chordHint:
    "D/MD = dominant seventh, VD = major seventh, MM = minor seventh, VM = minor-major seventh, MS/MSm = half-diminished, S/Sm = diminished, P/Pov = augmented seventh. Inversions: 7, 65, 43 and 2.",
  staffInstructionChord:
    "Identify the chord quality and inversion from the simultaneously written notes.",

  chordSevenths: "Seventh chords only (28 forms)",

  documentTitle: "MusicNotes | Music Theory Practice",
  subtitle:
    "Practise recognizing notes, intervals, scales, modes, chords and keys.",
  appTag: "Music theory practice",
  chordAll: "All chords (40 forms)",

  modeKeys: "Prepoznavanje tonaliteta",
  modeKeysShort: "Tonaliteti",

  keyPracticeLabel: "PREPOZNAJ TONALITET",
  keyQuestion: "Koji je ovo tonalitet?",
  keyQuestionMajor: "Koji je durski tonalitet?",
  keyQuestionMinor: "Koji je molski tonalitet?",

  keyLevel: "Vrsta tonaliteta",
  keyMajor: "Samo dur (15 tonaliteta)",
  keyMinor: "Samo mol (15 tonaliteta)",
  keyMixed: "Dur i mol (30 tonaliteta)",

  placeholderKey: "Npr. A-dur ili fis-mol",
  invalidKey: "Upiši valjan durski ili molski tonalitet.",
  waitingKey: "Odredi tonalitet prema predznacima pa pritisni Enter.",
  keyHint:
    "Isti predznaci pripadaju paralelnom duru i molu. Odgovori za vrstu tonaliteta koju pitanje traži.",
  staffInstructionKey:
    "Na crtovlju su samo glazbeni ključ i predznaci. Prepoznaj traženi tonalitet.",

  keyboardHintKeys: "Enter — provjeri odgovor ili prijeđi na sljedeće pitanje.",

  earTraining: "Slušno prepoznavanje",
  earTrainingHelp:
    "Sakrij notni zapis dok odgovaraš. Nakon provjere odgovor se prikazuje na crtovlju.",
  earTrainingPrompt: "Poslušaj i pokušaj prepoznati bez gledanja nota.",
};

export type Language = "hr" | "en";
export type TranslationKey = keyof typeof hr;
export type Translate = (key: TranslationKey) => string;
export const translations = { hr, en };
