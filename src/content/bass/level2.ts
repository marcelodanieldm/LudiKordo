/**
 * Bajo, nivel 2 · Ritmo y groove (semanas 7–16).
 * 2.1 corcheas y silencios · 2.2 notas en las cuerdas Mi y La ·
 * 2.3 raíz, quinta y octava · 2.4 apagado y articulación · 2.5 tocar con batería.
 * El módulo 2.6 (pentagrama) está en ../lessons26.ts.
 *
 * Todo es material original. Textos en `content.l21x…l25x` (mismo formato que el nivel 1).
 */
import type { Beats, Card, Exercise, Figure, FigureMotion, HandFinger, Lesson, ListenExample, MotionStep, ScoreEvent } from '../types';
import type { Checkpoint } from '../checkpoints';
import type { DrumStyle } from '../../music/drums';
import { midiAt, midiToFreq } from '../../music/notes';
import { exampleBacking } from '../../music/jam';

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
    quiz('2.1.1', 'q2', ['o2a', 'o2b', 'o2c'], 1, { example: listen(eighths('A', 0, 8), 70, { show: undefined }) }),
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
    quiz('2.1.3', 'q2', ['o2a', 'o2b', 'o2c'], 1, { example: listen([n('E', 0), rest(), n('E', 0), rest()], 70, { show: undefined }) }),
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
    quiz('2.1.4', 'q2', ['o2a', 'o2b', 'o2c'], 0, { example: listen(OFFBEATS, 66, { show: undefined }) }),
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

// ───────────── 2.3 · Raíz, quinta y octava ─────────────

/** Ejemplo con acordes de fondo (teclado suave) debajo de la línea de bajo. */
/** `show: null` no dibuja nada (preguntas de oído: el dibujo daría la respuesta). */
export function withChords(events: ScoreEvent[], chords: string[], bpm = 72, show: ListenExample['show'] | null = 'tab'): ListenExample {
  const backing = exampleBacking(chords, 4);
  if (!backing) throw new Error(`Acordes desconocidos: ${chords.join(' ')}`);
  return { events, bpm, ...(show ? { show } : {}), strum: { ...backing, tone: 'keys', level: 0.35 } };
}

/** Raíz, quinta y octava de cada acorde, en la posición del traste 3 (cuerdas Mi y La). */
export const SHAPES = {
  C: { root: n('A', 3), fifth: n('D', 5), octave: n('G', 5), fifthBelow: n('E', 3) },
  G: { root: n('E', 3), fifth: n('A', 5), octave: n('D', 5) },
  Am: { root: n('A', 0), fifth: n('D', 2), octave: n('G', 2) },
  F: { root: n('E', 1), fifth: n('A', 3), octave: n('D', 3) },
} as const;

const at = (e: ScoreEvent, beats: Beats): ScoreEvent => ({ ...e, beats });

/** Raíz y quinta en blancas, un compás por acorde. */
const TWO_FEEL = (['C', 'G', 'Am', 'F'] as const).flatMap((c) => [at(SHAPES[c].root, 2), at(SHAPES[c].fifth, 2)]);
/** Raíz-quinta-octava-quinta en negras. */
const R585 = (['C', 'G', 'Am', 'F'] as const).flatMap((c) => [SHAPES[c].root, SHAPES[c].fifth, SHAPES[c].octave, SHAPES[c].fifth]);
/** Octavas en corcheas, un compás por acorde. */
const OCTAVES = (['G', 'C', 'Am', 'F'] as const).flatMap((c) => Array.from({ length: 4 }, () => [at(SHAPES[c].root, 0.5), at(SHAPES[c].octave, 0.5)]).flat());

/** Línea del módulo 2.3 (original): C – Am – F – G con raíz, quinta y octava. */
export const LINE_23: ScoreEvent[] = [
  n('A', 3), n('A', 3, 0.5), n('A', 3, 0.5), n('D', 5), n('G', 5),
  n('A', 0), n('A', 0, 0.5), n('A', 0, 0.5), n('D', 2), n('G', 2),
  n('E', 1), n('E', 1, 0.5), n('E', 1, 0.5), n('A', 3), n('D', 3),
  n('E', 3), n('A', 5), n('D', 5), n('A', 5),
];

const l231 = lesson('2.3.1', {
  visuals: [null, null, null, null],
  sounds: [null, withChords([at(SHAPES.G.root, 2), at(SHAPES.G.fifth, 2)], ['G']), null, null],
  cards: [
    { listen: withChords([at(SHAPES.G.root, 2), at(SHAPES.G.fifth, 2)], ['G'], 66) },
    { listen: { events: [at(SHAPES.G.root, 2), at(SHAPES.G.fifth, 2), at(SHAPES.C.root, 2), at(SHAPES.C.fifth, 2)], bpm: 66, show: 'tab' } },
    { listen: withChords([at(SHAPES.Am.root, 2), at(SHAPES.Am.fifth, 2), at(SHAPES.F.root, 2), at(SHAPES.F.fifth, 2)], ['Am', 'F'], 66) },
  ],
  exercises: [
    quiz('2.3.1', 'q1', ['o1a', 'o1b', 'o1c'], 0, { hint: true, skills: ['theory', 'fretboard'] }),
    quiz('2.3.1', 'q2', ['oD', 'oC', 'oB'], 0, { hint: true }),
    tap('2.3.1', 'tap', [{ string: 'E', fret: 3 }, { string: 'A', fret: 5 }, { string: 'A', fret: 3 }, { string: 'D', fret: 5 }, { string: 'E', fret: 5 }, { string: 'A', fret: 7 }]),
    playFree('2.3.1', 'play', [{ string: 'E', fret: 3 }, { string: 'A', fret: 5 }, { string: 'A', fret: 3 }, { string: 'D', fret: 5 }, { string: 'A', fret: 0 }, { string: 'D', fret: 2 }], ['fretboard', 'theory']),
  ],
});

const l232 = lesson('2.3.2', {
  visuals: [null, null, null, null],
  sounds: [null, withChords(TWO_FEEL, ['C', 'G', 'Am', 'F']), null, null],
  cards: [
    { listen: withChords(TWO_FEEL, ['C', 'G', 'Am', 'F'], 72) },
    { listen: withChords((['C', 'G', 'Am', 'F'] as const).flatMap((c) => [SHAPES[c].root, SHAPES[c].root, SHAPES[c].fifth, SHAPES[c].root]), ['C', 'G', 'Am', 'F'], 72) },
  ],
  exercises: [
    quiz('2.3.2', 'q1', ['o1a', 'o1b', 'o1c'], 0, { hint: true }),
    quiz('2.3.2', 'q2', ['o2a', 'o2b'], 1, { example: withChords([at(SHAPES.C.root, 2), at(SHAPES.C.fifth, 2)], ['C'], 66, null) }),
    playScore('2.3.2', 'play1', TWO_FEEL, 72, ['theory', 'fretboard'], [72, 84, 96]),
    playScore('2.3.2', 'play2', (['C', 'G', 'Am', 'F'] as const).flatMap((c) => [SHAPES[c].root, SHAPES[c].root, SHAPES[c].fifth, SHAPES[c].root]), 72, ['theory', 'rhythm'], [72, 84, 96]),
  ],
});

const l233 = lesson('2.3.3', {
  visuals: [null, null, null, null],
  sounds: [null, { events: [at(SHAPES.G.root, 2), at(SHAPES.G.octave, 2)], bpm: 66, show: 'tab' }, null, null],
  cards: [
    { listen: { events: [at(SHAPES.G.root, 2), at(SHAPES.G.octave, 2), at(SHAPES.C.root, 2), at(SHAPES.C.octave, 2)], bpm: 66, show: 'tab' } },
    { listen: withChords(OCTAVES, ['G', 'C', 'Am', 'F'], 72, 'staff') },
    { listen: withChords([SHAPES.C.root, SHAPES.C.root, SHAPES.C.root, SHAPES.C.octave, SHAPES.G.root, SHAPES.G.root, SHAPES.G.root, SHAPES.G.octave], ['C', 'G'], 72) },
  ],
  exercises: [
    quiz('2.3.3', 'q1', ['o1a', 'o1b', 'o1c'], 1, { hint: true, skills: ['theory', 'fretboard'] }),
    quiz('2.3.3', 'q2', ['o2a', 'o2b', 'o2c'], 0, { example: { events: [at(SHAPES.G.root, 2), at(SHAPES.G.octave, 2)], bpm: 66 } }),
    tap('2.3.3', 'tap', [{ string: 'E', fret: 3 }, { string: 'D', fret: 5 }, { string: 'A', fret: 3 }, { string: 'G', fret: 5 }, { string: 'E', fret: 5 }, { string: 'D', fret: 7 }]),
    playScore('2.3.3', 'play', OCTAVES, 60, ['technique', 'fretboard']),
  ],
});

const l234 = lesson('2.3.4', {
  visuals: [null, null, null, null],
  sounds: [null, withChords([SHAPES.C.root, SHAPES.C.fifth, SHAPES.C.octave, SHAPES.C.fifth], ['C']), null, null],
  cards: [
    { listen: withChords([SHAPES.C.root, SHAPES.C.fifth, SHAPES.C.octave, SHAPES.C.fifth, SHAPES.G.root, SHAPES.G.fifth, SHAPES.G.octave, SHAPES.G.fifth], ['C', 'G'], 72) },
    { listen: withChords([at(SHAPES.C.root, 2), at(SHAPES.C.fifthBelow, 2), SHAPES.C.root, SHAPES.C.fifthBelow, at(SHAPES.C.root, 2)], ['C', 'C'], 72) },
    { listen: withChords(R585, ['C', 'G', 'Am', 'F'], 72) },
  ],
  exercises: [
    quiz('2.3.4', 'q1', ['o1a', 'o1b', 'o1c'], 0, { hint: true, skills: ['fretboard', 'theory'] }),
    quiz('2.3.4', 'q2', ['o2a', 'o2b', 'o2c'], 0),
    playScore('2.3.4', 'play1', R585, 60, ['theory', 'fretboard']),
    playScore('2.3.4', 'play2', [at(SHAPES.C.root, 2), at(SHAPES.C.fifthBelow, 2), SHAPES.C.root, SHAPES.C.fifthBelow, at(SHAPES.C.root, 2), at(SHAPES.G.root, 2), at(SHAPES.G.fifth, 2), at(SHAPES.C.root, 4)], 66, ['theory', 'fretboard']),
  ],
});

const l235 = lesson('2.3.5', {
  minutes: 12,
  visuals: [null, null, null, null],
  sounds: [null, withChords(LINE_23, ['C', 'Am', 'F', 'G']), null, null],
  cards: [{ listen: withChords(LINE_23, ['C', 'Am', 'F', 'G'], 76, 'staff') }, { listen: withChords(LINE_23, ['C', 'Am', 'F', 'G'], 58, 'staff') }],
  exercises: [
    quiz('2.3.5', 'q1', ['o1a', 'o1b', 'o1c'], 0, { hint: true }),
    quiz('2.3.5', 'q2', ['o2a', 'o2b', 'o2c'], 2),
    playScore('2.3.5', 'play', LINE_23, 66, ['theory', 'rhythm', 'fretboard'], [66, 76, 86, 96]),
  ],
});

// ───────────── 2.4 · Apagado y articulación ─────────────

/** Nota corta: media nota y medio silencio. */
const short = (s: S, fret: number): ScoreEvent[] => [n(s, fret, 0.5), rest(0.5)];
const shorts = (s: S, fret: number, times: number) => Array.from({ length: times }, () => short(s, fret)).flat();

/** Groove del módulo 2.4 (original): La menor – Fa – Sol con notas cortas y notas largas. */
export const GROOVE_24: ScoreEvent[] = [
  ...short('A', 0), ...short('A', 0), n('A', 0, 0.5), n('A', 0, 0.5), n('D', 2),
  n('G', 2, 2), n('D', 2, 0.5), rest(0.5), n('A', 0),
  ...short('E', 1), ...short('E', 1), n('E', 1, 0.5), n('E', 1, 0.5), n('A', 3),
  n('E', 3, 2), ...short('A', 5), n('E', 3),
];

const l241 = lesson('2.4.1', {
  visuals: [null, 'left-hand', null, null],
  sounds: [null, listen([...quarters('A', 3, 4), ...shorts('A', 3, 4)], 66), null, null],
  cards: [
    { listen: listen([...quarters('A', 3, 4), ...shorts('A', 3, 4)], 66) },
    {
      figure: 'left-hand',
      motion: { bpm: 66, steps: [0, 1, 2, 3].flatMap(() => [{ beats: 0.5 as Beats, note: { string: 'A' as S, fret: 3 }, finger: 3 as HandFinger, mark: 'ok' as const }, { beats: 0.5 as Beats, finger: 3 as HandFinger }]) },
    },
    { listen: listen([...shorts('A', 3, 2), n('A', 3, 2), ...shorts('E', 3, 2), n('E', 3, 2)], 66) },
  ],
  exercises: [
    quiz('2.4.1', 'q1', ['o1a', 'o1b', 'o1c'], 0, { hint: true, skills: ['technique'] }),
    quiz('2.4.1', 'q2', ['o2a', 'o2b'], 1, { example: listen(shorts('A', 3, 4), 66, { show: undefined }) }),
    playScore('2.4.1', 'play', [...shorts('A', 3, 4), ...shorts('E', 3, 4), ...shorts('A', 5, 4), n('A', 3, 4)], 66, ['technique', 'rhythm'], [66, 76, 86]),
  ],
});

const l242 = lesson('2.4.2', {
  visuals: [null, 'right-hand', null, null],
  sounds: [null, listen([n('E', 0, 4), ...shorts('E', 0, 4)], 66), null, null],
  cards: [
    { listen: listen([n('E', 0, 4), ...shorts('E', 0, 4)], 66) },
    { figure: 'right-hand', motion: imMotion(quarters('A', 0, 4), 66) },
    { listen: listen([...shorts('E', 0, 4), ...shorts('A', 0, 4)], 66) },
  ],
  exercises: [
    quiz('2.4.2', 'q1', ['o1a', 'o1b', 'o1c'], 0, { hint: true, skills: ['technique'] }),
    quiz('2.4.2', 'q2', ['o2a', 'o2b', 'o2c'], 1, { skills: ['technique'] }),
    playScore('2.4.2', 'play', [...shorts('E', 0, 4), ...shorts('A', 0, 4), n('E', 0), rest(), n('A', 0), rest(), n('E', 0, 4)], 66, ['technique', 'rhythm'], [66, 76, 86]),
  ],
});

/** Largas y cortas en la misma línea: C – G – Am – F. */
const MIXED_24: ScoreEvent[] = [
  n('A', 3), ...short('A', 3), n('A', 3, 2),
  n('E', 3), ...short('E', 3), n('E', 3, 2),
  ...shorts('A', 0, 2), n('A', 0, 2),
  n('E', 1), ...short('E', 1), n('E', 1, 2),
];

const l243 = lesson('2.4.3', {
  visuals: [null, null, null, null],
  sounds: [null, withChords(MIXED_24, ['C', 'G', 'Am', 'F'], 70, 'staff'), null, null],
  cards: [
    { listen: withChords(MIXED_24, ['C', 'G', 'Am', 'F'], 70, 'staff') },
    { listen: listen([n('A', 3, 2), n('A', 3, 2), ...shorts('A', 3, 4)], 66) },
  ],
  exercises: [
    quiz('2.4.3', 'q1', ['o1a', 'o1b', 'o1c'], 0, { hint: true }),
    quiz('2.4.3', 'q2', ['o2a', 'o2b'], 0, { example: listen([n('A', 3, 2), n('A', 3, 2)], 66, { show: undefined }) }),
    playScore('2.4.3', 'play', MIXED_24, 66, ['technique', 'rhythm']),
  ],
});

const l244 = lesson('2.4.4', {
  minutes: 12,
  visuals: [null, null, null, null],
  sounds: [null, withChords(GROOVE_24, ['Am', 'Am', 'F', 'G'], 76, 'staff'), null, null],
  cards: [{ listen: withChords(GROOVE_24, ['Am', 'Am', 'F', 'G'], 76, 'staff') }, { listen: withChords(GROOVE_24, ['Am', 'Am', 'F', 'G'], 58, 'staff') }],
  exercises: [
    quiz('2.4.4', 'q1', ['o1a', 'o1b'], 0, { example: listen(shorts('E', 1, 4), 72, { show: undefined }) }),
    quiz('2.4.4', 'q2', ['o2a', 'o2b'], 1, { example: listen([n('E', 1, 2), n('E', 1, 2)], 72, { show: undefined }) }),
    playScore('2.4.4', 'play', GROOVE_24, 66, ['technique', 'rhythm'], [66, 76, 86, 96]),
  ],
});

// ───────────── 2.5 · Tocar con batería ─────────────

/** Con el bajo, a tempo y con batería en lugar del clic. */
export const playDrums = (lessonId: string, key: string, score: ScoreEvent[], style: DrumStyle, bpm = 70, skills: Exercise['skills'] = ['rhythm', 'technique'], steps = [bpm, bpm + 10, bpm + 20]): Exercise => ({
  id: `${lessonId}-${key}`,
  kind: 'playAlong',
  needsBass: true,
  skills,
  promptKey: k(lessonId, key),
  notes: notesOf(score),
  bpm,
  tempoSteps: steps,
  score,
  drums: style,
});

/** Ejemplo con batería (y acordes, si se pasan). Sin dibujo si `show` es null. */
export function withDrums(events: ScoreEvent[], style: DrumStyle, bpm = 76, chords?: string[], show: ListenExample['show'] | null = 'staff'): ListenExample {
  const base: ListenExample = chords ? withChords(events, chords, bpm, show) : { events, bpm, ...(show ? { show } : {}) };
  return { ...base, drums: style };
}

/** Solo batería: dos compases de silencio para el bajo (preguntas de oído). */
const DRUMS_ONLY: ScoreEvent[] = [rest(4), rest(4)];

/** Bajo con el bombo del rock: el 1, la «y» del 2 y el 3. */
const kickLock = (s: S, fret: number): ScoreEvent[] => [n(s, fret), rest(0.5), n(s, fret, 0.5), n(s, fret, 2)];
export const KICK_LINE: ScoreEvent[] = [...kickLock('E', 0), ...kickLock('E', 0), ...kickLock('A', 0), ...kickLock('A', 2)];

/** Raíz en el 1 y el 3, espacio para la caja en el 2 y el 4. */
const space = (s: S, fret: number): ScoreEvent[] => [n(s, fret), rest(), n(s, fret), rest()];
export const SNARE_SPACE: ScoreEvent[] = [...space('A', 3), ...space('E', 3), ...space('A', 0), ...space('E', 1)];

const ROOT_EIGHTHS: ScoreEvent[] = [...eighths('A', 3, 8), ...eighths('E', 3, 8), ...eighths('A', 0, 8), ...eighths('E', 1, 8)];

const l251 = lesson('2.5.1', {
  visuals: [null, null, null, null],
  sounds: [withDrums(DRUMS_ONLY, 'rock', 76, undefined, null), withDrums(KICK_LINE, 'rock', 76), null, null],
  cards: [
    { listen: withDrums(DRUMS_ONLY, 'rock', 76, undefined, null) },
    { listen: withDrums(KICK_LINE, 'rock', 76) },
    { listen: withDrums([...quarters('E', 0, 4), ...kickLock('E', 0)], 'rock', 76) },
  ],
  exercises: [
    quiz('2.5.1', 'q1', ['o1a', 'o1b', 'o1c'], 0, { hint: true, skills: ['rhythm'] }),
    quiz('2.5.1', 'q2', ['o2a', 'o2b', 'o2c'], 1, { example: withDrums(DRUMS_ONLY, 'rock', 76, undefined, null), skills: ['ear', 'rhythm'] }),
    playDrums('2.5.1', 'play', KICK_LINE, 'rock', 70),
  ],
});

const l252 = lesson('2.5.2', {
  visuals: [null, null, null, null],
  sounds: [null, withDrums(SNARE_SPACE, 'pop', 80, ['C', 'G', 'Am', 'F']), null, null],
  cards: [
    { listen: withDrums(SNARE_SPACE, 'pop', 80, ['C', 'G', 'Am', 'F']) },
    { listen: withDrums(TWO_FEEL, 'ballad', 72, ['C', 'G', 'Am', 'F']) },
  ],
  exercises: [
    quiz('2.5.2', 'q1', ['o1a', 'o1b', 'o1c'], 1, { hint: true, skills: ['rhythm'] }),
    playDrums('2.5.2', 'play1', SNARE_SPACE, 'pop', 76),
    playDrums('2.5.2', 'play2', TWO_FEEL, 'ballad', 70, ['rhythm', 'theory']),
  ],
});

const l253 = lesson('2.5.3', {
  visuals: [null, null, null, null],
  sounds: [null, withDrums(ROOT_EIGHTHS, 'rock', 84, ['C', 'G', 'Am', 'F']), null, null],
  cards: [
    { listen: withDrums(ROOT_EIGHTHS, 'rock', 84, ['C', 'G', 'Am', 'F']) },
    { listen: withDrums(OCTAVES, 'pop', 84, ['G', 'C', 'Am', 'F']) },
  ],
  exercises: [
    quiz('2.5.3', 'q1', ['o1a', 'o1b', 'o1c'], 0, { hint: true, skills: ['rhythm'] }),
    playDrums('2.5.3', 'play1', ROOT_EIGHTHS, 'rock', 70, ['rhythm', 'technique'], [70, 80, 90, 100]),
    playDrums('2.5.3', 'play2', OCTAVES, 'pop', 66, ['rhythm', 'technique'], [66, 76, 86]),
  ],
});

const l254 = lesson('2.5.4', {
  visuals: [null, null, null, null],
  sounds: [null, withDrums(GROOVE_24, 'soul', 80, ['Am', 'Am', 'F', 'G']), null, null],
  cards: [
    { listen: withDrums(GROOVE_24, 'soul', 80, ['Am', 'Am', 'F', 'G']) },
    { listen: withDrums(GROOVE_24, 'soul', 64, ['Am', 'Am', 'F', 'G']) },
  ],
  exercises: [
    quiz('2.5.4', 'q1', ['o1a', 'o1b', 'o1c'], 0, { hint: true, skills: ['rhythm'] }),
    quiz('2.5.4', 'q2', ['o2a', 'o2b', 'o2c'], 2, { skills: ['rhythm'] }),
    playDrums('2.5.4', 'play', GROOVE_24, 'soul', 66, ['rhythm', 'technique'], [66, 76, 86]),
  ],
});

const l255 = lesson('2.5.5', {
  minutes: 12,
  visuals: [null, null, null, null],
  sounds: [null, withDrums(LINE_23, 'rock', 80, ['C', 'Am', 'F', 'G']), null, null],
  cards: [
    { listen: withDrums(LINE_23, 'rock', 80, ['C', 'Am', 'F', 'G']) },
    { listen: withDrums(GROOVE_21, 'pop', 80, ['Am', 'F', 'C', 'G']) },
  ],
  exercises: [
    quiz('2.5.5', 'q1', ['o1a', 'o1b', 'o1c'], 0, { hint: true, skills: ['rhythm'] }),
    playDrums('2.5.5', 'play1', LINE_23, 'rock', 70, ['rhythm', 'theory', 'fretboard'], [70, 80, 90, 100]),
    playDrums('2.5.5', 'play2', GROOVE_21, 'pop', 70, ['rhythm', 'technique'], [70, 80, 90, 100]),
  ],
});

// ───────────── Checkpoint 2 · Groove con batería sin cortes ─────────────

const cpk = (key: string) => `content.cp2.${key}`;

export const BASS_CP2: Checkpoint = {
  level: 2,
  titleKey: 'content.checkpoint.2',
  introKey: cpk('intro'),
  mastery: 0.8,
  parts: [
    {
      id: 'cp2-eighths',
      kind: 'ear',
      needsBass: false,
      skills: ['ear', 'rhythm'],
      promptKey: cpk('eighths'),
      options: [cpk('o1a'), cpk('o1b'), cpk('o1c')],
      correctIndex: 2,
      example: { events: [n('A', 0), rest(0.5), n('A', 0, 0.5), rest(0.5), n('A', 0, 0.5), n('A', 0)], bpm: 72, click: true },
    },
    {
      id: 'cp2-note',
      kind: 'quiz',
      needsBass: false,
      skills: ['fretboard'],
      promptKey: cpk('note'),
      options: ['=D', '=C', '=E'],
      correctIndex: 0,
    },
    {
      id: 'cp2-fifth',
      kind: 'quiz',
      needsBass: false,
      skills: ['theory'],
      promptKey: cpk('fifth'),
      options: ['=E', '=D', '=C'],
      correctIndex: 0,
    },
    {
      id: 'cp2-find',
      kind: 'fretboardTap',
      needsBass: false,
      skills: ['fretboard'],
      promptKey: cpk('find'),
      sequence: [{ string: 'A', fret: 3 }, { string: 'E', fret: 3 }, { string: 'A', fret: 5 }, { string: 'E', fret: 1 }, { string: 'A', fret: 7 }, { string: 'E', fret: 8 }],
      frets: 12,
    },
    { id: 'cp2-groove', kind: 'playAlong', needsBass: true, skills: ['rhythm', 'technique'], promptKey: cpk('groove'), notes: notesOf(GROOVE_21), bpm: 76, score: GROOVE_21 },
    { id: 'cp2-drums', kind: 'playAlong', needsBass: true, skills: ['rhythm', 'theory', 'fretboard'], promptKey: cpk('drums'), notes: notesOf(LINE_23), bpm: 76, score: LINE_23, drums: 'rock' },
  ],
};

export const BASS_LEVEL2_LESSONS: Record<string, Lesson> = Object.fromEntries(
  [l211, l212, l213, l214, l215, l221, l222, l223, l224, l225, l231, l232, l233, l234, l235, l241, l242, l243, l244, l251, l252, l253, l254, l255].map((l) => [l.id, l]),
);

/** Para las pruebas: trastes de las notas naturales de las cuerdas Mi y La. */
export const NATURALS = { E: E_NATURALS, A: A_NATURALS };
