import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BASS_CP2, BASS_LEVEL2_LESSONS, GROOVE_21, GROOVE_24, KICK_LINE, LINE_23, NATURALS, SHAPES } from '../src/content/bass/level2';
import { DRUM_STYLES } from '../src/music/drums';
import { exampleSchedule } from '../src/music/examples';
import { LISTEN_COUNT_IN } from '../src/music/listen';
import { BASS_LEVELS } from '../src/content/curriculum';
import { midiAt } from '../src/music/notes';
import { isRest, scoreBarsComplete, totalBeats } from '../src/music/staff';
import type { ScoreEvent } from '../src/content/types';

const L = BASS_LEVEL2_LESSONS;
const NATURAL_PCS = [0, 2, 4, 5, 7, 9, 11];
const pc = (s: 'E' | 'A' | 'D' | 'G', f: number) => midiAt(s, f) % 12;
const n4 = (s: 'E' | 'A' | 'D' | 'G', fret: number): ScoreEvent => ({ string: s, fret, beats: 4 });

test('nivel 2 del bajo: los módulos escritos tienen todas sus lecciones', () => {
  const level = BASS_LEVELS.find((l) => l.id === 2)!;
  for (const id of ['2.1', '2.2', '2.3', '2.4', '2.5']) {
    const mod = level.modules.find((m) => m.id === id)!;
    for (let i = 1; i <= mod.lessonCount; i++) assert.ok(L[`${id}.${i}`], `${id}.${i}`);
  }
});

test('2.1: corcheas y silencios en compases completos, y el groove de 4 compases', () => {
  const scores: ScoreEvent[][] = [];
  for (const id of ['2.1.1', '2.1.2', '2.1.3', '2.1.4', '2.1.5']) {
    for (const c of L[id].cards) if (c.listen) scores.push(c.listen.events);
    for (const e of L[id].exercises) if (e.kind === 'playAlong' && e.score) scores.push(e.score);
  }
  for (const s of scores) assert.ok(scoreBarsComplete(s), JSON.stringify(s).slice(0, 80));
  assert.equal(totalBeats(GROOVE_21), 16);
  // Un silencio de corchea por compás en el groove.
  for (let bar = 0, beats = 0, rests = 0, i = 0; i < GROOVE_21.length; i++) {
    const e = GROOVE_21[i];
    if (isRest(e) && e.beats === 0.5) rests++;
    beats += e.beats;
    if (beats % 4 === 0) {
      assert.ok(rests >= 1 || bar === 3, `compás ${bar + 1} sin silencio de corchea`);
      bar++;
      rests = 0;
    }
  }
  // 2.1.4: las notas del ejemplo de contratiempo caen en la «y».
  const off = L['2.1.4'].cards[0].listen!.events;
  let at = 0;
  for (const e of off) {
    if (!isRest(e)) assert.equal(at % 1, 0.5);
    at += e.beats;
  }
  // Las notas de cada ejercicio con partitura son las de la partitura, sin silencios.
  for (const lesson of Object.values(L)) {
    for (const e of lesson.exercises) {
      if (e.kind !== 'playAlong' || !e.score) continue;
      assert.deepEqual(e.notes, e.score.filter((x) => !isRest(x)).map((x) => ({ string: (x as { string: string }).string, fret: (x as { fret: number }).fret })), e.id);
    }
  }
});

test('2.2: notas naturales, sostenidos y la misma nota en dos cuerdas', () => {
  for (const f of NATURALS.E) assert.ok(NATURAL_PCS.includes(pc('E', f)), `Mi ${f}`);
  for (const f of NATURALS.A) assert.ok(NATURAL_PCS.includes(pc('A', f)), `La ${f}`);
  // Entre el aire y el 12 están todas las naturales, sin repetir salvo la octava.
  assert.equal(new Set(NATURALS.E.map((f) => pc('E', f))).size, 7);
  assert.equal(new Set(NATURALS.A.map((f) => pc('A', f))).size, 7);
  // 2.2.1: traste 5 de Mi = La; 2.2.2: traste 3 de La = Do y traste 7 = Mi.
  assert.equal(pc('E', 5), 9);
  assert.equal(pc('A', 3), 0);
  assert.equal(pc('A', 7), 4);
  // 2.2.3: lo que se toca en el diapasón son sostenidos (no naturales).
  const sharps = L['2.2.3'].exercises.find((e) => e.kind === 'fretboardTap');
  assert.ok(sharps && sharps.kind === 'fretboardTap');
  for (const x of sharps.sequence) assert.ok(!NATURAL_PCS.includes(pc(x.string as 'E' | 'A', x.fret)), `${x.string} ${x.fret}`);
  // 2.2.4: cada par suena igual (Mi traste n + 5 = La traste n).
  const play = L['2.2.4'].exercises.find((e) => e.id === '2.2.4-play');
  if (!play || play.kind !== 'playAlong') throw new Error('2.2.4-play');
  const pairs: { string: Parameters<typeof midiAt>[0]; fret: number }[] = play.notes;
  for (let i = 0; i < pairs.length; i += 2) {
    const a = pairs[i];
    const b = pairs[i + 1];
    assert.equal(midiAt(a.string, a.fret), midiAt(b.string, b.fret), `${a.string}${a.fret} = ${b.string}${b.fret}`);
  }
  // 2.2.5: raíces de C – G – Am – F.
  const roots = L['2.2.5'].exercises.find((e) => e.id === '2.2.5-play1');
  assert.ok(roots && roots.kind === 'playAlong');
  assert.deepEqual(roots.notes.map((x) => midiAt(x.string, x.fret) % 12), [0, 7, 9, 5]);
});

test('nivel 2: los ejercicios sin tempo no repiten la misma nota seguida', () => {
  for (const lesson of Object.values(L)) {
    for (const e of lesson.exercises) {
      if (e.kind !== 'playAlong' || e.bpm !== null) continue;
      e.notes.forEach((x, i) => i > 0 && assert.notDeepEqual(x, e.notes[i - 1], e.id));
    }
  }
});

const midiOf = (e: ScoreEvent) => (isRest(e) ? -1 : midiAt(e.string as 'E' | 'A' | 'D' | 'G', e.fret));
/** Nota que suena en el primer pulso de cada compás. */
function downbeats(score: ScoreEvent[]): number[] {
  const out: number[] = [];
  let at = 0;
  for (const e of score) {
    if (at % 4 === 0) out.push(midiOf(e) % 12);
    at += e.beats;
  }
  return out;
}

test('2.3: quinta, octava y quinta de abajo de cada acorde; la raíz cae en el 1', () => {
  const roots: Record<string, number> = { C: 0, G: 7, Am: 9, F: 5 };
  for (const [name, sh] of Object.entries(SHAPES)) {
    const r = midiOf(sh.root);
    assert.equal(r % 12, roots[name], `${name}: raíz`);
    assert.equal(midiOf(sh.fifth), r + 7, `${name}: quinta`);
    assert.equal(midiOf(sh.octave), r + 12, `${name}: octava`);
    if ('fifthBelow' in sh) assert.equal(midiOf(sh.fifthBelow), r - 5, `${name}: quinta de abajo`);
  }
  assert.ok(scoreBarsComplete(LINE_23));
  assert.deepEqual(downbeats(LINE_23), [0, 9, 5, 7]);
  // Todas las notas de la línea son raíz, quinta u octava del acorde de su compás.
  const chordPcs = [[0, 7], [9, 4], [5, 0], [7, 2]];
  let at = 0;
  for (const e of LINE_23) {
    const bar = Math.floor(at / 4);
    assert.ok(chordPcs[bar].includes(midiOf(e) % 12), `compás ${bar + 1}`);
    at += e.beats;
  }
});

test('2.4: notas cortas = corchea + silencio, y el groove cae en raíces', () => {
  assert.ok(scoreBarsComplete(GROOVE_24));
  assert.deepEqual(downbeats(GROOVE_24), [9, 9, 5, 7]);
  for (const id of ['2.4.1', '2.4.2', '2.4.3', '2.4.4']) {
    for (const c of L[id].cards) if (c.listen) assert.ok(scoreBarsComplete(c.listen.events), `${id}: ${c.titleKey}`);
    for (const e of L[id].exercises) {
      if (e.kind === 'playAlong' && e.score) assert.ok(scoreBarsComplete(e.score), e.id);
      // Las preguntas de oído no muestran la partitura (sería la respuesta).
      if (e.kind === 'ear') assert.ok(!e.example?.show, e.id);
    }
  }
  // Cada silencio de corchea de 2.4.1 viene justo después de una corchea.
  const play = L['2.4.1'].exercises.find((e) => e.id === '2.4.1-play');
  assert.ok(play && play.kind === 'playAlong' && play.score);
  play.score.forEach((e, i) => isRest(e) && assert.ok(i > 0 && !isRest(play.score![i - 1]) && play.score![i - 1].beats === 0.5));
});

test('nivel 2: ninguna pregunta de oído muestra la partitura', () => {
  for (const lesson of Object.values(L)) for (const e of lesson.exercises) if (e.kind === 'ear') assert.ok(!e.example?.show, e.id);
});

test('2.5: el bajo cae con el bombo, los ejercicios llevan batería y los ejemplos la programan', () => {
  // Bombo del rock en pulsos: 0, 1,5 y 2 (pasos de semicorchea / 4).
  const kicks = DRUM_STYLES.rock.kick.map((st) => st / 4);
  let at = 0;
  for (const e of KICK_LINE) {
    if (!isRest(e)) assert.ok(kicks.includes(at % 4), `nota fuera del bombo en el pulso ${at % 4}`);
    at += e.beats;
  }
  assert.equal(at, 16);
  for (const id of ['2.5.1', '2.5.2', '2.5.3', '2.5.4', '2.5.5']) {
    for (const e of L[id].exercises) if (e.kind === 'playAlong') assert.ok(e.drums && e.bpm !== null && e.score && scoreBarsComplete(e.score), e.id);
    for (const c of L[id].cards) assert.ok(c.listen?.drums, `${id}: ${c.titleKey} sin batería`);
  }
  // Un ejemplo con batería y clic: los golpes empiezan después de la cuenta y cubren todos los compases.
  const ex = { ...L['2.5.1'].cards[1].listen!, click: true };
  const sched = exampleSchedule(ex);
  const beatSec = 60 / ex.bpm;
  assert.ok(sched.drums.length > 0);
  assert.ok(Math.min(...sched.drums.map((d) => d.startSec)) >= LISTEN_COUNT_IN * beatSec - 1e-9);
  assert.ok(Math.max(...sched.drums.map((d) => d.startSec)) >= (LISTEN_COUNT_IN + 12) * beatSec);
  // Sin batería, el ejemplo no programa golpes.
  assert.deepEqual(exampleSchedule({ events: [n4('E', 0)], bpm: 60 }).drums, []);
});

test('checkpoint 2: groove a tempo y línea con batería, con textos en los 3 idiomas', async () => {
  const { CHECKPOINTS } = await import('../src/content/checkpoints');
  assert.equal(CHECKPOINTS[2], BASS_CP2);
  const ids = BASS_CP2.parts.map((p) => p.id);
  assert.equal(new Set(ids).size, ids.length);
  const drums = BASS_CP2.parts.find((p) => p.id === 'cp2-drums');
  assert.ok(drums && drums.kind === 'playAlong' && drums.drums === 'rock' && drums.bpm === 76);
  const note = BASS_CP2.parts.find((p) => p.id === 'cp2-note');
  assert.ok(note && note.kind === 'quiz' && note.options[note.correctIndex] === '=D' && pc('A', 5) === 2);
  const fifth = BASS_CP2.parts.find((p) => p.id === 'cp2-fifth');
  assert.ok(fifth && fifth.kind === 'quiz' && fifth.options[fifth.correctIndex] === '=E');
});
