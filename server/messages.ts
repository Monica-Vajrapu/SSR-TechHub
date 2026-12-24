export function bi(en: string, te: string): string {
  return `${en} / ${te}`;
}

export const MSG = {
  INVALID_INPUT: bi(
    'Please check your input fields and try again.',
    'దయచేసి మీ వివరాలను సరిచూసి మళ్ళీ ప్రయత్నించండి.'
  ),
  NAME_REQUIRED: bi(
    'Full name must be at least 2 characters.',
    'పూర్తి పేరు కనీసం 2 అక్షరాలు ఉండాలి.'
  ),
  EMAIL_INVALID: bi(
    'Please enter a valid email address.',
    'దయచేసి సరైన ఇమెయిల్ చిరునామాను నమోదు చేయండి.'
  ),
  PHONE_INVALID: bi(
    'Enter a valid 10-digit number.',
    'సరైన 10 అంకెల మొబైల్ నంబర్‌ను నమోదు చేయండి.'
  ),
  FIELD_REQUIRED: bi(
    'Please fill this field.',
    'దయచేసి ఈ ఫీల్డ్‌ను పూరించండి.'
  ),
  PASSWORD_WEAK: bi(
    'Password must be at least 8 characters long.',
    'పాస్‌వర్డ్ కనీసం 8 అక్షరాలు ఉండాలి.'
  ),
  DUPLICATE_ACCOUNT: bi(
    'An account with this email or phone number already exists.',
    'ఈ ఇమెయిల్ లేదా ఫోన్ నంబర్‌తో ఇప్పటికే ఖాతా ఉంది.'
  ),
  INVALID_CREDENTIALS: bi(
    'Invalid login credentials. Please verify and try again.',
    'లాగిన్ వివరాలు తప్పుగా ఉన్నాయి. దయచేసి సరిచూసి మళ్ళీ ప్రయత్నించండి.'
  ),
  UNAUTHORIZED: bi(
    'Authentication required. Please sign in to continue.',
    'కొనసాగడానికి దయచేసి లాగిన్ చేయండి.'
  ),
  SESSION_EXPIRED: bi(
    'Your session has expired or was ended. Please sign in again.',
    'మీ సెషన్ గడువు ముగిసింది. దయచేసి మళ్ళీ లాగిన్ చేయండి.'
  ),
  FORBIDDEN_ADMIN: bi(
    'Access denied. Administrator privileges are required.',
    'అనుమతి నిరాకరించబడింది. అడ్మిన్ అనుమతి అవసరం.'
  ),
  FORBIDDEN_STUDENT: bi(
    'Access denied. Student account required.',
    'అనుమతి నిరాకరించబడింది. విద్యార్థి ఖాతా అవసరం.'
  ),
  ADMIN_ALREADY_CLAIMED: bi(
    'Administrator account is already configured.',
    'అడ్మినిస్ట్రేటర్ ఖాతా ఇప్పటికే సెటప్ చేయబడింది.'
  ),
  ADMIN_ENV_MANAGED: bi(
    'Administrator credentials are managed via server environment variables.',
    'అడ్మిన్ వివరాలు సర్వర్ ఎన్విరాన్‌మెంట్ ద్వారా నిర్వహించబడుతున్నాయి.'
  ),
  COURSE_NOT_FOUND: bi(
    'Requested course was not found.',
    'కోరిన కోర్సు కనుగొనబడలేదు.'
  ),
  ALREADY_ENROLLED: bi(
    'Student is already enrolled in this course.',
    'విద్యార్థి ఇప్పటికే ఈ కోర్సులో నమోదు చేసుకున్నారు.'
  ),
  MEMBERSHIP_ALREADY_ACTIVE: bi(
    'You already have an active Computer Lab Membership.',
    'మీకు ఇప్పటికే యాక్టివ్ కంప్యూటర్ ల్యాబ్ సభ్యత్వం ఉంది.'
  ),
  MEMBERSHIP_NOT_FOUND: bi(
    'Computer Lab membership record not found.',
    'కంప్యూటర్ ల్యాబ్ సభ్యత్వం కనుగొనబడలేదు.'
  ),
  STUDENT_NOT_FOUND: bi(
    'Student record not found.',
    'విద్యార్థి వివరాలు కనుగొనబడలేదు.'
  ),
  HOURS_INVALID: bi(
    'Hour adjustment must be a valid non-zero number and reason is required.',
    'గంటల మార్పు సరైన సంఖ్య అయి ఉండాలి మరియు కారణం తప్పనిసరి.'
  ),
  HOURS_NEGATIVE: bi(
    'Remaining Computer Lab hours cannot go below 0.',
    'మిగిలిన కంప్యూటర్ ల్యాబ్ గంటలు 0 కంటే తక్కువగా ఉండకూడదు.'
  ),
  PAYMENT_MERCHANT_NOT_CONFIGURED: bi(
    'Institute UPI ID or Bank Account is not configured yet. Please contact Admin to configure live Razorpay keys or Merchant UPI/Bank details.',
    'ఇన్‌స్టిట్యూట్ UPI ID లేదా బ్యాంక్ ఖాతా ఇంకా సెటప్ చేయబడలేదు. దయచేసి అడ్మిన్‌ను సంప్రదించండి.'
  ),
  CARD_REQUIRES_LIVE_GATEWAY: bi(
    'Real Credit/Debit Card payments require live Razorpay Merchant API keys (RAZORPAY_KEY_ID & RAZORPAY_KEY_SECRET). Please use UPI QR Scanner, UPI ID, or Bank Transfer below.',
    'నిజమైన కార్డ్ చెల్లింపులకు లైవ్ Razorpay కీలు అవసరం. దయచేసి QR స్కానర్, UPI లేదా బ్యాంక్ ట్రాన్స్‌ఫర్ ఉపయోగించండి.'
  ),
  UTR_INVALID: bi(
    'Please enter a valid 10 to 24 character Bank UTR / UPI Reference number (e.g. 12-digit UTR).',
    'దయచేసి సరైన 10 నుండి 24 అక్షరాల బ్యాంక్ UTR / UPI రిఫరెన్స్ నంబర్ నమోదు చేయండి.'
  ),
  UTR_DUPLICATE: bi(
    'This UTR / Transaction Reference has already been submitted for another order.',
    'ఈ UTR / ట్రాన్సాక్షన్ రిఫరెన్స్ నంబర్ ఇప్పటికే వేరే ఆర్డర్ కోసం ఉపయోగించబడింది.'
  ),
  ORDER_NOT_FOUND: bi(
    'Payment order not found.',
    'పేమెంట్ ఆర్డర్ కనుగొనబడలేదు.'
  ),
  PAYMENT_SIGNATURE_INVALID: bi(
    'Payment signature verification failed. Money transfer could not be confirmed.',
    'పేమెంట్ సిగ్నేచర్ నిర్ధారణ విఫలమైంది. డబ్బు బదిలీ నిర్ధారించబడలేదు.'
  ),
  PAYMENT_NOT_CAPTURED: bi(
    'Payment was not captured by the bank/gateway yet.',
    'బ్యాంక్/గేట్‌వే ద్వారా చెల్లింపు ఇంకా పూర్తి కాలేదు.'
  ),
  DIRECT_ENROLL_DISABLED: bi(
    'Direct unverified enrollment is disabled. Complete real payment verification first.',
    'చెల్లింపు నిర్ధారణ లేకుండా నేరుగా నమోదు అనుమతించబడదు. ముందుగా పేమెంట్ పూర్తి చేయండి.'
  ),
  UPI_ID_INVALID: bi(
    'Please enter a valid Merchant UPI ID (example: ssrtech@okicici).',
    'దయచేసి సరైన Merchant UPI ID నమోదు చేయండి (ఉదా: ssrtech@okicici).'
  ),
  IFSC_INVALID: bi(
    'Please enter a valid 11-character Indian Bank IFSC code (example: SBIN0001234).',
    'దయచేసి సరైన 11 అక్షరాల IFSC కోడ్ నమోదు చేయండి (ఉదా: SBIN0001234).'
  ),
  ADMIN_EMAIL_LOCKED: bi(
    'Administrator access is strictly restricted to ssrtechnologiesofficial@gmail.com.',
    'అడ్మిన్ లాగిన్ ssrtechnologiesofficial@gmail.com కు మాత్రమే పరిమితం చేయబడింది.'
  ),
  ADMIN_PHONE_MISMATCH: bi(
    'Entered mobile number does not match the registered Administrator mobile number.',
    'నమోదు చేసిన మొబైల్ నంబర్ అడ్మిన్ ఖాతాలోని మొబైల్ నంబర్‌తో సరిపోలడం లేదు.'
  ),
  SMS_GATEWAY_NOT_CONFIGURED: bi(
    'Mobile OTP SMS service is not configured on the server yet. Add FAST2SMS_API_KEY or TWILIO credentials in server environment variables.',
    'మొబైల్ OTP పంపడానికి SMS గేట్‌వే ఇంకా సెటప్ చేయబడలేదు. సర్వర్ environment variables లో FAST2SMS_API_KEY లేదా TWILIO వివరాలు జతచేయండి.'
  ),
  OTP_INVALID_OR_EXPIRED: bi(
    'Invalid or expired 6-digit verification code. Please request a new OTP.',
    'OTP కోడ్ తప్పుగా ఉంది లేదా గడువు ముగిసింది. దయచేసి కొత్త OTP కోరండి.'
  ),
  OTP_TOO_MANY_ATTEMPTS: bi(
    'Too many incorrect OTP attempts. Please request a new OTP.',
    'చాలాసార్లు తప్పు OTP నమోదు చేశారు. దయచేసి కొత్త OTP కోరండి.'
  ),
  OTP_RATE_LIMITED: bi(
    'Please wait before requesting another mobile verification code.',
    'దయచేసి కొత్త OTP కోరడానికి ముందు కాసేపు వేచి ఉండండి.'
  ),
  RECOVERY_KEY_INVALID: bi(
    'Invalid Mobile Number or Private Recovery Key. Please verify both and try again.',
    'మొబైల్ నంబర్ లేదా ప్రైవేట్ రికవరీ కీ తప్పుగా ఉంది. దయచేసి సరిచూసి మళ్ళీ ప్రయత్నించండి.'
  ),
  TEST_ALREADY_ATTEMPTED: bi(
    'You have already attempted this module test. Each test can only be taken once.',
    'ఈ మాడ్యూల్ టెస్ట్ ఇప్పటికే పూర్తి చేశారు. ఒక్కసారి మాత్రమే ప్రయత్నించవచ్చు.'
  ),
  TEST_ANSWERS_INVALID: bi(
    'Please answer all 5 questions before submitting the test.',
    'దయచేసి టెస్ట్ సమర్పించే ముందు అన్ని 5 ప్రశ్నలకు సమాధానం ఇవ్వండి.'
  ),
  NOT_ENROLLED: bi(
    'Please complete course payment first to unlock modules and tests.',
    'మాడ్యూల్స్ మరియు టెస్ట్‌లు ఓపెన్ చేయడానికి ముందుగా కోర్సు చెల్లింపు పూర్తి చేయండి.'
  ),
  MODULE_NOT_FOUND: bi(
    'Requested module was not found.',
    'కోరిన మాడ్యూల్ కనుగొనబడలేదు.'
  ),
  EMAIL_GATEWAY_NOT_CONFIGURED: bi(
    'Email service is not configured on the server yet. Add SMTP_HOST, SMTP_USER, SMTP_PASS (or RESEND_API_KEY) in server environment variables.',
    'ఇమెయిల్ సర్వీస్ ఇంకా సర్వర్‌లో సెటప్ చేయబడలేదు. దయచేసి సర్వర్ environment variables లో SMTP వివరాలు లేదా RESEND_API_KEY జతచేయండి.'
  ),
  STUDENT_EMAIL_REQUIRED: bi(
    'Please enter your registered student email address.',
    'దయచేసి మీ నమోదు చేసుకున్న విద్యార్థి ఇమెయిల్ చిరునామాను నమోదు చేయండి.'
  ),
  STUDENT_EMAIL_NOT_FOUND: bi(
    'No student account was found with this registered email address.',
    'ఈ ఇమెయిల్ చిరునామాతో ఏ విద్యార్థి ఖాతా కనుగొనబడలేదు.'
  ),
  EMAIL_SEND_FAILED: bi(
    'Unable to send the reset email right now. Please check email server settings and try again.',
    'ప్రస్తుతం రీసెట్ ఇమెయిల్ పంపలేకపోయాము. దయచేసి ఇమెయిల్ సర్వర్ సెట్టింగ్స్ సరిచూసి మళ్ళీ ప్రయత్నించండి.'
  ),
  STUDENT_PASSWORD_RESET_DONE: bi(
    'Your password has been updated successfully. You can now sign in with your new password.',
    'మీ పాస్‌వర్డ్ విజయవంతంగా మార్చబడింది. ఇప్పుడు కొత్త పాస్‌వర్డ్‌తో లాగిన్ చేయండి.'
  ),
  SERVER_ERROR: bi(
    'An unexpected server error occurred. Please try again.',
    'సర్వర్‌లో సమస్య ఎదురైంది. దయచేసి మళ్ళీ ప్రయత్నించండి.'
  ),
} as const;
