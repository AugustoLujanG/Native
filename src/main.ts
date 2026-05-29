import { NotFoundException, ValidationPipe, VersioningType } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
import { Logger } from "nestjs-pino";
import { AppModule } from "./app.module";
import { swaggerConfig } from "./config/swagger.config";
import { HttpExceptionFilter } from "./exceptions_handler/http-exception.filter";

function validateTimeout() {
    if (
        process.env.REQUEST_TIMEOUT != undefined &&
        !Number.isNaN(parseInt(process.env.REQUEST_TIMEOUT))
    ) {
        return;
    }
    throw new NotFoundException("REQUEST_TIMEOUT not defined or bad type. ");
}

async function bootstrap() {
    const app = await NestFactory.create(AppModule);
    // Fi
    app.useGlobalPipes(
        new ValidationPipe({
            transform: true,
        })
    );

    // ADD exceptions-handler
    app.useGlobalFilters(new HttpExceptionFilter());
    // ADD Versioning
    app.enableVersioning({
        type: VersioningType.URI,
    });

    // CORS
    // if (process.env.ENV === "DEV") {
    //     app.enableCors();
    // }

    app.enableCors({
        origin: ["https://tu-dominio-front.com", "http://localhost:3000"],
        credentials: true,
    });

    // ADD Swagger
    if (process.env.ENV !== "PROD") {
        const config = new DocumentBuilder()
            .setTitle(swaggerConfig.title)
            .setDescription(swaggerConfig.description)
            .addBearerAuth()
            .setVersion(swaggerConfig.version)
            .build();
        const document = SwaggerModule.createDocument(app, config);

        if (document.paths) {
            Object.keys(document.paths).forEach(path => {
                Object.keys(document.paths[path]).forEach(method => {
                    const operation = document.paths[path][method];

                    if (operation.tags && operation.tags.length > 0) {
                        if (operation.tags.includes("CBU Account")) {
                            operation.tags = ["CBU Account"];
                        } else if (operation.tags.includes("CVU Accounts")) {
                            operation.tags = ["CVU Accounts"];
                        } else {
                            operation.tags = [operation.tags[0]];
                        }
                    }
                });
            });
        }

        SwaggerModule.setup("api", app, document);
    }

    // Cargo el logger de pino, no el de nest default.
    app.useLogger(app.get(Logger));
    await app.listen(process.env.PORT);
}

validateTimeout();
bootstrap();
