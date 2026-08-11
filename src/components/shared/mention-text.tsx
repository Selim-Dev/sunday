import { parseMentions } from "@/lib/mentions";

/** Renders a token-bearing body as text with inline mention chips (React text nodes only). */
export function MentionText({ body }: { body: string }) {
  return (
    <>
      {parseMentions(body).map((s, i) =>
        s.kind === "mention" ? (
          <span key={i} className="bg-selected text-amber-ink rounded px-1 py-px font-medium">
            @{s.name}
          </span>
        ) : (
          <span key={i}>{s.text}</span>
        ),
      )}
    </>
  );
}
