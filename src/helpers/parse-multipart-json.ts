/**
 * Convierte campos JSON enviados como string en multipart/form-data a objeto.
 * Usar en @Transform antes de @IsObject() (p. ej. translations).
 */
export function parseMultipartJsonField(value: unknown): unknown {
    if (!value) {
        return undefined;
    }

    if (typeof value === "string") {
        const trimmed = value.trim();
        if (!trimmed) {
            return undefined;
        }
        try {
            return JSON.parse(trimmed);
        } catch {
            return value;
        }
    }

    return value;
}
