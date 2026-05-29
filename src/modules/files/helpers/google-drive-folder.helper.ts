import { drive_v3 } from "googleapis";
import { getErrorMessage } from "src/helpers/error-message";

export interface FolderCache {
    [key: string]: string;
}

export function getFolderPath(isImage: boolean, category?: string): string[] {
    const rootFolder = isImage ? "Imagenes" : "Files";
    return category ? [rootFolder, category] : [rootFolder];
}

export async function getOrCreateFolder(
    drive: drive_v3.Drive,
    parentFolderId: string,
    folderName: string,
    cache: FolderCache
): Promise<string> {
    if (!parentFolderId || parentFolderId.trim() === "") {
        throw new Error(
            `Invalid parent folder ID: "${parentFolderId}". Root folder ID must be configured.`
        );
    }

    if (!folderName || folderName.trim() === "") {
        throw new Error(`Invalid folder name: "${folderName}"`);
    }

    const cacheKey = `${parentFolderId}/${folderName}`;

    if (cache[cacheKey]) {
        return cache[cacheKey];
    }

    try {
        const escapedFolderName = folderName.replace(/'/g, "\\'").replace(/"/g, '\\"');

        const existingFolders = await drive.files.list({
            q: `'${parentFolderId}' in parents and name='${escapedFolderName}' and mimeType='application/vnd.google-apps.folder' and trashed=false`,
            fields: "files(id, name)",
        });

        if (existingFolders.data.files && existingFolders.data.files.length > 0) {
            const folderId = existingFolders.data.files[0].id;
            if (folderId) {
                cache[cacheKey] = folderId;
                return folderId;
            }
        }

        const createdFolder = await drive.files.create({
            requestBody: {
                name: folderName,
                mimeType: "application/vnd.google-apps.folder",
                parents: [parentFolderId],
            },
            fields: "id",
        });

        const newFolderId = createdFolder.data.id;

        if (!newFolderId) {
            throw new Error(`Failed to create folder ${folderName}`);
        }

        cache[cacheKey] = newFolderId;

        return newFolderId;
    } catch (error) {
        throw new Error(
            `Error getting or creating folder ${folderName}: ${getErrorMessage(error)}`
        );
    }
}

export async function ensureFolderPath(
    drive: drive_v3.Drive,
    rootFolderId: string,
    folderPath: string[],
    cache: FolderCache
): Promise<string> {
    if (!rootFolderId || rootFolderId.trim() === "") {
        throw new Error(
            `Invalid root folder ID: "${rootFolderId}". GOOGLE_DRIVE_ROOT_FOLDER_ID environment variable must be set to a valid Google Drive folder ID.`
        );
    }

    if (!folderPath || folderPath.length === 0) {
        throw new Error("Folder path cannot be empty");
    }

    let currentFolderId = rootFolderId;

    for (const folderName of folderPath) {
        if (!folderName || folderName.trim() === "") {
            throw new Error(`Invalid folder name in path: "${folderName}"`);
        }

        currentFolderId = await getOrCreateFolder(drive, currentFolderId, folderName, cache);
    }

    return currentFolderId;
}
