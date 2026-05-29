/**
 * HTML email template (inline styles for Gmail and other clients).
 * Logo can be sent as an inline attachment (CID) from the project; the strategy attaches logo-nav.png with this CID.
 */
const BRAND_NAME = "Native Antarcticans";

/** Logo CID when sent as inline attachment (must match what the Nodemailer strategy uses). */
export const EMAIL_LOGO_CID = "logo@native.antarcticans";

/** Dark blue header (brand) */
const HEADER_BG = "#1e3a5f";
/** Cyan accent */
const ACCENT_BLUE = "#00A3FF";
/** Text on dark backgrounds */
const TEXT_ON_DARK = "#ffffff";
/** Body text */
const TEXT_COLOR = "#334155";
/** Secondary / footer text */
const MUTED_COLOR = "#64748b";
/** Outer background */
const BODY_BG = "#f8fafc";

function escapeHtml(text: string): string {
    return text
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
}

function textToHtmlParagraphs(text: string): string {
    const escaped = escapeHtml(text);
    return escaped
        .split(/\n\n+/)
        .map(p => p.trim())
        .filter(Boolean)
        .map(
            p => `<p style="margin: 0 0 1rem 0; line-height: 1.6;">${p.replace(/\n/g, "<br>")}</p>`
        )
        .join("");
}

/**
 * Wraps email body in branded HTML layout.
 * @param options.useCidLogo When true, header shows logo via cid:EMAIL_LOGO_CID (strategy must attach logo with that CID).
 * @param options.isHtml When true, `bodyContent` is treated as HTML.
 */
export interface WrapEmailBodyOptions {
    isHtml?: boolean;
    useCidLogo?: boolean;
}

export function wrapEmailBody(
    title: string,
    bodyContent: string,
    options: WrapEmailBodyOptions = {}
): string {
    const { isHtml = false, useCidLogo = false } = options;
    const contentHtml = isHtml ? bodyContent : textToHtmlParagraphs(bodyContent || "");

    const headerBlock = useCidLogo
        ? `<tr><td style="background-color: ${HEADER_BG}; padding: 1rem 2rem; text-align: center;"><img src="cid:${EMAIL_LOGO_CID}" alt="${escapeHtml(BRAND_NAME)}" width="160" style="display: inline-block; max-width: 160px; height: auto;" /></td></tr>
  <tr><td style="background-color: ${HEADER_BG}; padding: 0.5rem 2rem 1.25rem; text-align: center;"><span style="color: ${TEXT_ON_DARK}; font-size: 1.1rem; font-weight: 600;">${escapeHtml(title)}</span></td></tr>`
        : `<tr><td style="background-color: ${HEADER_BG}; padding: 1.25rem 2rem;"><span style="color: ${TEXT_ON_DARK}; font-size: 1.1rem; font-weight: 600;">${escapeHtml(title)}</span></td></tr>`;

    return `
<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(title)}</title>
</head>
<body style="margin: 0; padding: 0; background-color: ${BODY_BG}; font-family: Arial, Helvetica, sans-serif;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color: ${BODY_BG};">
    <tr>
      <td align="center" style="padding: 20px 10px;">
        <table role="presentation" width="600" cellspacing="0" cellpadding="0" border="0" style="max-width: 100%; background-color: #ffffff;">
          ${headerBlock}
          <tr>
            <td style="padding: 24px 24px 20px; color: ${TEXT_COLOR}; font-size: 15px; line-height: 1.5;">
              ${contentHtml}
            </td>
          </tr>
          <tr>
            <td style="padding: 12px 24px; border-top: 1px solid #e2e8f0; background-color: #f8fafc; color: ${MUTED_COLOR}; font-size: 12px;">
              <span style="color: ${ACCENT_BLUE}; font-weight: 600;">${BRAND_NAME}</span> — Notificaciones
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`.trim();
}
