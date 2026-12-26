-- EduCRM Database Schema (SQLite via sql.js — 100% PostgreSQL-ready types & constraints)
-- Mapping to PostgreSQL 16:
--   TEXT ISO-8601 UTC  -> TIMESTAMPTZ
--   INTEGER (0/1)      -> BOOLEAN
--   TEXT JSON          -> JSONB

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email_masked TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('counsellor', 'team_lead', 'manager_dpo')),
  languages_json TEXT NOT NULL,
  specializations_json TEXT NOT NULL,
  branch TEXT NOT NULL,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS allowed_ips (
  id TEXT PRIMARY KEY,
  cidr TEXT UNIQUE NOT NULL,
  label TEXT NOT NULL,
  branch TEXT NOT NULL,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS office_devices (
  device_id TEXT PRIMARY KEY,
  label TEXT NOT NULL,
  branch TEXT NOT NULL,
  assigned_user_id TEXT REFERENCES users(id),
  os_info TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('active', 'revoked')) DEFAULT 'active',
  last_seen_at TEXT,
  revoked_at TEXT,
  revoked_by TEXT
);

CREATE TABLE IF NOT EXISTS students (
  id TEXT PRIMARY KEY,
  contact_token TEXT UNIQUE NOT NULL,
  full_name TEXT NOT NULL,
  phone_encrypted TEXT NOT NULL,
  phone_blind_hash TEXT UNIQUE NOT NULL,
  phone_masked TEXT NOT NULL,
  email_encrypted TEXT NOT NULL,
  email_blind_hash TEXT NOT NULL,
  email_masked TEXT NOT NULL,
  age INTEGER NOT NULL,
  is_minor INTEGER NOT NULL DEFAULT 0,
  dpdp_consent_given INTEGER NOT NULL DEFAULT 1,
  dpdp_consent_at TEXT,
  dpdp_consent_source TEXT,
  parental_consent_status TEXT NOT NULL CHECK (parental_consent_status IN ('not_required', 'pending', 'verified')) DEFAULT 'not_required',
  guardian_name TEXT,
  guardian_relation TEXT,
  guardian_phone_encrypted TEXT,
  guardian_phone_masked TEXT,
  guardian_consent_method TEXT,
  guardian_verified_at TEXT,
  course_interest TEXT NOT NULL,
  program_level TEXT NOT NULL CHECK (program_level IN ('PG', 'UG')),
  language TEXT NOT NULL CHECK (language IN ('EN', 'HI')),
  source TEXT NOT NULL,
  city TEXT NOT NULL,
  state TEXT NOT NULL,
  stage TEXT NOT NULL CHECK (stage IN ('new_inquiry', 'counselling_call', 'ugc_deb_shortlisted', 'portal_applied_deb_id', 'enrolled')),
  assigned_counsellor_id TEXT REFERENCES users(id),
  priority_score INTEGER NOT NULL DEFAULT 50,
  sla_due_at TEXT NOT NULL,
  unread_count INTEGER NOT NULL DEFAULT 0,
  ugc_deb_verified INTEGER NOT NULL DEFAULT 0,
  deb_id_number TEXT,
  doc_checklist_json TEXT NOT NULL,
  last_contacted_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS channel_events (
  id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  channel TEXT NOT NULL CHECK (channel IN ('call', 'whatsapp', 'sms', 'email', 'web_chat', 'video', 'walk_in')),
  direction TEXT NOT NULL CHECK (direction IN ('outbound', 'inbound', 'in_person')),
  sender_type TEXT NOT NULL CHECK (sender_type IN ('counsellor', 'student', 'front_desk', 'system')),
  actor_id TEXT,
  subject TEXT,
  body TEXT NOT NULL,
  template_code TEXT,
  status TEXT NOT NULL,
  metadata_json TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS allocation_rules (
  id TEXT PRIMARY KEY,
  round_robin_enabled INTEGER NOT NULL DEFAULT 1,
  language_match_enabled INTEGER NOT NULL DEFAULT 1,
  course_specialization_enabled INTEGER NOT NULL DEFAULT 1,
  round_robin_cursor INTEGER NOT NULL DEFAULT 0,
  updated_by TEXT,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS audit_logs (
  seq INTEGER UNIQUE NOT NULL,
  id TEXT PRIMARY KEY,
  prev_hash TEXT NOT NULL,
  entry_hash TEXT UNIQUE NOT NULL,
  actor_id TEXT,
  actor_role TEXT,
  device_id TEXT,
  ip_address TEXT,
  action TEXT NOT NULL,
  entity_type TEXT,
  entity_id TEXT,
  severity TEXT NOT NULL CHECK (severity IN ('info', 'warning', 'critical')) DEFAULT 'info',
  metadata_json TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_students_token ON students(contact_token);
CREATE INDEX IF NOT EXISTS idx_students_phone_hash ON students(phone_blind_hash);
CREATE INDEX IF NOT EXISTS idx_students_stage ON students(stage);
CREATE INDEX IF NOT EXISTS idx_students_counsellor ON students(assigned_counsellor_id);
CREATE INDEX IF NOT EXISTS idx_events_student_time ON channel_events(student_id, created_at);
CREATE INDEX IF NOT EXISTS idx_audit_seq ON audit_logs(seq);
CREATE INDEX IF NOT EXISTS idx_audit_action ON audit_logs(action);
