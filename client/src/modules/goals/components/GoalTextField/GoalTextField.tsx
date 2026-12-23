/* eslint-disable react/jsx-props-no-spreading --
   Forwards RHF's field props (value/onChange/onBlur/ref/name) through to the Textarea, as
   FormField does for an Input. */
import { Controller, type Control, type FieldPath, type FieldValues } from 'react-hook-form';
import { FieldLabel } from '../../../../atoms/FieldLabel/FieldLabel.tsx';
import { Text } from '../../../../atoms/Text/Text.tsx';
import { Textarea } from '../../../../atoms/Textarea/Textarea.tsx';

// `FormField` binds an Input; goals have a few multi-line fields (why, quote, a check-in
// line, a closing note), so this is the Textarea sibling, kept in the module until a second module
// needs one.
export function GoalTextField<
  TFieldValues extends FieldValues,
  TName extends FieldPath<TFieldValues>,
>({
  control,
  name,
  label,
  placeholder,
  rows = 3,
}: {
  control: Control<TFieldValues>;
  name: TName;
  label: string;
  placeholder?: string;
  rows?: number;
}) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <>
          <FieldLabel htmlFor={name}>
            {label}
            <Textarea
              {...field}
              value={field.value ?? ''}
              id={name}
              rows={rows}
              placeholder={placeholder}
              aria-invalid={fieldState.invalid || undefined}
              aria-describedby={fieldState.error ? `${name}-error` : undefined}
            />
          </FieldLabel>
          {fieldState.error && (
            <Text id={`${name}-error`} variant="formError" role="alert">
              {fieldState.error.message}
            </Text>
          )}
        </>
      )}
    />
  );
}
