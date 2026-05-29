import { EXCEPTION_PROVIDER } from "src/constants";
import { HttpExceptionFilter } from "./http-exception.filter";

export const exceptionsHandlerProvider = [
    {
        provide: EXCEPTION_PROVIDER,
        useClass: HttpExceptionFilter,
    },
];
