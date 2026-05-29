import { ConfigService } from "@nestjs/config";
import * as dotenv from "dotenv";
import * as path from "path";
import { DataSource, DataSourceOptions } from "typeorm";

if (!process.env.DATABASE_URL && process.env.NODE_ENV !== "production") {
    const envPath = path.resolve("src/envs/.env.development");
    dotenv.config({ path: envPath });
}

const configService = new ConfigService();

const getEnv = (key: string): string => {
    const value = process.env[key] || configService.get(key);

    if (!value) {
        throw new Error(`Environment variable ${key} is not set`);
    }
    return value;
};

const hasDatabaseUrl = !!(process.env.DATABASE_URL ?? configService.get("DATABASE_URL"));
const wantSsl = (getEnv("DB_SSL") ?? configService.get("DB_SSL")) === "true";

const isTs = __filename.endsWith(".ts"); // handy when running CLI via ts-node
const ext = isTs ? "ts" : "js";

export const dataSourceOptions: DataSourceOptions = hasDatabaseUrl
    ? {
          type: "postgres",
          url: getEnv("DATABASE_URL"),
          // If the provider requires SSL:
          //   ssl: wantSsl ? { rejectUnauthorized: false } : false,
          // Paths work for dev (.ts) and dist (.js):
          entities: [path.join(__dirname, `../modules/**/entities/*.entity.${ext}`)],
          migrations: [path.join(__dirname, `../migrations/*.${ext}`)],
      }
    : {
          type: "postgres",
          host: getEnv("DB_HOST"),
          port: parseInt(getEnv("DB_PORT")),
          username: getEnv("DB_USER"),
          password: getEnv("DB_PASSWORD"),
          database: getEnv("DB_NAME"),
          migrations: [path.join(__dirname, "../migrations/*.ts")],
          entities: [path.join(__dirname, "../modules/**/entities/*.entity.ts")],
          ssl: wantSsl ? { rejectUnauthorized: false } : false,
      };

const dataSource = new DataSource(dataSourceOptions);
export default dataSource;
