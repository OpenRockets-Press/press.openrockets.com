import type { Context, Next } from 'hono';
import { getAccountsToken, verifyAccounts } from '../auth/accounts';
import { ensurePressUser } from '../auth/press-user';

export async function authMiddleware(c: Context, next: Next) {
  const token = getAccountsToken(c);
  if (!token) return c.json({success:false,error:{code:'UNAUTHORIZED',message:'Sign in required'}},401);
  const result = await verifyAccounts(token);
  if (!result.identity) return c.json({success:false,error:{code:result.error==='unavailable'?'ACCOUNTS_UNAVAILABLE':'UNAUTHORIZED',message:'Account session unavailable'}},result.error==='unavailable'?503:401);
  try {
    const user = await ensurePressUser(result.identity);
    if (user.isSuspended) return c.json({success:false,error:{code:'FORBIDDEN',message:'Account suspended'}},403);
    c.set('user', user);
  } catch { return c.json({success:false,error:{code:'PRESS_PROFILE_UNAVAILABLE',message:'Profile unavailable'}},503); }
  await next();
}
