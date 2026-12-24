import { useState, type FormEvent } from 'react';
import { Button } from '../../../../atoms/Button/Button.tsx';
import { Input } from '../../../../atoms/Input/Input.tsx';
import { Stack } from '../../../../atoms/Stack/Stack.tsx';
import { useCreateRoutine } from '../../api/workoutHooks.ts';

// New routine closes the list: it joins as the last turn.
export function NewRoutineForm() {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const create = useCreateRoutine();

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    try {
      await create.mutateAsync(trimmed);
      setName('');
      setOpen(false);
    } catch {
      // The hook has toasted the server's reason; the typed name stays.
    }
  };

  if (!open) {
    return (
      <Button variant="outline" alignSelf="flex-start" onClick={() => setOpen(true)}>
        New routine
      </Button>
    );
  }
  return (
    <Stack as="form" gap="2" align="center" wrap="wrap" onSubmit={submit}>
      <Input
        aria-label="New routine name"
        placeholder="Routine name"
        flex="1"
        minW="40"
        value={name}
        onChange={(event) => setName(event.target.value)}
        maxLength={120}
        autoFocus
      />
      <Button type="submit" disabled={create.isPending}>
        Add
      </Button>
      <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
        Cancel
      </Button>
    </Stack>
  );
}
