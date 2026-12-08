/**
 * Modelo de contenido. Las lecciones son datos: los textos se guardan como
 * claves que cada idioma resuelve (src/i18n/locales/*.json, sección "content").
 */
import type { StringId } from '../music/notes';
import type { Tone } from '../music/timbre';
import type { Stroke } from '../music/strum';
import type { Fx } from '../music/fx';
import type { HandPosture } from '../music/handPosition';
import type { DrumStyle } from '../music/drums';

export type Skill = 'technique' | 'rhythm' | 'fretboard' | 'theory' | 'ear';

/** Los 10 tipos de ejercicio del documento de producto. */
export type ExerciseKind =
  | 'quiz'
  | 'tapRhythm'
  | 'fretboardTap'
  | 'tabReading'
  | 'ear'
  | 'followHand'
  | 'playAlong'
  | 'tempoTrainer'
  | 'recordYourself'
  | 'strum'
  | 'bend'
  | 'vibrato'
  | 'improvise';

interface BaseExercise {
  id: string;
  kind: ExerciseKind;
  skills: Skill[];
  /** Si necesita el instrumento en la mano (el nombre viene del bajo; vale para la guitarra). */
  needsBass: boolean;
  /** Clave del enunciado. */
  promptKey: string;
}

export interface QuizExercise extends BaseExercise {
  kind: 'quiz' | 'ear';
  needsBass: false;
  /** Claves de las opciones, o textos literales si empiezan con '='. */
  options: string[];
  correctIndex: number;
  /** Para ejercicios de oído: tonos a reproducir antes de responder (Hz). */
  tones?: number[];
  /** Timbre de cada tono (guitarra: limpio, crunch, pastilla del mástil…). Por defecto, el del instrumento. */
  timbres?: Tone[];
  /** Pentagrama que se muestra con el enunciado (por ejemplo, «¿qué nota es?»). */
  staff?: ScoreEvent[];
  /** Ejemplo para escuchar antes de responder (oído: «¿qué efecto suena?», «¿mayor o menor?»). */
  example?: ListenExample;
  hintKey?: string;
}

export interface TapRhythmExercise extends BaseExercise {
  kind: 'tapRhythm';
  needsBass: false;
  bpm: number;
  beats: number;
  /** Etiquetas de los botones a alternar, por ejemplo ['i', 'm']. */
  pads: string[];
}

export interface FretboardTapExercise extends BaseExercise {
  kind: 'fretboardTap';
  needsBass: false;
  /** Secuencia de notas a tocar en el diapasón virtual. */
  sequence: { string: StringId; fret: number }[];
  frets: number;
}

export interface PlayAlongExercise extends BaseExercise {
  kind: 'playAlong';
  needsBass: true;
  /**
   * Notas objetivo en orden. `beats` (4 redonda, 2 blanca, 1 negra; por defecto 1)
   * permite tocar figuras de distinta duración; entonces se muestra como tablatura.
   */
  notes: { string: StringId; fret: number; beats?: 1 | 2 | 4 }[];
  /** null = sin tempo (por ejemplo, para afinar o tocar una cuerda cuando se ilumina). */
  bpm: number | null;
  toleranceCents?: number;
  /** Tempos que se desbloquean al dominar el ejercicio. */
  tempoSteps?: number[];
  /** Si las notas con duración se muestran en tablatura (por defecto) o en pentagrama. */
  notation?: ScoreNotation;
  /**
   * Partitura completa, con corcheas y silencios (canciones). Si está, manda sobre
   * `notes` para el tiempo y el dibujo; `notes` tiene que ser sus notas sin silencios.
   */
  score?: ScoreEvent[];
  /** Pulsos por compás para el dibujo: 3 en 3/4 y 6/8 (criolla). Por defecto, 4. */
  beatsPerBar?: 3 | 4;
  /** Batería en lugar del clic (bajo 2.5): la cuenta previa sigue con clics. Solo con tempo. */
  drums?: DrumStyle;
}

/** Nota de tablatura: cuerda, traste (0 = al aire) y duración en pulsos (4 redonda, 2 blanca, 1 negra). */
export interface TabNote {
  string: StringId;
  fret: number;
  beats: 1 | 2 | 4;
}

/** Cómo se escribe una lectura: tablatura (por defecto) o pentagrama en clave de fa. */
export type ScoreNotation = 'tab' | 'staff';

/** Duración en pulsos de 4/4: corchea, negra, blanca, redonda. */
export type Beats = 0.5 | 1 | 2 | 4;

/** Un evento de partitura: una nota (cuerda y traste) o un silencio. */
export type ScoreEvent =
  | {
      string: StringId;
      fret: number;
      beats: Beats;
      tone?: Tone;
      /** Bend de ½ (1) o 1 tono (2): en el ejemplo la nota sube; en la tablatura se marca ↗. */
      bend?: 1 | 2;
      /** Vibrato al final de la nota: en el ejemplo oscila (más si es 'wide'); en la tablatura se marca ~. */
      vibrato?: boolean | 'wide';
    }
  | { rest: true; beats: Beats };

/** Ejemplo sonoro de una tarjeta: la app lo toca con un tono sintetizado. */
export interface ListenExample {
  events: ScoreEvent[];
  bpm: number;
  /** Qué se dibuja junto al botón «Escuchar». Por defecto, nada. */
  show?: ScoreNotation;
  /** Nombre de cada nota debajo del pentagrama (para las primeras lecturas). */
  noteNames?: boolean;
  /** Clic de metrónomo durante el ejemplo. */
  click?: boolean;
  /** Pulsos por compás para el dibujo: 3 en 3/4 y 6/8 (criolla). Por defecto, 4. */
  beatsPerBar?: 3 | 4;
  /** Timbre del ejemplo (guitarra: limpio, crunch, pastilla…). Por defecto, el del instrumento. */
  tone?: Tone;
  /**
   * Rasgueo de acordes: notas MIDI de cada compás (de grave a agudo) y patrón de
   * púa. Si está, suena esto en lugar de `events` (que puede quedar vacío).
   */
  strum?: {
    chords: number[][];
    pattern: Stroke[];
    /** Timbre de los acordes cuando suenan debajo de una melodía (pista de acompañamiento). */
    tone?: Tone;
    /** Volumen de los acordes (1 = normal); más bajo para que la melodía se oiga encima. */
    level?: number;
  };
  /**
   * Efectos sobre el ejemplo (nivel 4): delay, reverb, chorus. Se arman con
   * copias de las notas (src/music/fx.ts). Si hay `strum` y `events`, el efecto
   * va solo sobre la melodía, como un pedal en la guitarra solista.
   */
  fx?: Fx;
  /** Batería de fondo (bajo 2.5: tocar con batería). Suena durante todos los compases. */
  drums?: DrumStyle;
}

export interface TabReadingExercise extends BaseExercise {
  kind: 'tabReading';
  needsBass: false;
  notation?: ScoreNotation;
  /** Compases de 4/4 completos: la duración de cada compás suma 4. */
  notes: TabNote[];
  /** Trastes que muestra el diapasón donde se responde. */
  frets: number;
}

export interface TempoTrainerExercise extends BaseExercise {
  kind: 'tempoTrainer';
  needsBass: false;
  bpm: number;
  /** Pulsos a marcar, después de 4 de cuenta. */
  beats: number;
  /** Cuántos de esos pulsos tienen clic; después, el alumno sigue solo. */
  audibleBeats: number;
}

/**
 * Rasgueo con metrónomo (guitarra): se puntúa cuándo cae cada golpe de púa,
 * escuchando ataques sin altura (la app todavía no reconoce acordes). Las notas
 * de cada acorde se revisan aparte, de a una, con un `playAlong`.
 */
export interface StrumExercise extends BaseExercise {
  kind: 'strum';
  needsBass: true;
  bpm: number;
  /** 8 casillas por compás: 'D' abajo, 'U' arriba, '-' sin tocar. */
  pattern: Stroke[];
  /** Nombre del acorde de cada compás (se muestra tal cual: Em, G5…). */
  chords: string[];
  tempoSteps?: number[];
}

/**
 * Bend (guitarra): se toca la nota de partida y se empuja la cuerda hasta la de
 * llegada; la app sigue la altura y cuenta los intentos que llegan y se sostienen.
 */
export interface BendExercise extends BaseExercise {
  kind: 'bend';
  needsBass: true;
  string: StringId;
  fret: number;
  semitones: 1 | 2;
  /** Además, soltar y volver a la nota de partida. */
  release?: boolean;
  /** Intentos logrados que hacen falta. */
  reps: number;
}

/**
 * Vibrato (guitarra): se sostiene la nota con vibrato; la app mide ancho,
 * velocidad y regularidad en ventanas de 1 s.
 */
export interface VibratoExercise extends BaseExercise {
  kind: 'vibrato';
  needsBass: true;
  string: StringId;
  fret: number;
  /** Ancho mínimo hacia cada lado, en cents. */
  minDepthCents: number;
  /** Cuánto se mide. */
  seconds: number;
}

/**
 * Improvisar sobre una pista de acompañamiento (guitarra, nivel 4): la app toca
 * los acordes y escucha. Puntúa cuántas notas caen en la escala, que se toquen
 * suficientes y, si hay `targets`, si en cada cambio de acorde se llega a una
 * nota del acorde. Nunca hay una única respuesta correcta.
 */
export interface ImproviseExercise extends BaseExercise {
  kind: 'improvise';
  needsBass: true;
  /** La pista: un rasgueo (`strum`) de una vuelta; se repite `loops` veces. */
  backing: ListenExample;
  loops: number;
  /** Clases de altura de la escala (0 = Do … 11 = Si). */
  scale: number[];
  /** Notas que hace falta tocar como mínimo para el puntaje completo. */
  minNotes: number;
  /** Por compás de la vuelta: notas del acorde (clases de altura) a las que llegar al empezar el compás. */
  targets?: number[][];
}

/** Tipos todavía no implementados en el código base; se muestran como «próximamente». */
export interface PendingExercise extends BaseExercise {
  kind: 'followHand' | 'recordYourself';
}

export type Exercise =
  | QuizExercise
  | TapRhythmExercise
  | FretboardTapExercise
  | PlayAlongExercise
  | TabReadingExercise
  | TempoTrainerExercise
  | StrumExercise
  | BendExercise
  | VibratoExercise
  | ImproviseExercise
  | PendingExercise;

export type Figure =
  | 'bass-parts'
  | 'strings'
  | 'tuner'
  | 'fret5'
  | 'right-hand'
  | 'fretboard-1234'
  | 'left-hand'
  | 'bass-clef'
  // Guitarra criolla (también en GuitarFigures.tsx)
  | 'nylon-parts'
  | 'nylon-posture'
  | 'pima-hand'
  // Guitarra eléctrica (src/components/GuitarFigures.tsx)
  | 'guitar-parts'
  | 'guitar-strings'
  | 'pickup-selector'
  | 'guitar-knobs'
  | 'amp-panel'
  | 'amp-clean'
  | 'amp-crunch'
  | 'cable-amp'
  | 'guitar-tuner'
  | 'posture'
  | 'pick-grip'
  | 'pick-down'
  | 'pick-alternate'
  | 'string-crossing'
  | 'fret-hand'
  | 'mute-fret-hand'
  | 'mute-pick-hand'
  | 'chord-diagram-how'
  | 'chord-em'
  | 'chord-e'
  | 'chord-am'
  | 'chord-a'
  | 'chord-c'
  | 'chord-g'
  | 'chord-d'
  | 'chord-dm'
  | 'chord-e7'
  | 'chord-a7'
  | 'chord-d7'
  | 'chord-g7'
  | 'chord-em7'
  | 'chord-am7'
  | 'chord-fmaj7'
  | 'chord-f-half'
  | 'chord-bm-half'
  | 'barre-f7'
  | 'barre-fsm'
  | 'barre-gm'
  | 'barre-bbm'
  | 'barre-bm7'
  | 'barre-csm'
  | 'chord-b7'
  | 'chord-c7'
  | 'chord-cmaj7'
  | 'chord-dm7'
  | 'chord-gmaj7'
  | 'chord-bm7b5'
  | 'barre-gm7'
  | 'barre-bbmaj7'
  | 'chord-em7b5'
  | 'chord-a7b9'
  | 'chord-c69'
  | 'chord-dm6'
  | 'chord-g13'
  | 'chord-gsdim7'
  | 'chord-c-e'
  | 'chord-g-b'
  | 'chord-d-fs'
  | 'power-6'
  | 'power-5'
  | 'penta-box'
  | 'palm-mute'
  | 'hammer-on'
  | 'pull-off'
  | 'slide'
  | 'bend'
  | 'vibrato'
  | 'barre-f'
  | 'barre-fm'
  | 'barre-g'
  | 'barre-am'
  | 'barre-bb'
  | 'barre-c'
  | 'barre-cm'
  | 'barre-dm'
  | 'barre-c8'
  | 'barre-only'
  | 'penta-box-2'
  | 'penta-box-3'
  | 'penta-box-4'
  | 'penta-box-5'
  | 'scale-major'
  | 'scale-minor'
  | 'mode-dorian'
  | 'mode-mixo'
  | 'mode-phryg'
  | 'triad-d'
  | 'triad-dm'
  | 'dstop-12'
  | 'dstop-23'
  | 'tapping'
  | 'fx-chain'
  | 'fx-drive'
  | 'fx-delay'
  | 'octave'
  | 'naturals-6'
  | 'naturals-5';

export interface Card {
  titleKey: string;
  bodyKey: string;
  figure?: Figure;
  /** Ejemplo sonoro con botón «Escuchar». */
  listen?: ListenExample;
  /** El dibujo se anima paso a paso, con el sonido de cada movimiento. */
  motion?: FigureMotion;
  /** «Tus manos en la guitarra»: dedos de colores, pulgar, pasos y sonido (reemplaza a la figura). */
  hands?: HandsSpec;
}

/** Tarjeta de manos: un acorde o la araña en el diapasón, o la guía de postura de una mano. */
export type HandsSpec = { kind: 'chord' | 'spider'; posture: HandPosture } | { kind: 'guide'; hand: 'left' | 'right' };

/** Dedo que se mueve en un paso: i/m de la mano que pulsa, 1–4 de la que pisa. */
export type HandFinger = 'i' | 'm' | 1 | 2 | 3 | 4;

/** Un paso del movimiento de un dibujo: qué se mueve y qué suena. */
export interface MotionStep {
  beats: Beats;
  /** Nota que suena en este paso (sin nota: solo se mueve). */
  note?: { string: StringId; fret: number };
  finger?: HandFinger;
  /** Dónde apoya el pulgar de la mano que pulsa. */
  thumb?: 'pickup' | 'E';
  /** Dónde pisa el dedo (dibujo de colocación): bien, encima del traste o en el medio. */
  mark?: 'ok' | 'onFret' | 'middle';
  /** Suena apagada (dedo mal colocado). */
  muted?: boolean;
}

export interface FigureMotion {
  bpm: number;
  steps: MotionStep[];
}

export interface Lesson {
  id: string; // '1.3.1'
  minutes: number;
  titleKey: string;
  objectiveKey: string;
  cartoon: {
    /** Nombre del recurso Rive en android/app/src/main/res/raw. */
    riveResource?: string;
    /** Duración objetivo de la animación completa (guía para el animador). */
    durationSec: number;
    /** Subtítulos por escena, en orden. */
    sceneKeys: string[];
    /**
     * Mientras no hay .riv: ilustración animada de cada escena (misma longitud
     * que `sceneKeys`; null = solo Kordi en el escenario).
     */
    visuals?: (Figure | null)[];
    /** Sonido que acompaña cada escena (se toca al empezarla); null = ninguno. */
    sounds?: (ListenExample | null)[];
  };
  cards: Card[];
  exercises: Exercise[];
  /** Precisión que da las 3 estrellas. */
  mastery: number;
}

export interface Module {
  id: string; // '1.3'
  titleKey: string;
  lessonCount: number;
  starExerciseKey: string;
  /** Objetivo del módulo en una frase, visible en la ruta. */
  goalKey: string;
}

export interface Level {
  id: number; // 1..5
  titleKey: string;
  weeks: [number, number];
  checkpointKey: string;
  modules: Module[];
}

/** `popular`: música popular latinoamericana (zamba, chacarera, tango, vals), en la criolla. */
export type Genre = 'reggae' | 'bossa' | 'soul' | 'blues' | 'rock' | 'pop' | 'ballad' | 'funk' | 'jazz' | 'gospel' | 'popular';

/** Canción del cancionero: una línea de bajo original para tocar sobre su cifrado. */
export interface Song {
  id: string;
  titleKey: string;
  descriptionKey: string;
  genre: Genre;
  /** Nivel de la ruta al que corresponde. */
  level: 1 | 2 | 3 | 4 | 5;
  /** Módulos que hay que terminar para desbloquearla. */
  requires: string[];
  /** Tonalidad, en cifrado americano («E», «Am»). */
  key: string;
  bpm: number;
  tempoSteps: number[];
  /** Un acorde por compás, en cifrado americano. */
  chords: string[];
  /** Línea de bajo completa: compases de 4/4. */
  line: ScoreEvent[];
  notation: ScoreNotation;
  skills: Skill[];
  /**
   * Guitarra: rasgueo de la pista que acompaña el ejemplo (los acordes salen del
   * cifrado). Sin esto, el ejemplo es solo la línea.
   */
  strum?: Stroke[];
  /** Timbre de la línea en el ejemplo (guitarra). */
  tone?: Tone;
  /** Pulsos por compás: 3 en zamba, chacarera y vals (criolla). Por defecto, 4. */
  beatsPerBar?: 3 | 4;
  /** Estilo de la banda si no es el de su género (por ejemplo, zamba o chacarera dentro de «popular»). */
  style?: DrumStyle;
}
