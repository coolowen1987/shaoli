# Personal academic website

A professional, responsive academic website designed for GitHub Pages. Its page structure is: About, Research, Teaching, CV, and Contact.

## Edit content with Markdown

You do not need to edit the webpage code for ordinary updates. All editable content lives in `content/`:

| File | Controls |
| --- | --- |
| `content/site.md` | Header wordmark, name, title, affiliation, location, email, office, CV link, and profile links |
| `content/about.md` | Front-page biography and research overview |
| `content/news.md` | Dated news items shown below the biography and portrait on the front page |
| `content/research.md` | Publications, projects, and research resources |
| `content/teaching.md` | Teaching interests and courses |
| `content/cv.md` | Optional CV-page introduction |
| `content/contact.md` | Additional contact text |

Each page file has a small front-matter block between `---` lines and a commented example. Replace the comment with your own Markdown. All personal values are intentionally blank.

The Chinese site is available under `/chn/`. Its editable content uses matching `_chn.md` files, such as `content/about_chn.md`, `content/news_chn.md`, `content/research_chn.md`, and `content/teaching_chn.md`. Publication entries in the two research files should remain identical; only the Chinese page title and section headings are translated.

- Replace `public/profile.jpg` to update the front-page portrait.
- Replace `public/cv.pdf` to update the bundled CV fallback.
- Paste an anyone-with-the-link Dropbox URL into `dropbox_cv_url` in `content/site.md` to make both CV buttons use Dropbox.

## Edit the research map

The map appears above the bibliography on both research pages. Its editable files are in `content/research-map/`.

- Edit `papers.yaml` to update a title, author list, year, venue, or link. You can also add a `summary` or `abstract` to a paper card. Give each new paper a unique `key` and add its citation to both research Markdown files.
- Edit `themes.yaml` to rename a theme (`name` and `name_chn`), move a paper by its key, or set a theme’s `color`. Place each key in one theme’s `papers` list to set its position and color. Use `also` in other themes so their filters and paper cards show the additional memberships. Add `add: [[paper-key-a, paper-key-b]]` to connect two papers, or use `cut` with the same format to remove a connection. With `timeline: beside`, the two views share a row when both drawings and their gap fit. At narrower widths the timeline sits below the map.
- Keep `layout: overlap` for overlapping circles. A paper appears where its themes intersect. Its primary theme sets its dot color and its row on the timeline.

The horizontal timeline expands to fit its column. When space is tight, it labels every other year, counting back from the current year.

Set up the generator once from the repository root.

```sh
python3 -m venv work/research-map-venv
work/research-map-venv/bin/python -m pip install PyYAML
```

Run `npm run preview:research-map` to regenerate both maps and start the local preview. Open `/research/` or `/chn/research/` at the address printed in the terminal. With the preview running, run `work/research-map-venv/bin/python lib/research-map/build.py` in another terminal after each YAML edit.

Run `npm test` to verify the static site and the map on both pages. Commit the updated YAML and the two generated JSON files in `lib/research-map/` so the site build includes your edits.

The visualization is adapted from [Yiqing Xu’s Research Map](https://github.com/xuyiqing/research-map) under its MIT license.

## Publish on GitHub Pages

1. Create a GitHub repository and push this folder to its `main` branch.
2. In the repository, open **Settings → Pages**.
3. Under **Build and deployment**, choose **GitHub Actions** as the source.
4. The included workflow builds and publishes the site automatically on every push to `main`.

Both user sites (`username.github.io`) and project sites (`username.github.io/repository`) are supported.
