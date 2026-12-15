#!/bin/sh
# Cloudflare Pages: put only Sunrise's own files in "site/", and Cloudflare
# publishes that folder. Notes, the database setup, tests and tools (docs/,
# supabase/, tests/, tools/, CLAUDE.md, README.md) stay out of the website.
#
# In Cloudflare: Workers & Pages -> sunriseonline -> Settings -> Build:
#   Build command:           sh tools/build-site.sh
#   Build output directory:  site
#
# Sunrise's address (the QR code, the Share link, the "new home" note) is in
# js/config.js. To use a different one on Cloudflare without changing the
# code, set an environment variable in Cloudflare (Settings -> Variables and
# Secrets): SUNRISE_HOME = https://your-new-address/hello
#
# (GitHub Pages doesn't use this: it still shows the whole repository.)
set -e
rm -rf site
mkdir -p site
cp hello.html index.html sw.js manifest.webmanifest _headers site/
cp -R css js icons assets site/
# (the type checker's notes, npm run check: not part of the website)
find site/js -name "*.d.ts" -delete
rm -rf site/js/types
if [ -n "$SUNRISE_HOME" ]; then
  case "$SUNRISE_HOME" in
    https://*) ;;
    *) echo "SUNRISE_HOME must start with https:// (it's: $SUNRISE_HOME)"; exit 1 ;;
  esac
  sed -i "s|^const sunriseHome = \".*\";|const sunriseHome = \"$SUNRISE_HOME\";|" site/js/config.js
  echo "Sunrise's address: $SUNRISE_HOME"
fi
# Check: everything the pages load is in site/ (a file the app uses but
# this script forgot to copy would work on your computer and be missing on
# the website). If something's missing, the build stops here, and Cloudflare
# keeps showing the last good version. To fix it: add the file or folder to
# the "cp" lines above.
missing=""
for file in $(grep -ohE '(src|href)="[^"]+"' site/hello.html site/index.html | sed -E 's/^(src|href)="//; s/"$//' | sort -u) \
            $(grep -oE '"src": *"[^"]+"' site/manifest.webmanifest | sed -E 's/^"src": *"//; s/"$//' | sort -u); do
  case "$file" in
    *:*|/*|"#"*) continue ;; # (an address on another website, or a place on the same page)
  esac
  file=${file%%\?*} # (without ?v=…)
  file=${file%%#*}
  [ -e "site/$file" ] || missing="$missing $file"
done
if [ -n "$missing" ]; then
  echo "Missing from site/ (the pages use them, but tools/build-site.sh didn't copy them):"
  for file in $missing; do echo "  $file"; done
  exit 1
fi
echo "Checked: everything hello.html, index.html and the manifest load is there."
echo "site/ is ready:"
ls site
