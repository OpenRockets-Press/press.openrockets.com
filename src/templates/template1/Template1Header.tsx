import { pressAssetUrl } from "@/lib/pressAssetUrl";
import { useSyncExternalStore } from "react";
import { accountGreeting, accountAvatarFallback } from "@/lib/accountPresentation";
import { getSessionUser, subscribeSession, signInHref, fallbackAvatar } from "@/lib/authStore";
import { Link } from "@tanstack/react-router";
import type { HomeInfoModalKind } from "@/components/home/HomeInfoModal";
import { LanguagePicker } from "@/components/home/LanguagePicker";

interface Template1HeaderProps {
  onOpenInfo: (kind: HomeInfoModalKind) => void;
}

export function Template1Header({ onOpenInfo }: Template1HeaderProps) {
  const session=useSyncExternalStore(subscribeSession,getSessionUser,getSessionUser);
  return (
    <header className="home-header" data-testid="home-header">
      <div className="home-shell">
        <div className="top-row" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
          
          <a 
  draggable="false" 
  to="/" 
  className="brand-lockup" 
  aria-label="Scienteen Library of Science" 
  style={{ display: 'flex', alignItems: 'center', gap: '12px', textDecoration: 'none' }}
  onClick={(e) => {
    e.preventDefault(); // Stops the React Router from handling the click
    window.location.href = "/"; // Forces a real browser reload to hit Cloudflare
  }}
>
  <img 
    className="brand-mark" 
    style={{ height: "3rem", width: "auto" }} 
    src={pressAssetUrl("/brand/welcomepage2.png")} 
    alt="Scienteen Library of Science" 
    loading="eager" 
  />
</a>

          <nav className="template-language-slot" aria-label="Primary" style={{ alignItems: 'center', marginLeft: 'auto' }}>
            <LanguagePicker />
            <a className={"press-account-capsule"+(session?"":" press-account-signin")} href={session?"/profile":signInHref()} onClick={e=>{if(!session)e.currentTarget.href=signInHref();}}>
              <span className="press-account-label notranslate">{session?accountGreeting(session.displayName):"Sign in"}</span>
              <img className="profile-avatar-img" src={session?.avatarUrl||accountAvatarFallback} alt="" referrerPolicy="no-referrer" onError={e=>{if(!e.currentTarget.src.endsWith(fallbackAvatar))e.currentTarget.src=pressAssetUrl(fallbackAvatar);}} />
            </a>
          </nav>

        </div>
      </div>
    </header>
  );
}
