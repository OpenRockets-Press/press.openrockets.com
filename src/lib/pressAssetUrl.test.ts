import {describe,it,expect} from "vitest";
import {pressAssetUrl,publicationAvatarUrl,PRESS_ASSET_ORIGIN} from "./pressAssetUrl";

describe("publisher mirror public assets",()=>{
 it("uses the original Press origin for logos, icons, footer configuration and samples",()=>{
  for(const hostname of ["scienteen.com","press.openrockets.com","publisher.example"]){
   for(const path of ["/brand/welcomepage2.png","/brand/views_icon.png","/brand/account-avatar.svg","/brand/licences/beaver,png.png","/brand/communities/sdg-3.png","/config/publishers.json","/paper_clip_3d.png","/728472842748274.mp4","/sample1.pdf"]){
    expect(pressAssetUrl(path,hostname)).toBe(PRESS_ASSET_ORIGIN+path);
   }
  }
 });
 it("preserves local development and external assets",()=>{
  expect(pressAssetUrl("/brand/logo.png","localhost")).toBe("/brand/logo.png");
  expect(pressAssetUrl("https://accounts.openrockets.com/storage/avatars/123/photo.png","scienteen.com")).toBe("https://accounts.openrockets.com/storage/avatars/123/photo.png");
  expect(pressAssetUrl("blob:example","scienteen.com")).toBe("blob:example");
 });
 it("rejects email placeholders and invalid author avatar URLs",()=>{
  expect(publicationAvatarUrl("author@example.test")).toBeUndefined();
  expect(publicationAvatarUrl("javascript:alert(1)")).toBeUndefined();
  expect(publicationAvatarUrl("//external.example/photo.png")).toBeUndefined();
  expect(publicationAvatarUrl("https://accounts.openrockets.com/storage/avatars/123/photo.png")).toBe("https://accounts.openrockets.com/storage/avatars/123/photo.png");
 });
});
