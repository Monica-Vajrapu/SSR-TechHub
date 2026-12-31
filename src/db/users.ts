import { and, eq, or, sql } from 'drizzle-orm';
import { ensurePostgresSchema, getPostgresDb } from './index.ts';
import { users } from './schema.ts';

export interface PostgresUserInput {
  uid: string;
  email: string;
  name?: string;
  studentIdCode?: string | null;
}

export async function getOrCreateFirebaseUser(input: PostgresUserInput) {
  await ensurePostgresSchema();
  const db = getPostgresDb();
  const email = input.email.trim().toLowerCase();
  const displayName = (input.name?.trim() || email.split('@')[0] || 'Student').slice(0, 80);

  try {
    const existingByUid = await db
      .select()
      .from(users)
      .where(eq(users.uid, input.uid))
      .limit(1);

    if (existingByUid[0]) {
      if (email && existingByUid[0].email !== email) {
        const updated = await db
          .update(users)
          .set({ email })
          .where(eq(users.uid, input.uid))
          .returning();
        return updated[0] ?? existingByUid[0];
      }
      return existingByUid[0];
    }

    if (email) {
      const existingByEmail = await db
        .select()
        .from(users)
        .where(sql`lower(${users.email}) = ${email}`)
        .limit(1);

      if (existingByEmail[0]) {
        const linked = await db
          .update(users)
          .set({ uid: input.uid })
          .where(eq(users.id, existingByEmail[0].id))
          .returning();
        return linked[0] ?? existingByEmail[0];
      }
    }

    const inserted = await db
      .insert(users)
      .values({
        uid: input.uid,
        name: displayName,
        email: email || null,
        passwordHash: '',
        role: 'student',
        studentType: 'online',
        studentIdCode: input.studentIdCode ?? null,
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: { email: email || null },
      })
      .returning();

    return inserted[0];
  } catch (error) {
    console.error('Database user upsert failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function syncStudentAccountToPostgres(account: {
  name: string;
  email: string;
  phone?: string | null;
  passwordHash: string;
  role: 'student' | 'admin';
  studentType?: 'online' | 'in_person';
  studentIdCode?: string | null;
}) {
  await ensurePostgresSchema();
  const db = getPostgresDb();
  const email = account.email.trim().toLowerCase();
  const phone = account.phone?.trim() || null;

  try {
    const matchExpr = phone
      ? or(sql`lower(${users.email}) = ${email}`, eq(users.phone, phone))
      : sql`lower(${users.email}) = ${email}`;

    const existing = await db.select().from(users).where(matchExpr).limit(1);
    if (existing[0]) {
      const updated = await db
        .update(users)
        .set({
          name: account.name,
          email,
          phone: phone ?? existing[0].phone,
          ...(account.passwordHash ? { passwordHash: account.passwordHash } : {}),
          studentType: account.studentType ?? existing[0].studentType,
          ...(account.studentIdCode && !existing[0].studentIdCode
            ? { studentIdCode: account.studentIdCode }
            : {}),
        })
        .where(eq(users.id, existing[0].id))
        .returning();
      return updated[0] ?? existing[0];
    }

    const result = await db
      .insert(users)
      .values({
        name: account.name,
        email,
        phone,
        passwordHash: account.passwordHash,
        role: account.role,
        studentType: account.studentType ?? 'online',
        studentIdCode: account.studentIdCode ?? null,
      })
      .returning();
    return result[0];
  } catch (error) {
    console.error('Database account sync failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function getPostgresUserByEmail(email: string) {
  await ensurePostgresSchema();
  const db = getPostgresDb();
  try {
    const rows = await db
      .select()
      .from(users)
      .where(sql`lower(${users.email}) = ${email.trim().toLowerCase()}`)
      .limit(1);
    return rows[0] ?? null;
  } catch (error) {
    console.error('Database user lookup failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function getPostgresUserByIdentifier(
  identifierRaw: string,
  normalizedPhone: string
) {
  await ensurePostgresSchema();
  const db = getPostgresDb();
  const cleanEmail = identifierRaw.trim().toLowerCase();
  const cleanPhone = normalizedPhone.trim();
  try {
    const matchExpr = cleanPhone
      ? or(sql`lower(${users.email}) = ${cleanEmail}`, eq(users.phone, cleanPhone))
      : sql`lower(${users.email}) = ${cleanEmail}`;

    const rows = await db
      .select()
      .from(users)
      .where(and(eq(users.role, 'student'), matchExpr))
      .limit(1);
    return rows[0] ?? null;
  } catch (error) {
    console.error('Database student lookup failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function updatePostgresStudentPassword(
  email: string | null,
  phone: string | null,
  passwordHash: string
) {
  const cleanEmail = email?.trim().toLowerCase() || '';
  const cleanPhone = phone?.trim() || '';
  if (!cleanEmail && !cleanPhone) return;
  await ensurePostgresSchema();
  const db = getPostgresDb();
  try {
    const matchExpr =
      cleanEmail && cleanPhone
        ? or(sql`lower(${users.email}) = ${cleanEmail}`, eq(users.phone, cleanPhone))
        : cleanEmail
          ? sql`lower(${users.email}) = ${cleanEmail}`
          : eq(users.phone, cleanPhone);

    await db
      .update(users)
      .set({ passwordHash, resetRequestedAt: null })
      .where(and(eq(users.role, 'student'), matchExpr));
  } catch (error) {
    console.error('Database password update failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function deletePostgresStudentByEmailOrPhone(
  email: string | null,
  phone: string | null
) {
  const cleanEmail = email?.trim().toLowerCase() || '';
  const cleanPhone = phone?.trim() || '';
  if (!cleanEmail && !cleanPhone) return;
  await ensurePostgresSchema();
  const db = getPostgresDb();
  try {
    const matchExpr =
      cleanEmail && cleanPhone
        ? or(sql`lower(${users.email}) = ${cleanEmail}`, eq(users.phone, cleanPhone))
        : cleanEmail
          ? sql`lower(${users.email}) = ${cleanEmail}`
          : eq(users.phone, cleanPhone);

    await db.delete(users).where(and(eq(users.role, 'student'), matchExpr));
  } catch (error) {
    console.error('Database student delete failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}
