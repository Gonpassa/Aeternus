import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ExerciseDetail } from './ExerciseDetail.tsx';

vi.mock('../../api/workoutHooks.ts', () => ({
  useWorkoutPlan: () => ({ data: undefined, isPending: false, isError: true }),
}));

describe('ExerciseDetail', () => {
  it('says the plan could not be loaded rather than that the exercise is missing', () => {
    render(<ExerciseDetail exerciseId={1} />);
    expect(screen.getByText('Your plan could not be loaded.')).toBeInTheDocument();
  });
});
