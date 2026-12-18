export type PromoSlide = {src:string;alt:string};
export type FeaturedPhoto = {pubId:string;title:string;subtitle?:string|null;authorName?:string|null;imageKey:string;status:string;viewCount?:number|null};
export type BannerSlide = {kind:'promo';id:string;src:string;alt:string} | {kind:'photo';id:string;src:string;alt:string;photo:FeaturedPhoto;href:string};

export function isFeaturedPhoto(value:unknown):value is FeaturedPhoto {
  if (!value || typeof value !== 'object') return false;
  const p=value as Partial<FeaturedPhoto>;
  return p.status==='published' && typeof p.pubId==='string' && /^[a-zA-Z0-9]{1,50}$/.test(p.pubId)
    && typeof p.title==='string' && p.title.trim().length>0
    && typeof p.imageKey==='string' && !p.imageKey.startsWith('/') && !p.imageKey.includes('\\')
    && !p.imageKey.split('/').some(part=>part==='..'||part==='.')
    && /\.(?:jpe?g|png|webp|bmp|avif)$/i.test(p.imageKey);
}
export function buildBannerSlides(promos:readonly PromoSlide[],photos:readonly unknown[]):BannerSlide[] {
  const seen=new Set<string>();
  const images=photos.filter(isFeaturedPhoto).filter(p=>{if(seen.has(p.pubId))return false;seen.add(p.pubId);return true;})
    .sort((a,b)=>(Number(b.viewCount)||0)-(Number(a.viewCount)||0)).slice(0,10);
  const result:BannerSlide[]=[];
  for(let i=0;i<Math.max(promos.length,images.length);i++){
    const promo=promos[i],photo=images[i];
    if(promo)result.push({kind:'promo',id:'promo:'+promo.src,...promo});
    if(photo){
      const slug=photo.title.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'artifact';
      result.push({kind:'photo',id:'photo:'+photo.pubId,src:'/api/storage/fetch/'+photo.imageKey.split('/').map(encodeURIComponent).join('/'),alt:photo.title,photo,href:'/artifacts/'+slug+'-'+photo.pubId});
    }
  }
  return result;
}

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
