const MB = 1024 * 1024;

function parsePositiveInt(raw: string | undefined, fallback: number): number {
    if (raw == null || raw.trim() === "") {
        return fallback;
    }
    const n = Number.parseInt(raw, 10);

    return Number.isFinite(n) && n > 0 ? n : fallback;
}

/** Non-video files (image, PDF, etc.). From `MAX_FILE_SIZE_BYTES` in env. */
export function getMaxStandardFileSizeBytes(): number {
    return parsePositiveInt(process.env.MAX_FILE_SIZE_BYTES, 10 * MB);
}

/** `video/*` and endpoints that upload video. From `MAX_VIDEO_FILE_SIZE_BYTES` in env. */
export function getMaxVideoUploadSizeBytes(): number {
    return parsePositiveInt(process.env.MAX_VIDEO_FILE_SIZE_BYTES, 500 * MB);
}
