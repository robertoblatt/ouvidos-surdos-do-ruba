/**
 * Fundamentos musicais compartilhados pelo app.
 * Nomes em PT-BR, grafia correta de escalas/acordes e mapa Camelot.
 */

export const LETTER_NAMES = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
export const LETTER_NAMES_PT = ['Dó', 'Ré', 'Mi', 'Fá', 'Sol', 'Lá', 'Si'];
export const NATURAL_PCS = [0, 2, 4, 5, 7, 9, 11];
export const FLAT_PCS = new Set([1, 3, 5, 8, 10]);
export const SHARP_NAMES = ['Dó', 'Dó♯', 'Ré', 'Ré♯', 'Mi', 'Fá', 'Fá♯', 'Sol', 'Sol♯', 'Lá', 'Lá♯', 'Si'];
export const FLAT_NAMES = ['Dó', 'Ré♭', 'Ré', 'Mi♭', 'Mi', 'Fá', 'Sol♭', 'Sol', 'Lá♭', 'Lá', 'Si♭', 'Si'];

/** Root spellings usados nos seletores. Evitam nomes duplicados/confusos. */
export const ROOTS = [
  { pc: 0, letter: 0, acc: 0, label: 'Dó', name: 'Dó' },
  { pc: 1, letter: 1, acc: -1, label: 'Ré♭', name: 'Ré♭' },
  { pc: 2, letter: 1, acc: 0, label: 'Ré', name: 'Ré' },
  { pc: 3, letter: 2, acc: -1, label: 'Mi♭', name: 'Mi♭' },
  { pc: 4, letter: 2, acc: 0, label: 'Mi', name: 'Mi' },
  { pc: 5, letter: 3, acc: 0, label: 'Fá', name: 'Fá' },
  { pc: 6, letter: 3, acc: 1, label: 'Fá♯', name: 'Fá♯' },
  { pc: 7, letter: 4, acc: 0, label: 'Sol', name: 'Sol' },
  { pc: 8, letter: 5, acc: -1, label: 'Lá♭', name: 'Lá♭' },
  { pc: 9, letter: 5, acc: 0, label: 'Lá', name: 'Lá' },
  { pc: 10, letter: 6, acc: -1, label: 'Si♭', name: 'Si♭' },
  { pc: 11, letter: 6, acc: 0, label: 'Si', name: 'Si' },
];

export function rootByPc(pc) {
  return ROOTS[((pc % 12) + 12) % 12];
}

export function parseNoteName(name) {
  if (name && typeof name === 'object') {
    return name.label ? name : formatRootObject(name);
  }
  const match = String(name).trim().match(/^([A-Ga-g])([#b♯♭x]*)$/);
  if (!match) throw new Error(`Nota inválida: ${name}`);
  const letter = LETTER_NAMES.indexOf(match[1].toUpperCase());
  let acc = 0;
  for (const ch of match[2]) {
    if (ch === '#' || ch === '♯') acc += 1;
    else if (ch === 'b' || ch === '♭') acc -= 1;
    else if (ch === 'x') acc += 2;
  }
  return formatRootObject({ letter, acc });
}

export function formatRootObject({ letter, acc, label }) {
  const accSymbol = acc > 0 ? '♯'.repeat(acc) : acc < 0 ? '♭'.repeat(-acc) : '';
  const name = `${LETTER_NAMES_PT[((letter % 7) + 7) % 7]}${accSymbol}`;
  return {
    letter,
    acc,
    pc: (NATURAL_PCS[((letter % 7) + 7) % 7] + acc + 12) % 12,
    label: label || name,
    name,
  };
}

export function pcName(pc, preferFlats = false) {
  return (preferFlats ? FLAT_NAMES : SHARP_NAMES)[((pc % 12) + 12) % 12];
}

export function letterNameToPt(letter, acc = 0) {
  const symbol = acc > 0 ? '♯'.repeat(acc) : acc < 0 ? '♭'.repeat(-acc) : '';
  return `${LETTER_NAMES_PT[((letter % 7) + 7) % 7]}${symbol}`;
}

function accidentalFor(targetPc, letter) {
  const natural = NATURAL_PCS[((letter % 7) + 7) % 7];
  let diff = ((targetPc - natural + 12) % 12);
  if (diff > 6) diff -= 12;
  return diff;
}

/** Solfeja uma sequência de intervalos usando as letras corretas. */
export function spellNotes(rootInput, intervals, letterSteps) {
  const root = typeof rootInput === 'string' ? parseNoteName(rootInput) : rootInput;
  const steps = letterSteps || intervals.map((_, index) => index);
  if (steps.length !== intervals.length) throw new Error('letterSteps e intervals precisam ter o mesmo tamanho.');
  return intervals.map((semis, i) => {
    const targetPc = (root.pc + semis + 120) % 12;
    const letter = (root.letter + steps[i] + 70) % 7;
    const acc = accidentalFor(targetPc, letter);
    return {
      pc: targetPc,
      letter,
      acc,
      name: `${LETTER_NAMES_PT[letter]}${acc > 0 ? '♯'.repeat(acc) : acc < 0 ? '♭'.repeat(-acc) : ''}`,
    };
  });
}

/* ------------------------------------------------------------------ */
/* Escalas                                                             */
/* ------------------------------------------------------------------ */

const HEPTATONIC_LETTERS = [0, 1, 2, 3, 4, 5, 6];

export const SCALES = {
  major: {
    id: 'major',
    name: 'Maior (Jônio)',
    shortName: 'Maior',
    family: 'base',
    intervals: [0, 2, 4, 5, 7, 9, 11],
    letters: HEPTATONIC_LETTERS,
    degrees: ['1', '2', '3', '4', '5', '6', '7'],
    formula: 'T – T – st – T – T – T – st',
    mood: 'Clara, estável, “em casa”.',
    description: 'A escala que você já conhece em Dó maior. A receita de tons e semitons é sempre a mesma, começando de qualquer nota.',
    characteristic: 'Base de boa parte da música pop, gospel, MPB e jazz.',
    exampleKey: 'Dó maior é o exemplo mais simples; Let It Be e With or Without You usam essa sonoridade.',
  },
  minorNatural: {
    id: 'minorNatural',
    name: 'Menor natural (Eólio)',
    shortName: 'Menor natural',
    family: 'base',
    intervals: [0, 2, 3, 5, 7, 8, 10],
    letters: HEPTATONIC_LETTERS,
    degrees: ['1', '2', '♭3', '4', '5', '♭6', '♭7'],
    formula: 'T – st – T – T – st – T – T',
    mood: 'Melancólica, introspectiva, séria.',
    description: 'A escala menor mais comum. Tem a terça, a sexta e a sétima abaixadas em relação à maior.',
    characteristic: 'É a base do rock, do pop melancólico e de muita música latina.',
    exampleKey: 'Lá menor usa todas as teclas brancas, mas a nota “de casa” é Lá.',
  },
  minorHarmonic: {
    id: 'minorHarmonic',
    name: 'Menor harmônica',
    shortName: 'Menor harmônica',
    family: 'base',
    intervals: [0, 2, 3, 5, 7, 8, 11],
    letters: HEPTATONIC_LETTERS,
    degrees: ['1', '2', '♭3', '4', '5', '♭6', '7'],
    formula: 'T – st – T – T – st – T½ – st',
    mood: 'Dramática, oriental, tensa.',
    description: 'Igual à menor natural, mas com a sétima elevada em meio tom. Esse intervalo de 1 tom e meio entre o 6º e o 7º grau cria um som muito característico.',
    characteristic: 'Aparece em música clássica, metal, flamenco e trilhas.',
    exampleKey: 'Lá menor harmônica: A B C D E F G♯.',
  },
  minorMelodic: {
    id: 'minorMelodic',
    name: 'Menor melódica',
    shortName: 'Menor melódica',
    family: 'base',
    intervals: [0, 2, 3, 5, 7, 9, 11],
    letters: HEPTATONIC_LETTERS,
    degrees: ['1', '2', '♭3', '4', '5', '6', '7'],
    formula: 'T – st – T – T – T – T – st',
    mood: 'Menor, mas com brilho ascendente.',
    description: 'Na forma ascendente, eleva o 6º e o 7º graus. Na descida, é comum voltar à menor natural.',
    characteristic: 'Muito usada em jazz e música clássica para linhas melódicas.',
    exampleKey: 'Lá menor melódica ascendente: A B C D E F♯ G♯.',
  },
  pentatonicMajor: {
    id: 'pentatonicMajor',
    name: 'Pentatônica maior',
    shortName: 'Pentatônica maior',
    family: 'pentatonic',
    intervals: [0, 2, 4, 7, 9],
    letters: [0, 1, 2, 4, 5],
    degrees: ['1', '2', '3', '5', '6'],
    formula: 'T – T – T½ – T – T½',
    mood: 'Aberta, leve, “sem atrito”.',
    description: 'Cinco notas da escala maior, sem o 4º e o 7º graus. Fica difícil soar errado.',
    characteristic: 'Muito usada em solos de rock, country, blues e pop.',
    exampleKey: 'Dó maior pentatônica: C D E G A.',
  },
  pentatonicMinor: {
    id: 'pentatonicMinor',
    name: 'Pentatônica menor',
    shortName: 'Pentatônica menor',
    family: 'pentatonic',
    intervals: [0, 3, 5, 7, 10],
    letters: [0, 2, 3, 4, 6],
    degrees: ['1', '♭3', '4', '5', '♭7'],
    formula: 'T½ – T – T – T½ – T',
    mood: 'Direta, com atitude, rock/blues.',
    description: 'A menor natural sem o 2º e o 6º graus. É a escala favorita de muitos solos de guitarra.',
    characteristic: 'Rock, blues, funk e indie.',
    exampleKey: 'Lá menor pentatônica: A C D E G.',
  },
  blues: {
    id: 'blues',
    name: 'Escala blues',
    shortName: 'Blues',
    family: 'pentatonic',
    intervals: [0, 3, 5, 6, 7, 10],
    letters: [0, 2, 3, 4, 4, 6],
    degrees: ['1', '♭3', '4', '♭5', '5', '♭7'],
    formula: 'T½ – T – T½ – T½ – T – T',
    mood: 'Ácida, expressiva, “blue note”.',
    description: 'A pentatônica menor com a famosa blue note (♭5) entre a quarta e a quinta.',
    characteristic: 'Blues, rock, soul, jazz.',
    exampleKey: 'Lá blues: A C D E♭ E G.',
  },
  dorian: {
    id: 'dorian',
    name: 'Dórico',
    shortName: 'Dórico',
    family: 'mode',
    intervals: [0, 2, 3, 5, 7, 9, 10],
    letters: HEPTATONIC_LETTERS,
    degrees: ['1', '2', '♭3', '4', '5', '6', '♭7'],
    formula: 'T – st – T – T – T – st – T',
    mood: 'Menor com um toque de luz e groove.',
    description: 'Parece menor, mas tem a 6ª maior. É o modo menor “moderno”, muito usado em jazz, funk e música eletrônica.',
    characteristic: 'Jazz modal, funk, house e disco.',
    exampleKey: 'Ré dórico (D E F G A B C) é o modo de Dó maior começando em Ré.',
  },
  phrygian: {
    id: 'phrygian',
    name: 'Frígio',
    shortName: 'Frígio',
    family: 'mode',
    intervals: [0, 1, 3, 5, 7, 8, 10],
    letters: HEPTATONIC_LETTERS,
    degrees: ['1', '♭2', '♭3', '4', '5', '♭6', '♭7'],
    formula: 'st – T – T – T – st – T – T',
    mood: 'Espanhol, sombrio, exótico.',
    description: 'Tem a 2ª menor, aquela nota a um semitom da tônica que dá o sabor flamenco.',
    characteristic: 'Flamenco, metal, trilhas árabes/medievais.',
    exampleKey: 'Mi frígio (E F G A B C D).',
  },
  lydian: {
    id: 'lydian',
    name: 'Lídio',
    shortName: 'Lídio',
    family: 'mode',
    intervals: [0, 2, 4, 6, 7, 9, 11],
    letters: HEPTATONIC_LETTERS,
    degrees: ['1', '2', '3', '♯4', '5', '6', '7'],
    formula: 'T – T – T – st – T – T – st',
    mood: 'Sonhadora, flutuante, cinematográfica.',
    description: 'Uma escala maior com a 4ª aumentada. Aquela nota “fora do lugar” cria uma sensação de encantamento.',
    characteristic: 'Trilhas de cinema, jazz e rock progressivo.',
    exampleKey: 'Fá lídio (F G A B C D E).',
  },
  mixolydian: {
    id: 'mixolydian',
    name: 'Mixolídio',
    shortName: 'Mixolídio',
    family: 'mode',
    intervals: [0, 2, 4, 5, 7, 9, 10],
    letters: HEPTATONIC_LETTERS,
    degrees: ['1', '2', '3', '4', '5', '6', '♭7'],
    formula: 'T – T – st – T – T – st – T',
    mood: 'Maior com pegada de rock, meio “blues”.',
    description: 'Uma escala maior com a 7ª abaixada. Muito usada em blues, rock e música celta.',
    characteristic: 'Rock clássico, blues, country, folk.',
    exampleKey: 'Sol mixolídio (G A B C D E F).',
  },
  aeolian: {
    id: 'aeolian',
    name: 'Eólio (menor natural)',
    shortName: 'Eólio',
    family: 'mode',
    intervals: [0, 2, 3, 5, 7, 8, 10],
    letters: HEPTATONIC_LETTERS,
    degrees: ['1', '2', '♭3', '4', '5', '♭6', '♭7'],
    formula: 'T – st – T – T – st – T – T',
    mood: 'Melancólica, natural.',
    description: 'Outro nome para a escala menor natural.',
    characteristic: 'Pop, rock, trilhas.',
    exampleKey: 'Lá eólio (A B C D E F G).',
  },
  locrian: {
    id: 'locrian',
    name: 'Lócrio',
    shortName: 'Lócrio',
    family: 'mode',
    intervals: [0, 1, 3, 5, 6, 8, 10],
    letters: HEPTATONIC_LETTERS,
    degrees: ['1', '♭2', '♭3', '4', '♭5', '♭6', '♭7'],
    formula: 'st – T – T – st – T – T – T',
    mood: 'Instável, “sem chão”.',
    description: 'O modo mais instável: tem a 2ª e a 5ª diminuídas. Raramente é a base de uma música inteira.',
    characteristic: 'Passagens de tensão, metal e jazz moderno.',
    exampleKey: 'Si lócrio (B C D E F G A).',
  },
};

export const SCALE_GROUPS = [
  { id: 'base', title: 'A base', ids: ['major', 'minorNatural', 'minorHarmonic', 'minorMelodic'] },
  { id: 'pentatonic', title: 'Cinco notas e blues', ids: ['pentatonicMajor', 'pentatonicMinor', 'blues'] },
  { id: 'mode', title: 'Modos gregos', ids: ['dorian', 'phrygian', 'lydian', 'mixolydian', 'aeolian', 'locrian'] },
];

export function scaleNotes(rootInput, scaleId) {
  const scale = SCALES[scaleId];
  if (!scale) throw new Error(`Escala desconhecida: ${scaleId}`);
  return spellNotes(rootInput, scale.intervals, scale.letters);
}

/** Ex.: 0 -> "Dó maior"; usado com chaves da roda Camelot. */
export function keyDisplayName(key) {
  return `${key.rootName} ${key.mode === 'major' ? 'maior' : 'menor'}`;
}

/* ------------------------------------------------------------------ */
/* Intervalos                                                          */
/* ------------------------------------------------------------------ */

export const INTERVALS = [
  { semitones: 0, name: 'Uníssono', short: '1J', quality: 'justa', character: 'A mesma nota.', example: '' },
  { semitones: 1, name: 'Segunda menor', short: '2m', quality: 'menor', character: 'Muito tensa, “arrepia”.', example: 'Tema de “Tubarão” (Jaws)' },
  { semitones: 2, name: 'Segunda maior', short: '2M', quality: 'maior', character: 'Passo natural, tensão leve.', example: 'Dó–Ré em “Dó-Ré-Mi”' },
  { semitones: 3, name: 'Terça menor', short: '3m', quality: 'menor', character: 'Triste, melancólica.', example: '' },
  { semitones: 4, name: 'Terça maior', short: '3M', quality: 'maior', character: 'Aberta, luminosa.', example: 'Início de “When the Saints Go Marching In”' },
  { semitones: 5, name: 'Quarta justa', short: '4J', quality: 'justa', character: 'Firme, mas com movimento.', example: 'Salto em “Parabéns pra Você”' },
  { semitones: 6, name: 'Trítono', short: '4A/5d', quality: 'aumentada/diminuta', character: 'O intervalo do “diabo”: instável e dramático.', example: '“Maria”, de West Side Story' },
  { semitones: 7, name: 'Quinta justa', short: '5J', quality: 'justa', character: 'Muito estável, “poderosa”.', example: 'Tema de “Star Wars”' },
  { semitones: 8, name: 'Sexta menor', short: '6m', quality: 'menor', character: 'Nostálgica, doce-triste.', example: '' },
  { semitones: 9, name: 'Sexta maior', short: '6M', quality: 'maior', character: 'Ampla, romântica.', example: '' },
  { semitones: 10, name: 'Sétima menor', short: '7m', quality: 'menor', character: '“Quase lá”, com tensão que pede resolução.', example: '' },
  { semitones: 11, name: 'Sétima maior', short: '7M', quality: 'maior', character: 'Tensa, mas sofisticada.', example: '' },
  { semitones: 12, name: 'Oitava justa', short: '8J', quality: 'justa', character: 'A mesma nota, mais aguda.', example: '“Over the Rainbow”' },
];

export function intervalBySemitones(semitones) {
  return INTERVALS.find((i) => i.semitones === semitones) || null;
}

/* ------------------------------------------------------------------ */
/* Acordes                                                             */
/* ------------------------------------------------------------------ */

export const CHORDS = [
  { id: 'major', name: 'Maior', suffix: '', intervals: [0, 4, 7], letters: [0, 2, 4], degrees: ['1', '3', '5'], description: 'A tríade “alegre”: tônica, terça maior e quinta justa.' },
  { id: 'minor', name: 'Menor', suffix: 'm', intervals: [0, 3, 7], letters: [0, 2, 4], degrees: ['1', '♭3', '5'], description: 'A terça menor dá o tom melancólico.' },
  { id: 'dim', name: 'Diminuto', suffix: '°', intervals: [0, 3, 6], letters: [0, 2, 4], degrees: ['1', '♭3', '♭5'], description: 'Duas terças menores: som tenso, instável.' },
  { id: 'aug', name: 'Aumentado', suffix: '+', intervals: [0, 4, 8], letters: [0, 2, 4], degrees: ['1', '3', '♯5'], description: 'Duas terças maiores: som flutuante, misterioso.' },
  { id: 'sus2', name: 'Suspenso 2', suffix: 'sus2', intervals: [0, 2, 7], letters: [0, 1, 4], degrees: ['1', '2', '5'], description: 'Sem terça; a segunda cria uma sonoridade aberta.' },
  { id: 'sus4', name: 'Suspenso 4', suffix: 'sus4', intervals: [0, 5, 7], letters: [0, 3, 4], degrees: ['1', '4', '5'], description: 'A quarta no lugar da terça; tensão que costuma resolver na tríade maior.' },
  { id: 'maj7', name: 'Maior com sétima maior', suffix: '7M', intervals: [0, 4, 7, 11], letters: [0, 2, 4, 6], degrees: ['1', '3', '5', '7'], description: 'Tríade maior + sétima maior: sofisticado, “jazz”, sonhador.' },
  { id: 'm7', name: 'Menor com sétima', suffix: 'm7', intervals: [0, 3, 7, 10], letters: [0, 2, 4, 6], degrees: ['1', '♭3', '5', '♭7'], description: 'Tríade menor + sétima menor: quente, relaxado.' },
  { id: 'dom7', name: 'Sétima dominante', suffix: '7', intervals: [0, 4, 7, 10], letters: [0, 2, 4, 6], degrees: ['1', '3', '5', '♭7'], description: 'Tríade maior + sétima menor: pede para resolver em outro acorde.' },
  { id: 'm7b5', name: 'Meio-diminuto', suffix: 'm7♭5', intervals: [0, 3, 6, 10], letters: [0, 2, 4, 6], degrees: ['1', '♭3', '♭5', '♭7'], description: 'Tríade diminuta + sétima menor: som de passagem, comum no jazz.' },
  { id: 'dim7', name: 'Diminuto com sétima', suffix: '°7', intervals: [0, 3, 6, 9], letters: [0, 2, 4, 6], degrees: ['1', '♭3', '♭5', '♭♭7'], description: 'Simétrico e dramático; aparece em passagens cromáticas.' },
];

export const CHORDS_BY_ID = Object.fromEntries(CHORDS.map((c) => [c.id, c]));

export function chordLabel(rootInput, chordId) {
  const root = typeof rootInput === 'string' ? parseNoteName(rootInput) : rootInput;
  const chord = CHORDS_BY_ID[chordId] || CHORDS_BY_ID.major;
  return `${root.name}${chord.suffix ? ` ${chord.suffix}` : ''}`;
}

export function chordNotes(rootInput, chordId) {
  const chord = CHORDS_BY_ID[chordId];
  if (!chord) throw new Error(`Acorde desconhecido: ${chordId}`);
  return spellNotes(rootInput, chord.intervals, chord.letters);
}

export function chordPcs(rootPc, chordId) {
  const chord = CHORDS_BY_ID[chordId];
  if (!chord) throw new Error(`Acorde desconhecido: ${chordId}`);
  return chord.intervals.map((i) => (rootPc + i + 120) % 12);
}

/** MIDI dos acordes, com centro padrão C3 (48). */
export function chordMidi(rootPc, chordId, baseMidi = 48) {
  const chord = CHORDS_BY_ID[chordId];
  return chord.intervals.map((semi) => baseMidi + ((rootPc % 12) + 12) % 12 + semi);
}

/* ------------------------------------------------------------------ */
/* Progressões                                                         */
/* ------------------------------------------------------------------ */

export const PROGRESSIONS = [
  {
    id: 'pop',
    roman: 'I – V – vi – IV',
    mode: 'major',
    degrees: [0, 4, 5, 3],
    qualities: ['major', 'major', 'minor', 'major'],
    name: 'O pop de todos os tempos',
    description: 'Começa em casa, sobe para a dominante, passa pelo relativo menor e abre para a subdominante. É provavelmente a sequência mais ouvida do pop.',
    songs: [
      { title: 'Let It Be', artist: 'The Beatles', note: 'Nos versos, em Dó maior.' },
      { title: 'With or Without You', artist: 'U2', note: 'O ciclo D–A–Si m–Sol.' },
    ],
  },
  {
    id: 'invertida',
    roman: 'vi – IV – I – V',
    mode: 'major',
    degrees: [5, 3, 0, 4],
    qualities: ['minor', 'major', 'major', 'major'],
    name: 'A variação melancólica',
    description: 'A mesma roda, mas começando pelo relativo menor. Cria aquela sensação de começar “fora de casa” e só depois chegar.',
    songs: [
      { title: 'Save Tonight', artist: 'Eagle-Eye Cherry', note: 'Lá m–Fá–Dó–Sol.' },
    ],
  },
  {
    id: 'doowop',
    roman: 'I – vi – IV – V',
    mode: 'major',
    degrees: [0, 5, 3, 4],
    qualities: ['major', 'minor', 'major', 'major'],
    name: 'O clássico dos anos 50',
    description: 'Também chamada de “progressão doo-wop”. Tem um balanço nostálgico e funciona muito bem em baladas.',
    songs: [
      { title: 'Stand by Me', artist: 'Ben E. King', note: 'Dó–Lá m–Fá–Sol.' },
    ],
  },
  {
    id: 'tres-acordes',
    roman: 'I – IV – V – I',
    mode: 'major',
    degrees: [0, 3, 4, 0],
    qualities: ['major', 'major', 'major', 'major'],
    name: 'Os três acordes fundamentais',
    description: 'Tônica, subdominante e dominante: o vocabulário básico de blues, rock e MPB. A volta para o I dá a sensação de chegada.',
    songs: [
      { title: 'La Bamba', artist: 'Ritchie Valens', note: 'Dó–Fá–Sol, com a mesma lógica.' },
    ],
  },
  {
    id: 'jazz',
    roman: 'ii – V – I',
    mode: 'major',
    degrees: [1, 4, 0],
    qualities: ['m7', 'dom7', 'maj7'],
    name: 'A cadência do jazz',
    description: 'Menor com sétima, dominante com sétima e maior com sétima. É a célula que faz o jazz “girar”.',
    songs: [
      { title: 'Autumn Leaves', artist: 'standard de jazz', note: 'Tema clássico de ii–V–I.' },
      { title: 'Fly Me to the Moon', artist: 'Bart Howard', note: 'Presente em incontáveis versões.' },
    ],
  },
  {
    id: 'menor',
    roman: 'i – VI – III – VII',
    mode: 'minor',
    degrees: [0, 5, 2, 6],
    qualities: ['minor', 'major', 'major', 'major'],
    name: 'A força do menor',
    description: 'Tônica menor, relativo maior, mediante maior e sétima. É a espinha dorsal de muitos rocks e hinos pop.',
    songs: [
      { title: 'Zombie', artist: 'The Cranberries', note: 'Mi m–Dó–Sol–Ré.' },
    ],
  },
];

export const PROGRESSIONS_BY_ID = Object.fromEntries(PROGRESSIONS.map((p) => [p.id, p]));

/**
 * Devolve os acordes de uma progressão já grafados na tonalidade pedida.
 * rootInput é a raiz da tonalidade (ex.: 'C', 'F#' ou um objeto de ROOTS).
 */
export function progressionChords(progId, rootInput) {
  const prog = typeof progId === 'string' ? PROGRESSIONS_BY_ID[progId] : progId;
  if (!prog) throw new Error(`Progressão desconhecida: ${progId}`);
  const root = typeof rootInput === 'string' ? parseNoteName(rootInput) : rootInput;
  const scaleId = prog.mode === 'major' ? 'major' : 'minorNatural';
  const scale = SCALES[scaleId];
  const notes = scaleNotes(root, scaleId);
  return prog.degrees.map((degreeIndex, i) => {
    const degreeNote = notes[degreeIndex];
    const quality = prog.qualities[i];
    const chord = CHORDS_BY_ID[quality];
    const roman = prog.roman.split('–')[i].trim();
    return {
      rootPc: degreeNote.pc,
      rootName: degreeNote.name,
      rootInput: degreeNote,
      quality,
      chord,
      roman,
      label: `${degreeNote.name}${chord.suffix ? ` ${chord.suffix}` : ''}`,
      shortLabel: `${degreeNote.name}${chord.suffix ? ` ${chord.suffix}` : ''}`,
      midi: chordMidi(degreeNote.pc, quality, 48),
    };
  });
}

export function degreeChords(rootInput, qualityList, degreeIndices, mode = 'major') {
  const scaleId = mode === 'major' ? 'major' : 'minorNatural';
  const notes = scaleNotes(rootInput, scaleId);
  return degreeIndices.map((index, i) => {
    const note = notes[index];
    const quality = qualityList[i];
    return {
      rootPc: note.pc,
      rootName: note.name,
      rootInput: note,
      quality,
      label: chordLabel(note, quality),
      midi: chordMidi(note.pc, quality, 48),
    };
  });
}

/* ------------------------------------------------------------------ */
/* Camelot / ciclo das quintas                                         */
/* ------------------------------------------------------------------ */

const CAMELOT_MAJOR = {
  1: { root: 'B', flats: false, name: 'Si' },
  2: { root: 'F#', flats: false, name: 'Fá♯' },
  3: { root: 'Db', flats: true, name: 'Ré♭' },
  4: { root: 'Ab', flats: true, name: 'Lá♭' },
  5: { root: 'Eb', flats: true, name: 'Mi♭' },
  6: { root: 'Bb', flats: true, name: 'Si♭' },
  7: { root: 'F', flats: true, name: 'Fá' },
  8: { root: 'C', flats: false, name: 'Dó' },
  9: { root: 'G', flats: false, name: 'Sol' },
  10: { root: 'D', flats: false, name: 'Ré' },
  11: { root: 'A', flats: false, name: 'Lá' },
  12: { root: 'E', flats: false, name: 'Mi' },
};

const CAMELOT_MINOR = {
  1: { root: 'G#', flats: false, name: 'Sol♯' },
  2: { root: 'D#', flats: false, name: 'Ré♯' },
  3: { root: 'Bb', flats: true, name: 'Si♭' },
  4: { root: 'F', flats: true, name: 'Fá' },
  5: { root: 'C', flats: true, name: 'Dó' },
  6: { root: 'G', flats: true, name: 'Sol' },
  7: { root: 'D', flats: true, name: 'Ré' },
  8: { root: 'A', flats: false, name: 'Lá' },
  9: { root: 'E', flats: false, name: 'Mi' },
  10: { root: 'B', flats: false, name: 'Si' },
  11: { root: 'F#', flats: false, name: 'Fá♯' },
  12: { root: 'C#', flats: false, name: 'Dó♯' },
};

export const CAMELOT_KEYS = Object.entries(CAMELOT_MAJOR).flatMap(([number, majorInfo]) => {
  const num = Number(number);
  const majorRoot = parseNoteName(majorInfo.root);
  const minorInfo = CAMELOT_MINOR[num];
  const minorRoot = parseNoteName(minorInfo.root);
  return [
    {
      code: `${num}B`,
      number: num,
      letter: 'B',
      mode: 'major',
      rootPc: majorRoot.pc,
      root: majorInfo.root,
      rootName: majorRoot.name,
      rootInput: majorRoot,
      flats: majorInfo.flats,
      name: `${majorRoot.name} maior`,
      camelotNumber: num,
    },
    {
      code: `${num}A`,
      number: num,
      letter: 'A',
      mode: 'minor',
      rootPc: minorRoot.pc,
      root: minorInfo.root,
      rootName: minorRoot.name,
      rootInput: minorRoot,
      flats: minorInfo.flats,
      name: `${minorRoot.name} menor`,
      camelotNumber: num,
    },
  ];
});

export const CAMELOT_BY_CODE = Object.fromEntries(CAMELOT_KEYS.map((k) => [k.code, k]));

export function camelotByRoot(rootPc, mode) {
  return CAMELOT_KEYS.find((k) => k.rootPc === rootPc && k.mode === mode) || null;
}

export function camelotByCode(code) {
  return CAMELOT_BY_CODE[String(code || '').toUpperCase()] || null;
}

export function relativeKey(code) {
  const key = camelotByCode(code);
  if (!key) return null;
  return camelotByCode(`${key.number}${key.letter === 'A' ? 'B' : 'A'}`);
}

export function wrapNumber(number) {
  return ((number - 1 + 12) % 12) + 1;
}

/**
 * Movimentos de mistura harmônica a partir de um código Camelot.
 * - fortes: mesmo tom, relativo e vizinhos ±1 na mesma letra
 * - energia: ±2 na mesma letra
 * - diagonais: ±1 trocando a letra (possível, mas vale testar de ouvido)
 */
export function compatibleKeys(code) {
  const key = camelotByCode(code);
  if (!key) return { strong: [], energy: [], diagonal: [] };
  const other = key.letter === 'A' ? 'B' : 'A';
  const codes = {
    same: key.code,
    relative: `${key.number}${other}`,
    prev: `${wrapNumber(key.number - 1)}${key.letter}`,
    next: `${wrapNumber(key.number + 1)}${key.letter}`,
    energyUp: `${wrapNumber(key.number + 2)}${key.letter}`,
    energyDown: `${wrapNumber(key.number - 2)}${key.letter}`,
    diagPrev: `${wrapNumber(key.number - 1)}${other}`,
    diagNext: `${wrapNumber(key.number + 1)}${other}`,
  };
  return {
    strong: [
      { code: codes.same, role: 'Mesmo tom', key: camelotByCode(codes.same) },
      { code: codes.relative, role: 'Relativo maior/menor', key: camelotByCode(codes.relative) },
      { code: codes.prev, role: 'Vizinho −1 (quinta abaixo)', key: camelotByCode(codes.prev) },
      { code: codes.next, role: 'Vizinho +1 (quinta acima)', key: camelotByCode(codes.next) },
    ],
    energy: [
      { code: codes.energyUp, role: '+2 (tônico sobe 1 tom)', key: camelotByCode(codes.energyUp) },
      { code: codes.energyDown, role: '−2 (tônico desce 1 tom)', key: camelotByCode(codes.energyDown) },
    ],
    diagonal: [
      { code: codes.diagPrev, role: 'Diagonal −1 (troca A↔B)', key: camelotByCode(codes.diagPrev) },
      { code: codes.diagNext, role: 'Diagonal +1 (troca A↔B)', key: camelotByCode(codes.diagNext) },
    ],
  };
}

export const SIGNATURE_SHARPS = ['Fá♯', 'Dó♯', 'Sol♯', 'Ré♯', 'Lá♯', 'Mi♯', 'Si♯'];
export const SIGNATURE_FLATS = ['Si♭', 'Mi♭', 'Lá♭', 'Ré♭', 'Sol♭', 'Dó♭', 'Fá♭'];

const MAJOR_SIGNATURE = {
  0: { type: 'none', count: 0 },
  7: { type: 'sharp', count: 1 },
  2: { type: 'sharp', count: 2 },
  9: { type: 'sharp', count: 3 },
  4: { type: 'sharp', count: 4 },
  11: { type: 'sharp', count: 5 },
  6: { type: 'sharp', count: 6 },
  5: { type: 'flat', count: 1 },
  10: { type: 'flat', count: 2 },
  3: { type: 'flat', count: 3 },
  8: { type: 'flat', count: 4 },
  1: { type: 'flat', count: 5 },
};

export function keySignatureInfo(rootInput, mode = 'major') {
  const root = typeof rootInput === 'string' ? parseNoteName(rootInput) : rootInput;
  const majorPc = mode === 'major' ? root.pc : (root.pc + 3) % 12;
  const sig = MAJOR_SIGNATURE[majorPc] || { type: 'none', count: 0 };
  const names = sig.type === 'sharp' ? SIGNATURE_SHARPS.slice(0, sig.count) : sig.type === 'flat' ? SIGNATURE_FLATS.slice(0, sig.count) : [];
  let text = 'Sem sustenidos nem bemóis';
  if (sig.type === 'sharp') text = `${sig.count} ${sig.count === 1 ? 'sustenido' : 'sustenidos'}`;
  if (sig.type === 'flat') text = `${sig.count} ${sig.count === 1 ? 'bemol' : 'bemóis'}`;
  return { ...sig, names, text, majorPc };
}

export function signatureTextForKey(key) {
  const sig = keySignatureInfo(key.rootInput, key.mode);
  return sig.names.length ? `${sig.text} (${sig.names.join(', ')})` : sig.text;
}

/** Ordem do ciclo das quintas, começando em Dó maior e seguindo pelos sustenidos. */
export const CIRCLE_MAJOR_PCS = [0, 7, 2, 9, 4, 11, 6]; // C G D A E B F#
export const CIRCLE_FLAT_PCS = [5, 10, 3, 8, 1]; // F Bb Eb Ab Db
export const CIRCLE_ALL_PCS = [0, 7, 2, 9, 4, 11, 6, 5, 10, 3, 8, 1];

export function circleMajorKeys() {
  // Ordem para uma roda didática: C, G, D, A, E, B, F#/Gb, Db, Ab, Eb, Bb, F
  return [0, 7, 2, 9, 4, 11, 6, 1, 8, 3, 10, 5].map((pc) => {
    const key = CAMELOT_KEYS.find((k) => k.mode === 'major' && k.rootPc === pc);
    return key;
  });
}

export function tonicTriadMidi(rootPc, mode, baseMidi = 48) {
  return chordMidi(rootPc, mode === 'major' ? 'major' : 'minor', baseMidi);
}

export function relativeMajorOfMinor(rootPc) {
  return (rootPc + 3) % 12;
}

export function relativeMinorOfMajor(rootPc) {
  return (rootPc + 9) % 12;
}
