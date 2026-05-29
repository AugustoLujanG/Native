#!/usr/bin/env node

/**
 * Script para obtener el Refresh Token de Google Drive OAuth 2.0
 *
 * IMPORTANTE: Debes autorizar con la cuenta que tiene el folder donde quieres subir archivos.
 * En este caso: native.antarcticans.file@gmail.com
 *
 * Uso:
 *   1. Ejecuta: npm run get-google-refresh-token
 *   2. Ingresa tus credenciales OAuth del proyecto de Google Cloud Console
 *   3. Abre la URL en el navegador y autoriza con native.antarcticans.file@gmail.com
 *   4. El script capturará automáticamente el código de autorización
 */

const { google } = require("googleapis");
const readline = require("readline");
const http = require("http");
const url = require("url");

const SCOPES = [
    "https://www.googleapis.com/auth/drive",
    "https://www.googleapis.com/auth/calendar.events",
];
const REDIRECT_URI = "http://localhost:3000/oauth2callback";

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
});

function question(query) {
    return new Promise(resolve => rl.question(query, resolve));
}

async function getRefreshToken() {
    try {
        console.log("\n=== Obtener Refresh Token de Google Drive OAuth 2.0 ===\n");
        console.log(
            "⚠️  IMPORTANTE: Debes autorizar con la cuenta que tiene el folder donde quieres subir archivos."
        );
        console.log("   En este caso: native.antarcticans.file@gmail.com\n");

        // Solicitar credenciales
        const clientId = await question("Ingresa tu Client ID: ");
        const clientSecret = await question("Ingresa tu Client Secret: ");

        if (!clientId || !clientSecret) {
            console.error("\n❌ Error: Client ID y Client Secret son requeridos");
            process.exit(1);
        }

        // Crear cliente OAuth2
        const oauth2Client = new google.auth.OAuth2(clientId, clientSecret, REDIRECT_URI);

        // Generar URL de autorización
        const authUrl = oauth2Client.generateAuthUrl({
            access_type: "offline",
            scope: SCOPES,
            prompt: "consent", // Forzar consent para obtener refresh token
        });

        // Start a local server to catch the redirect
        const server = http.createServer(async (req, res) => {
            const requestUrl = url.parse(req.url, true);
            if (requestUrl.pathname === "/oauth2callback" && requestUrl.query.code) {
                const code = requestUrl.query.code;
                res.writeHead(200, { "Content-Type": "text/html" });
                res.end(
                    "<html><body><h1>✅ ¡Autorización exitosa!</h1><p>Puedes cerrar esta ventana.</p></body></html>"
                );
                server.close(); // Close the server once the code is received

                try {
                    const { tokens } = await oauth2Client.getToken(code);
                    const refreshToken = tokens.refresh_token;

                    if (!refreshToken) {
                        console.error(
                            "\n❌ Error: No se obtuvo refresh token. " +
                                "Asegúrate de que 'prompt: consent' esté habilitado y que revoques " +
                                "autorizaciones previas si es necesario."
                        );
                        process.exit(1);
                    }

                    console.log("\n✅ ¡Éxito! Aquí están tus tokens:");
                    console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
                    console.log("📌 REFRESH TOKEN (guarda este valor):");
                    console.log(`   ${refreshToken}`);
                    console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
                    console.log("\n💡 Configura estas variables de entorno:");
                    console.log(`   GOOGLE_DRIVE_CLIENT_ID=${clientId}`);
                    console.log(`   GOOGLE_DRIVE_CLIENT_SECRET=${clientSecret}`);
                    console.log(`   GOOGLE_DRIVE_REFRESH_TOKEN=${refreshToken}`);
                    console.log("\n📝 Nota: El folder ID debe ser de la cuenta que autorizó:");
                    console.log("   Ejecuta: npm run get-google-folder-id");
                    console.log("   para obtener el folder ID correcto.\n");

                    rl.close();
                } catch (error) {
                    console.error("\n❌ Error intercambiando código por tokens:", error.message);
                    if (error.response) {
                        console.error("Detalles:", error.response.data);
                    }
                    rl.close();
                    process.exit(1);
                }
            } else if (requestUrl.pathname === "/oauth2callback" && requestUrl.query.error) {
                res.writeHead(200, { "Content-Type": "text/html" });
                res.end(
                    `<html><body><h1>❌ Error de autorización</h1><p>${requestUrl.query.error}</p></body></html>`
                );
                console.error("\n❌ Error de autorización:", requestUrl.query.error);
                server.close();
                rl.close();
                process.exit(1);
            } else {
                res.writeHead(404);
                res.end("Not Found");
            }
        });

        server.listen(3000, () => {
            console.log(`\n🌐 Servidor local escuchando en ${REDIRECT_URI}`);
            console.log("\n📋 Pasos a seguir:");
            console.log("   1. Abre esta URL en tu navegador:");
            console.log(`\n      ${authUrl}\n`);
            console.log(
                "   2. Asegúrate de iniciar sesión con: native.antarcticans.file@gmail.com"
            );
            console.log("   3. Autoriza el acceso (Drive y Calendar)");
            console.log("   4. El script capturará automáticamente el código de autorización\n");
        });
    } catch (error) {
        console.error("\n❌ Error:", error.message);
        rl.close();
        process.exit(1);
    }
}

// Ejecutar script
getRefreshToken();
