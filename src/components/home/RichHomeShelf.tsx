import { Fragment, memo, useState, useMemo } from "react";
import { OpenRocketsPromo } from "@/components/home/OpenRocketsPromo";
import { mobileAdAfter } from "@/lib/openRocketsPromos";
import { Link, useNavigate } from "@tanstack/react-router";
import { RichArticleCard, type RichArticleCardProps } from "@/components/home/RichArticleCard";


interface RichHomeShelfProps {
  testId: string;
  title: React.ReactNode;
  items: RichArticleCardProps["article"][];
  hashtagLink?: string; // e.g. "/hashtag/Mathematics"
  emptyMessage?: React.ReactNode;
  loading?: boolean;
  onOpenAdsInfo?: () => void;
}

function RichHomeShelfComponent({ testId, title, items, hashtagLink, emptyMessage, onOpenAdsInfo, loading = false }: RichHomeShelfProps) {
  const navigate = useNavigate();
  const [adSeed] = useState(() => testId + ':' + Math.random().toString(36).slice(2));
  const signature = useMemo(() => items.map(item => item?.id ?? item?.title ?? "").join("|"), [items]);
  const [expanded, setExpanded] = useState({signature:"", count:10});
  const count = Math.min(items.length, expanded.signature === signature ? expanded.count : 10);
  const displayItems = items.slice(0, count);
  const hasMore = count < items.length;

  return (
    <section aria-busy={loading} data-testid={testId} style={{ marginBottom: "2rem", minHeight: "240px" }}>
      <div className="shelf-head">
        <h2 className="notranslate">{title}</h2>
        {hashtagLink && (
          <Link to={hashtagLink} className="see-more-link" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="3" width="7" height="7"></rect>
              <rect x="14" y="3" width="7" height="7"></rect>
              <rect x="14" y="14" width="7" height="7"></rect>
              <rect x="3" y="14" width="7" height="7"></rect>
            </svg>
            See more
          </Link>
        )}
      </div>
      <div className="shelf-grid">
        {loading && items.length === 0 ? (
          // Shimmer loading state
          Array.from({ length: 5 }).map((_, i) => (
            <div key={`shimmer-${i}`} className="rich-article-card" style={{ height: "300px", background: "#f9f9f9", animation: "pulse 1.5s infinite" }} />
          ))
        ) : items.length === 0 ? (
          <div style={{ gridColumn: '1 / -1', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '3rem 1rem', color: 'var(--text-muted, #888)' }}>
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{ marginBottom: '16px', opacity: 0.5 }}>
              <polyline points="3 6 5 6 21 6"></polyline>
              <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
              <line x1="10" y1="11" x2="10" y2="17"></line>
              <line x1="14" y1="11" x2="14" y2="17"></line>
            </svg>
            <p style={{ margin: 0, textAlign: 'center' }}>{emptyMessage || "No articles found."}</p>
          </div>
        ) : (
          displayItems.map((originalItem, index) => {
            return (
              <Fragment key={`${originalItem.id}-${index}`}>
              <div className="rich-card-wrapper" style={{ position: 'relative', height: '100%', display: 'flex', flexDirection: 'column' }}>
                <RichArticleCard article={originalItem} />
              </div>
              {onOpenAdsInfo && mobileAdAfter(index, displayItems.length, adSeed) && (
                <OpenRocketsPromo index={(index + testId.length) % 12} mobile onOpenAdsInfo={onOpenAdsInfo}/>
              )}
              </Fragment>
            );
          })
        )}
      </div>
      
      {hasMore && (
        <div className="press-shelf-more">
          <button type="button" className="see-more-artifacts-btn" onClick={() => {
            if (hashtagLink) navigate({to:hashtagLink});
            else setExpanded({signature,count:count+10});
          }}>See more artifacts</button>
        </div>
      )}
    </section>
  );
}

export const RichHomeShelf = memo(RichHomeShelfComponent);
