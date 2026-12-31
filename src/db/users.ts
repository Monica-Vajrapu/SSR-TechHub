import { and, eq, or, sql } from 'drizzle-orm';
import { db } from './index.ts';
import { users } from './schema.ts';

export interface CloudSqlUserInput {
  uid: string;
  email: string;
  name?: string;
  studentIdCode?: string | null;
}

export async function getOrCreateFirebaseUser(input: CloudSqlUserInput) {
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
        .where(eq(users.email, email))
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

export async function syncStudentAccountToCloudSql(account: {
  name: string;
  email: string;
  phone?: string | null;
  passwordHash: string;
  role: 'student' | 'admin';
  studentType?: 'online' | 'in_person';
  studentIdCode?: string | null;
}) {
  const email = account.email.trim().toLowerCase();
  try {
    const result = await db
      .insert(users)
      .values({
        name: account.name,
        email,
        phone: account.phone ?? null,
        passwordHash: account.passwordHash,
        role: account.role,
        studentType: account.studentType ?? 'online',
        studentIdCode: account.studentIdCode ?? null,
      })
      .onConflictDoUpdate({
        target: users.email,
        set: {
          name: account.name,
          phone: account.phone ?? null,
          ...(account.passwordHash ? { passwordHash: account.passwordHash } : {}),
          studentType: account.studentType ?? 'online',
          ...(account.studentIdCode ? { studentIdCode: account.studentIdCode } : {}),
        },
      })
      .returning();
    return result[0];
  } catch (error) {
    console.error('Database account sync failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function getCloudSqlUserByEmail(email: string) {
  try {
    const rows = await db
      .select()
      .from(users)
      .where(eq(users.email, email.trim().toLowerCase()))
      .limit(1);
    return rows[0] ?? null;
  } catch (error) {
    console.error('Database user lookup failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function getCloudSqlUserByIdentifier(
  identifierRaw: string,
  normalizedPhone: string
) {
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

export async function updateCloudSqlStudentPassword(
  email: string | null,
  phone: string | null,
  passwordHash: string
) {
  const cleanEmail = email?.trim().toLowerCase() || '';
  const cleanPhone = phone?.trim() || '';
  if (!cleanEmail && !cleanPhone) return;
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

export async function deleteCloudSqlStudentByEmailOrPhone(
  email: string | null,
  phone: string | null
) {
  const cleanEmail = email?.trim().toLowerCase() || '';
  const cleanPhone = phone?.trim() || '';
  if (!cleanEmail && !cleanPhone) return;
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
