import { useSyncExternalStore } from "react";
import { getSessionUser, subscribeSession, fallbackAvatar } from "@/lib/authStore";
import { pressAssetUrl, publicationAvatarUrl } from "@/lib/pressAssetUrl";
import type { FeaturedPhoto } from "@/lib/homeBannerSlides";

const licenses: Record<string, { name: string; icon: string }> = {
  ORP_BEAVER: { name: "Beaver", icon: "/brand/licences/beaver,png.png" },
  ORP_EAGLE: { name: "Hummingbird", icon: "/brand/licences/hummingbird.png" },
  ORP_HUMMINGBIRD: { name: "Hummingbird", icon: "/brand/licences/hummingbird.png" },
  ORP_KANGAROO: { name: "Kangaroo", icon: "/brand/licences/kangarooo.png" },
};

// Stable seed without sending the author's name, email or account ID to DiceBear.
function diceBearAvatar(author: string): string {
  let hash = 2166136261;
  for (let i = 0; i < author.length; i++) hash = Math.imul(hash ^ author.charCodeAt(i), 16777619);
  return "https://api.dicebear.com/10.x/stripes/svg?seed=" + (hash >>> 0).toString(36);
}

export function BannerAttribution({ photo }: { photo: FeaturedPhoto }) {
  const session = useSyncExternalStore(subscribeSession, getSessionUser, getSessionUser);
  const name = typeof photo.authorName === "string" && photo.authorName.trim() ? photo.authorName : "Unknown author";
  const fallback = diceBearAvatar(photo.authorId || name);
  const authorSessionAvatar = photo.authorId && photo.authorId === session?.userId ? session.avatarUrl : undefined;
  const primary = publicationAvatarUrl(photo.authorAvatar) || publicationAvatarUrl(authorSessionAvatar) || fallback;
  const license = typeof photo.license === "string" ? licenses[photo.license] : undefined;
  const localFallback = pressAssetUrl(fallbackAvatar);
  return (
    <div className="press-banner-attribution">
      <span className="press-banner-author">
        <img key={primary} className="press-banner-author-avatar" src={primary} alt="" referrerPolicy="no-referrer"
          onError={event => {
            const img = event.currentTarget;
            if (img.getAttribute("src") === localFallback) return;
            img.src = img.getAttribute("src") === fallback ? localFallback : fallback;
          }} />
        <span>By {name}</span>
      </span>
      {license && <span className="press-banner-license" aria-label={"OpenRockets " + license.name + " License"}>
        <img src={pressAssetUrl(license.icon)} alt="" onError={event=>{event.currentTarget.style.display="none";}} />
        <span>OpenRockets {license.name} License</span>
      </span>}
    </div>
  );
}
