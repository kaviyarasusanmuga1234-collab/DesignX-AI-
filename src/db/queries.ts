import { and, desc, eq } from 'drizzle-orm';
import { db } from './index.ts';
import { aiChatThreads, designProjects, researchNotes, users } from './schema.ts';

export interface AuthUserProfile {
  uid: string;
  email?: string | null;
  name?: string | null;
  picture?: string | null;
}

function isTransientDbError(err: unknown): boolean {
  const e = err as { code?: string; message?: string; cause?: { code?: string; message?: string } };
  const code = e?.code || e?.cause?.code || '';
  const msg = `${e?.message || ''} ${e?.cause?.message || ''}`.toLowerCase();
  return (
    ['ECONNRESET', 'ETIMEDOUT', 'EPIPE', 'ECONNREFUSED', '57P01', '57P03', '08006', '08003', '08001'].includes(
      code
    ) ||
    msg.includes('timeout') ||
    msg.includes('terminated') ||
    msg.includes('connection') ||
    msg.includes('starting up')
  );
}

async function withDbRetry<T>(fn: () => Promise<T>, retries = 2): Promise<T> {
  let lastErr: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      if (attempt < retries && isTransientDbError(err)) {
        await new Promise((resolve) => setTimeout(resolve, 400 * (attempt + 1)));
        continue;
      }
      throw err;
    }
  }
  throw lastErr;
}

export async function getOrCreateUser(profile: AuthUserProfile) {
  const firebaseUid = String(profile.uid || '').slice(0, 128);
  const email = profile.email ? String(profile.email).slice(0, 255) : null;
  const displayName = profile.name ? String(profile.name).slice(0, 255) : null;
  const photoUrl = profile.picture ? String(profile.picture) : null;

  return withDbRetry(async () => {
    const [user] = await db
      .insert(users)
      .values({
        firebaseUid,
        email,
        displayName,
        photoUrl,
      })
      .onConflictDoUpdate({
        target: users.firebaseUid,
        set: {
          email,
          displayName,
          photoUrl,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  });
}

export async function listUserProjects(firebaseUid: string) {
  const rows = await db
    .select()
    .from(designProjects)
    .where(eq(designProjects.userId, firebaseUid))
    .orderBy(desc(designProjects.updatedAt))
    .limit(50);
  return rows.map((r) => r.payload);
}

export async function upsertUserProject(
  firebaseUid: string,
  projectId: string,
  name: string,
  payload: unknown
) {
  const [row] = await db
    .insert(designProjects)
    .values({
      id: projectId,
      userId: firebaseUid,
      name,
      payload,
      updatedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: designProjects.id,
      set: {
        name,
        payload,
        updatedAt: new Date(),
      },
    })
    .returning();
  return row.payload;
}

export async function deleteUserProject(firebaseUid: string, projectId: string) {
  await db
    .delete(designProjects)
    .where(and(eq(designProjects.id, projectId), eq(designProjects.userId, firebaseUid)));
}

export async function saveResearchNote(
  firebaseUid: string,
  topic: string,
  summary: string,
  sources: unknown
) {
  const [row] = await db
    .insert(researchNotes)
    .values({
      userId: firebaseUid,
      topic,
      summary,
      sources,
    })
    .returning();
  return row;
}

export async function listResearchNotes(firebaseUid: string) {
  return db
    .select()
    .from(researchNotes)
    .where(eq(researchNotes.userId, firebaseUid))
    .orderBy(desc(researchNotes.createdAt))
    .limit(20);
}

export async function saveChatThread(
  firebaseUid: string,
  title: string,
  model: string,
  messages: unknown
) {
  const [row] = await db
    .insert(aiChatThreads)
    .values({
      userId: firebaseUid,
      title,
      model,
      messages,
      updatedAt: new Date(),
    })
    .returning();
  return row;
}
