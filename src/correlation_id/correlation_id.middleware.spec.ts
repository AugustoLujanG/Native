import { CorrelationIdMiddleware } from "./correlation_id.middleware";

describe("CorrelationIdMiddleware", () => {
    it("should be defined", () => {
        expect(new CorrelationIdMiddleware()).toBeDefined();
    });
});
