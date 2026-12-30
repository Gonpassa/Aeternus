# Importing Sources and Literature notes from a file

`npm run notes:import -- <file>` loads Sources and their Literature notes from a JSON file into the production database. It adds no route and no button; the file stays on your computer and is never committed, because the repository is public.

## File shape

```json
{
  "sources": [
    {
      "title": "A book",
      "kind": "book",
      "author": "Optional",
      "notes": [
        {
          "body": "The note text.",
          "section": "Chapter 1",
          "position": "p. 4",
          "openQuestion": false
        }
      ]
    }
  ]
}
```

Each entry is held to the rules the routes use (`validateSourceInput`, `validateLiteratureNoteInput`) and stored through the module's sanitize functions. A note needs a `section` or a `position`. A Source may have no notes.

## Running it

Set up `~/.aeternus/env` as in `docs/journal-chat.md` (`JOURNAL_SOURCE_URL`, `JOURNAL_FLY_APP`, and `JOURNAL_USERNAME` if the database holds more than one user), sign in with `fly auth login`, then run this from the repo root with an absolute path:

```sh
npm run notes:import -- /path/to/reading-notes.json
```

It opens the `fly proxy` tunnel, checks the whole file, writes everything in one transaction and prints counts only.

- The first invalid entry refuses the whole file, and so does a title already among your Sources (case-insensitive) or repeated in the file. Nothing is written.
- The first Source in the file lists first on Read, and each Source's notes keep file order.
- Run it once per file: loading the same file again is refused by the title check.
