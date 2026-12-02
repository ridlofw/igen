"use client";

// Tautan navigasi adaptif (belum masuk vs sudah masuk Mode Demo), menu Studio Konten, saldo kredit, dan modal global.
// Disembunyikan di halaman kunci demo (/unlock).
import { ChevronDown, Film, Image as ImageIcon, Layers, Lightbulb, LogIn, LogOut, Menu, User, X } from "lucide-react";
import { AnimatePresence, LayoutGroup, MotionConfig, motion } from "motion/react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, type MouseEvent as ReactMouseEvent } from "react";
import { BrowserOnly } from "@/components/BrowserOnly";
import { DemoLoginModal } from "@/components/auth/DemoLoginModal";
import { CreditBadge } from "@/components/billing/CreditBadge";
import { TopUpDialog } from "@/components/billing/TopUpDialog";
import { useRupaStore } from "@/lib/store";
import { useUiStore } from "@/lib/ui-store";

type LandingSection = "langkah" | "beda";

const INFO_LINKS: readonly { href: string; label: string; section: LandingSection | null }[] = [
  { href: "/#langkah", label: "Langkah", section: "langkah" },
  { href: "/#beda", label: "Beda", section: "beda" },
  { href: "/pricing", label: "Harga", section: null },
];

const STUDIO_LINKS = [
  { href: "/studio/ideas", label: "Ide & Caption", icon: Lightbulb },
  { href: "/studio/poster", label: "Poster Studio", icon: ImageIcon },
  { href: "/studio/video", label: "Naskah Video", icon: Film },
] as const;

const NAV_EASE = [0.22, 1, 0.36, 1] as const;
const EXIT_EASE = [0.3, 0, 1, 1] as const;
const PILL_SPRING = { type: "spring", stiffness: 420, damping: 34, mass: 0.8 } as const;

function readHashSection(): LandingSection | null {
  if (typeof window === "undefined") return null;
  if (window.location.hash === "#langkah") return "langkah";
  if (window.location.hash === "#beda") return "beda";
  return null;
}

function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function scrollToSection(id: LandingSection) {
  const el = document.getElementById(id);
  if (!el) return;
  el.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "start" });
}

function navClass(active: boolean, desktopPill = false) {
  return `relative inline-flex min-h-10 items-center rounded-lg px-2.5 text-sm transition-colors duration-200 whitespace-nowrap ${
    active
      ? `${desktopPill ? "" : "bg-foreground/[0.08] ring-1 ring-border/60 "}font-semibold text-foreground`
      : "text-muted-foreground hover:bg-muted/70 hover:text-foreground"
  }`;
}

function ActivePill() {
  return (
    <motion.span
      layoutId="nav-active-pill"
      initial={{ opacity: 0, scale: 0.94 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={PILL_SPRING}
      className="absolute inset-0 rounded-lg bg-foreground/[0.08] ring-1 ring-border/60"
      aria-hidden
    />
  );
}

function GuestFallback() {
  return (
    <>
      <div className="hidden items-center gap-1 md:flex">
        {INFO_LINKS.map((l) => (
          <Link key={l.href} href={l.href} className={navClass(false, true)}>
            {l.label}
          </Link>
        ))}
      </div>
      <span className="ml-auto h-10 w-24 sm:w-52" aria-hidden />
    </>
  );
}

function NavClient({ pathname }: { pathname: string }) {
  const router = useRouter();
  const demoUser = useRupaStore((s) => s.demoUser);
  const demoLogout = useRupaStore((s) => s.demoLogout);
  const brandCount = useRupaStore((s) => Object.keys(s.brands).length);
  const openLogin = useUiStore((s) => s.openLogin);

  const [menu, setMenu] = useState<{ kind: "studio" | "mobile"; path: string } | null>(null);
  const [activeSection, setActiveSection] = useState<LandingSection | null>(() =>
    pathname === "/" ? readHashSection() : null,
  );
  const studioRef = useRef<HTMLDivElement>(null);
  const scrollLockedRef = useRef(false);
  const lockTimerRef = useRef<number | null>(null);

  const studioOpen = menu?.kind === "studio" && menu.path === pathname;
  const mobileOpen = menu?.kind === "mobile" && menu.path === pathname;
  const currentSection = pathname === "/" ? activeSection : null;

  function lockScrollSync() {
    scrollLockedRef.current = true;
    if (lockTimerRef.current !== null) window.clearTimeout(lockTimerRef.current);
    lockTimerRef.current = window.setTimeout(() => {
      scrollLockedRef.current = false;
      lockTimerRef.current = null;
    }, 700);
  }

  useEffect(() => {
    if (!studioOpen) return;
    function onDown(e: MouseEvent) {
      if (studioRef.current && !studioRef.current.contains(e.target as Node)) setMenu(null);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setMenu(null);
    }
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [studioOpen]);

  useEffect(() => {
    if (pathname !== "/") return;

    function computeFromScroll(): LandingSection | null {
      const harga = document.getElementById("harga");
      const beda = document.getElementById("beda");
      const langkah = document.getElementById("langkah");
      if (harga && harga.getBoundingClientRect().top <= 160) return null;
      if (beda && beda.getBoundingClientRect().top <= 180) return "beda";
      if (langkah && langkah.getBoundingClientRect().top <= 180) return "langkah";
      return null;
    }

    let raf = 0;
    function onScroll() {
      if (scrollLockedRef.current) return;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const next = computeFromScroll();
        setActiveSection((prev) => (prev === next ? prev : next));
      });
    }

    function applyHashOrScroll() {
      const hashSec = readHashSection();
      if (hashSec) {
        scrollLockedRef.current = true;
        if (lockTimerRef.current !== null) window.clearTimeout(lockTimerRef.current);
        lockTimerRef.current = window.setTimeout(() => {
          scrollLockedRef.current = false;
          lockTimerRef.current = null;
        }, 700);
        setActiveSection(hashSec);
        scrollToSection(hashSec);
      } else {
        setActiveSection(computeFromScroll());
      }
    }

    raf = requestAnimationFrame(applyHashOrScroll);

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("hashchange", applyHashOrScroll);
    return () => {
      cancelAnimationFrame(raf);
      if (lockTimerRef.current !== null) {
        window.clearTimeout(lockTimerRef.current);
        lockTimerRef.current = null;
      }
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("hashchange", applyHashOrScroll);
    };
  }, [pathname]);

  function handleInfoClick(e: ReactMouseEvent<HTMLAnchorElement>, link: (typeof INFO_LINKS)[number]) {
    setMenu(null);
    if (link.section && pathname === "/") {
      e.preventDefault();
      lockScrollSync();
      setActiveSection(link.section);
      if (window.location.hash !== `#${link.section}`) {
        window.history.pushState(null, "", link.href);
      }
      scrollToSection(link.section);
    }
  }

  function isInfoActive(link: (typeof INFO_LINKS)[number]) {
    return link.section ? currentSection === link.section : pathname === link.href;
  }

  function handleLogout() {
    demoLogout();
    setMenu(null);
    if (pathname === "/brands" || pathname.startsWith("/brand/") || pathname.startsWith("/studio")) {
      router.push("/");
    }
  }

  const inBrands = pathname === "/brands" || pathname.startsWith("/brand/");
  const inStudio = pathname.startsWith("/studio");

  return (
    <MotionConfig reducedMotion="user">
      <LayoutGroup id="site-nav">
        {/* Desktop links */}
        <div className="hidden items-center gap-1 md:flex">
          {INFO_LINKS.map((l) => {
            const active = isInfoActive(l);
            return (
              <Link
                key={l.href}
                href={l.href}
                onClick={(e) => handleInfoClick(e, l)}
                className={navClass(active, true)}
              >
                {active && <ActivePill />}
                <span className="relative z-10">{l.label}</span>
              </Link>
            );
          })}

          <AnimatePresence>
            {demoUser && (
              <motion.div
                key="nav-workspace"
                initial={{ opacity: 0, x: -10, scale: 0.97 }}
                animate={{ opacity: 1, x: 0, scale: 1, transition: { duration: 0.24, ease: NAV_EASE } }}
                exit={{ opacity: 0, x: -8, scale: 0.97, transition: { duration: 0.15, ease: EXIT_EASE } }}
                className="flex items-center gap-1"
              >
                <span className="mx-1 h-4 w-px bg-border" aria-hidden />
                <Link href="/brands" className={navClass(inBrands, true)} data-testid="nav-brands">
                  {inBrands && <ActivePill />}
                  <span className="relative z-10 inline-flex items-center">
                    <Layers className="mr-1.5 size-4" aria-hidden />
                    Brand Kit
                    <AnimatePresence>
                      {brandCount > 0 && (
                        <motion.span
                          key="brand-count"
                          initial={{ opacity: 0, scale: 0.7 }}
                          animate={{ opacity: 1, scale: 1, transition: { duration: 0.18, ease: NAV_EASE } }}
                          exit={{ opacity: 0, scale: 0.7, transition: { duration: 0.12, ease: EXIT_EASE } }}
                          className="ml-1.5 rounded-full bg-foreground/10 px-1.5 py-0.5 text-xs font-semibold text-foreground"
                        >
                          {brandCount}
                        </motion.span>
                      )}
                    </AnimatePresence>
                  </span>
                </Link>

                <div className="relative" ref={studioRef}>
                  <button
                    type="button"
                    aria-expanded={studioOpen}
                    aria-haspopup="menu"
                    onClick={() => setMenu(studioOpen ? null : { kind: "studio", path: pathname })}
                    className={navClass(inStudio, true)}
                    data-testid="nav-studio-toggle"
                  >
                    {inStudio && <ActivePill />}
                    <span className="relative z-10 inline-flex items-center">
                      Studio Konten
                      <ChevronDown className={`ml-1 size-4 transition-transform duration-200 ease-out ${studioOpen ? "rotate-180" : ""}`} aria-hidden />
                    </span>
                  </button>
                  <AnimatePresence>
                    {studioOpen && (
                      <motion.div
                        key="studio-menu"
                        role="menu"
                        aria-label="Menu Studio Konten"
                        initial={{ opacity: 0, y: -6, scale: 0.96 }}
                        animate={{ opacity: 1, y: 0, scale: 1, transition: { duration: 0.18, ease: NAV_EASE } }}
                        exit={{ opacity: 0, y: -6, scale: 0.96, transition: { duration: 0.12, ease: EXIT_EASE } }}
                        style={{ transformOrigin: "top left" }}
                        className="absolute left-0 top-full z-40 mt-1.5 w-52 rounded-xl border bg-card p-1.5 shadow-lg"
                      >
                        {STUDIO_LINKS.map((item) => (
                          <Link
                            key={item.href}
                            href={item.href}
                            role="menuitem"
                            onClick={() => setMenu(null)}
                            className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition-colors duration-150 ${
                              pathname === item.href ? "bg-muted font-semibold text-foreground" : "text-foreground hover:bg-muted/80"
                            }`}
                          >
                            <item.icon className="size-4 text-muted-foreground" aria-hidden />
                            {item.label}
                          </Link>
                        ))}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Right actions */}
        <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
          <AnimatePresence mode="wait">
            {demoUser ? (
              <motion.div
                key="nav-auth"
                initial={{ opacity: 0, y: 4, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1, transition: { duration: 0.22, ease: NAV_EASE } }}
                exit={{ opacity: 0, y: -4, scale: 0.98, transition: { duration: 0.14, ease: EXIT_EASE } }}
                className="flex items-center gap-1.5 sm:gap-2"
              >
                <CreditBadge />
                <div className="hidden items-center gap-1.5 md:flex">
                  <span
                    className="inline-flex h-10 max-w-36 items-center gap-1.5 rounded-full border bg-muted/40 px-3 text-xs font-medium text-foreground transition-colors duration-200"
                    title={demoUser.name}
                    data-testid="nav-user"
                  >
                    <User className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
                    <span className="truncate">{demoUser.name}</span>
                  </span>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="inline-flex h-10 items-center gap-1.5 rounded-lg px-2.5 text-sm text-muted-foreground transition-all duration-200 hover:bg-muted hover:text-foreground active:scale-[0.98]"
                    data-testid="nav-logout"
                  >
                    <LogOut className="size-4" aria-hidden /> Keluar
                  </button>
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="nav-guest"
                initial={{ opacity: 0, y: 4, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1, transition: { duration: 0.22, ease: NAV_EASE } }}
                exit={{ opacity: 0, y: -4, scale: 0.98, transition: { duration: 0.14, ease: EXIT_EASE } }}
                className="flex items-center gap-1.5 sm:gap-2"
              >
                <button
                  type="button"
                  onClick={openLogin}
                  className="inline-flex h-10 items-center gap-1.5 rounded-lg border bg-card px-3 text-sm font-medium transition-all duration-200 hover:bg-muted active:scale-[0.98]"
                  data-testid="nav-login"
                >
                  <LogIn className="size-4" aria-hidden /> Masuk
                </button>
                <Link
                  href="/wizard"
                  className="hidden h-10 items-center rounded-lg bg-foreground px-3.5 text-sm font-medium text-background transition-all duration-200 hover:bg-foreground/85 active:scale-[0.98] sm:inline-flex"
                  data-testid="nav-start"
                >
                  Buat Brand Kit
                </Link>
              </motion.div>
            )}
          </AnimatePresence>

          <button
            type="button"
            onClick={() => setMenu(mobileOpen ? null : { kind: "mobile", path: pathname })}
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? "Tutup menu navigasi" : "Buka menu navigasi"}
            className="inline-flex size-10 items-center justify-center rounded-lg transition-colors duration-200 hover:bg-muted active:scale-95 md:hidden"
            data-testid="nav-mobile-toggle"
          >
            <AnimatePresence mode="wait" initial={false}>
              {mobileOpen ? (
                <motion.span
                  key="close"
                  initial={{ opacity: 0, rotate: -45, scale: 0.8 }}
                  animate={{ opacity: 1, rotate: 0, scale: 1, transition: { duration: 0.14, ease: NAV_EASE } }}
                  exit={{ opacity: 0, rotate: 45, scale: 0.8, transition: { duration: 0.1, ease: EXIT_EASE } }}
                  className="inline-flex"
                >
                  <X className="size-5" aria-hidden />
                </motion.span>
              ) : (
                <motion.span
                  key="open"
                  initial={{ opacity: 0, rotate: 45, scale: 0.8 }}
                  animate={{ opacity: 1, rotate: 0, scale: 1, transition: { duration: 0.14, ease: NAV_EASE } }}
                  exit={{ opacity: 0, rotate: -45, scale: 0.8, transition: { duration: 0.1, ease: EXIT_EASE } }}
                  className="inline-flex"
                >
                  <Menu className="size-5" aria-hidden />
                </motion.span>
              )}
            </AnimatePresence>
          </button>
        </div>

        {/* Mobile drawer */}
        <AnimatePresence>
          {mobileOpen && (
            <motion.div
              key="mobile-drawer"
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0, transition: { duration: 0.22, ease: NAV_EASE } }}
              exit={{ opacity: 0, y: -8, transition: { duration: 0.15, ease: EXIT_EASE } }}
              className="absolute inset-x-0 top-14 z-40 flex flex-col gap-2 border-b bg-background p-4 shadow-lg md:hidden"
              data-testid="nav-mobile-menu"
            >
              <div className="flex flex-col gap-1">
                {INFO_LINKS.map((l) => (
                  <Link
                    key={l.href}
                    href={l.href}
                    onClick={(e) => handleInfoClick(e, l)}
                    className={navClass(isInfoActive(l))}
                  >
                    {l.label}
                  </Link>
                ))}
              </div>

              <AnimatePresence mode="wait" initial={false}>
                {demoUser ? (
                  <motion.div
                    key="mobile-auth"
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0, transition: { duration: 0.18, ease: NAV_EASE } }}
                    exit={{ opacity: 0, y: -4, transition: { duration: 0.12, ease: EXIT_EASE } }}
                    className="flex flex-col gap-2"
                  >
                    <div className="my-1 border-t pt-2">
                      <p className="px-2.5 pb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Workspace</p>
                      <Link href="/brands" onClick={() => setMenu(null)} className={`${navClass(inBrands)} w-full justify-between`}>
                        <span className="inline-flex items-center gap-2">
                          <Layers className="size-4" aria-hidden /> Brand Kit Saya
                        </span>
                        {brandCount > 0 && (
                          <span className="rounded-full bg-foreground/10 px-2 py-0.5 text-xs font-semibold text-foreground">{brandCount}</span>
                        )}
                      </Link>
                      {STUDIO_LINKS.map((item) => (
                        <Link key={item.href} href={item.href} onClick={() => setMenu(null)} className={`${navClass(pathname === item.href)} w-full gap-2`}>
                          <item.icon className="size-4" aria-hidden />
                          {item.label}
                        </Link>
                      ))}
                    </div>
                    <div className="flex items-center justify-between gap-2 border-t pt-3">
                      <span className="inline-flex min-w-0 items-center gap-1.5 text-xs font-medium text-muted-foreground">
                        <User className="size-3.5 shrink-0" aria-hidden />
                        <span className="truncate">{demoUser.name}</span>
                      </span>
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-lg border px-3 text-sm font-medium transition-colors duration-200 hover:bg-muted"
                      >
                        <LogOut className="size-4" aria-hidden /> Keluar
                      </button>
                    </div>
                  </motion.div>
                ) : (
                  <motion.div
                    key="mobile-guest"
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0, transition: { duration: 0.18, ease: NAV_EASE } }}
                    exit={{ opacity: 0, y: -4, transition: { duration: 0.12, ease: EXIT_EASE } }}
                    className="flex flex-col gap-2 border-t pt-3"
                  >
                    <Link
                      href="/wizard"
                      onClick={() => setMenu(null)}
                      className="inline-flex h-11 items-center justify-center rounded-xl bg-foreground px-4 text-sm font-medium text-background transition-colors duration-200 hover:bg-foreground/85"
                    >
                      Buat Brand Kit Gratis
                    </Link>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          )}
        </AnimatePresence>

        <TopUpDialog />
        <DemoLoginModal />
      </LayoutGroup>
    </MotionConfig>
  );
}

export function NavExtras() {
  const pathname = usePathname();
  if (pathname === "/unlock") return null;
  return (
    <BrowserOnly fallback={<GuestFallback />}>
      <NavClient pathname={pathname} />
    </BrowserOnly>
  );
}
