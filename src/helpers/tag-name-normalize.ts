/**
 * Normalizes a tag/label/subsection name for storage and matching:
 * trim, collapse spaces, first character uppercase, all following characters lowercase.
 */
export function normalizeTagDisplayName(raw: string): string {
    const t = raw.trim().replace(/\s+/g, " ");

    if (!t) {
        return "";
    }

    return t.charAt(0).toUpperCase() + t.slice(1).toLowerCase();
}
