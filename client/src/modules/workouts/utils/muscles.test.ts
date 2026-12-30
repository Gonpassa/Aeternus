import { describe, expect, it } from 'vitest';
import type { MuscleArea, WorkoutPlan } from '@nee3/shared-types';
import { exercise } from '../components/testPlan.ts';
import {
  compact,
  exerciseRows,
  expand,
  musclesFor,
  nameKey,
  planMuscles,
  planRows,
} from './muscles.ts';

// Intent: AETE-65 spec 7 - saved muscles win, else the starter list by a loosely matched
// name, else none.
describe('musclesFor', () => {
  it('reads the starter list for a name that has no saved muscles', () => {
    expect(musclesFor(exercise(1, 'Bench press'))).toEqual({
      main: ['chest-middle', 'chest-lower'],
      helps: ['chest-upper', 'front-shoulders', 'triceps'],
    });
  });

  it('prefers the muscles saved on the exercise', () => {
    const saved = { main: ['triceps' as const], helps: [] };
    expect(musclesFor(exercise(1, 'Bench press', { muscles: saved }))).toEqual(saved);
  });

  it('matches a name after lowercasing, trimming, folding spaces and dropping punctuation', () => {
    const bulgarian = {
      main: ['quads-outer', 'quads-inner', 'glutes-max'],
      helps: ['quads-rectus', 'glutes-medius', 'adductors', 'abductors'],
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
    return (id: MuscleArea) => byId[id]!;
  };

  it('makes a muscle main when any exercise in the plan works it hardest', () => {
    const whole = of(null);
    expect(whole('front-shoulders')).toMatchObject({
      state: 'main',
      mainIn: ['Overhead press'],
      helpsIn: ['Bench press'],
    });
    expect(whole('chest-lower')).toMatchObject({ state: 'main', mainIn: ['Bench press'] });
    expect(whole('chest-upper')).toMatchObject({
      state: 'helps',
      helpsIn: ['Bench press', 'Overhead press'],
    });
    expect(whole('traps-upper')).toMatchObject({ state: 'helps', helpsIn: ['Overhead press'] });
    expect(whole('traps-middle')).toMatchObject({ state: 'helps', helpsIn: ['Barbell row'] });
  });

  it('leaves a muscle no exercise in scope touches not worked, and counts an exercise once', () => {
    const push = of(10);
    expect(push('quads-inner')).toMatchObject({ state: 'rest', mainIn: [], helpsIn: [] });
    expect(push('lats').state).toBe('rest');
    expect(of(null)('chest-lower').mainIn).toEqual(['Bench press']);
  });

  it('narrows to one routine, ignoring exercises in other routines or in none', () => {
    const legs = of(11);
    expect(legs('quads-outer').state).toBe('main');
    expect(legs('lats').state).toBe('main');
    expect(legs('biceps-long').state).toBe('helps');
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

// Muscle parts request: a saved Muscle id means all of its parts, and a save compacts back.
describe('expand and compact', () => {
  it('lights all three chest parts for a save from before the parts', () => {
    const states = expand({ main: ['chest'], helps: ['front-shoulders', 'triceps'] });
    expect([states['chest-upper'], states['chest-middle'], states['chest-lower']]).toEqual([
      'main',
      'main',
      'main',
    ]);
    expect(states['triceps-lateral']).toBe('helps');
    expect(states['front-shoulders']).toBe('helps');
  });

  it('lets main win when a part is main and its Muscle helps', () => {
    const states = expand({ main: ['chest-upper'], helps: ['chest'] });
    expect(states['chest-upper']).toBe('main');
    expect(states['chest-lower']).toBe('helps');
  });

  it('gives a Bench press back as parts where they differ and Muscle ids where they agree', () => {
    const bench = musclesFor(exercise(1, 'Bench press'))!;
    expect(compact(expand(bench))).toEqual({
      main: ['chest-middle', 'chest-lower'],
      helps: ['chest-upper', 'front-shoulders', 'triceps'],
    });
  });

  it('gives a Barbell row back with each Muscle id its parts share', () => {
    const row = musclesFor(exercise(1, 'Barbell row'))!;
    expect(compact(expand(row))).toEqual({
      main: ['upper-back', 'lats'],
      helps: [
        'traps-middle',
        'traps-lower',
        'rear-shoulders',
        'biceps',
        'forearms-flexors',
        'lower-back',
      ],
    });
  });

  it('stores a Muscle id when the parts all agree, and nothing for a Muscle left alone', () => {
    const states = expand({ main: ['chest-upper', 'chest-middle', 'chest-lower'], helps: [] });
    expect(compact(states)).toEqual({ main: ['chest'], helps: [] });
  });

  it('keeps shins apart from calves', () => {
    const states = expand({ main: ['calves'], helps: [] });
    expect(states['calves-gastroc']).toBe('main');
    expect(states['calves-soleus']).toBe('main');
    expect(states.shins).toBe('rest');
  });
});

describe('chips', () => {
  it('names a Muscle when all its parts share a state and the parts otherwise', () => {
    const rows = exerciseRows({
      main: ['triceps'],
      helps: ['chest-upper'],
    });
    expect(rows[0]!.ids).toEqual(['triceps']);
    expect(rows[1]!.ids).toEqual(['chest-upper']);
  });

  it('lists an unworked split Muscle once under Not worked', () => {
    const rows = planRows(planMuscles({ exercises: [], routines: [] }, null));
    expect(rows[2]!.ids).toContain('chest');
    expect(rows[2]!.ids).not.toContain('chest-upper');
  });
});
