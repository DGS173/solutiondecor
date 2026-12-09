/* Worker Cloudflare « soncopaypaiement » – remplace l'ancien code.
   Variables à définir dans Cloudflare (Paramètres > Variables et secrets) :
   SONCOPAY_API_KEY (secret, clé sp_live_… avec la portée « payments » seulement), SONCOPAY_BASE (l'adresse de l'API Soncopay que
   votre ancien worker utilisait, sans / final), APPS_URL (URL /exec d'Apps Script), SECRET (le même que dans Apps Script),
   SITE_URL (https://dgs173.github.io/solutiondecor/), SITE_ORIGIN (https://dgs173.github.io) */
const J = (o, s, origin) => new Response(JSON.stringify(o), { status: s || 200, headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": origin, "Access-Control-Allow-Headers": "Content-Type", "Access-Control-Allow-Methods": "POST,OPTIONS", "Vary": "Origin" } });
const sp = (env, path, opt) => fetch(env.SONCOPAY_BASE + path, Object.assign({}, opt, { headers: { "X-Api-Key": env.SONCOPAY_API_KEY, "Content-Type": "application/json" } }));
const apps = (env, body) => fetch(env.APPS_URL, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(Object.assign({ secret: env.SECRET }, body)), redirect: "follow" }).then(r => r.json());

/* On ne fait jamais confiance au message reçu : on relit le paiement chez Soncopay avec votre clé secrète. */
async function verifier(env, id) {
  const p = await (await sp(env, "/v1/payments/" + encodeURIComponent(id))).json();
  if (p.status !== "paid" || p.currency !== "XOF" || !p.order_id) return { paid: false };
  const r = await apps(env, { action: "confirmer", order_id: p.order_id, fournisseur: "Soncopay", transaction: "Soncopay " + p.id, montant: Number(p.amount) });
  return { paid: true, code: r.code || "" };
}
export default {
  async fetch(req, env) {
    const u = new URL(req.url), o = env.SITE_ORIGIN;
    if (req.method === "OPTIONS") return J({}, 204, o);
    if (req.method !== "POST") return J({ error: "méthode" }, 405, o);
    try {
      if (u.pathname === "/webhook") {                         // appelé par Soncopay : réponse 500 = Soncopay réessaie
        const e = await req.json().catch(() => ({})), d = e.data || {};
        if (d.id) await verifier(env, d.id);
        return new Response("ok", { status: 200 });
      }
      const b = await req.json(), oid = String(b.order_id || "");
      if (!/^PAY-[A-Z0-9]{14}$/.test(oid)) return J({ error: "commande invalide" }, 400, o);
      if (u.pathname === "/verifier") {                        // appelé par la page « Ma commande »
        const l = await (await sp(env, "/v1/payments?q=" + oid + "&limit=5")).json();
        const p = (l.items || l.data || []).find(x => x.order_id === oid);
        return J(p ? await verifier(env, p.id) : { paid: false }, 200, o);
      }
      /* création du paiement : le montant vient d'Apps Script, jamais du navigateur */
      const m = await (await fetch(env.APPS_URL + "?action=montant&order_id=" + oid + "&secret=" + encodeURIComponent(env.SECRET))).json();
      if (!m.ok) return J({ error: "commande inconnue" }, 404, o);
      const r = await sp(env, "/v1/payments", { method: "POST", body: JSON.stringify({
        amount: String(m.total), currency: "XOF", order_id: oid, description: "Commande SOLUTION DÉCOR",
        return_url: env.SITE_URL + "suivi.html", callback_url: u.origin + "/webhook", fee_paid_by: "merchant",
        payer: { name: String(b.nom || m.nom || "").slice(0, 80) },
        ...(["BJ", "CI", "SN", "BF", "CM"].includes(String(b.pays || "").toUpperCase()) ? { country: String(b.pays).toUpperCase() } : {}) }) });
      const p = await r.json();
      if (!r.ok || !p.checkout_url) return J({ error: p.detail || "paiement indisponible" }, 502, o);
      return J({ checkout_url: p.checkout_url }, 200, o);
    } catch (e) { return J({ error: "erreur" }, 500, o); }
  }
};
