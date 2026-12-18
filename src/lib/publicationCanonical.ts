type PublicationIdentity = {publisherId?:unknown;shortId?:unknown;status?:unknown};
export function scienteenArtifactUrl(publication:PublicationIdentity|null|undefined):string|undefined {
  if(publication?.publisherId!=="scienteen"||publication.status!=="published"||typeof publication.shortId!=="string"||! /^[A-Za-z0-9]{7}$/.test(publication.shortId))return undefined;
  return "https://scienteen.com/"+publication.shortId;
}
export function pressArtifactRedirect(hostname:string,publication:PublicationIdentity|null|undefined){
  return hostname.toLowerCase()==="press.openrockets.com"?scienteenArtifactUrl(publication):undefined;
}
export function publicationIdFromSlug(slug:unknown):string|undefined{
  if(typeof slug!=="string")return undefined;
  const id=slug.split("-").pop();
  return id&&/^[A-Za-z0-9]{1,50}$/.test(id)?id:undefined;
}
