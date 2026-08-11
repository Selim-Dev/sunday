// Pure helpers for @[Display Name](24-hex userId) mention tokens embedded in
// plain-text bodies. Client-safe: no imports, no server-only dependencies.

export const MAX_MENTIONS = 10;
export const MENTION_BODY_MAX = 5000;

// Name: no ']' or newline, 1-80 chars; id: 24-hex ObjectId.
const TOKEN_SRC = String.raw`@\[([^\]\n]{1,80})\]\(([a-f0-9]{24})\)`;

// Fresh instance per call — a shared global regex would leak lastIndex between calls.
function tokenRe(): RegExp {
  return new RegExp(TOKEN_SRC, "gi");
}

export type MentionSegment =
  | { kind: "text"; text: string }
  | { kind: "mention"; name: string; userId: string };

export function parseMentions(body: string): MentionSegment[] {
  const segments: MentionSegment[] = [];
  let cursor = 0;
  for (const m of body.matchAll(tokenRe())) {
    if (m.index > cursor) segments.push({ kind: "text", text: body.slice(cursor, m.index) });
    segments.push({ kind: "mention", name: m[1], userId: m[2].toLowerCase() });
    cursor = m.index + m[0].length;
  }
  if (cursor < body.length) segments.push({ kind: "text", text: body.slice(cursor) });
  return segments;
}

export function stripMentions(body: string): string {
  return body.replace(tokenRe(), (_, name: string) => `@${name}`);
}

/** Unique lowercase user ids in order of first appearance. */
export function extractMentionIds(body: string): string[] {
  const ids: string[] = [];
  for (const s of parseMentions(body)) {
    if (s.kind === "mention" && !ids.includes(s.userId)) ids.push(s.userId);
  }
  return ids;
}

export function buildMentionToken(name: string, userId: string): string {
  const clean =
    name
      .replace(/[[\]()\n]/g, "")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 80) || "user";
  return `@[${clean}](${userId})`;
}

/** Removes every token for `userId`. Ids are parsed 24-hex strings, so interpolation is regex-safe. */
export function removeMention(body: string, userId: string): string {
  return body.replace(new RegExp(String.raw`@\[[^\]\n]{1,80}\]\(${userId}\) ?`, "gi"), "");
}

/** True when a token-shaped span carries something other than a 24-hex id. */
export function hasInvalidMentionTokens(body: string): boolean {
  for (const m of body.matchAll(/@\[[^\]\n]{1,80}\]\(([^)\n]*)\)/g)) {
    if (!/^[a-f0-9]{24}$/i.test(m[1])) return true;
  }
  return false;
}
