/**
 * Bajo, nivel 3 · Armonía (semanas 17–27).
 * 3.1 escala mayor (este archivo, por ahora). Siguen 3.2 tríadas · 3.3 pentatónicas ·
 * 3.4 progresiones y cifrado · 3.5 semicorcheas y síncopa · 3.6 inversiones.
 *
 * Usa los constructores del nivel 2. Todo es material original.
 * Textos en `content.l31x` (mismo formato que los niveles 1 y 2).
 */
import type { Lesson, ScoreEvent } from '../types';
import { lesson, listen, n, playFree, playScore, quiz, tap, withChords } from './level2';

type S = 'E' | 'A' | 'D' | 'G';
type Pos = { string: S; fret: number };

/** Escala mayor de una octava con un dedo por traste, empezando con el dedo 2 en la cuerda Mi o La. */
export function majorScaleShape(string: 'E' | 'A', fret: number): Pos[] {
  const next: Record<'E' | 'A', S> = { E: 'A', A: 'D' };
  const third: Record<'E' | 'A', S> = { E: 'D', A: 'G' };
  return [
    { string, fret }, { string, fret: fret + 2 },
    { string: next[string], fret: fret - 1 }, { string: next[string], fret }, { string: next[string], fret: fret + 2 },
    { string: third[string], fret: fret - 1 }, { string: third[string], fret: fret + 1 }, { string: third[string], fret: fret + 2 },
  ];
}

/** Do mayor desde el traste 3 de la cuerda La; Sol mayor desde el 3 de la Mi; La mayor desde el 5 de la Mi. */
export const C_MAJOR = majorScaleShape('A', 3);
export const G_MAJOR = majorScaleShape('E', 3);
export const A_MAJOR = majorScaleShape('E', 5);

/** Fórmula de la escala mayor en semitonos entre grados: T T S T T T S. */
export const MAJOR_STEPS = [2, 2, 1, 2, 2, 2, 1];

const q = (p: Pos, beats: 1 | 2 | 4 = 1): ScoreEvent => n(p.string, p.fret, beats);
/** Sube en negras (8 notas), baja hasta el grado 2 (6 notas) y termina en la tónica en blanca: 4 compases. */
export const UP_DOWN = (scale: Pos[]): ScoreEvent[] => [...scale.map((p) => q(p)), ...[...scale].reverse().slice(1, 7).map((p) => q(p)), q(scale[0], 2)];

/** Grado (1–8) de la escala de Do. */
const deg = (d: number) => C_MAJOR[d - 1];

/** 3.1.4: secuencia de a cuatro (1‑2‑3‑1, 2‑3‑4‑2, …) en corcheas, y la tónica aguda en redonda. */
export const SEQUENCE_31: ScoreEvent[] = [
  ...[1, 2, 3, 4, 5, 6].flatMap((d) => [deg(d), deg(d + 1), deg(d + 2), deg(d)].map((p) => n(p.string, p.fret, 0.5))),
  q(deg(8), 4),
];

/** 3.1.5: línea original de 8 compases con la escala de Do sobre C–F–G–C–Am–F–G–C. Raíz en el tiempo 1. */
export const LINE_31_CHORDS = ['C', 'F', 'G', 'C', 'Am', 'F', 'G', 'C'];
export const LINE_31: ScoreEvent[] = [
  q(deg(1)), q(deg(2)), q(deg(3)), q(deg(4)),
  q(deg(4), 2), q(deg(6)), q(deg(5)),
  q(deg(5)), q(deg(4)), q(deg(3)), q(deg(2)),
  q(deg(1), 2), q(deg(3)), q(deg(5)),
  q(deg(6)), q(deg(5)), q(deg(4)), q(deg(3)),
  q(deg(4)), q(deg(6)), q(deg(8)), q(deg(6)),
  q(deg(5)), q(deg(7)), q(deg(6)), q(deg(7)),
  q(deg(8), 4),
];

// ───────────── 3.1 · Escala mayor ─────────────

const l311 = lesson('3.1.1', {
  minutes: 12,
  sounds: [null, listen(UP_DOWN(C_MAJOR).slice(0, 8), 72), null, null],
  cards: [
    { listen: listen(C_MAJOR.map((p) => q(p)), 66) },
    { listen: listen([q(deg(3), 2), q(deg(4), 2), q(deg(7), 2), q(deg(8), 2)], 60) },
    { listen: listen(C_MAJOR.map((p) => q(p)), 66, { show: 'tab' }) },
  ],
  exercises: [
    quiz('3.1.1', 'q1', ['o1a', 'o1b', 'o1c'], 0, { hint: true }),
    quiz('3.1.1', 'q2', ['o2a', 'o2b', 'o2c'], 2, { hint: true }),
    tap('3.1.1', 'tap', C_MAJOR, 7),
    playScore('3.1.1', 'play', UP_DOWN(C_MAJOR), 60, ['theory', 'fretboard'], [60, 72, 84]),
  ],
});

const l312 = lesson('3.1.2', {
  minutes: 10,
  sounds: [null, null, listen([q(deg(1)), q(deg(3)), q(deg(5)), q(deg(8))], 66), null],
  cards: [
    { listen: listen(C_MAJOR.map((p) => q(p)), 66, { noteNames: true }) },
    { listen: withChords([q(deg(1), 2), q(deg(5), 2), q(deg(4), 2), q(deg(5), 2)], ['C', 'G'], 66, 'staff') },
  ],
  exercises: [
    quiz('3.1.2', 'q1', ['o1a', 'o1b', 'o1c'], 1, { hint: true }),
    quiz('3.1.2', 'q2', ['o2a', 'o2b', 'o2c'], 0),
    playFree('3.1.2', 'play', [deg(1), deg(3), deg(5), deg(8), deg(4), deg(6), deg(5), deg(7)], ['theory', 'fretboard']),
  ],
});

const l313 = lesson('3.1.3', {
  minutes: 12,
  sounds: [null, listen(G_MAJOR.map((p) => q(p)), 72), null, listen(A_MAJOR.map((p) => q(p)), 72)],
  cards: [
    { listen: listen(G_MAJOR.map((p) => q(p)), 66, { show: 'tab' }) },
    { listen: listen(A_MAJOR.map((p) => q(p)), 66, { show: 'tab' }) },
  ],
  exercises: [
    quiz('3.1.3', 'q1', ['o1a', 'o1b', 'o1c'], 2, { hint: true }),
    quiz('3.1.3', 'q2', ['o2a', 'o2b', 'o2c'], 0),
    tap('3.1.3', 'tap', G_MAJOR, 7),
    playScore('3.1.3', 'play', UP_DOWN(G_MAJOR), 60, ['theory', 'fretboard'], [60, 72, 84]),
  ],
});

const l314 = lesson('3.1.4', {
  minutes: 12,
  sounds: [null, listen(SEQUENCE_31.slice(0, 8), 66), null, null],
  cards: [
    { listen: listen(SEQUENCE_31.slice(0, 8), 60) },
    { listen: listen(SEQUENCE_31, 66, { show: 'tab' }) },
  ],
  exercises: [
    quiz('3.1.4', 'q1', ['o1a', 'o1b', 'o1c'], 1, { hint: true }),
    playScore('3.1.4', 'play', SEQUENCE_31, 60, ['technique', 'fretboard'], [60, 70, 80]),
  ],
});

const l315 = lesson('3.1.5', {
  minutes: 15,
  sounds: [null, withChords(LINE_31.slice(0, 4), ['C'], 72), null, withChords(LINE_31, LINE_31_CHORDS, 76)],
  cards: [
    { listen: withChords(LINE_31.slice(0, 11), ['C', 'F', 'G'], 72, 'staff') },
    { listen: withChords(LINE_31, LINE_31_CHORDS, 76) },
  ],
  exercises: [
    quiz('3.1.5', 'q1', ['o1a', 'o1b', 'o1c'], 0, { hint: true }),
    playScore('3.1.5', 'play', LINE_31, 66, ['theory', 'rhythm'], [66, 76, 88]),
  ],
});

export const LESSONS_3_1 = [l311, l312, l313, l314, l315];

export const BASS_LEVEL3_LESSONS: Record<string, Lesson> = Object.fromEntries(LESSONS_3_1.map((l) => [l.id, l]));
