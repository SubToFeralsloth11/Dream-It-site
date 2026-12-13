# Dream It · Dev Tracker

Development tracker for **Dream It**, a first-person, low-poly, zero-gravity engineering sandbox made in Godot
([game repo](https://github.com/SubToFeralsloth11/Dream-It)). Live at
https://subtoferalsloth11.github.io/Dream-It-site/

It is a plain static site (`index.html`, `style.css`, `app.js`) with no build step. Everything on the page is
rendered from **`data.json`**, so updating the site means editing that one file and pushing to `main`.

## Updating `data.json`

| Key | What it drives |
|---|---|
| `project` | Name, tagline, repo links in the header. |
| `updated` | "Last updated" date (`YYYY-MM-DD`). |
| `milestone` | Current milestone name, status and what's next. |
| `overall` | Optional overall %. Leave it out to use the average of `areas`. |
| `areas` | Progress bars: `{ "name", "percent", "status" }`. Bars under 50% show in amber. |
| `tasks` | Recent tasks: `{ "title", "status": "done" \| "in progress" \| "next", "date" }`. |
| `screenshots` | Gallery: `{ "file": "screenshots/x.png", "title", "caption" }`. Put the image in `screenshots/` (1600x900). |
| `changelog` | One card per major change, newest first by date: `{ "title", "date", "body": [paragraphs], "screenshots": [files] }`. |
| `categories` | Part category to colour, used by the filter chips. |
| `parts` | Parts catalog: `{ "id", "name", "cat", "desc" }`; the icon is `icons/<id>.png`. Mirrors `game/scripts/catalog.gd`. |
| `review` | AI design review: `summary`, `gaps` and `suggestions` (each `{ "title", "text" }`). |

Check the file before pushing:

```sh
python3 -m json.tool data.json > /dev/null
```

To preview locally, serve the folder (opening `index.html` directly blocks the `fetch` of `data.json`):

```sh
python3 -m http.server 8000
```
