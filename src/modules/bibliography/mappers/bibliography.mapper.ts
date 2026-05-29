import { CoverType } from "../enums/cover-type.enum";
import { Bibliography } from "../entities/bibliography.entity";

export interface BibliographyDetails {
    readonly id: string;
    readonly title: string;
    readonly author: string;
    readonly description: string | null;
    readonly bookCoverFileId: string | null;
    readonly book_cover_url: string | null;
    bookCoverUrl?: string;
    readonly cover_type: CoverType | null;
    readonly link: string;
    readonly price: number;
    readonly currency: string;
    readonly isbn: string | null;
    readonly year: number | null;
    readonly pages: number | null;
    readonly created_at: Date;
    readonly updated_at: Date;
}

export class BibliographyMapper {
    static toBibliographyDetails(bibliography: Bibliography): BibliographyDetails {
        return {
            id: bibliography.id,
            title: bibliography.title,
            author: bibliography.author,
            description: bibliography.description,
            bookCoverFileId: bibliography.book_cover_file_id,
            book_cover_url: bibliography.book_cover_url,
            cover_type: bibliography.cover_type,
            link: bibliography.link,
            price: bibliography.price,
            currency: bibliography.currency,
            isbn: bibliography.isbn,
            year: bibliography.year,
            pages: bibliography.pages,
            created_at: bibliography.created_at,
            updated_at: bibliography.updated_at,
        };
    }
}
