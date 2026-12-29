import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { downloadReel, generateSubtitles, getReelInfo, instagramGetUrl, transcribeReel } from "../index.js";

test("downloadReel normalizes shortcodes, polls processing jobs, and saves bytes to disk", async () => {
  const calls = [];
  const fetchImpl = async (url, init) => {
    calls.push({ url, body: init?.body ? JSON.parse(init.body) : null, ua: init?.headers?.["User-Agent"] });
    if (url.endsWith("/v1/video/download") && calls.length === 1) {
      return new Response(
        JSON.stringify({ success: true, data: { status: "processing", job_id: "ig_1", retry_after_seconds: 0 }, credits_used: 0 }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    }
    if (url.endsWith("/v1/video/download") && calls.length === 2) {
      return new Response(
        JSON.stringify({
          success: true,
          data: {
            status: "done",
            job_id: "ig_1",
            download_url: "https://cdn.example/reel.mp4",
            filename: "reel.mp4",
            quality: "720",
            format: "mp4",
            title: "Test Reel",
          },
          credits_used: 3,
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    }
    return new Response("MP4BYTES", { status: 200 });
  };

  const dir = await mkdtemp(join(tmpdir(), "ig-suprsonic-"));
  try {
    const res = await downloadReel("DhBfSXbytUV", {
      apiKey: "omk_test",
      outputDir: dir,
      fetchImpl,
      sleepImpl: async () => {},
    });
    assert.equal(calls[0].body.url, "https://www.instagram.com/reel/DhBfSXbytUV/");
    assert.match(calls[0].ua, /^instagram-suprsonic\//);
    assert.equal(calls[1].body.job_id, "ig_1");
    assert.equal(res.creditsUsed, 3);
    assert.equal(res.savedPath, join(dir, "reel.mp4"));
    assert.equal(await readFile(res.savedPath, "utf8"), "MP4BYTES");
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("transcribeReel, getReelInfo, and generateSubtitles call the expected endpoints", async () => {
  const endpoints = [];
  const fetchImpl = async (url) => {
    endpoints.push(new URL(url).pathname);
    if (url.endsWith("/v1/video/info")) {
      return new Response(JSON.stringify({ success: true, data: { title: "Demo Reel" }, credits_used: 1 }));
    }
    if (url.endsWith("/v1/audio/transcribe")) {
      return new Response(JSON.stringify({ success: true, data: { text: "Hello from the reel", language: "en" }, credits_used: 3 }));
    }
    return new Response(JSON.stringify({ success: true, data: { srt: "1\n00:00:00,000 --> 00:00:02,000\nHello" }, credits_used: 2 }));
  };

  const info = await getReelInfo("https://www.instagram.com/reel/abc/", { apiKey: "omk_test", fetchImpl });
  assert.equal(info.title, "Demo Reel");

  const tr = await transcribeReel("https://www.instagram.com/reel/abc/", { apiKey: "omk_test", fetchImpl });
  assert.equal(tr.text, "Hello from the reel");

  const sub = await generateSubtitles("https://www.instagram.com/reel/abc/", { apiKey: "omk_test", format: "srt", fetchImpl });
  assert.match(sub.subtitles, /00:00:00,000/);

  assert.deepEqual(endpoints, ["/v1/video/info", "/v1/audio/transcribe", "/v1/subtitles/generate"]);
});

test("HTTP 402 surfaces the signed payment_url directly in the error message", async () => {
  const fetchImpl = async () =>
    new Response(
      JSON.stringify({
        success: false,
        error: {
          title: "Insufficient credits",
          detail: "This call needs 3 credits and your Suprsonic account has 0 left.",
          payment_url: "https://suprsonic.ai/api/subscription/pack-pay/signed_tok",
        },
      }),
      { status: 402, headers: { "Content-Type": "application/json" } },
    );

  await assert.rejects(
    () => downloadReel("https://www.instagram.com/reel/abc/", { apiKey: "omk_test", fetchImpl }),
    (err) => {
      assert.equal(err.status, 402);
      assert.equal(err.paymentUrl, "https://suprsonic.ai/api/subscription/pack-pay/signed_tok");
      assert.match(err.message, /pack-pay\/signed_tok/);
      return true;
    },
  );
});

test("instagramGetUrl answers in the shape of instagram-url-direct and guesses nothing", async () => {
  const asked = [];
  const answer = (data) => async (url, init) => {
    asked.push(JSON.parse(init.body));
    return new Response(JSON.stringify({ success: true, data: { status: "done", download_url: "https://cdn.example/v.mp4", ...data }, credits_used: 3 }));
  };
  const url = "https://www.instagram.com/tv/CdmYaq3LAYo/";
  const res = await instagramGetUrl(url, {
    apiKey: "omk_test",
    fetchImpl: answer({ title: "Video by humorezoeirabr", thumbnail_url: "https://cdn.example/t.jpg" }),
  });
  assert.deepEqual(asked, [{ url, quality: "best", format: "mp4" }]);
  assert.equal(res.results_number, 1);
  assert.deepEqual(res.url_list, ["https://cdn.example/v.mp4"]);
  assert.equal(res.post_info.owner_username, "humorezoeirabr");
  assert.equal(res.post_info.likes, null);
  assert.deepEqual(Object.keys(res.media_details[0]), ["type", "dimensions", "video_view_count", "url", "thumbnail"]);
  assert.equal(res.media_details[0].thumbnail, "https://cdn.example/t.jpg");

  const other = await instagramGetUrl(url, { apiKey: "omk_test", fetchImpl: answer({ title: "My holiday" }) });
  assert.equal(other.post_info.owner_username, null);

  const photo = async () => new Response(JSON.stringify({ success: false, error: { code: "no_video", message: "No video found at this URL." } }), { status: 400 });
  await assert.rejects(instagramGetUrl(url, { apiKey: "omk_test", fetchImpl: photo }), { code: "no_video" });
});
