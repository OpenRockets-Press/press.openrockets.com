// Same public, moderated feeds used by the OpenRockets homepage.
const SOURCE = 'https://ahkfuaaryzmcmoarxraq.supabase.co';
const KEY = 'sb_publishable_u5nnlGCzUOpDdCtBrbmRtw_doE4Osgl';
export const magazineLogo = 'https://openrockets.com/assets/brand/scientific-teenager-wordmark-transparent.png';
export const adsLogo = 'https://openrockets.com/v/89769876987987.png';
export type Promo = {kind:'ad'|'article'; href:string; image?:string; title:string; author?:string};
type FeedRow = Record<string, unknown>;
export const houseArticle: Promo = {kind:'article',href:'https://mag.openrockets.com/',title:'Read The Scientific Teenager'};
export const houseAd: Promo = {kind:'ad',href:'https://ads.openrockets.com/',title:'OpenRockets Ads: discover and support nonprofit communities'};
export function httpsUrl(value:unknown): string | undefined {
  if(typeof value!=='string'||!value.trim()) return;
  try {const u=new URL(value);if(u.protocol==='https:'&&!u.username&&!u.password)return u.href;}catch{/* invalid URL */}
}
export function normalizeAds(rows: FeedRow[]): Promo[] {
  return rows.flatMap(row=>{
    const image=httpsUrl(row.image_url),href=httpsUrl(row.link_url);
    return image&&href?[{kind:'ad' as const,image,href,title:String(row.alt_text||row.nonprofit_name||'Nonprofit advertisement')}]:[];
  });
}
export function normalizeArticles(rows: FeedRow[]): Promo[] {
  if(!rows.length)return [];
  const cutoff=Number(rows[Math.ceil(rows.length/2)-1].views);
  return rows.flatMap(row=>{
    const image=httpsUrl(row.image_url);
    const authorData=Array.isArray(row.authors)?row.authors[0]:row.authors;
    const author=(authorData as {name?:unknown}|null)?.name;
    const slug=typeof row.slug==='string'?row.slug.trim():'';
    const title=typeof row.title==='string'?row.title.trim():'';
    if(!image||!title||!slug||slug==='.'||slug==='..'||typeof author!=='string'||!author.trim()||Number(row.views)<cutoff)return [];
    return [{kind:'article' as const,image,href:'https://mag.openrockets.com/p/'+encodeURIComponent(slug),title,author:author.trim()}];
  });
}
function shuffle<T>(items:T[]):T[]{
  const copy=[...items];for(let i=copy.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[copy[i],copy[j]]=[copy[j],copy[i]];}return copy;
}
async function rows(table:string, params:Record<string,string>):Promise<FeedRow[]>{
  const url=new URL('/rest/v1/'+table,SOURCE);url.search=new URLSearchParams(params).toString();
  const response=await fetch(url,{headers:{apikey:KEY,Accept:'application/json'},credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(6500)});
  if(!response.ok)throw Error('Promotion feed unavailable');
  const data=await response.json();return Array.isArray(data)?data:[];
}
export async function loadPromos(){
  const [ads,articles]=await Promise.allSettled([
    rows('free_ads',{select:'nonprofit_name,image_url,link_url,alt_text',status:'eq.accepted',order:'created_at.desc',limit:'100'}),
    rows('articles',{select:'id,slug,title,image_url,views,authors(name)',published:'eq.true',views:'gt.0',order:'views.desc,id.asc',limit:'250'}),
  ]);
  return {ads:shuffle(ads.status==='fulfilled'?normalizeAds(ads.value):[]),articles:shuffle(articles.status==='fulfilled'?normalizeArticles(articles.value):[])};
}
export function selectPromo(data:Awaited<ReturnType<typeof loadPromos>>|undefined, index:number):Promo{
  // Every third placement promotes the magazine; never leave empty slots.
  const editorial=index%3===1;
  const items=editorial?data?.articles:data?.ads;
  const position=editorial?Math.floor(index/3):index-Math.floor((index+1)/3);
  return items?.length?items[position%items.length]:editorial?houseArticle:houseAd;
}
export function mobileAdAfter(index:number,total:number,seed:string):boolean{
  if(index>=total-1)return false;
  // Stable, varied gaps of 4–6 cards. Incremental shelf loading cannot
  // shuffle existing placements or append an ad after the last article.
  let hash=0;for(const char of seed)hash=(Math.imul(hash,31)+char.charCodeAt(0))>>>0;
  let next=4+hash%3;
  while(next<=index+1){if(next===index+1)return true;hash=(Math.imul(hash,1664525)+1013904223)>>>0;next+=4+hash%3;}
  return false;
}
