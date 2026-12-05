import { NextRequest, NextResponse } from "next/server";
import { getAdminSupabase, readSession, writeSecurityLog, clientIp } from "@/lib/admin-accounts";

export const dynamic = "force-dynamic";

const TABLES = ["quote_requests", "contact_messages", "service_requests", "applications", "internship_requests"] as const;
type TableName = (typeof TABLES)[number];

const ACCESS: Record<TableName, string[]> = {
  quote_requests: ["administrateur", "commercial"],
  contact_messages: ["administrateur", "commercial"],
  service_requests: ["administrateur", "commercial"],
  applications: ["administrateur", "rh"],
  internship_requests: ["administrateur", "rh"],
};

const STATUS_TO_DB: Record<TableName, Record<string, string>> = {
  quote_requests: {
    Nouveau: "nouveau",
    "En analyse": "en_analyse",
    "En cours": "en_cours_de_traitement",
    "En cours de traitement": "en_cours_de_traitement",
    Traité: "traite",
    "Sans suite": "sans_suite",
  },
  contact_messages: {
    Nouveau: "nouveau",
    "En analyse": "en_analyse",
    Répondue: "repondue",
  },
  service_requests: {
    Nouveau: "nouvelle",
    "En analyse": "en_analyse",
    "En cours": "en_cours",
    "En cours de traitement": "en_cours",
    Traité: "terminee",
    "Sans suite": "rejetee",
  },
  applications: {
    Nouveau: "nouvelle",
    Nouvelle: "nouvelle",
    "En analyse": "en_analyse",
    "En cours de traitement": "en_cours_de_traitement",
    Retenu: "retenu",
    Rejeté: "rejete",
    "Sans suite": "sans_suite",
  },
  internship_requests: {
    Nouveau: "nouvelle",
    Nouvelle: "nouvelle",
    "En analyse": "en_analyse",
    "En cours de traitement": "en_cours_de_traitement",
    Retenu: "retenu",
    Rejeté: "rejete",
    "Sans suite": "sans_suite",
  },
};

const POSITION_LABELS: Record<string, string> = {
  "systeme-informatique": "Architecte Système Informatique",
  "dev-fullstack": "Développeur Full-Stack",
  "dev-frontend": "Développeur Frontend",
  "dev-mobile": "Développeur Mobile",
  "dev-backend": "Développeur Backend",
  devops: "DevOps Engineer",
  designer: "UI/UX Designer",
  "chef-projet": "Chef de projet",
  "reseaux-informatiques": "Ingénieur Réseaux Informatiques",
  cybersecurite: "Expert Cybersécurité",
  "maintenance-informatique": "Technicien Maintenance Informatique",
  commercial: "Commercial",
  stage: "Stage",
  alternance: "Alternance",
};

function displayStatus(value?: string | null) {
  const map: Record<string, string> = {
    nouveau: "Nouveau",
    nouvelle: "Nouveau",
    en_analyse: "En analyse",
    en_attente: "En analyse",
    en_cours: "En cours de traitement",
    en_cours_de_traitement: "En cours de traitement",
    traite: "Traité",
    terminee: "Traité",
    repondue: "Répondue",
    sans_suite: "Sans suite",
    rejetee: "Sans suite",
    rejete: "Rejeté",
    retenu: "Retenu",
    acceptee: "Retenu",
    refusee: "Rejeté",
  };
  return map[(value || "").toLowerCase()] || value || "Nouveau";
}

function formatDate(value?: string | null) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleString("fr-FR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function parseServices(value: unknown) {
  if (Array.isArray(value)) return value.map(String);
  if (!value) return [];
  try {
    const parsed = JSON.parse(String(value));
    return Array.isArray(parsed) ? parsed.map(String) : [String(parsed)];
  } catch {
    return [String(value)];
  }
}

function canUse(role: string, table: TableName) {
  return ACCESS[table].includes(role);
}

function resolveTarget(table: string, id: string | number) {
  const value = String(id);
  if (value.startsWith("application-")) return { table: "applications" as TableName, id: value.slice("application-".length) };
  if (value.startsWith("internship-")) return { table: "internship_requests" as TableName, id: value.slice("internship-".length) };
  if (!TABLES.includes(table as TableName)) return null;
  return { table: table as TableName, id: value };
}

function mapQuote(row: any) {
  return {
    id: String(row.id),
    reference: row.reference_number || `DV-${row.id}`,
    companyName: row.company_name || "",
    activityField: row.sector || "",
    email: row.email || "",
    phone: row.phone || "",
    city: row.city || "",
    contactPersonName: `${row.contact_first_name || ""} ${row.contact_last_name || ""}`.trim(),
    desiredServices: parseServices(row.services),
    description: row.project_description || "",
    hasLogo: row.has_logo ? "Oui" : "Non",
    hasDomainName: row.has_domain ? "Oui" : "Non",
    domainName: row.domain_name || "",
    keyFeatures: row.key_feature || "",
    expectedResult: row.expected_result || "",
    budget: row.budget || "",
    deliveryDate: row.desired_delivery_date || "",
    status: displayStatus(row.status),
    createdAt: formatDate(row.created_at),
    isRead: row.is_read ?? false,
  };
}

function mapMessage(row: any) {
  return {
    id: String(row.id),
    reference: `MSG-${String(row.id).padStart(3, "0")}`,
    name: row.full_name || "",
    email: row.email || "",
    phone: row.phone || "",
    subject: row.subject || "",
    message: row.message || "",
    response: row.response || "",
    status: displayStatus(row.status),
    isRead: row.is_read ?? false,
    createdAt: formatDate(row.created_at),
  };
}

function mapService(row: any) {
  return {
    id: String(row.id),
    reference: row.reference_number || `SR-${row.id}`,
    name: row.client_name || "",
    email: row.client_email || "",
    phone: row.client_phone || "",
    service: row.service_type || "",
    description: row.description || "",
    message: row.description || "",
    status: displayStatus(row.status),
    createdAt: formatDate(row.submitted_at),
  };
}

function mapApplication(row: any, kind: "application" | "internship") {
  const positionRaw = kind === "internship" ? row.internship_type || "" : row.position_sought || "";
  const position = POSITION_LABELS[positionRaw] || positionRaw;
  let type: "Emploi" | "Stage" | "Offre" = kind === "internship" || positionRaw === "stage" ? "Stage" : "Emploi";
  if (kind === "application" && row.application_type === "offre") type = "Offre";
  return {
    id: `${kind}-${row.id}`,
    reference: row.reference_number || `${kind === "internship" ? "ST" : "APP"}-${String(row.id).padStart(3, "0")}`,
    type,
    position,
    fullName: `${row.first_name || ""} ${row.last_name || ""}`.trim(),
    email: row.email || "",
    phone: row.phone || "",
    education: row.education_level || "",
    experience: kind === "internship" ? row.internship_objectives || "" : row.professional_experience || "",
    cvFileName: row.cv_file_name || "",
    cvFilePath: row.cv_file_path || "",
    status: displayStatus(row.status),
    createdAt: formatDate(row.submitted_at),
    applicationType: row.application_type || kind,
  };
}

export async function GET(request: NextRequest) {
  const session = await readSession(request);
  if (!session) return NextResponse.json({ error: "Connexion requise" }, { status: 401 });

  const supabase = getAdminSupabase();
  const role = session.role;
  const empty = { data: [] as any[], error: null };

  const [quotes, archivedQuotes, messages, archivedMessages, services, archivedServices, applications, archivedApplications, internships, archivedInternships] = await Promise.all([
    canUse(role, "quote_requests") ? supabase.from("quote_requests").select("*").eq("is_archived", false).order("created_at", { ascending: false }) : empty,
    canUse(role, "quote_requests") ? supabase.from("quote_requests").select("*").eq("is_archived", true).order("created_at", { ascending: false }) : empty,
    canUse(role, "contact_messages") ? supabase.from("contact_messages").select("*").eq("is_archived", false).order("created_at", { ascending: false }) : empty,
    canUse(role, "contact_messages") ? supabase.from("contact_messages").select("*").eq("is_archived", true).order("created_at", { ascending: false }) : empty,
    canUse(role, "service_requests") ? supabase.from("service_requests").select("*").eq("is_archived", false).order("submitted_at", { ascending: false }) : empty,
    canUse(role, "service_requests") ? supabase.from("service_requests").select("*").eq("is_archived", true).order("submitted_at", { ascending: false }) : empty,
    canUse(role, "applications") ? supabase.from("applications").select("*").eq("is_archived", false).order("submitted_at", { ascending: false }) : empty,
    canUse(role, "applications") ? supabase.from("applications").select("*").eq("is_archived", true).order("submitted_at", { ascending: false }) : empty,
    canUse(role, "internship_requests") ? supabase.from("internship_requests").select("*").eq("is_archived", false).order("submitted_at", { ascending: false }) : empty,
    canUse(role, "internship_requests") ? supabase.from("internship_requests").select("*").eq("is_archived", true).order("submitted_at", { ascending: false }) : empty,
  ]);

  const failed = [quotes, archivedQuotes, messages, archivedMessages, services, archivedServices, applications, archivedApplications, internships, archivedInternships].find((result) => result.error);
  if (failed?.error) {
    console.error("Chargement CRM:", failed.error);
    return NextResponse.json({ error: "Impossible de charger les demandes" }, { status: 500 });
  }

  return NextResponse.json({
    quotes: (quotes.data || []).map(mapQuote),
    messages: (messages.data || []).map(mapMessage),
    serviceRequests: (services.data || []).map(mapService),
    applications: [
      ...(internships.data || []).map((row) => mapApplication(row, "internship")),
      ...(applications.data || []).map((row) => mapApplication(row, "application")),
    ],
    archivedQuotes: (archivedQuotes.data || []).map(mapQuote),
    archivedMessages: (archivedMessages.data || []).map(mapMessage),
    archivedServiceRequests: (archivedServices.data || []).map(mapService),
    archivedApplications: [
      ...(archivedInternships.data || []).map((row) => mapApplication(row, "internship")),
      ...(archivedApplications.data || []).map((row) => mapApplication(row, "application")),
    ],
  });
}

export async function PATCH(request: NextRequest) {
  const session = await readSession(request);
  if (!session) return NextResponse.json({ error: "Connexion requise" }, { status: 401 });

  const body = await request.json();
  const op = body.op as string;
  const target = resolveTarget(body.table, body.id ?? body.ids?.[0] ?? "");
  if (!target || !canUse(session.role, target.table)) {
    return NextResponse.json({ error: "Action non autorisée" }, { status: 403 });
  }

  const supabase = getAdminSupabase();
  const now = new Date().toISOString();

  if (op === "read") {
    const ids = (body.ids || []).map((id: string | number) => resolveTarget(body.table, id)?.id).filter(Boolean);
    const { error } = await supabase.from(target.table).update({ is_read: true, updated_at: now }).in("id", ids);
    if (error) return NextResponse.json({ error: "Mise à jour impossible" }, { status: 500 });
    return NextResponse.json({ success: true });
  }

  if (op === "archive") {
    const { error } = await supabase.from(target.table).update({ is_archived: Boolean(body.archived), updated_at: now }).eq("id", target.id);
    if (error) return NextResponse.json({ error: "Archivage impossible" }, { status: 500 });
    await writeSecurityLog({
      actorName: `${session.firstName} ${session.lastName}`.trim(),
      actorEmail: session.email,
      role: session.role,
      action: body.archived ? `Archivage ${target.table} #${target.id}` : `Restauration ${target.table} #${target.id}`,
      module: "Relation client",
      ip: clientIp(request),
      status: "Succès",
    });
    return NextResponse.json({ success: true });
  }

  if (op === "reply") {
    if (target.table !== "contact_messages") return NextResponse.json({ error: "Action non autorisée" }, { status: 403 });
    const reply = String(body.reply || "").trim();
    if (!reply) return NextResponse.json({ error: "La réponse est vide" }, { status: 400 });
    const { error } = await supabase.from("contact_messages").update({
      response: reply,
      responded_at: now,
      status: "repondue",
      is_read: true,
      updated_at: now,
    }).eq("id", target.id);
    if (error) return NextResponse.json({ error: "Enregistrement impossible" }, { status: 500 });
    await writeSecurityLog({
      actorName: `${session.firstName} ${session.lastName}`.trim(),
      actorEmail: session.email,
      role: session.role,
      action: `Réponse enregistrée sur le message #${target.id}`,
      module: "Messages de contact",
      ip: clientIp(request),
      status: "Succès",
    });
    return NextResponse.json({ success: true, emailed: false });
  }

  if (op === "status") {
    const dbStatus = STATUS_TO_DB[target.table][body.status];
    if (!dbStatus) return NextResponse.json({ error: "Statut inconnu" }, { status: 400 });
    const { error } = await supabase.from(target.table).update({ status: dbStatus, updated_at: now }).eq("id", target.id);
    if (error) return NextResponse.json({ error: "Mise à jour impossible" }, { status: 500 });
    await writeSecurityLog({
      actorName: `${session.firstName} ${session.lastName}`.trim(),
      actorEmail: session.email,
      role: session.role,
      action: `Statut ${target.table} #${target.id} : ${body.status}`,
      module: "Relation client",
      ip: clientIp(request),
      status: "Succès",
    });
    return NextResponse.json({ success: true });
  }

  return NextResponse.json({ error: "Opération inconnue" }, { status: 400 });
}

export async function DELETE(request: NextRequest) {
  const session = await readSession(request);
  if (!session) return NextResponse.json({ error: "Connexion requise" }, { status: 401 });

  const body = await request.json();
  const ids: Array<string | number> = body.ids || (body.id ? [body.id] : []);
  if (!ids.length) return NextResponse.json({ error: "Aucun élément" }, { status: 400 });

  const supabase = getAdminSupabase();
  for (const rawId of ids) {
    const target = resolveTarget(body.table, rawId);
    if (!target || !canUse(session.role, target.table)) {
      return NextResponse.json({ error: "Action non autorisée" }, { status: 403 });
    }
    const { error } = await supabase.from(target.table).delete().eq("id", target.id).eq("is_archived", true);
    if (error) return NextResponse.json({ error: "Suppression impossible" }, { status: 500 });
  }

  await writeSecurityLog({
    actorName: `${session.firstName} ${session.lastName}`.trim(),
    actorEmail: session.email,
    role: session.role,
    action: `Suppression définitive de ${ids.length} élément(s) archivé(s)`,
    module: "Archives",
    ip: clientIp(request),
    status: "Succès",
  });

  return NextResponse.json({ success: true });
}
