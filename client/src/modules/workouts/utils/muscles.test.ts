import { describe, expect, it } from 'vitest';
import type { MuscleId, WorkoutPlan } from '@nee3/shared-types';
import { exercise } from '../components/testPlan.ts';
import { exerciseRows, musclesFor, nameKey, planMuscles } from './muscles.ts';

// Intent: AETE-65 spec 7 - saved muscles win, else the starter list by a loosely matched
// name, else none.
describe('musclesFor', () => {
  it('reads the starter list for a name that has no saved muscles', () => {
    expect(musclesFor(exercise(1, 'Bench press'))).toEqual({
      main: ['chest'],
      helps: ['front-shoulders', 'triceps'],
    });
  });

  it('prefers the muscles saved on the exercise', () => {
    const saved = { main: ['triceps' as const], helps: [] };
    expect(musclesFor(exercise(1, 'Bench press', { muscles: saved }))).toEqual(saved);
  });

  it('matches a name after lowercasing, trimming, folding spaces and dropping punctuation', () => {
    const bulgarian = {
      main: ['quads', 'glutes'],
      helps: ['adductors', 'abductors'],
    };
    expect(musclesFor(exercise(1, '  bulgarian   SPLIT squat. '))).toEqual(bulgarian);
    expect(musclesFor(exercise(2, 'Pull up'))).toEqual(musclesFor(exercise(3, 'Pull-up')));
    expect(nameKey('Half-kneeling hip flexor stretch')).toBe('half kneeling hip flexor stretch');
  });

  it('has none for a name on no list', () => {
    expect(musclesFor(exercise(1, 'Zercher carry'))).toBeNull();
  });
});

// Intent: AETE-65 spec 8 - a muscle is main if any exercise in scope has it main, else
// helping, else not worked; scope is the whole plan or one routine.
describe('planMuscles', () => {
  const plan: WorkoutPlan = {
    exercises: [
      exercise(1, 'Bench press'),
      exercise(2, 'Barbell row'),
      exercise(3, 'Overhead press'),
      exercise(4, 'Leg extension'),
      exercise(5, 'Zercher carry'),
      exercise(6, 'Squat'),
    ],
    routines: [
      {
        id: 10,
        name: 'Push',
        slots: [
          { id: 1, exerciseId: 1 },
          { id: 2, exerciseId: 3 },
          { id: 3, exerciseId: 5 },
        ],
      },
      {
        id: 11,
        name: 'Pull and legs',
        slots: [
          { id: 4, exerciseId: 2 },
          { id: 5, exerciseId: 4 },
          { id: 6, exerciseId: 1 },
        ],
      },
    ],
  };
  const of = (routineId: number | null) => {
    const byId = Object.fromEntries(planMuscles(plan, routineId).map((m) => [m.id, m]));
    return (id: MuscleId) => byId[id]!;
  };

  it('makes a muscle main when any exercise in the plan works it hardest', () => {
    const whole = of(null);
    expect(whole('front-shoulders')).toMatchObject({
      state: 'main',
      mainIn: ['Overhead press'],
      helpsIn: ['Bench press'],
    });
    expect(whole('chest')).toMatchObject({ state: 'main', mainIn: ['Bench press'] });
    expect(whole('traps')).toMatchObject({
      state: 'helps',
      helpsIn: ['Overhead press', 'Barbell row'],
    });
  });

  it('leaves a muscle no exercise in scope touches not worked, and counts an exercise once', () => {
    const push = of(10);
    expect(push('quads')).toMatchObject({ state: 'rest', mainIn: [], helpsIn: [] });
    expect(push('lats').state).toBe('rest');
    expect(of(null)('chest').mainIn).toEqual(['Bench press']);
  });

  it('narrows to one routine, ignoring exercises in other routines or in none', () => {
    const legs = of(11);
    expect(legs('quads').state).toBe('main');
    expect(legs('lats').state).toBe('main');
    expect(legs('biceps').state).toBe('helps');
    expect(legs('side-shoulders').state).toBe('rest');
  });

  it('reads nothing from an exercise whose muscles are not known', () => {
    const only = planMuscles(
      { ...plan, routines: [{ id: 12, name: 'Odd', slots: [{ id: 9, exerciseId: 5 }] }] },
      null,
    );
    expect(only.every((m) => m.state === 'rest')).toBe(true);
  });
});

// Intent: AETE-65 spec 7 - an exercise with no saved or starter muscles says so.
describe('exerciseRows', () => {
  it('says muscles are not set yet when there are none', () => {
    expect(exerciseRows(null)).toEqual([
      { label: 'Muscles', state: 'rest', ids: [], empty: 'Muscles not set yet.' },
    ]);
  });
});

// Intent: AETE-65 spec 7 - an exercise with no saved or starter muscles says so.
describe('exerciseRows', () => {
  it('says muscles are not set yet when there are none', () => {
    expect(exerciseRows(null)).toEqual([
      { label: 'Muscles', state: 'rest', ids: [], empty: 'Muscles not set yet.' },
    ]);
  });
});
