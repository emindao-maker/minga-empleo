// Función de servidor "cuenta": registro con celular y clave, recuperación y eliminación.
// Se usa una función porque Supabase no confirma celulares sin un proveedor de SMS pagado:
// cada celular se convierte en un usuario interno y la persona nunca ve ese detalle.

const URL_BASE = Deno.env.get("SUPABASE_URL")!;
const SERVICIO = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const responder = (cuerpo: unknown, estado = 200) =>
  new Response(JSON.stringify(cuerpo), { status: estado, headers: { ...CORS, "Content-Type": "application/json" } });

class Aviso extends Error {}

const cabeceras = { apikey: SERVICIO, Authorization: `Bearer ${SERVICIO}`, "Content-Type": "application/json" };

async function rpc(nombre: string, datos: Record<string, unknown>) {
  const r = await fetch(`${URL_BASE}/rest/v1/rpc/${nombre}`, { method: "POST", headers: cabeceras, body: JSON.stringify(datos) });
  const t = await r.text();
  const j = t ? JSON.parse(t) : null;
  if (!r.ok) {
    if (j?.code === "P0001") throw new Aviso(j.message);
    throw new Error(`rpc ${nombre}: ${t}`);
  }
  return j;
}
async function admin(metodo: string, ruta: string, datos?: unknown) {
  const r = await fetch(`${URL_BASE}/auth/v1/admin/${ruta}`, { method: metodo, headers: cabeceras, body: datos ? JSON.stringify(datos) : undefined });
  const t = await r.text();
  if (!r.ok) throw new Error(`auth ${metodo} ${ruta}: ${r.status} ${t}`);
  return t ? JSON.parse(t) : null;
}

function codigo(): string {
  const n = new Uint32Array(2);
  crypto.getRandomValues(n);
  return String(n[0] % 10000).padStart(4, "0") + String(n[1] % 10000).padStart(4, "0");
}
function validarCelular(v: unknown): string {
  const c = String(v ?? "").replace(/\D/g, "").replace(/^593/, "0");
  if (!/^09\d{8}$/.test(c)) throw new Aviso("El celular debe tener 10 números y empezar con 09.");
  return c;
}
function validarClave(v: unknown, celular: string): string {
  const c = String(v ?? "");
  if (c.length < 6 || c.length > 64) throw new Aviso("La clave debe tener 6 letras o números, o más.");
  if (/^(.)\1+$/.test(c) || "01234567890123".includes(c) || "98765432109876".includes(c) || celular.includes(c) || /^(clave|password|ecuador|qwerty)\d*$/i.test(c)) {
    throw new Aviso("Esa clave es muy fácil de adivinar. Elige otra.");
  }
  return c;
}
const correoInterno = (celular: string) => `593${celular.slice(1)}@celular.invalid`;

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return responder({ error: "Método no permitido" }, 405);
  try {
    const d = await req.json().catch(() => ({}));
    const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "sin-ip";

    if (d.accion === "registrar") {
      const celular = validarCelular(d.celular);
      const clave = validarClave(d.clave, celular);
      const nombre = String(d.nombre ?? "").replace(/\s+/g, " ").trim();
      if (nombre.length < 3 || nombre.length > 80) throw new Aviso("Escribe tu nombre y tu apellido.");
      if (d.acepto !== true) throw new Aviso("Para crear la cuenta debes aceptar el uso de tus datos.");
      await rpc("srv_limite", { p_clave: `registro:${ip}`, p_maximo: 20, p_minutos: 60 });
      if (await rpc("srv_existe", { p_celular: celular })) throw new Aviso("Ese celular ya tiene una cuenta. Toca «Ya tengo cuenta».");
      const u = await admin("POST", "users", { email: correoInterno(celular), password: clave, email_confirm: true });
      const c = codigo();
      try {
        await rpc("srv_crear_perfil", { p_id: u.id, p_nombre: nombre, p_celular: celular, p_codigo: c });
      } catch (e) {
        await admin("DELETE", `users/${u.id}`).catch(() => {});
        throw e;
      }
      return responder({ ok: true, codigo: c });
    }

    if (d.accion === "recuperar") {
      const celular = validarCelular(d.celular);
      const clave = validarClave(d.clave, celular);
      const c = String(d.codigo ?? "").replace(/\D/g, "");
      await rpc("srv_limite", { p_clave: `recuperar:${celular}`, p_maximo: 5, p_minutos: 1440 });
      await rpc("srv_limite", { p_clave: `recuperar:${ip}`, p_maximo: 20, p_minutos: 1440 });
      const id = await rpc("srv_verificar_codigo", { p_celular: celular, p_codigo: c });
      if (!id) throw new Aviso("El celular o el código no son correctos.");
      await admin("PUT", `users/${id}`, { password: clave });
      const nuevo = codigo();
      await rpc("srv_nuevo_codigo", { p_id: id, p_codigo: nuevo });
      return responder({ ok: true, codigo: nuevo });
    }

    if (d.accion === "eliminar" || d.accion === "nuevo_codigo") {
      const r = await fetch(`${URL_BASE}/auth/v1/user`, { headers: { apikey: SERVICIO, Authorization: req.headers.get("authorization") ?? "" } });
      if (!r.ok) throw new Aviso("Entra a tu cuenta para continuar");
      const u = await r.json();
      if (d.accion === "nuevo_codigo") {
        const c = codigo();
        await rpc("srv_nuevo_codigo", { p_id: u.id, p_codigo: c });
        return responder({ ok: true, codigo: c });
      }
      const rutas: string[] = await rpc("srv_rutas_documentos", { p_id: u.id });
      if (rutas.length) {
        const b = await fetch(`${URL_BASE}/storage/v1/object/documentos`, { method: "DELETE", headers: cabeceras, body: JSON.stringify({ prefixes: rutas }) });
        if (!b.ok) throw new Error(`almacen: ${await b.text()}`);
      }
      await admin("DELETE", `users/${u.id}`);
      return responder({ ok: true });
    }
    return responder({ error: "Acción no válida" }, 400);
  } catch (e) {
    if (e instanceof Aviso) return responder({ error: e.message }, 400);
    console.error(e);
    return responder({ error: "Algo falló de nuestro lado. Intenta otra vez." }, 500);
  }
});
