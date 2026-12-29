import { Stack } from '../../atoms/Stack/Stack.tsx';
import { Heading } from '../../atoms/Heading/Heading.tsx';
import { Text } from '../../atoms/Text/Text.tsx';
import { ButtonDemo } from './ButtonDemo.tsx';
import { ButtonDisabledDemo } from './ButtonDisabledDemo.tsx';
import { ButtonLoadingDemo } from './ButtonLoadingDemo.tsx';
import { IconButtonDemo } from './IconButtonDemo.tsx';
import { ToggleButtonDemo } from './ToggleButtonDemo.tsx';
import { ToggleButtonGroupDemo } from './ToggleButtonGroupDemo.tsx';
import { ToolbarActionButtonDemo } from './ToolbarActionButtonDemo.tsx';
import { TabsDemo } from './TabsDemo.tsx';
import { FormFieldDemo } from './FormFieldDemo.tsx';
import { FormSelectFieldDemo } from './FormSelectFieldDemo.tsx';
import { TooltipDemo } from './TooltipDemo.tsx';
import { PopoverDemo } from './PopoverDemo.tsx';
import { SelectDemo } from './SelectDemo.tsx';
import { TextareaDemo } from './TextareaDemo.tsx';
import { SelectionToolbarDemo } from './SelectionToolbarDemo.tsx';
import { VocabularyInputDemo } from './VocabularyInputDemo.tsx';
import { NoteCardDemo } from './NoteCardDemo.tsx';
import { CheckboxDemo } from './CheckboxDemo.tsx';
import { ChipDemo } from './ChipDemo.tsx';
import { ChipButtonDemo } from './ChipButtonDemo.tsx';
import { MenuDemo } from './MenuDemo.tsx';
import { SubCardDemo } from './SubCardDemo.tsx';
import { CardDemo } from './CardDemo.tsx';
import { SideColumnLayoutDemo } from './SideColumnLayoutDemo.tsx';
import { CalendarDemo } from './CalendarDemo.tsx';
import { DialogDemo } from './DialogDemo.tsx';
import { VisuallyHiddenDemo } from './VisuallyHiddenDemo.tsx';
import { SpinnerDemo } from './SpinnerDemo.tsx';
import { LoadingGateDemo } from './LoadingGateDemo.tsx';
import { StepperDemo } from './StepperDemo.tsx';
import { TrackerNumberInputDemo } from './TrackerNumberInputDemo.tsx';
import { TrackerPairInputDemo } from './TrackerPairInputDemo.tsx';
import { TrackerCountInputDemo } from './TrackerCountInputDemo.tsx';
import { TrackerDurationInputDemo } from './TrackerDurationInputDemo.tsx';
import { TrackerValueDemo } from './TrackerValueDemo.tsx';

export function ComponentsShowcase() {
  return (
    <Stack direction="column" maxW="4xl">
      <Heading as="h1" variant="page" mb="2">
        UI components
      </Heading>
      <Text fontFamily="body" color="muted" mb="10">
        Dev-only reference of every primitive in <code>atoms/</code>, rendered with representative
        props so their functionality can be exercised without navigating the real app.
      </Text>

      <ButtonDemo />
      <ButtonDisabledDemo />
      <ButtonLoadingDemo />
      <IconButtonDemo />
      <ToggleButtonDemo />
      <ToggleButtonGroupDemo />
      <ToolbarActionButtonDemo />
      <TabsDemo />
      <FormFieldDemo />
      <FormSelectFieldDemo />
      <TooltipDemo />
      <PopoverDemo />
      <SelectDemo />
      <TextareaDemo />
      <SelectionToolbarDemo />
      <VocabularyInputDemo />
      <NoteCardDemo />
      <CheckboxDemo />
      <ChipDemo />
      <ChipButtonDemo />
      <MenuDemo />
      <SubCardDemo />
      <CardDemo />
      <SideColumnLayoutDemo />
      <CalendarDemo />
      <DialogDemo />
      <VisuallyHiddenDemo />
      <SpinnerDemo />
      <LoadingGateDemo />
      <StepperDemo />
      <TrackerNumberInputDemo />
      <TrackerPairInputDemo />
      <TrackerCountInputDemo />
      <TrackerDurationInputDemo />
      <TrackerValueDemo />
    </Stack>
  );
}
