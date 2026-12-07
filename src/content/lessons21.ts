/**
 * Módulo 2.1 · Corcheas y silencios (bajo).
 * Dos notas por pulso, mezclar negras y corcheas, contar y apagar los silencios,
 * notas en la «y» (contratiempo) y el Kordi Groove 2 sobre I–IV–V en La.
 * Corcheas a 80 bpm o menos: es el límite del detector para notas tan seguidas.
 * Todo es material original. Textos en `content.l211…l215`.
 */
import type { Beats, Exercise, Lesson, ListenExample, MotionStep, ScoreEvent } from './types';

const k = (lesson: string, key: string) => `content.l${lesson.replace(/\./g, '')}.${key}`;
const scenes = (id: string) => [1, 2, 3, 4].map((x) => k(id, `s${x}`));
type S = 'E' | 'A' | 'D' | 'G';

/** Nota de partitura (negra por defecto) y silencio. */
const n = (string: S, fret: number, beats: Beats = 1): ScoreEvent => ({ string, fret, beats });
const e = (string: S, fret: number): ScoreEvent => n(string, fret, 0.5);
const rest = (beats: Beats = 1): ScoreEvent => ({ rest: true, beats });
const listen = (events: ScoreEvent[], bpm = 60): ListenExample => ({ events, bpm, click: true });

/** Las notas a tocar de una partitura (sin silencios), para `playAlong.notes`. */
export const notesOf = (score: ScoreEvent[]) => score.flatMap((x) => ('rest' in x ? [] : [{ string: x.string, fret: x.fret }]));

/** Tempos: las corcheas no pasan de 80 bpm. */
export const EIGHTH_STEPS = [60, 70, 80];

const eights = (s: S, fret = 0) => Array.from({ length: 8 }, () => e(s, fret));

/** 2.1.1: corcheas en las cuerdas al aire. */
export const EIGHTHS_OPEN: ScoreEvent[] = [...eights('E'), ...eights('A'), ...eights('D'), n('E', 0, 4)];

/** 2.1.2: negra, dos corcheas, negra, dos corcheas; raíces de Mi, La y Si. */
const mixBar = (s: S, fret: number) => [n(s, fret), e(s, fret), e(s, fret), n(s, fret), e(s, fret), e(s, fret)];
export const MIX_LINE: ScoreEvent[] = [...mixBar('E', 0), ...mixBar('A', 0), e('A', 2), e('A', 2), n('A', 2), e('A', 0), e('A', 0), n('A', 0), n('E', 0, 4)];

/** 2.1.3: silencios de negra y de blanca. */
export const REST_LINE: ScoreEvent[] = [
  n('E', 0), rest(), n('E', 0), rest(),
  n('A', 0), rest(), n('A', 0), n('A', 0),
  n('A', 2), rest(), n('A', 2), rest(),
  n('E', 0, 2), rest(2),
];

/** 2.1.4: la nota cae en la «y», después de un silencio de corchea. */
const offBar = (a: [S, number], b: [S, number]) => [n(...a), rest(0.5), e(...a), n(...b), rest(0.5), e(...b)];
export const OFFBEAT_LINE: ScoreEvent[] = [...offBar(['E', 0], ['E', 0]), ...offBar(['A', 0], ['A', 0]), ...offBar(['A', 2], ['A', 0]), n('E', 0, 2), rest(2)];

/** 2.1.5: Kordi Groove 2 — un compás con corcheas, silencio de corchea y silencio de negra. */
const grooveBar = (s: S) => [e(s, 0), e(s, 0), rest(0.5), e(s, 0), n(s, 0), rest()];
/** I–IV–V en La con raíces al aire: La La Re La Mi Re La La. */
export const GROOVE_2_CHORDS: S[] = ['A', 'A', 'D', 'A', 'E', 'D', 'A'];
export const KORDI_GROOVE_2: ScoreEvent[] = [...GROOVE_2_CHORDS.flatMap(grooveBar), n('A', 0, 2), rest(2)];

/** i-m en corcheas: la mano que pulsa alterna dos veces por pulso (pulgar sobre la Mi, 1.2.2). */
const IM_EIGHTHS: MotionStep[] = Array.from({ length: 8 }, (_, i) => ({ beats: 0.5, note: { string: 'A', fret: 0 }, finger: i % 2 === 0 ? 'i' : 'm', thumb: 'E' }));
/** Nota y silencio: el índice pulsa en el 1 y el 3; en el 2 y el 4 el medio se apoya y apaga la cuerda (sin sonido). */
const PLUCK_AND_MUTE: MotionStep[] = [0, 1, 2, 3].map((i) => (i % 2 === 0 ? { beats: 1, note: { string: 'A', fret: 0 }, finger: 'i', thumb: 'E' } : { beats: 1, finger: 'm', thumb: 'E' }));

// ───────────── Constructores ─────────────

const play = (lesson: string, key: string, score: ScoreEvent[]): Exercise => ({
  id: `${lesson}-${key}`,
  kind: 'playAlong',
  needsBass: true,
  skills: ['rhythm', 'technique'],
  promptKey: k(lesson, key),
  notes: notesOf(score),
  score,
  bpm: EIGHTH_STEPS[0],
  tempoSteps: EIGHTH_STEPS,
});

const quiz = (lesson: string, key: string, correctIndex: number, extra: { hint?: boolean; options?: number; skills?: ('theory' | 'rhythm' | 'ear')[]; example?: ListenExample } = {}): Exercise => ({
  id: `${lesson}-${key}`,
  kind: extra.example ? 'ear' : 'quiz',
  needsBass: false,
  skills: extra.skills ?? (extra.example ? ['ear', 'rhythm'] : ['rhythm', 'theory']),
  promptKey: k(lesson, key),
  options: Array.from({ length: extra.options ?? 3 }, (_, i) => k(lesson, `${key}o${i + 1}`)),
  correctIndex,
  ...(extra.hint ? { hintKey: k(lesson, `${key}h`) } : {}),
  ...(extra.example ? { example: extra.example } : {}),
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

const l211 = lesson('2.1.1', 10, {
  sounds: [null, listen([n('A', 0), n('A', 0), n('A', 0), n('A', 0), ...eights('A')]), null, null],
  cards: [
    { listen: listen([n('E', 0), n('E', 0), n('E', 0), n('E', 0), ...eights('E')]) },
    { listen: listen(eights('A')) },
    { figure: 'right-hand', motion: { bpm: 60, steps: IM_EIGHTHS } },
  ],
  exercises: [quiz('2.1.1', 'q1', 1), quiz('2.1.1', 'q2', 0, { hint: true }), play('2.1.1', 'play', EIGHTHS_OPEN)],
});

const l212 = lesson('2.1.2', 12, {
  sounds: [null, null, listen(mixBar('A', 0)), null],
  cards: [{ listen: listen(mixBar('E', 0)) }, { listen: listen(MIX_LINE) }],
  exercises: [
    quiz('2.1.2', 'q1', 0, { hint: true }),
    quiz('2.1.2', 'ear', 0, { example: listen([n('A', 0), n('A', 0), e('A', 0), e('A', 0), n('A', 0)]) }),
    play('2.1.2', 'play', MIX_LINE),
  ],
});

const l213 = lesson('2.1.3', 12, {
  sounds: [null, listen([n('E', 0), rest(), n('E', 0), rest()]), null, null],
  cards: [{ listen: listen([n('E', 0), rest(), n('E', 0), rest(), n('A', 0), n('A', 0), rest(2)]) }, { figure: 'right-hand', motion: { bpm: 60, steps: PLUCK_AND_MUTE } }, { listen: listen(REST_LINE) }],
  exercises: [quiz('2.1.3', 'q1', 0), quiz('2.1.3', 'q2', 1, { hint: true }), play('2.1.3', 'play', REST_LINE)],
});

const l214 = lesson('2.1.4', 12, {
  sounds: [null, null, listen([rest(0.5), e('A', 0), rest(0.5), e('A', 0), rest(0.5), e('A', 0), rest(0.5), e('A', 0)]), null],
  cards: [{ listen: listen([rest(0.5), e('A', 0), rest(0.5), e('A', 0), rest(0.5), e('A', 0), rest(0.5), e('A', 0)]) }, { listen: listen(OFFBEAT_LINE) }],
  exercises: [
    quiz('2.1.4', 'q1', 0, { hint: true }),
    quiz('2.1.4', 'ear', 0, { example: listen([rest(0.5), e('A', 0), rest(0.5), e('A', 0), rest(0.5), e('A', 0), rest(0.5), e('A', 0)]) }),
    play('2.1.4', 'play', OFFBEAT_LINE),
  ],
});

const l215 = lesson('2.1.5', 15, {
  sounds: [null, listen(grooveBar('A'), 70), null, listen(KORDI_GROOVE_2, 70)],
  cards: [{ listen: listen([...grooveBar('A'), ...grooveBar('A')]) }, { listen: listen(KORDI_GROOVE_2, 70) }],
  exercises: [quiz('2.1.5', 'q1', 0, { skills: ['theory'] }), quiz('2.1.5', 'q2', 2, { hint: true }), play('2.1.5', 'play', KORDI_GROOVE_2)],
});

export const LESSONS_2_1: Lesson[] = [l211, l212, l213, l214, l215];
