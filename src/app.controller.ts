import { Controller, Get, Logger } from "@nestjs/common";
import { ApiExcludeController } from "@nestjs/swagger";
import { Public } from "nest-keycloak-connect";
import { AppService } from "./app.service";

@ApiExcludeController()
@Controller()
export class AppController {
    constructor(private readonly appService: AppService) {}
    private readonly logger = new Logger(AppController.name);

    @Public()
    @Get()
    async getHello() {
        return this.appService.getHello();
    }
}
