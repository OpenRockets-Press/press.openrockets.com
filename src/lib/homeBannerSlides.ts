export type FeaturedPhoto = {pubId:string;title:string;subtitle?:string|null;authorName?:string|null;authorId?:string|null;authorAvatar?:string|null;license?:string|null;imageKey:string;status:string;viewCount?:number|null};
export type BannerSlide = {kind:'photo';id:string;src:string;alt:string;photo:FeaturedPhoto;href:string};

export function isFeaturedPhoto(value:unknown):value is FeaturedPhoto {
  if (!value || typeof value !== 'object') return false;
  const p=value as Partial<FeaturedPhoto>;
  return p.status==='published' && typeof p.pubId==='string' && /^[a-zA-Z0-9]{1,50}$/.test(p.pubId)
    && typeof p.title==='string' && p.title.trim().length>0
    && typeof p.imageKey==='string' && !p.imageKey.startsWith('/') && !p.imageKey.includes('\\')
    && !p.imageKey.split('/').some(part=>part==='..'||part==='.')
    && /\.(?:jpe?g|png|webp|bmp|avif)$/i.test(p.imageKey);
}
export function buildBannerSlides(photos:readonly unknown[]):BannerSlide[] {
  const seen=new Set<string>();
  const images=photos.filter(isFeaturedPhoto).filter(p=>{if(seen.has(p.pubId))return false;seen.add(p.pubId);return true;})
    .sort((a,b)=>(Number(b.viewCount)||0)-(Number(a.viewCount)||0)).slice(0,10);
  return images.map(photo=>{
    const slug=photo.title.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'artifact';
    return {kind:'photo',id:'photo:'+photo.pubId,src:'/api/storage/fetch/'+photo.imageKey.split('/').map(encodeURIComponent).join('/'),alt:photo.title,photo,href:'/artifacts/'+slug+'-'+photo.pubId};
  });
}

export const SLIDE_INTERVAL_MS=4000;
export const MIN_FEATURED_VIEW_MS=2000;
const counted=new Set<string>();
export async function recordFeaturedView(pubId:string,apiBase:string):Promise<void>{
  const key='press:banner-view:'+pubId;
  if(counted.has(key))return;
  try{if(sessionStorage.getItem(key))return;}catch{}
  counted.add(key);
  try {
    const response=await fetch(apiBase+'/api/publications/'+encodeURIComponent(pubId)+'/banner-view',{
      method:'POST',headers:{'Content-Type':'application/json'},body:'{}',credentials:'omit',keepalive:true,
    });
    if(!response.ok || !(await response.json()).success)throw new Error('View update failed');
    try{sessionStorage.setItem(key,'1')}catch{}
  }catch{counted.delete(key)}
}
