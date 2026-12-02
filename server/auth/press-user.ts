import { db } from '../db';
import { users } from '../db/schema';
import { eq } from 'drizzle-orm';
import type { AccountsIdentity } from './accounts';

export async function ensurePressUser(identity: AccountsIdentity) {
  let [user] = await db.select().from(users).where(eq(users.id, identity.id));
  if (!user) {
    await db.insert(users).values({
      id: identity.id, displayName: identity.name, email: identity.email, role: 'contributor',
    }).onDuplicateKeyUpdate({ set: { displayName: identity.name, email: identity.email } });
    [user] = await db.select().from(users).where(eq(users.id, identity.id));
  } else if (user.displayName !== identity.name || user.email !== identity.email) {
    await db.update(users).set({displayName: identity.name, email: identity.email}).where(eq(users.id,identity.id));
    user = {...user, displayName: identity.name, email: identity.email};
  }
  if (!user) throw new Error('Press profile unavailable');
  return user;
}
