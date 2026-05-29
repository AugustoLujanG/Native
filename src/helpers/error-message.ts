import { isAxiosError } from "axios";

function messageFromAxiosData(data: unknown): string | undefined {
    if (data && typeof data === "object" && "message" in data) {
        const m = (data as { message: unknown }).message;

        if (typeof m === "string") {
            return m;
        }
    }

    return undefined;
}

export function getErrorMessage(error: unknown): string {
    if (isAxiosError(error)) {
        return messageFromAxiosData(error.response?.data) ?? error.message;
    }

    if (error instanceof Error) {
        return error.message;
    }

    return String(error);
}

/** Para logs donde antes se usaba `JSON.stringify(error.response?.data)` con axios. */
export function getErrorLogDetail(error: unknown): string {
    if (isAxiosError(error)) {
        return JSON.stringify(error.response?.data ?? error.message);
    }

    return getErrorMessage(error);
}
