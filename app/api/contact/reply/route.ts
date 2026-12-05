import { NextRequest, NextResponse } from "next/server";
import { clientIp, getAdminSupabase, readSession, writeSecurityLog } from "@/lib/admin-accounts";

export async function POST(request: NextRequest) {
  const session = await readSession(request);
  if (!session || !["administrateur", "commercial"].includes(session.role)) {
    return NextResponse.json({ error: "Connexion requise" }, { status: 401 });
  }

  const body = await request.json();
  const reply = String(body.reply || "").trim();
  const messageId = body.messageId;
  if (!messageId || !reply) {
    return NextResponse.json({ error: "Le message et la réponse sont obligatoires" }, { status: 400 });
  }

  const supabase = getAdminSupabase();
  const now = new Date().toISOString();
  const { error } = await supabase.from("contact_messages").update({
    response: reply,
    responded_at: now,
    status: "repondue",
    is_read: true,
    updated_at: now,
  }).eq("id", messageId);

  if (error) return NextResponse.json({ error: "Enregistrement impossible" }, { status: 500 });

  await writeSecurityLog({
    actorName: `${session.firstName} ${session.lastName}`.trim(),
    actorEmail: session.email,
    role: session.role,
    action: `Réponse enregistrée sur le message #${messageId}`,
    module: "Messages de contact",
    ip: clientIp(request),
    status: "Succès",
  });

  return NextResponse.json({ success: true, emailed: false });
}
