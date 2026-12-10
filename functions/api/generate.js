/* Caption Hook Generator: server side, so the Anthropic key stays private (Cloudflare Pages Function).
   Setting: ANTHROPIC_API_KEY (secret). Only accepts one short prompt from the hook page, so the key can't be used for anything else. */
const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
export async function onRequestPost({ request, env }) {
  if (!env.ANTHROPIC_API_KEY) return json(500, { error: { message: "The hook generator isn't set up yet." } });
  let body; try { body = await request.json(); } catch (e) { return json(400, { error: { message: "Bad request" } }); }
  const m = Array.isArray(body.messages) ? body.messages : [];
  if (m.length !== 1 || m[0].role !== "user" || typeof m[0].content !== "string" || m[0].content.length > 6000) return json(400, { error: { message: "Bad request" } });
  try {
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-api-key": env.ANTHROPIC_API_KEY, "anthropic-version": "2023-06-01" },
      body: JSON.stringify({ model: env.HOOK_MODEL || "claude-sonnet-4-6", max_tokens: Math.min(Number(body.max_tokens) || 1000, 1000), messages: [{ role: "user", content: m[0].content }] })
    });
    return json(r.status, await r.json());
  } catch (err) { return json(500, { error: { message: "Something went wrong, please try again." } }); }
}
