# Sunrise

Draw and chat with your friends. A website with online accounts, drawings
saved to your account, drawing together live, and chat.

- **Open it:** <https://luffy2025.github.io/Learn-web/>
- **Plan, decisions and tests:** [docs/PROJECT.md](docs/PROJECT.md)
- **Connecting to Supabase and putting it online:** [docs/SETUP-ONLINE.md](docs/SETUP-ONLINE.md)

## Folders

| Folder / file | What's in it |
| --- | --- |
| `hello.html` | The page (its HTML) |
| `css/` | The look |
| `js/editor/` | The drawing editor |
| `js/online/` | Accounts, saving, friends, chat, drawing together |
| `js/start.js` | Starts the app (loaded last) |
| `supabase/` | The database: `setup.sql` for a new project, `updates/` for an existing one, and `functions/` (the server part of notifications) |
| `tools/` | `make-push-keys.html`: makes the notification keys, on your computer only |
| `docs/` | Project notes |
| `sw.js`, `manifest.webmanifest`, `icons/` | Installing Sunrise as an app, and its offline copy |

More detail: [How the files are organised](docs/PROJECT.md#how-the-files-are-organised).

## Running it on your computer

Double-click `hello.html`, or in this folder run:

```
python -m http.server 8000
```

and open <http://localhost:8000/hello.html>.
