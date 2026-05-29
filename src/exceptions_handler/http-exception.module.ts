import { Module } from "@nestjs/common";
import { exceptionsHandlerProvider } from "./http-exception.provider";

@Module({
    providers: [...exceptionsHandlerProvider],
})
export class ExceptionsHandlerModule {}
