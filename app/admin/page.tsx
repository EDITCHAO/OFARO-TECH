"use client";

import React, { useState, useEffect, useMemo, useRef, useCallback } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  FaChartBar, FaFileAlt, FaNewspaper, FaProjectDiagram, FaCog, FaUsers,
  FaEnvelope, FaEye, FaUserShield, FaDatabase, FaFolder, FaShieldAlt,
  FaUserTie, FaCheck, FaTimes, FaSearch, FaFilter, FaDownload, FaPlus,
  FaEdit, FaTrash, FaReply, FaStar, FaLock, FaSignOutAlt, FaSync,
  FaExternalLinkAlt, FaMobileAlt, FaLaptopCode, FaDesktop, FaPalette,
  FaNetworkWired, FaTools, FaServer, FaChartLine, FaBuilding, FaGraduationCap,
  FaHospital, FaShoppingCart, FaGlobe, FaCheckCircle, FaClock, FaExclamationTriangle,
  FaInfoCircle, FaImage, FaUpload, FaCloudUploadAlt, FaCamera, FaArchive, FaBriefcase,
  FaChevronDown, FaChevronUp,
  FaBars, FaHandshake, FaMapMarkerAlt
} from "react-icons/fa";

import {
  AdminStore, UserRole, QuoteStatus, MessageStatus, ApplicationStatus,
  AdminUser, ServiceItem, RealizationItem, TestimonialItem, ArticleItem,
  QuoteRequestItem, ContactMessageItem, JobApplicationItem, ClientItem,
  TeamMemberItem, DocumentItem, MediaItem, SEOSettingItem, PageContentItem, LogItem,
  PartnerItem
} from "@/lib/admin-store";
import { sortData, confirmDelete, getStatusColor } from "@/lib/admin-utils";
import SortButton from "@/components/admin/SortButton";
import ProjectsManagement from "@/components/admin/ProjectsManagement";
import ReglagesSection from "@/components/admin/ReglagesSection";

export default function AdminDashboard() {
  const [activeMenu, setActiveMenu] = useState<string>("dashboard");
  const [currentRole, setCurrentRole] = useState<UserRole>("administrateur");
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [modalType, setModalType] = useState<string>("");
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [toastType, setToastType] = useState<"success" | "error">("success");
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState<boolean>(false); // Nouveau état pour menu mobile

  // Lire le menu actif depuis l'URL au chargement
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const menuParam = params.get('menu');
    const dedicatedPages: Record<string, string> = {
      equipe: '/admin/equipe',
      documents: '/admin/documents',
      mediatheque: '/admin/mediatheque',
      services: '/admin/services',
      temoignages: '/admin/temoignages',
      offres: '/admin/offres',
    };
    if (menuParam && dedicatedPages[menuParam]) {
      window.location.replace(dedicatedPages[menuParam]);
      return;
    }
    if (menuParam) {
      setActiveMenu(menuParam);
    }
  }, []);

  // Image upload state
  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadPreview, setUploadPreview] = useState<string | null>(null);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  // Ref dédiée au logo partenaire (évite tout conflit avec la modale photo réalisation)
  const partnerLogoInputRef = useRef<HTMLInputElement>(null);
  // Logos partenaires dont l'image n'a pas pu être chargée (affichage de secours)
  const [partnerImageErrors, setPartnerImageErrors] = useState<Record<string, boolean>>({});
  const sidebarRef = useRef<HTMLElement>(null); // Ref pour préserver la position de scroll du sidebar
  const [savedScrollPosition, setSavedScrollPosition] = useState<number>(0);

  // Sauvegarder la position de scroll du sidebar en continu
  useEffect(() => {
    const sidebar = sidebarRef.current;
    if (!sidebar) return;

    const handleScroll = () => {
      setSavedScrollPosition(sidebar.scrollTop);
    };

    sidebar.addEventListener('scroll', handleScroll);
    return () => sidebar.removeEventListener('scroll', handleScroll);
  }, []);

  // Restaurer la position de scroll après chaque render
  useEffect(() => {
    if (sidebarRef.current && savedScrollPosition > 0) {
      sidebarRef.current.scrollTop = savedScrollPosition;
    }
  });

  // Data States
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [realizations, setRealizations] = useState<RealizationItem[]>([]);
  const [testimonials, setTestimonials] = useState<TestimonialItem[]>([]);
  const [articles, setArticles] = useState<ArticleItem[]>([]);
  const [quotes, setQuotes] = useState<QuoteRequestItem[]>([]);
  const [messages, setMessages] = useState<ContactMessageItem[]>([]);
  const [applications, setApplications] = useState<JobApplicationItem[]>([]);
  const [serviceRequests, setServiceRequests] = useState<any[]>([]);
  const [partners, setPartners] = useState<PartnerItem[]>([]);
  
  // États pour les éléments archivés
  const [archivedQuotes, setArchivedQuotes] = useState<QuoteRequestItem[]>([]);
  const [archivedMessages, setArchivedMessages] = useState<ContactMessageItem[]>([]);
  const [archivedApplications, setArchivedApplications] = useState<JobApplicationItem[]>([]);
  const [archivedServiceRequests, setArchivedServiceRequests] = useState<any[]>([]);
  const [archiveCategory, setArchiveCategory] = useState<string>("devis"); // Onglet actif dans les archives // Demandes de service
  const [clients, setClients] = useState<ClientItem[]>([]);
  const [team, setTeam] = useState<TeamMemberItem[]>([]);

  // États de tri pour les tableaux
  const [sortField, setSortField] = useState<string>('createdAt');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [emailReply, setEmailReply] = useState<string>('');
  const [selectedArchives, setSelectedArchives] = useState<string[]>([]);
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [media, setMedia] = useState<MediaItem[]>([]);
  const [seo, setSeo] = useState<SEOSettingItem[]>([]);
  const [pages, setPages] = useState<PageContentItem[]>([]);
  const [logs, setLogs] = useState<LogItem[]>([]);
  const [sessionUser, setSessionUser] = useState<{
    id: string;
    email: string;
    role: UserRole;
    firstName: string;
    lastName: string;
    photoUrl?: string | null;
  } | null>(null);
  const [accountForm, setAccountForm] = useState({
    firstName: "",
    lastName: "",
    sex: "Homme",
    email: "",
    password: "",
    role: "administrateur" as UserRole,
    photoUrl: "",
  });
  const [savingAccount, setSavingAccount] = useState(false);

  const [portfolioCategory, setPortfolioCategory] = useState<string>("all");
  const [quoteStatusFilter, setQuoteStatusFilter] = useState<string>("all");
  const [messageStatusFilter, setMessageStatusFilter] = useState<string>("all");
  const [serviceRequestStatusFilter, setServiceRequestStatusFilter] = useState<string>("all");
  const [applicationStatusFilter, setApplicationStatusFilter] = useState<string>("all");
  const [visitorsStats, setVisitorsStats] = useState<{ currentMonth: number; percentageChange: string }>({ currentMonth: 0, percentageChange: '0' });

  const refreshData = async () => {
    // Charger UNIQUEMENT depuis Supabase, pas depuis AdminStore
    try {
      // Fonction pour normaliser les statuts de la BDD vers l'affichage
      const normalizeStatus = (dbStatus: string): string => {
        const statusMap: { [key: string]: string } = {
          'nouveau': 'Nouveau',
          'nouvelle': 'Nouveau',
          'en_analyse': 'En analyse',
          'en_cours': 'En cours de traitement',
          'en_cours_de_traitement': 'En cours de traitement',
          'traite': 'Traité',
          'terminee': 'Traité',
          'repondue': 'Répondue',
          'sans_suite': 'Sans suite',
          'rejetee': 'Sans suite',
          'rejete': 'Sans suite',
          'retenu': 'Retenu',
          'acceptee': 'Retenu',
          'refusee': 'Rejeté',
          'en_attente': 'En analyse',
          'archivee': 'Archivé'
        };
        return statusMap[dbStatus?.toLowerCase()] || dbStatus || 'Nouveau';
      };

      // Importer le client Supabase
      const { createClient } = await import('@supabase/supabase-js');
      const supabase = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
      );

      // Charger les devis depuis Supabase (exclure les archivés)
      const { data: quotesData, error: quotesError } = await supabase
        .from('quote_requests')
        .select('*')
        .eq('is_archived', false)
        .order('created_at', { ascending: false });

      if (quotesError) throw quotesError;
      
      // Mapper les données Supabase vers le format attendu
      const mappedQuotes = (quotesData || []).map((q: any) => ({
        id: q.id,
        reference: q.reference_number || `DV-${q.id}`,
        companyName: q.company_name,
        activityField: q.sector,
        email: q.email,
        phone: q.phone,
        city: q.city,
        contactPersonName: `${q.contact_first_name} ${q.contact_last_name}`,
        desiredServices: typeof q.services === 'string' ? JSON.parse(q.services) : (q.services || []),
        description: q.project_description,
        hasLogo: q.has_logo ? 'Oui' : 'Non',
        hasDomainName: q.has_domain ? 'Oui' : 'Non',
        domainName: q.domain_name,
        keyFeatures: q.key_feature,
        expectedResult: q.expected_result,
        budget: q.budget,
        deliveryDate: q.desired_delivery_date,
        status: normalizeStatus(q.status) as QuoteStatus,
        createdAt: q.created_at,
        isRead: q.is_read ?? false
      }));
      
      // Charger les messages depuis Supabase (exclure les archivés)
      const { data: messagesData, error: messagesError } = await supabase
        .from('contact_messages')
        .select('*')
        .eq('is_archived', false)
        .order('created_at', { ascending: false });

      if (messagesError) throw messagesError;

      const mappedMessages = (messagesData || []).map((m: any) => ({
        id: m.id,
        reference: m.reference_number || `MSG-${m.id}`,
        name: m.full_name,
        email: m.email,
        phone: m.phone,
        subject: m.subject,
        message: m.message,
        status: normalizeStatus(m.status) as MessageStatus,
        isRead: m.is_read ?? false,
        createdAt: m.created_at
      }));

      // Charger les demandes de service depuis Supabase (exclure les archivées)
      const { data: serviceRequestsData, error: serviceRequestsError } = await supabase
        .from('service_requests')
        .select('*')
        .eq('is_archived', false)
        .order('submitted_at', { ascending: false });

      if (serviceRequestsError) throw serviceRequestsError;

      // Mapper les demandes de service au format attendu
      const mappedServiceRequests = (serviceRequestsData || []).map((sr: any) => ({
        id: sr.id,
        name: sr.client_name,
        email: sr.client_email,
        phone: sr.client_phone,
        service: sr.service_type,
        description: sr.description,
        message: sr.description, // Pour le modal qui cherche "message"
        status: normalizeStatus(sr.status),
        reference: sr.reference_number,
        createdAt: new Date(sr.submitted_at).toLocaleDateString('fr-FR')
      }));

      const [applicationsResult, internshipsResult] = await Promise.all([
        supabase.from('applications').select('*').eq('is_archived', false).order('submitted_at', { ascending: false }),
        supabase.from('internship_requests').select('*').eq('is_archived', false).order('submitted_at', { ascending: false })
      ]);

      if (applicationsResult.error) throw applicationsResult.error;
      if (internshipsResult.error) throw internshipsResult.error;

      const mappedApplications = [
        ...(internshipsResult.data || []).map((application: any) => ({
          id: `internship-${application.id}`,
          reference: application.reference_number || `ST-${String(application.id).padStart(3, '0')}`,
          type: 'Stage' as const,
          position: application.internship_type || '',
          fullName: `${application.first_name || ''} ${application.last_name || ''}`.trim(),
          email: application.email,
          phone: application.phone,
          education: application.education_level || '',
          experience: application.internship_objectives || '',
          cvFileName: application.cv_file_name || '',
          cvFilePath: application.cv_file_path || '',
          status: normalizeStatus(application.status) as ApplicationStatus,
          createdAt: application.submitted_at
        })),
        ...(applicationsResult.data || []).map((application: any): JobApplicationItem => {
          // Debug: Afficher les valeurs pour voir ce qui arrive
          console.log('Application ID:', application.id, '| application_type:', application.application_type, '| job_offer_id:', application.job_offer_id);
          
          return {
            id: `application-${application.id}`,
            reference: application.reference_number || `APP-${String(application.id).padStart(3, '0')}`,
            type: (application.application_type === 'offre' ? 'Offre' : 'Emploi') as 'Offre' | 'Emploi',
            position: application.position_sought || '',
            fullName: `${application.first_name || ''} ${application.last_name || ''}`.trim(),
            email: application.email,
            phone: application.phone,
            education: application.education_level || '',
            experience: application.professional_experience || '',
            cvFileName: application.cv_file_name || '',
            cvFilePath: application.cv_file_path || '',
            status: normalizeStatus(application.status) as ApplicationStatus,
            createdAt: application.submitted_at,
            applicationType: application.application_type // Ajout pour différencier
          };
        })
      ];

      // Mettre à jour les états avec les données Supabase
      setQuotes(mappedQuotes);
      setMessages(mappedMessages);
      setServiceRequests(mappedServiceRequests);
      setApplications(mappedApplications);

      // Charger les éléments archivés
      const [archivedQuotesData, archivedMessagesData, archivedServiceData, archivedAppsData, archivedInternData] = await Promise.all([
        supabase.from('quote_requests').select('*').eq('is_archived', true).order('created_at', { ascending: false }),
        supabase.from('contact_messages').select('*').eq('is_archived', true).order('created_at', { ascending: false }),
        supabase.from('service_requests').select('*').eq('is_archived', true).order('submitted_at', { ascending: false }),
        supabase.from('applications').select('*').eq('is_archived', true).order('submitted_at', { ascending: false }),
        supabase.from('internship_requests').select('*').eq('is_archived', true).order('submitted_at', { ascending: false })
      ]);

      // Mapper les données archivées
      setArchivedQuotes((archivedQuotesData.data || []).map((q: any) => ({
        id: q.id,
        reference: q.reference_number || `DV-${q.id}`,
        companyName: q.company_name,
        activityField: q.sector,
        email: q.email,
        phone: q.phone,
        city: q.city,
        contactPersonName: `${q.contact_first_name} ${q.contact_last_name}`,
        desiredServices: typeof q.services === 'string' ? JSON.parse(q.services) : (q.services || []),
        description: q.project_description,
        hasLogo: q.has_logo ? 'Oui' : 'Non',
        hasDomainName: q.has_domain ? 'Oui' : 'Non',
        domainName: q.domain_name || '',
        keyFeatures: q.key_feature || '',
        expectedResult: q.expected_result || '',
        budget: q.budget || '',
        deliveryDate: q.desired_delivery_date || '',
        status: normalizeStatus(q.status) as QuoteStatus,
        createdAt: q.created_at,
        isRead: q.is_read ?? false
      })) as QuoteRequestItem[]);

      setArchivedMessages((archivedMessagesData.data || []).map((m: any) => ({
        id: m.id,
        reference: m.reference_number || `MSG-${m.id}`,
        name: m.full_name,
        email: m.email,
        phone: m.phone,
        subject: m.subject,
        message: m.message,
        status: normalizeStatus(m.status) as MessageStatus,
        isRead: m.is_read ?? false,
        createdAt: m.created_at
      })) as ContactMessageItem[]);

      setArchivedServiceRequests((archivedServiceData.data || []).map((sr: any) => ({
        id: sr.id,
        name: sr.client_name,
        email: sr.client_email,
        phone: sr.client_phone,
        service: sr.service_type,
        description: sr.description,
        status: normalizeStatus(sr.status),
        createdAt: sr.submitted_at
      })));

      const mappedArchivedApplications = [
        ...(archivedInternData.data || []).map((application: any) => ({
          id: `internship-${application.id}`,
          reference: application.reference_number || `ST-${String(application.id).padStart(3, '0')}`,
          type: 'Stage' as const,
          position: application.internship_type || '',
          fullName: `${application.first_name || ''} ${application.last_name || ''}`.trim(),
          email: application.email,
          phone: application.phone,
          education: application.education_level || '',
          experience: application.internship_objectives || '',
          cvFileName: application.cv_file_name || '',
          cvFilePath: application.cv_file_path || '',
          status: normalizeStatus(application.status) as ApplicationStatus,
          createdAt: application.submitted_at
        })),
        ...(archivedAppsData.data || []).map((application: any) => ({
          id: `application-${application.id}`,
          reference: application.reference_number || `APP-${String(application.id).padStart(3, '0')}`,
          type: 'Emploi' as const,
          position: application.position_sought || '',
          fullName: `${application.first_name || ''} ${application.last_name || ''}`.trim(),
          email: application.email,
          phone: application.phone,
          education: application.education_level || '',
          experience: application.professional_experience || '',
          cvFileName: application.cv_file_name || '',
          cvFilePath: application.cv_file_path || '',
          status: normalizeStatus(application.status) as ApplicationStatus,
          createdAt: application.submitted_at
        }))
      ];
      setArchivedApplications(mappedArchivedApplications as JobApplicationItem[]);

      // Les contenus éditoriaux restent gérés localement tant que leurs tables ne sont pas branchées.
      // Les comptes et le journal viennent de la base, pas du stockage local.
      setServices(AdminStore.getServices());
      setRealizations(AdminStore.getRealizations());
      setTestimonials(AdminStore.getTestimonials());
      setArticles(AdminStore.getArticles());
      // NE PAS écraser applications ici!
      setClients(AdminStore.getClients());
      setTeam(AdminStore.getTeam());
      setDocuments(AdminStore.getDocuments());
      setMedia(AdminStore.getMedia());
      setSeo(AdminStore.getSEO());
      setPages(AdminStore.getPages());
      setLogs([]);
      
      // Charger les partenaires depuis Supabase
      const { data: partnersData, error: partnersError } = await supabase
        .from('partners')
        .select('*')
        .order('display_order', { ascending: true });

      if (partnersError) {
        console.error('Erreur chargement partenaires:', partnersError);
      } else {
        const mappedPartners = (partnersData || []).map((p: any) => ({
          id: p.id,
          name: p.name,
          logo: p.logo_url,
          website: p.website || '',
          isPublished: p.is_published ?? true,
          order: p.display_order || 0,
          createdAt: new Date(p.created_at).toLocaleDateString('fr-FR')
        }));
        setPartners(mappedPartners);
      }
      
      // Le rôle vient du compte connecté, pas des anciennes données locales.

      // Charger les statistiques de visiteurs
      try {
        const analyticsResponse = await fetch('/api/analytics/track');
        if (analyticsResponse.ok) {
          const analyticsData = await analyticsResponse.json();
          setVisitorsStats({
            currentMonth: analyticsData.currentMonth || 0,
            percentageChange: analyticsData.percentageChange || '0'
          });
        }
      } catch (analyticsError) {
        console.debug('Impossible de charger les statistiques de visiteurs:', analyticsError);
        // Garder les valeurs par défaut
      }

    } catch (error) {
      console.error('Erreur chargement depuis Supabase:', error);
      // Ne jamais afficher de fausses demandes si Supabase est indisponible.
      setQuotes([]);
      setMessages([]);
      setServiceRequests([]);
      setApplications([]);
    }
  };

  // Fonction de gestion du tri
  const handleMenuClick = async (menuId: string) => {
    const menuLabels: Record<string, string> = {
      dashboard: "Tableau de bord",
      pages: "Pages",
      articles: "Articles",
      realisations: "Réalisations",
      services: "Services",
      temoignages: "Témoignages",
      partenaires: "Partenaires",
      offres: "Offres",
      reglages: "Réglages",
      devis: "Demandes de devis",
      "demandes-service": "Demandes de service",
      messages: "Messages",
      candidatures: "Candidatures",
      archives: "Archives",
      equipe: "Équipe",
      documents: "Documents",
      utilisateurs: "Utilisateurs et rôles",
      mediatheque: "Médiathèque",
      seo: "SEO",
      logs: "Journal de sécurité",
    };
    const sectionName = menuLabels[menuId] || menuId;
    fetch("/api/admin/security-logs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: `Ouverture de la section ${sectionName}`,
        module: sectionName,
      }),
    }).catch(() => {});

    // Sauvegarder la position actuelle IMMÉDIATEMENT avant toute opération
    const currentScrollPos = sidebarRef.current?.scrollTop || 0;
    
    // Redirection directe pour les pages qui ont leur propre fichier dans app/admin/
    if (menuId === 'equipe') {
      window.location.href = '/admin/equipe';
      return;
    }
    if (menuId === 'offres') {
      window.location.href = '/admin/offres';
      return;
    }
    if (menuId === 'services') {
      window.location.href = '/admin/services';
      return;
    }
    if (menuId === 'mediatheque') {
      window.location.href = '/admin/mediatheque';
      return;
    }
    if (menuId === 'documents') {
      window.location.href = '/admin/documents';
      return;
    }
    if (menuId === 'temoignages') {
      window.location.href = '/admin/temoignages';
      return;
    }
    
    // Les autres menus (dashboard, partenaires, etc.) sont gérés via state dans cette page
    // Mettre à jour l'URL sans recharger la page
    const newUrl = menuId === 'dashboard' ? '/admin' : `/admin?menu=${menuId}`;
    window.history.pushState({}, '', newUrl);
    
    setActiveMenu(menuId);
    setIsMobileMenuOpen(false); // Fermer le menu mobile quand on clique sur un élément
    
    // Forcer la restauration immédiate avec requestAnimationFrame
    requestAnimationFrame(() => {
      if (sidebarRef.current) {
        sidebarRef.current.scrollTop = currentScrollPos;
      }
    });
    
    // Marquer les éléments comme lus selon le menu cliqué
    try {
      const { createClient } = await import('@supabase/supabase-js');
      const supabase = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
      );

      if (menuId === 'messages') {
        // Marquer tous les messages non lus comme lus
        const unreadMessages = messages.filter(m => !m.isRead);
        if (unreadMessages.length > 0) {
          const { error } = await supabase
            .from('contact_messages')
            .update({ is_read: true })
            .in('id', unreadMessages.map(m => m.id));
          
          if (!error) {
            // Mettre à jour l'état local
            setMessages(messages.map(m => ({ ...m, isRead: true })));
          }
        }
      } else if (menuId === 'devis') {
        // Marquer tous les devis non lus comme lus
        const unreadQuotes = quotes.filter(q => !q.isRead);
        if (unreadQuotes.length > 0) {
          const { error } = await supabase
            .from('quote_requests')
            .update({ is_read: true })
            .in('id', unreadQuotes.map(q => q.id));
          
          if (!error) {
            // Mettre à jour l'état local
            setQuotes(quotes.map(q => ({ ...q, isRead: true })));
          }
        }
      } else if (menuId === 'demandes-service') {
        // Pour les demandes de service, on ne change PAS automatiquement le statut
        // L'admin doit le faire manuellement
      }
      // Pas besoin de marquer les candidatures comme lues : le badge compte les statuts
      // "Nouveau" (non traités), qui doivent être changés manuellement par l'admin.
    } catch (error) {
      console.error('Erreur lors du marquage comme lu:', error);
    }
  };

  // Fonction de gestion du tri
  const handleSort = (field: string) => {
    if (sortField === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortOrder('asc');
    }
  };

  // Fonctions d'archivage (remplacent la suppression)
  const handleArchiveQuote = async (id: string, ref: string) => {
    if (window.confirm(`Voulez-vous archiver le devis ${ref} ?`)) {
      try {
        const { createClient } = await import('@supabase/supabase-js');
        const supabase = createClient(
          process.env.NEXT_PUBLIC_SUPABASE_URL!,
          process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
        );
        
        const { error } = await supabase
          .from('quote_requests')
          .update({ is_archived: true, updated_at: new Date().toISOString() })
          .eq('id', id);
        
        if (error) throw error;
        
        refreshData();
        showToast('Devis archivé avec succès', 'success');
      } catch (error) {
        console.error('Erreur archivage:', error);
        showToast('Erreur lors de l\'archivage', 'error');
      }
    }
  };

  const handleArchiveMessage = async (id: string, name: string) => {
    if (window.confirm(`Voulez-vous archiver le message de ${name} ?`)) {
      try {
        const { createClient } = await import('@supabase/supabase-js');
        const supabase = createClient(
          process.env.NEXT_PUBLIC_SUPABASE_URL!,
          process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
        );
        
        const { error } = await supabase
          .from('contact_messages')
          .update({ is_archived: true, updated_at: new Date().toISOString() })
          .eq('id', id);
        
        if (error) throw error;
        
        refreshData();
        showToast('Message archivé avec succès', 'success');
      } catch (error) {
        console.error('Erreur archivage:', error);
        showToast('Erreur lors de l\'archivage', 'error');
      }
    }
  };

  const handleArchiveApplication = async (id: string, name: string) => {
    if (window.confirm(`Voulez-vous archiver la candidature de ${name} ?`)) {
      try {
        // Extraire le vrai ID et la table
        const [type, realId] = id.split('-');
        const tableName = type === 'application' ? 'applications' : 'internship_requests';
        
        const { createClient } = await import('@supabase/supabase-js');
        const supabase = createClient(
          process.env.NEXT_PUBLIC_SUPABASE_URL!,
          process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
        );
        
        const { error } = await supabase
          .from(tableName)
          .update({ is_archived: true, updated_at: new Date().toISOString() })
          .eq('id', realId);
        
        if (error) throw error;
        
        refreshData();
        showToast('Candidature archivée avec succès', 'success');
      } catch (error) {
        console.error('Erreur archivage:', error);
        showToast('Erreur lors de l\'archivage', 'error');
      }
    }
  };

  const handleArchiveServiceRequest = async (id: string, name: string) => {
    if (window.confirm(`Voulez-vous archiver la demande de service de ${name} ?`)) {
      try {
        const { createClient } = await import('@supabase/supabase-js');
        const supabase = createClient(
          process.env.NEXT_PUBLIC_SUPABASE_URL!,
          process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
        );
        
        const { error } = await supabase
          .from('service_requests')
          .update({ is_archived: true, updated_at: new Date().toISOString() })
          .eq('id', id);
        
        if (error) throw error;
        
        refreshData();
        showToast('Demande de service archivée avec succès', 'success');
      } catch (error) {
        console.error('Erreur archivage:', error);
        showToast('Erreur lors de l\'archivage', 'error');
      }
    }
  };

  // Fonctions de restauration
  const handleRestoreQuote = async (id: string, ref: string) => {
    if (window.confirm(`Voulez-vous restaurer le devis ${ref} ?`)) {
      try {
        const { createClient } = await import('@supabase/supabase-js');
        const supabase = createClient(
          process.env.NEXT_PUBLIC_SUPABASE_URL!,
          process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
        );
        
        const { error } = await supabase
          .from('quote_requests')
          .update({ is_archived: false, updated_at: new Date().toISOString() })
          .eq('id', id);
        
        if (error) throw error;
        
        refreshData();
        showToast('Devis restauré avec succès', 'success');
      } catch (error) {
        console.error('Erreur restauration:', error);
        showToast('Erreur lors de la restauration', 'error');
      }
    }
  };

  const handleRestoreMessage = async (id: string, name: string) => {
    if (window.confirm(`Voulez-vous restaurer le message de ${name} ?`)) {
      try {
        const { createClient } = await import('@supabase/supabase-js');
        const supabase = createClient(
          process.env.NEXT_PUBLIC_SUPABASE_URL!,
          process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
        );
        
        const { error } = await supabase
          .from('contact_messages')
          .update({ is_archived: false, updated_at: new Date().toISOString() })
          .eq('id', id);
        
        if (error) throw error;
        
        refreshData();
        showToast('Message restauré avec succès', 'success');
      } catch (error) {
        console.error('Erreur restauration:', error);
        showToast('Erreur lors de la restauration', 'error');
      }
    }
  };

  const handleRestoreApplication = async (id: string, name: string) => {
    if (window.confirm(`Voulez-vous restaurer la candidature de ${name} ?`)) {
      try {
        const [type, realId] = id.split('-');
        const tableName = type === 'application' ? 'applications' : 'internship_requests';
        
        const { createClient } = await import('@supabase/supabase-js');
        const supabase = createClient(
          process.env.NEXT_PUBLIC_SUPABASE_URL!,
          process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
        );
        
        const { error } = await supabase
          .from(tableName)
          .update({ is_archived: false, updated_at: new Date().toISOString() })
          .eq('id', realId);
        
        if (error) throw error;
        
        refreshData();
        showToast('Candidature restaurée avec succès', 'success');
      } catch (error) {
        console.error('Erreur restauration:', error);
        showToast('Erreur lors de la restauration', 'error');
      }
    }
  };

  const handleRestoreServiceRequest = async (id: string, name: string) => {
    if (window.confirm(`Voulez-vous restaurer la demande de service de ${name} ?`)) {
      try {
        const { createClient } = await import('@supabase/supabase-js');
        const supabase = createClient(
          process.env.NEXT_PUBLIC_SUPABASE_URL!,
          process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
        );
        
        const { error } = await supabase
          .from('service_requests')
          .update({ is_archived: false, updated_at: new Date().toISOString() })
          .eq('id', id);
        
        if (error) throw error;
        
        refreshData();
        showToast('Demande de service restaurée avec succès', 'success');
      } catch (error) {
        console.error('Erreur restauration:', error);
        showToast('Erreur lors de la restauration', 'error');
      }
    }
  };

  // Fonctions de suppression définitive
  const handleDeleteArchived = async (table: string, id: string, itemName: string) => {
    if (window.confirm(`⚠️ ATTENTION: Voulez-vous SUPPRIMER DÉFINITIVEMENT ${itemName} ? Cette action est irréversible.`)) {
      try {
        const { createClient } = await import('@supabase/supabase-js');
        const supabase = createClient(
          process.env.NEXT_PUBLIC_SUPABASE_URL!,
          process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
        );

        const { error } = await supabase
          .from(table)
          .delete()
          .eq('id', id);

        if (error) throw error;

        // Mettre à jour l'état local selon la table
        if (table === 'quote_requests') {
          setArchivedQuotes(archivedQuotes.filter(q => q.id !== id));
        } else if (table === 'contact_messages') {
          setArchivedMessages(archivedMessages.filter(m => m.id !== id));
        } else if (table === 'service_requests') {
          setArchivedServiceRequests(archivedServiceRequests.filter(sr => sr.id !== id));
        } else if (table === 'applications' || table === 'internship_requests') {
          setArchivedApplications(archivedApplications.filter(a => a.id !== id));
        }

        showToast(`${itemName} supprimé définitivement`, 'success');
      } catch (error) {
        console.error('Erreur suppression:', error);
        showToast('Erreur lors de la suppression', 'error');
      }
    }
  };

  const handleDeleteSelected = async () => {
    if (selectedArchives.length === 0) {
      showToast('Aucun élément sélectionné', 'error');
      return;
    }

    if (window.confirm(`⚠️ ATTENTION: Voulez-vous SUPPRIMER DÉFINITIVEMENT ${selectedArchives.length} éléments ? Cette action est irréversible.`)) {
      try {
        const { createClient} = await import('@supabase/supabase-js');
        const supabase = createClient(
          process.env.NEXT_PUBLIC_SUPABASE_URL!,
          process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
        );

        // Déterminer la table selon la catégorie
        let table = '';
        if (archiveCategory === 'devis') table = 'quote_requests';
        else if (archiveCategory === 'messages') table = 'contact_messages';
        else if (archiveCategory === 'services') table = 'service_requests';
        else if (archiveCategory === 'candidatures') table = 'applications';

        const { error } = await supabase
          .from(table)
          .delete()
          .in('id', selectedArchives);

        if (error) throw error;

        // Mettre à jour l'état local
        if (archiveCategory === 'devis') {
          setArchivedQuotes(archivedQuotes.filter(q => !selectedArchives.includes(q.id)));
        } else if (archiveCategory === 'messages') {
          setArchivedMessages(archivedMessages.filter(m => !selectedArchives.includes(m.id)));
        } else if (archiveCategory === 'services') {
          setArchivedServiceRequests(archivedServiceRequests.filter(sr => !selectedArchives.includes(sr.id)));
        } else if (archiveCategory === 'candidatures') {
          setArchivedApplications(archivedApplications.filter(a => !selectedArchives.includes(a.id)));
        }

        showToast(`${selectedArchives.length} éléments supprimés`, 'success');
        setSelectedArchives([]);
      } catch (error) {
        console.error('Erreur suppression multiple:', error);
        showToast('Erreur lors de la suppression', 'error');
      }
    }
  };

  const handleUpdateServiceRequestStatus = async (id: string, newStatus: string) => {
    try {
      const { createClient } = await import('@supabase/supabase-js');
      const supabase = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
      );

      // Mapping depuis l'interface vers la BDD
      const statusToDb: { [key: string]: string } = {
        'Nouveau': 'nouvelle',
        'En analyse': 'en_analyse',
        'En cours de traitement': 'en_cours',
        'Traité': 'terminee',
        'Sans suite': 'rejetee'
      };
      
      const dbStatus = statusToDb[newStatus] || 'nouvelle';
      
      const { error } = await supabase
        .from('service_requests')
        .update({ 
          status: dbStatus,
          updated_at: new Date().toISOString()
        })
        .eq('id', id);
      
      if (error) throw error;
      
      // Mettre à jour l'état local (serviceRequests est typé any[], pas de cast nécessaire)
      const updated = serviceRequests.map(sr => 
        sr.id === id ? { ...sr, status: newStatus } : sr
      );
      setServiceRequests(updated);
      showToast(`Statut mis à jour : ${newStatus}`, 'success');
    } catch (error) {
      console.error('Erreur mise à jour statut:', error);
      showToast('Erreur lors de la mise à jour du statut', 'error');
    }
  };

  const handleUpdateQuoteStatus = async (id: string, newStatus: string) => {
    try {
      const { createClient } = await import('@supabase/supabase-js');
      const supabase = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
      );

      // Convertir le statut de l'interface vers la BDD
      const dbStatus = newStatus.toLowerCase().replace(/ /g, '_').replace(/é/g, 'e');
      
      const { error } = await supabase
        .from('quote_requests')
        .update({ 
          status: dbStatus,
          updated_at: new Date().toISOString()
        })
        .eq('id', id);
      
      if (error) throw error;
      
      // Mettre à jour l'état local
      const updated = quotes.map(q => 
        q.id === id ? { ...q, status: newStatus as QuoteStatus } : q
      );
      setQuotes(updated);
      showToast(`Statut mis à jour : ${newStatus}`, 'success');
    } catch (error) {
      console.error('Erreur mise à jour statut devis:', error);
      showToast('Erreur lors de la mise à jour du statut', 'error');
    }
  };

  const handleUpdateMessageStatus = async (id: string, newStatus: string) => {
    try {
      const { createClient } = await import('@supabase/supabase-js');
      const supabase = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
      );

      // Convertir le statut de l'interface vers la BDD
      const dbStatus = newStatus.toLowerCase().replace(/ /g, '_').replace(/é/g, 'e');
      
      const { error } = await supabase
        .from('contact_messages')
        .update({ 
          status: dbStatus,
          updated_at: new Date().toISOString()
        })
        .eq('id', id);
      
      if (error) throw error;
      
      // Mettre à jour l'état local
      const updated = messages.map(m => 
        m.id === id ? { ...m, status: newStatus as MessageStatus } : m
      );
      setMessages(updated);
      showToast(`Statut mis à jour : ${newStatus}`, 'success');
    } catch (error) {
      console.error('Erreur mise à jour statut message:', error);
      showToast('Erreur lors de la mise à jour du statut', 'error');
    }
  };

  const handleSendEmailReply = async (messageId: string, clientEmail: string, clientName: string, subject: string, reply: string) => {
    if (!reply || reply.trim() === '') {
      showToast('Veuillez saisir une réponse', 'error');
      return;
    }

    try {
      // Envoyer l'email via l'API
      const response = await fetch('/api/contact/reply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: clientEmail,
          clientName,
          subject,
          reply
        })
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Erreur lors de l\'envoi');
      }

      // Mettre à jour le statut à "Répondue"
      await handleUpdateMessageStatus(messageId, 'Répondue');

      showToast(`Réponse envoyée à ${clientEmail}`, 'success');
      setEmailReply(''); // Réinitialiser le champ
      setIsModalOpen(false);
    } catch (error) {
      console.error('Erreur envoi réponse:', error);
      showToast('Erreur lors de l\'envoi de la réponse', 'error');
    }
  };

  const handleUpdateApplicationStatus = async (id: string, newStatus: string) => {
    try {
      console.log('🔄 Mise à jour candidature:', { id, newStatus });
      
      const { createClient } = await import('@supabase/supabase-js');
      const supabase = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
      );

      // Convertir le statut de l'interface vers la BDD
      const dbStatus = newStatus.toLowerCase().replace(/ /g, '_').replace(/é/g, 'e');
      
      console.log('📝 Statut converti:', { newStatus, dbStatus });
      
      // Extraire le vrai ID et la table
      // id peut être "application-123" ou "internship-456"
      const [type, realId] = id.split('-');
      const tableName = type === 'application' ? 'applications' : 'internship_requests';
      
      console.log('🔍 Table et ID:', { type, realId, tableName });
      
      const { error } = await supabase
        .from(tableName)
        .update({ 
          status: dbStatus,
          updated_at: new Date().toISOString()
        })
        .eq('id', realId);
      
      if (error) {
        console.error('❌ Erreur Supabase:', error);
        throw error;
      }
      
      console.log('✅ Mise à jour réussie dans Supabase');
      
      // Mettre à jour l'état local
      const updated = applications.map(app => 
        app.id === id ? { ...app, status: newStatus as ApplicationStatus } : app
      );
      setApplications(updated);
      showToast(`Statut mis à jour : ${newStatus}`, 'success');
    } catch (error) {
      console.error('Erreur mise à jour statut candidature:', error);
      showToast('Erreur lors de la mise à jour du statut', 'error');
    }
  };

  useEffect(() => {
    refreshData();
    const handleUpdate = () => refreshData();
    window.addEventListener("ofaro-data-updated", handleUpdate);
    return () => window.removeEventListener("ofaro-data-updated", handleUpdate);
  }, []);

  const showToast = (msg: string, type: "success" | "error" = "success") => {
    setToastMessage(msg);
    setToastType(type);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const [accounts, setAccounts] = useState<any[]>([]);
  const [accountPanel, setAccountPanel] = useState<null | "create" | "edit" | "read">(null);
  const [editingAccountId, setEditingAccountId] = useState<string | null>(null);
  const [securityEntries, setSecurityEntries] = useState<any[]>([]);
  const [journalPerson, setJournalPerson] = useState<string | null>(null);
  const [journalPeopleExpanded, setJournalPeopleExpanded] = useState(false);

  const loadAccounts = async () => {
    const response = await fetch("/api/admin/users");
    const result = await response.json();
    if (response.ok) setAccounts(result.users || []);
  };

  const loadSecurityLogs = async () => {
    const response = await fetch("/api/admin/security-logs");
    const result = await response.json();
    if (!response.ok) return;
    const entries = result.logs || [];
    setSecurityEntries(entries);
    setLogs(entries.map((log: any) => ({
      id: log.id,
      timestamp: log.timestamp,
      user: log.user,
      role: log.role,
      action: log.action,
      module: log.module,
      ip: log.ip,
      status: log.status,
    })));
  };

  const emptyAccountForm = {
    firstName: "",
    lastName: "",
    sex: "Homme",
    email: "",
    password: "",
    role: "administrateur" as UserRole,
    photoUrl: "",
  };

  const openAccount = (mode: "create" | "edit" | "read", account?: any) => {
    if (currentRole !== "administrateur") return;
    setAccountPanel(mode);
    setEditingAccountId(account?.id || null);
    setAccountForm(account ? {
      firstName: account.firstName || "",
      lastName: account.lastName || "",
      sex: account.sex || "Homme",
      email: account.email || "",
      password: "",
      role: account.role || "administrateur",
      photoUrl: account.photoUrl || "",
    } : emptyAccountForm);
  };

  const logout = async () => {
    await fetch("/api/admin/auth/logout", { method: "POST" });
    window.location.href = "/admin/login";
  };

  useEffect(() => {
    fetch("/api/admin/auth/me")
      .then((response) => response.ok ? response.json() : null)
      .then((result) => {
        if (!result?.user) return;
        setSessionUser(result.user);
        setCurrentRole(result.user.role);
      })
      .catch(() => {});
    loadAccounts();
    loadSecurityLogs();
  }, []);

  const handleAccountPhoto = (file?: File) => {
    if (!file) return;
    const image = new window.Image();
    const url = URL.createObjectURL(file);
    image.onload = () => {
      const max = 480;
      const ratio = Math.min(1, max / Math.max(image.width, image.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(image.width * ratio);
      canvas.height = Math.round(image.height * ratio);
      const context = canvas.getContext("2d");
      if (!context) return;
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      setAccountForm((form) => ({ ...form, photoUrl: canvas.toDataURL("image/jpeg", 0.72) }));
      URL.revokeObjectURL(url);
    };
    image.src = url;
  };

  const saveAccount = async () => {
    if (currentRole !== "administrateur" || accountPanel === "read") return;
    setSavingAccount(true);
    try {
      const isEdit = accountPanel === "edit" && editingAccountId;
      const response = await fetch(isEdit ? `/api/admin/users/${editingAccountId}` : "/api/admin/users", {
        method: isEdit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(accountForm),
      });
      const result = await response.json();
      if (!response.ok) {
        showToast(result.error || "Enregistrement impossible", "error");
        return;
      }
      setAccountPanel(null);
      setEditingAccountId(null);
      setAccountForm(emptyAccountForm);
      await loadAccounts();
      await loadSecurityLogs();
      showToast(isEdit ? "Compte modifié" : "Compte créé");
    } finally {
      setSavingAccount(false);
    }
  };

  const deleteAccount = async (id: string) => {
    if (!confirmDelete("Supprimer ce compte ?")) return;
    const response = await fetch(`/api/admin/users/${id}`, { method: "DELETE" });
    const result = await response.json();
    if (!response.ok) {
      showToast(result.error || "Suppression impossible", "error");
      return;
    }
    await loadAccounts();
    await loadSecurityLogs();
    showToast("Compte supprimé");
  };

  const canAccess = (moduleId: string): boolean => {
    if (moduleId === "utilisateurs" || moduleId === "logs") return currentRole === "administrateur";
    if (currentRole === "administrateur") return true;
    if (currentRole === "editeur") return ["dashboard","pages","articles","realisations","services","temoignages","partenaires","mediatheque","documents"].includes(moduleId);
    if (currentRole === "commercial") return ["dashboard","devis","demandes-service","messages","clients","partenaires"].includes(moduleId);
    if (currentRole === "rh") return ["dashboard","candidatures","offres","partenaires"].includes(moduleId);
    return false;
  };

  // Compteurs "à traiter" : source unique de vérité, partagée par les badges du menu
  // latéral (section "2. Relation Client & Ventes") et par les cartes du tableau de bord,
  // afin que les deux affichent toujours le même chiffre.
  // Les statuts sont normalisés en base ("nouveau" / "nouvelle" -> "Nouveau") : on compare
  // donc la valeur affichée, via String() car le type déclaré des statuts ne correspond
  // pas toujours à la valeur réellement renvoyée par la normalisation.
  const stats = useMemo(() => ({
    devisEnAttente: quotes.filter(q => String(q.status) === "Nouveau").length,
    messagesNonLus: messages.filter(m => !m.isRead || String(m.status) === "Nouveau").length,
    nouvellesDemandesServices: serviceRequests.filter(sr => String(sr.status) === "Nouveau").length,
    nouvellesCandidatures: applications.filter(a => String(a.status) === "Nouveau").length,
    visiteursCeMois: visitorsStats.currentMonth,
    percentageChange: visitorsStats.percentageChange
  }), [quotes, messages, serviceRequests, applications, visitorsStats]);

  const renderStatusBadge = (status: string) => {
    switch (status) {
      case "Nouveau": case "Nouvelle":
        return <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-700 border border-amber-200">● {status}</span>;
      case "En cours": case "En analyse": case "Entretien":
        return <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-orange-100 text-orange-700 border border-orange-200">● {status}</span>;
      case "Traité": case "Retenu": case "Publié": case "Actif": case "Succès":
        return <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-700 border border-emerald-200">✓ {status}</span>;
      case "Sans suite": case "Rejeté": case "Inactif": case "Échec":
        return <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-100 text-rose-700 border border-rose-200">✕ {status}</span>;
      default:
        return <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-gray-100 text-gray-600">● {status}</span>;
    }
  };

  const exportToCSV = (data: any[], filename: string) => {
    if (!data.length) return;
    const headers = Object.keys(data[0]).join(",");
    const rows = data.map(obj => Object.values(obj).map(val => `"${String(val).replace(/"/g, '""')}"`).join(","));
    const csvContent = "data:text/csv;charset=utf-8," + [headers, ...rows].join("\n");
    const link = document.createElement("a");
    link.setAttribute("href", encodeURI(csvContent));
    link.setAttribute("download", `${filename}_${new Date().toISOString().slice(0,10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast(`Export CSV généré (${data.length} enregistrements)`);
  };

  // Image upload handler for realizations
  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      showToast("Veuillez sélectionner un fichier image valide", "error");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      showToast("L'image ne doit pas dépasser 10 MB", "error");
      return;
    }

    setUploadFile(file);
    const reader = new FileReader();
    reader.onload = (ev) => setUploadPreview(ev.target?.result as string);
    reader.readAsDataURL(file);
  };

  const handleImageUpload = async (realizationId: string) => {
    if (!uploadFile) return;
    setUploadingImage(true);
    try {
      const { uploadRealizationImage } = await import("@/lib/supabase");
      const result = await uploadRealizationImage(uploadFile, realizationId, {
        isCover: true,
        altText: selectedItem?.title || uploadFile.name,
        uploadedBy: `${currentRole}@ofarotech.com`
      });

      if (result.success && result.url) {
        // Update local store
        const updated = realizations.map(r =>
          r.id === realizationId ? { ...r, imageUrl: result.url! } : r
        );
        AdminStore.saveRealizations?.(updated);
        refreshData();
        showToast("✅ Photo uploadée et sauvegardée en base de données !");
      } else {
        // Fallback: save preview URL locally
        const updated = realizations.map(r =>
          r.id === realizationId ? { ...r, imageUrl: uploadPreview || "" } : r
        );
        showToast("Photo enregistrée localement (Supabase non configuré)");
      }

      setUploadPreview(null);
      setUploadFile(null);
      setIsModalOpen(false);
    } catch (err) {
      showToast("Erreur lors de l'upload", "error");
    } finally {
      setUploadingImage(false);
    }
  };

  // Fonction de téléchargement PDF professionnel
  const downloadItemAsPDF = async (item: any, type: 'devis' | 'service' | 'message' | 'candidature') => {
    try {
      const { generatePDF } = await import('@/lib/pdf-generator');
      const fileName = await generatePDF(item, type);
      showToast('PDF telecharge avec succes', 'success');
    } catch (error) {
      console.error('Erreur generation PDF:', error);
      showToast('Erreur lors de la generation du PDF', 'error');
    }
  };

  /* ===================== CSS TOKEN VARS ===================== */
  // Light theme color palette
  const c = {
    bg: "bg-gray-50",
    sidebar: "bg-gray-950",
    header: "bg-gray-950",
    card: "bg-white",
    cardHover: "hover:border-orange-400",
    border: "border-gray-200",
    borderStrong: "border-gray-300",
    text: "text-gray-900",
    textSub: "text-gray-500",
    textMuted: "text-gray-400",
    accent: "text-orange-500",
    accentBg: "bg-orange-50",
    accentBorder: "border-orange-200",
    activeNav: "bg-orange-500 text-white border border-orange-400 font-semibold",
    inactiveNav: "text-gray-300 hover:text-white hover:bg-gray-800",
    tableHead: "bg-gray-50 text-gray-500",
    tableRow: "hover:bg-gray-50",
    input: "bg-white border border-gray-200 text-gray-800 placeholder-gray-400 focus:border-orange-400 focus:ring-1 focus:ring-orange-200",
    select: "bg-white border border-gray-200 text-gray-800 focus:border-orange-400 focus:outline-none cursor-pointer",
    btnPrimary: "bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-400 hover:to-amber-400 text-white shadow-sm",
    btnSecondary: "bg-white border border-gray-200 hover:bg-gray-50 text-gray-700 shadow-sm",
    btnDanger: "bg-rose-50 border border-rose-200 hover:bg-rose-100 text-rose-600",
    shadow: "shadow-sm",
    shadowMd: "shadow-md",
  };

  return (
    <div className={`h-screen ${c.bg} text-gray-900 flex flex-col font-sans overflow-hidden`}>

      {/* ===================== HEADER ===================== */}
      <header className={`${c.header} border-b ${c.border} px-4 md:px-6 py-3 flex flex-wrap items-center justify-between gap-4 sticky top-0 z-50 ${c.shadowMd}`}>
        <div className="flex items-center gap-3">
          {/* Bouton hamburger mobile */}
          <button
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className="md:hidden p-2 rounded-lg text-gray-300 hover:text-white hover:bg-gray-800 transition"
            aria-label="Toggle menu"
          >
            <FaBars className="text-xl" />
          </button>
          
          <div className="flex items-center gap-3">
            <Image 
              src="/icon-192x192.jpeg" 
              alt="OFARO TECHNOLOGIE" 
              width={64} 
              height={64} 
              className="h-12 w-12 md:h-16 md:w-16 rounded-lg" 
              priority
            />
            <div className="hidden sm:block">
              <div className="text-sm font-bold tracking-tight text-white flex items-center gap-2">
                OFARO TECH
                <span className="text-xs px-2 py-0.5 rounded-md bg-orange-500/15 text-orange-300 border border-orange-400/40 font-mono font-semibold">BACK-OFFICE</span>
              </div>
              <div className="text-[11px] text-gray-400">Plateforme d'administration & gouvernance IT</div>
            </div>
          </div>
        </div>

        {/* Role Switcher */}
        <div className="hidden lg:flex items-center gap-1.5 bg-gray-900 p-1 rounded-xl border border-gray-700">
          <span className="text-xs text-gray-300 font-semibold px-2 flex items-center gap-1.5">
            <FaUserShield className="text-orange-400" /> Rôle :
          </span>
          <span className="px-3 py-1 text-xs font-semibold rounded-lg capitalize bg-gradient-to-r from-orange-500 to-amber-500 text-white">
            {currentRole}
          </span>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => { AdminStore.resetToDefault(); showToast("Données réinitialisées et synchronisées !"); }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs bg-gray-900 border border-gray-700 hover:bg-gray-800 text-gray-200 shadow-sm transition"
          >
            <FaSync className="text-orange-400" />
            <span>Sync Données</span>
          </button>
          <Link href="/" target="_blank" className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold ${c.btnPrimary} transition`}>
            <FaExternalLinkAlt /> <span>Voir le site</span>
          </Link>
          <button
            onClick={logout}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs bg-gray-900 border border-gray-700 hover:bg-gray-800 text-gray-200"
          >
            <FaSignOutAlt className="text-orange-400" />
            <span>Déconnexion</span>
          </button>
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-orange-500 to-amber-500 flex items-center justify-center text-white font-bold text-xs shadow overflow-hidden">
            {sessionUser?.photoUrl ? (
              <img src={sessionUser.photoUrl} alt="" className="w-full h-full object-cover" />
            ) : (
              (sessionUser?.firstName || currentRole).slice(0, 1).toUpperCase()
            )}
          </div>
        </div>
      </header>

      {/* Toast */}
      {toastMessage && (
        <div className={`fixed bottom-6 right-6 z-50 px-5 py-3 rounded-2xl shadow-2xl flex items-center gap-3 animate-bounce border ${
          toastType === "success"
            ? "bg-white border-emerald-200 text-gray-800"
            : "bg-white border-rose-200 text-gray-800"
        }`}>
          {toastType === "success"
            ? <FaCheckCircle className="text-emerald-500 text-lg" />
            : <FaExclamationTriangle className="text-rose-500 text-lg" />}
          <span className="text-sm font-medium">{toastMessage}</span>
        </div>
      )}

      {/* Body */}
      <div className="flex-1 flex overflow-hidden">

        {/* ===================== SIDEBAR ===================== */}
        {/* Overlay pour mobile */}
        {isMobileMenuOpen && (
          <div 
            className="fixed inset-0 bg-black bg-opacity-50 z-40 md:hidden"
            onClick={() => setIsMobileMenuOpen(false)}
          />
        )}
        
        {/* Sidebar */}
        <aside 
          ref={sidebarRef}
          style={{ scrollBehavior: 'auto' }}
          className={`
          w-64 ${c.sidebar} border-r border-gray-800 flex-shrink-0 flex flex-col justify-between overflow-y-auto
          fixed md:relative inset-y-0 left-0 z-40 transform transition-transform duration-300 ease-in-out
          ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
        `}>
          <nav className="p-4 space-y-5">
            {/* Section 1 */}
            <div>
              <div className="text-[10px] font-bold uppercase tracking-widest text-gray-400 px-3 mb-2">1. Général (Contenu)</div>
              <div className="space-y-0.5">
                {[
                  { id: "dashboard", label: "Tableau de bord", icon: <FaChartBar /> },
                  { id: "pages", label: "Pages statiques", icon: <FaFileAlt /> },
                  { id: "articles", label: "Articles / Actualités", icon: <FaNewspaper /> },
                  { id: "realisations", label: "Réalisations (Portfolio)", icon: <FaProjectDiagram /> },
                  { id: "services", label: "Services (10)", icon: <FaCog /> },
                  { id: "temoignages", label: "Témoignages", icon: <FaStar /> },
                  { id: "partenaires", label: "Partenaires", icon: <FaHandshake /> }
                ].map(item => {
                  const allowed = canAccess(item.id);
                  return (
                    <button
                      key={item.id}
                      disabled={!allowed}
                      onClick={() => allowed && handleMenuClick(item.id)}
                      className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-sm transition-all ${
                        activeMenu === item.id ? c.activeNav : allowed ? c.inactiveNav : "text-gray-300 cursor-not-allowed"
                      }`}
                    >
                      <span className={`text-base ${activeMenu === item.id ? "text-white" : "text-gray-500"}`}>{item.icon}</span>
                      <span>{item.label}</span>
                      {!allowed && <FaLock className="ml-auto text-[10px] text-gray-300" />}
                    </button>
                  );
                })}
                
                {/* Gestion des offres - lien spécial */}
                <button
                  onClick={() => canAccess("offres") && handleMenuClick("offres")}
                  disabled={!canAccess("offres")}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-sm transition-all ${
                    activeMenu === "offres" ? c.activeNav : canAccess("offres") ? c.inactiveNav : "text-gray-300 cursor-not-allowed"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className={`text-base ${activeMenu === "offres" ? "text-white" : "text-gray-500"}`}><FaBriefcase /></span>
                    <span>Gestion des offres</span>
                  </div>
                  {!canAccess("offres") && <FaLock className="text-[10px] text-gray-300" />}
                </button>

                {/* Réglages */}
                <button
                  onClick={() => canAccess("reglages") && handleMenuClick("reglages")}
                  disabled={!canAccess("reglages")}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-sm transition-all ${
                    activeMenu === "reglages" ? c.activeNav : canAccess("reglages") ? c.inactiveNav : "text-gray-300 cursor-not-allowed"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className={`text-base ${activeMenu === "reglages" ? "text-white" : "text-gray-500"}`}><FaMapMarkerAlt /></span>
                    <span>Réglages</span>
                  </div>
                  {!canAccess("reglages") && <FaLock className="text-[10px] text-gray-300" />}
                </button>
              </div>
            </div>

            {/* Section 2 */}
            <div>
              <div className="text-[10px] font-bold uppercase tracking-widest text-gray-400 px-3 mb-2">2. Relation Client & Ventes</div>
              <div className="space-y-0.5">
                {[
                  { id: "devis", label: "Demandes de devis", icon: <FaFileAlt />, badge: stats.devisEnAttente },
                  { id: "demandes-service", label: "Demandes de service", icon: <FaCog />, badge: stats.nouvellesDemandesServices },
                  { id: "messages", label: "Messages de contact", icon: <FaEnvelope />, badge: stats.messagesNonLus },
                  { id: "candidatures", label: "Candidatures / Stages", icon: <FaGraduationCap />, badge: stats.nouvellesCandidatures },
                  { id: "archives", label: "Archives", icon: <FaArchive /> }
                ].map(item => {
                  const allowed = canAccess(item.id);
                  
                  return (
                    <button
                      key={item.id}
                      disabled={!allowed}
                      onClick={() => allowed && handleMenuClick(item.id)}
                      className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-sm transition-all ${
                        activeMenu === item.id ? c.activeNav : allowed ? c.inactiveNav : "text-gray-300 cursor-not-allowed"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span className={`text-base ${activeMenu === item.id ? "text-white" : "text-gray-500"}`}>{item.icon}</span>
                        <span>{item.label}</span>
                      </div>
                      {allowed && item.badge !== undefined && item.badge > 0 && (
                        <span className="bg-orange-500 text-white text-[10px] font-black px-1.5 py-0.5 rounded-full">{item.badge}</span>
                      )}
                      {!allowed && <FaLock className="text-[10px] text-gray-300" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Section 3 */}
            <div>
              <div className="text-[10px] font-bold uppercase tracking-widest text-gray-400 px-3 mb-2">3. Système & Gouvernance</div>
              <div className="space-y-0.5">
                {[
                  { id: "equipe", label: "Équipe OFARO", icon: <FaUsers /> },
                  { id: "documents", label: "Documents PDF", icon: <FaFolder /> },
                  { id: "utilisateurs", label: "Utilisateurs & Rôles", icon: <FaUserTie /> },
                  { id: "mediatheque", label: "Médiathèque", icon: <FaDatabase /> },
                  { id: "seo", label: "SEO & Paramètres", icon: <FaGlobe /> },
                  { id: "logs", label: "Journal de sécurité", icon: <FaShieldAlt /> }
                ].map(item => {
                  const allowed = canAccess(item.id);
                  return (
                    <button
                      key={item.id}
                      disabled={!allowed}
                      onClick={() => allowed && handleMenuClick(item.id)}
                      className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-sm transition-all ${
                        activeMenu === item.id ? c.activeNav : allowed ? c.inactiveNav : "text-gray-300 cursor-not-allowed"
                      }`}
                    >
                      <span className={`text-base ${activeMenu === item.id ? "text-white" : "text-gray-500"}`}>{item.icon}</span>
                      <span>{item.label}</span>
                      {!allowed && <FaLock className="ml-auto text-[10px] text-gray-300" />}
                    </button>
                  );
                })}
              </div>
            </div>
          </nav>

          {/* Profile Footer */}
          <div className="p-4 border-t border-gray-800 bg-gray-950">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-orange-500 border border-orange-400 flex items-center justify-center text-white font-bold text-sm overflow-hidden">
                {sessionUser?.photoUrl ? (
                  <img src={sessionUser.photoUrl} alt="" className="w-full h-full object-cover" />
                ) : (
                  (sessionUser?.firstName || "A").slice(0, 1).toUpperCase()
                )}
              </div>
              <div className="overflow-hidden">
                <div className="text-xs font-semibold text-white truncate">
                  {sessionUser ? `${sessionUser.firstName} ${sessionUser.lastName}` : "Compte admin"}
                </div>
                <div className="text-[11px] text-emerald-500 flex items-center gap-1 truncate">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block"></span>
                  {sessionUser?.email || "Connecté"}
                </div>
              </div>
            </div>
          </div>
        </aside>

        {/* ===================== MAIN CONTENT ===================== */}
        <main className={`flex-1 overflow-y-auto ${c.bg} p-4 md:p-8 space-y-6 md:space-y-8`}>

          {/* ===== DASHBOARD ===== */}
          {activeMenu === "dashboard" && (
            <div className="space-y-8">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
                    <FaChartBar className="text-orange-500" /> Tableau de bord général
                  </h1>
                  <p className="text-sm text-gray-500 mt-1">Supervision en temps réel des activités commerciales et du contenu du site institutionnel</p>
                </div>
                <span className={`text-xs ${c.btnSecondary} px-3 py-1.5 rounded-lg flex items-center gap-1.5`}>
                  <FaClock className="text-orange-500" /> Actualisé à l'instant
                </span>
              </div>

              {/* KPI Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5">
                {[
                  { label: "Devis en attente", value: stats.devisEnAttente, sub: "● Traitement requis sous 24h", color: "amber", icon: <FaFileAlt />, menu: "devis" },
                  { label: "Messages non lus", value: stats.messagesNonLus, sub: "✉ Formulaire de contact public", color: "cyan", icon: <FaEnvelope />, menu: "messages" },
                  { label: "Nouvelles demandes de services", value: stats.nouvellesDemandesServices, sub: "🔔 Demandes en attente de traitement", color: "emerald", icon: <FaTools />, menu: "demandes-service" },
                  { label: "Nouvelles candidatures", value: stats.nouvellesCandidatures, sub: "📄 Statut non traité", color: "rose", icon: <FaGraduationCap />, menu: "candidatures" },
                  { label: "Visiteurs ce mois", value: stats.visiteursCeMois.toLocaleString(), sub: `📈 ${parseFloat(stats.percentageChange) >= 0 ? '+' : ''}${stats.percentageChange}% vs mois dernier`, color: "violet", icon: <FaChartLine />, menu: null },
                ].map((kpi, idx) => (
                  <div
                    key={idx}
                    onClick={() => kpi.menu && canAccess(kpi.menu) && handleMenuClick(kpi.menu)}
                    className={`${c.card} border ${c.border} p-5 rounded-2xl ${c.shadow} hover:shadow-md cursor-pointer transition-all hover:-translate-y-0.5 ${c.cardHover}`}
                  >
                    <div className="flex items-center justify-between text-gray-500 mb-2">
                      <span className="text-xs font-semibold uppercase tracking-wider">{kpi.label}</span>
                      <span className={`p-2 rounded-xl bg-${kpi.color}-50 text-${kpi.color}-500`}>{kpi.icon}</span>
                    </div>
                    <div className="text-3xl font-black text-gray-900">{kpi.value}</div>
                    <div className={`text-xs text-${kpi.color}-500 mt-2`}>{kpi.sub}</div>
                  </div>
                ))}
              </div>

              {/* Dernières demandes de devis */}
              <div className={`${c.card} border ${c.border} rounded-2xl p-6 ${c.shadow}`}>
                <div className={`flex items-center justify-between mb-5 pb-4 border-b ${c.border}`}>
                  <div>
                    <h2 className="text-base font-bold text-gray-900 flex items-center gap-2">
                      <FaFileAlt className="text-orange-500" /> Dernières demandes de devis reçues
                    </h2>
                    <p className="text-xs text-gray-400 mt-0.5">Demandes soumises via le formulaire institutionnel</p>
                  </div>
                  {canAccess("devis") && (
                    <button onClick={() => handleMenuClick("devis")} className="text-xs text-orange-600 hover:text-orange-700 font-semibold">
                      Voir toutes les demandes ({quotes.length}) →
                    </button>
                  )}
                </div>
                <div className="overflow-x-auto -mx-4 sm:mx-0">
                  <table className="w-full text-left text-xs sm:text-sm">
                    <thead>
                      <tr className={`${c.tableHead} text-xs uppercase tracking-wider border-b ${c.border}`}>
                        <th className="pb-3 px-4 font-semibold">Réf.</th>
                        <th className="pb-3 px-4 font-semibold">Entreprise</th>
                        <th className="pb-3 px-4 font-semibold">Contact / Email</th>
                        <th className="pb-3 px-4 font-semibold">Budget</th>
                        <th className="pb-3 px-4 font-semibold">Date</th>
                        <th className="pb-3 px-4 font-semibold">Statut</th>
                        <th className="pb-3 px-4 font-semibold text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className={`divide-y ${c.border}`}>
                      {quotes.slice(0, 5).map(q => (
                        <tr key={q.id} className={c.tableRow + " transition-colors"}>
                          <td className="py-3.5 px-4 font-mono font-bold text-orange-600 text-xs">{q.reference}</td>
                          <td className="py-3.5 px-4">
                            <div className="font-semibold text-gray-800 text-sm">{q.companyName}</div>
                            <div className="text-xs text-gray-400">{q.activityField} • {q.city}</div>
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="text-gray-700 text-sm">{q.contactPersonName}</div>
                            <div className="text-xs text-gray-400">{q.email}</div>
                          </td>
                          <td className="py-3.5 px-4 text-xs font-semibold text-amber-600">{q.budget}</td>
                          <td className="py-3.5 px-4 text-xs text-gray-400">{q.createdAt}</td>
                          <td className="py-3.5 px-4">
                            {canAccess("devis") ? (
                              <select
                                value={q.status}
                                onChange={e => { AdminStore.updateQuoteStatus(q.id, e.target.value as QuoteStatus); showToast(`Statut ${q.reference} : ${e.target.value}`); }}
                                className={`${c.select} text-xs rounded-lg px-2 py-1 text-sm`}
                              >
                                <option>Nouveau</option>
                                <option>En cours</option>
                                <option>Traité</option>
                                <option>Sans suite</option>
                              </select>
                            ) : renderStatusBadge(q.status)}
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            <button onClick={() => { setSelectedItem(q); setModalType("view_quote"); setIsModalOpen(true); }}
                              className={`px-3 py-1 rounded-lg ${c.btnSecondary} text-xs font-semibold text-orange-600 transition`}>
                              Détails
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Messages + Logs */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className={`${c.card} border ${c.border} rounded-2xl p-5 ${c.shadow}`}>
                  <div className={`flex items-center justify-between mb-4 pb-3 border-b ${c.border}`}>
                    <h3 className="font-bold text-gray-900 text-sm flex items-center gap-2"><FaEnvelope className="text-orange-500" /> Derniers messages reçus</h3>
                    {canAccess("messages") && <button onClick={() => handleMenuClick("messages")} className="text-xs text-orange-600 hover:underline">Tous →</button>}
                  </div>
                  <div className="space-y-2.5">
                    {messages.slice(0, 3).map(m => (
                      <div key={m.id} onClick={() => { setSelectedItem(m); setModalType("view_message"); setIsModalOpen(true); }}
                        className={`p-3 ${c.bg} hover:bg-gray-100 border ${c.border} rounded-xl cursor-pointer transition`}>
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-xs text-gray-800">{m.name}</span>
                          <span className="text-[11px] text-gray-400">{m.createdAt}</span>
                        </div>
                        <div className="text-xs text-orange-600 font-medium mt-0.5">{m.subject}</div>
                        <div className="text-xs text-gray-400 line-clamp-1 mt-0.5">{m.message}</div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className={`${c.card} border ${c.border} rounded-2xl p-5 ${c.shadow}`}>
                  <div className={`flex items-center justify-between mb-4 pb-3 border-b ${c.border}`}>
                    <h3 className="font-bold text-gray-900 text-sm flex items-center gap-2"><FaShieldAlt className="text-orange-500" /> Journal d'activité récent</h3>
                    {canAccess("logs") && <button onClick={() => handleMenuClick("logs")} className="text-xs text-orange-600 hover:underline">Tous les logs →</button>}
                  </div>
                  <div className="space-y-2">
                    {logs.slice(0, 4).map(l => (
                      <div key={l.id} className={`text-xs flex items-start justify-between gap-3 p-2 rounded-lg ${c.bg} border ${c.border}`}>
                        <div>
                          <span className="font-semibold text-gray-700">{l.action}</span>
                          <div className="text-[11px] text-gray-400">{l.user} • {l.module}</div>
                        </div>
                        <span className="text-[11px] text-gray-400 font-mono flex-shrink-0">{l.timestamp.split(",")[1]}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ===== PAGES STATIQUES ===== */}
          {activeMenu === "pages" && (
            <div className="space-y-6">
              <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2"><FaFileAlt className="text-orange-500" /> Gestion des pages statiques</h1>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {pages.map(page => (
                  <div key={page.id} className={`${c.card} border ${c.border} rounded-2xl p-5 ${c.shadow} hover:shadow-md transition ${c.cardHover}`}>
                    <div className="flex items-start justify-between mb-3">
                      <div>
                        <h3 className="font-bold text-gray-900">{page.title}</h3>
                        <span className="text-xs font-mono text-orange-600">{page.slug}</span>
                      </div>
                      <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-emerald-50 text-emerald-600 border border-emerald-200">{page.status}</span>
                    </div>
                    <p className="text-xs text-gray-500 mb-4 line-clamp-2">{page.description}</p>
                    <div className={`pt-3 border-t ${c.border} flex items-center justify-between text-xs text-gray-400`}>
                      <span>{page.sectionsCount} sections</span>
                      <button onClick={() => { setSelectedItem(page); setModalType("edit_page"); setIsModalOpen(true); }}
                        className={`px-3 py-1 rounded-lg ${c.btnSecondary} text-orange-600 font-semibold text-xs transition`}>
                        Éditer contenu
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ===== ARTICLES ===== */}
          {activeMenu === "articles" && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2"><FaNewspaper className="text-orange-500" /> Articles & Actualités</h1>
                  <p className="text-sm text-gray-500 mt-1">Publications officielles et nouveautés technologiques</p>
                </div>
                <button onClick={() => { setSelectedItem({ id: String(Date.now()), title: "", excerpt: "", content: "", category: "Actualités", author: "Direction OFARO TECH", date: new Date().toISOString().slice(0,10), slug: "", isPublished: true, viewsCount: 0 }); setModalType("add_article"); setIsModalOpen(true); }}
                  className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 ${c.btnPrimary}`}>
                  <FaPlus /> Nouvel article
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {articles.map(article => (
                  <div key={article.id} className={`${c.card} border ${c.border} rounded-2xl overflow-hidden ${c.shadow} hover:shadow-md transition ${c.cardHover}`}>
                    <div className="p-5">
                      <div className="flex items-center justify-between text-xs text-gray-500 mb-2">
                        <span className="px-2.5 py-0.5 rounded-full bg-orange-50 text-orange-600 border border-orange-200 font-semibold">{article.category}</span>
                        <span>{article.date}</span>
                      </div>
                      <h3 className="font-bold text-gray-900 text-base mb-2 line-clamp-2">{article.title}</h3>
                      <p className="text-xs text-gray-500 mb-4 line-clamp-3">{article.excerpt}</p>
                      <div className={`pt-3 border-t ${c.border} flex items-center justify-between text-xs text-gray-400`}>
                        <span>👁 {article.viewsCount} vues</span>
                        <div className="flex gap-2">
                          <button onClick={() => { setSelectedItem(article); setModalType("edit_article"); setIsModalOpen(true); }}
                            className={`px-3 py-1 rounded-lg ${c.btnSecondary} text-orange-600 font-semibold text-xs`}>Modifier</button>
                          <button onClick={() => { const updated = articles.filter(a => a.id !== article.id); AdminStore.saveArticles(updated); showToast(`Article supprimé`); }}
                            className={`p-1.5 rounded-lg ${c.btnDanger}`}><FaTrash /></button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ===== RÉALISATIONS (PORTFOLIO) avec Upload Photo ===== */}
          {activeMenu === "realisations" && (
            <ProjectsManagement />
          )}

          {/* ===== SERVICES ===== */}
          {activeMenu === "services" && (
            <div className="space-y-6">
              <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2"><FaCog className="text-orange-500" /> Gestion des 10 Services</h1>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {services.map(srv => (
                  <div key={srv.id} className={`${c.card} border ${c.border} rounded-2xl p-5 ${c.shadow} hover:shadow-md transition ${c.cardHover}`}>
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-orange-50 border border-orange-200 flex items-center justify-center text-orange-500 text-lg"><FaLaptopCode /></div>
                        <div>
                          <h3 className="font-bold text-gray-900 text-sm">{srv.title}</h3>
                          <span className="text-xs text-gray-400 font-mono">/services/{srv.slug}</span>
                        </div>
                      </div>
                      <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-emerald-50 text-emerald-600 border border-emerald-200">{srv.isPublished ? "Actif" : "Désactivé"}</span>
                    </div>
                    <p className="text-xs text-gray-500 my-3">{srv.description}</p>
                    <div className="grid grid-cols-2 gap-1 text-xs text-gray-600 mb-4">
                      {srv.features.map((f, idx) => (<div key={idx} className="flex items-center gap-1.5"><span className="text-orange-500">•</span> {f}</div>))}
                    </div>
                    <div className={`pt-3 border-t ${c.border} flex justify-end`}>
                      <button onClick={() => { setSelectedItem(srv); setModalType("edit_service"); setIsModalOpen(true); }}
                        className={`px-3 py-1 rounded-lg ${c.btnSecondary} text-orange-600 text-xs font-semibold transition`}>Éditer service</button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ===== TÉMOIGNAGES ===== */}
          {activeMenu === "temoignages" && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2"><FaStar className="text-orange-500" /> Témoignages & Avis Clients</h1>
                <button onClick={() => { setSelectedItem({ id: String(Date.now()), name: "", position: "", company: "", content: "", rating: 5, isPublished: true, date: new Date().toLocaleDateString("fr-FR") }); setModalType("add_testimonial"); setIsModalOpen(true); }}
                  className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 ${c.btnPrimary}`}><FaPlus /> Ajouter</button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {testimonials.map(t => (
                  <div key={t.id} className={`${c.card} border ${c.border} rounded-2xl p-5 ${c.shadow} hover:shadow-md transition ${c.cardHover}`}>
                    <div className="flex items-center gap-1 text-amber-400 mb-3 text-sm">{[...Array(t.rating)].map((_, i) => <FaStar key={i} />)}</div>
                    <p className="text-xs text-gray-600 italic mb-4">"{t.content}"</p>
                    <div className={`pt-3 border-t ${c.border} flex items-center justify-between`}>
                      <div>
                        <div className="font-bold text-gray-900 text-xs">{t.name}</div>
                        <div className="text-[11px] text-gray-400">{t.position} • <span className="text-orange-600">{t.company}</span></div>
                      </div>
                      <button onClick={() => { setSelectedItem(t); setModalType("edit_testimonial"); setIsModalOpen(true); }}
                        className={`px-2.5 py-1 rounded-lg ${c.btnSecondary} text-gray-700 text-xs`}>Éditer</button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ===== PARTENAIRES ===== */}
          {activeMenu === "partenaires" && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
                    <FaHandshake className="text-orange-500" /> Partenaires ({partners.length})
                  </h1>
                  <p className="text-sm text-gray-500 mt-1">Gérez les logos et partenaires affichés sur le site</p>
                </div>
                <button
                  onClick={() => {
                    setSelectedItem({
                      id: String(Date.now()),
                      name: "",
                      logo: "",
                      website: "",
                      isPublished: true,
                      order: partners.length + 1,
                      createdAt: new Date().toLocaleDateString("fr-FR")
                    });
                    setModalType("add_partner");
                    setIsModalOpen(true);
                  }}
                  className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 ${c.btnPrimary}`}
                >
                  <FaPlus /> Ajouter un partenaire
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
                {partners
                  .sort((a, b) => a.order - b.order)
                  .map((partner) => (
                    <div
                      key={partner.id}
                      className={`${c.card} border ${c.border} rounded-2xl p-5 ${c.shadow} hover:shadow-md transition ${c.cardHover}`}
                    >
                      <div className="flex flex-col items-center text-center space-y-3">
                        {/* Logo Preview */}
                        <div className="w-24 h-24 bg-gradient-to-br from-gray-50 to-gray-100 rounded-xl flex items-center justify-center overflow-hidden border-2 border-gray-200">
                          {(partner.logo.startsWith('data:') || partner.logo.startsWith('http') || partner.logo.startsWith('/')) && !partnerImageErrors[partner.id] ? (
                            <img
                              src={partner.logo}
                              alt={partner.name}
                              className="w-full h-full object-contain p-2"
                              onError={() => setPartnerImageErrors(prev => ({ ...prev, [partner.id]: true }))}
                            />
                          ) : (
                            <span className="text-2xl font-bold text-primary">
                              {partner.logo.length > 3 ? partner.name.substring(0, 2).toUpperCase() : partner.logo}
                            </span>
                          )}
                        </div>

                        {/* Partner Info */}
                        <div>
                          <div className="font-bold text-gray-900 text-sm">{partner.name}</div>
                          {partner.website && (
                            <a
                              href={partner.website}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-[11px] text-orange-600 hover:underline flex items-center justify-center gap-1"
                            >
                              <FaExternalLinkAlt className="text-[9px]" /> Site web
                            </a>
                          )}
                        </div>

                        {/* Status Badge */}
                        <div className="flex items-center gap-2">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${partner.isPublished ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'}`}>
                            {partner.isPublished ? "Publié" : "Brouillon"}
                          </span>
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-blue-50 text-blue-700">
                            Ordre: {partner.order}
                          </span>
                        </div>

                        {/* Actions */}
                        <div className={`pt-3 border-t ${c.border} w-full flex items-center justify-center gap-2`}>
                          <button
                            onClick={() => {
                              setSelectedItem(partner);
                              setModalType("edit_partner");
                              setIsModalOpen(true);
                            }}
                            className={`flex-1 px-3 py-1.5 rounded-lg ${c.btnSecondary} text-orange-600 font-semibold text-xs`}
                          >
                            Modifier
                          </button>
                          <button
                            onClick={async () => {
                              if (confirmDelete(partner.name)) {
                                try {
                                  const response = await fetch(`/api/partners/${partner.id}`, {
                                    method: 'DELETE'
                                  });
                                  
                                  if (!response.ok) {
                                    const errorData = await response.json();
                                    throw new Error(errorData.error || 'Erreur API');
                                  }
                                  await refreshData();
                                  showToast(`Partenaire "${partner.name}" supprimé`);
                                } catch (error) {
                                  console.error('Erreur suppression:', error);
                                  showToast("Erreur lors de la suppression", "error");
                                }
                              }
                            }}
                            className={`p-1.5 rounded-lg ${c.btnDanger}`}
                          >
                            <FaTrash />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
              </div>

              {partners.length === 0 && (
                <div className={`${c.card} border ${c.border} rounded-2xl p-12 text-center`}>
                  <FaHandshake className="text-5xl text-gray-300 mx-auto mb-4" />
                  <p className="text-gray-500 text-sm">Aucun partenaire pour le moment</p>
                  <p className="text-gray-400 text-xs mt-1">Ajoutez votre premier partenaire avec le bouton ci-dessus</p>
                </div>
              )}
            </div>
          )}

          {/* ===== DEMANDES DE DEVIS ===== */}
          {activeMenu === "devis" && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2"><FaFileAlt className="text-orange-500" /> Demandes de Devis ({quotes.length})</h1>
                  <p className="text-sm text-gray-500 mt-1">Formulaires complets : entreprise, cahier des charges, contact et budget</p>
                </div>
                <button onClick={() => exportToCSV(quotes, "devis_ofaro_tech")}
                  className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 ${c.btnSecondary}`}>
                  <FaDownload className="text-orange-500" /> Exporter CSV
                </button>
              </div>
              <div className={`flex flex-wrap items-center gap-3 ${c.card} p-4 rounded-2xl border ${c.border} ${c.shadow}`}>
                <div className="flex-1 min-w-[200px] relative">
                  <FaSearch className="absolute left-3 top-3 text-gray-400 text-xs" />
                  <input type="text" value={searchTerm} onChange={e => setSearchTerm(e.target.value)}
                    placeholder="Rechercher par entreprise, contact, ville ou référence..."
                    className={`w-full pl-9 pr-4 py-2 rounded-xl text-xs ${c.input}`} />
                </div>
                <select value={quoteStatusFilter} onChange={e => setQuoteStatusFilter(e.target.value)}
                  className={`${c.select} text-xs rounded-xl px-3 py-2`}>
                  <option value="all">Tous les statuts</option>
                  <option>Nouveau</option>
                  <option>En analyse</option>
                  <option>En cours de traitement</option>
                  <option>Traité</option>
                  <option>Sans suite</option>
                </select>
              </div>
              <div className={`${c.card} border ${c.border} rounded-2xl overflow-hidden ${c.shadow}`}>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs sm:text-sm">
                  <thead>
                    <tr className={`${c.tableHead} border-b ${c.border} text-xs uppercase tracking-wider`}>
                      <th className="py-3 px-4">
                        <SortButton 
                          label="Réf." 
                          field="reference" 
                          currentField={sortField} 
                          currentOrder={sortOrder} 
                          onClick={handleSort} 
                        />
                      </th>
                      <th className="py-3 px-4">
                        <SortButton 
                          label="Entreprise" 
                          field="companyName" 
                          currentField={sortField} 
                          currentOrder={sortOrder} 
                          onClick={handleSort} 
                        />
                      </th>
                      <th className="py-3 px-4">Services</th>
                      <th className="py-3 px-4">Budget</th>
                      <th className="py-3 px-4">
                        <SortButton 
                          label="Livraison" 
                          field="deliveryDate" 
                          currentField={sortField} 
                          currentOrder={sortOrder} 
                          onClick={handleSort} 
                        />
                      </th>
                      <th className="py-3 px-4">
                        <SortButton 
                          label="Statut" 
                          field="status" 
                          currentField={sortField} 
                          currentOrder={sortOrder} 
                          onClick={handleSort} 
                        />
                      </th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className={`divide-y ${c.border}`}>
                    {sortData(
                      quotes
                        .filter(q => quoteStatusFilter === "all" || q.status === quoteStatusFilter)
                        .filter(q => !searchTerm || (q.companyName + q.contactPersonName + q.reference + q.email).toLowerCase().includes(searchTerm.toLowerCase())),
                      sortField as keyof QuoteRequestItem,
                      sortOrder
                    ).map(quote => (
                        <tr key={quote.id} className={`${c.tableRow} transition ${quote.status === 'Nouveau' ? 'bg-orange-50 border-l-4 border-l-orange-500' : ''}`}>
                          <td className="py-3.5 px-4 font-mono font-bold text-orange-600 text-xs">
                            {quote.reference}
                            {quote.status === 'Nouveau' && (
                              <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-orange-500 text-white">
                                NEW
                              </span>
                            )}
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="font-semibold text-gray-800">{quote.companyName}</div>
                            <div className="text-xs text-gray-400">{quote.contactPersonName} • {quote.phone}</div>
                          </td>
                          <td className="py-3.5 px-4 text-xs text-gray-600">{quote.desiredServices.length} service(s)</td>
                          <td className="py-3.5 px-4 text-xs font-semibold text-amber-600">{quote.budget}</td>
                          <td className="py-3.5 px-4 text-xs text-gray-400">{quote.deliveryDate || "Non spécifié"}</td>
                          <td className="py-3.5 px-4">
                            <select value={quote.status} onChange={e => handleUpdateQuoteStatus(quote.id, e.target.value)}
                              className={`${c.select} text-xs rounded-lg px-2 py-1`}>
                              <option>Nouveau</option>
                              <option>En analyse</option>
                              <option>En cours de traitement</option>
                              <option>Traité</option>
                              <option>Sans suite</option>
                            </select>
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            <div className="flex items-center justify-end gap-2">
                              <button 
                                onClick={() => downloadItemAsPDF(quote, 'devis')}
                                className={`px-3 py-1.5 rounded-lg ${c.btnSecondary} text-blue-600 text-xs font-semibold transition flex items-center gap-1`}
                                title="Télécharger PDF">
                                <FaDownload />
                              </button>
                              <button onClick={() => { setSelectedItem(quote); setModalType("view_quote"); setIsModalOpen(true); }}
                                className={`px-3 py-1.5 rounded-lg ${c.btnSecondary} text-orange-600 text-xs font-semibold transition`}>
                                Consulter
                              </button>
                              <button 
                                onClick={() => handleArchiveQuote(quote.id, quote.reference)}
                                className="px-3 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-700 text-xs font-semibold transition flex items-center gap-1"
                                title="Archiver">
                                <FaArchive />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ===== DEMANDES DE SERVICE ===== */}
          {activeMenu === "demandes-service" && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
                    <FaCog className="text-orange-500" /> Demandes de Service ({serviceRequests.length})
                  </h1>
                  <p className="text-sm text-gray-500 mt-1">
                    Demandes spécifiques de services soumises depuis le formulaire du site public
                  </p>
                </div>
                <button 
                  onClick={() => exportToCSV(serviceRequests, "demandes_service_ofaro")}
                  className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 ${c.btnSecondary}`}
                >
                  <FaDownload className="text-orange-500" /> Exporter CSV
                </button>
              </div>

              {/* Filtres */}
              <div className={`flex flex-wrap items-center gap-3 ${c.card} p-4 rounded-2xl border ${c.border} ${c.shadow}`}>
                <div className="flex-1 min-w-[200px] relative">
                  <FaSearch className="absolute left-3 top-3 text-gray-400 text-xs" />
                  <input 
                    type="text" 
                    value={searchTerm} 
                    onChange={e => setSearchTerm(e.target.value)}
                    placeholder="Rechercher par nom, email, téléphone ou service..."
                    className={`w-full pl-9 pr-4 py-2 rounded-xl text-xs ${c.input}`} 
                  />
                </div>
                <select 
                  value={serviceRequestStatusFilter} 
                  onChange={e => setServiceRequestStatusFilter(e.target.value)}
                  className={`${c.select} text-xs rounded-xl px-3 py-2`}
                >
                  <option value="all">Tous les statuts</option>
                  <option>Nouveau</option>
                  <option>En analyse</option>
                  <option>En cours de traitement</option>
                  <option>Traité</option>
                  <option>Sans suite</option>
                </select>
              </div>

              {/* Table des demandes */}
              <div className={`${c.card} border ${c.border} rounded-2xl overflow-hidden ${c.shadow}`}>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs sm:text-sm">
                  <thead>
                    <tr className={`${c.tableHead} border-b ${c.border} text-xs uppercase tracking-wider`}>
                      <th className="py-3 px-4">
                        <SortButton 
                          label="Date" 
                          field="createdAt" 
                          currentField={sortField} 
                          currentOrder={sortOrder} 
                          onClick={handleSort} 
                        />
                      </th>
                      <th className="py-3 px-4">
                        <SortButton 
                          label="Nom" 
                          field="name" 
                          currentField={sortField} 
                          currentOrder={sortOrder} 
                          onClick={handleSort} 
                        />
                      </th>
                      <th className="py-3 px-4">
                        <SortButton 
                          label="Contact" 
                          field="email" 
                          currentField={sortField} 
                          currentOrder={sortOrder} 
                          onClick={handleSort} 
                        />
                      </th>
                      <th className="py-3 px-4">
                        <SortButton 
                          label="Service" 
                          field="service" 
                          currentField={sortField} 
                          currentOrder={sortOrder} 
                          onClick={handleSort} 
                        />
                      </th>
                      <th className="py-3 px-4">
                        <SortButton 
                          label="Statut" 
                          field="status" 
                          currentField={sortField} 
                          currentOrder={sortOrder} 
                          onClick={handleSort} 
                        />
                      </th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className={`divide-y ${c.border}`}>
                    {serviceRequests.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-12 text-center">
                          <div className="flex flex-col items-center gap-3">
                            <FaCog className="text-gray-300 text-4xl" />
                            <p className="text-gray-500 font-medium">Aucune demande de service pour le moment</p>
                            <p className="text-xs text-gray-400">
                              Les demandes soumises via le formulaire &quot;Besoin d&apos;un service spécifique ?&quot; apparaîtront ici
                            </p>
                          </div>
                        </td>
                      </tr>
                    ) : (
                      sortData(
                        serviceRequests
                          .filter(sr => serviceRequestStatusFilter === "all" || sr.status === serviceRequestStatusFilter)
                          .filter(sr => !searchTerm || (sr.name + sr.email + sr.phone + sr.service).toLowerCase().includes(searchTerm.toLowerCase())),
                        sortField as any,
                        sortOrder
                      ).map((request: any) => (
                          <tr key={request.id} className={`${c.tableRow} transition ${request.status === 'Nouveau' ? 'bg-orange-50 border-l-4 border-l-orange-500' : ''}`}>
                            <td className="py-3.5 px-4 text-xs text-gray-400">
                              {request.createdAt || new Date().toLocaleDateString()}
                              {request.status === 'Nouveau' && (
                                <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-orange-500 text-white">
                                  NEW
                                </span>
                              )}
                            </td>
                            <td className="py-3.5 px-4">
                              <div className="font-semibold text-gray-800">{request.name}</div>
                            </td>
                            <td className="py-3.5 px-4">
                              <div className="text-xs text-gray-600">{request.email}</div>
                              <div className="text-xs text-gray-400">{request.phone}</div>
                            </td>
                            <td className="py-3.5 px-4">
                              <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-blue-50 text-blue-700 border border-blue-200">
                                {request.service || "Service non spécifié"}
                              </span>
                            </td>
                            <td className="py-3.5 px-4">
                              <select 
                                value={request.status || "Nouveau"} 
                                onChange={e => handleUpdateServiceRequestStatus(request.id, e.target.value)}
                                className={`${c.select} text-xs rounded-lg px-2 py-1`}
                              >
                                <option>Nouveau</option>
                                <option>En analyse</option>
                                <option>En cours de traitement</option>
                                <option>Traité</option>
                                <option>Sans suite</option>
                              </select>
                            </td>
                            <td className="py-3.5 px-4 text-right">
                              <div className="flex items-center justify-end gap-2">
                                <button 
                                  onClick={() => downloadItemAsPDF(request, 'service')}
                                  className={`px-3 py-1.5 rounded-lg ${c.btnSecondary} text-blue-600 text-xs font-semibold transition flex items-center gap-1`}
                                  title="Télécharger PDF">
                                  <FaDownload />
                                </button>
                                <button 
                                  onClick={() => { 
                                    setSelectedItem(request); 
                                    setModalType("view_service_request"); 
                                    setIsModalOpen(true); 
                                  }}
                                  className={`px-3 py-1.5 rounded-lg ${c.btnSecondary} text-orange-600 text-xs font-semibold transition`}
                                >
                                  Voir détails
                                </button>
                                <button 
                                  onClick={() => handleArchiveServiceRequest(request.id, request.name)}
                                  className="px-3 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-700 text-xs font-semibold transition flex items-center gap-1"
                                  title="Archiver">
                                  <FaArchive />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))
                    )}
                  </tbody>
                  </table>
                </div>
              </div>

              {/* Message informatif */}
              <div className={`${c.card} border-2 border-dashed ${c.accentBorder} ${c.accentBg} rounded-2xl p-6`}>
                <div className="flex items-start gap-4">
                  <FaInfoCircle className="text-orange-500 text-2xl flex-shrink-0 mt-1" />
                  <div>
                    <h3 className="font-bold text-gray-900 mb-2">💡 À propos des demandes de service</h3>
                    <p className="text-sm text-gray-600 mb-3">
                      Ce module capture les demandes spécifiques soumises via le formulaire orange 
                      &quot;Besoin d&apos;un service spécifique ?&quot; présent sur la page d&apos;accueil et les pages de services.
                    </p>
                    <ul className="text-xs text-gray-500 space-y-1.5">
                      <li>✓ Plus simple que le devis complet (pas de cahier des charges détaillé)</li>
                      <li>✓ Idéal pour les demandes ponctuelles et les premiers contacts</li>
                      <li>✓ Les données sont synchronisées avec la base de données du site</li>
                      <li>✓ Pensez à répondre sous 24h pour optimiser le taux de conversion</li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ===== MESSAGES DE CONTACT ===== */}
          {activeMenu === "messages" && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2"><FaEnvelope className="text-orange-500" /> Messages de contact ({messages.length})</h1>
                  <p className="text-sm text-gray-500 mt-1">Boîte de réception des messages soumis depuis le site public</p>
                </div>
                <button onClick={() => exportToCSV(messages, "messages_contact_ofaro")}
                  className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 ${c.btnSecondary}`}>
                  <FaDownload className="text-orange-500" /> Exporter CSV
                </button>
              </div>
              <div className={`flex flex-wrap items-center gap-3 ${c.card} p-4 rounded-2xl border ${c.border} ${c.shadow}`}>
                <div className="flex-1 min-w-[200px] relative">
                  <FaSearch className="absolute left-3 top-3 text-gray-400 text-xs" />
                  <input type="text" value={searchTerm} onChange={e => setSearchTerm(e.target.value)}
                    placeholder="Rechercher par nom, email, sujet..."
                    className={`w-full pl-9 pr-4 py-2 rounded-xl text-xs ${c.input}`} />
                </div>
                <select value={messageStatusFilter} onChange={e => setMessageStatusFilter(e.target.value)}
                  className={`${c.select} text-xs rounded-xl px-3 py-2`}>
                  <option value="all">Tous les statuts</option>
                  <option>Nouveau</option>
                  <option>En analyse</option>
                  <option>Répondue</option>
                </select>
              </div>
              <div className={`${c.card} border ${c.border} rounded-2xl overflow-hidden ${c.shadow}`}>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs sm:text-sm">
                  <thead>
                    <tr className={`${c.tableHead} border-b ${c.border} text-xs uppercase tracking-wider`}>
                      <th className="py-3 px-4">
                        <SortButton 
                          label="Réf." 
                          field="reference" 
                          currentField={sortField} 
                          currentOrder={sortOrder} 
                          onClick={handleSort} 
                        />
                      </th>
                      <th className="py-3 px-4">
                        <SortButton 
                          label="Nom" 
                          field="name" 
                          currentField={sortField} 
                          currentOrder={sortOrder} 
                          onClick={handleSort} 
                        />
                      </th>
                      <th className="py-3 px-4">
                        <SortButton 
                          label="Email" 
                          field="email" 
                          currentField={sortField} 
                          currentOrder={sortOrder} 
                          onClick={handleSort} 
                        />
                      </th>
                      <th className="py-3 px-4">
                        <SortButton 
                          label="Sujet" 
                          field="subject" 
                          currentField={sortField} 
                          currentOrder={sortOrder} 
                          onClick={handleSort} 
                        />
                      </th>
                      <th className="py-3 px-4">
                        <SortButton 
                          label="Date" 
                          field="createdAt" 
                          currentField={sortField} 
                          currentOrder={sortOrder} 
                          onClick={handleSort} 
                        />
                      </th>
                      <th className="py-3 px-4">
                        <SortButton 
                          label="Statut" 
                          field="status" 
                          currentField={sortField} 
                          currentOrder={sortOrder} 
                          onClick={handleSort} 
                        />
                      </th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className={`divide-y ${c.border}`}>
                    {sortData(
                      messages
                        .filter(m => messageStatusFilter === "all" || m.status === messageStatusFilter)
                        .filter(m => !searchTerm || (m.name + m.email + m.subject + m.message).toLowerCase().includes(searchTerm.toLowerCase())),
                      sortField as keyof ContactMessageItem,
                      sortOrder
                    ).map(msg => (
                        <tr key={msg.id} className={`${c.tableRow} transition ${msg.status === 'Nouveau' ? 'bg-orange-50 border-l-4 border-l-orange-500' : ''}`}>
                          <td className="py-3.5 px-4 font-mono font-bold text-orange-600 text-xs">
                            {msg.reference}
                            {msg.status === 'Nouveau' && (
                              <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-orange-500 text-white">
                                NEW
                              </span>
                            )}
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="font-semibold text-gray-800">{msg.name}</div>
                            <div className="text-xs text-gray-400">{msg.phone || "Pas de tél"}</div>
                          </td>
                          <td className="py-3.5 px-4 text-xs text-gray-600">{msg.email}</td>
                          <td className="py-3.5 px-4">
                            <div className="font-medium text-gray-700 text-xs">{msg.subject}</div>
                            <div className="text-xs text-gray-400 line-clamp-1">{msg.message}</div>
                          </td>
                          <td className="py-3.5 px-4 text-xs text-gray-400">{msg.createdAt}</td>
                          <td className="py-3.5 px-4">
                            <select value={msg.status} onChange={e => handleUpdateMessageStatus(msg.id, e.target.value)}
                              className={`${c.select} text-xs rounded-lg px-2 py-1`}>
                              <option>Nouveau</option>
                              <option>En analyse</option>
                              <option>Répondue</option>
                            </select>
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            <div className="flex items-center justify-end gap-2">
                              <button 
                                onClick={() => downloadItemAsPDF(msg, 'message')}
                                className={`px-3 py-1.5 rounded-lg ${c.btnSecondary} text-blue-600 text-xs font-semibold transition flex items-center gap-1`}
                                title="Télécharger PDF">
                                <FaDownload />
                              </button>
                              <button onClick={() => { setSelectedItem(msg); setModalType("view_message"); setIsModalOpen(true); }}
                                className={`px-3 py-1.5 rounded-lg ${c.btnSecondary} text-orange-600 text-xs font-semibold transition`}>
                                Lire
                              </button>
                              <button 
                                onClick={() => handleArchiveMessage(msg.id, msg.name)}
                                className="px-3 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-700 text-xs font-semibold transition flex items-center gap-1"
                                title="Archiver">
                                <FaArchive />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ===== CANDIDATURES / STAGES ===== */}
          {activeMenu === "candidatures" && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2"><FaGraduationCap className="text-orange-500" /> Candidatures & Stages RH ({applications.length})</h1>
                  <p className="text-sm text-gray-500 mt-1">Candidatures soumises via la page Carrières</p>
                </div>
                <button onClick={() => exportToCSV(applications, "candidatures_ofaro_tech")}
                  className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 ${c.btnSecondary}`}>
                  <FaDownload className="text-orange-500" /> Exporter CSV
                </button>
              </div>
              <div className={`flex flex-wrap items-center gap-3 ${c.card} p-4 rounded-2xl border ${c.border} ${c.shadow}`}>
                <div className="flex-1 min-w-[200px] relative">
                  <FaSearch className="absolute left-3 top-3 text-gray-400 text-xs" />
                  <input type="text" value={searchTerm} onChange={e => setSearchTerm(e.target.value)}
                    placeholder="Rechercher par nom, poste, formation..."
                    className={`w-full pl-9 pr-4 py-2 rounded-xl text-xs ${c.input}`} />
                </div>
                <select 
                  value={applicationStatusFilter} 
                  onChange={e => setApplicationStatusFilter(e.target.value)}
                  className={`${c.select} text-xs rounded-xl px-3 py-2`}
                >
                  <option value="all">Tous les statuts</option>
                  <option value="Nouveau">Nouveau</option>
                  <option value="En analyse">En analyse</option>
                  <option value="En cours de traitement">En cours de traitement</option>
                  <option value="Retenu">Retenu</option>
                  <option value="Rejeté">Rejeté</option>
                  <option value="Sans suite">Sans suite</option>
                </select>
              </div>
              <div className={`${c.card} border ${c.border} rounded-2xl overflow-hidden ${c.shadow}`}>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs sm:text-sm">
                  <thead>
                    <tr className={`${c.tableHead} border-b ${c.border} text-xs uppercase tracking-wider`}>
                      <th className="py-3 px-4">
                        <SortButton 
                          label="Réf." 
                          field="reference" 
                          currentField={sortField} 
                          currentOrder={sortOrder} 
                          onClick={handleSort} 
                        />
                      </th>
                      <th className="py-3 px-4">
                        <SortButton 
                          label="Type" 
                          field="type" 
                          currentField={sortField} 
                          currentOrder={sortOrder} 
                          onClick={handleSort} 
                        />
                      </th>
                      <th className="py-3 px-4">
                        <SortButton 
                          label="Candidat" 
                          field="fullName" 
                          currentField={sortField} 
                          currentOrder={sortOrder} 
                          onClick={handleSort} 
                        />
                      </th>
                      <th className="py-3 px-4">
                        <SortButton 
                          label="Poste" 
                          field="position" 
                          currentField={sortField} 
                          currentOrder={sortOrder} 
                          onClick={handleSort} 
                        />
                      </th>
                      <th className="py-3 px-4">Formation</th>
                      <th className="py-3 px-4">
                        <SortButton 
                          label="Date" 
                          field="createdAt" 
                          currentField={sortField} 
                          currentOrder={sortOrder} 
                          onClick={handleSort} 
                        />
                      </th>
                      <th className="py-3 px-4">
                        <SortButton 
                          label="Statut" 
                          field="status" 
                          currentField={sortField} 
                          currentOrder={sortOrder} 
                          onClick={handleSort} 
                        />
                      </th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className={`divide-y ${c.border}`}>
                    {sortData(
                      applications
                        .filter(app => applicationStatusFilter === "all" || app.status === applicationStatusFilter)
                        .filter(app => !searchTerm || (app.fullName + app.position + app.education + app.email).toLowerCase().includes(searchTerm.toLowerCase())),
                      sortField as keyof JobApplicationItem,
                      sortOrder
                    ).map(app => (
                        <tr key={app.id} className={c.tableRow + " transition"}>
                          <td className="py-3.5 px-4 font-mono font-bold text-orange-600 text-xs">{app.reference}</td>
                          <td className="py-3.5 px-4">
                            <span className={`px-2 py-1 rounded text-xs font-bold ${app.type === 'Emploi' ? 'bg-blue-50 text-blue-600 border border-blue-200' : 'bg-violet-50 text-violet-600 border border-violet-200'}`}>
                              {app.type}
                            </span>
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="font-semibold text-gray-800">{app.fullName}</div>
                            <div className="text-xs text-gray-400">{app.phone}</div>
                          </td>
                          <td className="py-3.5 px-4 text-xs font-medium text-orange-600">{app.position}</td>
                          <td className="py-3.5 px-4 text-xs text-gray-600">{app.education}</td>
                          <td className="py-3.5 px-4 text-xs text-gray-400">{app.createdAt}</td>
                          <td className="py-3.5 px-4">
                            {app.type === 'Offre' ? (
                              // Badge fixe simple pour les candidatures aux offres
                              <span className="px-3 py-1.5 rounded-lg bg-blue-100 text-blue-700 text-xs font-bold">
                                OFFRE
                              </span>
                            ) : (
                              // Menu déroulant pour les candidatures spontanées
                              <select value={app.status} onChange={e => handleUpdateApplicationStatus(app.id, e.target.value)}
                                className={`${c.select} text-xs rounded-lg px-2 py-1`}>
                                <option>Nouvelle</option>
                                <option>En analyse</option>
                                <option>En cours de traitement</option>
                                <option>Retenu</option>
                                <option>Rejeté</option>
                                <option>Sans suite</option>
                              </select>
                            )}
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            <div className="flex items-center justify-end gap-2">
                              <button 
                                onClick={() => downloadItemAsPDF(app, 'candidature')}
                                className={`px-3 py-1.5 rounded-lg ${c.btnSecondary} text-blue-600 text-xs font-semibold transition flex items-center gap-1`}
                                title="Télécharger PDF">
                                <FaDownload />
                              </button>
                              <button onClick={() => { setSelectedItem(app); setModalType("view_application"); setIsModalOpen(true); }}
                                className={`px-3 py-1.5 rounded-lg ${c.btnSecondary} text-orange-600 text-xs font-semibold transition`}>
                                Voir CV
                              </button>
                              <button 
                                onClick={() => handleArchiveApplication(app.id, app.fullName)}
                                className="px-3 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-700 text-xs font-semibold transition flex items-center gap-1"
                                title="Archiver">
                                <FaArchive />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ===== GESTION DES OFFRES ===== */}
          {activeMenu === "offres" && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
                    <FaBriefcase className="text-orange-500" /> Gestion des Offres d'Emploi
                  </h1>
                  <p className="text-sm text-gray-500 mt-1">
                    Cette fonctionnalité est disponible sur une page dédiée
                  </p>
                </div>
              </div>

              {/* Redirection vers la page dédiée */}
              <div className={`${c.card} border ${c.border} rounded-2xl p-12 text-center`}>
                <FaBriefcase className="text-orange-500 text-6xl mx-auto mb-6" />
                <h3 className="text-2xl font-bold text-gray-900 mb-4">
                  Gestion complète des offres
                </h3>
                <p className="text-gray-600 mb-8 max-w-2xl mx-auto leading-relaxed">
                  La gestion des offres d'emploi et de stages dispose d'une interface dédiée avec toutes les fonctionnalités : 
                  création, modification, publication, gestion des statuts, upload d'images, etc.
                </p>
                <a
                  href="/admin/offres"
                  className={`inline-flex items-center gap-3 px-8 py-4 rounded-xl font-bold text-base ${c.btnPrimary} shadow-lg hover:shadow-xl transition-all`}
                >
                  <FaBriefcase className="text-xl" />
                  Accéder à la gestion des offres
                </a>
                
                <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6 text-left">
                  <div className="bg-gray-50 p-6 rounded-xl">
                    <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center mb-4">
                      <FaBriefcase className="text-orange-500 text-xl" />
                    </div>
                    <h4 className="font-bold text-gray-900 mb-2">Créer & Publier</h4>
                    <p className="text-sm text-gray-600">
                      Créez des offres complètes avec images, descriptions, compétences requises et publiez-les instantanément
                    </p>
                  </div>
                  
                  <div className="bg-gray-50 p-6 rounded-xl">
                    <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center mb-4">
                      <FaCog className="text-orange-500 text-xl" />
                    </div>
                    <h4 className="font-bold text-gray-900 mb-2">Gérer les Statuts</h4>
                    <p className="text-sm text-gray-600">
                      Brouillon, Publiée, Suspendue, Expirée - Gérez le cycle de vie complet de vos offres
                    </p>
                  </div>
                  
                  <div className="bg-gray-50 p-6 rounded-xl">
                    <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center mb-4">
                      <FaGraduationCap className="text-orange-500 text-xl" />
                    </div>
                    <h4 className="font-bold text-gray-900 mb-2">Candidatures</h4>
                    <p className="text-sm text-gray-600">
                      Consultez les candidatures reçues directement depuis la fiche de l'offre
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ===== RÉGLAGES ===== */}
          {activeMenu === "reglages" && (
            <ReglagesSection />
          )}

          {/* ===== ARCHIVES ===== */}
          {activeMenu === "archives" && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
                    <FaArchive className="text-orange-500" /> Archives
                  </h1>
                  <p className="text-sm text-gray-500 mt-1">Gérez vos éléments archivés par catégorie</p>
                </div>
              </div>

              {/* Onglets de catégories */}
              <div className={`flex flex-wrap gap-2 ${c.card} p-3 border ${c.border} rounded-2xl`}>
                <button
                  onClick={() => setArchiveCategory("devis")}
                  className={`px-4 py-2 rounded-lg text-sm font-semibold transition ${
                    archiveCategory === "devis"
                      ? "bg-orange-500 text-white shadow"
                      : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                  }`}
                >
                  <FaFileAlt className="inline mr-2" />
                  Devis ({archivedQuotes.length})
                </button>
                <button
                  onClick={() => setArchiveCategory("services")}
                  className={`px-4 py-2 rounded-lg text-sm font-semibold transition ${
                    archiveCategory === "services"
                      ? "bg-orange-500 text-white shadow"
                      : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                  }`}
                >
                  <FaCog className="inline mr-2" />
                  Services ({archivedServiceRequests.length})
                </button>
                <button
                  onClick={() => setArchiveCategory("messages")}
                  className={`px-4 py-2 rounded-lg text-sm font-semibold transition ${
                    archiveCategory === "messages"
                      ? "bg-orange-500 text-white shadow"
                      : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                  }`}
                >
                  <FaEnvelope className="inline mr-2" />
                  Messages ({archivedMessages.length})
                </button>
                <button
                  onClick={() => setArchiveCategory("candidatures")}
                  className={`px-4 py-2 rounded-lg text-sm font-semibold transition ${
                    archiveCategory === "candidatures"
                      ? "bg-orange-500 text-white shadow"
                      : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                  }`}
                >
                  <FaGraduationCap className="inline mr-2" />
                  Candidatures ({archivedApplications.length})
                </button>
              </div>

              {/* Devis archivés */}
              {archiveCategory === "devis" && (
                <div className="space-y-3">
                  {archivedQuotes.length > 0 ? (
                    <>
                      {/* Barre d'actions */}
                      {selectedArchives.length > 0 && (
                        <div className="flex items-center justify-between p-4 bg-orange-50 border border-orange-200 rounded-xl">
                          <span className="text-sm font-semibold text-orange-700">
                            {selectedArchives.length} élément(s) sélectionné(s)
                          </span>
                          <button
                            onClick={handleDeleteSelected}
                            className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-sm font-semibold transition flex items-center gap-2"
                          >
                            <FaTrash /> Supprimer définitivement
                          </button>
                        </div>
                      )}
                      <div className={`${c.card} border ${c.border} rounded-2xl overflow-hidden ${c.shadow}`}>
                        <table className="w-full text-left text-sm">
                          <thead>
                            <tr className={`${c.tableHead} border-b ${c.border} text-xs uppercase tracking-wider`}>
                              <th className="py-3 px-4 w-12">
                                <input
                                  type="checkbox"
                                  checked={selectedArchives.length === archivedQuotes.length && archivedQuotes.length > 0}
                                  onChange={(e) => {
                                    if (e.target.checked) {
                                      setSelectedArchives(archivedQuotes.map(q => q.id));
                                    } else {
                                      setSelectedArchives([]);
                                    }
                                  }}
                                  className="w-4 h-4 rounded border-gray-300"
                                />
                              </th>
                              <th className="py-3 px-4">Réf.</th>
                              <th className="py-3 px-4">Entreprise</th>
                              <th className="py-3 px-4">Statut</th>
                              <th className="py-3 px-4">Date</th>
                              <th className="py-3 px-4 text-right">Actions</th>
                            </tr>
                          </thead>
                          <tbody className={`divide-y ${c.border}`}>
                            {archivedQuotes.map(quote => (
                              <tr key={quote.id} className={c.tableRow}>
                                <td className="py-3 px-4">
                                  <input
                                    type="checkbox"
                                    checked={selectedArchives.includes(quote.id)}
                                    onChange={(e) => {
                                      if (e.target.checked) {
                                        setSelectedArchives([...selectedArchives, quote.id]);
                                      } else {
                                        setSelectedArchives(selectedArchives.filter(id => id !== quote.id));
                                      }
                                    }}
                                    className="w-4 h-4 rounded border-gray-300"
                                  />
                                </td>
                                <td className="py-3 px-4 font-mono text-orange-600 text-xs font-bold">{quote.reference}</td>
                                <td className="py-3 px-4 font-semibold text-gray-800">{quote.companyName}</td>
                                <td className="py-3 px-4"><span className={`px-2 py-1 rounded-full text-xs ${getStatusColor(quote.status)}`}>{quote.status}</span></td>
                                <td className="py-3 px-4 text-xs text-gray-400">{quote.createdAt}</td>
                                <td className="py-3 px-4 text-right">
                                  <div className="flex items-center justify-end gap-2">
                                    <button
                                      onClick={() => handleRestoreQuote(quote.id, quote.reference)}
                                      className="px-3 py-1.5 rounded-lg bg-green-50 hover:bg-green-100 text-green-700 text-xs font-semibold transition flex items-center gap-1"
                                      title="Restaurer">
                                      <FaSync /> Restaurer
                                    </button>
                                    <button
                                      onClick={() => handleDeleteArchived('quote_requests', quote.id, quote.reference)}
                                      className="px-3 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 text-xs font-semibold transition flex items-center gap-1"
                                      title="Supprimer définitivement">
                                      <FaTrash />
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </>
                  ) : (
                    <div className="text-center py-12 bg-gray-50 rounded-2xl">
                      <FaFileAlt className="text-gray-300 text-4xl mx-auto mb-3" />
                      <p className="text-gray-500 font-medium">Aucun devis archivé</p>
                    </div>
                  )}
                </div>
              )}

              {/* Services archivés */}
              {archiveCategory === "services" && (
                <div className="space-y-3">
                  {archivedServiceRequests.length > 0 ? (
                    <div className={`${c.card} border ${c.border} rounded-2xl overflow-hidden ${c.shadow}`}>
                      <table className="w-full text-left text-sm">
                        <thead>
                          <tr className={`${c.tableHead} border-b ${c.border} text-xs uppercase tracking-wider`}>
                            <th className="py-3 px-4">Nom</th>
                            <th className="py-3 px-4">Service</th>
                            <th className="py-3 px-4">Statut</th>
                            <th className="py-3 px-4">Date</th>
                            <th className="py-3 px-4 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className={`divide-y ${c.border}`}>
                          {archivedServiceRequests.map(request => (
                            <tr key={request.id} className={c.tableRow}>
                              <td className="py-3 px-4 font-semibold text-gray-800">{request.name}</td>
                              <td className="py-3 px-4 text-xs text-blue-600">{request.service}</td>
                              <td className="py-3 px-4"><span className={`px-2 py-1 rounded-full text-xs ${getStatusColor(request.status)}`}>{request.status}</span></td>
                              <td className="py-3 px-4 text-xs text-gray-400">{request.createdAt}</td>
                              <td className="py-3 px-4 text-right">
                                <button
                                  onClick={() => handleRestoreServiceRequest(request.id, request.name)}
                                  className="px-3 py-1.5 rounded-lg bg-green-50 hover:bg-green-100 text-green-700 text-xs font-semibold transition flex items-center gap-1 ml-auto"
                                  title="Restaurer">
                                  <FaSync /> Restaurer
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <div className="text-center py-12 bg-gray-50 rounded-2xl">
                      <FaCog className="text-gray-300 text-4xl mx-auto mb-3" />
                      <p className="text-gray-500 font-medium">Aucune demande de service archivée</p>
                    </div>
                  )}
                </div>
              )}

              {/* Messages archivés */}
              {archiveCategory === "messages" && (
                <div className="space-y-3">
                  {archivedMessages.length > 0 ? (
                    <div className={`${c.card} border ${c.border} rounded-2xl overflow-hidden ${c.shadow}`}>
                      <table className="w-full text-left text-sm">
                        <thead>
                          <tr className={`${c.tableHead} border-b ${c.border} text-xs uppercase tracking-wider`}>
                            <th className="py-3 px-4">Réf.</th>
                            <th className="py-3 px-4">Nom</th>
                            <th className="py-3 px-4">Sujet</th>
                            <th className="py-3 px-4">Statut</th>
                            <th className="py-3 px-4">Date</th>
                            <th className="py-3 px-4 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className={`divide-y ${c.border}`}>
                          {archivedMessages.map(msg => (
                            <tr key={msg.id} className={c.tableRow}>
                              <td className="py-3 px-4 font-mono text-orange-600 text-xs font-bold">{msg.reference}</td>
                              <td className="py-3 px-4 font-semibold text-gray-800">{msg.name}</td>
                              <td className="py-3 px-4 text-xs text-gray-600">{msg.subject}</td>
                              <td className="py-3 px-4"><span className={`px-2 py-1 rounded-full text-xs ${getStatusColor(msg.status)}`}>{msg.status}</span></td>
                              <td className="py-3 px-4 text-xs text-gray-400">{msg.createdAt}</td>
                              <td className="py-3 px-4 text-right">
                                <button
                                  onClick={() => handleRestoreMessage(msg.id, msg.name)}
                                  className="px-3 py-1.5 rounded-lg bg-green-50 hover:bg-green-100 text-green-700 text-xs font-semibold transition flex items-center gap-1 ml-auto"
                                  title="Restaurer">
                                  <FaSync /> Restaurer
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <div className="text-center py-12 bg-gray-50 rounded-2xl">
                      <FaEnvelope className="text-gray-300 text-4xl mx-auto mb-3" />
                      <p className="text-gray-500 font-medium">Aucun message archivé</p>
                    </div>
                  )}
                </div>
              )}

              {/* Candidatures archivées */}
              {archiveCategory === "candidatures" && (
                <div className="space-y-3">
                  {archivedApplications.length > 0 ? (
                    <div className={`${c.card} border ${c.border} rounded-2xl overflow-hidden ${c.shadow}`}>
                      <table className="w-full text-left text-sm">
                        <thead>
                          <tr className={`${c.tableHead} border-b ${c.border} text-xs uppercase tracking-wider`}>
                            <th className="py-3 px-4">Réf.</th>
                            <th className="py-3 px-4">Type</th>
                            <th className="py-3 px-4">Candidat</th>
                            <th className="py-3 px-4">Poste</th>
                            <th className="py-3 px-4">Statut</th>
                            <th className="py-3 px-4">Date</th>
                            <th className="py-3 px-4 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className={`divide-y ${c.border}`}>
                          {archivedApplications.map(app => (
                            <tr key={app.id} className={c.tableRow}>
                              <td className="py-3 px-4 font-mono text-orange-600 text-xs font-bold">{app.reference}</td>
                              <td className="py-3 px-4">
                                <span className={`px-2 py-1 rounded text-xs font-bold ${app.type === 'Emploi' ? 'bg-blue-50 text-blue-600' : 'bg-violet-50 text-violet-600'}`}>
                                  {app.type}
                                </span>
                              </td>
                              <td className="py-3 px-4 font-semibold text-gray-800">{app.fullName}</td>
                              <td className="py-3 px-4 text-xs text-orange-600">{app.position}</td>
                              <td className="py-3 px-4"><span className={`px-2 py-1 rounded-full text-xs ${getStatusColor(app.status)}`}>{app.status}</span></td>
                              <td className="py-3 px-4 text-xs text-gray-400">{app.createdAt}</td>
                              <td className="py-3 px-4 text-right">
                                <button
                                  onClick={() => handleRestoreApplication(app.id, app.fullName)}
                                  className="px-3 py-1.5 rounded-lg bg-green-50 hover:bg-green-100 text-green-700 text-xs font-semibold transition flex items-center gap-1 ml-auto"
                                  title="Restaurer">
                                  <FaSync /> Restaurer
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <div className="text-center py-12 bg-gray-50 rounded-2xl">
                      <FaGraduationCap className="text-gray-300 text-4xl mx-auto mb-3" />
                      <p className="text-gray-500 font-medium">Aucune candidature archivée</p>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* ===== ÉQUIPE ===== */}
          {activeMenu === "equipe" && (
            <div className="space-y-6">
              <div className="bg-white border border-gray-200 rounded-2xl p-12 text-center shadow-sm">
                <div className="w-20 h-20 mx-auto rounded-full bg-gradient-to-br from-orange-500 to-amber-500 flex items-center justify-center text-white mb-6 shadow-lg">
                  <FaUsers className="text-3xl" />
                </div>
                <h2 className="text-2xl font-bold text-gray-900 mb-4">
                  Gestion de l'équipe OFARO TECH
                </h2>
                <p className="text-gray-600 mb-8 max-w-2xl mx-auto">
                  Gérez les profils des membres de votre équipe : ajoutez, modifiez, supprimez et réorganisez l'ordre d'affichage sur le site.
                </p>
                <Link
                  href="/admin/equipe"
                  className="inline-flex items-center gap-2 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-400 hover:to-amber-400 text-white font-bold py-4 px-8 rounded-lg shadow-lg hover:shadow-xl transition-all transform hover:-translate-y-1"
                >
                  <FaUsers className="w-5 h-5" />
                  Gérer l'équipe
                  <FaExternalLinkAlt className="w-4 h-4" />
                </Link>
                <div className="mt-8 pt-8 border-t border-gray-200">
                  <p className="text-sm text-gray-500">
                    💡 Vous pouvez ajouter des membres, uploader leurs photos, gérer leur visibilité et réorganiser l'ordre d'affichage
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* ===== DOCUMENTS ===== */}
          {activeMenu === "documents" && (
            <div className="space-y-6">
              <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2"><FaFolder className="text-orange-500" /> Bibliothèque de documents</h1>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {documents.map(doc => (
                  <div key={doc.id} className={`${c.card} border ${c.border} rounded-2xl p-5 ${c.shadow} hover:shadow-md transition ${c.cardHover} flex items-start gap-4`}>
                    <div className="w-12 h-12 rounded-xl bg-rose-50 border border-rose-200 flex items-center justify-center text-rose-500 text-sm font-bold flex-shrink-0">PDF</div>
                    <div className="flex-1 space-y-1">
                      <h3 className="font-bold text-gray-900 text-sm">{doc.title}</h3>
                      <div className="text-xs text-gray-400">{doc.category} • {doc.fileSize} • Mis à jour le {doc.updatedAt}</div>
                      <div className="text-xs text-orange-600 font-semibold pt-1">📥 {doc.downloadCount} téléchargements</div>
                    </div>
                    <button onClick={() => showToast(`Téléchargement de ${doc.fileName}...`)}
                      className={`p-2 rounded-lg ${c.btnSecondary} text-gray-600 text-xs`}><FaDownload /></button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ===== UTILISATEURS ===== */}
          {activeMenu === "utilisateurs" && currentRole !== "administrateur" && (
            <div className={`${c.card} border ${c.border} rounded-2xl p-8 text-center text-gray-600`}>
              Seuls les administrateurs peuvent voir et modifier les comptes.
            </div>
          )}

          {activeMenu === "utilisateurs" && currentRole === "administrateur" && (
            <div className="space-y-6">
              <div className="flex items-center justify-between gap-3">
                <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2"><FaUserTie className="text-orange-500" /> Gestion des Utilisateurs & Rôles</h1>
                <button onClick={() => openAccount("create")} className={`px-4 py-2 rounded-xl text-sm font-bold flex items-center gap-2 ${c.btnPrimary}`}>
                  <FaPlus /> Ajouter
                </button>
              </div>

              {accountPanel && (
                <form
                  onSubmit={(event) => { event.preventDefault(); if (accountPanel !== "read") saveAccount(); }}
                  className={`${c.card} border ${c.border} rounded-2xl p-5 ${c.shadow} grid md:grid-cols-2 gap-4`}
                >
                  <h2 className="md:col-span-2 font-bold text-gray-900">
                    {accountPanel === "create" ? "Nouveau compte" : accountPanel === "read" ? "Fiche du compte" : "Modifier le compte"}
                  </h2>
                  <input required disabled={accountPanel === "read"} placeholder="Nom" value={accountForm.lastName} onChange={(event) => setAccountForm({ ...accountForm, lastName: event.target.value })} className={`${c.input} rounded-xl px-3 py-2 disabled:bg-gray-50`} />
                  <input required disabled={accountPanel === "read"} placeholder="Prénom" value={accountForm.firstName} onChange={(event) => setAccountForm({ ...accountForm, firstName: event.target.value })} className={`${c.input} rounded-xl px-3 py-2 disabled:bg-gray-50`} />
                  <select disabled={accountPanel === "read"} value={accountForm.sex} onChange={(event) => setAccountForm({ ...accountForm, sex: event.target.value })} className={`${c.select} rounded-xl px-3 py-2 disabled:bg-gray-50`}>
                    <option>Homme</option>
                    <option>Femme</option>
                    <option>Autre</option>
                  </select>
                  <select disabled={accountPanel === "read"} value={accountForm.role} onChange={(event) => setAccountForm({ ...accountForm, role: event.target.value as UserRole })} className={`${c.select} rounded-xl px-3 py-2 disabled:bg-gray-50`}>
                    <option value="administrateur">Administrateur</option>
                    <option value="editeur">Éditeur</option>
                    <option value="commercial">Commercial</option>
                    <option value="rh">RH</option>
                  </select>
                  <input required type="email" disabled={accountPanel === "read"} placeholder="Email" value={accountForm.email} onChange={(event) => setAccountForm({ ...accountForm, email: event.target.value })} className={`${c.input} rounded-xl px-3 py-2 disabled:bg-gray-50`} />
                  {accountPanel !== "read" && (
                    <input type="password" minLength={accountPanel === "edit" ? undefined : 6} required={accountPanel === "create"} placeholder={accountPanel === "edit" ? "Nouveau mot de passe (optionnel)" : "Mot de passe"} value={accountForm.password} onChange={(event) => setAccountForm({ ...accountForm, password: event.target.value })} className={`${c.input} rounded-xl px-3 py-2`} />
                  )}
                  <label className="md:col-span-2 flex items-center gap-4 text-sm text-gray-600">
                    <span className="w-14 h-14 rounded-full bg-gray-100 border border-gray-200 overflow-hidden flex items-center justify-center">
                      {accountForm.photoUrl ? <img src={accountForm.photoUrl} alt="" className="w-full h-full object-cover" /> : <FaCamera />}
                    </span>
                    {accountPanel !== "read" && (
                      <input type="file" accept="image/*" onChange={(event) => handleAccountPhoto(event.target.files?.[0])} />
                    )}
                  </label>
                  <div className="md:col-span-2 flex gap-2">
                    {accountPanel !== "read" && (
                      <button type="submit" disabled={savingAccount} className={`px-5 py-2 rounded-xl text-sm font-bold ${c.btnPrimary} disabled:opacity-60`}>
                        {savingAccount ? "Enregistrement..." : accountPanel === "edit" ? "Enregistrer" : "Créer le compte"}
                      </button>
                    )}
                    <button type="button" onClick={() => setAccountPanel(null)} className={`px-4 py-2 rounded-xl text-sm ${c.btnSecondary}`}>Fermer</button>
                  </div>
                </form>
              )}

              <div className={`${c.card} border ${c.border} rounded-2xl overflow-hidden ${c.shadow}`}>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs sm:text-sm">
                  <thead>
                    <tr className={`${c.tableHead} border-b ${c.border} text-xs uppercase tracking-wider`}>
                      <th className="py-3 px-4">Photo</th>
                      <th className="py-3 px-4">Nom</th>
                      <th className="py-3 px-4">Sexe</th>
                      <th className="py-3 px-4">Email</th>
                      <th className="py-3 px-4">Rôle</th>
                      <th className="py-3 px-4">Dernière connexion</th>
                      <th className="py-3 px-4"></th>
                    </tr>
                  </thead>
                  <tbody className={`divide-y ${c.border}`}>
                    {accounts.map((account) => (
                      <tr key={account.id} className={c.tableRow + " transition"}>
                        <td className="py-3 px-4">
                          {account.photoUrl ? (
                            <img src={account.photoUrl} alt="" className="w-10 h-10 rounded-full object-cover" />
                          ) : (
                            <div className="w-10 h-10 rounded-full bg-orange-100 text-orange-600 flex items-center justify-center font-bold">
                              {account.firstName?.slice(0, 1)}
                            </div>
                          )}
                        </td>
                        <td className="py-3.5 px-4 font-bold text-gray-800">{account.lastName} {account.firstName}</td>
                        <td className="py-3.5 px-4 text-gray-600">{account.sex || "—"}</td>
                        <td className="py-3.5 px-4 text-xs font-mono text-gray-600">{account.email}</td>
                        <td className="py-3.5 px-4">
                          <span className="px-2.5 py-1 rounded-lg text-xs font-bold capitalize bg-orange-50 text-orange-600 border border-orange-200">{account.role}</span>
                        </td>
                        <td className="py-3.5 px-4 text-xs text-gray-400">
                          {account.lastLoginAt ? new Date(account.lastLoginAt).toLocaleString("fr-FR") : "Jamais"}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-2">
                            <button onClick={() => openAccount("read", account)} className="text-gray-700 text-xs font-semibold inline-flex items-center gap-1"><FaEye /> Lire</button>
                            <button onClick={() => openAccount("edit", account)} className="text-orange-600 text-xs font-semibold inline-flex items-center gap-1"><FaEdit /> Modifier</button>
                            {account.id !== sessionUser?.id && account.email !== "editchaosam@gmail.com" && (
                              <button onClick={() => deleteAccount(account.id)} className="text-rose-600 text-xs font-semibold">Supprimer</button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ===== MÉDIATHÈQUE ===== */}
          {activeMenu === "mediatheque" && (
            <div className="space-y-6">
              <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2"><FaDatabase className="text-orange-500" /> Médiathèque centralisée</h1>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
                {media.map(item => (
                  <div key={item.id} className={`${c.card} border ${c.border} rounded-xl p-3 ${c.shadow} hover:shadow-md transition ${c.cardHover} flex flex-col justify-between`}>
                    <div className={`aspect-square ${c.bg} rounded-lg flex items-center justify-center text-gray-400 text-2xl mb-2 border ${c.border}`}><FaDatabase /></div>
                    <div>
                      <div className="font-bold text-gray-800 text-xs truncate" title={item.name}>{item.name}</div>
                      <div className="text-[10px] text-gray-400">{item.folder} • {item.size}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ===== SEO ===== */}
          {activeMenu === "seo" && (
            <div className="space-y-6">
              <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2"><FaGlobe className="text-orange-500" /> Paramètres SEO & Indexation</h1>
              <p className="text-sm text-gray-500">Pages réellement publiées et indexées. Les titres correspondent aux pages du site.</p>
              <div className={`${c.card} border ${c.border} rounded-2xl overflow-hidden ${c.shadow}`}>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs sm:text-sm">
                  <thead>
                    <tr className={`${c.tableHead} border-b ${c.border} text-xs uppercase tracking-wider`}>
                      <th className="py-3 px-4">Page</th><th className="py-3 px-4">URL</th>
                      <th className="py-3 px-4">Indexation</th>
                    </tr>
                  </thead>
                  <tbody className={`divide-y ${c.border}`}>
                    {[
                      ["Accueil", "/"],
                      ["À propos", "/a-propos"],
                      ["Services", "/services"],
                      ["Réalisations", "/realisations"],
                      ["Secteurs", "/secteurs"],
                      ["Contact", "/contact"],
                      ["Devis", "/devis"],
                      ["Carrières", "/carrieres"],
                      ["Offres", "/offres"],
                      ["Galerie", "/galerie"],
                    ].map(([name, path]) => (
                      <tr key={path} className={c.tableRow + " transition"}>
                        <td className="py-3.5 px-4 font-bold text-gray-800">{name}</td>
                        <td className="py-3.5 px-4 text-xs font-mono text-orange-600">
                          <a href={path} target="_blank" rel="noreferrer">{path}</a>
                        </td>
                        <td className="py-3.5 px-4 text-xs font-semibold text-emerald-600">index, follow</td>
                      </tr>
                    ))}
                  </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ===== LOGS DE SÉCURITÉ ===== */}
          {activeMenu === "logs" && currentRole !== "administrateur" && (
            <div className={`${c.card} border ${c.border} rounded-2xl p-8 text-center text-gray-600`}>
              Seuls les administrateurs peuvent consulter le journal de sécurité.
            </div>
          )}

          {activeMenu === "logs" && currentRole === "administrateur" && (() => {
            const journalPeople = Array.from(securityEntries.reduce((groups: Map<string, any>, entry: any) => {
              const key = entry.email || entry.user;
              const current = groups.get(key) || { ...entry, count: 0 };
              current.count += 1;
              if (!groups.has(key)) groups.set(key, current);
              return groups;
            }, new Map<string, any>()).values());
            const visiblePeople = journalPeopleExpanded ? journalPeople : journalPeople.slice(0, 3);
            const recentActivities = securityEntries.slice(0, 8);

            return (
            <div className="space-y-6">
              <div className="flex items-center justify-between gap-3">
                <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2"><FaShieldAlt className="text-orange-500" /> Journal de sécurité</h1>
                <button onClick={loadSecurityLogs} className={`px-3 py-1.5 rounded-lg text-xs ${c.btnSecondary}`}>Actualiser</button>
              </div>
              <div className={`${c.card} border ${c.border} rounded-2xl overflow-hidden ${c.shadow}`}>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs sm:text-sm">
                  <thead>
                    <tr className={`${c.tableHead} border-b ${c.border} text-xs uppercase tracking-wider`}>
                      <th className="py-3 px-4">Personne</th>
                      <th className="py-3 px-4">Rôle</th>
                      <th className="py-3 px-4">Dernière action</th>
                      <th className="py-3 px-4">Actions</th>
                      <th className="py-3 px-4"></th>
                    </tr>
                  </thead>
                  <tbody className={`divide-y ${c.border}`}>
                    {visiblePeople.map((person: any) => (
                      <tr key={person.email || person.user} className={c.tableRow + " transition text-xs"}>
                        <td className="py-3 px-4">
                          <div className="font-semibold text-gray-800">{person.user}</div>
                          <div className="font-mono text-gray-400">{person.email}</div>
                        </td>
                        <td className="py-3 px-4 capitalize text-orange-600">{person.role}</td>
                        <td className="py-3 px-4 text-gray-700">{person.action}</td>
                        <td className="py-3 px-4 text-gray-500">{person.count}</td>
                        <td className="py-3 px-4">
                          <button onClick={() => setJournalPerson(person.email || person.user)} className="text-orange-600 font-semibold inline-flex items-center gap-1">
                            <FaInfoCircle /> Info
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  </table>
                </div>
                {journalPeople.length > 3 && (
                  <div className="flex justify-center border-t border-gray-100 py-2">
                    <button
                      onClick={() => setJournalPeopleExpanded((open) => !open)}
                      className="inline-flex items-center gap-2 px-4 py-1.5 text-sm font-semibold text-orange-600 hover:bg-orange-50 rounded-lg"
                      aria-label={journalPeopleExpanded ? "Réduire aux 3 plus récents" : "Voir plus de personnes"}
                    >
                      {journalPeopleExpanded ? <FaChevronUp /> : <FaChevronDown />}
                      {journalPeopleExpanded ? "Réduire" : "Voir plus"}
                    </button>
                  </div>
                )}
              </div>

              <div className={`${c.card} border ${c.border} rounded-2xl p-5 ${c.shadow}`}>
                <h2 className="font-bold text-gray-900 mb-4">Activités récentes</h2>
                <div className="space-y-2">
                  {recentActivities.length === 0 && <p className="text-sm text-gray-500">Aucune activité pour le moment.</p>}
                  {recentActivities.map((entry) => (
                    <div key={entry.id} className={`p-3 rounded-xl border ${c.border} ${c.bg} text-sm`}>
                      <div className="flex items-center justify-between gap-3">
                        <span className="font-semibold text-gray-800">{entry.user}</span>
                        <span className="text-xs text-gray-400 font-mono">{entry.timestamp}</span>
                      </div>
                      <div className="text-gray-700 mt-1">{entry.action}</div>
                      <div className="text-xs text-gray-500 mt-1">Section : {entry.module}</div>
                    </div>
                  ))}
                </div>
              </div>

              {journalPerson && (
                <div className={`${c.card} border ${c.border} rounded-2xl p-5 ${c.shadow} space-y-4`}>
                  <div className="flex items-center justify-between">
                    <h2 className="font-bold text-gray-900">Parcours de {journalPerson}</h2>
                    <button onClick={() => setJournalPerson(null)} className={`px-3 py-1 rounded-lg text-xs ${c.btnSecondary}`}>Fermer</button>
                  </div>
                  <div className="space-y-2">
                    {securityEntries.filter((entry) => (entry.email || entry.user) === journalPerson).map((entry) => (
                      <div key={entry.id} className={`p-3 rounded-xl border ${c.border} ${c.bg} text-sm`}>
                        <div className="flex items-center justify-between gap-3">
                          <span className="font-semibold text-gray-800">{entry.action}</span>
                          <span className="text-xs text-gray-400 font-mono">{entry.timestamp}</span>
                        </div>
                        <div className="text-xs text-gray-500 mt-1">Section : {entry.module} · IP {entry.ip}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
            );
          })()}

        </main>
      </div>

      {/* ===================== MODALS ===================== */}
      {isModalOpen && selectedItem && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className={`${c.card} border ${c.border} rounded-2xl max-w-2xl w-full p-6 shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto`}>

            {/* Modal Header */}
            <div className={`flex items-center justify-between pb-3 border-b ${c.border}`}>
              <h2 className="text-base font-bold text-gray-900 flex items-center gap-2">
                {modalType === "view_quote" && `📋 Fiche Devis [${selectedItem.reference}]`}
                {modalType === "view_service_request" && `🔧 Demande de Service`}
                {modalType === "view_message" && `✉ Message de Contact [${selectedItem.reference}]`}
                {modalType === "view_application" && `🎓 Dossier Candidature [${selectedItem.reference}]`}
                {modalType === "upload_photo" && `📷 Photo de la réalisation — ${selectedItem.title}`}
                {modalType.startsWith("edit_") && `✏ Édition`}
                {modalType.startsWith("add_") && `➕ Création`}
              </h2>
              <button onClick={() => { setIsModalOpen(false); setUploadPreview(null); setUploadFile(null); }}
                className={`p-2 rounded-lg ${c.btnSecondary} text-gray-600 transition`}>
                <FaTimes />
              </button>
            </div>

            {/* MODAL: Upload Photo Réalisation */}
            {modalType === "upload_photo" && (
              <div className="space-y-5">
                <p className="text-sm text-gray-500">Uploadez une photo pour illustrer ce projet. Elle sera sauvegardée dans Supabase Storage et l'URL enregistrée en base de données.</p>

                {/* Current image */}
                {(selectedItem as any).imageUrl && !uploadPreview && (
                  <div className="space-y-2">
                    <p className="text-xs font-semibold text-gray-600 uppercase tracking-wider">Photo actuelle :</p>
                    <img src={(selectedItem as any).imageUrl} alt="Actuelle" className="w-full h-48 object-cover rounded-xl border border-gray-200" />
                  </div>
                )}

                {/* Upload Preview */}
                {uploadPreview && (
                  <div className="space-y-2">
                    <p className="text-xs font-semibold text-gray-600 uppercase tracking-wider">Aperçu de la nouvelle photo :</p>
                    <img src={uploadPreview} alt="Aperçu" className="w-full h-48 object-cover rounded-xl border-2 border-orange-300 shadow" />
                  </div>
                )}

                {/* Drop Zone */}
                <div
                  onClick={() => fileInputRef.current?.click()}
                  className={`border-2 border-dashed rounded-2xl p-8 text-center cursor-pointer transition ${
                    uploadPreview ? "border-orange-300 bg-orange-50" : "border-gray-300 bg-gray-50 hover:border-orange-400 hover:bg-orange-50"
                  }`}
                >
                  <FaCloudUploadAlt className="text-4xl text-gray-400 mx-auto mb-3" />
                  <p className="text-sm font-semibold text-gray-700">
                    {uploadPreview ? "Cliquer pour changer la photo" : "Cliquer pour sélectionner une photo"}
                  </p>
                  <p className="text-xs text-gray-400 mt-1">Formats : JPG, PNG, WebP • Taille max : 10 MB</p>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleImageSelect}
                  />
                </div>

                {uploadFile && (
                  <div className={`flex items-center gap-3 p-3 ${c.bg} border ${c.border} rounded-xl`}>
                    <FaImage className="text-orange-500 text-lg" />
                    <div>
                      <div className="text-xs font-semibold text-gray-800">{uploadFile.name}</div>
                      <div className="text-[11px] text-gray-400">{(uploadFile.size / 1024).toFixed(1)} KB • {uploadFile.type}</div>
                    </div>
                  </div>
                )}

                <div className={`flex justify-end gap-3 pt-3 border-t ${c.border}`}>
                  <button onClick={() => { setIsModalOpen(false); setUploadPreview(null); setUploadFile(null); }}
                    className={`px-4 py-2 rounded-xl ${c.btnSecondary} text-gray-600 text-sm`}>Annuler</button>
                  <button
                    onClick={() => handleImageUpload(selectedItem.id)}
                    disabled={!uploadFile || uploadingImage}
                    className={`px-5 py-2 rounded-xl text-sm font-bold flex items-center gap-2 transition ${
                      uploadFile && !uploadingImage ? c.btnPrimary : "bg-gray-200 text-gray-400 cursor-not-allowed"
                    }`}
                  >
                    {uploadingImage ? (
                      <><FaSync className="animate-spin" /> Envoi en cours...</>
                    ) : (
                      <><FaCloudUploadAlt /> Uploader & Sauvegarder</>
                    )}
                  </button>
                </div>
              </div>
            )}

            {/* MODAL: Fiche Devis */}
            {modalType === "view_quote" && (
              <div className="space-y-4 text-xs">
                <div className={`grid grid-cols-2 gap-4 ${c.bg} p-4 rounded-xl border ${c.border}`}>
                  <div>
                    <span className="text-gray-400 uppercase font-semibold text-[10px]">1. Entreprise & Demandeur</span>
                    <div className="font-bold text-gray-900 text-sm mt-1">{selectedItem.companyName}</div>
                    <div className="text-gray-500">{selectedItem.activityField} • {selectedItem.city}</div>
                    <div className="text-gray-500">{selectedItem.email} • {selectedItem.phone}</div>
                  </div>
                  <div>
                    <span className="text-gray-400 uppercase font-semibold text-[10px]">2. Responsable de projet</span>
                    <div className="font-bold text-gray-900 text-sm mt-1">{selectedItem.contactPersonName}</div>
                    <div className="text-gray-500">Livraison : <span className="text-orange-600">{selectedItem.deliveryDate || "Non spécifié"}</span></div>
                    <div className="text-gray-500">Budget : <span className="text-amber-600 font-bold">{selectedItem.budget}</span></div>
                  </div>
                </div>
                
                {/* Section Services Demandés */}
                {selectedItem.desiredServices && selectedItem.desiredServices.length > 0 && (
                  <div className={`${c.bg} p-4 rounded-xl border ${c.border} space-y-2`}>
                    <span className="text-gray-400 uppercase font-semibold text-[10px]">Services demandés ({selectedItem.desiredServices.length})</span>
                    <div className="flex flex-wrap gap-2 mt-2">
                      {selectedItem.desiredServices.map((serviceId: string, idx: number) => {
                        const serviceNames: { [key: string]: string } = {
                          '1': 'Conception de systèmes informatiques',
                          '2': 'Développement Web',
                          '3': 'Développement Mobile',
                          '4': 'Logiciels Desktop',
                          '5': 'Design Graphique',
                          '6': 'Réseaux Informatiques',
                          '7': 'Cybersécurité',
                          '8': 'Maintenance Informatique',
                          '9': 'Fourniture de matériels',
                          '10': 'Conseil IT'
                        };
                        return (
                          <span key={idx} className="inline-flex items-center px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200">
                            {serviceNames[serviceId] || `Service ${serviceId}`}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className={`${c.bg} p-4 rounded-xl border ${c.border} space-y-2`}>
                  <span className="text-gray-400 uppercase font-semibold text-[10px]">3. Description & Cahier des charges</span>
                  <p className="text-gray-700 leading-relaxed">{selectedItem.description}</p>
                  {selectedItem.keyFeatures && <div><span className="text-gray-500 font-semibold">Fonctionnalités phares :</span><p className="text-gray-700 mt-0.5">{selectedItem.keyFeatures}</p></div>}
                  {selectedItem.expectedResult && <div><span className="text-gray-500 font-semibold">Résultat attendu :</span><p className="text-gray-700 mt-0.5">{selectedItem.expectedResult}</p></div>}
                </div>
                <div className="flex items-center justify-between pt-2">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-gray-700">Modifier le statut :</span>
                    <select value={selectedItem.status} onChange={e => { AdminStore.updateQuoteStatus(selectedItem.id, e.target.value as QuoteStatus); setSelectedItem({ ...selectedItem, status: e.target.value }); showToast(`Statut mis à jour : ${e.target.value}`); }}
                      className={`${c.select} text-xs rounded-lg px-3 py-1.5`}>
                      <option>Nouveau</option><option>En cours</option><option>Traité</option><option>Sans suite</option>
                    </select>
                  </div>
                  <div className="flex items-center gap-2">
                    <button onClick={() => downloadItemAsPDF(selectedItem, 'devis')}
                      className={`px-4 py-2 rounded-xl text-sm font-bold flex items-center gap-2 ${c.btnSecondary} text-orange-600`}>
                      <FaDownload /> Télécharger PDF
                    </button>
                    <button onClick={() => { setIsModalOpen(false); showToast("Fiche enregistrée"); }}
                      className={`px-4 py-2 rounded-xl text-sm font-bold ${c.btnPrimary}`}>Fermer</button>
                  </div>
                </div>
              </div>
            )}

            {/* MODAL: Demande de Service */}
            {modalType === "view_service_request" && (
              <div className="space-y-4 text-xs">
                <div className={`grid grid-cols-2 gap-4 ${c.bg} p-4 rounded-xl border ${c.border}`}>
                  <div>
                    <span className="text-gray-400 uppercase font-semibold text-[10px]">Informations Contact</span>
                    <div className="font-bold text-gray-900 text-sm mt-1">{selectedItem.name}</div>
                    <div className="text-gray-500 mt-1">
                      <div>📧 {selectedItem.email}</div>
                      <div>📞 {selectedItem.phone}</div>
                    </div>
                  </div>
                  <div>
                    <span className="text-gray-400 uppercase font-semibold text-[10px]">Service Demandé</span>
                    <div className="mt-2">
                      <span className="inline-flex items-center px-3 py-1.5 rounded-lg text-sm font-semibold bg-blue-50 text-blue-700 border border-blue-200">
                        {selectedItem.service || "Service non spécifié"}
                      </span>
                    </div>
                    <div className="text-gray-400 text-xs mt-2">
                      Reçu le : {selectedItem.createdAt || new Date().toLocaleDateString()}
                    </div>
                  </div>
                </div>

                {selectedItem.message && (
                  <div className={`${c.bg} p-4 rounded-xl border ${c.border} space-y-2`}>
                    <span className="text-gray-400 uppercase font-semibold text-[10px]">Message / Description du besoin</span>
                    <p className="text-gray-700 leading-relaxed whitespace-pre-wrap">{selectedItem.message}</p>
                  </div>
                )}

                <div className={`${c.accentBg} border-2 border-dashed ${c.accentBorder} p-4 rounded-xl`}>
                  <div className="flex items-start gap-3">
                    <FaInfoCircle className="text-orange-500 flex-shrink-0 mt-0.5" />
                    <div className="text-xs text-gray-600">
                      <p className="font-semibold text-gray-900 mb-1">💡 Recommandations</p>
                      <ul className="space-y-1 text-gray-600">
                        <li>• Contactez le client sous 24h pour confirmer la réception</li>
                        <li>• Proposez un échange téléphonique pour préciser les besoins</li>
                        <li>• Si pertinent, envoyez un lien vers le formulaire de devis complet</li>
                      </ul>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 gap-3">
                  <div className="flex items-center gap-2 flex-1">
                    <span className="font-semibold text-gray-700 text-xs">Statut :</span>
                    <select 
                      value={selectedItem.status || "Nouveau"} 
                      onChange={e => { 
                        const updated = serviceRequests.map(sr => 
                          sr.id === selectedItem.id ? { ...sr, status: e.target.value } : sr
                        );
                        setServiceRequests(updated);
                        setSelectedItem({ ...selectedItem, status: e.target.value }); 
                        showToast(`Statut mis à jour : ${e.target.value}`); 
                      }}
                      className={`${c.select} text-xs rounded-lg px-3 py-1.5`}
                    >
                      <option>Nouveau</option>
                      <option>En cours</option>
                      <option>Traité</option>
                      <option>Sans suite</option>
                    </select>
                  </div>
                  <div className="flex gap-2">
                    <button 
                      onClick={() => downloadItemAsPDF(selectedItem, 'service')}
                      className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 ${c.btnSecondary} text-orange-600`}
                    >
                      <FaDownload /> Télécharger PDF
                    </button>
                    <a 
                      href={`mailto:${selectedItem.email}?subject=RE: Demande de service - ${selectedItem.service}`}
                      className={`px-4 py-2 rounded-xl text-xs font-semibold ${c.btnSecondary} flex items-center gap-2`}
                    >
                      <FaReply /> Répondre par email
                    </a>
                    <button 
                      onClick={() => { setIsModalOpen(false); showToast("Demande enregistrée"); }}
                      className={`px-4 py-2 rounded-xl text-sm font-bold ${c.btnPrimary}`}
                    >
                      Fermer
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* MODAL: Message */}
            {modalType === "view_message" && (
              <div className="space-y-4 text-xs">
                <div className={`${c.bg} p-4 rounded-xl border ${c.border}`}>
                  <div className="flex justify-between items-start mb-2">
                    <div>
                      <div className="font-bold text-gray-900 text-sm">{selectedItem.name}</div>
                      <div className="text-gray-500">{selectedItem.email} • {selectedItem.phone || "Pas de téléphone"}</div>
                    </div>
                    <span className="text-gray-400">{selectedItem.createdAt}</span>
                  </div>
                  <div className="text-orange-600 font-semibold mt-2">Objet : {selectedItem.subject}</div>
                </div>
                <div className={`${c.bg} p-4 rounded-xl border ${c.border}`}>
                  <span className="text-gray-400 uppercase font-semibold text-[10px]">Contenu du message :</span>
                  <p className="text-gray-700 mt-2 leading-relaxed whitespace-pre-wrap">{selectedItem.message}</p>
                </div>
                <div className="space-y-2">
                  <label className="text-gray-700 font-semibold">Réponse directe par email :</label>
                  <textarea 
                    rows={3} 
                    value={emailReply}
                    onChange={(e) => setEmailReply(e.target.value)}
                    placeholder="Saisissez votre réponse pour le client..."
                    className={`w-full p-3 rounded-xl ${c.input} text-xs`}
                  />
                </div>
                <div className="flex justify-between items-center pt-2 gap-2">
                  <button onClick={() => downloadItemAsPDF(selectedItem, 'message')}
                    className={`px-4 py-2 rounded-xl text-sm font-semibold flex items-center gap-2 ${c.btnSecondary} text-orange-600`}>
                    <FaDownload /> Télécharger PDF
                  </button>
                  <div className="flex gap-2">
                    <button 
                      onClick={() => handleSendEmailReply(selectedItem.id, selectedItem.email, selectedItem.name, selectedItem.subject, emailReply)}
                      className={`px-4 py-2 rounded-xl font-bold flex items-center gap-2 text-sm ${c.btnPrimary}`}>
                      <FaReply /> Envoyer la réponse
                    </button>
                    <button onClick={() => setIsModalOpen(false)} className={`px-4 py-2 rounded-xl ${c.btnSecondary} text-gray-600 text-sm`}>Fermer</button>
                  </div>
                </div>
              </div>
            )}

            {/* MODAL: Candidature */}
            {modalType === "view_application" && (
              <div className="space-y-4 text-xs">
                <div className={`${c.bg} p-4 rounded-xl border ${c.border} space-y-2`}>
                  <div className="font-bold text-gray-900 text-base">{selectedItem.fullName}</div>
                  <div className="text-orange-600 font-semibold">{selectedItem.position} ({selectedItem.type})</div>
                  <div className="text-gray-500">{selectedItem.email} • {selectedItem.phone}</div>
                  <div className="text-gray-700 pt-2 font-medium">Formation : {selectedItem.education}</div>
                  {selectedItem.experience && <div className="text-gray-500">Expérience : {selectedItem.experience}</div>}
                </div>
                {selectedItem.coverLetter && (
                  <div className={`${c.bg} p-4 rounded-xl border ${c.border}`}>
                    <span className="text-gray-400 uppercase font-semibold text-[10px]">Lettre de motivation :</span>
                    <p className="text-gray-700 mt-1 leading-relaxed">{selectedItem.coverLetter}</p>
                  </div>
                )}
                <div className={`${c.bg} p-4 rounded-xl border ${c.border} flex items-center justify-between`}>
                  <div className="flex items-center gap-3">
                    <span className="text-xl">📄</span>
                    <div>
                      <div className="font-bold text-gray-800">{selectedItem.cvFileName}</div>
                      <div className="text-[10px] text-gray-400">Document PDF stocké sur Supabase</div>
                    </div>
                  </div>
                  {selectedItem.cvFilePath && (
                    <a 
                      href={selectedItem.cvFilePath} 
                      download={selectedItem.cvFileName}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`px-3 py-1.5 rounded-lg text-sm font-bold flex items-center gap-1.5 ${c.btnPrimary}`}
                    >
                      <FaDownload /> Télécharger CV
                    </a>
                  )}
                </div>
                <div className="flex justify-between items-center pt-2 gap-2">
                  <button onClick={() => downloadItemAsPDF(selectedItem, 'candidature')}
                    className={`px-4 py-2 rounded-xl text-sm font-semibold flex items-center gap-2 ${c.btnSecondary} text-orange-600`}>
                    <FaDownload /> Télécharger PDF
                  </button>
                  <button onClick={() => setIsModalOpen(false)} className={`px-4 py-2 rounded-xl ${c.btnSecondary} text-gray-600 text-sm`}>Fermer</button>
                </div>
              </div>
            )}

            {/* MODAL: Ajouter/Éditer Partenaire */}
            {(modalType === "add_partner" || modalType === "edit_partner") && (
              <div className="space-y-5">
                <div className="space-y-4 text-xs">
                  {/* Nom du partenaire */}
                  <div className="space-y-2">
                    <label className="text-gray-700 font-semibold text-sm">Nom du partenaire *</label>
                    <input
                      type="text"
                      defaultValue={selectedItem.name || ""}
                      onChange={(e) => setSelectedItem({ ...selectedItem, name: e.target.value })}
                      placeholder="Ex: Microsoft, AWS, Google Cloud..."
                      className={`w-full p-3 rounded-xl ${c.input} text-sm`}
                    />
                  </div>

                  {/* Upload Logo */}
                  <div className="space-y-2">
                    <label className="text-gray-700 font-semibold text-sm">Logo du partenaire *</label>
                    
                    {/* Prévisualisation actuelle */}
                    {(selectedItem.logo && !uploadPreview) && (
                      <div className="space-y-2">
                        <p className="text-xs text-gray-500">Logo actuel :</p>
                        <div className="w-32 h-32 bg-gray-50 rounded-xl border-2 border-gray-200 flex items-center justify-center p-4">
                          {selectedItem.logo.startsWith('data:') || selectedItem.logo.startsWith('http') || selectedItem.logo.startsWith('/') ? (
                            <img
                              src={selectedItem.logo}
                              alt={selectedItem.name || "Logo"}
                              className="w-full h-full object-contain"
                            />
                          ) : (
                            <span className="text-3xl font-bold text-primary">{selectedItem.logo}</span>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Prévisualisation nouveau logo */}
                    {uploadPreview && (
                      <div className="space-y-2">
                        <p className="text-xs font-semibold text-orange-600">Nouveau logo (aperçu) :</p>
                        <div className="w-32 h-32 bg-white rounded-xl border-2 border-orange-300 shadow-md flex items-center justify-center p-4">
                          <img
                            src={uploadPreview}
                            alt="Aperçu"
                            className="w-full h-full object-contain"
                          />
                        </div>
                      </div>
                    )}

                    {/* Champ fichier (hors de la zone cliquable pour éviter tout conflit d'événement) */}
                    <input
                      ref={partnerLogoInputRef}
                      id="partner-logo-input"
                      type="file"
                      accept="image/png,image/jpeg,image/jpg,image/svg+xml,image/webp"
                      className="hidden"
                      onClick={(e) => e.stopPropagation()}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        // Réinitialise pour permettre de re-sélectionner le même fichier
                        e.target.value = "";
                        if (!file) return;

                        const allowedTypes = ['image/png', 'image/jpeg', 'image/jpg', 'image/svg+xml', 'image/webp'];
                        if (!allowedTypes.includes(file.type)) {
                          showToast("Format non supporté. Utilisez PNG, JPG, SVG ou WebP", "error");
                          return;
                        }
                        if (file.size > 5 * 1024 * 1024) {
                          showToast("Fichier trop volumineux. Taille maximale : 5 MB", "error");
                          return;
                        }

                        setUploadFile(file);
                        const reader = new FileReader();
                        reader.onloadend = () => {
                          const base64 = reader.result as string;
                          setUploadPreview(base64);
                          setSelectedItem((prev: any) => ({ ...prev, logo: base64, name: prev.name }));
                        };
                        reader.readAsDataURL(file);
                      }}
                    />

                    {/* Zone de dépôt / sélection */}
                    <div
                      onClick={() => partnerLogoInputRef.current?.click()}
                      className={`border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition ${
                        uploadPreview ? "border-orange-300 bg-orange-50" : "border-gray-300 bg-gray-50 hover:border-orange-400 hover:bg-orange-50"
                      }`}
                    >
                      <FaCloudUploadAlt className="text-3xl text-gray-400 mx-auto mb-2" />
                      <p className="text-sm font-semibold text-gray-700">
                        {uploadPreview ? "Cliquer pour changer le logo" : "Cliquer pour sélectionner un logo"}
                      </p>
                      <p className="text-xs text-gray-400 mt-1">PNG, JPG, SVG • Max 5 MB • Recommandé: 512x512px</p>
                    </div>

                    {uploadFile && (
                      <div className={`flex items-center gap-3 p-3 ${c.bg} border ${c.border} rounded-xl`}>
                        <FaImage className="text-orange-500 text-lg" />
                        <div className="flex-1">
                          <div className="text-xs font-semibold text-gray-800">{uploadFile.name}</div>
                          <div className="text-[11px] text-gray-400">{(uploadFile.size / 1024).toFixed(1)} KB</div>
                        </div>
                        <button
                          onClick={() => {
                            setUploadFile(null);
                            setUploadPreview(null);
                            // En édition, on conserve le logo existant ; sinon on repart d'un champ vide
                            setSelectedItem((prev: any) => ({
                              ...prev,
                              logo: modalType === "edit_partner" ? (prev.logo?.startsWith('data:') ? "" : prev.logo) : ""
                            }));
                          }}
                          className="text-red-500 hover:text-red-700"
                        >
                          <FaTimes />
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Ordre d'affichage */}
                  <div className="space-y-2">
                    <label className="text-gray-700 font-semibold text-sm">Ordre d'affichage</label>
                    <input
                      type="number"
                      min="1"
                      defaultValue={selectedItem.order || partners.length + 1}
                      onChange={(e) => setSelectedItem({ ...selectedItem, order: parseInt(e.target.value) || 1 })}
                      className={`w-full p-3 rounded-xl ${c.input} text-sm`}
                    />
                    <p className="text-xs text-gray-400">Les partenaires sont affichés par ordre croissant sur le site</p>
                  </div>

                  {/* Site web (optionnel) */}
                  <div className="space-y-2">
                    <label className="text-gray-700 font-semibold text-sm">Site web (optionnel)</label>
                    <input
                      type="url"
                      defaultValue={selectedItem.website || ""}
                      onChange={(e) => setSelectedItem({ ...selectedItem, website: e.target.value })}
                      placeholder="https://www.exemple.com"
                      className={`w-full p-3 rounded-xl ${c.input} text-sm`}
                    />
                  </div>

                  {/* Statut de publication */}
                  <div className="flex items-center gap-3 p-4 bg-gray-50 rounded-xl border border-gray-200">
                    <input
                      type="checkbox"
                      id="partner-published"
                      checked={selectedItem.isPublished !== false}
                      onChange={(e) => setSelectedItem({ ...selectedItem, isPublished: e.target.checked })}
                      className="w-4 h-4 text-orange-600 rounded"
                    />
                    <label htmlFor="partner-published" className="text-sm font-semibold text-gray-700 cursor-pointer">
                      Publier ce partenaire sur le site
                    </label>
                  </div>
                </div>

                {/* Boutons d'action */}
                <div className={`flex justify-end gap-3 pt-4 border-t ${c.border}`}>
                  <button
                    onClick={() => {
                      setIsModalOpen(false);
                      setUploadPreview(null);
                      setUploadFile(null);
                    }}
                    className={`px-4 py-2 rounded-xl ${c.btnSecondary} text-gray-600 text-sm font-semibold`}
                  >
                    Annuler
                  </button>
                  <button
                    onClick={async () => {
                      // Validation
                      if (!selectedItem.name || selectedItem.name.trim() === "") {
                        showToast("Le nom du partenaire est obligatoire", "error");
                        return;
                      }
                      if (!selectedItem.logo || selectedItem.logo.trim() === "") {
                        showToast("Le logo du partenaire est obligatoire", "error");
                        return;
                      }

                      // Sauvegarde vers Supabase
                      try {
                        setUploadingImage(true);
                        let finalLogoUrl = selectedItem.logo;

                        // Si on a un nouveau fichier à uploader
                        if (uploadFile) {
                          const formData = new FormData();
                          formData.append('file', uploadFile);

                          const uploadResponse = await fetch('/api/partners/upload', {
                            method: 'POST',
                            body: formData
                          });

                          if (!uploadResponse.ok) {
                            const errorData = await uploadResponse.json();
                            throw new Error(errorData.error || 'Erreur lors de l\'upload');
                          }

                          const uploadData = await uploadResponse.json();
                          finalLogoUrl = uploadData.logo_url;
                        }

                        if (modalType === "add_partner") {
                          const response = await fetch('/api/partners', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({
                              name: selectedItem.name,
                              logo_url: finalLogoUrl,
                              website: selectedItem.website || "",
                              is_published: selectedItem.isPublished !== false,
                              display_order: selectedItem.order || partners.length + 1
                            })
                          });
                          
                          if (!response.ok) {
                            const errorData = await response.json();
                            throw new Error(errorData.error || 'Erreur API');
                          }
                          await refreshData();
                          showToast(`Partenaire "${selectedItem.name}" ajouté avec succès`);
                        } else {
                          const response = await fetch(`/api/partners/${selectedItem.id}`, {
                            method: 'PUT',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({
                              name: selectedItem.name,
                              logo_url: finalLogoUrl,
                              website: selectedItem.website,
                              is_published: selectedItem.isPublished,
                              display_order: selectedItem.order
                            })
                          });
                          
                          if (!response.ok) {
                            const errorData = await response.json();
                            throw new Error(errorData.error || 'Erreur API');
                          }
                          await refreshData();
                          showToast(`Partenaire "${selectedItem.name}" mis à jour`);
                        }
                      } catch (error: any) {
                        console.error('Erreur sauvegarde partenaire:', error);
                        showToast(error.message || "Erreur lors de la sauvegarde", "error");
                        return;
                      } finally {
                        setUploadingImage(false);
                      }

                      setIsModalOpen(false);
                      setUploadPreview(null);
                      setUploadFile(null);
                    }}
                    className={`px-5 py-2 rounded-xl font-bold text-sm ${c.btnPrimary} flex items-center gap-2 ${uploadingImage ? 'opacity-70 cursor-not-allowed' : ''}`}
                    disabled={uploadingImage}
                  >
                    {uploadingImage ? (
                      <>
                        <FaSync className="animate-spin" /> {modalType === "add_partner" ? "Création..." : "Enregistrement..."}
                      </>
                    ) : (
                      <>
                        <FaCheck /> {modalType === "add_partner" ? "Créer le partenaire" : "Enregistrer les modifications"}
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}

            {/* MODAL: Édition générique */}
            {(modalType.startsWith("edit_") || modalType.startsWith("add_")) && modalType !== "upload_photo" && modalType !== "add_partner" && modalType !== "edit_partner" && (
              <div className="space-y-4 text-xs">
                <div className="space-y-2">
                  <label className="text-gray-700 font-semibold">Titre / Libellé :</label>
                  <input type="text" defaultValue={selectedItem.title || selectedItem.name || ""}
                    className={`w-full p-2.5 rounded-xl ${c.input} text-sm`} />
                </div>
                <div className="space-y-2">
                  <label className="text-gray-700 font-semibold">Description / Contenu :</label>
                  <textarea rows={4} defaultValue={selectedItem.description || selectedItem.content || selectedItem.excerpt || ""}
                    className={`w-full p-2.5 rounded-xl ${c.input} text-sm`}></textarea>
                </div>
                <div className={`flex justify-end gap-3 pt-3 border-t ${c.border}`}>
                  <button onClick={() => setIsModalOpen(false)} className={`px-4 py-2 rounded-xl ${c.btnSecondary} text-gray-600 text-sm`}>Annuler</button>
                  <button onClick={() => { setIsModalOpen(false); showToast("Enregistrement effectué avec succès"); }}
                    className={`px-4 py-2 rounded-xl font-bold text-sm ${c.btnPrimary}`}>Enregistrer</button>
                </div>
              </div>
            )}

          </div>
        </div>
      )}
    </div>
  );
}

