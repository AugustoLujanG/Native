import { Test, TestingModule } from "@nestjs/testing";
import { KeycloakService } from "../keycloak.service";

/////////////////////////////////////////////////////////////////
// Testing
/////////////////////////////////////////////////////////////////

describe("KeycloakService", () => {
    let service: KeycloakService;

    beforeEach(async () => {
        const testingModule: TestingModule = await Test.createTestingModule({
            providers: [KeycloakService],
        }).compile();

        service = testingModule.get<KeycloakService>(KeycloakService);
    });

    it("should be defined", () => {
        expect(service).toBeDefined();
    });
});
