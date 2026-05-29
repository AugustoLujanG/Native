import { DATABASE_CONNECTION } from "src/constants";
import { DataSource } from "typeorm";

export const databaseProviders = [
    {
        provide: DATABASE_CONNECTION,
        useFactory: (dataSource: DataSource) => dataSource,
        inject: [DataSource],
    },
];
