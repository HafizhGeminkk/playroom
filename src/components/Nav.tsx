"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { setProfile, useProfile } from "@/lib/profile";
import { useT } from "@/lib/i18n";

const LINKS = [["/", "nav.home", "🏠"], ["/games", "nav.games", "🎮"], ["/join", "nav.join", "🔗"], ["/leaderboard", "nav.ranks", "🏆"], ["/profile", "nav.me", "🙂"]] as const;
export default function Nav() {
  const path = usePathname(), p = useProfile(), { lang, t } = useT();
  if (path.startsWith("/pad/")) return null;
  const active = (href: string) => (href === "/" ? path === "/" : path.startsWith(href));
  return (
    <>
      <header className="sticky top-0 z-30 border-b-[3px] border-ink bg-paper">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-3 py-2 sm:px-5">
          <Link href="/" className="display flex items-center gap-2 text-2xl" aria-label={`PLAYROOM ${t("nav.home").toLowerCase()}`}>
            <span className="grid h-9 w-9 -rotate-6 place-items-center rounded-xl border-[3px] border-ink bg-coral text-white">P</span>
            <span>PLAY<span className="text-coral">ROOM</span></span>
          </Link>
          <nav className="ml-4 hidden gap-1 sm:flex" aria-label={t("nav.main")}>
            {LINKS.slice(1).map(([href, key]) => <Link key={href} href={href} className={`display rounded-xl px-3 py-1 text-lg ${active(href) ? "bg-ink text-paper" : "hover:bg-ink/10"}`}>{t(href === "/profile" ? "nav.profile" : href === "/leaderboard" ? "nav.leaderboard" : key)}</Link>)}
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <button className="btn btn-sm" aria-label={p?.sound === false ? t("nav.soundOn") : t("nav.soundOff")} data-testid="sound-toggle" onClick={() => setProfile({ sound: !(p?.sound ?? true) })}>{p?.sound === false ? "🔇" : "🔊"}</button>
            <button className="btn btn-sm" aria-label={t("nav.changeLanguage")} data-testid="lang-toggle" onClick={() => setProfile({ lang: lang === "en" ? "id" : "en" })}>{lang.toUpperCase()}</button>
            {p && <Link href="/profile" className="chip hidden !text-sm sm:inline-flex" data-testid="nav-profile">{p.avatar} {p.name}</Link>}
          </div>
        </div>
      </header>
      <nav className="fixed inset-x-0 bottom-0 z-30 flex border-t-[3px] border-ink bg-paper sm:hidden" aria-label={t("nav.mainMobile")}>
        {LINKS.map(([href, key, icon]) => <Link key={href} href={href} className={`flex flex-1 flex-col items-center py-1.5 text-xs font-bold ${active(href) ? "bg-sun" : ""}`}><span className="text-xl leading-none">{icon}</span>{t(key)}</Link>)}
      </nav>
    </>
  );
}
