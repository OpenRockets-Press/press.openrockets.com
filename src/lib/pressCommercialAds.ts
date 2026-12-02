// Existing OpenRockets publisher inventory; third-party scripts run only inside a sandbox.
export type AdUnit={key:string;width:number;height:number;native?:boolean};
const bannerUnits:AdUnit[]=[
 {key:'420feb9701a9922cd8538546b23cea2b',width:728,height:90},
 {key:'11d1080a110803a90f3c7f0520f35227',width:468,height:60},
 {key:'024af405dcb2d4af2e5d497869257276',width:320,height:50},
];
export const nativeUnit:AdUnit={key:'5f2d73b7042d74ec77649b69243878fa',width:1200,height:320,native:true};
export function bannerForWidth(width:number){return bannerUnits.find(unit=>unit.width<=width);}
export function publicAdRoute(path:string){return path==='/'||/^\/(?:hashtag|books|about)(?:\/|$)/.test(path);}
export function advertisingAllowed(consent:unknown,gpc:boolean){
 if(gpc||!consent||typeof consent!=='object')return false;
 const c=consent as {userAccepted?:boolean;acceptedLevels?:{targeting?:boolean}};
 return c.userAccepted===true&&c.acceptedLevels?.targeting===true;
}
export function nativeFrameUrl(token:string){
 if(!/^[a-zA-Z0-9-]{1,80}$/.test(token))throw new Error('Invalid ad frame');
 return '/ad-frames/native?token='+encodeURIComponent(token);
}
export function frameDocument(unit:AdUnit,token:string){
 if(!/^[a-f0-9]{32}$/.test(unit.key)||!(/^[a-zA-Z0-9-]+$/.test(token)))throw new Error('Invalid ad frame');
 const url='https://bauval.org/'+(unit.native?'21':'22')+'/'+unit.key;
 const config=unit.native?'<div id="container-'+unit.key+'"></div>':'<script>var atOptions='+JSON.stringify({key:unit.key,format:'iframe',height:unit.height,width:unit.width,params:{}})+';<\/script>';
 const monitor='<script>(()=>{const token='+JSON.stringify(token)+
 ';function check(){const root=document.querySelector("div[id^=container-]")||document.body;const filled=Array.from(root.querySelectorAll("iframe,img,a[href]")).some(e=>{const r=e.getBoundingClientRect();return r.width>20&&r.height>20});if(!filled)return;const height=Math.min(1800,Math.max(1,Math.ceil(root.getBoundingClientRect().height),root.scrollHeight));parent.postMessage({source:"press-commercial-ad",token,height},"*")}const observer=new MutationObserver(check);observer.observe(document.body,{childList:true,subtree:true,attributes:true});window.addEventListener("load",check);setInterval(check,700);check();})();<\/script>';
 return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body{margin:0;padding:0;background:transparent}body{width:100%;overflow-x:hidden}iframe{border:0;display:block;margin:auto}</style></head><body>'+config+'<script data-cfasync="false" '+(unit.native?'async ':'')+'src="'+url+'"><\/script>'+monitor+'</body></html>';
}
