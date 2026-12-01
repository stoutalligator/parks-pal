// Shared by check-trip-photo and upload-trip-photo: runs one image through OpenAI's moderation endpoint (free).
// See docs/photo-safety.md.

const MODEL = 'omni-moderation-latest';

/** The OpenAI key: OPENAI_API_KEY, or OPENAI_API (the name it was first added under). */
export const openAiKey = () => Deno.env.get('OPENAI_API_KEY') ?? Deno.env.get('OPENAI_API');

export type Verdict =
  | { status: 'passed' | 'flagged'; result: Record<string, unknown> }
  | { status: 'error'; result: Record<string, unknown> }   // can't be checked (e.g. a format OpenAI won't read)
  | { status: 'retry'; reason: string }                     // OpenAI busy or down: try again later
  | { status: 'no-key' };

/** `imageUrl` is a web link OpenAI can fetch, or a `data:image/jpeg;base64,…` URL. */
export async function moderate(imageUrl: string): Promise<Verdict> {
  const key = openAiKey();
  if (!key) return { status: 'no-key' };
  let res: Response;
  try {
    res = await fetch('https://api.openai.com/v1/moderations', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: MODEL, input: [{ type: 'image_url', image_url: { url: imageUrl } }] }),
      signal: AbortSignal.timeout(25000),
    });
  } catch (e) {
    return { status: 'retry', reason: String(e) };
  }
  const body = await res.json().catch(() => ({}));
  if (res.status === 429 || res.status >= 500) return { status: 'retry', reason: `HTTP ${res.status}` };
  if (!res.ok) return { status: 'error', result: { error: body?.error?.message ?? `HTTP ${res.status}` } };
  const r = body?.results?.[0];
  if (!r) return { status: 'retry', reason: 'no result' };
  const flaggedAs = Object.entries(r.categories ?? {}).filter(([, v]) => v).map(([k]) => k);
  return {
    status: r.flagged ? 'flagged' : 'passed',
    result: { model: body.model ?? MODEL, flaggedAs, scores: r.category_scores ?? {} },
  };
}
