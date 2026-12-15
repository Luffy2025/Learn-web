# Sunrise

Draw and chat with your friends. A website with online accounts, drawings
saved to your account, drawing together live, and chat.

- **Open it:** <https://sunriseonline.pages.dev/hello> (Cloudflare Pages: Sunrise's home for new users)
- **The old address still works** for people who already use it: <https://luffy2025.github.io/Learn-web/> (GitHub Pages). Both use the same accounts and database.
- **Plan, decisions and tests:** [docs/PROJECT.md](docs/PROJECT.md)
- **Connecting to Supabase and putting it online:** [docs/SETUP-ONLINE.md](docs/SETUP-ONLINE.md)

## Folders

| Folder / file | What's in it |
| --- | --- |
| `hello.html` | The page (its HTML) |
| `css/` | The look |
| `js/editor/` | The drawing editor |
| `js/online/` | Accounts, saving, friends, chat, drawing together |
| `js/config.js` | **Sunrise's address** (`sunriseHome`), and the old addresses that still work. Change it here only |
| `js/vendor/` | Other people's code Sunrise uses: `qrcode.js` (makes QR codes, MIT licence) |
| `js/start.js` | Starts the app (loaded last) |
| `supabase/` | The database: `setup.sql` for a new project, `updates/` for an existing one, and `functions/` (the server part of notifications) |
| `tools/` | `make-push-keys.html`: makes the notification keys, on your computer only. `build-site.sh`: what Cloudflare Pages publishes (only Sunrise's own files) |
| `_headers` | Extra safety rules for the Cloudflare website (GitHub Pages ignores it) |
| `docs/` | Project notes |
| `sw.js`, `manifest.webmanifest`, `icons/` | Installing Sunrise as an app, and its offline copy |

More detail: [How the files are organised](docs/PROJECT.md#how-the-files-are-organised).

## Running it on your computer

In this folder run:

```
python -m http.server 8080
```

and open <http://localhost:8080/hello.html>. (Not 8000 on this computer: a
printing program, C-Lodop, already answers on 8000, so you'd see its page
instead of Sunrise.) (Double-clicking `hello.html`
opens most of Sunrise, but not **My World**: browsers don't let a page
opened as a file load modules, which World's 3D uses. It says "Failed to
fetch dynamically imported module". Use the address above.)
