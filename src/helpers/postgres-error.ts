import { QueryFailedError } from "typeorm";

/** PostgreSQL unique_violation — use to retry find after a race on concurrent INSERT. */
export function isPostgresUniqueViolation(error: unknown): boolean {
    if (!(error instanceof QueryFailedError)) {
        return false;
    }

    const code = (error as QueryFailedError & { driverError?: { code?: string } }).driverError
        ?.code;

    return code === "23505";
}
