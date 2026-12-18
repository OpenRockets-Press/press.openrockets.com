import { licenseBrand, type LicenseBrandVariant } from "@/lib/licenseBrand";
export function LicenseMark({license,variant="label",link=true}:{license:unknown;variant?:LicenseBrandVariant;link?:boolean}){
  const brand=licenseBrand(license,variant);
  if(!brand)return null;
  const image=<img src={brand.src} alt={brand.name} />;
  return link?<a className="press-license-mark" data-license={brand.key} data-variant={variant} href={brand.href} target="_blank" rel="noopener noreferrer">{image}</a>:<span className="press-license-mark" data-license={brand.key} data-variant={variant}>{image}</span>;
}
