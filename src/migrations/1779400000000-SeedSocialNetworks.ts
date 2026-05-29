import { MigrationInterface, QueryRunner } from "typeorm";

const NETWORKS = [
    {
        id: "a1000001-0000-4000-8000-000000000001",
        name: "Instagram",
        url: "https://www.instagram.com/native_antarcticans?utm_source=ig_web_button_share_sheet&igsh=ZDNlZDc0MzIxNw==",
        color: "#E1306C",
        visibility: true,
        coming_soon: false,
        descriptions: {
            en: "Follow us for photos and videos of our projects",
            es: "Síguenos para fotos y videos de nuestros proyectos",
            fr: "Suivez-nous pour des photos et vidéos de nos projets",
            it: "Seguici per foto e video dei nostri progetti",
        },
    },
    {
        id: "a1000001-0000-4000-8000-000000000002",
        name: "Facebook",
        url: "https://www.facebook.com/share/1BEcL7teyd/",
        color: "#1877F2",
        visibility: true,
        coming_soon: false,
        descriptions: {
            en: "Join our Facebook community",
            es: "Únete a nuestra comunidad en Facebook",
            fr: "Rejoignez notre communauté Facebook",
            it: "Unisciti alla nostra community su Facebook",
        },
    },
    {
        id: "a1000001-0000-4000-8000-000000000003",
        name: "YouTube",
        url: "https://www.youtube.com/",
        color: "#FF0000",
        visibility: true,
        coming_soon: true,
        descriptions: {
            en: "Educational videos and documentaries about Antarctica",
            es: "Videos educativos y documentales sobre la Antártida",
            fr: "Vidéos éducatives et documentaires sur l'Antarctique",
            it: "Video educativi e documentari sull'Antartide",
        },
    },
    {
        id: "a1000001-0000-4000-8000-000000000004",
        name: "X",
        url: "https://x.com/",
        color: "#000000",
        visibility: true,
        coming_soon: true,
        descriptions: {
            en: "Follow us for quick news and updates",
            es: "Síguenos para noticias y actualizaciones rápidas",
            fr: "Suivez-nous pour les actualités et mises à jour",
            it: "Seguici per notizie e aggiornamenti rapidi",
        },
    },
    {
        id: "a1000001-0000-4000-8000-000000000005",
        name: "LinkedIn",
        url: "https://www.linkedin.com/",
        color: "#0A66C2",
        visibility: false,
        coming_soon: true,
        descriptions: {
            en: "Connect with us professionally",
            es: "Conéctate con nosotros profesionalmente",
            fr: "Connectez-vous avec nous professionnellement",
            it: "Connettiti con noi professionalmente",
        },
    },
] as const;

export class SeedSocialNetworks1779400000000 implements MigrationInterface {
    name = "SeedSocialNetworks1779400000000";

    public async up(queryRunner: QueryRunner): Promise<void> {
        const existing = await queryRunner.query(
            `SELECT COUNT(*)::int AS count FROM "social_network"`
        );
        if (existing[0]?.count > 0) {
            return;
        }

        for (const network of NETWORKS) {
            await queryRunner.query(
                `INSERT INTO "social_network" ("id", "name", "url", "color", "visibility", "coming_soon")
                 VALUES ($1, $2, $3, $4, $5, $6)`,
                [
                    network.id,
                    network.name,
                    network.url,
                    network.color,
                    network.visibility,
                    network.coming_soon,
                ]
            );

            for (const [languageCode, description] of Object.entries(network.descriptions)) {
                await queryRunner.query(
                    `INSERT INTO "translation" ("entity_type", "entity_id", "language_code", "key", "value")
                     VALUES ('SOCIAL_NETWORK', $1, $2, 'description', $3)`,
                    [network.id, languageCode, description]
                );
            }
        }
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        const ids = NETWORKS.map(n => `'${n.id}'`).join(", ");
        await queryRunner.query(
            `DELETE FROM "translation" WHERE "entity_type" = 'SOCIAL_NETWORK' AND "entity_id" IN (${ids})`
        );
        await queryRunner.query(`DELETE FROM "social_network" WHERE "id" IN (${ids})`);
    }
}
