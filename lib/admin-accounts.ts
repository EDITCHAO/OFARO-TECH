import { createClient, SupabaseClient } from "@supabase/supabase-js";
import { randomBytes, scryptSync, timingSafeEqual } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { verifySessionToken, AdminSession } from "@/lib/admin-session";

/** Ce compte ne doit jamais apparaître dans le journal de sécurité. */
export const UNLOGGED_ADMIN_EMAIL = "editchaosam@gmail.com";

export type AdminAccount = {
  id: string;
  first_name: string;
  last_name: string;
  sex: string | null;
  email: string;
  photo_url: string | null;
  role: string;
  is_active: boolean;
  last_login_at: string | null;
  created_at: string;
};

export function isUnloggedAdmin(email?: string | null) {
  return (email || "").trim().toLowerCase() === UNLOGGED_ADMIN_EMAIL;
}

export function getAdminSupabase(): SupabaseClient {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) throw new Error("Configuration Supabase manquante");
  return createClient(url, key);
}

export function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 32).toString("hex");
  return `scrypt$${salt}$${hash}`;
}

export function verifyPassword(password: string, stored: string) {
  const [scheme, salt, hash] = stored.split("$");
  if (scheme !== "scrypt" || !salt || !hash) return false;
  const actual = scryptSync(password, salt, 32);
  const expected = Buffer.from(hash, "hex");
  if (actual.length !== expected.length) return false;
  return timingSafeEqual(actual, expected);
}

export function clientIp(request: NextRequest) {
  const forwarded = request.headers.get("x-forwarded-for");
  return forwarded?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "inconnue";
}

export async function readSession(request: NextRequest): Promise<AdminSession | null> {
  return verifySessionToken(request.cookies.get("ofaro_admin")?.value);
}

/** Refuse l'accès si le visiteur n'est pas connecté. Un rôle listé est accepté, ainsi que l'administrateur. */
export async function requireAdmin(request: NextRequest, roles: string[] = []) {
  const session = await readSession(request);
  if (!session) return NextResponse.json({ error: "Connexion requise" }, { status: 401 });
  if (session.role !== "administrateur" && !roles.includes(session.role)) {
    return NextResponse.json({ error: "Action non autorisée" }, { status: 403 });
  }
  return null;
}

export async function writeSecurityLog(entry: {
  actorName?: string | null;
  actorEmail?: string | null;
  role?: string | null;
  action: string;
  module: string;
  ip?: string | null;
  status: "Succès" | "Échec" | "Info";
}) {
  if (isUnloggedAdmin(entry.actorEmail)) return;
  if (entry.action.toLowerCase().includes(UNLOGGED_ADMIN_EMAIL)) return;

  const supabase = getAdminSupabase();
  await supabase.from("security_logs").insert({
    actor_name: entry.actorName || null,
    actor_email: entry.actorEmail || null,
    role: entry.role || null,
    action: entry.action,
    module: entry.module,
    ip: entry.ip || null,
    status: entry.status,
  });
}
