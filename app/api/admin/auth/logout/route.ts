import { NextRequest, NextResponse } from "next/server";
import { ADMIN_COOKIE } from "@/lib/admin-session";
import { clientIp, isUnloggedAdmin, readSession, writeSecurityLog } from "@/lib/admin-accounts";

export async function POST(request: NextRequest) {
  const session = await readSession(request);
  if (session && !isUnloggedAdmin(session.email)) {
    await writeSecurityLog({
      actorEmail: session.email,
      actorName: `${session.firstName} ${session.lastName}`,
      role: session.role,
      action: "Déconnexion du back-office",
      module: "Authentification",
      ip: clientIp(request),
      status: "Info",
    });
  }

  const response = NextResponse.json({ success: true });
  response.cookies.set(ADMIN_COOKIE, "", { httpOnly: true, path: "/", maxAge: 0 });
  return response;
}
