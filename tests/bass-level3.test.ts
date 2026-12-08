import { test } from 'node:test';
import assert from 'node:assert/strict';
import { A_MAJOR, BASS_LEVEL3_LESSONS, C_MAJOR, G_MAJOR, LINE_31, LINE_31_CHORDS, MAJOR_STEPS, SEQUENCE_31, UP_DOWN } from '../src/content/bass/level3';
import { BASS_LEVELS } from '../src/content/curriculum';
import { midiAt, type StringId } from '../src/music/notes';
import { isRest, scoreBarsComplete, totalBeats } from '../src/music/staff';
import type { ScoreEvent } from '../src/content/types';

const L = BASS_LEVEL3_LESSONS;
type P = { string: StringId; fret: number };
const midi = (p: P) => midiAt(p.string, p.fret);
const pcsOf = (scale: P[]) => new Set(scale.map((p) => midi(p) % 12));
const ROOT: Record<string, number> = { C: 0, F: 5, G: 7, Am: 9 };

test('nivel 3 del bajo: el módulo 3.1 tiene todas sus lecciones', () => {
  const mod = BASS_LEVELS.find((l) => l.id === 3)!.modules.find((m) => m.id === '3.1')!;
  for (let i = 1; i <= mod.lessonCount; i++) assert.ok(L[`3.1.${i}`], `3.1.${i}`);
});

test('3.1: la forma da la escala mayor (T T S T T T S) en Do, Sol y La', () => {
  for (const [scale, tonic] of [[C_MAJOR, 0], [G_MAJOR, 7], [A_MAJOR, 9]] as const) {
    assert.equal(midi(scale[0]) % 12, tonic);
    const steps = scale.slice(1).map((p, i) => midi(p) - midi(scale[i]));
    assert.deepEqual(steps, MAJOR_STEPS);
    // Un dedo por traste: la forma ocupa 4 trastes seguidos.
    const frets = scale.map((p) => p.fret);
    assert.equal(Math.max(...frets) - Math.min(...frets), 3);
  }
});

test('3.1: cada nota está en la tonalidad de su lección', () => {
  const C = pcsOf(C_MAJOR);
  const GA = new Set([...pcsOf(G_MAJOR), ...pcsOf(A_MAJOR)]);
  for (const id of ['3.1.1', '3.1.2', '3.1.3', '3.1.4', '3.1.5']) {
    const allowed = id === '3.1.3' ? GA : C;
    const events: P[] = [];
    for (const c of L[id].cards) if (c.listen) events.push(...c.listen.events.filter((e): e is ScoreEvent & P => !isRest(e)));
    for (const ex of L[id].exercises) {
      if (ex.kind === 'playAlong') events.push(...(ex.notes as P[]));
      if (ex.kind === 'fretboardTap') events.push(...(ex.sequence as P[]));
    }
    assert.ok(events.length > 0, id);
    for (const p of events) assert.ok(allowed.has(midi(p) % 12), `${id}: ${p.string}${p.fret}`);
  }
});

test('3.1: compases completos, corcheas a 80 bpm o menos y sin notas repetidas cuando la app espera', () => {
  for (const lesson of Object.values(L)) {
    for (const c of lesson.cards) if (c.listen) assert.ok(scoreBarsComplete(c.listen.events), `${lesson.id}: ${c.titleKey}`);
    for (const ex of lesson.exercises) {
      if (ex.kind !== 'playAlong') continue;
      if (ex.score) {
        assert.ok(scoreBarsComplete(ex.score), ex.id);
        if (ex.score.some((e) => e.beats === 0.5)) assert.ok(Math.max(ex.bpm ?? 0, ...(ex.tempoSteps ?? [])) <= 80, ex.id);
      }
      if (ex.bpm === null) ex.notes.forEach((p, i) => i > 0 && assert.notDeepEqual(p, ex.notes[i - 1], `${ex.id}: nota repetida`));
    }
  }
  assert.equal(totalBeats(UP_DOWN(C_MAJOR)), 16);
  assert.equal(totalBeats(SEQUENCE_31), 16);
});

test('3.1.5: 8 compases con la raíz del acorde en el tiempo 1', () => {
  assert.equal(totalBeats(LINE_31), 32);
  let beat = 0;
  for (const e of LINE_31) {
    if (beat % 4 === 0 && !isRest(e)) assert.equal(midi(e) % 12, ROOT[LINE_31_CHORDS[beat / 4]], `compás ${beat / 4 + 1}`);
    beat += e.beats;
  }
});
