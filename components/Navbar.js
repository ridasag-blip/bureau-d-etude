"use client";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabaseClient";
import { ROLE_LABELS } from "@/lib/constants";
import RechercheGlobale from "@/components/RechercheGlobale";
import Icon from "@/components/ui/Icon";
import Avatar from "@/components/ui/Avatar";
import { useTempsReel, EVT_DOSSIERS } from "@/lib/useTempsReel";
import HorlogeDigitale from "@/components/HorlogeDigitale";
import { changerPhoto, retirerPhoto } from "@/lib/avatars";
import AstuceDuJour from "@/components/AstuceDuJour";
import { viderCacheAppData } from "@/lib/useAppData";

const LINKS = [
  { href: "/saisie", label: "Saisie", icone: "pencil", roles: ["admin", "qualite", "lecteur"] },
  { href: "/mes-dossiers", label: "Mes dossiers", icone: "folder", roles: ["ingenieur"] },
  { href: "/qualite", label: "Qualité", icone: "shield", roles: ["admin", "qualite", "lecteur"] },
  { href: "/dashboard", label: "Dashboard", icone: "dashboard", roles: ["admin", "qualite", "lecteur"] },
  { href: "/export", label: "Export", icone: "download", roles: ["admin", "lecteur"], superviseur: true },
  { href: "/facturation", label: "Facturation", icone: "receipt", roles: ["admin", "lecteur"], superviseur: true },
  { href: "/erreurs", label: "Erreurs", icone: "alert", roles: ["admin", "qualite", "ingenieur", "lecteur"] },
  { href: "/messagerie", label: "Messagerie", icone: "message", roles: ["admin", "qualite", "ingenieur", "lecteur"] },
  { href: "/parametres", label: "Paramètres", icone: "settings", roles: ["admin", "qualite"] },
];

// `masquerHorloge` est conservé pour compatibilité (l'horloge est désormais toujours compacte).
// eslint-disable-next-line no-unused-vars
export default function Navbar({ role, nom, onChangerPersonne, masquerHorloge }) {
  const pathname = usePathname();
  const router = useRouter();
  const [enAttente, setEnAttente] = useState(null);
  const [fonction, setFonction] = useState(null); // null = pas encore lu ; "" = admin principal
  const [traiteDossiers, setTraiteDossiers] = useState(false); // compte Qualité qui traite aussi des dossiers
  const [nonLus, setNonLus] = useState(0);
  const [menuMobile, setMenuMobile] = useState(false);
  const [menuUtilisateur, setMenuUtilisateur] = useState(false);
  const refMenu = useRef(null);
  const refMenu2 = useRef(null);
  const [replie, setReplie] = useState(false);
  useEffect(() => {
    try {
      setReplie(localStorage.getItem("menu-replie") === "1");
    } catch {}
  }, []);
  useEffect(() => {
    document.body.classList.toggle("menu-replie", replie);
    try {
      localStorage.setItem("menu-replie", replie ? "1" : "0");
    } catch {}
  }, [replie]);
  const refPhoto = useRef(null);
  const [userId, setUserId] = useState(null);
  const [connectes, setConnectes] = useState(null); // admin : utilisateurs connectés
  const [voirConnectes, setVoirConnectes] = useState(false);
  const refConnectes = useRef(null);
  const [slot, setSlot] = useState(null); // emplacement de la barre du haut dans l'en-tête de la page
  const estStaff = ["admin", "qualite", "lecteur"].includes(role);
  const lecteur = role === "lecteur";

  // Compte « Visualisation » : la classe « lecture-seule » masque les boutons d'action dans toute l'app
  useEffect(() => {
    document.body.classList.toggle("lecture-seule", lecteur);
    return () => document.body.classList.remove("lecture-seule");
  }, [lecteur]);

  // Pastille « À contrôler » du menu Qualité : rechargée toutes les 20 s, quand une page signale
  // un changement de dossiers, et en direct (Realtime) quand un dossier change dans la base.
  const supabaseNav = useRef(null);
  if (!supabaseNav.current) supabaseNav.current = createClient();
  async function majEnAttente() {
    const { count } = await supabaseNav.current
      .from("dossiers")
      .select("*", { count: "exact", head: true })
      .eq("etat", "En attente de vérification");
    setEnAttente(count ?? null);
  }
  useEffect(() => {
    if (!estStaff) return;
    majEnAttente();
    const t = setInterval(() => document.visibilityState === "visible" && majEnAttente(), 20000);
    const surMaj = () => majEnAttente();
    window.addEventListener(EVT_DOSSIERS, surMaj);
    window.addEventListener("focus", surMaj);
    return () => {
      clearInterval(t);
      window.removeEventListener(EVT_DOSSIERS, surMaj);
      window.removeEventListener("focus", surMaj);
    };
  }, [role]);
  useTempsReel(supabaseNav.current, ["dossiers"], majEnAttente, estStaff);

  useEffect(() => {
    if (role !== "admin" && role !== "qualite") return;
    (async () => {
      const { data: u } = await supabaseNav.current.auth.getUser();
      if (!u?.user) return;
      if (role === "admin") {
        const { data, error } = await supabaseNav.current.from("profiles").select("fonction").eq("id", u.user.id).maybeSingle();
        setFonction(error ? "" : data?.fonction === "Responsable" ? "Responsable" : "");
      } else {
        const { data, error } = await supabaseNav.current.from("profiles").select("traite_dossiers").eq("id", u.user.id).maybeSingle();
        setTraiteDossiers(!error && !!data?.traite_dossiers);
      }
    })();
  }, [role]);

  // Messages non lus du tchat (rafraîchi toutes les 30 s)
  useEffect(() => {
    if (!role || role === "lecteur") return;
    const supabase = createClient();
    let fini = false;
    const maj = async () => {
      const { data, error } = await supabase.rpc("fn_chat_non_lus");
      if (!fini && !error) setNonLus((data || []).reduce((s, r) => s + Number(r.non_lus || 0), 0));
    };
    maj();
    const t = setInterval(maj, 30000);
    return () => {
      fini = true;
      clearInterval(t);
    };
  }, [role, pathname]);

  // Présence (panneau Équipe de la Messagerie) : signal toutes les minutes, « actif » si l'utilisateur
  // a bougé la souris ou tapé au clavier dans les 5 dernières minutes. L'admin superviseur n'émet rien (côté serveur).
  useEffect(() => {
    if (!role || role === "lecteur") return;
    const supabase = createClient();
    let derniereAction = Date.now();
    const bouge = () => (derniereAction = Date.now());
    const evts = ["mousemove", "keydown", "click", "touchstart"];
    evts.forEach((e) => window.addEventListener(e, bouge, { passive: true }));
    const ping = () => {
      const actif = document.visibilityState === "visible" && Date.now() - derniereAction < 5 * 60000;
      supabase.rpc("fn_presence_ping", { p_actif: actif }).then(() => {}, () => {});
    };
    ping();
    const t = setInterval(ping, 60000);
    return () => {
      clearInterval(t);
      evts.forEach((e) => window.removeEventListener(e, bouge));
    };
  }, [role]);

  // Compte connecté (pour la photo de profil)
  useEffect(() => {
    supabaseNav.current.auth.getUser().then(({ data }) => setUserId(data?.user?.id || null), () => {});
  }, []);

  // Administrateur : utilisateurs connectés (activité dans les 5 dernières minutes), rafraîchi toutes les minutes
  useEffect(() => {
    if (role !== "admin") return;
    let fini = false;
    const maj = async () => {
      const { data, error } = await supabaseNav.current.rpc("fn_connectes");
      if (!fini) setConnectes(error ? null : data || []);
    };
    maj();
    const t = setInterval(() => document.visibilityState === "visible" && maj(), 60000);
    return () => {
      fini = true;
      clearInterval(t);
    };
  }, [role]);
  useEffect(() => {
    if (!voirConnectes) return;
    const fermer = (e) => refConnectes.current && !refConnectes.current.contains(e.target) && setVoirConnectes(false);
    document.addEventListener("mousedown", fermer);
    return () => document.removeEventListener("mousedown", fermer);
  }, [voirConnectes]);

  // La barre du haut (connectés, heure, recherche, profil) se place dans l'en-tête de la page (#barre-haut)
  useEffect(() => {
    const t = setInterval(() => {
      const el = document.getElementById("barre-haut");
      setSlot((s) => (s === el ? s : el));
    }, 300);
    return () => clearInterval(t);
  }, []);

  async function choisirPhoto(e) {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f || !userId) return;
    try {
      await changerPhoto(userId, f);
    } catch (err) {
      alert("Photo non enregistrée : " + err.message);
    }
  }

  useEffect(() => {
    if (!menuUtilisateur) return;
    const fermer = (e) => ![refMenu, refMenu2].some((r) => r.current?.contains(e.target)) && setMenuUtilisateur(false);
    document.addEventListener("mousedown", fermer);
    return () => document.removeEventListener("mousedown", fermer);
  }, [menuUtilisateur]);

  useEffect(() => setMenuMobile(false), [pathname]);

  async function seDeconnecter() {
    const supabase = createClient();
    viderCacheAppData();
    await supabase.auth.signOut();
    router.push("/login");
  }

  // Export et Facturation : administrateur principal seulement (pas les Responsables)
  const liens = LINKS.filter(
    (l) => (l.roles.includes(role) || (l.href === "/mes-dossiers" && role === "qualite" && traiteDossiers)) && (!l.superviseur || fonction === "" || role === "lecteur")
  );

  function lien(l, mobile) {
    const actif = pathname?.startsWith(l.href);
    return (
      <Link
        key={l.href}
        href={l.href}
        aria-current={actif ? "page" : undefined}
        className={`relative flex items-center gap-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
          mobile ? "px-3 py-2.5" : "px-2.5 h-9"
        } ${actif ? "bg-night-light text-white font-semibold shadow-inner" : "text-white/90 hover:bg-white/15 hover:text-white"}`}
      >
        <Icon
          name={l.icone}
          size={16}
          className={`${actif ? "text-white" : "text-white/75"} ${mobile ? "" : "hidden xl:block"}`}
        />
        {l.label}
        {l.href === "/messagerie" && nonLus > 0 && (
          <span className="bg-isoRed text-white text-[10px] font-bold rounded-full px-1.5 min-w-[18px] h-[18px] inline-flex items-center justify-center" title={`${nonLus} message(s) non lu(s)`}>
            {nonLus}
          </span>
        )}
        {l.href === "/qualite" && !!enAttente && (
          <span
            className="bg-isoRed text-white text-[10px] font-bold rounded-full px-1.5 min-w-[18px] h-[18px] inline-flex items-center justify-center"
            title={`${enAttente} dossier(s) en attente de vérification`}
          >
            {enAttente}
          </span>
        )}
      </Link>
    );
  }

  function menuProfil(clair) {
    return (
          <div className="relative" ref={clair ? refMenu2 : refMenu}>
        <button
          onClick={() => setMenuUtilisateur((v) => !v)}
          className={clair ? "carte-profil" : "flex items-center gap-2 h-10 pl-1 pr-2 rounded-full hover:bg-white/15 transition-colors"}
          aria-haspopup="menu"
          aria-expanded={menuUtilisateur}
        >
          {clair ? (
            <Avatar nom={nom} taille={42} enLigne />
          ) : (
            <span className="rounded-full bg-white p-0.5 flex">
              <Avatar nom={nom} taille={30} />
            </span>
          )}
          <span className="hidden sm:flex flex-col items-start leading-tight text-left">
            <span className={`text-sm font-semibold max-w-[120px] truncate capitalize ${clair ? "carte-profil-nom" : "text-white"}`}>{nom || "—"}</span>
            <span className={`text-[11px] ${clair ? "carte-profil-role" : "text-white/80"}`}>{role === "admin" ? "Administrateur" : ROLE_LABELS[role]}</span>
          </span>
          <Icon name="chevronDown" size={clair ? 18 : 14} className={`hidden sm:block ${clair ? "carte-profil-chev" : "text-white/80"}`} />
        </button>

        {menuUtilisateur && (
          <div
            role="menu"
            className={`absolute top-full mt-2 bg-white rounded-xl border border-line shadow-pop p-1.5 animate-slide-up z-50 ${clair ? "left-0 w-60" : "right-0 w-60"}`}
          >
            <div className="px-3 py-2.5 border-b border-line mb-1 flex items-center gap-3">
              <Avatar nom={nom} taille={40} />
              <div className="min-w-0">
                <p className="text-sm font-semibold capitalize truncate">{nom || "—"}</p>
                <p className="text-xs text-ink/45">Profil {ROLE_LABELS[role]}</p>
              </div>
            </div>
            {userId && (
              <>
                <button role="menuitem" onClick={() => refPhoto.current?.click()} className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-ink/75 hover:bg-ink/5">
                  <Icon name="user" size={15} className="text-ink/45" />
                  Changer ma photo
                </button>
                <button
                  role="menuitem"
                  onClick={() => retirerPhoto(userId).catch((e) => alert(e.message))}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-ink/55 hover:bg-ink/5"
                >
                  <Icon name="x" size={15} className="text-ink/40" />
                  Retirer ma photo
                </button>
              </>
            )}
            {role === "admin" && (
              <>
                <Link
                  role="menuitem"
                  href="/parametres"
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-ink/75 hover:bg-ink/5"
                >
                  <Icon name="settings" size={15} className="text-ink/45" />
                  Paramètres
                </Link>
                <Link
                  role="menuitem"
                  href="/mes-dossiers"
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-ink/75 hover:bg-ink/5"
                >
                  <Icon name="folder" size={15} className="text-ink/45" />
                  Vue ingénieur
                </Link>
              </>
            )}
            {onChangerPersonne && (
              <button
                role="menuitem"
                onClick={() => {
                  setMenuUtilisateur(false);
                  onChangerPersonne();
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-ink/75 hover:bg-ink/5"
              >
                <Icon name="swap" size={15} className="text-ink/45" />
                Changer de personne
              </button>
            )}
            <button
              role="menuitem"
              onClick={seDeconnecter}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-isoRed hover:bg-isoRed-light"
            >
              <Icon name="logout" size={15} />
              Déconnexion
            </button>
          </div>
        )}
      </div>
    );
  }

  const accueil = role === "ingenieur" ? "/mes-dossiers" : role === "lecteur" ? "/dashboard" : "/saisie";

  // Barre du haut (ordinateur) : utilisateurs connectés (admin), heure, recherche, profil
  const barreHaut = (
    <div className="barre-haut no-print">
      {role === "admin" && connectes && (
        <div className="relative" ref={refConnectes}>
          <button className="barre-bloc" onClick={() => setVoirConnectes((v) => !v)} title="Utilisateurs connectés (activité dans les 5 dernières minutes)">
            <span className="flex">
              {connectes.slice(0, 4).map((c, i) => (
                <span key={c.id} style={{ marginLeft: i ? -10 : 0, zIndex: 9 - i }} className="relative">
                  <Avatar nom={c.nom} url={c.avatar_url} taille={30} enLigne={!!c.presence_active} />
                </span>
              ))}
              {connectes.length > 4 && <span className="barre-plus">+{connectes.length - 4}</span>}
            </span>
            <span className="text-left leading-tight">
              <b className="block text-[14.5px] whitespace-nowrap">
                <span className="text-[#22B455]">●</span> {connectes.length} connecté{connectes.length > 1 ? "s" : ""}
              </b>
              <span className="block text-[11.5px] text-ink/55 whitespace-nowrap">sur {connectes[0]?.total_comptes ?? "—"} comptes</span>
            </span>
            <Icon name="chevronDown" size={14} className="text-ink/45" />
          </button>
          {voirConnectes && (
            <div className="absolute right-0 top-full mt-2 w-72 bg-white rounded-xl border border-line shadow-pop p-2 z-50 max-h-96 overflow-y-auto animate-slide-up">
              <p className="px-2 py-1.5 text-xs font-semibold text-ink/50">Connectés en ce moment</p>
              {connectes.length === 0 && <p className="px-2 py-3 text-sm text-ink/50">Personne n'est connecté.</p>}
              {connectes.map((c) => (
                <div key={c.id} className="flex items-center gap-2.5 px-2 py-1.5 rounded-lg hover:bg-ink/5">
                  <Avatar nom={c.nom} url={c.avatar_url} taille={30} enLigne={!!c.presence_active} />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold truncate capitalize">{c.nom}</p>
                    <p className="text-[11px] text-ink/50">
                      {ROLE_LABELS[c.role] || c.role} · {c.presence_active ? "actif" : "inactif"} ·{" "}
                      {new Date(c.derniere_activite).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
      <div className="barre-bloc barre-heure">
        <Icon name="clock" size={24} className="text-[#0B2A6B]" />
        <HorlogeDigitale sansLabel />
      </div>
      {estStaff && (
        <div className="barre-recherche">
          <RechercheGlobale pleineLargeur />
        </div>
      )}
    </div>
  );

  return (
    <>
      {/* ===== Ordinateur : menu latéral ===== */}
      <aside className="menu-lateral no-print" aria-label="Menu principal">
        <div className="menu-deco" aria-hidden="true" />
        <Link href={accueil} className="menu-logo" title="Accueil">
          <img src="/logo-hillsolution-menu.png" alt="Hill Solution" className="logo-grand" />
          <img src="/logo-montagne.png" alt="Hill Solution" className="logo-petit" />
        </Link>
        <div className="menu-profil">{menuProfil(true)}</div>
        <nav className="menu-liens">
          {liens.map((l) => {
            const actif = pathname?.startsWith(l.href);
            return (
              <Link key={l.href} href={l.href} aria-current={actif ? "page" : undefined} className={actif ? "actif" : ""} title={replie ? l.label : undefined}>
                <span className="menu-ic">
                  <Icon name={l.icone} size={22} />
                </span>
                <span className="menu-txt flex-1">{l.label}</span>
                {l.href === "/messagerie" && nonLus > 0 && <em title={`${nonLus} message(s) non lu(s)`}>{nonLus}</em>}
                {l.href === "/qualite" && !!enAttente && <em title={`${enAttente} dossier(s) en attente de vérification`}>{enAttente}</em>}
              </Link>
            );
          })}
        </nav>
        <div className="menu-bas">
          <svg className="menu-vague-haut" viewBox="0 0 236 52" preserveAspectRatio="none" aria-hidden="true">
            <defs>
              <linearGradient id="mvg" x1="0" x2="1">
                <stop offset="0" stopColor="#3DBE5A" />
                <stop offset=".5" stopColor="#25A6A0" />
                <stop offset="1" stopColor="#1E63D6" />
              </linearGradient>
            </defs>
            <path d="M0 0 H236 V10 C190 34 140 40 100 34 C60 28 25 26 0 34 Z" fill="#F7F9FE" />
            <path d="M0 34 C25 26 60 28 100 34 C140 40 190 34 236 10 L236 20 C190 46 140 50 100 44 C60 38 25 36 0 44 Z" fill="url(#mvg)" />
          </svg>
          <div className="menu-astuce">
            <AstuceDuJour />
          </div>
          <svg className="menu-vague-bas" viewBox="0 0 236 130" preserveAspectRatio="none" aria-hidden="true">
            <defs>
              <linearGradient id="mvb" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#0E4FB0" />
                <stop offset="1" stopColor="#0A2F7A" />
              </linearGradient>
              <linearGradient id="mvv" x1="0" x2="1">
                <stop offset="0" stopColor="#5CCB3E" />
                <stop offset="1" stopColor="#2FA84F" />
              </linearGradient>
            </defs>
            <path d="M0 22 C40 8 90 20 140 18 C180 16 215 6 236 0 V130 H0Z" fill="url(#mvb)" />
            <path d="M0 96 C60 128 150 118 236 60 L236 70 C160 126 70 134 0 112Z" fill="url(#mvv)" />
            <path d="M0 112 C70 134 160 126 236 70 V130 H0Z" fill="#0A2F7A" />
          </svg>
          <p className="menu-slogan">
            Ensemble pour
            <br />
            une énergie durable
            <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M20 3C9 3 4 9 4 16c0 2 .5 3.5 1 4.5C7 14 11 10 16 8c-4 3-7.5 6.5-9.5 12.5 1 .3 2 .5 3.5.5C18 21 21 13 20 3z" fill="#4CC64A" />
            </svg>
          </p>
        </div>
        <button type="button" className="menu-replier" onClick={() => setReplie((v) => !v)} aria-label={replie ? "Déplier le menu" : "Replier le menu"} title={replie ? "Déplier le menu" : "Replier le menu"}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
            <path d="m11 17-5-5 5-5M18 17l-5-5 5-5" />
          </svg>
        </button>
      </aside>
      <input ref={refPhoto} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={choisirPhoto} />
      {slot ? createPortal(barreHaut, slot) : <div className="barre-haut-seule">{barreHaut}</div>}
      {lecteur && <div className="hidden lg:block bandeau-lecteur no-print">Mode visualisation : consultation seulement, aucune modification possible.</div>}

      {/* ===== Téléphone / tablette : barre du haut ===== */}
    <header className="sticky top-0 z-30 bg-night lg:hidden">
      <div className="max-w-[1800px] mx-auto px-3 sm:px-4 lg:px-5 h-16 flex items-center gap-4">
        <button
          className="btn-icon lg:hidden -ml-2 text-white hover:bg-white/15"
          onClick={() => setMenuMobile((v) => !v)}
          aria-label="Menu"
          aria-expanded={menuMobile}
        >
          <Icon name={menuMobile ? "x" : "menu"} size={20} />
        </button>

        <Link href={role === "ingenieur" ? "/mes-dossiers" : role === "lecteur" ? "/dashboard" : "/saisie"} className="shrink-0 flex items-center">
          <span className="bg-white rounded-lg px-2 py-1 flex items-center">
            <img src="/logo-hillsolution-h.png" alt="Hill Solution" className="h-9 w-auto" />
          </span>
        </Link>

        <span className="hidden lg:block w-px h-7 bg-white/30" />

        <nav className="hidden lg:flex items-center gap-0.5 flex-1 min-w-0 overflow-x-auto scrollbar-none">
          {liens.map((l) => lien(l, false))}
        </nav>

        <div className="flex-1 lg:hidden" />

        <div className="flex items-center gap-2 shrink-0">
          {estStaff && (
            <div className="hidden md:block lg:hidden xl:block">
              <RechercheGlobale />
            </div>
          )}

          {menuProfil(false)}
        </div>
      </div>

      {menuMobile && (
        <div className="lg:hidden border-t border-white/10 bg-night px-4 py-3 flex flex-col gap-1 animate-fade-in">
          {estStaff && (
            <div className="md:hidden mb-2">
              <RechercheGlobale pleineLargeur />
            </div>
          )}
          {liens.map((l) => lien(l, true))}
        </div>
      )}
      {lecteur && (
        <div className="bg-[#EEE7FB] text-[#5B3FA3] text-center text-[12.5px] font-semibold py-1.5 no-print">
          Mode visualisation : consultation seulement, aucune modification possible.
        </div>
      )}
    </header>
    </>
  );
}
