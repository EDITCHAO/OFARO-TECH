import { NextRequest, NextResponse } from "next/server";
import {
  clientIp,
  getAdminSupabase,
  hashPassword,
  isUnloggedAdmin,
  readSession,
  writeSecurityLog,
} from "@/lib/admin-accounts";

const ROLES = ["administrateur", "editeur", "commercial", "rh"];
const SEXES = ["Homme", "Femme", "Autre"];

function toPublic(row: any) {
  return {
    id: row.id,
    firstName: row.first_name,
    lastName: row.last_name,
    sex: row.sex,
    email: row.email,
    photoUrl: row.photo_url,
    role: row.role,
    isActive: row.is_active,
    lastLoginAt: row.last_login_at,
    createdAt: row.created_at,
  };
}

export async function GET(request: NextRequest) {
  const session = await readSession(request);
  if (!session) return NextResponse.json({ error: "Non connecté" }, { status: 401 });
  if (session.role !== "administrateur") {
    return NextResponse.json({ error: "Seul un administrateur peut consulter les comptes" }, { status: 403 });
  }

  const supabase = getAdminSupabase();
  const { data, error } = await supabase
    .from("admin_users")
    .select("id, first_name, last_name, sex, email, photo_url, role, is_active, last_login_at, created_at")
    .order("created_at", { ascending: true });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ users: (data || []).map(toPublic) });
}

export async function POST(request: NextRequest) {
  const session = await readSession(request);
  if (!session) return NextResponse.json({ error: "Non connecté" }, { status: 401 });
  if (session.role !== "administrateur") {
    return NextResponse.json({ error: "Seul un administrateur peut créer un compte" }, { status: 403 });
  }

  const body = await request.json();
  const firstName = String(body.firstName || "").trim();
  const lastName = String(body.lastName || "").trim();
  const sex = String(body.sex || "").trim();
  const email = String(body.email || "").trim().toLowerCase();
  const password = String(body.password || "");
  const role = String(body.role || "administrateur");
  const photoUrl = typeof body.photoUrl === "string" ? body.photoUrl : null;

  if (!firstName || !lastName || !email || !password) {
    return NextResponse.json({ error: "Nom, prénom, email et mot de passe sont requis" }, { status: 400 });
  }
  if (!SEXES.includes(sex)) {
    return NextResponse.json({ error: "Sexe invalide" }, { status: 400 });
  }
  if (!ROLES.includes(role)) {
    return NextResponse.json({ error: "Rôle invalide" }, { status: 400 });
  }
  if (password.length < 6) {
    return NextResponse.json({ error: "Le mot de passe doit contenir au moins 6 caractères" }, { status: 400 });
  }
  if (photoUrl && photoUrl.length > 700_000) {
    return NextResponse.json({ error: "La photo est trop lourde" }, { status: 400 });
  }

  const supabase = getAdminSupabase();
  const { data, error } = await supabase
    .from("admin_users")
    .insert({
      first_name: firstName,
      last_name: lastName,
      sex,
      email,
      password_hash: hashPassword(password),
      photo_url: photoUrl || null,
      role,
      is_active: true,
    })
    .select("id, first_name, last_name, sex, email, photo_url, role, is_active, last_login_at, created_at")
    .single();

  if (error) {
    const duplicate = error.code === "23505";
    return NextResponse.json(
      { error: duplicate ? "Cet email est déjà utilisé" : error.message },
      { status: duplicate ? 409 : 500 }
    );
  }

  if (!isUnloggedAdmin(session.email)) {
    await writeSecurityLog({
      actorEmail: session.email,
      actorName: `${session.firstName} ${session.lastName}`,
      role: session.role,
      action: `Création du compte ${email} (${role})`,
      module: "Utilisateurs",
      ip: clientIp(request),
      status: "Succès",
    });
  }

  return NextResponse.json({ user: toPublic(data) }, { status: 201 });
}
