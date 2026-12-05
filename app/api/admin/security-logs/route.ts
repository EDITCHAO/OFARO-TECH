import { NextRequest, NextResponse } from "next/server";
import { getAdminSupabase, isUnloggedAdmin, readSession, UNLOGGED_ADMIN_EMAIL } from "@/lib/admin-accounts";

export async function GET(request: NextRequest) {
  const session = await readSession(request);
  if (!session) return NextResponse.json({ error: "Non connecté" }, { status: 401 });

  const supabase = getAdminSupabase();
  const { data, error } = await supabase
    .from("security_logs")
    .select("id, created_at, actor_name, actor_email, role, action, module, ip, status")
    .order("created_at", { ascending: false })
    .limit(200);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const logs = (data || [])
    .filter((log) => !isUnloggedAdmin(log.actor_email))
    .filter((log) => !String(log.action || "").toLowerCase().includes(UNLOGGED_ADMIN_EMAIL))
    .map((log) => ({
      id: log.id,
      timestamp: new Date(log.created_at).toLocaleString("fr-FR"),
      user: log.actor_name || log.actor_email || "—",
      email: log.actor_email || "",
      role: log.role || "—",
      action: log.action,
      module: log.module,
      ip: log.ip || "—",
      status: log.status,
    }));

  return NextResponse.json({ logs });
}
