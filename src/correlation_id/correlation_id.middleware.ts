import { Injectable, NestMiddleware } from "@nestjs/common";
import { randomUUID } from "crypto";
import { NextFunction, Request, Response } from "express";

export const CORRELATION_ID_HEADER = "X-Correlation-Id";
export let CORRELATION_ID_HEADER_VALUE;

@Injectable()
export class CorrelationIdMiddleware implements NestMiddleware {
    use(req: Request, res: Response, next: NextFunction) {
        req[CORRELATION_ID_HEADER] = req.headers[CORRELATION_ID_HEADER.toLowerCase()]
            ? req.headers[CORRELATION_ID_HEADER.toLowerCase()]
            : randomUUID();
        CORRELATION_ID_HEADER_VALUE = req[CORRELATION_ID_HEADER];
        res.set(CORRELATION_ID_HEADER, req[CORRELATION_ID_HEADER]);
        next();
    }
}
