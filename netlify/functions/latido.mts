// Tarea programada: consulta la base de datos cuatro veces al día. El plan gratuito de Supabase pausa
// los proyectos que pasan una semana casi sin consultas, y con eso el sistema deja de abrir.
// Solo corre en la versión publicada (Netlify › Logs › Functions › latido).
export default async function latido() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const llave = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !llave) throw new Error("Faltan NEXT_PUBLIC_SUPABASE_URL o NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY.");
  for (let i = 1; i <= 3; i++) {
    const r = await fetch(`${url}/rest/v1/rpc/latido`, { method: "POST", headers: { apikey: llave, "content-type": "application/json" }, body: "{}" });
    if (!r.ok) throw new Error(`La base de datos respondió ${r.status}: ${(await r.text()).slice(0, 200)}`);
    console.log(`Latido ${i}: ${await r.text()}`);
  }
}

// 1, 7, 13 y 19 h en UTC: 8 p. m., 2 a. m., 8 a. m. y 2 p. m. en Colombia
export const config = { schedule: "17 1,7,13,19 * * *" };
