import {
    CORRELATION_ID_HEADER,
    CORRELATION_ID_HEADER_VALUE,
} from "src/correlation_id/correlation_id.middleware";

export function setHeaders(token: string, timeout: number = 0): object {
    const headers = {
        "Content-Type": "application/json",
        "Cache-Control": "no-cache",
        Authorization: `Bearer ${token}`,
        timeout: timeout,
        "trace-id": CORRELATION_ID_HEADER_VALUE,
    };
    headers[`${CORRELATION_ID_HEADER.toLowerCase()}`] = CORRELATION_ID_HEADER_VALUE;
    return headers;
}
