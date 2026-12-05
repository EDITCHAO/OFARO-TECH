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

export async function PATCH(request: NextRequest, { params }: { params: { id: string } }) {
  const session = await readSession(request);
  if (!session) return NextResponse.json({ error: "Non connecté" }, { status: 401 });
  if (session.role !== "administrateur") {
    return NextResponse.json({ error: "Seul un administrateur peut modifier un compte" }, { status: 403 });
  }

  const body = await request.json();
  const firstName = String(body.firstName || "").trim();
  const lastName = String(body.lastName || "").trim();
  const sex = String(body.sex || "").trim();
  const email = String(body.email || "").trim().toLowerCase();
  const role = String(body.role || "");
  const password = String(body.password || "");
  const photoUrl = body.photoUrl;

  if (!firstName || !lastName || !email) {
    return NextResponse.json({ error: "Nom, prénom et email sont requis" }, { status: 400 });
  }
  if (!SEXES.includes(sex)) return NextResponse.json({ error: "Sexe invalide" }, { status: 400 });
  if (!ROLES.includes(role)) return NextResponse.json({ error: "Rôle invalide" }, { status: 400 });
  if (password && password.length < 6) {
    return NextResponse.json({ error: "Le mot de passe doit contenir au moins 6 caractères" }, { status: 400 });
  }
  if (typeof photoUrl === "string" && photoUrl.length > 700_000) {
    return NextResponse.json({ error: "La photo est trop lourde" }, { status: 400 });
  }

  const supabase = getAdminSupabase();
  const { data: target } = await supabase
    .from("admin_users")
    .select("id, email")
    .eq("id", params.id)
    .maybeSingle();
  if (!target) return NextResponse.json({ error: "Compte introuvable" }, { status: 404 });

  const update: Record<string, unknown> = {
    first_name: firstName,
    last_name: lastName,
    sex,
    email,
    role,
  };
  if (password) update.password_hash = hashPassword(password);
  if (typeof photoUrl === "string") update.photo_url = photoUrl || null;

  const { data, error } = await supabase
    .from("admin_users")
    .update(update)
    .eq("id", params.id)
    .select("id, first_name, last_name, sex, email, photo_url, role, is_active, last_login_at, created_at")
    .single();

  if (error) {
    const duplicate = error.code === "23505";
    return NextResponse.json(
      { error: duplicate ? "Cet email est déjà utilisé" : error.message },
      { status: duplicate ? 409 : 500 }
    );
  }

  if (!isUnloggedAdmin(session.email) && !isUnloggedAdmin(target.email) && !isUnloggedAdmin(email)) {
    await writeSecurityLog({
      actorEmail: session.email,
      actorName: `${session.firstName} ${session.lastName}`,
      role: session.role,
      action: `Modification du compte ${email}`,
      module: "Utilisateurs",
      ip: clientIp(request),
      status: "Succès",
    });
  }

  return NextResponse.json({
    user: {
      id: data.id,
      firstName: data.first_name,
      lastName: data.last_name,
      sex: data.sex,
      email: data.email,
      photoUrl: data.photo_url,
      role: data.role,
      isActive: data.is_active,
      lastLoginAt: data.last_login_at,
      createdAt: data.created_at,
    },
  });
}

export async function DELETE(request: NextRequest, { params }: { params: { id: string } }) {
  const session = await readSession(request);
  if (!session) return NextResponse.json({ error: "Non connecté" }, { status: 401 });
  if (session.role !== "administrateur") {
    return NextResponse.json({ error: "Seul un administrateur peut supprimer un compte" }, { status: 403 });
  }
  if (session.id === params.id) {
    return NextResponse.json({ error: "Vous ne pouvez pas supprimer votre propre compte" }, { status: 400 });
  }

  const supabase = getAdminSupabase();
  const { data: target } = await supabase
    .from("admin_users")
    .select("id, email, first_name, last_name")
    .eq("id", params.id)
    .maybeSingle();

  if (!target) return NextResponse.json({ error: "Compte introuvable" }, { status: 404 });
  if (isUnloggedAdmin(target.email)) {
    return NextResponse.json({ error: "Ce compte ne peut pas être supprimé" }, { status: 400 });
  }

  const { error } = await supabase.from("admin_users").delete().eq("id", params.id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  if (!isUnloggedAdmin(session.email)) {
    await writeSecurityLog({
      actorEmail: session.email,
      actorName: `${session.firstName} ${session.lastName}`,
      role: session.role,
      action: `Suppression du compte ${target.email}`,
      module: "Utilisateurs",
      ip: clientIp(request),
      status: "Succès",
    });
  }

  return NextResponse.json({ success: true });
}
