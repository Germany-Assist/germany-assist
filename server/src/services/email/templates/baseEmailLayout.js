import { escapeHtml } from "../../../utils/escapeHtml.util.js";

export default function baseLayout({ title, content, lang, dir }) {
  const year = new Date().getFullYear();
  const safeTitle = escapeHtml(title);
  // Optional document language/direction. Omitted entirely when not passed so
  // existing callers keep byte-identical output.
  const langAttr = lang ? ` lang="${escapeHtml(lang)}"` : "";
  const dirAttr = dir ? ` dir="${escapeHtml(dir)}"` : "";

  return `
  <!DOCTYPE html>
  <html${langAttr}${dirAttr}>
    <head>
      <meta charset="UTF-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1.0" />
      <title>${safeTitle}</title>
    </head>
    <body style="margin:0; padding:0; background:#f9f9f9;">
      <table width="100%" cellpadding="0" cellspacing="0" style="background:#f9f9f9; padding:20px 0;">
        <tr>
          <td align="center">
            <table width="600" cellpadding="0" cellspacing="0" style="background:#ffffff; padding:20px;">
              <tr>
                <td>
                  <h2 style="color:#333; margin-top:0;">${safeTitle}</h2>
                  <div style="color:#555; font-size:14px; line-height:1.6;">
                    ${content}
                  </div>
                  <hr />
                  <p style="font-size:12px; color:#999; margin-bottom:0;">
                    © ${year} Germany-Assist
                  </p>
                </td>
              </tr>
            </table>
          </td>
        </tr>
      </table>
    </body>
  </html>
  `;
}
