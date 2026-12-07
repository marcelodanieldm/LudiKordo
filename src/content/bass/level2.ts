/**
 * Bajo, nivel 2 · Ritmo y groove (semanas 7–16).
 * 2.1 corcheas y silencios · 2.2 notas en las cuerdas Mi y La ·
 * 2.3 raíz, quinta y octava · 2.4 apagado y articulación · 2.5 tocar con batería.
 * El módulo 2.6 (pentagrama) está en ../lessons26.ts.
 *
 * Todo es material original. Textos en `content.l21x…l25x` (mismo formato que el nivel 1).
 */
import type { Beats, Card, Exercise, Figure, FigureMotion, HandFinger, Lesson, ListenExample, MotionStep, ScoreEvent } from '../types';
import { midiAt, midiToFreq } from '../../music/notes';

type S = 'E' | 'A' | 'D' | 'G';

export const k = (lesson: string, key: string) => `content.l${lesson.replace(/\./g, '')}.${key}`;
const scenes = (id: string) => [1, 2, 3, 4].map((x) => k(id, `s${x}`));
export const hz = (s: S, fret = 0) => midiToFreq(midiAt(s, fret));

/** Nota de partitura (1 = negra por defecto, 0.5 = corchea). */
export const n = (s: S, fret: number, beats: Beats = 1): ScoreEvent => ({ string: s, fret, beats });
export const rest = (beats: Beats = 1): ScoreEvent => ({ rest: true, beats });
/** `times` corcheas de la misma nota. */
export const eighths = (s: S, fret: number, times: number): ScoreEvent[] => Array.from({ length: times }, () => n(s, fret, 0.5));
/** `times` negras de la misma nota. */
export const quarters = (s: S, fret: number, times: number): ScoreEvent[] => Array.from({ length: times }, () => n(s, fret));

/** Notas a tocar (sin silencios) de una partitura, en el formato de `playAlong.notes`. */
export function notesOf(score: ScoreEvent[]): { string: S; fret: number }[] {
  return score.flatMap((e) => ('rest' in e ? [] : [{ string: e.string as S, fret: e.fret }]));
}

export const STEPS = [60, 70, 80];

/** Ejemplo para escuchar: partitura en pentagrama, con clic. */
export const listen = (events: ScoreEvent[], bpm = 70, extra: Partial<ListenExample> = {}): ListenExample => ({ events, bpm, show: 'staff', click: true, ...extra });

/** Mano derecha alternando i–m sobre una lista de notas (el pulgar apoya en la pastilla o en la cuerda Mi). */
export function imMotion(score: ScoreEvent[], bpm: number): FigureMotion {
  const notes = score.flatMap((e) => ('rest' in e ? [] : [{ string: e.string as S, fret: e.fret, beats: e.beats }]));
  const steps: MotionStep[] = notes.map((x, i) => ({
    beats: x.beats,
    note: { string: x.string, fret: x.fret },
    finger: (i % 2 === 0 ? 'i' : 'm') as HandFinger,
    thumb: x.string === 'E' ? 'pickup' : 'E',
  }));
  return { bpm, steps };
}

// ───────────── Constructores ─────────────

export interface CardSpec {
  figure?: Figure;
  listen?: ListenExample;
  motion?: FigureMotion;
}

export function lesson(
  id: string,
  spec: { visuals?: (Figure | null)[]; sounds?: (ListenExample | null)[]; cards: CardSpec[]; exercises: Exercise[]; minutes?: number; mastery?: number },
): Lesson {
  return {
    id,
    minutes: spec.minutes ?? 10,
    titleKey: k(id, 'title'),
    objectiveKey: k(id, 'objective'),
    cartoon: {
      riveResource: `kordi_${id.replace(/\./g, '_')}`,
      durationSec: 90,
      sceneKeys: scenes(id),
      ...(spec.visuals ? { visuals: spec.visuals } : {}),
      ...(spec.sounds ? { sounds: spec.sounds } : {}),
    },
    cards: spec.cards.map((c, i): Card => ({ titleKey: k(id, `c${i + 1}t`), bodyKey: k(id, `c${i + 1}b`), ...c })),
    exercises: spec.exercises,
    mastery: spec.mastery ?? 0.8,
  };
}

/** Pregunta de opción múltiple. `options` son sufijos de clave del texto, o textos literales con '='. */
export const quiz = (lessonId: string, key: string, options: string[], correctIndex: number, extra: { hint?: boolean; staff?: ScoreEvent[]; example?: ListenExample; skills?: Exercise['skills'] } = {}): Exercise => ({
  id: `${lessonId}-${key}`,
  kind: extra.example ? 'ear' : 'quiz',
  needsBass: false,
  skills: extra.skills ?? (extra.example ? ['ear'] : ['theory']),
  promptKey: k(lessonId, key),
  options: options.map((o) => (o.startsWith('=') ? o : k(lessonId, o))),
  correctIndex,
  ...(extra.hint ? { hintKey: k(lessonId, `${key}h`) } : {}),
  ...(extra.staff ? { staff: extra.staff } : {}),
  ...(extra.example ? { example: extra.example } : {}),
});

/** Con el bajo y a tempo, sobre una partitura con corcheas y silencios (se dibuja en tablatura). */
export const playScore = (lessonId: string, key: string, score: ScoreEvent[], bpm = 60, skills: Exercise['skills'] = ['rhythm', 'technique'], steps = STEPS): Exercise => ({
  id: `${lessonId}-${key}`,
  kind: 'playAlong',
  needsBass: true,
  skills,
  promptKey: k(lessonId, key),
  notes: notesOf(score),
  bpm,
  tempoSteps: steps,
  score,
});

/** Con el bajo y sin tempo: la app espera cada nota. Sin notas iguales seguidas. */
export const playFree = (lessonId: string, key: string, notes: { string: S; fret: number }[], skills: Exercise['skills'] = ['fretboard']): Exercise => ({
  id: `${lessonId}-${key}`,
  kind: 'playAlong',
  needsBass: true,
  skills,
  promptKey: k(lessonId, key),
  notes,
  bpm: null,
});

/** Diapasón virtual: tocar donde se ilumina, en orden. */
export const tap = (lessonId: string, key: string, sequence: { string: S; fret: number }[], frets = 12): Exercise => ({
  id: `${lessonId}-${key}`,
  kind: 'fretboardTap',
  needsBass: false,
  skills: ['fretboard'],
  promptKey: k(lessonId, key),
  sequence,
  frets,
});

/** Marcar con los dedos i–m sobre el clic (sin bajo). */
export const tapRhythm = (lessonId: string, key: string, bpm: number, beats: number): Exercise => ({
  id: `${lessonId}-${key}`,
  kind: 'tapRhythm',
  needsBass: false,
  skills: ['rhythm'],
  promptKey: k(lessonId, key),
  bpm,
  beats,
  pads: ['i', 'm'],
});

/** Sostener el pulso: el clic se apaga y el alumno sigue solo. */
export const tempo = (lessonId: string, key: string, bpm: number, beats: number, audibleBeats: number): Exercise => ({
  id: `${lessonId}-${key}`,
  kind: 'tempoTrainer',
  needsBass: false,
  skills: ['rhythm'],
  promptKey: k(lessonId, key),
  bpm,
  beats,
  audibleBeats,
});

// ───────────── 2.1 · Corcheas y silencios ─────────────

/** Groove del módulo 2.1 (original): Am – F – C – G, corcheas, negras y un silencio de corchea por compás. */
export const GROOVE_21: ScoreEvent[] = [
  n('A', 0, 0.5), n('A', 0, 0.5), rest(0.5), n('A', 0, 0.5), n('A', 0), n('A', 3),
  n('E', 1, 0.5), n('E', 1, 0.5), rest(0.5), n('E', 1, 0.5), n('E', 1), n('E', 3),
  n('A', 3, 0.5), n('A', 3, 0.5), rest(0.5), n('A', 3, 0.5), n('A', 3), n('E', 3),
  n('E', 3), rest(1), n('E', 3, 0.5), n('E', 3, 0.5), n('A', 0),
];

const l211 = lesson('2.1.1', {
  visuals: [null, 'right-hand', null, null],
  sounds: [null, listen([...quarters('E', 0, 4), ...eighths('E', 0, 8)], 70), null, null],
  cards: [
    { listen: listen([...quarters('E', 0, 4), ...eighths('E', 0, 8)], 70) },
    { listen: listen([...eighths('A', 0, 8)], 66, { noteNames: false }) },
    { figure: 'right-hand', motion: imMotion(eighths('E', 0, 8), 70) },
  ],
  exercises: [
    quiz('2.1.1', 'q1', ['=8', '=4', '=16'], 0, { hint: true }),
    quiz('2.1.1', 'q2', ['o2a', 'o2b', 'o2c'], 1, { example: listen(eighths('A', 0, 8), 70) }),
    tapRhythm('2.1.1', 'tap', 140, 16),
    playScore('2.1.1', 'play', [...eighths('E', 0, 8), ...eighths('A', 0, 8), ...eighths('E', 0, 8), n('A', 0, 4)]),
  ],
});

const l212 = lesson('2.1.2', {
  visuals: [null, 'right-hand', null, null],
  sounds: [null, listen([...eighths('E', 0, 4), ...eighths('A', 0, 4)], 66), null, null],
  cards: [
    { listen: listen([...eighths('E', 0, 4), ...eighths('A', 0, 4), ...eighths('E', 0, 4), ...eighths('A', 0, 4)], 66) },
    { figure: 'right-hand', motion: imMotion([...eighths('E', 0, 4), ...eighths('A', 0, 4)], 66) },
    { listen: listen([...eighths('A', 3, 8), ...eighths('E', 3, 8), ...eighths('A', 0, 8), ...eighths('E', 1, 8)], 72) },
  ],
  exercises: [
    quiz('2.1.2', 'q1', ['o1a', 'o1b', 'o1c'], 0, { hint: true, skills: ['technique'] }),
    playScore('2.1.2', 'play1', [
      ...eighths('E', 0, 4), ...eighths('A', 0, 4),
      ...eighths('E', 0, 4), ...eighths('A', 0, 4),
      ...eighths('A', 0, 4), ...eighths('D', 0, 4),
      n('E', 0, 4),
    ]),
    playScore('2.1.2', 'play2', [...eighths('A', 3, 8), ...eighths('E', 3, 8), ...eighths('A', 0, 8), ...eighths('E', 1, 8)], 60, ['rhythm', 'fretboard']),
  ],
});

const l213 = lesson('2.1.3', {
  visuals: [null, null, 'left-hand', null],
  sounds: [null, listen([n('E', 0), rest(), n('E', 0), rest()], 70), null, null],
  cards: [
    { listen: listen([n('E', 0), rest(), n('E', 0), rest(), n('A', 0), rest(), n('A', 0), rest()], 70) },
    { listen: listen([n('A', 0), n('A', 0), rest(), n('A', 0), n('E', 3), rest(), n('E', 3), rest()], 70) },
    {
      figure: 'left-hand',
      // Pisa Do (traste 3 de La), suena un pulso y afloja sin soltar la cuerda: silencio.
      motion: { bpm: 66, steps: [{ beats: 1, note: { string: 'A', fret: 3 }, finger: 3, mark: 'ok' }, { beats: 1, finger: 3 }, { beats: 1, note: { string: 'A', fret: 3 }, finger: 3, mark: 'ok' }, { beats: 1, finger: 3 }] },
    },
  ],
  exercises: [
    quiz('2.1.3', 'q1', ['o1a', 'o1b', 'o1c'], 0, { hint: true }),
    quiz('2.1.3', 'q2', ['o2a', 'o2b', 'o2c'], 1, { example: listen([n('E', 0), rest(), n('E', 0), rest()], 70) }),
    playScore('2.1.3', 'play', [
      n('E', 0), rest(), n('E', 0), rest(),
      n('A', 0), rest(), n('A', 0), rest(),
      n('E', 0), n('E', 0), rest(), n('E', 0),
      n('A', 0), rest(), n('A', 0, 2),
    ], 70),
  ],
});

const OFFBEATS: ScoreEvent[] = [rest(0.5), n('E', 0, 0.5), rest(0.5), n('E', 0, 0.5), rest(0.5), n('E', 0, 0.5), rest(0.5), n('E', 0, 0.5)];

const l214 = lesson('2.1.4', {
  visuals: [null, null, null, null],
  sounds: [null, listen(OFFBEATS, 66), null, null],
  cards: [
    { listen: listen(OFFBEATS, 66) },
    { listen: listen([n('E', 0), rest(0.5), n('E', 0, 0.5), n('E', 0), rest(0.5), n('E', 0, 0.5)], 66) },
    { listen: listen([n('A', 0), rest(0.5), n('A', 0, 0.5), rest(0.5), n('A', 0, 0.5), n('A', 0), n('E', 3, 0.5), n('E', 3, 0.5), rest(0.5), n('E', 3, 0.5), n('E', 3, 2)], 66) },
  ],
  exercises: [
    quiz('2.1.4', 'q1', ['o1a', 'o1b', 'o1c'], 1, { hint: true }),
    quiz('2.1.4', 'q2', ['o2a', 'o2b', 'o2c'], 0, { example: listen(OFFBEATS, 66) }),
    playScore('2.1.4', 'play', [
      n('E', 0), rest(0.5), n('E', 0, 0.5), n('E', 0), rest(0.5), n('E', 0, 0.5),
      n('A', 0), rest(0.5), n('A', 0, 0.5), n('A', 0), rest(0.5), n('A', 0, 0.5),
      ...OFFBEATS,
      n('E', 0, 4),
    ], 60),
  ],
});

const l215 = lesson('2.1.5', {
  minutes: 12,
  visuals: [null, null, null, null],
  sounds: [null, listen(GROOVE_21, 72), null, null],
  cards: [{ listen: listen(GROOVE_21, 72) }, { listen: listen(GROOVE_21, 56) }],
  exercises: [
    quiz('2.1.5', 'q1', ['o1a', 'o1b', 'o1c'], 0, { hint: true, skills: ['rhythm'] }),
    tempo('2.1.5', 'tempo', 72, 16, 8),
    playScore('2.1.5', 'play', GROOVE_21, 60, ['rhythm', 'technique'], [60, 70, 80, 90]),
  ],
});

// ───────────── 2.2 · Notas en las cuerdas Mi y La ─────────────

const E_NATURALS = [0, 1, 3, 5, 7, 8, 10, 12];
const A_NATURALS = [0, 2, 3, 5, 7, 8, 10, 12];
const on = (s: S, frets: number[]) => frets.map((fret) => ({ string: s, fret }));

const l221 = lesson('2.2.1', {
  visuals: [null, 'naturals-6', null, 'naturals-6'],
  sounds: [null, listen(on('E', E_NATURALS).map((x) => n(x.string, x.fret)), 72, { noteNames: true }), null, null],
  cards: [
    { figure: 'naturals-6' },
    { listen: listen(on('E', E_NATURALS).map((x) => n(x.string, x.fret)), 72, { noteNames: true, click: false }) },
    { listen: { events: [n('E', 0, 2), n('E', 12, 2)], bpm: 66, show: 'tab' } },
  ],
  exercises: [
    quiz('2.2.1', 'q1', ['oA', 'oG', 'oB'], 0, { hint: true, skills: ['fretboard'] }),
    quiz('2.2.1', 'q2', ['o2a', 'o2b', 'o2c'], 1, { hint: true }),
    tap('2.2.1', 'tap', on('E', [1, 3, 5, 7, 8, 10])),
    playFree('2.2.1', 'play', on('E', E_NATURALS)),
  ],
});

const l222 = lesson('2.2.2', {
  visuals: [null, 'naturals-5', null, 'naturals-5'],
  sounds: [null, listen(on('A', A_NATURALS).map((x) => n(x.string, x.fret)), 72, { noteNames: true }), null, null],
  cards: [
    { figure: 'naturals-5' },
    { listen: listen(on('A', A_NATURALS).map((x) => n(x.string, x.fret)), 72, { noteNames: true, click: false }) },
    { listen: listen([n('E', 0), n('E', 1), n('E', 3), n('A', 0), n('A', 2), n('A', 3), n('A', 5), n('A', 7)], 72, { noteNames: true, click: false }) },
  ],
  exercises: [
    quiz('2.2.2', 'q1', ['oC', 'oD', 'oB'], 0, { hint: true, skills: ['fretboard'] }),
    quiz('2.2.2', 'q2', ['oD', 'oE', 'oF'], 1, { skills: ['fretboard'] }),
    tap('2.2.2', 'tap', on('A', [2, 3, 5, 7, 8, 10])),
    playFree('2.2.2', 'play', on('A', A_NATURALS)),
  ],
});

const l223 = lesson('2.2.3', {
  visuals: [null, 'naturals-6', null, null],
  sounds: [null, { events: [n('E', 1), n('E', 2), n('E', 3, 2)], bpm: 66, show: 'tab' }, null, null],
  cards: [
    { listen: { events: [n('E', 1), n('E', 2), n('E', 3, 2)], bpm: 66, show: 'tab' } },
    { listen: { events: [n('A', 0), n('A', 1), n('A', 2), n('A', 3)], bpm: 66, show: 'tab' } },
    { figure: 'naturals-6' },
  ],
  exercises: [
    quiz('2.2.3', 'q1', ['=F♯ / G♭', '=G', '=F'], 0, { hint: true, skills: ['fretboard'] }),
    quiz('2.2.3', 'q2', ['o2a', 'o2b', 'o2c'], 0, { hint: true }),
    quiz('2.2.3', 'q3', ['o3a', 'o3b', 'o3c'], 2),
    tap('2.2.3', 'tap', [{ string: 'E', fret: 2 }, { string: 'E', fret: 4 }, { string: 'E', fret: 6 }, { string: 'A', fret: 1 }, { string: 'A', fret: 4 }]),
    playScore('2.2.3', 'play', [0, 1, 2, 3, 4, 5, 6, 7].map((f) => n('E', f)), 60, ['fretboard', 'technique']),
  ],
});

const SAME: ScoreEvent[] = [n('E', 5, 2), n('A', 0, 2), n('E', 7, 2), n('A', 2, 2), n('E', 8, 2), n('A', 3, 2), n('E', 10, 2), n('A', 5, 2)];

const l224 = lesson('2.2.4', {
  visuals: [null, 'fret5', null, null],
  sounds: [null, { events: [n('E', 5, 2), n('A', 0, 2)], bpm: 66, show: 'tab' }, null, null],
  cards: [
    {
      figure: 'fret5',
      motion: { bpm: 60, steps: [{ beats: 1, note: { string: 'E', fret: 5 } }, { beats: 1, note: { string: 'A', fret: 0 } }, { beats: 1, note: { string: 'A', fret: 5 } }, { beats: 1, note: { string: 'D', fret: 0 } }] },
    },
    { listen: { events: [n('E', 8, 2), n('A', 3, 2)], bpm: 66, show: 'tab' } },
    { listen: { events: [n('A', 3), n('E', 3), n('A', 5), n('A', 3), n('E', 3, 2), n('A', 3, 2)], bpm: 72, show: 'tab' } },
  ],
  exercises: [
    quiz('2.2.4', 'q1', ['o1a', 'o1b', 'o1c'], 0, { hint: true, skills: ['fretboard'] }),
    quiz('2.2.4', 'q2', ['o2a', 'o2b', 'o2c'], 1, { skills: ['fretboard', 'theory'] }),
    quiz('2.2.4', 'q3', ['o3a', 'o3b'], 0, { example: { events: [n('E', 5, 2), n('A', 0, 2)], bpm: 66 } }),
    tap('2.2.4', 'tap', [{ string: 'E', fret: 8 }, { string: 'A', fret: 3 }, { string: 'E', fret: 10 }, { string: 'A', fret: 5 }]),
    playScore('2.2.4', 'play', SAME, 66, ['fretboard', 'technique']),
  ],
});

/** Raíces de C – G – Am – F en las cuerdas Mi y La, cerca del traste 3. */
const ROOTS_22: ScoreEvent[] = [n('A', 3, 4), n('E', 3, 4), n('A', 0, 4), n('E', 1, 4)];

const l225 = lesson('2.2.5', {
  minutes: 12,
  visuals: [null, 'naturals-6', 'naturals-5', null],
  sounds: [null, null, null, { events: ROOTS_22, bpm: 72, show: 'tab' }],
  cards: [
    { figure: 'naturals-6' },
    { listen: { events: ROOTS_22, bpm: 72, show: 'tab' } },
    { listen: listen([...eighths('A', 3, 8), ...eighths('E', 3, 8), ...eighths('A', 0, 8), ...eighths('E', 1, 8)], 72) },
  ],
  exercises: [
    quiz('2.2.5', 'q1', ['oG', 'oA', 'oF'], 0, { skills: ['fretboard'] }),
    quiz('2.2.5', 'q2', ['oB', 'oC', 'oD'], 2, { skills: ['fretboard'] }),
    tap('2.2.5', 'tap', [
      { string: 'E', fret: 3 }, { string: 'A', fret: 5 }, { string: 'A', fret: 2 }, { string: 'E', fret: 1 },
      { string: 'A', fret: 3 }, { string: 'A', fret: 7 }, { string: 'E', fret: 5 }, { string: 'E', fret: 10 },
    ]),
    playScore('2.2.5', 'play1', ROOTS_22, 72, ['fretboard', 'rhythm'], [72, 84, 96]),
    playScore('2.2.5', 'play2', [...eighths('A', 3, 8), ...eighths('E', 3, 8), ...eighths('A', 0, 8), ...eighths('E', 1, 8)], 60, ['fretboard', 'rhythm']),
  ],
});

export const BASS_LEVEL2_LESSONS: Record<string, Lesson> = Object.fromEntries(
  [l211, l212, l213, l214, l215, l221, l222, l223, l224, l225].map((l) => [l.id, l]),
);

/** Para las pruebas: trastes de las notas naturales de las cuerdas Mi y La. */
export const NATURALS = { E: E_NATURALS, A: A_NATURALS };
