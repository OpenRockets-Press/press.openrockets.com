import { useState, useRef, useEffect, useContext } from "react";
import type { ReactNode } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { getCurrentUser } from "@/lib/api";
import { getSessionUser, fallbackAvatar } from "@/lib/authStore";
import { OpenRocketsPromo } from "@/components/home/OpenRocketsPromo";
import { queryKeys } from "@/lib/queryKeys";
import { clsx } from "clsx";
import { AdsInfoModal } from "@/components/ui/AdsInfoModal";
import { SidebarContext } from "@/routes/RootLayout";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faTimes } from "@fortawesome/free-solid-svg-icons";

interface PublishLayoutProps {
  children: ReactNode;
}

export function PublishLayout({ children }: PublishLayoutProps) {
  const { location } = useRouterState();
  const currentPath = location.pathname;
  const [adsModalOpen, setAdsModalOpen] = useState(false);
  const { isSidebarOpen, setSidebarOpen } = useContext(SidebarContext);

  const { data: user } = useQuery({
    queryKey: queryKeys.auth.currentUser(),
    queryFn: () => getCurrentUser(),
    initialData: () => getSessionUser() ?? undefined,
  });

  const getAvatarUrl = () => user?.avatarUrl || fallbackAvatar;

  return (
    <div className="home-page">
      <div className="mobile-drag-ribbon" onClick={() => setSidebarOpen(true)} aria-label="Open Sidebar" />
      {isSidebarOpen && <div className="mobile-sidebar-backdrop" onClick={() => setSidebarOpen(false)} />}
      
      <div className="home-shell amazon-layout" style={{ minHeight: "100vh" }}>
        <aside className={clsx("amazon-sidebar", isSidebarOpen && "mobile-sidebar-open")}>
          <div className="sidebar-section">
            <div className="sidebar-header">
              <div className="sidebar-header-left">
                <img src="/b00k_1c0n_x92a.png" alt="Book Icon" className="sidebar-book-icon" />
                <h3 className="notranslate">Menu</h3>
              </div>
              <button className="sidebar-close-btn" aria-label="Close" onClick={() => setSidebarOpen(false)}>
                <FontAwesomeIcon icon={faTimes} />
              </button>
            </div>
            
            <button 
              className="mobile-only"
              style={{ width: '100%', padding: '10px', backgroundColor: '#f5f5f5', border: '1px solid #ddd', borderRadius: '4px', marginBottom: '15px', fontWeight: 'bold', cursor: 'pointer', textAlign: 'center' }}
              onClick={() => setSidebarOpen(false)}
            >
              Close Menu
            </button>
          
            <ul className="sidebar-category-list">
              <li>
                <Link to="/publish" style={{ textDecoration: 'none' }} onClick={() => setSidebarOpen(false)}>
                  <button 
                    type="button" 
                    className={clsx("sidebar-category-btn", currentPath === '/publish' && "active")}
                    style={currentPath === '/publish' ? { backgroundColor: '#faf8f0', borderRadius: '4px', padding: '6px 8px', width: '100%' } : { padding: '6px 8px', width: '100%' }}
                  >
                    <div className="sidebar-category-left" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <img src="/pen_icon_3d.png" alt="Publish" style={{ width: '16px', height: '16px' }} />
                      <span>Publish</span>
                    </div>
                  </button>
                </Link>
              </li>
              <li>
                <Link to="/submissions" style={{ textDecoration: 'none' }} onClick={() => setSidebarOpen(false)}>
                  <button 
                    type="button" 
                    className={clsx("sidebar-category-btn", currentPath === '/submissions' && "active")}
                    style={currentPath === '/submissions' ? { backgroundColor: '#faf8f0', borderRadius: '4px', padding: '6px 8px', width: '100%' } : { padding: '6px 8px', width: '100%' }}
                  >
                    <div className="sidebar-category-left" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <img src="/mag_icon_v2.png" alt="Submissions" style={{ width: '16px', height: '16px' }} />
                      <span>Submissions</span>
                    </div>
                  </button>
                </Link>
              </li>
              <li>
                <Link to="/profile" style={{ textDecoration: 'none' }} onClick={() => setSidebarOpen(false)}>
                  <button 
                    type="button" 
                    className={clsx("sidebar-category-btn", currentPath === '/profile' && "active")}
                    style={currentPath === '/profile' ? { backgroundColor: '#faf8f0', borderRadius: '4px', padding: '6px 8px', width: '100%' } : { padding: '6px 8px', width: '100%' }}
                  >
                    <div className="sidebar-category-left" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <img src={getAvatarUrl()} referrerPolicy="no-referrer" onError={e => { if (!e.currentTarget.src.endsWith(fallbackAvatar)) e.currentTarget.src = fallbackAvatar; }} alt="Profile" style={{ width: '16px', height: '16px', borderRadius: '50%' }} />
                      <span>Your Profile</span>
                    </div>
                  </button>
                </Link>
              </li>
            </ul>
          </div>

          <div className="ad-shimmers-container">
            {[0,1,2].map(index => <OpenRocketsPromo key={index} index={index} onOpenAdsInfo={() => setAdsModalOpen(true)} />)}
          </div>
        </aside>

        <main className="amazon-main-content">
          {children}
        </main>
      </div>

      {adsModalOpen && <AdsInfoModal onClose={() => setAdsModalOpen(false)} />}
    </div>
  );
}
