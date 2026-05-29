#!/usr/bin/env node
/**
 * Mantiene vivo el refresh token de Google Drive llamando a getAccessToken().
 * Pensado para GitLab CI scheduled pipeline (sin réplicas de profile-service).
 *
 * Variables de entorno requeridas:
 *   GOOGLE_DRIVE_CLIENT_ID
 *   GOOGLE_DRIVE_CLIENT_SECRET
 *   GOOGLE_DRIVE_REFRESH_TOKEN
 *
 * Opcional (verifica acceso al folder raíz):
 *   GOOGLE_DRIVE_ROOT_FOLDER_ID
 */

async function main() {
    const { OAuth2Client } = await import("google-auth-library");
    const { google } = await import("googleapis");
    const clientId = process.env.GOOGLE_DRIVE_CLIENT_ID?.trim();
    const clientSecret = process.env.GOOGLE_DRIVE_CLIENT_SECRET?.trim();
    const refreshToken = process.env.GOOGLE_DRIVE_REFRESH_TOKEN?.trim();
    const rootFolderId = process.env.GOOGLE_DRIVE_ROOT_FOLDER_ID?.trim();

    if (!clientId || !clientSecret || !refreshToken) {
        console.error(
            "Faltan GOOGLE_DRIVE_CLIENT_ID, GOOGLE_DRIVE_CLIENT_SECRET o GOOGLE_DRIVE_REFRESH_TOKEN"
        );
        process.exit(1);
    }

    const oauth2Client = new OAuth2Client(clientId, clientSecret);
    oauth2Client.setCredentials({ refresh_token: refreshToken });

    const tokenResponse = await oauth2Client.getAccessToken();
    const accessToken = typeof tokenResponse === "string" ? tokenResponse : tokenResponse?.token;

    if (!accessToken) {
        console.error(
            "No se obtuvo access token. El refresh token puede estar vencido o revocado."
        );
        console.error(
            "Regenerá con: node get-google-drive-refresh-token.js y actualizá GitLab CI + Azure."
        );
        process.exit(1);
    }

    console.log("Access token obtenido correctamente (refresh token válido).");

    if (rootFolderId) {
        const drive = google.drive({ version: "v3", auth: oauth2Client });
        const meta = await drive.files.get({
            fileId: rootFolderId,
            fields: "id, name",
        });
        console.log(`Carpeta raíz OK: ${meta.data.name ?? meta.data.id}`);
    }

    console.log("Google Drive token refresh completado.");
}

main().catch(err => {
    const message = err?.response?.data?.error_description || err?.message || String(err);
    console.error(`Error: ${message}`);
    process.exit(1);
});
