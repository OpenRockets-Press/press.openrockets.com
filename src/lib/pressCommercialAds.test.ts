// @vitest-environment node
import {describe,it,expect} from 'vitest';
import {advertisingAllowed,bannerForWidth,frameDocument,nativeUnit,publicAdRoute} from './pressCommercialAds';
describe('Press commercial placements',()=>{
 it('chooses the largest original banner that fits without clipping',()=>{
  expect(bannerForWidth(900)?.width).toBe(728);
  expect(bannerForWidth(600)?.width).toBe(468);
  expect(bannerForWidth(340)?.width).toBe(320);
  expect(bannerForWidth(300)).toBeUndefined();
 });
 it('uses existing publisher tags, isolated in a parser-loaded document',()=>{
  const native=frameDocument(nativeUnit,'fixture');
  expect(native).toContain('container-5f2d73b7042d74ec77649b69243878fa');
  expect(native).toContain('https://bauval.org/21/5f2d73b7042d74ec77649b69243878fa');
  const banner=frameDocument(bannerForWidth(320)!,'fixture');
  expect(banner).toContain('"height":50');
  expect(banner).toContain('"width":320');
  expect(banner).toContain('https://bauval.org/22/024af405dcb2d4af2e5d497869257276');
 });
 it('requires targeting consent and respects GPC',()=>{
  expect(advertisingAllowed({userAccepted:true,acceptedLevels:{targeting:true}},false)).toBe(true);
  expect(advertisingAllowed({userAccepted:true,acceptedLevels:{targeting:true}},true)).toBe(false);
  expect(advertisingAllowed({userAccepted:false,acceptedLevels:{targeting:true}},false)).toBe(false);
  expect(advertisingAllowed({userAccepted:true,acceptedLevels:{}},false)).toBe(false);
 });
 it('excludes private account and editing routes',()=>{
  for(const p of ['/','/hashtag/Neuroscience','/books','/about'])expect(publicAdRoute(p)).toBe(true);
  for(const p of ['/login','/publish','/profile','/admin','/api/auth/start','/submissions'])expect(publicAdRoute(p)).toBe(false);
 });
});
