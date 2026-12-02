import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { adsLogo, magazineLogo, loadPromos, selectPromo, houseAd, houseArticle, type Promo } from '@/lib/openRocketsPromos';

function PromoCard({promo,onOpenAdsInfo}:{promo:Promo;onOpenAdsInfo:()=>void}){
  const [broken,setBroken]=useState(false);
  const item=broken?(promo.kind==='article'?houseArticle:houseAd):promo;
  return <section className="press-promo" aria-label={item.kind==='article'?'Scientific Teenager promotion':'OpenRockets advertisement'}>
    {item.kind==='article'?<a className="press-promo-editorial" href={item.href} target="_blank" rel="noopener noreferrer">
      {item.image&&<img className="press-promo-backdrop" src={item.image} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={()=>setBroken(true)}/>}
      <div className="press-promo-copy">
        <img className="press-promo-mag-logo" src={magazineLogo} alt="The Scientific Teenager" loading="lazy"/>
        <strong>{item.title}</strong>{item.author&&<span>By {item.author}</span>}
        <span className="press-promo-read">Read more</span>
      </div>
    </a>:<a className="press-promo-creative" href={item.href} target="_blank" rel="noopener noreferrer">
      {item.image?<img src={item.image} alt={item.title} loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={()=>setBroken(true)}/>:<span className="press-promo-house">{item.title}</span>}
    </a>}
    <div className="press-promo-attribution">
      <a href="https://ads.openrockets.com" target="_blank" rel="noopener noreferrer"><img src={adsLogo} alt="OpenRockets Ads" loading="lazy"/></a>
      <span aria-hidden="true">•</span><button type="button" onClick={onOpenAdsInfo}>Why?</button>
    </div>
  </section>;
}
export function OpenRocketsPromo({index,onOpenAdsInfo,mobile=false}:{index:number;onOpenAdsInfo:()=>void;mobile?:boolean}){
  const {data}=useQuery({queryKey:['openrockets-approved-promos'],queryFn:loadPromos,staleTime:300_000,refetchOnWindowFocus:false,retry:false});
  const promo=selectPromo(data,index);
  return <div className={mobile?'press-promo-mobile':'press-promo-sidebar'} data-testid={mobile?'mobile-feed-promo':'sidebar-promo'}>
    <PromoCard key={promo.href+'|'+promo.image} promo={promo} onOpenAdsInfo={onOpenAdsInfo}/>
  </div>;
}
