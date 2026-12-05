import { NextRequest, NextResponse } from "next/server";
import { ADMIN_COOKIE, createSessionToken } from "@/lib/admin-session";
import {
  clientIp,
  getAdminSupabase,
  isUnloggedAdmin,
  verifyPassword,
  writeSecurityLog,
} from "@/lib/admin-accounts";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");

    if (!email || !password) {
      return NextResponse.json({ error: "Email et mot de passe requis" }, { status: 400 });
    }

    const supabase = getAdminSupabase();
    const { data: account, error } = await supabase
      .from("admin_users")
      .select("id, first_name, last_name, email, password_hash, role, is_active, photo_url")
      .eq("email", email)
      .maybeSingle();

    const valid = !!account && account.is_active && verifyPassword(password, account.password_hash);

    if (!valid) {
      if (!isUnloggedAdmin(email)) {
        await writeSecurityLog({
          actorEmail: email,
          actorName: account ? `${account.first_name} ${account.last_name}` : email,
          role: account?.role,
          action: "Tentative de connexion refusée",
          module: "Authentification",
          ip: clientIp(request),
          status: "Échec",
        });
      }
      return NextResponse.json({ error: "Email ou mot de passe incorrect" }, { status: 401 });
    }

    await supabase
      .from("admin_users")
      .update({ last_login_at: new Date().toISOString() })
      .eq("id", account.id);

    if (!isUnloggedAdmin(account.email)) {
      await writeSecurityLog({
        actorEmail: account.email,
        actorName: `${account.first_name} ${account.last_name}`,
        role: account.role,
        action: "Connexion au back-office",
        module: "Authentification",
        ip: clientIp(request),
        status: "Succès",
      });
    }

    const token = await createSessionToken({
      id: account.id,
      email: account.email,
      role: account.role,
      firstName: account.first_name,
      lastName: account.last_name,
    });

    const response = NextResponse.json({
      user: {
        id: account.id,
        email: account.email,
        role: account.role,
        firstName: account.first_name,
        lastName: account.last_name,
        photoUrl: account.photo_url,
      },
    });
    response.cookies.set(ADMIN_COOKIE, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    return response;
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Erreur serveur" }, { status: 500 });
  }
}
