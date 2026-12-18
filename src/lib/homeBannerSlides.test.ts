import {describe,it,expect} from 'vitest';
import {buildBannerSlides,isFeaturedPhoto,MIN_FEATURED_VIEW_MS,SLIDE_INTERVAL_MS} from './homeBannerSlides';
const photo=(pubId:string,viewCount:number,imageKey='uploads/a/photo.jpg',status='published')=>({pubId,title:'Photo '+pubId,subtitle:'Description',authorName:'Creator',imageKey,status,viewCount});
describe('Press archive banner',()=>{
 it('starts with the most popular unique published photo and includes only archive photos',()=>{
   const items=buildBannerSlides([photo('first',2),photo('popular',100),photo('popular',50),photo('pdf',500,'uploads/a/paper.pdf'),photo('draft',500,'uploads/a/photo.jpg','pending_review')]);
   expect(items.map(x=>x.id)).toEqual(['photo:popular','photo:first']);
   const featured=items[0];
   expect(featured.href).toBe('/artifacts/photo-popular-popular');
   expect(featured.src).toBe('/api/storage/fetch/uploads/a/photo.jpg');
   expect(items.every(item=>item.kind==='photo')).toBe(true);
 });
 it('rejects PDF covers, unpublished and malformed records without promotional fallbacks',()=>{
   expect(isFeaturedPhoto(photo('p',1,'paper.pdf'))).toBe(false);
   expect(isFeaturedPhoto(photo('p',1,'../photo.jpg'))).toBe(false);
   expect(isFeaturedPhoto(photo('p',1,'photo.png','pending_review'))).toBe(false);
   expect(isFeaturedPhoto(photo('p',1,'photo.WEBP'))).toBe(true);
   expect(buildBannerSlides([])).toEqual([]);
   expect(buildBannerSlides([{src:'/brand/static/wp-content/slide0.png',alt:'House banner'}])).toEqual([]);
   expect(MIN_FEATURED_VIEW_MS).toBe(2000);
   expect(SLIDE_INTERVAL_MS).toBe(4000);
 });
 it('limits the slideshow to ten unique published photos',()=>{
   const slides=buildBannerSlides(Array.from({length:15},(_,i)=>photo('p'+i,i)));
   expect(slides).toHaveLength(10);
   expect(slides[0].id).toBe('photo:p14');
 });
});
