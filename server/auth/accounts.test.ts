// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';
import { Hono } from 'hono';
import { createAuthRouter, normalizeIdentity, safeReturn, verifyAccounts, getAccountsToken } from './accounts';
const raw={id:123,name:'Test Writer',email:'writer@example.test',status:'active',email_verified_at:'2026-01-01',profile:{date_of_birth:'2005-02-01',avatar_url:'/storage/avatars/123/photo.png'}};
const identity=normalizeIdentity(raw)!;
function appFor(provision=vi.fn(async()=>{}),verify=vi.fn(async()=>({identity}))){
 const app=new Hono();app.route('/api/auth',createAuthRouter(provision,verify));return {app,provision,verify};
}
async function begin(app:Hono,returnTo='/hashtag/Research?q=math#latest'){
 const start=await app.request('https://press.openrockets.com/api/auth/start?'+new URLSearchParams({returnTo}));
 expect(start.status).toBe(303);
 const login=new URL(start.headers.get('Location')!);
 expect(login.origin).toBe('https://accounts.openrockets.com');
 const callback=new URL(login.searchParams.get('redirect_uri')!);
 const cookie=start.headers.getSetCookie()[0];
 expect(cookie).toMatch(/__Host-orp_sso_[a-f0-9]{48}=/);
 expect(cookie).toContain('HttpOnly');expect(cookie).toContain('Secure');expect(cookie).toContain('Path=/');
 callback.searchParams.set('token','or_at_fixture');
 return {callback,cookie:cookie.split(';')[0]};
}
describe('Press Accounts SSO',()=>{
 it('preserves local routes and rejects external or authentication URLs',()=>{
  expect(safeReturn('/hashtag/Research?q=math#latest')).toBe('/hashtag/Research?q=math#latest');
  for(const value of ['//evil.example','https://evil.example','/\\evil.example','/api/auth/start','/login','/register','/\r\nLocation: https://evil.example']) expect(safeReturn(value)).toBe('/');
 });
 it('normalizes the verified profile and only accepts Accounts-owned avatar paths',()=>{
  expect(identity.avatarUrl).toBe('https://accounts.openrockets.com/storage/avatars/123/photo.png');
  expect(normalizeIdentity({...raw,profile:{avatar_url:'https://evil.example/photo.png'}})?.avatarUrl).toBeUndefined();
  expect(normalizeIdentity({...raw,profile:{avatar_url:'/storage/avatars/456/photo.png'}})?.avatarUrl).toBeUndefined();
  expect(normalizeIdentity({...raw,email_verified_at:null})).toBeNull();
  expect(normalizeIdentity({...raw,status:'suspended'})).toBeNull();
  expect(normalizeIdentity({...raw,profile:{parental_consent_required:true,parental_consent_status:'pending'}})).toBeNull();
 });
 it('validates an opaque credential on the current Accounts host, not the legacy host',async()=>{
  const requestFetch=vi.fn(async()=>Response.json(raw));
  expect(await verifyAccounts('or_at_fixture',requestFetch as typeof fetch)).toEqual({identity});
  expect(requestFetch).toHaveBeenCalledWith('https://accounts.openrockets.com/api/auth/me',expect.objectContaining({headers:{Authorization:'Bearer or_at_fixture',Accept:'application/json'},redirect:'error'}));
  expect(await verifyAccounts('or_at_fixture',vi.fn(async()=>Response.json({},{status:401})) as typeof fetch)).toEqual({error:'invalid'});
  expect(await verifyAccounts('or_at_fixture',vi.fn(async()=>new Response('<html>error</html>',{status:403})) as typeof fetch)).toEqual({error:'unavailable'});
 });
 it('requires bound state and never forwards tokens to the returned page',async()=>{
  const {app,provision,verify}=appFor();
  const {callback,cookie}=await begin(app);
  const rejected=await app.request(callback.href);
  expect(rejected.headers.get('Location')).toBe('/?auth_error=1');
  expect(verify).not.toHaveBeenCalled();
  const response=await app.request(callback.href,{headers:{Cookie:cookie}});
  expect(response.status).toBe(303);
  expect(response.headers.get('Location')).toBe('/hashtag/Research?q=math#latest');
  expect(provision).toHaveBeenCalledWith(identity);
  const session=response.headers.getSetCookie().find(c=>c.startsWith('__Host-orp_accounts='));
  expect(session).toContain('HttpOnly');expect(session).toContain('Secure');expect(session).toContain('SameSite=Lax');
  expect(await response.text()).not.toContain('or_at_fixture');
 });
 it('rejects an altered return destination and creates no session on storage failure',async()=>{
  const {app,provision,verify}=appFor();
  const {callback,cookie}=await begin(app);
  callback.searchParams.set('returnTo','/publish');
  const altered=await app.request(callback.href,{headers:{Cookie:cookie}});
  expect(altered.headers.get('Location')).toBe('/?auth_error=1');
  expect(verify).not.toHaveBeenCalled();
  const next=await begin(app);
  provision.mockRejectedValueOnce(new Error('database unavailable'));
  const failed=await app.request(next.callback.href,{headers:{Cookie:next.cookie}});
  expect(failed.headers.get('X-OpenRockets-Auth-Error')).toBe('press_profile_unavailable');
  expect(failed.headers.getSetCookie().some(c=>c.startsWith('__Host-orp_accounts='))).toBe(false);
 });
 it('protects cookie-authenticated writes and sign-out against foreign origins',async()=>{
  const {app}=appFor();app.post('/write',c=>c.json({authorized:!!getAccountsToken(c)}));
  const cookie='__Host-orp_accounts=or_at_fixture';
  for(const origin of ['https://evil.example','https://mag.openrockets.com']){
   expect(await (await app.request('https://press.openrockets.com/write',{method:'POST',headers:{Cookie:cookie,Origin:origin}})).json()).toEqual({authorized:false});
   expect((await app.request('https://press.openrockets.com/api/auth/logout',{method:'POST',headers:{Origin:origin}})).status).toBe(403);
  }
  expect(await (await app.request('https://press.openrockets.com/write',{method:'POST',headers:{Cookie:cookie,Origin:'https://press.openrockets.com'}})).json()).toEqual({authorized:true});
  const logout=await app.request('https://press.openrockets.com/api/auth/logout',{method:'POST',headers:{Origin:'https://press.openrockets.com'}});
  expect(logout.status).toBe(200);
  expect(logout.headers.get('Set-Cookie')).toContain('Max-Age=0');
 });
});
