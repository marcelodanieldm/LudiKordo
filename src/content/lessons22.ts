/**
 * Módulo 2.2 · Notas en las cuerdas E y A (bajo).
 * Las siete notas naturales y dónde hay un semitono (Mi‑Fa y Si‑Do), la cuerda Mi
 * y la cuerda La hasta el traste 12, los puntos del diapasón y la octava, y las
 * raíces de una progresión tocadas en las dos cuerdas. Todo es material original.
 * Textos en `content.l221…l225`.
 */
import type { Beats, Exercise, Lesson, ListenExample, ScoreEvent } from './types';

const k = (lesson: string, key: string) => `content.l${lesson.replace(/\./g, '')}.${key}`;
const scenes = (id: string) => [1, 2, 3, 4].map((x) => k(id, `s${x}`));
type S = 'E' | 'A';
type Pos = { string: S; fret: number };

const n = (string: S, fret: number, beats: Beats = 1): ScoreEvent => ({ string, fret, beats });
const listen = (events: ScoreEvent[], bpm = 60, extra: Partial<ListenExample> = {}): ListenExample => ({ events, bpm, ...extra });

/** Notas naturales de cada cuerda hasta el traste 12 (Mi: E F G A B C D E; La: A B C D E F G A). */
export const NATURALS_E: Pos[] = [0, 1, 3, 5, 7, 8, 10, 12].map((fret) => ({ string: 'E', fret }));
export const NATURALS_A: Pos[] = [0, 2, 3, 5, 7, 8, 10, 12].map((fret) => ({ string: 'A', fret }));

/** Las 8 notas de una cuerda en blancas: 4 compases. */
const halves = (ps: Pos[]) => ps.map((p) => n(p.string, p.fret, 2));

/** 2.2.1: Mi, Fa, Sol, La en la cuerda Mi y La, Si, Do, Re en la cuerda La (dos compases). */
export const FIRST_NATURALS: ScoreEvent[] = [n('E', 0), n('E', 1), n('E', 3), n('E', 5), n('A', 0), n('A', 2), n('A', 3), n('A', 5)];

/** 2.2.5: raíces de C–G–Am–F en las cuerdas Mi y La (Do A3, Sol E3, La A0, Fa E1). */
export const ROOTS_POP: Record<'C' | 'G' | 'Am' | 'F', Pos> = { C: { string: 'A', fret: 3 }, G: { string: 'E', fret: 3 }, Am: { string: 'A', fret: 0 }, F: { string: 'E', fret: 1 } };
export const ROOTS_POP_CHORDS = ['C', 'G', 'Am', 'F', 'C', 'G', 'F', 'C'] as const;
const four = (p: Pos) => [n(p.string, p.fret), n(p.string, p.fret), n(p.string, p.fret), n(p.string, p.fret)];
/** 8 compases en negras; el último, redonda de Do. */
export const ROOTS_LINE: ScoreEvent[] = [...ROOTS_POP_CHORDS.slice(0, 7).flatMap((c) => four(ROOTS_POP[c])), n('A', 3, 4)];

const STEPS = [60, 70, 80, 90];

// ───────────── Constructores ─────────────

/** Partitura sin silencios ni corcheas → notas de `playAlong` con su duración. */
const tabNotes = (score: ScoreEvent[]) =>
  score.map((e) => {
    if ('rest' in e || e.beats === 0.5) throw new Error('2.2 usa solo negras, blancas y redondas');
    return { string: e.string, fret: e.fret, beats: e.beats };
  });

const play = (lesson: string, key: string, score: ScoreEvent[], steps = STEPS): Exercise => ({
  id: `${lesson}-${key}`,
  kind: 'playAlong',
  needsBass: true,
  skills: ['fretboard', 'technique'],
  promptKey: k(lesson, key),
  notes: tabNotes(score),
  bpm: steps[0],
  tempoSteps: steps,
});

const tap = (lesson: string, key: string, sequence: Pos[], frets = 12): Exercise => ({
  id: `${lesson}-${key}`,
  kind: 'fretboardTap',
  needsBass: false,
  skills: ['fretboard'],
  promptKey: k(lesson, key),
  sequence,
  frets,
});

const quiz = (lesson: string, key: string, correctIndex: number, hint = false): Exercise => ({
  id: `${lesson}-${key}`,
  kind: 'quiz',
  needsBass: false,
  skills: ['fretboard', 'theory'],
  promptKey: k(lesson, key),
  options: [1, 2, 3].map((i) => k(lesson, `${key}o${i}`)),
  correctIndex,
  ...(hint ? { hintKey: k(lesson, `${key}h`) } : {}),
});

function lesson(id: string, minutes: number, spec: { sounds: (ListenExample | null)[]; cards: Omit<Lesson['cards'][number], 'titleKey' | 'bodyKey'>[]; exercises: Exercise[] }): Lesson {
  return {
    id,
    minutes,
    titleKey: k(id, 'title'),
    objectiveKey: k(id, 'objective'),
    cartoon: { riveResource: `kordi_${id.replace(/\./g, '_')}`, durationSec: 90, sceneKeys: scenes(id), sounds: spec.sounds },
    cards: spec.cards.map((c, i) => ({ titleKey: k(id, `c${i + 1}t`), bodyKey: k(id, `c${i + 1}b`), ...c })),
    exercises: spec.exercises,
    mastery: 0.8,
  };
}

// ───────────── Lecciones ─────────────

const l221 = lesson('2.2.1', 10, {
  sounds: [null, listen([n('E', 0), n('E', 1), n('E', 3), n('E', 5)]), null, null],
  cards: [
    { listen: listen([n('A', 0), n('A', 2), n('A', 3), n('A', 5), n('A', 7), n('A', 8), n('A', 10), n('A', 12)], 72, { show: 'tab' }) },
    { listen: listen([n('E', 0, 2), n('E', 1, 2), n('A', 2, 2), n('A', 3, 2)], 60, { show: 'tab' }) },
    { listen: listen(FIRST_NATURALS, 60, { show: 'tab' }) },
  ],
  exercises: [
    quiz('2.2.1', 'q1', 0, true),
    quiz('2.2.1', 'q2', 1),
    tap('2.2.1', 'tap', [{ string: 'E', fret: 1 }, { string: 'E', fret: 3 }, { string: 'E', fret: 5 }, { string: 'A', fret: 2 }, { string: 'A', fret: 3 }, { string: 'A', fret: 5 }], 5),
    play('2.2.1', 'play', FIRST_NATURALS, [60, 70, 80]),
  ],
});

const l222 = lesson('2.2.2', 12, {
  sounds: [null, null, listen(halves(NATURALS_E), 72), null],
  cards: [{ listen: listen(halves(NATURALS_E), 72, { show: 'tab' }) }, { listen: listen([n('E', 5, 2), n('E', 7, 2), n('E', 8, 2), n('E', 10, 2)], 60, { show: 'tab' }) }],
  exercises: [quiz('2.2.2', 'q1', 2, true), tap('2.2.2', 'tap', NATURALS_E.filter((p) => p.fret > 0)), play('2.2.2', 'play', halves(NATURALS_E), [60, 70, 80])],
});

const l223 = lesson('2.2.3', 12, {
  sounds: [null, null, listen(halves(NATURALS_A), 72), null],
  cards: [{ listen: listen(halves(NATURALS_A), 72, { show: 'tab' }) }, { listen: listen([n('E', 5, 2), n('A', 0, 2), n('E', 7, 2), n('A', 2, 2)], 60, { show: 'tab' }) }],
  exercises: [quiz('2.2.3', 'q1', 0, true), tap('2.2.3', 'tap', NATURALS_A.filter((p) => p.fret > 0)), play('2.2.3', 'play', halves(NATURALS_A), [60, 70, 80])],
});

const l224 = lesson('2.2.4', 12, {
  sounds: [null, listen([n('E', 0, 2), n('E', 12, 2)]), null, null],
  cards: [
    { listen: listen([n('E', 3, 2), n('E', 5, 2), n('E', 7, 2), n('E', 12, 2)], 60, { show: 'tab' }) },
    { listen: listen([n('E', 0, 2), n('E', 12, 2), n('A', 0, 2), n('A', 12, 2)], 60, { show: 'tab' }) },
    { listen: listen([n('A', 3, 2), n('E', 8, 2), n('E', 3, 2), n('A', 10, 2)], 60, { show: 'tab' }) },
  ],
  exercises: [
    quiz('2.2.4', 'q1', 1, true),
    quiz('2.2.4', 'q2', 0),
    tap('2.2.4', 'tap', [{ string: 'A', fret: 3 }, { string: 'E', fret: 8 }, { string: 'E', fret: 3 }, { string: 'A', fret: 10 }, { string: 'A', fret: 5 }, { string: 'E', fret: 10 }]),
    play('2.2.4', 'play', [n('A', 3, 2), n('E', 8, 2), n('E', 3, 2), n('A', 10, 2), n('A', 5, 2), n('E', 10, 2), n('E', 0, 2), n('E', 12, 2)], [60, 70, 80]),
  ],
});

const l225 = lesson('2.2.5', 15, {
  sounds: [null, listen(four(ROOTS_POP.C)), null, listen(ROOTS_LINE, 80)],
  cards: [
    { listen: listen([n('A', 3, 4), n('E', 3, 4), n('A', 0, 4), n('E', 1, 4)], 70, { show: 'tab' }) },
    { listen: listen(ROOTS_LINE, 80, { show: 'tab' }) },
  ],
  exercises: [quiz('2.2.5', 'q1', 0, true), tap('2.2.5', 'tap', [ROOTS_POP.C, ROOTS_POP.G, { string: 'A', fret: 12 }, ROOTS_POP.F]), play('2.2.5', 'play', ROOTS_LINE)],
});

export const LESSONS_2_2: Lesson[] = [l221, l222, l223, l224, l225];
