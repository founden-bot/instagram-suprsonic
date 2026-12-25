export declare const VERSION: string;
export declare const DEFAULT_BASE_URL: string;
export declare const KEY_URL: string;

export interface BaseOptions {
  apiKey?: string;
  baseUrl?: string;
  fetchImpl?: typeof fetch;
}

export interface DownloadReelOptions extends BaseOptions {
  quality?: "360" | "480" | "720" | "1080" | "best";
  format?: "mp4" | "mp3" | "m4a";
  startSeconds?: number;
  endSeconds?: number;
  webhookUrl?: string;
  outputDir?: string;
  outputPath?: string;
  maxWaitMs?: number;
  sleepImpl?: (ms: number) => Promise<void>;
}

export interface ReelDownloadResult {
  status: string;
  downloadUrl: string | null;
  expiresAt: string | null;
  filename: string | null;
  filesizeMb: number | null;
  durationSeconds: number | null;
  quality: string;
  format: string;
  title: string | null;
  jobId: string | null;
  creditsUsed: number;
  savedPath: string | null;
}

export interface TranscribeReelOptions extends BaseOptions {
  language?: string;
  speakerLabels?: boolean;
  maxWaitMs?: number;
  sleepImpl?: (ms: number) => Promise<void>;
}

export interface ReelTranscriptResult {
  text: string;
  language: string | null;
  durationSeconds: number | null;
  utterances: Array<Record<string, unknown>>;
  title: string | null;
  creditsUsed: number;
}

export interface GenerateSubtitlesOptions extends BaseOptions {
  format?: "srt" | "vtt";
  language?: string;
}

export interface ReelSubtitlesResult {
  format: "srt" | "vtt";
  subtitles: string;
  language: string | null;
  creditsUsed: number;
}

export declare function downloadReel(urlOrShortcode: string, options?: DownloadReelOptions): Promise<ReelDownloadResult>;
export declare function getReelInfo(urlOrShortcode: string, options?: BaseOptions): Promise<Record<string, unknown> & { creditsUsed: number }>;
export declare function transcribeReel(urlOrShortcode: string, options?: TranscribeReelOptions): Promise<ReelTranscriptResult>;
export declare function generateSubtitles(urlOrShortcode: string, options?: GenerateSubtitlesOptions): Promise<ReelSubtitlesResult>;
