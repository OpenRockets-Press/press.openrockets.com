import { pressAssetUrl } from "./pressAssetUrl";
export type LicenseBrandKey = "beaver" | "kangaroo" | "hummingbird" | "maple" | "cc" | "cc-by-nc-nd";
export type LicenseBrandVariant = "badge" | "label" | "icon";
const aliases: Record<string,LicenseBrandKey> = {
  ORP_BEAVER:"beaver",BEAVER:"beaver",ORP_KANGAROO:"kangaroo",KANGAROO:"kangaroo",
  ORP_EAGLE:"hummingbird",EAGLE:"hummingbird",ORP_HUMMINGBIRD:"hummingbird",HUMMINGBIRD:"hummingbird",
  MAPLE:"maple",ORP_MAPLE:"maple",CC:"cc",CC_BY_NC_ND:"cc-by-nc-nd"
};
export function licenseBrand(value:unknown,variant:LicenseBrandVariant="label"){
  if(typeof value!=="string")return undefined;
  const key=aliases[value.toUpperCase()];
  if(!key)return undefined;
  if(key==="cc"||key==="cc-by-nc-nd"){
    return {key,name:key==="cc"?"Creative Commons":"Creative Commons BY-NC-ND",src:pressAssetUrl("/brand/licences/creativecommons_usethisforall.png"),href:key==="cc"?"https://creativecommons.org/licenses/by/4.0/":"https://creativecommons.org/licenses/by-nc-nd/4.0/"};
  }
  const name=key==="maple"?"OpenRockets MAPLE":"OpenRockets "+key[0].toUpperCase()+key.slice(1)+" License";
  return {key,name,src:pressAssetUrl("/brand/licences/retro/"+key+"-"+variant+".png"),href:key==="maple"?"https://opensource.openrockets.com/":"https://press.openrockets.com/licenses/"+key};
}
