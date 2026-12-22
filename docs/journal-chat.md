# Private journal chat

Talk to a model running on this machine about your journal, from the terminal.
It is a standalone tool, not part of the deployed app and not the Phase 10 AI work.

## How it stays private

- `journal:pull` is the only step that touches the network, and only through your own encrypted `fly proxy` tunnel, with the database session set to read-only.
- `journal:chat` reads only the local snapshot and holds no database credentials.
- The model address is fixed to `127.0.0.1:11434`, and `OLLAMA_HOST` is ignored.
- Ollama cloud models are refused, because they are called like local models but run on Ollama's servers.
- Conversations live in memory and are gone when the program exits.

The snapshot at `~/.aeternus/journal-snapshot.json` is plain text, readable only by your macOS account.
Keep FileVault on, since it is what protects the file at rest.
Delete the file whenever you want the local copy gone.

## Pull your entries

Once, create `~/.aeternus/env` with the same credentials and database name as `docs/data-migration-runbook.md`, and restrict it to your account with `chmod 600 ~/.aeternus/env`:

```sh
JOURNAL_SOURCE_URL=postgres://<user>:<password>@localhost:5433/<production-db-name>
JOURNAL_FLY_APP=aeternus-db
```

Then, whenever you want newer entries, run this from the repo root:

```sh
npm run journal:pull
```

It opens the `fly proxy` tunnel on the port in `JOURNAL_SOURCE_URL`, copies the entries, and closes the tunnel.
You need to be logged in with `fly auth login`.
If the database holds more than one user, also set `JOURNAL_USERNAME`.
Variables set in the shell override the file, and leaving out `JOURNAL_FLY_APP` skips the tunnel.

## Chat

With Ollama running:

```sh
npm run journal:chat
```

Type `exit` or press Ctrl-D to leave.
The dim lines in brackets show what the model looked up.
The default model is `qwen3.6:27b`; set `JOURNAL_CHAT_MODEL` to use another local model that supports tools.

## Check extraction quality

`journal:extract` runs the local model over about 25 entries from the snapshot and asks you to mark what it extracted:

```sh
npm run journal:extract
```

For each entry it prints the text, then the model's mood, themes, people and events, and you press `y` (right), `n` (wrong) or `s` (skip) for each field.
The model works on the next entry while you mark the current one.
At the end it prints agreement per field and timing: mean seconds per entry, reading and writing speed, and the estimate for 10 entries.
Ctrl-C stops early and still prints what you marked.

Entries are spread evenly over the journal; set `JOURNAL_EXTRACT_COUNT` to change the 25.
Mood is limited to the app's own mood list, so a specific emotion always sits under the right primary mood and the check is whether the mood itself is right.
It uses the same local-only model address as chat, and `JOURNAL_CHAT_MODEL` picks another model.
Dates and your marks, never entry text, are saved to `~/.aeternus/extraction-marks.json`.

## Limits

Search matches literal words, so the model has to guess related words for a theme like loneliness.
Only the journal is included, not dreams or notes.
