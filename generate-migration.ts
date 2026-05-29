import { exec } from "child_process";
import * as dotenv from "dotenv";
import * as path from "path";

if (process.env.ENV !== "PROD") {
    const envPath = path.resolve(__dirname, "src/envs/.env.development");
    dotenv.config({ path: envPath });
}

const migrationName = `Migration${Date.now()}`;
const command = `npx typeorm-ts-node-commonjs migration:generate ./src/migrations/${migrationName} -d ./src/config/ormconfig.ts`;

console.log("Executing command:", command);

exec(command, (error, stdout, stderr) => {
    if (error) {
        console.error(`Error: ${error.message}`);
        return;
    }
    if (stderr) {
        console.error(`Stderr: ${stderr}`);
    }
    console.log(`Migration generated successfully: ${stdout}`);
});
