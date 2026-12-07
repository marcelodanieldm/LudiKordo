import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BASS_LEVEL2_LESSONS, GROOVE_21, NATURALS } from '../src/content/bass/level2';
import { BASS_LEVELS } from '../src/content/curriculum';
import { midiAt } from '../src/music/notes';
import { isRest, scoreBarsComplete, totalBeats } from '../src/music/staff';
import type { ScoreEvent } from '../src/content/types';

const L = BASS_LEVEL2_LESSONS;
const NATURAL_PCS = [0, 2, 4, 5, 7, 9, 11];
const pc = (s: 'E' | 'A' | 'D' | 'G', f: number) => midiAt(s, f) % 12;

test('nivel 2 del bajo: los módulos escritos tienen todas sus lecciones', () => {
  const level = BASS_LEVELS.find((l) => l.id === 2)!;
  for (const id of ['2.1', '2.2']) {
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
