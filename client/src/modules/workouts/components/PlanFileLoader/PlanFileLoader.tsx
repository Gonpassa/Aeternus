import { useRef } from 'react';
import { Button } from '../../../../atoms/Button/Button.tsx';
import { Text } from '../../../../atoms/Text/Text.tsx';
import { toaster } from '../../../../atoms/Toaster/Toaster.tsx';
import { useImportPlanFile } from '../../api/workoutHooks.ts';

// Reads a plan file from the phone or computer and sends it as it is: the server checks it
// whole and refuses a plan that already has routines, so a file never half-loads. The file is
// read in the browser and kept nowhere.
export function PlanFileLoader() {
  const input = useRef<HTMLInputElement>(null);
  const load = useImportPlanFile();

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    try {
      load.mutate(JSON.parse(await file.text()));
    } catch {
      toaster.create({ type: 'error', title: 'That file is not valid JSON.' });
    }
    if (input.current) input.current.value = '';
  };

  return (
    <>
      <input
        ref={input}
        type="file"
        accept="application/json,.json"
        hidden
        aria-label="Plan file"
        onChange={(event) => {
          onFile(event.target.files?.[0]);
        }}
      />
      <Button variant="outline" disabled={load.isPending} onClick={() => input.current?.click()}>
        Load a plan file
      </Button>
      <Text textStyle="label" color="muted">
        Loads routines and exercises once, into an empty plan.
      </Text>
    </>
  );
}
