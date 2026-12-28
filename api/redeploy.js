/* Función serverless de Vercel: dispara el redespliegue tras guardar en el
   admin, sin exponer el deploy hook en el navegador.
   Requiere la variable de entorno VERCEL_DEPLOY_HOOK (solo servidor) y un
   token de sesión de Supabase de una cuenta administradora. */
const SUPABASE_URL = process.env.SUPABASE_URL || 'https://dgiqjyjzgdwjflcbowlz.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = process.env.SUPABASE_PUBLISHABLE_KEY || 'sb_publishable_kxl6JRZYBKEyYNPHlaJIKA_JZPo5vKK';

function json(res, status, body) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(body));
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return json(res, 405, { error: 'Método no permitido' });
  const hook = process.env.VERCEL_DEPLOY_HOOK;
  if (!hook) return json(res, 500, { error: 'Falta VERCEL_DEPLOY_HOOK' });
  const auth = req.headers.authorization || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
  if (!token) return json(res, 401, { error: 'Sesión requerida' });
  try {
    const headers = {
      apikey: SUPABASE_PUBLISHABLE_KEY,
      Authorization: 'Bearer ' + token,
      'Content-Type': 'application/json'
    };
    const userRes = await fetch(SUPABASE_URL + '/auth/v1/user', { headers });
    if (!userRes.ok) return json(res, 401, { error: 'Sesión no válida' });
    const rpcRes = await fetch(SUPABASE_URL + '/rest/v1/rpc/is_site_admin', {
      method: 'POST', headers, body: '{}'
    });
    const isAdmin = rpcRes.ok ? await rpcRes.json() : false;
    if (isAdmin !== true) return json(res, 403, { error: 'Sin permisos de administrador' });
    const deployRes = await fetch(hook, { method: 'POST' });
    if (!deployRes.ok) return json(res, 502, { error: 'Vercel rechazó el redespliegue' });
    return json(res, 202, { ok: true });
  } catch {
    return json(res, 502, { error: 'No se pudo disparar el redespliegue' });
  }
}
