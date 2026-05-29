export abstract class FileStorageStrategy {
    abstract upload(
        file: Buffer,
        filename: string,
        mimetype: string,
        category?: string
    ): Promise<string>;
    abstract download(fileId: string): Promise<Buffer>;
    abstract delete(fileId: string): Promise<void>;
    /**
     * Refreshes the authentication token if applicable.
     * For strategies that don't use tokens, this is a no-op.
     */
    async refreshToken(): Promise<void> {
        // Default implementation: no-op
        // Override in strategies that need token refresh
    }
}
