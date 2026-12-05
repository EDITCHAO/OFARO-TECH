import { NextRequest, NextResponse } from "next/server";
import { getAdminSupabase, readSession } from "@/lib/admin-accounts";

export async function GET(request: NextRequest) {
  const session = await readSession(request);
  if (!session) {
    return NextResponse.json({ error: "Non connecté" }, { status: 401 });
  }

  const supabase = getAdminSupabase();
  const { data } = await supabase
    .from("admin_users")
    .select("id, first_name, last_name, email, role, photo_url, sex")
    .eq("id", session.id)
    .maybeSingle();

  if (!data) {
    return NextResponse.json({ error: "Compte introuvable" }, { status: 401 });
  }

  return NextResponse.json({
    user: {
      id: data.id,
      email: data.email,
      role: data.role,
      firstName: data.first_name,
      lastName: data.last_name,
      sex: data.sex,
      photoUrl: data.photo_url,
    },
  });
}
