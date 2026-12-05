import { NextRequest, NextResponse } from "next/server";
import {
  clientIp,
  getAdminSupabase,
  isUnloggedAdmin,
  readSession,
  writeSecurityLog,
} from "@/lib/admin-accounts";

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
