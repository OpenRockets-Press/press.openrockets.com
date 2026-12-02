import {useEffect,useRef,useState,useSyncExternalStore} from 'react';
import {advertisingAllowed,bannerForWidth,frameDocument,nativeUnit,nativeFrameUrl,type AdUnit} from '@/lib/pressCommercialAds';
import {getSessionUser,subscribeSession} from '@/lib/authStore';

function useTargetingConsent(){
 const [allowed,setAllowed]=useState(false);
 useEffect(()=>{
  const refresh=()=>{
   const w=window as Window & {cookieconsent?:{cookieConsentObject?:{userConsent?:unknown}}};
   const gpc=(navigator as Navigator & {globalPrivacyControl?:boolean}).globalPrivacyControl===true;
   setAllowed(advertisingAllowed(w.cookieconsent?.cookieConsentObject?.userConsent,gpc));
  };
  refresh();const timer=window.setInterval(refresh,1000);
  document.addEventListener('cc_userConsentSaved',refresh);
  return()=>{clearInterval(timer);document.removeEventListener('cc_userConsentSaved',refresh);};
 },[]);
 return allowed;
}
function AdFrame({unit}:{unit:AdUnit}){
 const frame=useRef<HTMLIFrameElement>(null);
 const host=useRef<HTMLDivElement>(null);
 const [started,setStarted]=useState(false);
 const [height,setHeight]=useState<number|null>(null);
 const [empty,setEmpty]=useState(false);
 const [token]=useState(()=>crypto.randomUUID());
 useEffect(()=>{
  if(!host.current)return;
  if(!('IntersectionObserver' in window)){setStarted(true);return;}
  const observer=new IntersectionObserver(entries=>{
   if(entries.some(e=>e.isIntersecting)){setStarted(true);observer.disconnect();}
  },{rootMargin:'350px'});
  observer.observe(host.current);return()=>observer.disconnect();
 },[]);
 useEffect(()=>{
  if(!started)return;
  let filled=false;
  const onMessage=(event:MessageEvent)=>{
   if(event.source!==frame.current?.contentWindow||event.data?.source!=='press-commercial-ad'||event.data?.token!==token)return;
   const value=Number(event.data.height);
   if(!Number.isFinite(value)||value<1||value>1800)return;
   filled=true;setHeight(unit.native?Math.max(1,value):unit.height);
  };
  window.addEventListener('message',onMessage);
  const timeout=window.setTimeout(()=>{if(!filled)setEmpty(true);},unit.native?25000:12000);
  return()=>{clearTimeout(timeout);window.removeEventListener('message',onMessage);};
 },[started,token,unit]);
 if(empty)return null;
 return <div ref={host} className="press-commercial-frame" data-ad-format={unit.native?'native':unit.width+'x'+unit.height}>
  {height!==null&&<div className="press-commercial-label">Advertisement</div>}
  <div style={{width:unit.native?'100%':unit.width,maxWidth:'100%',height:height??unit.height,margin:'0 auto'}}>
   {started&&<iframe ref={frame} title="Advertisement" src={unit.native?nativeFrameUrl(token):undefined} srcDoc={unit.native?undefined:frameDocument(unit,token)}
    sandbox="allow-scripts allow-popups" referrerPolicy="strict-origin-when-cross-origin"
    style={{display:'block',width:'100%',height:'100%',border:0,visibility:height===null?'hidden':'visible'}}/>}
  </div>
 </div>;
}
export function PressCommercialAd({placement}:{placement:'banner'|'footer'}){
 const allowed=useTargetingConsent();
 const session=useSyncExternalStore(subscribeSession,getSessionUser,getSessionUser);
 const dob=session?.dateOfBirth?new Date(session.dateOfBirth):null;
 const cutoff=new Date();cutoff.setFullYear(cutoff.getFullYear()-18);
 // Do not deliver third-party targeting inventory to known minors or signed-in users without a verified age.
 const eligible=allowed&&(!session||!!dob&&Number.isFinite(dob.getTime())&&dob<=cutoff);
 const host=useRef<HTMLElement>(null);
 const [width,setWidth]=useState(0);
 useEffect(()=>{
  if(!eligible||!host.current)return;
  const element=host.current;const resize=()=>setWidth(element.clientWidth);
  resize();
  if(!('ResizeObserver' in window)){window.addEventListener('resize',resize);return()=>window.removeEventListener('resize',resize);}
  const observer=new ResizeObserver(resize);observer.observe(element);return()=>observer.disconnect();
 },[eligible]);
 if(!eligible)return null;
 const unit=placement==='footer'?(width>=260?nativeUnit:undefined):bannerForWidth(width);
 return <aside ref={host} className={'press-commercial-placement press-commercial-'+placement+' no-print notranslate'}
   aria-label="Advertisement" translate="no" data-testid={'commercial-'+placement} data-native-placement={placement==='footer'?'homepage-native':undefined}>
  {unit&&<AdFrame key={unit.key} unit={unit}/>}
 </aside>;
}
