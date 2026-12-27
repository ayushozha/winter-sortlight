# Sortlight

Teach a small color classifier from a few beads, inspect uncertain matches and download a count without uploading your photo.

[Open Sortlight](https://winterlabs.srv1165436.hstgr.cloud/sortlight/) · [Watch the 130-second film](https://winterlabs.srv1165436.hstgr.cloud/sortlight/watch.html) · [Read the project notes](projects/sortlight/README.md)

[![Sortlight film poster](projects/sortlight/poster.jpg)](https://winterlabs.srv1165436.hstgr.cloud/sortlight/watch.html)

Built for [12 days of AI](https://12-days-of-ai.devpost.com/). OpenAI Codex developed the project and tests at Ayush Ojha’s request. See the [full credits and limitations](projects/sortlight/README.md) for the methods, data and tools used.

## Run locally

Use Node.js 22 or newer and Python 3.12 from the repository root. The browser build uses Node's built-in modules.

```sh
npm test
npm run build
npm start
```

Open [the local app](http://127.0.0.1:8090/sortlight/). The server binds to loopback. The film streams from Winter Labs.

## Browser checks

In a Python virtual environment, run these commands after the build. The test starts its own server for desktop and mobile checks.

```sh
python -m pip install -r test/requirements.txt
python -m playwright install chromium
python test/flows.py sortlight
```

To test the hosted app and film playback, run `python test/flows.py sortlight --url https://winterlabs.srv1165436.hstgr.cloud --video`.

## Source and film

The [application source](projects/sortlight/) matches the [deployed project snapshot](https://github.com/ayushozha/winter-labs-2026/tree/39818a7b7b565003e0c25e6505dbca67465989f0/projects/sortlight/) byte for byte. The per-project build and test runner are adapted for this repository.

The [Motion Studio composition](https://github.com/ayushozha/winter-labs-2026/tree/39818a7b7b565003e0c25e6505dbca67465989f0/motion/sortlight) includes the creative brief and render checks. [Download the MP4](https://winterlabs.srv1165436.hstgr.cloud/films/sortlight.mp4) or read the [captions](projects/sortlight/captions.vtt). The film’s SHA-256 digest is `fba6614c6486bdbfcf449a5b3df48577d00e43ddc28ca6206cb05e247be3470b`.
