import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { readSession, requireAdmin } from '@/lib/admin-accounts';

// GET : Récupérer tous les partenaires
export async function GET(request: NextRequest) {
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    
    if (!supabaseUrl || !supabaseServiceKey) {
      console.error('Configuration Supabase manquante dans GET partners');
      return NextResponse.json({ error: 'Configuration serveur incomplète' }, { status: 500 });
    }
    
    const supabase = createClient(supabaseUrl, supabaseServiceKey);
    
    const session = await readSession(request);
    const canSeeDrafts = !!session && ['administrateur', 'editeur', 'commercial', 'rh'].includes(session.role);
    let query = supabase.from('partners').select('*').order('display_order', { ascending: true });
    if (!canSeeDrafts) query = query.eq('is_published', true);
    const { data, error } = await query;

    if (error) {
      console.error('Erreur Supabase GET partners:', error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(
      { partners: data || [] },
      { headers: { 'Cache-Control': canSeeDrafts ? 'private, no-store' : 'public, max-age=60, stale-while-revalidate=300' } }
    );
  } catch (error: any) {
    console.error('Erreur serveur GET partners:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// POST : Créer un nouveau partenaire
export async function POST(request: NextRequest) {
  const denied = await requireAdmin(request, ['editeur', 'commercial', 'rh']);
  if (denied) return denied;
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    
    if (!supabaseUrl || !supabaseServiceKey) {
      console.error('Configuration Supabase manquante dans POST partner');
      return NextResponse.json({ error: 'Configuration serveur incomplète' }, { status: 500 });
    }
    
    const supabase = createClient(supabaseUrl, supabaseServiceKey);
    
    const body = await request.json();
    const { name, logo_url, website, display_order, is_published } = body;

    // Validation
    if (!name || !logo_url) {
      return NextResponse.json(
        { error: 'Le nom et le logo sont obligatoires' },
        { status: 400 }
      );
    }

    const { data, error } = await supabase
      .from('partners')
      .insert([
        {
          name,
          logo_url,
          website: website || null,
          display_order: display_order || 1,
          is_published: is_published !== false,
        },
      ])
      .select()
      .single();

    if (error) {
      console.error('Erreur Supabase POST partner:', error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ partner: data }, { status: 201 });
  } catch (error: any) {
    console.error('Erreur serveur POST partner:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
