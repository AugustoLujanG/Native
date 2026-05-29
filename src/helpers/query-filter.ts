import { InvalidFilterError } from "src/errors/domain.error";
import { PaginationQueryDTO } from "src/pagination/pagination.dto";
import {
    Between,
    ILike,
    In,
    LessThan,
    LessThanOrEqual,
    Like,
    MoreThan,
    MoreThanOrEqual,
    Not,
    ObjectLiteral,
    Raw,
    Repository,
} from "typeorm";
import { ParsedQuery } from "./interfaces/query-filter.interface";

const OPERATORS = {
    gt: MoreThan,
    gte: MoreThanOrEqual,
    lt: LessThan,
    lte: LessThanOrEqual,
    ne: Not,
    in: In,
    eq: (value: any) => value,
    like: (value: any) => Like(value),
    ilike: (value: any) => ILike(value),
} as const;

export function escapeLike(value: string): string {
    return value.replaceAll("%", String.raw`\%`).replaceAll("_", String.raw`\_`);
}

function parseValue(comparison: string, value: any) {
    const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
    const dateTimeRegex = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d*)?(?:[+-]\d{2}:\d{2}|Z)?$/;

    if (comparison === "in") {
        return Array.isArray(value) ? value : value.split(",").map((item: any) => item.trim());
    }

    if (dateTimeRegex.test(value)) {
        return new Date(value);
    }

    if (dateRegex.test(value)) {
        const date = new Date(value);
        if (comparison === "lt" || comparison === "lte") {
            date.setHours(23, 59, 59, 999);
        }
        return date;
    }

    if (comparison === "like" || comparison === "ilike") {
        return `%${escapeLike(String(value))}%`;
    }

    if (Number(value)) {
        return Number(value);
    }

    return value;
}

function parseQueryComparisons(queryFilters: any) {
    const byField: Record<string, Record<string, any>> = {};

    const plainKeys: Record<string, any> = {};

    for (const filterKey in queryFilters) {
        const lastUnderscoreIndex = filterKey.lastIndexOf("_");

        if (lastUnderscoreIndex === -1) {
            plainKeys[filterKey] = queryFilters[filterKey];
            continue;
        }

        const field = filterKey.substring(0, lastUnderscoreIndex);
        const comparison = filterKey.substring(lastUnderscoreIndex + 1) as keyof typeof OPERATORS;

        if (OPERATORS[comparison]) {
            const parsedValue = parseValue(comparison, queryFilters[filterKey]);

            if (!byField[field]) {
                byField[field] = {};
            }

            byField[field][comparison] = parsedValue;
        } else {
            plainKeys[filterKey] = queryFilters[filterKey];
        }
    }

    const parsedQuery: Record<string, any> = { ...plainKeys };

    const singleOpOrder: (keyof typeof OPERATORS)[] = [
        "gte",
        "lte",
        "gt",
        "lt",
        "ne",
        "in",
        "eq",
        "like",
        "ilike",
    ];

    for (const field of Object.keys(byField)) {
        const ops = byField[field];

        const hasRange = ops.gte != null && ops.lte != null;

        if (hasRange) {
            parsedQuery[field] = Between(ops.gte, ops.lte);
        } else {
            const opKey = singleOpOrder.find(k => ops[k] != null);

            if (opKey && opKey in OPERATORS) {
                const op = OPERATORS[opKey as keyof typeof OPERATORS];

                parsedQuery[field] = typeof op === "function" ? op(ops[opKey]) : op;
            }
        }
    }

    return parsedQuery;
}

function getEntityFields<T extends ObjectLiteral>(repository: Repository<T>): string[] {
    const metadata = repository.metadata;

    const fromColumns = metadata.columns.flatMap(column => [
        column.propertyName,
        column.databaseName,
    ]);

    const fromRelations = metadata.relations.map(relation => relation.propertyName);

    return [...new Set([...fromColumns, ...fromRelations])];
}

export function parseQuery<T extends ObjectLiteral>(
    repository: Repository<T>,
    filter: object = {},
    paginationQueryDTO?: PaginationQueryDTO
): ParsedQuery {
    const validFields = getEntityFields(repository);

    const transformedFilter = transformToSnakeCase(filter);

    const parsedFilters = parseQueryComparisons(transformedFilter);

    const filtersForORM = nestDottedKeys(parsedFilters);

    for (const filterKey in parsedFilters) {
        const rootKey = filterKey.split(".")[0];
        if (!validFields.includes(rootKey)) {
            throw new InvalidFilterError(
                `Invalid filter key: ${filterKey} is not a valid field in the entity`
            );
        }
    }

    const queryConfig: ParsedQuery = {
        parsedFilters: filtersForORM,
    };

    if (paginationQueryDTO) {
        const page = Math.max(1, paginationQueryDTO.page ?? 1);
        const limit = Math.max(1, paginationQueryDTO.limit ?? 10);
        queryConfig.skip = (page - 1) * limit;
        queryConfig.take = limit;

        if (paginationQueryDTO.sort) {
            const [field, order] = paginationQueryDTO.sort.split(":");
            queryConfig.order = {
                [camelToSnake(field)]: (order?.toUpperCase() as "ASC" | "DESC") || "ASC",
            };
        }
    }

    return queryConfig;
}

function transformToSnakeCase(query: object): object {
    const transformed: Record<string, any> = {};

    for (const [key, value] of Object.entries(query)) {
        const [field, operator] = key.split("_");

        if (operator && operator in OPERATORS) {
            const snakeField = camelToSnake(field);
            transformed[`${snakeField}_${operator}`] = value;
        } else {
            transformed[camelToSnake(key)] = value;
        }
    }

    return transformed;
}

function isCamelCase(str: string): boolean {
    return /^[a-z][a-zA-Z0-9]*(\.[a-zA-Z0-9]+)*$/.test(str);
}

function camelToSnake(str: string): string {
    if (!isCamelCase(str)) {
        throw new InvalidFilterError(`String '${str}' must be in camelCase`);
    }

    return str
        .split(".")
        .map(part => part.replaceAll(/([A-Z])/g, "_$1").toLowerCase())
        .join(".");
}

function nestDottedKeys(flat: Record<string, any>): Record<string, any> {
    type Acc = [Array<[string, any]>, Record<string, any>];

    const initial: Acc = [[], {}];

    const [withDot, withoutDot] = Object.entries(flat).reduce<Acc>(
        ([dotted, plain], [k, v]) =>
            k.includes(".")
                ? [[...dotted, [k, v] as [string, any]], plain]
                : [dotted, { ...plain, [k]: v }],

        initial
    );

    const nested = withDot.reduce(
        (acc, [k, v]) => {
            const parts = k.split(".");

            const merge = (obj: any, i: number): any =>
                i === parts.length - 1
                    ? { ...obj, [parts[i]]: v }
                    : { ...obj, [parts[i]]: merge(obj?.[parts[i]] ?? {}, i + 1) };

            return merge(acc, 0);
        },
        {} as Record<string, any>
    );

    return { ...withoutDot, ...nested };
}

interface SearchFieldConfig {
    field: string;
    type: "string" | "integer" | "float" | "number";
    relation?: string;
}

interface BuildSearchConditionsOptions {
    needle: string;
    andFilters: Record<string, any>;
    searchFields: SearchFieldConfig[];
    mergeRelation?: (relation: string, extra: Record<string, any>) => Record<string, any>;
}

/**
 * Builds global search (OR) conditions across multiple fields.
 * Supports string fields (with ILike) and integers (cast to text for partial match).
 * Also supports nested relation fields.
 *
 * @param options - Options to build search conditions
 * @returns Array of OR conditions for TypeORM `where`
 *
 * @example
 * ```typescript
 * const conditions = buildSearchConditions({
 *   needle: "test",
 *   andFilters: { status: "active" },
 *   searchFields: [
 *     { field: "name", type: "string" },
 *     { field: "email", type: "string" },
 *     { field: "status_code", type: "integer" },
 *     { field: "mail", type: "string", relation: "profile" }
 *   ],
 *   mergeRelation: (relation, extra) => ({ ...andFilters, [relation]: extra })
 * });
 * ```
 */
export function buildSearchConditions(
    options: BuildSearchConditionsOptions
): Record<string, any>[] {
    const { needle, andFilters, searchFields, mergeRelation } = options;

    if (!needle?.trim()) {
        return [];
    }

    const trimmedNeedle = needle.trim();
    const escapedNeedle = `%${escapeLike(trimmedNeedle)}%`;
    const conditions: Record<string, any>[] = [];

    for (const config of searchFields) {
        const { field, type, relation } = config;

        if (type === "string") {
            if (relation && mergeRelation) {
                // Nested relation field
                const merged = mergeRelation(relation, {
                    [field]: ILike(escapedNeedle),
                });
                conditions.push(merged);
            } else {
                // Direct entity field
                conditions.push({
                    ...andFilters,
                    [field]: ILike(escapedNeedle),
                });
            }
        } else if (type === "integer" || type === "float" || type === "number") {
            // Numeric field: cast to text and use ILike for partial matches
            // Field name must match the column name in the database
            conditions.push({
                ...andFilters,
                [field]: Raw(() => `CAST(${field} AS TEXT) ILIKE :needle`, {
                    needle: escapedNeedle,
                }),
            });
        }
    }

    return conditions;
}
