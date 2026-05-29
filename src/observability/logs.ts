import { CORRELATION_ID_HEADER } from "../correlation_id/correlation_id.middleware";

export const configPinoLogging = (NODE_ENV: string) => {
    return {
        pinoHttp: {
            timestamp: () => `,"time":"${new Date().toISOString()}"`,
            propagate: true,
            transport:
                NODE_ENV === "dev"
                    ? {
                          targets: [
                              {
                                  target: "pino-pretty",
                                  options: {
                                      messageKey: "message",
                                      destination: "logs/combined.log",
                                  },
                                  level: "info",
                              },

                              {
                                  target: "pino-pretty",
                                  options: {
                                      messageKey: "message",
                                      destination: "logs/error.log",
                                  },
                                  level: "error",
                              },
                              // imprime en consola.
                              {
                                  target: "pino-pretty",
                                  options: {
                                      messageKey: "message",
                                  },
                                  level: "info",
                              },

                              // imprime en consola.
                              {
                                  target: "pino-pretty",
                                  options: {
                                      messageKey: "message",
                                  },
                                  level: "info",
                              },
                          ],
                      }
                    : undefined,

            // Define a custom logger level
            customLogLevel: function (req, res, err) {
                if (res.statusCode >= 400 && res.statusCode < 500) {
                    return "warn";
                } else if (res.statusCode >= 500 || err) {
                    return "error";
                } else if (res.statusCode >= 300 && res.statusCode < 400) {
                    return "silent";
                }
                return "info";
            },

            customProps: req => {
                return { correlationId: req[CORRELATION_ID_HEADER] };
            },
            autoLogging: false,
            serializers: {
                req: () => {
                    return undefined;
                },
                res: () => {
                    return undefined;
                },
            },
        },
    };
};
