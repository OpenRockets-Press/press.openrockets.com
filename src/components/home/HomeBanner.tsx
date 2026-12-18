import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { getApiBaseUrl } from "@/lib/api";
import { pressAssetUrl } from "@/lib/pressAssetUrl";
import { buildBannerSlides, MIN_FEATURED_VIEW_MS, SLIDE_INTERVAL_MS, recordFeaturedView, type BannerSlide } from "@/lib/homeBannerSlides";
import { BannerLoading } from "./BannerLoading";
import { BannerAttribution } from "./BannerAttribution";

function BannerFrame({slide,onAdvance,onFailure,visible}:{slide:BannerSlide;onAdvance:()=>void;onFailure:(id:string)=>void;visible:boolean}) {
  const [ready,setReady]=useState(false);
  const src=pressAssetUrl(slide.src);
  useEffect(()=>{
    const timer=window.setTimeout(ready?onAdvance:()=>onFailure(slide.id),ready?SLIDE_INTERVAL_MS:15000);
    return ()=>window.clearTimeout(timer);
  },[ready,onAdvance,onFailure,slide.id]);
  useEffect(()=>{
    if(!ready||!visible)return;
    const timer=window.setTimeout(()=>{void recordFeaturedView(slide.photo.pubId,getApiBaseUrl())},MIN_FEATURED_VIEW_MS);
    return ()=>window.clearTimeout(timer);
  },[slide,ready,visible]);
  return (
    <article className="home-banner-slide press-archive-slide press-archive-photo" aria-busy={!ready}>
      <img className={'home-banner-image'+(ready?' is-ready':'')} src={src} alt={slide.alt} loading="eager" decoding="async"
        onLoad={()=>setReady(true)} onError={()=>onFailure(slide.id)}/>
      {!ready&&<div className="press-banner-loading"><BannerLoading /></div>}
      {ready&&(
        <a className="press-archive-caption" href={slide.href} aria-label={'Open artifact: '+slide.photo.title}>
          <div className="press-archive-caption-inner">
            <span className="press-highlight"><span>HIGHLIGHT</span></span>
            <h2>{slide.photo.title}</h2>
            {slide.photo.subtitle&&<p className="press-archive-subtitle">{slide.photo.subtitle}</p>}
            <BannerAttribution photo={slide.photo} />
          </div>
        </a>
      )}
    </article>
  );
}

export function HomeBanner() {
  // No house promotions: even the initial frame waits for real archive photos.
  const [photos,setPhotos]=useState<unknown[]|null>(null);
  const [activeId,setActiveId]=useState<string|null>(null);
  const [failedIds,setFailedIds]=useState<string[]>([]);
  const [inView,setInView]=useState(false);
  const [pageVisible,setPageVisible]=useState(()=>typeof document!=='undefined'&&document.visibilityState==='visible');
  const root=useRef<HTMLElement>(null);
  const slides=useMemo(()=>buildBannerSlides(photos??[]).filter(slide=>!failedIds.includes(slide.id)),[photos,failedIds]);
  const activeIndex=Math.max(0,slides.findIndex(s=>s.id===activeId));
  const active=slides[activeIndex];
  const showBanner=photos===null||slides.length>0;
  useEffect(()=>{
    const controller=new AbortController();
    fetch(getApiBaseUrl()+'/api/publications/featured-images',{signal:controller.signal,credentials:'omit'})
      .then(r=>{if(!r.ok)throw new Error('Featured photos unavailable');return r.json()})
      .then(r=>{if(!controller.signal.aborted)setPhotos(Array.isArray(r.data)?r.data:[])})
      .catch(()=>{if(!controller.signal.aborted)setPhotos([])});
    return ()=>controller.abort();
  },[]);
  useEffect(()=>{
    if(!showBanner||!root.current)return;
    const handleVisibility=()=>setPageVisible(document.visibilityState==='visible');
    document.addEventListener('visibilitychange',handleVisibility);
    let observer:IntersectionObserver|undefined;
    if(typeof IntersectionObserver!=='undefined'){
      observer=new IntersectionObserver(([entry])=>setInView(Boolean(entry?.isIntersecting&&entry.intersectionRatio>=.5)),{threshold:[0,.5,1]});
      observer.observe(root.current);
    }
    return ()=>{observer?.disconnect();document.removeEventListener('visibilitychange',handleVisibility)};
  },[showBanner]);
  const advance=useCallback(()=>setActiveId(current=>{
    if(slides.length<2)return current;
    const index=Math.max(0,slides.findIndex(s=>s.id===current));
    return slides[(index+1)%slides.length].id;
  }),[slides]);
  const fail=useCallback((id:string)=>setFailedIds(previous=>previous.includes(id)?previous:[...previous,id]),[]);
  if(!showBanner)return null;
  return (
    <section ref={root} className="home-banner press-archive-banner" data-testid="home-banner" aria-label="Featured archive photographs">
      <div className="home-banner-shell"><div className="home-banner-frame">
        {active?<BannerFrame key={active.id} slide={active} onAdvance={advance} onFailure={fail} visible={inView&&pageVisible}/>:<div className="press-banner-loading"><BannerLoading /></div>}
      </div></div>
    </section>
  );
}
