import { NextRequest, NextResponse } from "next/server";
import { getAdminSupabase } from "@/lib/admin-accounts";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const company = String(body.company_name || body.companyName || "").trim();
    const email = String(body.email || body.client_email || "").trim();
    const phone = String(body.phone || body.client_phone || "").trim();
    const description = String(body.description || body.project_description || "").trim();
    const services = body.desired_services || body.services || (body.project_type ? [body.project_type] : []);

    if (!company || !email || !phone || !description) {
      return NextResponse.json({ error: "Tous les champs obligatoires doivent être remplis" }, { status: 400 });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: "Adresse email invalide" }, { status: 400 });
    }

    const contactName = String(body.contact_person_name || body.client_name || "").trim();
    const [firstName, ...rest] = contactName.split(" ").filter(Boolean);
    const reference = `DV-${Date.now().toString().slice(-8)}`;

    const supabase = getAdminSupabase();
    const { error } = await supabase.from("quote_requests").insert({
      company_name: company,
      sector: body.activity_field || body.sector || null,
      email,
      phone,
      city: body.city || null,
      services: JSON.stringify(Array.isArray(services) ? services : [services]),
      project_description: description,
      has_logo: body.has_logo === "Oui" || body.has_logo === true,
      has_domain: body.has_domain_name === "Oui" || body.has_domain === true,
      domain_name: body.domain_name || null,
      key_feature: body.key_features || body.key_feature || null,
      expected_result: body.expected_result || null,
      budget: body.budget || null,
      contact_first_name: firstName || company,
      contact_last_name: rest.join(" ") || firstName || company,
      desired_delivery_date: body.delivery_date || body.deadline || null,
      status: "nouveau",
      reference_number: reference,
      is_read: false,
      is_archived: false,
    });

    if (error) {
      console.error("Insertion devis:", error);
      return NextResponse.json({ error: "Une erreur est survenue lors du traitement de votre demande" }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      message: "Votre demande de devis a été envoyée avec succès",
      reference,
    }, { status: 201 });
  } catch (error) {
    console.error("Erreur devis:", error);
    return NextResponse.json({ error: "Une erreur est survenue lors du traitement de votre demande" }, { status: 500 });
  }
}
