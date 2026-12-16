import {describe,it,expect} from 'vitest';
import {buildBannerSlides,isFeaturedPhoto,MIN_FEATURED_VIEW_MS} from './homeBannerSlides';
const photo=(pubId:string,viewCount:number,imageKey='uploads/a/photo.jpg',status='published')=>({pubId,title:'Photo '+pubId,subtitle:'Description',authorName:'Creator',imageKey,status,viewCount});
const promos=[{src:'/a.png',alt:'A'},{src:'/b.png',alt:'B'}];
describe('Press archive banner',()=>{
 it('interleaves original promotions with unique published photos by popularity',()=>{
   const items=buildBannerSlides(promos,[photo('first',2),photo('popular',100),photo('popular',50),photo('pdf',500,'uploads/a/paper.pdf'),photo('draft',500,'uploads/a/photo.jpg','pending_review')]);
   expect(items.map(x=>x.id)).toEqual(['promo:/a.png','photo:popular','promo:/b.png','photo:first']);
   const featured=items[1];
   if(featured.kind!=='photo')throw Error('Missing featured photo');
   expect(featured.href).toBe('/artifacts/photo-popular-popular');
   expect(featured.src).toBe('/api/storage/fetch/uploads/a/photo.jpg');
 });
 it('rejects PDF covers, unpublished and malformed records',()=>{
   expect(isFeaturedPhoto(photo('p',1,'paper.pdf'))).toBe(false);
   expect(isFeaturedPhoto(photo('p',1,'../photo.jpg'))).toBe(false);
   expect(isFeaturedPhoto(photo('p',1,'photo.png','pending_review'))).toBe(false);
   expect(isFeaturedPhoto(photo('p',1,'photo.WEBP'))).toBe(true);
   expect(buildBannerSlides(promos,[]).map(x=>x.kind)).toEqual(['promo','promo']);
   expect(MIN_FEATURED_VIEW_MS).toBe(2000);
 });
});
