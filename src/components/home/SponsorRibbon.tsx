import { pressAssetUrl } from "@/lib/pressAssetUrl";

export function SponsorRibbon() {
  return (
    <aside className="press-sponsor-ribbon" aria-label="OpenRockets sponsors">
      <span>OpenRockets is proudly sponsored by</span>
      <div className="press-sponsor-logos">
        <a href="https://leaf.cloud/" target="_blank" rel="noopener noreferrer">
          <img className="press-sponsor-leafcloud" src={pressAssetUrl("/brand/sponsors/leafcloud-logo.png")} alt="Leafcloud" />
        </a>
        <span className="press-sponsor-and">and</span>
        <a href="https://www.fastmail.com/" target="_blank" rel="noopener noreferrer">
          <img className="press-sponsor-fastmail" src={pressAssetUrl("/brand/sponsors/fastmail-logo.png")} alt="Fastmail" />
        </a>
      </div>
    </aside>
  );
}
