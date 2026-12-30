import type { PlanFile } from '@nee3/shared-types';

// The plan every new account starts with: three Routines that take turns, every weight blank
// so the first workout asks for each. It is public in this repository on purpose; it holds
// no personal data.
export const starterPlan: PlanFile = {
  routines: [
    {
      name: 'Back and chest',
      slots: [
        {
          exercise: {
            name: 'Bench press',
            kind: 'weight and reps',
            sets: 5,
            reps: '5',
            weight: null,
            goesUpOnItsOwn: true,
          },
        },
        {
          exercise: {
            name: 'Barbell row',
            kind: 'weight and reps',
            sets: 5,
            reps: '5',
            weight: null,
            goesUpOnItsOwn: true,
          },
        },
        {
          exercise: {
            name: 'Incline dumbbell press',
            kind: 'weight and reps',
            sets: 3,
            reps: '8',
            weight: null,
            weightIsEach: true,
          },
        },
        {
          exercise: {
            name: 'Pull-up',
            kind: 'reps',
            sets: 3,
            reps: '8',
          },
        },
        {
          exercise: {
            name: 'Single-leg hip thrust',
            kind: 'weight and reps',
            oneSideAtATime: true,
            setsLeft: 3,
            setsRight: 4,
            reps: '8-10',
            weight: null,
            note: 'Shoulders on a bench, dumbbell on the hip; 2-s squeeze at the top',
          },
        },
        {
          exercise: {
            name: 'Copenhagen plank',
            kind: 'hold',
            oneSideAtATime: true,
            setsLeft: 3,
            setsRight: 3,
            seconds: '20-30',
            note: 'Short lever, knee on the bench; long lever when 30 s is easy',
          },
        },
      ],
    },
    {
      name: 'Shoulders and triceps',
      slots: [
        {
          exercise: {
            name: 'Overhead press',
            kind: 'weight and reps',
            sets: 5,
            reps: '5',
            weight: null,
            goesUpOnItsOwn: true,
          },
        },
        {
          exercise: {
            name: 'Triceps pulldown',
            kind: 'weight and reps',
            sets: 3,
            reps: '8',
            weight: null,
          },
        },
        {
          exercise: {
            name: 'Overhead dumbbell press',
            kind: 'weight and reps',
            sets: 3,
            reps: '8',
            weight: null,
          },
        },
        {
          exercise: {
            name: 'Copenhagen adduction',
            kind: 'reps',
            oneSideAtATime: true,
            setsLeft: 3,
            setsRight: 3,
            reps: '8',
            note: 'Knee on the bench; 2 s each way',
          },
        },
        {
          exercise: {
            name: 'Side plank with top-leg raise',
            kind: 'reps',
            oneSideAtATime: true,
            setsLeft: 3,
            setsRight: 3,
            reps: '8',
          },
        },
        {
          exercise: {
            name: 'Standing cable hip external rotation',
            kind: 'reps',
            oneSideAtATime: true,
            setsLeft: 2,
            setsRight: 3,
            reps: '12',
            note: 'Cable or band; slow return, no trunk twist',
          },
        },
      ],
    },
    {
      name: 'Legs',
      slots: [
        {
          exercise: {
            name: 'Half-kneeling hip flexor stretch',
            kind: 'hold',
            oneSideAtATime: true,
            setsLeft: 2,
            setsRight: 2,
            seconds: '30',
          },
        },
        {
          exercise: {
            name: 'Hip thrust',
            kind: 'weight and reps',
            sets: 4,
            reps: '5-6',
            weight: null,
            goesUpOnItsOwn: true,
            note: 'Barbell or machine',
          },
        },
        {
          exercise: {
            name: 'Bulgarian split squat',
            kind: 'weight and reps',
            oneSideAtATime: true,
            setsLeft: 3,
            setsRight: 3,
            reps: '8',
            weight: null,
            note: '3-s lowering; front knee does not cave inward',
          },
        },
        {
          exercise: {
            name: 'Single-leg Romanian deadlift',
            kind: 'weight and reps',
            oneSideAtATime: true,
            setsLeft: 3,
            setsRight: 4,
            reps: '8',
            weight: null,
            note: 'Hips level, no twisting',
          },
        },
        {
          exercise: {
            name: 'Slow step-down',
            kind: 'reps',
            oneSideAtATime: true,
            setsLeft: 3,
            setsRight: 3,
            reps: '10',
            note: '6 to 8 inch box; knee over the 2nd toe',
          },
        },
        {
          exercise: {
            name: 'Leg extension',
            kind: 'weight and reps',
            sets: 3,
            reps: '10-12',
            weight: null,
            note: 'If full range bothers the knee, work 90 to 45 degrees only',
          },
        },
        {
          exercise: {
            name: 'Adductor machine',
            kind: 'weight and reps',
            sets: 3,
            reps: '12-15',
            weight: null,
            note: '2-s pause at the squeeze',
          },
        },
        {
          exercise: {
            name: 'Abductor machine',
            kind: 'weight and reps',
            sets: 3,
            reps: '12-15',
            weight: null,
            note: '2-s pause at the squeeze',
          },
        },
        {
          exercise: {
            name: 'Straight-leg calf raise',
            kind: 'weight and reps',
            sets: 3,
            reps: '12-15',
            weight: null,
          },
        },
        {
          exercise: {
            name: 'Bent-knee calf raise',
            kind: 'weight and reps',
            sets: 3,
            reps: '12-15',
            weight: null,
          },
        },
      ],
    },
  ],
};
