export type ModuleLevel =
  | 'Beginner'
  | 'Foundation'
  | 'Intermediate'
  | 'Applied'
  | 'Advanced'
  | 'Capstone';

export interface SyllabusModule {
  title: string;
  level?: ModuleLevel;
  hours: string;
  topics: string[];
}

export interface ChapterPreview {
  title: string;
  level?: ModuleLevel;
  hours: string;
  topicCount: number;
}

export interface ModuleTestAttemptSummary {
  moduleIndex: number;
  score: number;
  totalQuestions: number;
  percentage: number;
  passed: boolean;
  submittedAt: string;
}

export interface ModuleTestQuestion {
  index: number;
  question: string;
  options: [string, string, string, string];
}

export interface ModuleTestReviewItem {
  index: number;
  question: string;
  options: [string, string, string, string];
  selectedIndex: number;
  correctIndex: number;
  isCorrect: boolean;
  explanation: string;
}

export interface ModuleTestAttemptDetail extends ModuleTestAttemptSummary {
  review: ModuleTestReviewItem[];
}

export interface ModuleTestDetailResponse {
  courseSlug: string;
  courseName: string;
  moduleIndex: number;
  moduleTitle: string;
  level: ModuleLevel;
  passPct: number;
  alreadyAttempted: boolean;
  attempt: ModuleTestAttemptDetail | null;
  questions: ModuleTestQuestion[];
}

export interface CourseCertificate {
  certificateCode: string;
  courseId: number;
  courseSlug: string;
  courseName: string;
  studentIdCode: string;
  studentName: string;
  duration: string;
  mode: string;
  score: number;
  totalQuestions: number;
  percentage: number;
  grade: string;
  issuedAt: string;
}

export interface FinalExamQuestion extends ModuleTestQuestion {
  moduleNumber: number;
  moduleLevel: ModuleLevel;
}

export interface FinalExamAttemptDetail {
  score: number;
  totalQuestions: number;
  percentage: number;
  passed: boolean;
  grade: string;
  submittedAt: string;
  review: ModuleTestReviewItem[];
}

export interface FinalExamDetailResponse {
  courseSlug: string;
  courseName: string;
  duration: string;
  mode: string;
  totalModules: number;
  completedCount: number;
  unlocked: boolean;
  passPct: number;
  certificate: CourseCertificate | null;
  latestAttempt: FinalExamAttemptDetail | null;
  questions: FinalExamQuestion[];
}

export interface CourseEnrollmentSummary {
  id: number;
  originalFee: number;
  discountAmount: number;
  paidFee: number;
  progressPct: number;
  completedModules: number[];
  enrolledAt: string;
}

export interface Course {
  id: number;
  slug: string;
  name: string;
  description: string;
  fee: number;
  duration: string;
  mode: 'In-person' | 'Online' | 'Both';
  syllabus: SyllabusModule[];
  chapterPreviews?: ChapterPreview[];
  totalChapters?: number;
  totalTopics?: number;
  enrolled?: boolean;
  enrollment?: CourseEnrollmentSummary | null;
  moduleTestAttempts?: ModuleTestAttemptSummary[];
  certificate?: CourseCertificate | null;
  viewCount: number;
  enrollmentCount?: number;
  createdAt?: string;
}

export interface AuthUser {
  id: number;
  name: string;
  email: string | null;
  phone: string | null;
  role: 'student' | 'admin';
  studentType?: 'online' | 'in_person';
  studentIdCode?: string | null;
  courseProgressPct?: number;
  hasIdCard?: boolean;
  createdAt?: string;
}

export interface StudentIdCardRecord {
  studentIdCode: string;
  name: string;
  courseId: number;
  courseName: string;
  duration: string;
  joiningDate: string;
  mode: 'Online' | 'Offline';
  studentPhone: string;
  updatedAt?: string;
}

export interface Membership {
  id: number;
  membershipCode: string;
  status: 'active' | 'expired' | 'cancelled' | 'inactive';
  totalHours: number;
  remainingHours: number;
  issuedAt: string;
  expiresAt: string;
}

export interface Enrollment {
  id: number;
  courseId: number;
  courseSlug: string;
  courseName: string;
  duration: string;
  mode: 'In-person' | 'Online' | 'Both';
  originalFee: number;
  discountAmount: number;
  paidFee: number;
  progressPct: number;
  completedModules: number[];
  syllabus: SyllabusModule[];
  testsAttempted?: number;
  avgTestScorePct?: number | null;
  moduleTestAttempts?: ModuleTestAttemptSummary[];
  certificate?: CourseCertificate | null;
  enrolledAt: string;
}

export interface HoursLogEntry {
  id: number;
  membershipId?: number;
  membershipCode?: string;
  studentName?: string;
  deltaHours: number;
  previousHours: number;
  newHours: number;
  reason: string;
  changedByName: string;
  createdAt: string;
}

export interface PaymentRecord {
  id: number;
  paymentType: 'membership' | 'course_enrollment';
  referenceId: number | null;
  amount: number;
  discountApplied: number;
  gateway: string;
  gatewayPaymentId: string;
  status: string;
  createdAt: string;
}

export interface StudentDashboardData {
  student: AuthUser;
  enrollments: Enrollment[];
  membership: Membership | null;
  hoursLog: HoursLogEntry[];
  payments: PaymentRecord[];
}

export interface AdminOverviewData {
  kpis: {
    totalStudents: number;
    newJoinsThisMonth: number;
    activeMemberCount: number;
    membershipRevenue: number;
    courseRevenue: number;
    mostPopularCourse: string;
    mostPopularEnrollments: number;
    liveSessionsCount: number;
  };
  allCourseViews: Array<{
    id: number;
    slug: string;
    name: string;
    fee: number;
    duration: string;
    mode: string;
    viewCount: number;
    enrollmentCount: number;
    totalRevenue: number;
    avgProgress: number;
    onlineCount: number;
    inPersonCount: number;
  }>;
}

export interface AdminStudentRecord {
  id: number;
  name: string;
  email: string | null;
  phone: string | null;
  studentType: 'online' | 'in_person';
  createdAt: string;
  resetRequestedAt?: string | null;
  enrollments: Array<{
    courseId: number;
    courseName: string;
    paidFee: number;
    progressPct: number;
  }>;
  completedModulesCount?: number;
  totalModulesCount?: number;
  testsAttemptedCount?: number;
  avgTestScorePct?: number | null;
  membership: {
    id: number;
    membershipCode: string;
    status: string;
    remainingHours: number;
    totalHours: number;
    expiresAt: string;
  } | null;
}

export interface AdminStudentProgressData {
  student: {
    id: number;
    name: string;
    email: string | null;
    phone: string | null;
    studentType: 'online' | 'in_person';
    createdAt: string;
    membershipCode: string | null;
    membershipStatus: string | null;
    remainingHours: number | null;
    totalHours: number | null;
  };
  summary: {
    enrolledCoursesCount: number;
    totalModules: number;
    completedModulesCount: number;
    testsAttemptedCount: number;
    passedTestsCount: number;
    avgScorePct: number | null;
  };
  courses: Array<{
    enrollmentId: number;
    courseId: number;
    courseSlug: string;
    courseName: string;
    duration: string;
    mode: string;
    paidFee: number;
    enrolledAt: string;
    progressPct: number;
    totalModules: number;
    completedModulesCount: number;
    testsAttemptedCount: number;
    avgScorePct: number | null;
    modules: Array<{
      moduleIndex: number;
      title: string;
      level: ModuleLevel;
      hours: string;
      topicCount: number;
      completed: boolean;
      attempt: {
        score: number;
        totalQuestions: number;
        percentage: number;
        passed: boolean;
        submittedAt: string;
      } | null;
    }>;
  }>;
}

export interface StudentSessionRecord {
  id: number;
  userId: number;
  studentName: string;
  studentEmail: string | null;
  studentPhone: string | null;
  studentType: string;
  userAgent: string;
  ipAddress: string;
  loginAt: string;
  lastHeartbeatAt: string;
  loggedOutAt: string | null;
  isActive: boolean;
  isLiveNow: boolean;
}

export interface AdminMembershipRecord {
  id: number;
  userId: number;
  membershipCode: string;
  status: 'active' | 'expired' | 'cancelled';
  totalHours: number;
  remainingHours: number;
  issuedAt: string;
  expiresAt: string;
  studentName: string;
  studentEmail: string | null;
  studentPhone: string | null;
  studentType: string;
}

export interface PaymentGatewayConfig {
  razorpayLive: boolean;
  razorpayKeyId: string | null;
  merchantName: string;
  merchantUpiId: string;
  bankAccountName: string;
  bankAccountNumber: string;
  bankIfsc: string;
  bankName: string;
  directUpiConfigured: boolean;
  bankTransferConfigured: boolean;
}

export interface InstitutePaymentSettings {
  merchantName: string;
  merchantUpiId: string;
  bankAccountName: string;
  bankAccountNumber: string;
  bankIfsc: string;
  bankName: string;
  updatedAt?: string;
}

export interface PaymentOrderRecord {
  id: number;
  orderRef: string;
  userId?: number;
  studentName?: string;
  studentEmail?: string | null;
  studentPhone?: string | null;
  paymentType: 'membership' | 'course_enrollment';
  courseId: number | null;
  courseSlug?: string | null;
  courseName?: string | null;
  originalAmount: number;
  discountAmount: number;
  payableAmount: number;
  paymentMethod: 'qr' | 'upi' | 'netbanking' | 'card';
  provider: 'razorpay_live' | 'direct_upi' | 'bank_transfer';
  razorpayOrderId: string | null;
  razorpayPaymentId: string | null;
  utrReference: string | null;
  payerNote?: string;
  status: 'created' | 'pending_verification' | 'paid' | 'rejected' | 'failed';
  verificationNote: string;
  createdAt: string;
  verifiedAt: string | null;
}

