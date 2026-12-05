import { NextRequest, NextResponse } from "next/server";
import {
  clientIp,
  getAdminSupabase,
  isUnloggedAdmin,
  readSession,
  UNLOGGED_ADMIN_EMAIL,
  writeSecurityLog,
} from "@/lib/admin-accounts";

export async function POST(request: NextRequest) {
  const session = await readSession(request);
  if (!session) return NextResponse.json({ error: "Non connecté" }, { status: 401 });

  const body = await request.json().catch(() => ({}));
  const action = String(body.action || "").trim().slice(0, 240);
  const moduleName = String(body.module || "Back-office").trim().slice(0, 80);
  if (!action) return NextResponse.json({ error: "Action manquante" }, { status: 400 });

  await writeSecurityLog({
    actorEmail: session.email,
    actorName: `${session.firstName} ${session.lastName}`,
    role: session.role,
    action,
    module: moduleName,
    ip: clientIp(request),
    status: "Info",
  });

  return NextResponse.json({ success: true });
}

export async function GET(request: NextRequest) {
  const session = await readSession(request);
  if (!session) return NextResponse.json({ error: "Non connecté" }, { status: 401 });
  if (session.role !== "administrateur") {
    return NextResponse.json({ error: "Seul un administrateur peut consulter le journal" }, { status: 403 });
  }

  const supabase = getAdminSupabase();
  const { data, error } = await supabase
    .from("security_logs")
    .select("id, created_at, actor_name, actor_email, role, action, module, ip, status")
    .order("created_at", { ascending: false })
    .limit(500);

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
