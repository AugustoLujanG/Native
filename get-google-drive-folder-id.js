#!/usr/bin/env node

/**
 * Script para obtener el Folder ID de Google Drive
 * 
 * Uso:
 *   1. Ejecuta: node get-google-drive-folder-id.js
 *   2. Ingresa tus credenciales OAuth
 *   3. El script listará tus folders y te permitirá obtener el ID
 */

const { google } = require("googleapis");
const readline = require("readline");

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
});

function question(query) {
    return new Promise(resolve => rl.question(query, resolve));
}

async function getFolderId() {
    try {
        console.log("\n=== Obtener Folder ID de Google Drive ===\n");

        // Solicitar credenciales
        const clientId = await question("Ingresa tu Client ID: ");
        const clientSecret = await question("Ingresa tu Client Secret: ");
        const refreshToken = await question("Ingresa tu Refresh Token: ");

        if (!clientId || !clientSecret || !refreshToken) {
            console.error("\n❌ Error: Todas las credenciales son requeridas");
            process.exit(1);
        }

        // Crear cliente OAuth2
        const oauth2Client = new google.auth.OAuth2(clientId, clientSecret);
        oauth2Client.setCredentials({
            refresh_token: refreshToken,
        });

        const drive = google.drive({ version: "v3", auth: oauth2Client });

        console.log("\n📋 Opciones:");
        console.log("1. Usar 'root' (Mi unidad principal)");
        console.log("2. Listar folders y obtener ID de uno existente");
        console.log("3. Crear un nuevo folder y obtener su ID\n");

        const option = await question("Selecciona una opción (1/2/3): ");

        if (option === "1") {
            console.log("\n✅ Usarás 'root' como folder raíz");
            console.log("   Folder ID: root");
            console.log("\n💡 Configura esta variable de entorno:");
            console.log("   GOOGLE_DRIVE_ROOT_FOLDER_ID=root\n");
            rl.close();
            return;
        }

        if (option === "2") {
            console.log("\n📂 Listando folders en tu Google Drive...\n");

            const response = await drive.files.list({
                q: "mimeType='application/vnd.google-apps.folder' and trashed=false",
                fields: "files(id, name, parents)",
                pageSize: 50,
            });

            if (!response.data.files || response.data.files.length === 0) {
                console.log("❌ No se encontraron folders en tu Drive.");
                console.log("   Usa la opción 3 para crear uno nuevo.\n");
                rl.close();
                return;
            }

            console.log("Folders encontrados:\n");
            response.data.files.forEach((file, index) => {
                console.log(`${index + 1}. ${file.name}`);
                console.log(`   ID: ${file.id}`);
                console.log("");
            });

            const folderIndex = await question(
                `Selecciona el número del folder (1-${response.data.files.length}): `
            );
            const selectedFolder = response.data.files[parseInt(folderIndex) - 1];

            if (!selectedFolder) {
                console.error("\n❌ Folder inválido");
                rl.close();
                return;
            }

            console.log("\n✅ Folder seleccionado:");
            console.log(`   Nombre: ${selectedFolder.name}`);
            console.log(`   ID: ${selectedFolder.id}`);
            console.log("\n💡 Configura esta variable de entorno:");
            console.log(`   GOOGLE_DRIVE_ROOT_FOLDER_ID=${selectedFolder.id}\n`);
        }

        if (option === "3") {
            const folderName = await question("Ingresa el nombre del nuevo folder: ");

            if (!folderName) {
                console.error("\n❌ El nombre del folder es requerido");
                rl.close();
                return;
            }

            console.log("\n📁 Creando folder...");

            const folder = await drive.files.create({
                requestBody: {
                    name: folderName,
                    mimeType: "application/vnd.google-apps.folder",
                },
                fields: "id, name",
            });

            console.log("\n✅ Folder creado exitosamente:");
            console.log(`   Nombre: ${folder.data.name}`);
            console.log(`   ID: ${folder.data.id}`);
            console.log("\n💡 Configura esta variable de entorno:");
            console.log(`   GOOGLE_DRIVE_ROOT_FOLDER_ID=${folder.data.id}\n`);
        }

        rl.close();
    } catch (error) {
        console.error("\n❌ Error:", error.message);
        if (error.response) {
            console.error("Detalles:", error.response.data);
        }
        rl.close();
        process.exit(1);
    }
}

// Ejecutar script
getFolderId();



