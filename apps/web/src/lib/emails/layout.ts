import { PORTAL_ACCENT } from "@/components/portal/theme";
import { accentColors, isHexColor, type AccentColors } from "./color";
import { LOGO_CID } from "./logo";

export type Tone = "ok" | "warn" | "bad";

/** What an email says. The HTML and the plain text are both built from this. */
export interface EmailContent {
  /** Emails to clients carry the freelancer's name; the rest carry Trimestra's brand. */
  from:
    | { kind: "client"; name: string; initials?: string; phone?: string; canReply: boolean; accent?: string }
    | { kind: "trimestra" };
  /** Grey line shown next to the subject in the inbox. Completes it, never repeats it. */
  preheader: string;
  icon?: Tone | "clock" | "cross";
  title: string;
  paragraphs: string[];
  rows?: { label: string; value: string; tone?: Tone | "muted" }[];
  total?: { label: string; value: string };
  chart?: { title: string; bars: { label: string; value: number }[] };
  code?: string;
  /** `danger` is for "this was not me" actions, not for deleting things. */
  action?: { label: string; url: string; danger?: boolean };
  secondaryAction?: { label: string; url: string };
  /** Describes a PDF sent as an attachment. */
  file?: { name: string; bytes: number };
  note?: { text: string; tone?: "bad" | "brand" | "accent" };
  footer: string[];
  unsubscribeUrl?: string;
}

const FONT = "font-family:Inter,Arial,Helvetica,sans-serif;";
const DARK_CARD = "#151922";

const LIGHT = {
  bg: "#F1F2F5",
  card: "#FFFFFF",
  border: "#E3E7ED",
  ink: "#0B1220",
  text: "#2D3748",
  muted: "#5B6678",
  box: "#F5F6F8",
};

const TONE_COLOR = { ok: "#0B6B5F", warn: "#7A4F00", bad: "#B42318", muted: LIGHT.muted };

const TRIMESTRA_COLORS: AccentColors = {
  background: "#0F63D6",
  foreground: "#FFFFFF",
  border: "#0F63D6",
  link: "#0F63D6",
  linkDark: "#8CC4FF",
};

function colorsOf(from: EmailContent["from"]): AccentColors {
  if (from.kind === "trimestra") return TRIMESTRA_COLORS;
  return accentColors(isHexColor(from.accent) ? from.accent : PORTAL_ACCENT, DARK_CARD);
}

const ICONS = {
  ok: { glyph: "✓", bg: "#DDF5EE", fg: "#0B6B5F" },
  warn: { glyph: "!", bg: "#FEF3D7", fg: "#7A4F00" },
  bad: { glyph: "!", bg: "#FDE7E7", fg: "#B42318" },
  clock: { glyph: "◷", bg: "#E6F0FE", fg: "#0F57B5" },
  cross: { glyph: "×", bg: "#EEF1F5", fg: LIGHT.muted },
};

/** Colours are inline for every client; these classes only add dark mode and mobile. */
const headCss = (colors: AccentColors) => `
body{margin:0;padding:0;-webkit-text-size-adjust:100%}
@media (max-width:600px){
.e-outer{padding:12px 0 16px!important}
.e-pad{padding-left:20px!important;padding-right:20px!important}
.e-h1{font-size:22px!important}
}
@media (prefers-color-scheme:dark){
.e-bg{background-color:#0B0D12!important}
.e-card{background-color:${DARK_CARD}!important;border-color:#262D3A!important}
.e-box{background-color:#1C2230!important}
.e-line{border-color:#262D3A!important}
.e-ink{color:#F1F4F9!important}
.e-text{color:#C9D1DD!important}
.e-muted{color:#9AA6B8!important}
.e-ok{color:#5EEAD4!important}
.e-warn{color:#FCD34D!important}
.e-bad{color:#FCA5A5!important}
.e-link{color:${colors.linkDark}!important}
.e-note-accent{border-color:${colors.linkDark}!important}
.e-note-bad{border-color:#FCA5A5!important}
.e-icon-ok{background-color:#123A33!important;color:#5EEAD4!important}
.e-icon-warn{background-color:#3A2A0E!important;color:#FCD34D!important}
.e-icon-bad{background-color:#3B1717!important;color:#FCA5A5!important}
.e-icon-clock{background-color:#1E2A44!important;color:#8CC4FF!important}
.e-icon-cross{background-color:#262D3A!important;color:#9AA6B8!important}
.e-bar{background-color:#2B3B57!important}
}`;

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** Only web links: anything else (javascript:, data:) is a programming error. */
function href(url: string): string {
  if (!/^https?:\/\//i.test(url)) throw new Error("Email links must be absolute http(s) URLs.");
  return escapeHtml(url);
}

function formatBytes(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1).replace(".", ",")} MB`;
}

const TABLE = 'role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"';

/** A block of the card, with the gap that separates it from the previous one. */
const block = (html: string) => `<tr><td style="padding-top:16px;${FONT}">${html}</td></tr>`;

const box = (rows: string) =>
  `<table ${TABLE} class="e-box" style="background-color:${LIGHT.box};border-radius:6px"><tr><td style="padding:12px 18px 14px"><table ${TABLE}>${rows}</table></td></tr></table>`;

/** Freelancers have no logo yet: their initials on their colour, next to the name. */
function header(from: EmailContent["from"]): string {
  if (from.kind === "client") {
    const { background, foreground } = colorsOf(from);
    const initials = from.initials
      ? `<td width="40" height="40" align="center" valign="middle" style="width:40px;height:40px;border-radius:50%;background-color:${background};${FONT}font-size:15px;line-height:1;font-weight:700;color:${foreground}">${escapeHtml(from.initials)}</td><td width="12" style="width:12px">&nbsp;</td>`
      : "";
    return (
      `<tr><td height="4" style="height:4px;line-height:4px;font-size:0;background-color:${background}">&nbsp;</td></tr>` +
      `<tr><td class="e-pad" style="padding:22px 36px 6px"><table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>${initials}` +
      `<td class="e-ink" valign="middle" style="${FONT}font-size:17px;line-height:1.3;font-weight:700;color:${LIGHT.ink}">${escapeHtml(from.name)}</td></tr></table></td></tr>`
    );
  }
  return (
    `<tr><td class="e-pad" bgcolor="#05070D" style="padding:18px 36px;background-color:#05070D"><table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>` +
    `<td style="padding-right:10px"><img src="cid:${LOGO_CID}" width="22" height="26" alt="" style="display:block;border:0"></td>` +
    `<td style="${FONT}font-size:17px;font-weight:700;color:#FFFFFF">Trimestra</td></tr></table></td></tr>`
  );
}

function summary({ rows = [], total }: EmailContent): string {
  if (!rows.length && !total) return "";
  const cells = rows
    .map(({ label, value, tone }) => {
      const color = tone ? TONE_COLOR[tone] : LIGHT.ink;
      return (
        `<tr><td class="e-muted" valign="top" style="padding:4px 12px 4px 0;${FONT}font-size:14px;line-height:1.4;color:${LIGHT.muted}">${escapeHtml(label)}</td>` +
        `<td class="e-${tone ?? "ink"}" align="right" valign="top" style="padding:4px 0;${FONT}font-size:14px;line-height:1.4;font-weight:600;color:${color}">${escapeHtml(value)}</td></tr>`
      );
    })
    .join("");
  const line = rows.length ? `border-top:1px solid ${LIGHT.border};` : "";
  const totalRow = total
    ? (rows.length ? `<tr><td colspan="2" height="6" style="height:6px;line-height:6px;font-size:0">&nbsp;</td></tr>` : "") +
      `<tr><td class="e-line e-ink" style="${line}padding:10px 12px 0 0;${FONT}font-size:14px;font-weight:600;color:${LIGHT.ink}">${escapeHtml(total.label)}</td>` +
      `<td class="e-line e-ink" align="right" style="${line}padding-top:10px;${FONT}font-size:26px;line-height:1.2;font-weight:700;white-space:nowrap;color:${LIGHT.ink}">${escapeHtml(total.value)}</td></tr>`
    : "";
  return block(box(cells + totalRow));
}

function chart({ chart }: EmailContent): string {
  if (!chart?.bars.length) return "";
  const { title, bars } = chart;
  const max = Math.max(...bars.map((b) => b.value), 1);
  const columns = bars
    .map(({ value }, i) => {
      const height = Math.max(2, Math.round((Math.max(value, 0) / max) * 76));
      const last = i === bars.length - 1;
      return `<td valign="bottom" style="padding:0 4px;height:80px"><div${last ? "" : ' class="e-bar"'} style="height:${height}px;line-height:${height}px;font-size:0;background-color:${last ? "#1677F0" : "#B3CDF6"}">&nbsp;</div></td>`;
    })
    .join("");
  const labels = bars
    .map(
      ({ label }) =>
        `<td class="e-muted" align="center" style="padding-top:8px;${FONT}font-size:12px;color:${LIGHT.muted}">${escapeHtml(label)}</td>`,
    )
    .join("");
  return block(
    box(
      `<tr><td class="e-muted" style="padding:4px 4px 10px;${FONT}font-size:13px;color:${LIGHT.muted}">${escapeHtml(title)}</td></tr>` +
        `<tr><td><table ${TABLE} style="table-layout:fixed"><tr>${columns}</tr><tr>${labels}</tr></table></td></tr>`,
    ),
  );
}

function actions({ action, secondaryAction, from }: EmailContent): string {
  const accent = colorsOf(from);
  const button = action?.danger
    ? { background: TONE_COLOR.bad, foreground: "#FFFFFF", border: TONE_COLOR.bad }
    : accent;
  const main = action
    ? block(
        `<table ${TABLE}><tr><td align="center" bgcolor="${button.background}" style="border:1px solid ${button.border};border-radius:6px;background-color:${button.background};mso-padding-alt:15px 20px">` +
          `<a href="${href(action.url)}" style="display:block;padding:15px 20px;${FONT}font-size:16px;line-height:1.25;font-weight:700;color:${button.foreground};text-decoration:none;border-radius:6px">${escapeHtml(action.label)}</a></td></tr></table>`,
      )
    : "";
  const link = secondaryAction
    ? block(
        `<div style="text-align:center"><a class="e-link" href="${href(secondaryAction.url)}" style="font-size:14px;font-weight:600;color:${accent.link}">${escapeHtml(secondaryAction.label)}</a></div>`,
      )
    : "";
  return main + link;
}

function file({ file }: EmailContent): string {
  if (!file) return "";
  return block(
    `<table ${TABLE} class="e-line" style="border:1px solid ${LIGHT.border};border-radius:6px;border-collapse:separate"><tr>` +
      `<td width="32" style="padding:10px 0 10px 12px"><table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td width="32" height="38" align="center" valign="bottom" bgcolor="#B42318" style="width:32px;height:34px;padding-bottom:4px;background-color:#B42318;${FONT}font-size:9px;line-height:1;font-weight:700;color:#FFFFFF">PDF</td></tr></table></td>` +
      `<td style="padding:10px 12px;${FONT}font-size:13px;line-height:1.4"><strong class="e-ink" style="color:${LIGHT.ink};word-break:break-word">${escapeHtml(file.name)}</strong><br><span class="e-muted" style="color:${LIGHT.muted}">Adjunto · ${formatBytes(file.bytes)}</span></td></tr></table>`,
  );
}

function note({ note, from }: EmailContent): string {
  if (!note) return "";
  const line = {
    bad: TONE_COLOR.bad,
    brand: "#2DD4C4",
    accent: colorsOf(from).link,
    muted: LIGHT.muted,
  }[note.tone ?? "muted"];
  return block(
    `<table ${TABLE}><tr><td class="e-box e-text e-note-${note.tone ?? "muted"}" style="border-left:3px solid ${line};background-color:${LIGHT.box};padding:12px 14px;${FONT}font-size:13px;line-height:1.55;color:${LIGHT.text}">${escapeHtml(note.text)}</td></tr></table>`,
  );
}

function contactLine(from: Extract<EmailContent["from"], { kind: "client" }>): string {
  return [from.phone, from.canReply && "responde a este correo y me llega directamente"].filter(Boolean).join(" · ");
}

function signature({ from }: EmailContent): string {
  if (from.kind !== "client") return "";
  const contact = contactLine(from);
  return block(
    `<p class="e-text" style="margin:0;font-size:15px;line-height:1.6;color:${LIGHT.text}">Un saludo,<br><strong class="e-ink" style="color:${LIGHT.ink}">${escapeHtml(from.name)}</strong>` +
      (contact ? `<br><span class="e-muted" style="font-size:13px;color:${LIGHT.muted}">${escapeHtml(contact)}</span>` : "") +
      `</p>`,
  );
}

/** Table layout with inline styles: Outlook ignores flex, grid and most of `<style>`. */
export function renderHtml(content: EmailContent): string {
  const { icon, title, paragraphs, code, footer, preheader, unsubscribeUrl } = content;
  const body = [
    icon
      ? `<tr><td><table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td class="e-icon-${icon}" width="44" height="44" align="center" valign="middle" style="width:44px;height:44px;border-radius:50%;background-color:${ICONS[icon].bg};${FONT}font-size:20px;line-height:1;font-weight:700;color:${ICONS[icon].fg}">${ICONS[icon].glyph}</td></tr></table></td></tr>`
      : "",
    `<tr><td style="${icon ? "padding-top:16px;" : ""}${FONT}"><h1 class="e-h1 e-ink" style="margin:0;font-size:26px;line-height:1.25;font-weight:700;letter-spacing:-0.01em;color:${LIGHT.ink}">${escapeHtml(title)}</h1></td></tr>`,
    ...paragraphs.map((p) =>
      block(`<p class="e-text" style="margin:0;font-size:15px;line-height:1.65;color:${LIGHT.text}">${escapeHtml(p)}</p>`),
    ),
    summary(content),
    chart(content),
    code
      ? block(
          `<div class="e-box e-ink" style="padding:16px;text-align:center;font-family:'JetBrains Mono',Consolas,Menlo,monospace;font-size:30px;letter-spacing:.3em;background-color:${LIGHT.box};border-radius:6px;color:${LIGHT.ink}">${escapeHtml(code)}</div>`,
        )
      : "",
    actions(content),
    file(content),
    note(content),
    signature(content),
  ].join("");
  const foot =
    footer.map(escapeHtml).join("<br>") +
    (unsubscribeUrl
      ? `<br><a class="e-muted" href="${href(unsubscribeUrl)}" style="color:${LIGHT.muted}">Dejar de recibir este resumen</a>`
      : "");

  return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light dark">
<meta name="supported-color-schemes" content="light dark">
<meta name="format-detection" content="telephone=no,date=no,address=no,email=no">
<title>${escapeHtml(title)}</title>
<style>${headCss(colorsOf(content.from))}</style>
</head>
<body class="e-bg" style="margin:0;padding:0;background-color:${LIGHT.bg}">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all">${escapeHtml(preheader)}${"&#847;&zwnj;&nbsp;".repeat(60)}</div>
<table ${TABLE} class="e-bg" bgcolor="${LIGHT.bg}" style="background-color:${LIGHT.bg}"><tr><td class="e-outer" align="center" style="padding:24px 20px">
<!--[if mso]><table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0"><tr><td><![endif]-->
<table ${TABLE} style="max-width:600px">
<tr><td class="e-card" style="background-color:${LIGHT.card};border:1px solid ${LIGHT.border};border-radius:6px;overflow:hidden"><table ${TABLE}>${header(content.from)}
<tr><td class="e-pad" style="padding:20px 36px 28px"><table ${TABLE}>${body}</table></td></tr></table></td></tr>
<tr><td class="e-muted" align="center" style="padding:16px 12px 8px;${FONT}font-size:12px;line-height:1.6;color:${LIGHT.muted}">${foot}</td></tr>
</table>
<!--[if mso]></td></tr></table><![endif]-->
</td></tr></table>
</body>
</html>`;
}

export function renderText(content: EmailContent): string {
  const { from, title, paragraphs, rows = [], total, code, action, secondaryAction, file, note, footer } = content;
  const data = [...rows, ...(total ? [total] : [])];
  const width = Math.max(0, ...data.map((r) => r.label.length)) + 3;
  const links = [action, secondaryAction].filter((a) => a !== undefined);
  const contact = from.kind === "client" ? contactLine(from) : "";
  return [
    title,
    ...paragraphs,
    data.map((r) => `${r.label}:`.padEnd(width) + r.value).join("\n"),
    code ? `Código: ${code}` : "",
    links.map((a) => `${a.label}:\n${a.url}`).join("\n\n"),
    file ? `PDF adjunto: ${file.name}` : "",
    note?.text ?? "",
    from.kind === "client" ? `Un saludo,\n${from.name}${contact ? `\n${contact}` : ""}` : "",
    `--\n${[...footer, content.unsubscribeUrl && `Dejar de recibir este resumen: ${content.unsubscribeUrl}`].filter(Boolean).join("\n")}`,
  ]
    .filter(Boolean)
    .join("\n\n");
}
