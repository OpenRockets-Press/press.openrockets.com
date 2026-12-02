// Offline editorial import. Run only on the authorized VPS, never expose via HTTP.
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { createHash, randomUUID } from 'node:crypto';
import { eq } from 'drizzle-orm';
import { GetObjectCommand } from '@aws-sdk/client-s3';
import { db } from '../server/db';
import { users, publications, auditLogs } from '../server/db/schema';
import { uploadToStorage, s3Client, BUCKET_NAME } from '../server/storage/s3';

const EMAIL='research-research-fallback@openrockets.com';
const ACTOR='editorial-service:press-managed-import';
const licenses=['ORP_BEAVER','ORP_EAGLE','ORP_KANGAROO'] as const;
type License=typeof licenses[number];
const approved=[
 {file:'01-epilepsy-stigma.pdf',hash:'8bc5cda409c528c840852db0d5ee9930f0e556b6bc279de0ab355df9e55239dd',authors:['R. Nandakishore']},
 {file:'02-epilepsy-biological-mechanisms.pdf',hash:'4a7246b33cb1eabde7bc32aafd61063696d371f7d96e3badd53b19bbb161d605',authors:['Ishani Mazumder','Charlotte Atkins']},
];
const sha=(value:Buffer|string)=>createHash('sha256').update(value).digest('hex');
async function main(){
 const [directory,...selected]=process.argv.slice(2);
 if(!directory||selected.length!==2||!selected.every(x=>licenses.includes(x as License)))throw Error('Both publication licenses must be explicitly selected.');
 if(!process.env.DATABASE_URL||!process.env.S3_ENDPOINT||!process.env.S3_ACCESS_KEY_ID||!process.env.S3_SECRET_ACCESS_KEY)throw Error('Production database or object storage configuration is missing.');
 const {papers}=JSON.parse(await readFile(resolve(directory,'submission-metadata.json'),'utf8'));
 const {hashtags}=JSON.parse(await readFile('public/config/hashtags.json','utf8'));
 const {publishers}=JSON.parse(await readFile('public/config/publishers.json','utf8'));
 if(!Array.isArray(papers)||papers.length!==2||!publishers.some((p:any)=>p.id==='scienteen'&&p.isInternal))throw Error('Unexpected import manifest or publisher');
 const records=[];
 for(let i=0;i<approved.length;i++){
  const source=approved[i],p=papers[i],license=selected[i] as License;
  const bytes=await readFile(resolve(directory,source.file));
  if(bytes.length>2_000_000||bytes.subarray(0,5).toString()!=='%PDF-'||sha(bytes)!==source.hash)throw Error('Original PDF integrity check failed');
  if(p.packet_file!==source.file||p.first_author!==source.authors[0]||JSON.stringify(p.authors)!==JSON.stringify(source.authors)||typeof p.title!=='string'||!p.title.trim()||p.title.length>200||typeof p.abstract!=='string'||p.abstract.length>8000||typeof p.subtitle!=='string'||p.subtitle.length>600||p.publisherId!=='scienteen'||JSON.stringify(p.communities)!=='["sdg-3"]'||!Array.isArray(p.tags)||p.tags.length>10)throw Error('Manifest validation failed');
  const tags=p.tags.map((t:any)=>{const found=hashtags.find((h:any)=>h.id===t.id&&h.name===t.name);if(!found)throw Error('Unknown hashtag');return found;});
  const authorId='editorial-author:'+sha(source.authors[0]).slice(0,24);
  const pubId=source.hash.slice(0,16),shortId=source.hash.slice(16,23);
  const key='editorial-imports/'+source.hash+'.pdf';
  const abstract='Authors: '+source.authors.join('; ')+'.\nAffiliation: '+String(p.affiliation).slice(0,255)+'.\n\n'+p.abstract;
  const [existing]=await db.select().from(publications).where(eq(publications.pubId,pubId)).limit(1);
  if(existing&&(existing.authorId!==authorId||existing.fileStorageKey!==key||existing.title!==p.title||existing.license!==license))throw Error('Existing publication differs; no overwrite performed.');
  const [short]=await db.select({pubId:publications.pubId}).from(publications).where(eq(publications.shortId,shortId)).limit(1);
  if(short&&short.pubId!==pubId)throw Error('Short link collision; no overwrite performed.');
  records.push({source,bytes,license,authorId,pubId,shortId,key,abstract,tags,title:p.title,subtitle:p.subtitle,existing});
 }
 // Deterministic keys make a retry safe. Confirm stored bytes, not just an HTTP success.
 for(const r of records){
  await uploadToStorage(r.key,r.bytes,'application/pdf');
  const result=await s3Client.send(new GetObjectCommand({Bucket:BUCKET_NAME,Key:r.key}));
  if(!result.Body||sha(Buffer.from(await result.Body.transformToByteArray()))!==r.source.hash)throw Error('Object storage readback did not match original PDF');
 }
 await db.transaction(async tx=>{
  async function managedIdentity(id:string,displayName:string){
   const [user]=await tx.select().from(users).where(eq(users.id,id)).limit(1);
   if(user){if(user.displayName!==displayName||user.email!==EMAIL||user.role!=='contributor'||user.isSuspended)throw Error('Managed record conflict');return;}
   // The Accounts verifier accepts numeric IDs only. These nonnumeric attribution
   // records cannot sign in and receive no password, DOB, or verification flags.
   await tx.insert(users).values({id,displayName,email:EMAIL,role:'contributor'});
  }
  await managedIdentity(ACTOR,'OpenRockets Press editorial import');
  for(const r of records){
   await managedIdentity(r.authorId,r.source.authors[0]);
   if(r.existing)continue;
   await tx.insert(publications).values({
    pubId:r.pubId,shortId:r.shortId,authorId:r.authorId,title:r.title,subtitle:r.subtitle,abstract:r.abstract,
    type:'research_paper',license:r.license,status:'pending_review',division:'artifacts',publisherId:'scienteen',
    fileStorageKey:r.key,extraFiles:JSON.stringify([r.key]),tags:JSON.stringify(r.tags),communities:JSON.stringify(['sdg-3']),
    links:'[]',submittedAt:new Date(),
   });
   await tx.insert(auditLogs).values({id:randomUUID(),actorId:ACTOR,action:'managed_editorial_submission',targetId:r.pubId,metadata:JSON.stringify({sourceSha256:r.source.hash,authors:r.source.authors,license:r.license,contact:EMAIL,method:'operator-import'})});
  }
 });
 for(const r of records){
  const [verified]=await db.select().from(publications).where(eq(publications.pubId,r.pubId)).limit(1);
  if(!verified||verified.fileStorageKey!==r.key||verified.authorId!==r.authorId)throw Error('Publication readback failed');
  console.log(JSON.stringify({publicationId:r.pubId,shortId:r.shortId,status:verified.status}));
 }
}
main().then(()=>process.exit(0)).catch(()=>{console.error('Editorial import failed; inspect restricted VPS diagnostics. No secrets printed.');process.exit(1)});
