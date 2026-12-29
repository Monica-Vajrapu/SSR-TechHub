import { relations } from 'drizzle-orm';
import {
  doublePrecision,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').unique(),
  name: text('name').notNull(),
  email: text('email').unique(),
  phone: text('phone').unique(),
  passwordHash: text('password_hash').notNull().default(''),
  role: text('role').notNull().default('student'),
  studentType: text('student_type').notNull().default('online'),
  studentIdCode: text('student_id_code').unique(),
  resetRequestedAt: timestamp('reset_requested_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const courses = pgTable('courses', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  description: text('description').notNull(),
  fee: integer('fee').notNull(),
  duration: text('duration').notNull(),
  mode: text('mode').notNull(),
  syllabusJson: text('syllabus_json').notNull(),
  viewCount: integer('view_count').notNull().default(0),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const enrollments = pgTable(
  'enrollments',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    courseId: integer('course_id')
      .references(() => courses.id, { onDelete: 'cascade' })
      .notNull(),
    originalFee: integer('original_fee').notNull(),
    discountAmount: integer('discount_amount').notNull().default(0),
    paidFee: integer('paid_fee').notNull(),
    progressPct: integer('progress_pct').notNull().default(0),
    completedModulesJson: text('completed_modules_json').notNull().default('[]'),
    enrolledAt: timestamp('enrolled_at').defaultNow().notNull(),
  },
  (table) => [uniqueIndex('enrollments_user_course_idx').on(table.userId, table.courseId)]
);

export const memberships = pgTable('memberships', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull()
    .unique(),
  membershipCode: text('membership_code').notNull().unique(),
  status: text('status').notNull().default('active'),
  totalHours: doublePrecision('total_hours').notNull().default(30),
  remainingHours: doublePrecision('remaining_hours').notNull().default(30),
  issuedAt: timestamp('issued_at').defaultNow().notNull(),
  expiresAt: timestamp('expires_at').notNull(),
});

export const membershipHoursLog = pgTable('membership_hours_log', {
  id: serial('id').primaryKey(),
  membershipId: integer('membership_id')
    .references(() => memberships.id, { onDelete: 'cascade' })
    .notNull(),
  changedByUserId: integer('changed_by_user_id').references(() => users.id, {
    onDelete: 'set null',
  }),
  deltaHours: doublePrecision('delta_hours').notNull(),
  previousHours: doublePrecision('previous_hours').notNull(),
  newHours: doublePrecision('new_hours').notNull(),
  reason: text('reason').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const payments = pgTable('payments', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  paymentType: text('payment_type').notNull(),
  referenceId: integer('reference_id'),
  amount: integer('amount').notNull(),
  discountApplied: integer('discount_applied').notNull().default(0),
  gateway: text('gateway').notNull().default('razorpay_live'),
  gatewayPaymentId: text('gateway_payment_id').notNull(),
  status: text('status').notNull().default('paid'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const studentSessions = pgTable('student_sessions', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  tokenId: text('token_id').notNull().unique(),
  userAgent: text('user_agent').notNull().default(''),
  ipAddress: text('ip_address').notNull().default(''),
  loginAt: timestamp('login_at').defaultNow().notNull(),
  lastHeartbeatAt: timestamp('last_heartbeat_at').defaultNow().notNull(),
  loggedOutAt: timestamp('logged_out_at'),
  isActive: integer('is_active').notNull().default(1),
});

export const institutePaymentSettings = pgTable('institute_payment_settings', {
  id: integer('id').primaryKey(),
  merchantName: text('merchant_name').notNull().default('SSR Technologies'),
  merchantUpiId: text('merchant_upi_id').notNull().default(''),
  bankAccountName: text('bank_account_name').notNull().default('SSR Technologies'),
  bankAccountNumber: text('bank_account_number').notNull().default(''),
  bankIfsc: text('bank_ifsc').notNull().default(''),
  bankName: text('bank_name').notNull().default(''),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const paymentOrders = pgTable('payment_orders', {
  id: serial('id').primaryKey(),
  orderRef: text('order_ref').notNull().unique(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  paymentType: text('payment_type').notNull(),
  courseId: integer('course_id').references(() => courses.id, { onDelete: 'cascade' }),
  originalAmount: integer('original_amount').notNull(),
  discountAmount: integer('discount_amount').notNull().default(0),
  payableAmount: integer('payable_amount').notNull(),
  paymentMethod: text('payment_method').notNull(),
  provider: text('provider').notNull(),
  razorpayOrderId: text('razorpay_order_id').unique(),
  razorpayPaymentId: text('razorpay_payment_id'),
  utrReference: text('utr_reference'),
  payerNote: text('payer_note').notNull().default(''),
  status: text('status').notNull().default('created'),
  verifiedByAdminId: integer('verified_by_admin_id').references(() => users.id, {
    onDelete: 'set null',
  }),
  verificationNote: text('verification_note').notNull().default(''),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  verifiedAt: timestamp('verified_at'),
});

export const moduleTestAttempts = pgTable(
  'module_test_attempts',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    courseId: integer('course_id')
      .references(() => courses.id, { onDelete: 'cascade' })
      .notNull(),
    moduleIndex: integer('module_index').notNull(),
    score: integer('score').notNull(),
    totalQuestions: integer('total_questions').notNull(),
    percentage: integer('percentage').notNull(),
    passed: integer('passed').notNull().default(0),
    answersJson: text('answers_json').notNull(),
    submittedAt: timestamp('submitted_at').defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('module_test_user_course_mod_idx').on(
      table.userId,
      table.courseId,
      table.moduleIndex
    ),
  ]
);

export const studentIdCards = pgTable('student_id_cards', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull()
    .unique(),
  studentIdCode: text('student_id_code').notNull().unique(),
  fullName: text('full_name').notNull(),
  courseId: integer('course_id').references(() => courses.id, { onDelete: 'set null' }),
  courseName: text('course_name').notNull(),
  duration: text('duration').notNull(),
  joiningDate: text('joining_date').notNull(),
  mode: text('mode').notNull(),
  studentPhone: text('student_phone').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const finalExamAttempts = pgTable('final_exam_attempts', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  courseId: integer('course_id')
    .references(() => courses.id, { onDelete: 'cascade' })
    .notNull(),
  score: integer('score').notNull(),
  totalQuestions: integer('total_questions').notNull(),
  percentage: integer('percentage').notNull(),
  passed: integer('passed').notNull().default(0),
  answersJson: text('answers_json').notNull(),
  submittedAt: timestamp('submitted_at').defaultNow().notNull(),
});

export const courseCertificates = pgTable(
  'course_certificates',
  {
    id: serial('id').primaryKey(),
    certificateCode: text('certificate_code').notNull().unique(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    courseId: integer('course_id')
      .references(() => courses.id, { onDelete: 'cascade' })
      .notNull(),
    studentIdCode: text('student_id_code').notNull(),
    studentName: text('student_name').notNull(),
    courseName: text('course_name').notNull(),
    duration: text('duration').notNull(),
    mode: text('mode').notNull(),
    score: integer('score').notNull(),
    totalQuestions: integer('total_questions').notNull(),
    percentage: integer('percentage').notNull(),
    grade: text('grade').notNull(),
    issuedAt: timestamp('issued_at').defaultNow().notNull(),
  },
  (table) => [uniqueIndex('course_cert_user_course_idx').on(table.userId, table.courseId)]
);

export const usersRelations = relations(users, ({ many, one }) => ({
  enrollments: many(enrollments),
  sessions: many(studentSessions),
  membership: one(memberships),
  idCard: one(studentIdCards),
  certificates: many(courseCertificates),
}));

export const coursesRelations = relations(courses, ({ many }) => ({
  enrollments: many(enrollments),
  certificates: many(courseCertificates),
}));

export const enrollmentsRelations = relations(enrollments, ({ one }) => ({
  user: one(users, {
    fields: [enrollments.userId],
    references: [users.id],
  }),
  course: one(courses, {
    fields: [enrollments.courseId],
    references: [courses.id],
  }),
}));

export const studentSessionsRelations = relations(studentSessions, ({ one }) => ({
  user: one(users, {
    fields: [studentSessions.userId],
    references: [users.id],
  }),
}));

export const courseCertificatesRelations = relations(courseCertificates, ({ one }) => ({
  user: one(users, {
    fields: [courseCertificates.userId],
    references: [users.id],
  }),
  course: one(courses, {
    fields: [courseCertificates.courseId],
    references: [courses.id],
  }),
}));
