#!/usr/bin/env node
import { downloadReel, generateSubtitles, transcribeReel } from "../index.js";

const args = process.argv.slice(2);
const target = args.find((a) => !a.startsWith("--"));
if (!target || args.includes("--help") || args.includes("-h")) {
  console.log(
    "Usage: instagram-suprsonic <reel-url-or-shortcode> [--format mp4|mp3|m4a] [--quality 720|1080] [--out dir] [--transcribe] [--subtitles srt|vtt]",
  );
  process.exit(target ? 0 : 1);
}

function flagValue(name, fallback) {
  const idx = args.indexOf(name);
  return idx >= 0 && args[idx + 1] ? args[idx + 1] : fallback;
}

try {
  if (args.includes("--transcribe")) {
    const res = await transcribeReel(target, { language: flagValue("--lang", undefined) });
    console.log(res.text);
  } else if (args.includes("--subtitles")) {
    const fmt = flagValue("--subtitles", "srt");
    const res = await generateSubtitles(target, { format: fmt, language: flagValue("--lang", undefined) });
    console.log(res.subtitles);
  } else {
    const format = args.includes("--audio") ? "mp3" : flagValue("--format", "mp4");
    const quality = flagValue("--quality", "720");
    const outputDir = flagValue("--out", ".");
    const res = await downloadReel(target, { format, quality, outputDir });
    console.log(`${res.savedPath ?? res.downloadUrl} (${res.quality}, ${res.format}, ${res.creditsUsed} credits)`);
  }
} catch (err) {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
}
