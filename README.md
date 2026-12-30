# Instagram Reels Download API for Python and Node.js

`instagram-suprsonic` downloads public Instagram Reels and video posts from Node.js servers as MP4 or audio-only MP3/M4A, transcribes Reels directly from the URL, and generates SRT/WebVTT subtitles.

Zero runtime dependencies (Node 18+ `fetch`), no Instagram login, no session cookies, no headless browser, and no proxies to maintain.

Prefer no-code in the browser? Bulk-download up to 1,000 public Instagram Reels at [suprsonic.ai/instagram-reels-downloader](https://suprsonic.ai/instagram-reels-downloader?utm_source=instagram-suprsonic&utm_medium=npm), transcribe any public Reel to text/SRT/VTT free at [suprsonic.ai/instagram-transcript](https://suprsonic.ai/instagram-transcript?utm_source=instagram-suprsonic&utm_medium=npm), or tear down Reels ads into structured hooks, scripts, pacing, and scenes at [suprsonic.ai/ad-breakdown](https://suprsonic.ai/ad-breakdown?utm_source=instagram-suprsonic&utm_medium=npm).

```js
import { downloadReel } from "instagram-suprsonic";

const res = await downloadReel("https://www.instagram.com/reel/EXAMPLE_SHORTCODE/", {
  outputDir: "./reels",
});
console.log(res.savedPath, res.downloadUrl);
```

## In Python

```python
import os
import requests

video = requests.post(
    "https://suprsonic.ai/v1/video/download",
    headers={"Authorization": f"Bearer {os.environ['SUPRSONIC_API_KEY']}"},
    json={"url": "https://www.instagram.com/reel/Dgp13DsOpLr/", "quality": "720"},
    timeout=180,
).json()["data"]
print(video["filename"], video["download_url"])  # the MP4, behind a link that works for an hour
```

`"format": "mp3"` or `"m4a"` gives the sound alone. [`examples/download.py`](examples/download.py) does the whole job with nothing to
install: it waits for a long video, saves the file and says why when one is refused.

```bash
python examples/download.py "https://www.instagram.com/reel/Dgp13DsOpLr/"
```

## Install

```bash
npm install instagram-suprsonic
export SUPRSONIC_API_KEY=omk_...
```

A key comes with **25 free credits** once your email is confirmed (no card, enough for 8 Reels): [get a free API key](https://suprsonic.ai/get-api-key?utm_source=instagram-suprsonic&utm_medium=npm).

## Download Reels as MP4 or MP3/M4A

```js
import { downloadReel, getReelInfo } from "instagram-suprsonic";

// Download MP4 (3 credits; accepts full URL or shortcode)
const video = await downloadReel("https://www.instagram.com/reel/EXAMPLE_SHORTCODE/", {
  quality: "720",
  format: "mp4",
  outputDir: "./reels",
});

// Audio only as MP3 (2 credits)
const audio = await downloadReel("EXAMPLE_SHORTCODE", {
  format: "mp3",
  outputDir: "./audio",
});

// Metadata only (1 credit)
const info = await getReelInfo("https://www.instagram.com/reel/EXAMPLE_SHORTCODE/");
console.log(info.title, info.duration_seconds);
```

## Transcribe Reels or generate SRT/VTT subtitles directly

Instagram Reels rarely expose caption tracks. Skip downloading the video and running Whisper by passing the Reel URL straight to `transcribeReel` or `generateSubtitles`:

```js
import { transcribeReel, generateSubtitles } from "instagram-suprsonic";

const transcript = await transcribeReel("https://www.instagram.com/reel/EXAMPLE_SHORTCODE/");
console.log(transcript.text);

const { subtitles } = await generateSubtitles("https://www.instagram.com/reel/EXAMPLE_SHORTCODE/", {
  format: "srt",
});
console.log(subtitles);
```

## If you use `instagram-url-direct`

```
Error: Failed instagram request: Request failed with status code 401
```

On 29 December 2026 `instagram-url-direct` 2.0.7 answered this for the example link in its own README, from a home connection, and
people have reported the same since October 2025. The same call is in this package, and the answer has the same shape:

```diff
- import { instagramGetUrl } from "instagram-url-direct";
+ import { instagramGetUrl } from "instagram-suprsonic";
```

```js
const { url_list, post_info, media_details } = await instagramGetUrl("https://www.instagram.com/tv/CdmYaq3LAYo/");
// url_list[0]: the finished MP4, an address that works for an hour
```

What differs: it needs a key, a video is 3 credits, and only videos come. A post with photos only throws and costs nothing. Likes, view
counts and dimensions are `null`, because we do not read them for this call.

## CLI

```bash
# Save MP4 (3 credits)
npx instagram-suprsonic https://www.instagram.com/reel/EXAMPLE_SHORTCODE/ --out ./reels

# Save MP3 audio (2 credits)
npx instagram-suprsonic https://www.instagram.com/reel/EXAMPLE_SHORTCODE/ --audio --out ./audio

# Print transcript (3 credits up to 10 min)
npx instagram-suprsonic https://www.instagram.com/reel/EXAMPLE_SHORTCODE/ --transcribe

# Print SRT subtitles (2 credits up to 10 min)
npx instagram-suprsonic https://www.instagram.com/reel/EXAMPLE_SHORTCODE/ --subtitles srt
```

## Pricing

| Action | Credits | Notes |
|---|---|---|
| Download Reel / video post as MP4 | 3 credits | Any length up to 12 hours |
| Download audio only as MP3 or M4A | 2 credits | Direct extraction |
| Fetch metadata (`getReelInfo`) | 1 credit | Title, uploader, duration, thumbnail |
| Transcribe Reel from URL | 3 credits | First 10 min (+1 cr per extra 2 min), speaker labels & timestamps |
| Generate SRT / WebVTT subtitles | 2 credits | First 10 min (+1 cr per extra 2 min) |
| Private, deleted, or failed request | **0 credits** | Failed calls are never billed |

25 credits are free on email confirmation. One-time packs, valid for 12 months, start at **$9 for 500 credits** (~166 Reels) and **$25 for 2,000 credits** (~666 Reels), with no monthly subscription ([see plans and packs](https://suprsonic.ai/plans?utm_source=instagram-suprsonic&utm_medium=npm)).

## Scope

Works on public Instagram Reels and public video posts (and also supports TikTok, YouTube, X, and Facebook URLs). Private accounts, Stories, and deleted posts return an error and cost 0 credits.

Made by [Suprsonic](https://suprsonic.ai/compare/instagram-reels-download-api?utm_source=instagram-suprsonic&utm_medium=npm), MIT licensed, not affiliated with Instagram or Meta.

## More Suprsonic Developer Resources

- **All 28 Unified APIs & Free Key (25 credits, no card):** [suprsonic.ai/apis](https://suprsonic.ai/apis) · [suprsonic.ai/get-api-key](https://suprsonic.ai/get-api-key)
- **17 Agent Skills (Claude Code / Cursor / Codex):** [github.com/founden-bot/suprsonic-skills](https://github.com/founden-bot/suprsonic-skills)
- **12 Importable n8n Workflows:** [github.com/founden-bot/n8n-suprsonic-workflows](https://github.com/founden-bot/n8n-suprsonic-workflows)
- **20+ Interactive Hugging Face Spaces:** [huggingface.co/suprsonic](https://huggingface.co/suprsonic)

## Run in Docker (`linux/amd64` & `linux/arm64`)

Run from any server, Mac, Linux host, or CI pipeline with zero Node setup or proxies:

```bash
docker run --rm \
  -v "$PWD/videos:/videos" \
  -e SUPRSONIC_API_KEY="omk_your_key" \
  suprsonicai/instagram-reels-downloader "https://www.instagram.com/reel/Dgp13DsOpLr/" --out /videos
```

- **Docker Hub:** `suprsonicai/instagram-reels-downloader:latest`
- **GHCR:** `ghcr.io/founden-bot/instagram-suprsonic:latest`
- **Browser tool:** [suprsonic.ai/instagram-reels-downloader](https://suprsonic.ai/instagram-reels-downloader?utm_source=dockerhub&utm_medium=instagram_reels_downloader)
- **Free API key (25 credits, no card):** [suprsonic.ai/get-api-key](https://suprsonic.ai/get-api-key?utm_source=dockerhub&utm_medium=instagram-reels-downloader)
- **Pro Annual Pass ($290 for 24,000 credits valid for 12 months):** [suprsonic.ai/get-api-key?buy_pack=annual_pro_290](https://suprsonic.ai/get-api-key?buy_pack=annual_pro_290&utm_source=dockerhub&utm_medium=instagram-reels-downloader)

## 1-Click Login, Official MCP OCI Containers & Self-Serve Pricing

- **1-click terminal login (saves `~/.config/suprsonic/key`, 25 free credits, no card):** `uvx suprsonic login`
- **Multi-arch Docker & Official MCP Registry OCI:** `docker run --rm suprsonicai/instagram-reels-downloader` (plus `docker run --rm -i suprsonicai/video-mcp-server` with 1-click in-chat device login)
- **Scale on Stripe (failed calls cost $0):** [Start 7-day Pro trial ($0 today, then $29/mo)](https://suprsonic.ai/app/subscription?plan=pro&sent_by=instagram_suprsonic&screen_hint=signup) | [$9 Starter Pack (500 cr)](https://suprsonic.ai/get-api-key?buy_pack=starter_500&utm_source=github&utm_medium=instagram_suprsonic) | [$29 Developer Pack (2,500 cr)](https://suprsonic.ai/get-api-key?buy_pack=dev_29&utm_source=github&utm_medium=instagram_suprsonic) | [$290 Pro Annual Pass (24,000 cr)](https://suprsonic.ai/get-api-key?buy_pack=annual_pro_290&utm_source=github&utm_medium=instagram_suprsonic)

## Direct S3 / R2 Delivery, 50 Clips for 3 Credits & Credit Packs

- **Direct S3 / Cloudflare R2 / GCS upload (`upload_url`):** Stream finished MP4, MP3, or M4A files straight into your bucket with zero local disk or server egress (`npm install youtube-to-s3` or `npm install youtube-to-r2` or `pip install youtube-to-s3`).
- **Frame-accurate clipping (`start_seconds` / `end_seconds`):** Cut up to **50 clips from one video within 24 hours for 3 credits total** (`npm install video-clip-suprsonic`).
- **Hosted Video MCP (Claude, Codex, Cursor, ChatGPT):** `https://suprsonic.ai/v1/mcp/video` ([Setup](https://suprsonic.ai/mcp?utm_source=github&utm_medium=readme&utm_campaign=instagram-gh)).
- **Prepaid packs (valid 12 months, no subscription) & Pro plan (failed calls cost 0 credits):**
  - [Starter Pack ($9 once, 500 credits)](https://suprsonic.ai/get-api-key?buy_pack=starter_500&utm_source=github&utm_medium=readme&utm_campaign=instagram-gh): ~166 MP4s or 250 audio files
  - [Builder Pack ($25 once, 2,000 credits)](https://suprsonic.ai/get-api-key?buy_pack=builder_2000&utm_source=github&utm_medium=readme&utm_campaign=instagram-gh): ~666 MP4s or 1,000 audio files
  - [Pro Plan ($29/mo, 2,000 credits/mo, 7-day free trial)](https://suprsonic.ai/plans?plan=pro&utm_source=github&utm_medium=readme&utm_campaign=instagram-gh)
