const DEMO_EMAIL = "judge@demo.kindred.test";
const LOCAL_DEMO_PASSWORD = "kindred-demo-2026";

function isLocalSupabase() {
  return /^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?/.test(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "");
}

export function demoEmail() {
  return process.env.DEMO_LOGIN_EMAIL || DEMO_EMAIL;
}

export function demoPassword() {
  return process.env.DEMO_PASSWORD || (isLocalSupabase() ? LOCAL_DEMO_PASSWORD : "");
}

export function serverSecretKey() {
  return process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || "";
}

export function isDemoLoginEnabled() {
  return Boolean(demoPassword() || serverSecretKey());
}
