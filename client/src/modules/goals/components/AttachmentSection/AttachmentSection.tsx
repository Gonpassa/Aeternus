import { useState, type FormEvent } from 'react';
import { AxiosError } from 'axios';
import { FileText, Image as ImageIcon, Link2, X } from 'lucide-react';
import { GOAL_FILE_MAX_BYTES, type GoalAttachment, type GoalDetail } from '@nee3/shared-types';
import { Button } from '../../../../atoms/Button/Button.tsx';
import { IconButton } from '../../../../atoms/IconButton/IconButton.tsx';
import { Input } from '../../../../atoms/Input/Input.tsx';
import { Stack } from '../../../../atoms/Stack/Stack.tsx';
import { Text } from '../../../../atoms/Text/Text.tsx';
import { endpoints } from '../../../../api/endpoints.ts';
import { serverMessage } from '../../../../utils/serverMessage.ts';
import { useCreateLink, useDeleteAttachment, useUploadFile } from '../../api/goalHooks.ts';
import { formatDate } from '../../utils/goalDates.ts';
import { prepareFile } from '../../utils/shrinkPhoto.ts';

type Mode = 'link' | 'file' | null;

// A file opens through the API's own address, so the browser's session cookie is what proves
// the owner and no bytes pass through the page.
const hrefOf = (attachment: GoalAttachment): string =>
  attachment.kind === 'link'
    ? (attachment.url ?? '#')
    : `/api${endpoints.goalFile(attachment.goalId, attachment.id)}`;

const iconOf = (attachment: GoalAttachment) => {
  if (attachment.kind === 'link') return Link2;
  return attachment.contentType === 'application/pdf' ? FileText : ImageIcon;
};

// Links and files kept on a goal. An ended goal keeps what it had and offers no way to add or
// remove, as with its milestones.
export function AttachmentSection({ goal }: { goal: GoalDetail }) {
  const [mode, setMode] = useState<Mode>(null);
  const [title, setTitle] = useState('');
  const [localDate, setLocalDate] = useState('');
  const [url, setUrl] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmingId, setConfirmingId] = useState<number | null>(null);
  const createLink = useCreateLink(goal.id);
  const uploadFile = useUploadFile(goal.id);
  const remove = useDeleteAttachment(goal.id);
  const editable = goal.status === 'active';
  const busy = createLink.isPending || uploadFile.isPending;

  const reset = () => {
    setMode(null);
    setTitle('');
    setLocalDate('');
    setUrl('');
    setFile(null);
    setError(null);
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) return;
    setError(null);
    try {
      if (mode === 'link') {
        await createLink.mutateAsync({ title: trimmed, localDate: localDate || null, url });
      } else {
        if (!file) return;
        const { blob, fileName } = await prepareFile(file);
        if (blob.size > GOAL_FILE_MAX_BYTES) {
          setError('A file can be at most 20 MB.');
          return;
        }
        await uploadFile.mutateAsync({
          title: trimmed,
          localDate: localDate || null,
          file: blob,
          fileName,
        });
      }
      reset();
    } catch (err) {
      // A refusal carries the server's own sentence; a photo that could not be read carries ours.
      const fallback = 'That could not be added.';
      setError(
        err instanceof AxiosError
          ? serverMessage(err, fallback)
          : ((err as Error)?.message ?? fallback),
      );
    }
  };

  return (
    <Stack direction="column" gap="3">
      {goal.attachments.length === 0 && <Text variant="muted">Nothing attached yet.</Text>}
      <Stack as="ul" direction="column" gap="2" m="0" p="0">
        {goal.attachments.map((attachment) => {
          const Icon = iconOf(attachment);
          return (
            <Stack as="li" key={attachment.id} align="center" gap="3" listStyleType="none">
              <Stack align="center" gap="3" flex="1">
                <Icon size={16} aria-hidden="true" />
                <Text asChild color="inkBlue">
                  <a href={hrefOf(attachment)} target="_blank" rel="noopener noreferrer">
                    {attachment.title}
                  </a>
                </Text>
                {attachment.localDate && (
                  <Text as="span" textStyle="label" color="muted">
                    {formatDate(attachment.localDate)}
                  </Text>
                )}
              </Stack>
              {editable && confirmingId === attachment.id && (
                <Stack gap="1">
                  <Button
                    size="xs"
                    variant="ghost"
                    loading={remove.isPending}
                    onClick={() =>
                      remove.mutate(attachment.id, { onSettled: () => setConfirmingId(null) })
                    }
                  >
                    Delete file
                  </Button>
                  <Button size="xs" variant="ghost" onClick={() => setConfirmingId(null)}>
                    Keep
                  </Button>
                </Stack>
              )}
              {editable && confirmingId !== attachment.id && (
                <IconButton
                  icon={X}
                  size="xs"
                  variant="ghost"
                  aria-label={`Delete ${attachment.title}`}
                  // A file may be the only copy of an assessment, so it asks once; a link can be pasted again.
                  onClick={() =>
                    attachment.kind === 'file'
                      ? setConfirmingId(attachment.id)
                      : remove.mutate(attachment.id)
                  }
                />
              )}
            </Stack>
          );
        })}
      </Stack>
      {editable && mode === null && (
        <Stack gap="2">
          <Button variant="outline" onClick={() => setMode('link')}>
            Add link
          </Button>
          <Button variant="outline" onClick={() => setMode('file')}>
            Add file
          </Button>
        </Stack>
      )}
      {editable && mode !== null && (
        <Stack as="form" direction="column" gap="2" onSubmit={submit}>
          <Input
            aria-label="Title"
            placeholder="Title"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
          />
          <Input
            type="date"
            aria-label="Date (optional)"
            value={localDate}
            onChange={(event) => setLocalDate(event.target.value)}
          />
          {mode === 'link' ? (
            <Input
              type="url"
              aria-label="Web address"
              placeholder="https://"
              value={url}
              onChange={(event) => setUrl(event.target.value)}
            />
          ) : (
            <Input
              type="file"
              aria-label="Photo or PDF"
              accept="image/*,application/pdf"
              onChange={(event) => setFile(event.target.files?.[0] ?? null)}
            />
          )}
          {error && <Text color="rust">{error}</Text>}
          <Stack gap="2">
            <Button type="submit" loading={busy}>
              {mode === 'link' ? 'Save link' : 'Upload file'}
            </Button>
            <Button variant="ghost" onClick={reset}>
              Cancel
            </Button>
          </Stack>
        </Stack>
      )}
    </Stack>
  );
}
