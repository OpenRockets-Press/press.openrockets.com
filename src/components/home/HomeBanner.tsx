import { useEffect, useMemo, useRef, useState } from "react";
import { getApiBaseUrl } from "@/lib/api";
import { pressAssetUrl } from "@/lib/pressAssetUrl";
import { buildBannerSlides, MIN_FEATURED_VIEW_MS, recordFeaturedView, type BannerSlide } from "@/lib/homeBannerSlides";
import { BannerLoading } from "./BannerLoading";

const SLIDE_INTERVAL_MS = 20_000;
const SLIDES = [
  {
    src: "/brand/static/wp-content/slide0.png",
    alt: "Open Rockets Press feature banner new",
  },
  {
    src: "/brand/static/wp-content/slide1.png?v=3",
    alt: "Open Rockets Press feature banner 0",
  },
  {
    src: "/brand/static/wp-content/New Project (3).png",
    alt: "Open Rockets Press feature banner 1",
  },
  {
    src: "/brand/static/wp-content/paperforwater.png",
    alt: "Paper for Water feature banner",
  },
  {
    src: "/brand/static/wp-content/New Project (10).png",
    alt: "Open Rockets Press feature banner 2",
  },
  {
    src: "/brand/static/wp-content/New Project (5).png",
    alt: "Open Rockets Press feature banner 2",
  },
  {
    src: "/brand/static/wp-content/New Project (6).png",
    alt: "Open Rockets Press feature banner 3",
  },
  {
    src: "/brand/static/wp-content/New Project (7).png",
    alt: "Open Rockets Press feature banner 4",
  },
  {
    src: "/brand/static/wp-content/New Project (8).png",
    alt: "Open Rockets Press feature banner 5",
  },
  {
    src: "/brand/static/wp-content/New Project (9).png",
    alt: "Open Rockets Press feature banner 6",
  },
] as const;


function BannerFrame({slide,onAdvance,visible}:{slide:BannerSlide;onAdvance:()=>void;visible:boolean}) {
  const [state,setState]=useState<'loading'|'ready'|'failed'>('loading');
  const src=pressAssetUrl(slide.src);
  useEffect(()=>{
    const timer=window.setTimeout(onAdvance,state==='ready'?SLIDE_INTERVAL_MS:state==='failed'?800:15000);
    return ()=>window.clearTimeout(timer);
  },[state,onAdvance]);
  useEffect(()=>{
    if(slide.kind!=='photo'||state!=='ready'||!visible)return;
    const timer=window.setTimeout(()=>{void recordFeaturedView(slide.photo.pubId,getApiBaseUrl())},MIN_FEATURED_VIEW_MS);
    return ()=>window.clearTimeout(timer);
  },[slide,state,visible]);
  const ready=state==='ready';
  return (
    <article className={'home-banner-slide press-archive-slide '+(slide.kind==='photo'?'press-archive-photo':'press-archive-promo')} aria-busy={state==='loading'}>
      {ready&&slide.kind==='promo'&&<img className="press-archive-backdrop" src={src} alt="" aria-hidden="true"/>}
      <img className={'home-banner-image'+(ready?' is-ready':'')} src={src} alt={slide.alt} loading="eager" decoding="async"
        onLoad={()=>setState('ready')} onError={()=>setState('failed')}/>
      {state==='loading'&&<div className="press-banner-loading"><BannerLoading /></div>}
      {ready&&slide.kind==='photo'&&(
        <a className="press-archive-caption" href={slide.href} aria-label={'Open artifact: '+slide.photo.title}>
          <div className="press-archive-caption-inner">
            <span className="press-archive-eyebrow">From the archive</span>
            <h2>{slide.photo.title}</h2>
            {slide.photo.subtitle&&<p className="press-archive-subtitle">{slide.photo.subtitle}</p>}
            {slide.photo.authorName&&<p className="press-archive-credit">By {slide.photo.authorName}</p>}
          </div>
        </a>
      )}
    </article>
  );
}

export function HomeBanner() {
  const [photos,setPhotos]=useState<unknown[]>([]);
  const [activeId,setActiveId]=useState('promo:'+SLIDES[0].src);
  const [inView,setInView]=useState(false);
  const [pageVisible,setPageVisible]=useState(()=>typeof document!=='undefined'&&document.visibilityState==='visible');
  const root=useRef<HTMLElement>(null);
  useEffect(()=>{
    const controller=new AbortController();
    fetch(getApiBaseUrl()+'/api/publications/featured-images',{signal:controller.signal,credentials:'omit'})
      .then(r=>{if(!r.ok)throw new Error('Featured photos unavailable');return r.json()})
      .then(r=>{if(!controller.signal.aborted&&Array.isArray(r.data))setPhotos(r.data)})
      .catch(()=>{/* Keep the original promotion slides available during API outages. */});
    return ()=>controller.abort();
  },[]);
  useEffect(()=>{
    if(!root.current)return;
    const handleVisibility=()=>setPageVisible(document.visibilityState==='visible');
    document.addEventListener('visibilitychange',handleVisibility);
    let observer:IntersectionObserver|undefined;
    if(typeof IntersectionObserver!=='undefined'){
      observer=new IntersectionObserver(([entry])=>setInView(Boolean(entry?.isIntersecting&&entry.intersectionRatio>=.5)),{threshold:[0,.5,1]});
      observer.observe(root.current);
    }
    return ()=>{observer?.disconnect();document.removeEventListener('visibilitychange',handleVisibility)};
  },[]);
  const slides=useMemo(()=>buildBannerSlides(SLIDES,photos),[photos]);
  const activeIndex=Math.max(0,slides.findIndex(s=>s.id===activeId));
  const active=slides[activeIndex];
  const advance=useMemo(()=>()=>setActiveId(current=>{
    const index=Math.max(0,slides.findIndex(s=>s.id===current));
    return slides[(index+1)%slides.length].id;
  }),[slides]);
  return (
    <section ref={root} className="home-banner press-archive-banner" data-testid="home-banner" aria-label="Archive and OpenRockets stories">
      <div className="home-banner-shell"><div className="home-banner-frame">
        <BannerFrame key={active.id} slide={active} onAdvance={advance} visible={inView&&pageVisible}/>
      </div></div>
    </section>
  );
}
