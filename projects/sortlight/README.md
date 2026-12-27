# Sortlight

[Try Sortlight](https://winterlabs.srv1165436.hstgr.cloud/sortlight/) · [Watch the 2 min 10 s film](https://winterlabs.srv1165436.hstgr.cloud/sortlight/watch.html) · [12 days of AI](https://12-days-of-ai.devpost.com/) · **AI for Productivity**

A club needs one teal bead for each of eight bracelets. Counting small supplies by hand is easy to interrupt. Sortlight helps students, teachers and makers count by color from a single image. Select a few beads to teach a supervised classifier, inspect the uncertain matches and export an inventory.

## Reproduce the example

1. Open the app. A generated image shows 24 beads. Only three labels are supplied. The app detects the objects and computes the counts in the browser.
2. Check the proposed totals. There are 7 Tangerine, 8 Teal and 7 Plum assignments. The other two beads have question marks.
3. Select the gold bead at the bottom. Its nearest known color is Tangerine, a little over 18 points away. Close the dialog. Increase the match tolerance from 18 to 19 to see a deliberate mistake. Return to 18.
4. Choose **Review 2 beads**. Teach the names **Rose** and **Gold** in turn. You now have five teaching examples and 19 predictions. Verify the results against the picture. **Export CSV** saves every detected bead, including unresolved or ignored ones.
5. For a fresh start, choose **Clear examples**, or open [the same photo](assets/story.png) as a local file. Select the first three beads, from the left, to retrain the classifier. The accuracy of this staged illustration does not establish accuracy for real photos.

## Run locally

From the repository root with Python 3.10 or newer, run the following command.

```sh
python -m http.server 8080 --bind 127.0.0.1 --directory projects/sortlight
```

Open [the app](http://127.0.0.1:8080/) in a modern browser with Canvas 2D, createImageBitmap and native dialogs. Assets are bundled. The model requires no secrets, account, package manager or remote service.

For the model tests use Node.js 22 or newer.

```sh
node --test projects/sortlight/model.test.mjs
```

The repository's browser tests also exercise the file picker, keyboard controls, model corrections, errors and CSV downloads at desktop and mobile widths. Install Python Playwright and its Chromium browser, then run the following.

```sh
npm run build
python test/flows.py sortlight
```

## What the model learns

- **Detection.** A white canvas receives the image at up to 1,280 pixels on its longest side. The detector drops low-chroma pixels and searches for four-connected regions. Shape, fill, size and edge checks reject many shadows, reflections and stray fragments. This step is rule-based.
- **Learning.** For each labeled bead, take the mean RGB of its detected pixels. Each color's centroid is the arithmetic mean of its labeled beads, with equal weight per example. Replacing a label retrains the model. The check marks identify the training data.
- **Prediction.** Rank centroids by Euclidean RGB distance, scaled so black to white is 100. Accept the nearest within the slider tolerance if it beats the runner-up by at least 3. Keep human labels even when the model disagrees. Distances describe color separation and carry no statistical confidence guarantee.
- **Review.** Mark an object as ignored to exclude it and remove its training label. Select it again to restore it. A row in the export records the status, assigned group, group total, closest class, distance, tolerance, mean RGB and center coordinates in working-image pixels. Repeated group totals are references and should not be summed.

## Scope and privacy

Use separated, vivid beads of similar size on plain white paper in even light. The app accepts JPEG, PNG and WebP up to 10 MB and 36 megapixels and supports up to 160 detected beads. Cropped objects may be omitted, touching objects may merge, and pale objects or strong cast shadows can confuse the detector. A missed bead needs a new photo. RGB distance can disagree with human perception. Manually check important counts.

The local image and labels stay in tab memory. The app makes no upload, saves no photo to browser storage and clears the model when a new image loads. Export before resetting or leaving. A CSV contains the measurement data, without the image itself.

## Credits and AI disclosure

OpenAI Codex developed this project for Ayush Ojha, including the idea, implementation, tests, writing, submission copy and film composition. OpenAI ImageGen produced the original example image and an interface study. The model itself runs as plain JavaScript. Motion Studio rendered the film with original procedural effects, an edited OpenAI Sound narration and actual app captures. No stock footage or music is included.

The bundled [Inter](https://fontsource.org/fonts/inter) and [Source Serif 4](https://fontsource.org/fonts/source-serif-4) variable fonts use the SIL Open Font License. Their [Inter license](assets/OFL-inter.txt) and [Source Serif 4 license](assets/OFL-source-serif-4.txt) are included.
