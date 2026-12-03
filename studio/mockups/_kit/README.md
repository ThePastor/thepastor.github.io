<!-- Copyright (c) 2026 Anndy Johnson, operating as Altamar Digital Studio. All rights reserved. Proprietary. -->
# Personalised mockup kit

Every sample website on altamar.studio is built from two files in this folder:

| File | What it is |
|---|---|
| `<template>.json` | The sample's data: name, tagline, colours, services and prices, hours, phone, address, area served, photo slots. |
| `templates/<template>.html` | The page itself, with `{{placeholders}}` filled from the data. Files starting with `_` are shared parts (sample banner, demo-form dialog, open-now script). |

`make.py` (Python 3.8+, no installs) puts the two together. Templates: `cafe`, `barber`, `trades`, `restaurant`, `cleaning`, `salon`, `gym`, `auto`, `landscaping`.

## Make a personalised mockup (about 10 minutes)

1. **Pick the closest template.** A pizza place uses `restaurant`, a mobile detailer uses `auto`, and so on.
2. **Copy `example-mockup.json`** to a new file outside the website folder, for example `~/mockups/riverside-cafe.json`.
3. **Fill it in from what the business publishes itself**: its website, Google Business Profile, menu board, flyer or Facebook page. Required: `name`, `headline`, `intro`, `phone`, `address`, `hours`, `services`. Everything else is optional and falls back to neutral wording.
   - Use the same `services` shape as the template's own `.json` (copy a group from it and change the items).
   - **Never invent facts.** No prices, years in business, licences, ratings or reviews unless the business publishes them. The script refuses to run without the required facts, drops the sample's invented ones (listed under `sample_only` in each template's `.json`) and never shows reviews on a mockup.
   - **Never use the business's logo files or photos** without its permission. The mockup uses the template's licensed stock photos. To swap one for a closer stock match, add `"photos": {"hero": {"file": "hero.webp", "alt": "…"}}` with another photo from the same template folder.
   - The sample's name, logo, map, badges and contact extras never carry over. The header wordmark is made from the business name; add `"logo": {"a": "…", "b": "…"}` to split it yourself.
   - Cleaning, landscaping and gym mockups say "Get a quote" / "Book a class". Add `"free_quote": true` only if the business itself advertises free quotes, estimates or trial classes.
   - Colours: to tint a mockup to the business's own colours, add `"theme_color"`, and change the CSS variables at the top of a copy of the template if needed.
4. **Build it** from the website folder:

   ```
   python3 studio/mockups/_kit/make.py mockup cafe ~/mockups/riverside-cafe.json
   ```

   It writes `studio/mockups/<business-slug>/index.html` (set `"slug"` in the data to choose the folder name), plus `mockup.json` with the date it was made and the date it should be deleted.

## Preview it

```
python3 -m http.server 8000
```

Then open `http://localhost:8000/studio/mockups/<business-slug>/` on your computer, and on your phone over the same Wi-Fi using your computer's local address. Check it at phone, tablet and desktop widths before you send it.

Every mockup:

- shows a slim banner at the top: "Free mockup prepared for [business name] by Altamar Digital Studio. Like it? Reply to Anndy or call 250-879-5043."
- carries `<meta name="robots" content="noindex,nofollow">`;
- is not linked from anywhere, not in the sitemap, and `robots.txt` disallows `/studio/mockups/`;
- has demo-only forms that send nothing.

To share it, commit and push, then send the business the link `https://altamar.studio/studio/mockups/<business-slug>/`.

## Delete it

**Mockups that aren't accepted are deleted after 30 days.** See which ones are due:

```
python3 studio/mockups/_kit/make.py list
python3 studio/mockups/_kit/make.py delete <business-slug>
```

Then commit and push so the page comes off the web. If a business says yes, set `"accepted": true` in its `mockup.json`, and start its real site in its own project; mockups are never the finished site.

## Rebuild the public samples

After changing a template or a sample's `.json`:

```
python3 studio/mockups/_kit/make.py samples
```

This rewrites `studio/templates/<template>/index.html` for every template. Edit the template, not the generated page, or the next rebuild undoes the change.
