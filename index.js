/**
 * Instagram Reels & video download API client for Node.js (MP4, MP3/M4A audio, metadata, transcription, SRT/VTT subtitles).
 * Zero runtime dependencies: runs on Node 18+ fetch with no Instagram login, no cookies, no headless browser, and no proxies.
 */

import { createWriteStream, readFileSync } from "node:fs";
import { mkdir } from "node:fs/promises";
import { homedir } from "node:os";
import { basename, join } from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";

export const VERSION = "0.1.6";
export const DEFAULT_BASE_URL = "https://suprsonic.ai";
export const KEY_URL =
  "https://suprsonic.ai/get-api-key?utm_source=instagram-suprsonic&utm_medium=npm";

const USER_AGENT = `instagram-suprsonic/${VERSION}`;

function savedKey() {
  try {
    const root = (process.env.XDG_CONFIG_HOME || "").trim() || join(homedir(), ".config");
    return readFileSync(join(root, "suprsonic", "key"), "utf8").trim();
  } catch {
    return "";
  }
}

function resolveKey(apiKey) {
  const key = (apiKey ?? process.env.SUPRSONIC_API_KEY ?? savedKey()).trim();
  if (!key) {
    throw new Error(
      `Run \`npx suprsonic-ai-sdk login\` or \`uvx suprsonic login\` (25 free credits, no card, saves ~/.config/suprsonic/key), set SUPRSONIC_API_KEY, or pass { apiKey }. Key page: ${KEY_URL}`,
    );
  }
  return key;
}

function normalizeBase(baseUrl) {
  return (baseUrl ?? DEFAULT_BASE_URL).replace(/\/+$/, "");
}

function normalizeReelUrl(urlOrShortcode) {
  const trimmed = String(urlOrShortcode ?? "").trim();
  if (!trimmed) {
    throw new Error("Pass an Instagram Reel URL or shortcode.");
  }
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }
  return `https://www.instagram.com/reel/${trimmed.replace(/^\/+|\/+$/g, "")}/`;
}

async function postJson(endpoint, body, { apiKey, baseUrl, fetchImpl = globalThis.fetch } = {}) {
  const key = resolveKey(apiKey);
  const url = `${normalizeBase(baseUrl)}${endpoint}`;
  const response = await fetchImpl(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
      "User-Agent": USER_AGENT,
    },
    body: JSON.stringify(body),
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok || !payload?.success) {
    const err = payload?.error ?? payload?.detail ?? {};
    const errObj = typeof err === "object" && err !== null ? err : { message: String(err) };
    const baseMsg = errObj.message || errObj.detail || errObj.title || `HTTP ${response.status}`;
    const payUrl = errObj.payment_url || null;
    const alt = errObj.alternative_action || null;
    let message = baseMsg;
    if (payUrl && !message.includes(payUrl)) {
      message = `${message} (${payUrl})`;
    } else if (alt && !message.includes(alt)) {
      message = `${message} ${alt}`;
    }
    const error = new Error(message);
    error.status = response.status;
    error.code = errObj.code ?? null;
    error.paymentUrl = payUrl;
    throw error;
  }
  return payload;
}

async function sleep(ms) {
  await new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Download a public Instagram Reel or video post as MP4 (3 credits) or extract audio as MP3/M4A (2 credits).
 * Automatically polls when the download is queued or retrying. Pass `outputDir` or `outputPath` to save to disk.
 * Private, deleted, or login-only posts return a clear error and cost 0 credits.
 */
export async function downloadReel(urlOrShortcode, options = {}) {
  const {
    quality = "720",
    format = "mp4",
    startSeconds,
    endSeconds,
    webhookUrl,
    outputDir,
    outputPath,
    maxWaitMs = 10 * 60 * 1000,
    apiKey,
    baseUrl,
    fetchImpl = globalThis.fetch,
    sleepImpl = sleep,
  } = options;

  const url = normalizeReelUrl(urlOrShortcode);
  const requestBody = { url, quality, format };
  if (startSeconds !== undefined) requestBody.start_seconds = startSeconds;
  if (endSeconds !== undefined) requestBody.end_seconds = endSeconds;
  if (webhookUrl !== undefined) requestBody.webhook_url = webhookUrl;

  let payload = await postJson("/v1/video/download", requestBody, { apiKey, baseUrl, fetchImpl });
  let data = payload.data ?? {};
  const deadline = Date.now() + maxWaitMs;

  while (!webhookUrl && data.status === "processing" && data.job_id) {
    if (Date.now() >= deadline) {
      throw new Error(`Instagram Reel download timed out while processing (job_id: ${data.job_id})`);
    }
    const waitSeconds = Number(data.retry_after_seconds ?? 5);
    await sleepImpl(Math.max(0, Math.min(waitSeconds * 1000, deadline - Date.now())));
    payload = await postJson("/v1/video/download", { job_id: data.job_id }, { apiKey, baseUrl, fetchImpl });
    data = payload.data ?? {};
  }

  let savedPath = null;
  if ((outputDir || outputPath) && data.download_url) {
    const target = outputPath || join(outputDir, basename(data.filename || `instagram-reel.${format}`));
    if (outputDir) await mkdir(outputDir, { recursive: true });
    const fileResp = await fetchImpl(data.download_url, { headers: { "User-Agent": USER_AGENT } });
    if (!fileResp.ok || !fileResp.body) {
      throw new Error(`Failed to fetch Instagram Reel bytes: HTTP ${fileResp.status}`);
    }
    await pipeline(Readable.fromWeb(fileResp.body), createWriteStream(target));
    savedPath = target;
  }

  return {
    status: data.status ?? "done",
    downloadUrl: data.download_url ?? null,
    expiresAt: data.expires_at ?? null,
    filename: data.filename ?? null,
    filesizeMb: data.filesize_mb ?? null,
    durationSeconds: data.duration_seconds ?? null,
    quality: data.quality ?? quality,
    format: data.format ?? format,
    title: data.title ?? null,
    thumbnailUrl: data.thumbnail_url ?? null,
    jobId: data.job_id ?? null,
    creditsUsed: payload.credits_used ?? 0,
    savedPath,
  };
}

/**
 * Inspect a public Instagram Reel or video post's metadata (1 credit; 0 if unavailable).
 */
export async function getReelInfo(urlOrShortcode, options = {}) {
  const { apiKey, baseUrl, fetchImpl } = options;
  const url = normalizeReelUrl(urlOrShortcode);
  const payload = await postJson("/v1/video/info", { url }, { apiKey, baseUrl, fetchImpl });
  return { ...payload.data, creditsUsed: payload.credits_used ?? 0 };
}

/**
 * Transcribe a public Instagram Reel directly from its URL with timestamps and optional speaker labels.
 * 3 credits for the first 10 minutes (+1 credit per extra 2 minutes); 0 credits if unavailable.
 */
export async function transcribeReel(urlOrShortcode, options = {}) {
  const {
    language,
    speakerLabels = true,
    maxWaitMs = 10 * 60 * 1000,
    apiKey,
    baseUrl,
    fetchImpl = globalThis.fetch,
    sleepImpl = sleep,
  } = options;

  const url = normalizeReelUrl(urlOrShortcode);
  const body = { audio_url: url, speaker_labels: speakerLabels };
  if (language) body.language = language;

  let payload = await postJson("/v1/audio/transcribe", body, { apiKey, baseUrl, fetchImpl });
  let data = payload.data ?? {};
  const deadline = Date.now() + maxWaitMs;

  while (data.status === "processing") {
    if (Date.now() >= deadline) {
      throw new Error("Instagram Reel transcription timed out while processing");
    }
    const waitSeconds = Number(data.retry_after_seconds ?? 5);
    await sleepImpl(Math.max(0, Math.min(waitSeconds * 1000, deadline - Date.now())));
    payload = await postJson("/v1/audio/transcribe", body, { apiKey, baseUrl, fetchImpl });
    data = payload.data ?? {};
  }

  return {
    text: data.text ?? data.transcript ?? "",
    language: data.language ?? null,
    durationSeconds: data.duration_seconds ?? data.duration ?? null,
    utterances: data.utterances ?? [],
    title: data.title ?? null,
    creditsUsed: payload.credits_used ?? 0,
  };
}

/**
 * Generate SRT or WebVTT subtitles directly from a public Instagram Reel URL (2 credits up to 10 minutes).
 */
export async function generateSubtitles(urlOrShortcode, options = {}) {
  const { format = "srt", language, apiKey, baseUrl, fetchImpl } = options;
  const url = normalizeReelUrl(urlOrShortcode);
  const body = { url, format };
  if (language) body.language = language;
  const payload = await postJson("/v1/subtitles/generate", body, { apiKey, baseUrl, fetchImpl });
  return {
    format,
    subtitles: payload.data?.subtitles ?? payload.data?.srt ?? payload.data?.vtt ?? payload.data?.content ?? "",
    language: payload.data?.language ?? null,
    creditsUsed: payload.credits_used ?? 0,
  };
}

/**
 * The call of `instagram-url-direct`, with the answer in the same shape: change the import and the rest of your code stays.
 * The address in `url_list` is a finished MP4 that works for an hour. What Suprsonic does not read is null, never a guess.
 * A photo-only, private or deleted post throws and costs nothing.
 */
export async function instagramGetUrl(url, options = {}) {
  const video = await downloadReel(url, { quality: "best", ...options });
  const owner = /^Video by (\S+)$/.exec(video.title ?? "");
  return {
    results_number: 1,
    url_list: [video.downloadUrl],
    post_info: {
      owner_username: owner ? owner[1] : null,
      owner_fullname: null,
      is_verified: null,
      is_private: false,
      likes: null,
      is_ad: null,
    },
    media_details: [
      { type: "video", dimensions: null, video_view_count: null, url: video.downloadUrl, thumbnail: video.thumbnailUrl },
    ],
  };
}
