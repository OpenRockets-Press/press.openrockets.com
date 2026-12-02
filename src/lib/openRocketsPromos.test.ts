import {describe,it,expect,vi,afterEach} from 'vitest';
import {loadPromos,normalizeAds,normalizeArticles,mobileAdAfter,selectPromo} from './openRocketsPromos';
afterEach(()=>vi.unstubAllGlobals());
describe('OpenRockets Press promotions',()=>{
 it('keeps accepted creative URLs, rejects unsafe links and invalid images',()=>{
  expect(normalizeAds([
    {image_url:'https://example.test/banner.png',link_url:'https://example.test/',alt_text:'Banner'},
    {image_url:'javascript:alert(1)',link_url:'https://example.test/'},
    {image_url:'https://example.test/invalid.png',link_url:'http://example.test/'},
  ])).toEqual([{kind:'ad',image:'https://example.test/banner.png',href:'https://example.test/',title:'Banner'}]);
 });
 it('uses the magazine article permalink and author',()=>{
  expect(normalizeArticles([{views:40,title:'New science',slug:'new-science',image_url:'https://example.test/image.png',authors:{name:'Student Writer'}}])).toEqual([{kind:'article',image:'https://example.test/image.png',href:'https://mag.openrockets.com/p/new-science',title:'New science',author:'Student Writer'}]);
 });
 it('queries the same approved nonprofit and published magazine feeds',async()=>{
  const mock=vi.fn(async(_url: URL)=>Response.json([]));vi.stubGlobal('fetch',mock);
  await loadPromos();
  expect(mock).toHaveBeenCalledTimes(2);
  const urls=mock.mock.calls.map(call=>new URL(String(call[0])));
  expect(urls[0].pathname).toBe('/rest/v1/free_ads');expect(urls[0].searchParams.get('status')).toBe('eq.accepted');
  expect(urls[1].pathname).toBe('/rest/v1/articles');expect(urls[1].searchParams.get('published')).toBe('eq.true');
 });
 it('fills empty feeds with genuine house promotions and mixes both formats',()=>{
  expect(selectPromo(undefined,0).href).toBe('https://ads.openrockets.com/');
  expect(selectPromo(undefined,1).href).toBe('https://mag.openrockets.com/');
  expect([0,1,2,3].map(i=>selectPromo(undefined,i).kind)).toEqual(['ad','article','ad','ad']);
 });
 it('inserts stable, nonadjacent mobile placements at intervals of four to six cards',()=>{
  for(const shelf of ['new-releases','featured','hashtag-math']){
   const positions=Array.from({length:30},(_,i)=>i+1).filter(n=>mobileAdAfter(n-1,30,shelf));
   let last=0;
   for(const n of positions){expect(n-last).toBeGreaterThanOrEqual(4);expect(n-last).toBeLessThanOrEqual(6);last=n;}
   expect(mobileAdAfter(29,30,shelf)).toBe(false);
   expect(positions.filter(n=>n<12)).toEqual(Array.from({length:12},(_,i)=>i+1).filter(n=>mobileAdAfter(n-1,12,shelf)));
  }
 });
});
