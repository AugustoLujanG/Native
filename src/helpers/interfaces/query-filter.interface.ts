export interface ParsedQuery {
    parsedFilters: Record<string, any>;
    skip?: number;
    take?: number;
    order?: Record<string, "ASC" | "DESC">;
}
