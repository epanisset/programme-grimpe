import "jsr:@supabase/functions-js/edge-runtime.d.ts";

// Proxy Gemini pour l'appli Programme grimpe.
// La clé GEMINI_API_KEY reste dans les secrets de la fonction : elle n'est jamais envoyée au navigateur.
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const J = (o: unknown, s = 200) =>
  new Response(JSON.stringify(o), { status: s, headers: { ...CORS, "Content-Type": "application/json" } });
const MODELS = new Set([
  "gemini-flash-latest",
  "gemini-flash-lite-latest",
  "gemini-pro-latest",
  "gemini-2.5-flash",
  "gemini-2.5-pro",
]);
const DAILY = Number(Deno.env.get("GEMINI_DAILY_LIMIT") || "150");

function claims(req: Request): { sub?: string; role?: string } {
  try {
    const t = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
    const p = t.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(atob(p));
  } catch {
    return {};
  }
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return J({ error: "POST uniquement" }, 405);

  const key = Deno.env.get("GEMINI_API_KEY");
  if (!key) return J({ error: "La clé Gemini n'est pas encore configurée côté serveur." }, 503);

  const c = claims(req);
  if (c.role !== "authenticated" || !c.sub) return J({ error: "Connecte-toi à ton compte pour utiliser Gemini." }, 401);

  let body: { prompt?: string; model?: string; json?: boolean; temperature?: number };
  try {
    body = await req.json();
  } catch {
    return J({ error: "Requête invalide" }, 400);
  }
  const prompt = String(body.prompt || "");
  if (!prompt || prompt.length > 80000) return J({ error: "Consigne vide ou trop longue" }, 400);
  const model = MODELS.has(String(body.model)) ? String(body.model) : "gemini-flash-latest";
  const temperature = Math.min(1, Math.max(0, Number(body.temperature ?? 0.3)));

  // Plafond quotidien par utilisateur
  try {
    const r = await fetch(`${Deno.env.get("SUPABASE_URL")}/rest/v1/rpc/grimpe_gemini_bump`, {
      method: "POST",
      headers: {
        apikey: Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
        Authorization: `Bearer ${Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ p_user: c.sub }),
    });
    if (r.ok) {
      const n = Number(await r.json());
      if (n > DAILY) return J({ error: `Limite de ${DAILY} demandes par jour atteinte. Réessaie demain.` }, 429);
    }
  } catch (_e) { /* on laisse passer si le compteur est indisponible */ }

  const gen: Record<string, unknown> = { temperature, maxOutputTokens: 16384 };
  if (body.json !== false) gen.responseMimeType = "application/json";

  // Modèle demandé, puis le modèle léger s'il est saturé ou trop lent, puis un dernier essai.
  const tries = [model, "gemini-flash-lite-latest", model];
  let status = 0;
  for (let i = 0; i < tries.length; i++) {
    if (i) await new Promise((res) => setTimeout(res, 2000));
    const t0 = Date.now();
    console.log(tries[i], "essai", i + 1);
    let r: Response;
    try {
      r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${tries[i]}:generateContent`, {
        method: "POST",
        signal: AbortSignal.timeout(45000),
        headers: { "Content-Type": "application/json", "x-goog-api-key": key },
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: gen }),
      });
    } catch (e) {
      status = 0;
      console.error(tries[i], "injoignable", String(e));
      continue;
    }
    const j = await r.json().catch(() => ({}));
    status = r.status;
    console.log(tries[i], "réponse", r.status, Math.round((Date.now() - t0) / 1000) + " s");
    if (r.ok) {
      const text = (j.candidates?.[0]?.content?.parts ?? []).map((p: { text?: string }) => p.text || "").join("");
      if (text) return J({ text });
      console.error(tries[i], "réponse vide", j.candidates?.[0]?.finishReason);
      return J({ error: "Réponse vide de Gemini, réessaie." }, 502);
    }
    const msg = j?.error?.message || `Erreur Gemini ${r.status}`;
    console.error(tries[i], r.status, msg);
    if (![429, 500, 503].includes(r.status)) return J({ error: `Gemini a refusé la demande (${r.status}) : ${msg}` }, 502);
  }
  if (status === 429) return J({ error: "Quota Gemini atteint, réessaie dans une minute." }, 429);
  return J({ error: "Gemini est saturé ou injoignable, réessaie dans quelques minutes." }, 503);
});

