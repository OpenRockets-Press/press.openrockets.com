import { mkdir, writeFile } from 'node:fs/promises';
const url='https://cdn.pixabay.com/animation/2023/08/11/21/18/21-18-05-265_512.gif';
let last;
for(let attempt=0;attempt<3;attempt++){
  try{
    const r=await fetch(url,{signal:AbortSignal.timeout(20000)});
    if(!r.ok)throw Error('GIF download HTTP '+r.status);
    const bytes=Buffer.from(await r.arrayBuffer());
    if(bytes.length<20||bytes.length>10*1024*1024||!/^GIF8[79]a$/.test(bytes.subarray(0,6).toString('ascii')))throw Error('Invalid GIF response');
    await mkdir('public/brand',{recursive:true});
    await writeFile('public/brand/press-loading.gif',bytes);
    console.log('Verified and saved requested loader GIF: '+bytes.length+' bytes');
    process.exit(0);
  }catch(err){last=err;if(attempt<2)await new Promise(resolve=>setTimeout(resolve,1000*(attempt+1)))}
}
throw last;
