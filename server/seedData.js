import crypto from 'node:crypto';
import { initDb, run, saveDb } from './db/index.js';
import {
  encryptPii,
  blindHashPhone,
  blindHashEmail,
  maskPhone,
  maskEmail,
  generateContactToken,
} from './security/crypto.js';
import { appendAuditLogSync, verifyAuditChain } from './security/audit.js';
import { getProgramLevel } from './services/allocator.js';

export async function seedDatabase({ reset = false } = {}) {
  const NOW = Date.now();
  const minsAgo = (m) => new Date(NOW - m * 60 * 1000).toISOString();
  const hoursAgo = (h) => new Date(NOW - h * 60 * 60 * 1000).toISOString();
  const hoursFromNow = (h) => new Date(NOW + h * 60 * 60 * 1000).toISOString();
  const daysAgo = (d) => new Date(NOW - d * 24 * 60 * 60 * 1000).toISOString();

  console.log(reset ? 'Resetting & seeding EduCRM database...' : 'Seeding empty EduCRM database...');
  await initDb({ reset });

  // 1. Seed Staff Users (3 Counsellors, 1 Team Lead, 1 Manager/DPO)
  const users = [
    {
      id: 'usr_c_ananya',
      name: 'Ananya Sharma',
      email_masked: 'a•••@educrm.in',
      role: 'counsellor',
      languages: ['EN', 'HI'],
      specializations: ['Online MBA', 'Online MCA', 'Online M.Com', 'PG'],
      branch: 'Gurgaon HQ',
    },
    {
      id: 'usr_c_vikram',
      name: 'Vikram Deshmukh',
      email_masked: 'v•••@educrm.in',
      role: 'counsellor',
      languages: ['EN'],
      specializations: ['Online BBA', 'Online BCA', 'Online B.Com', 'UG'],
      branch: 'Gurgaon HQ',
    },
    {
      id: 'usr_c_pooja',
      name: 'Pooja Verma',
      email_masked: 'p•••@educrm.in',
      role: 'counsellor',
      languages: ['HI'],
      specializations: ['Online MA', 'Online BA', 'Online B.Com', 'Online M.Com', 'UG', 'PG'],
      branch: 'Noida Sector 62',
    },
    {
      id: 'usr_tl_rohan',
      name: 'Rohan Malhotra',
      email_masked: 'r•••@educrm.in',
      role: 'team_lead',
      languages: ['EN', 'HI'],
      specializations: ['PG', 'UG'],
      branch: 'Gurgaon HQ',
    },
    {
      id: 'usr_dpo_meera',
      name: 'Meera Iyer',
      email_masked: 'm•••@educrm.in',
      role: 'manager_dpo',
      languages: ['EN', 'HI'],
      specializations: ['PG', 'UG'],
      branch: 'Gurgaon HQ',
    },
  ];

  for (const u of users) {
    run(
      `INSERT INTO users (id, name, email_masked, role, languages_json, specializations_json, branch, is_active, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?)`,
      [
        u.id,
        u.name,
        u.email_masked,
        u.role,
        JSON.stringify(u.languages),
        JSON.stringify(u.specializations),
        u.branch,
        daysAgo(30),
      ],
      { persist: false }
    );
  }

  // 2. Seed Allowed Office IP CIDRs
  const allowedIps = [
    { id: 'ip_ggn_lan', cidr: '10.24.0.0/24', label: 'Gurgaon HQ Office LAN (10.24.0.15)', branch: 'Gurgaon HQ' },
    { id: 'ip_noi_lan', cidr: '10.25.0.0/24', label: 'Noida Sector 62 LAN (10.25.0.22)', branch: 'Noida Sector 62' },
  ];
  for (const ip of allowedIps) {
    run(
      `INSERT INTO allowed_ips (id, cidr, label, branch, is_active, created_at) VALUES (?, ?, ?, ?, 1, ?)`,
      [ip.id, ip.cidr, ip.label, ip.branch, daysAgo(30)],
      { persist: false }
    );
  }

  // 3. Seed 4 Registered Office Devices
  const devices = [
    { device_id: 'DEV-GGN-01', label: 'Desk 01 — HP EliteDesk 800', branch: 'Gurgaon HQ', user: 'usr_c_ananya', os: 'Windows 11 Enterprise' },
    { device_id: 'DEV-GGN-02', label: 'Desk 02 — Dell OptiPlex 7010', branch: 'Gurgaon HQ', user: 'usr_c_vikram', os: 'Windows 11 Enterprise' },
    { device_id: 'DEV-NOI-01', label: 'Noida Pod 04 — Lenovo ThinkCentre', branch: 'Noida Sector 62', user: 'usr_c_pooja', os: 'Windows 11 Enterprise' },
    { device_id: 'DEV-MGR-01', label: 'DPO Command Workstation', branch: 'Gurgaon HQ', user: 'usr_dpo_meera', os: 'Windows 11 Pro (BitLocker)' },
  ];
  for (const d of devices) {
    run(
      `INSERT INTO office_devices (device_id, label, branch, assigned_user_id, os_info, status, last_seen_at)
       VALUES (?, ?, ?, ?, ?, 'active', ?)`,
      [d.device_id, d.label, d.branch, d.user, d.os, minsAgo(12)],
      { persist: false }
    );
  }

  // 4. Seed Auto-Allocation Rules
  run(
    `INSERT INTO allocation_rules (id, round_robin_enabled, language_match_enabled, course_specialization_enabled, round_robin_cursor, updated_by, updated_at)
     VALUES ('default', 1, 1, 1, 2, 'usr_tl_rohan', ?)`,
    [hoursAgo(5)],
    { persist: false }
  );

  // 5. Seed 20 Realistic Indian Higher-Education Leads (4 under-18 Class 12 minors!)
  const leads = [
    {
      id: 'stu_1001',
      name: 'Aarav Kulkarni',
      phone: '9820144321',
      email: 'aarav.kulkarni@gmail.com',
      age: 26,
      course: 'Online MBA',
      lang: 'EN',
      source: 'Meta Ad',
      city: 'Pune',
      state: 'Maharashtra',
      stage: 'ugc_deb_shortlisted',
      counsellor: 'usr_c_ananya',
      priority: 94,
      slaHoursOffset: -1.5, // SLA breached!
      unread: 1,
      ugc: true,
      debId: 'DEB-2026-88421',
      checklist: { academic_docs: true, abc_id: true, deb_id: false, ugc_shortlist: true, photo_id: true, fee_emi_ack: false },
    },
    {
      id: 'stu_1002',
      name: 'Diya Sengupta',
      phone: '9830157712',
      email: 'diya.sengupta@yahoo.in',
      age: 17,
      course: 'Online BCA',
      lang: 'EN',
      source: 'Website',
      city: 'Kolkata',
      state: 'West Bengal',
      stage: 'new_inquiry',
      counsellor: 'usr_c_ananya',
      priority: 96,
      slaHoursOffset: 0.8,
      unread: 1,
      parental: 'pending',
      ugc: false,
      debId: null,
      checklist: { academic_docs: false, abc_id: false, deb_id: false, ugc_shortlist: false, photo_id: false, fee_emi_ack: false },
    },
    {
      id: 'stu_1003',
      name: 'Karthik Nair',
      phone: '9845092310',
      email: 'karthik.nair@outlook.com',
      age: 29,
      course: 'Online MCA',
      lang: 'EN',
      source: 'Shiksha',
      city: 'Bengaluru',
      state: 'Karnataka',
      stage: 'portal_applied_deb_id',
      counsellor: 'usr_c_ananya',
      priority: 90,
      slaHoursOffset: 3,
      unread: 0,
      ugc: true,
      debId: 'DEB-2026-77319',
      checklist: { academic_docs: true, abc_id: true, deb_id: true, ugc_shortlist: true, photo_id: true, fee_emi_ack: false },
    },
    {
      id: 'stu_1004',
      name: 'Priya Tiwari',
      phone: '9415208844',
      email: 'priya.tiwari@gmail.com',
      age: 24,
      course: 'Online M.Com',
      lang: 'HI',
      source: 'Walk-in',
      city: 'Lucknow',
      state: 'Uttar Pradesh',
      stage: 'counselling_call',
      counsellor: 'usr_c_ananya',
      priority: 85,
      slaHoursOffset: -0.4,
      unread: 1,
      ugc: true,
      debId: null,
      checklist: { academic_docs: true, abc_id: false, deb_id: false, ugc_shortlist: true, photo_id: true, fee_emi_ack: false },
    },
    {
      id: 'stu_1005',
      name: 'Riya Bansal',
      phone: '9899123456',
      email: 'riya.bansal@gmail.com',
      age: 16,
      course: 'Online BBA',
      lang: 'HI',
      source: 'Meta Ad',
      city: 'Jaipur',
      state: 'Rajasthan',
      stage: 'counselling_call',
      counsellor: 'usr_c_ananya',
      priority: 92,
      slaHoursOffset: 2,
      unread: 0,
      parental: 'pending',
      ugc: false,
      debId: null,
      checklist: { academic_docs: false, abc_id: false, deb_id: false, ugc_shortlist: false, photo_id: true, fee_emi_ack: false },
    },
    {
      id: 'stu_1006',
      name: 'Siddharth Rao',
      phone: '9000188234',
      email: 'siddharth.rao@gmail.com',
      age: 31,
      course: 'Online MBA',
      lang: 'EN',
      source: 'Website',
      city: 'Hyderabad',
      state: 'Telangana',
      stage: 'enrolled',
      counsellor: 'usr_c_ananya',
      priority: 60,
      slaHoursOffset: 24,
      unread: 0,
      ugc: true,
      debId: 'DEB-2026-51002',
      checklist: { academic_docs: true, abc_id: true, deb_id: true, ugc_shortlist: true, photo_id: true, fee_emi_ack: true },
    },
    {
      id: 'stu_1007',
      name: 'Neha Choudhary',
      phone: '9811432198',
      email: 'neha.choudhary@gmail.com',
      age: 27,
      course: 'Online MBA',
      lang: 'HI',
      source: 'Shiksha',
      city: 'Gurgaon',
      state: 'Haryana',
      stage: 'new_inquiry',
      counsellor: 'usr_c_ananya',
      priority: 88,
      slaHoursOffset: 1.5,
      unread: 1,
      ugc: false,
      debId: null,
      checklist: { academic_docs: false, abc_id: false, deb_id: false, ugc_shortlist: false, photo_id: false, fee_emi_ack: false },
    },
    {
      id: 'stu_1008',
      name: 'Arjun Menon',
      phone: '9847011223',
      email: 'arjun.menon@gmail.com',
      age: 19,
      course: 'Online BCA',
      lang: 'EN',
      source: 'Meta Ad',
      city: 'Kochi',
      state: 'Kerala',
      stage: 'ugc_deb_shortlisted',
      counsellor: 'usr_c_vikram',
      priority: 79,
      slaHoursOffset: 4,
      unread: 0,
      ugc: true,
      debId: null,
      checklist: { academic_docs: true, abc_id: false, deb_id: false, ugc_shortlist: true, photo_id: true, fee_emi_ack: false },
    },
    {
      id: 'stu_1009',
      name: 'Tanvi Joshi',
      phone: '9822334455',
      email: 'tanvi.joshi@gmail.com',
      age: 17,
      course: 'Online B.Com',
      lang: 'EN',
      source: 'Walk-in',
      city: 'Nagpur',
      state: 'Maharashtra',
      stage: 'counselling_call',
      counsellor: 'usr_c_vikram',
      priority: 89,
      slaHoursOffset: 1.2,
      unread: 0,
      parental: 'verified',
      guardianName: 'Rajesh Joshi',
      guardianRelation: 'Father',
      guardianPhone: '9822334400',
      ugc: true,
      debId: null,
      checklist: { academic_docs: true, abc_id: false, deb_id: false, ugc_shortlist: true, photo_id: true, fee_emi_ack: false },
    },
    {
      id: 'stu_1010',
      name: 'Rohan Kapoor',
      phone: '9818765432',
      email: 'rohan.kapoor@icloud.com',
      age: 20,
      course: 'Online BBA',
      lang: 'EN',
      source: 'Website',
      city: 'New Delhi',
      state: 'Delhi',
      stage: 'portal_applied_deb_id',
      counsellor: 'usr_c_vikram',
      priority: 76,
      slaHoursOffset: 5,
      unread: 0,
      ugc: true,
      debId: 'DEB-2026-66201',
      checklist: { academic_docs: true, abc_id: true, deb_id: true, ugc_shortlist: true, photo_id: true, fee_emi_ack: true },
    },
    {
      id: 'stu_1011',
      name: 'Kabir Mehta',
      phone: '9825019283',
      email: 'kabir.mehta@gmail.com',
      age: 21,
      course: 'Online B.Com',
      lang: 'EN',
      source: 'Shiksha',
      city: 'Ahmedabad',
      state: 'Gujarat',
      stage: 'enrolled',
      counsellor: 'usr_c_vikram',
      priority: 50,
      slaHoursOffset: 30,
      unread: 0,
      ugc: true,
      debId: 'DEB-2026-49208',
      checklist: { academic_docs: true, abc_id: true, deb_id: true, ugc_shortlist: true, photo_id: true, fee_emi_ack: true },
    },
    {
      id: 'stu_1012',
      name: 'Ishaan Dubey',
      phone: '9826100998',
      email: 'ishaan.dubey@gmail.com',
      age: 16,
      course: 'Online BBA',
      lang: 'HI',
      source: 'Meta Ad',
      city: 'Indore',
      state: 'Madhya Pradesh',
      stage: 'new_inquiry',
      counsellor: 'usr_c_vikram',
      priority: 91,
      slaHoursOffset: -0.9,
      unread: 1,
      parental: 'pending',
      ugc: false,
      debId: null,
      checklist: { academic_docs: false, abc_id: false, deb_id: false, ugc_shortlist: false, photo_id: false, fee_emi_ack: false },
    },
    {
      id: 'stu_1013',
      name: 'Meenakshi Pillai',
      phone: '9840129876',
      email: 'meenakshi.p@gmail.com',
      age: 22,
      course: 'Online BCA',
      lang: 'EN',
      source: 'Website',
      city: 'Chennai',
      state: 'Tamil Nadu',
      stage: 'new_inquiry',
      counsellor: 'usr_c_vikram',
      priority: 72,
      slaHoursOffset: 6,
      unread: 0,
      ugc: false,
      debId: null,
      checklist: { academic_docs: false, abc_id: false, deb_id: false, ugc_shortlist: false, photo_id: false, fee_emi_ack: false },
    },
    {
      id: 'stu_1014',
      name: 'Amit Kumar Yadav',
      phone: '9304112299',
      email: 'amit.yadav@gmail.com',
      age: 25,
      course: 'Online MA',
      lang: 'HI',
      source: 'Shiksha',
      city: 'Patna',
      state: 'Bihar',
      stage: 'counselling_call',
      counsellor: 'usr_c_pooja',
      priority: 77,
      slaHoursOffset: 2.5,
      unread: 0,
      ugc: true,
      debId: null,
      checklist: { academic_docs: true, abc_id: false, deb_id: false, ugc_shortlist: true, photo_id: true, fee_emi_ack: false },
    },
    {
      id: 'stu_1015',
      name: 'Kavita Sharma',
      phone: '9755110022',
      email: 'kavita.sharma@gmail.com',
      age: 28,
      course: 'Online M.Com',
      lang: 'HI',
      source: 'Walk-in',
      city: 'Bhopal',
      state: 'Madhya Pradesh',
      stage: 'ugc_deb_shortlisted',
      counsellor: 'usr_c_pooja',
      priority: 81,
      slaHoursOffset: 4.5,
      unread: 0,
      ugc: true,
      debId: null,
      checklist: { academic_docs: true, abc_id: true, deb_id: false, ugc_shortlist: true, photo_id: true, fee_emi_ack: false },
    },
    {
      id: 'stu_1016',
      name: 'Deepak Mishra',
      phone: '9839004411',
      email: 'deepak.mishra@gmail.com',
      age: 23,
      course: 'Online BA',
      lang: 'HI',
      source: 'Meta Ad',
      city: 'Kanpur',
      state: 'Uttar Pradesh',
      stage: 'portal_applied_deb_id',
      counsellor: 'usr_c_pooja',
      priority: 74,
      slaHoursOffset: 7,
      unread: 0,
      ugc: true,
      debId: 'DEB-2026-90451',
      checklist: { academic_docs: true, abc_id: true, deb_id: true, ugc_shortlist: true, photo_id: true, fee_emi_ack: false },
    },
    {
      id: 'stu_1017',
      name: 'Anjali Saxena',
      phone: '9810998877',
      email: 'anjali.saxena@gmail.com',
      age: 30,
      course: 'Online MA',
      lang: 'HI',
      source: 'Website',
      city: 'Noida',
      state: 'Uttar Pradesh',
      stage: 'enrolled',
      counsellor: 'usr_c_pooja',
      priority: 55,
      slaHoursOffset: 40,
      unread: 0,
      ugc: true,
      debId: 'DEB-2026-44120',
      checklist: { academic_docs: true, abc_id: true, deb_id: true, ugc_shortlist: true, photo_id: true, fee_emi_ack: true },
    },
    {
      id: 'stu_1018',
      name: 'Suresh Prajapati',
      phone: '9829012345',
      email: 'suresh.p@gmail.com',
      age: 22,
      course: 'Online B.Com',
      lang: 'HI',
      source: 'Shiksha',
      city: 'Kota',
      state: 'Rajasthan',
      stage: 'new_inquiry',
      counsellor: 'usr_c_pooja',
      priority: 70,
      slaHoursOffset: 3.5,
      unread: 0,
      ugc: false,
      debId: null,
      checklist: { academic_docs: false, abc_id: false, deb_id: false, ugc_shortlist: false, photo_id: false, fee_emi_ack: false },
    },
    {
      id: 'stu_1019',
      name: 'Nikhil Srivastava',
      phone: '9910456789',
      email: 'nikhil.sri@gmail.com',
      age: 33,
      course: 'Online MBA',
      lang: 'EN',
      source: 'Meta Ad',
      city: 'Chandigarh',
      state: 'Chandigarh',
      stage: 'counselling_call',
      counsellor: 'usr_c_ananya',
      priority: 84,
      slaHoursOffset: 2.2,
      unread: 0,
      ugc: true,
      debId: null,
      checklist: { academic_docs: true, abc_id: false, deb_id: false, ugc_shortlist: true, photo_id: true, fee_emi_ack: false },
    },
    {
      id: 'stu_1020',
      name: 'Shruti Agarwal',
      phone: '9871223344',
      email: 'shruti.agarwal@gmail.com',
      age: 26,
      course: 'Online MCA',
      lang: 'EN',
      source: 'Website',
      city: 'Surat',
      state: 'Gujarat',
      stage: 'ugc_deb_shortlisted',
      counsellor: 'usr_c_pooja',
      priority: 82,
      slaHoursOffset: 5.5,
      unread: 0,
      ugc: true,
      debId: null,
      checklist: { academic_docs: true, abc_id: true, deb_id: false, ugc_shortlist: true, photo_id: true, fee_emi_ack: false },
    },
  ];

  const tokenMap = {};
  for (let i = 0; i < leads.length; i += 1) {
    const l = leads[i];
    const token = generateContactToken();
    tokenMap[l.id] = token;
    const isMinor = l.age < 18 ? 1 : 0;
    const parentalStatus = isMinor ? l.parental || 'pending' : 'not_required';
    const createdAt = daysAgo(Math.max(1, 12 - Math.floor(i / 2)));

    run(
      `INSERT INTO students (
        id, contact_token, full_name,
        phone_encrypted, phone_blind_hash, phone_masked,
        email_encrypted, email_blind_hash, email_masked,
        age, is_minor, dpdp_consent_given, dpdp_consent_at, dpdp_consent_source,
        parental_consent_status, guardian_name, guardian_relation,
        guardian_phone_encrypted, guardian_phone_masked, guardian_consent_method, guardian_verified_at,
        course_interest, program_level, language, source, city, state,
        stage, assigned_counsellor_id, priority_score, sla_due_at, unread_count,
        ugc_deb_verified, deb_id_number, doc_checklist_json, last_contacted_at, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        l.id,
        token,
        l.name,
        encryptPii(l.phone),
        blindHashPhone(l.phone),
        maskPhone(l.phone),
        encryptPii(l.email),
        blindHashEmail(l.email),
        maskEmail(l.email),
        l.age,
        isMinor,
        createdAt,
        `${l.source} DPDP Notice`,
        parentalStatus,
        l.guardianName || null,
        l.guardianRelation || null,
        l.guardianPhone ? encryptPii(l.guardianPhone) : null,
        l.guardianPhone ? maskPhone(l.guardianPhone) : null,
        l.guardianName ? 'OTP + DigiLocker Mock' : null,
        l.guardianName ? daysAgo(2) : null,
        l.course,
        getProgramLevel(l.course),
        l.lang,
        l.source,
        l.city,
        l.state,
        l.stage,
        l.counsellor,
        l.priority,
        hoursFromNow(l.slaHoursOffset),
        l.unread,
        l.ugc ? 1 : 0,
        l.debId,
        JSON.stringify(l.checklist),
        hoursAgo((i % 8) + 1),
        createdAt,
        hoursAgo((i % 6) + 1),
      ],
      { persist: false }
    );
  }

  // 6. Seed 60+ Multi-Channel Interactions Spanning ALL 7 Channels
  const addEvent = (studentId, channel, direction, senderType, actorId, subject, body, templateCode, status, metadata, createdAt) => {
    run(
      `INSERT INTO channel_events
       (id, student_id, channel, direction, sender_type, actor_id, subject, body, template_code, status, metadata_json, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        `evt_${crypto.randomUUID().slice(0, 12)}`,
        studentId,
        channel,
        direction,
        senderType,
        actorId,
        subject,
        body,
        templateCode,
        status,
        JSON.stringify(metadata || {}),
        createdAt,
      ],
      { persist: false }
    );
  };

  // Rich all-7-channel timeline for stu_1001 (Aarav Kulkarni — default top lead for Ananya!)
  addEvent('stu_1001', 'web_chat', 'inbound', 'student', tokenMap.stu_1001, null,
    'Hi, I work in IT at Pune (4 yrs exp) and want a UGC-DEB approved Online MBA in Finance with weekend classes.',
    null, 'received', { provider: 'EduCRM Web Chat Widget' }, daysAgo(4));
  addEvent('stu_1001', 'sms', 'outbound', 'counsellor', 'usr_c_ananya', 'Callback Confirmation (DLT)',
    'Hi Aarav, EduCRM counselling callback confirmed for Online MBA today at 4:00 PM IST. UGC-DEB details ready. -EDUCRM',
    'SMS_DLT_CALLBACK', 'delivered', { provider: 'DLT Transactional SMS Gateway', sender_id: 'EDUCRM', dlt_template_id: '1107168923410092' }, daysAgo(4));
  addEvent('stu_1001', 'call', 'outbound', 'counsellor', 'usr_c_ananya', 'Discovery Counselling Call',
    'Discussed Finance & Analytics specializations, NAAC A+ universities, and ₹3,750/mo zero-cost EMI.',
    null, 'completed', {
      provider: 'Asterisk SIP Office Bridge',
      duration_sec: 432,
      outcome: 'Qualified — Shortlist Requested',
      transcript_summary: 'Working professional (4 yrs Pune IT). Prioritizes UGC-DEB equivalence, Sunday live lectures, and semester-wise EMI.',
    }, daysAgo(3));
  addEvent('stu_1001', 'whatsapp', 'outbound', 'counsellor', 'usr_c_ananya', 'Template: UGC-DEB Brochure',
    'Hi Aarav! Sharing the curated UGC-DEB Approved Online MBA University Brochure with fee comparison and NIRF rankings.',
    'WA_UGC_BROCHURE', 'read', { provider: 'Meta Cloud WhatsApp API', delivery_tick: 'read' }, daysAgo(2));
  addEvent('stu_1001', 'email', 'outbound', 'counsellor', 'usr_c_ananya', 'Online MBA Shortlist — Fee, EMI & DEB-ID Guide',
    'Please find attached the side-by-side semester fee breakdown for 3 UGC-DEB entitled universities along with the DEB-ID registration walkthrough.',
    null, 'delivered', { provider: 'AWS SES (ap-south-1)', attachments: ['UGC-DEB_MBA_2026.pdf', 'EMI_Schedule_ZeroCost.pdf'] }, daysAgo(2));
  addEvent('stu_1001', 'video', 'outbound', 'counsellor', 'usr_c_ananya', 'Live Jitsi Comparison Session',
    'Screen-shared UGC-DEB portal and walked through ABC ID linking for Online MBA intake.',
    null, 'completed', {
      provider: 'Self-hosted Jitsi Meet (WebRTC)',
      room_name: 'EduCRM-MBA-A94K2',
      room_url: 'https://meet.educrm.internal/EduCRM-MBA-A94K2',
      invite_parent: false,
      scheduled_for: 'Completed (18 min)',
    }, hoursAgo(14));
  addEvent('stu_1001', 'walk_in', 'in_person', 'front_desk', 'usr_c_ananya', 'Front-Desk Campus Counselling Visit',
    'Visited Gurgaon HQ during work trip to verify degree equivalence samples and finalize DEB-ID checklist.',
    null, 'checked_in', {
      provider: 'Front-Desk Check-In Console',
      branch: 'Gurgaon HQ — Cyber Hub',
      visitor_badge_id: 'VIS-4082',
      parent_accompanying: false,
    }, hoursAgo(6));
  addEvent('stu_1001', 'whatsapp', 'inbound', 'student', tokenMap.stu_1001, null,
    'Thanks Ananya! What is the last date to lock the early-bird EMI discount before DEB-ID submission?',
    null, 'received', { provider: 'Meta Cloud Webhook' }, minsAgo(38));

  // Rich minor student timeline (stu_1002 — Diya Sengupta, Age 17, pending consent)
  addEvent('stu_1002', 'web_chat', 'inbound', 'student', tokenMap.stu_1002, null,
    'Hello, I just finished Class 12 boards and want to join Online BCA. Can you tell me the semester fee?',
    null, 'received', { provider: 'EduCRM Web Chat Widget' }, hoursAgo(5));
  addEvent('stu_1002', 'walk_in', 'in_person', 'system', 'usr_c_ananya', 'DPDP Minor Guard Triggered',
    'Applicant flagged as Under-18 (Age 17). Outbound channels locked until Verifiable Parental Consent is recorded.',
    null, 'checked_in', { branch: 'System Policy Gate', visitor_badge_id: 'DPDP-SEC9', parent_accompanying: false }, hoursAgo(4));

  // Add realistic multi-channel events across remaining 18 students (ensuring 60+ total!)
  const channelCycle = ['whatsapp', 'call', 'sms', 'email', 'web_chat', 'video', 'walk_in'];
  for (let i = 2; i < leads.length; i += 1) {
    const l = leads[i];
    const ch1 = channelCycle[i % channelCycle.length];
    const ch2 = channelCycle[(i + 1) % channelCycle.length];
    const ch3 = channelCycle[(i + 3) % channelCycle.length];

    addEvent(l.id, 'web_chat', 'inbound', 'student', tokenMap[l.id], null,
      l.lang === 'HI'
        ? `नमस्ते, मुझे ${l.course} के लिए UGC-DEB मान्यता और फीस/EMI की जानकारी चाहिए।`
        : `Hi, looking for UGC-DEB approved ${l.course} admission details, syllabus, and EMI options.`,
      null, 'received', { provider: 'Website Enquiry Widget' }, daysAgo(6 - (i % 4)));

    addEvent(l.id, ch1, 'outbound', 'counsellor', l.counsellor,
      ch1 === 'email' ? `${l.course} Brochure & Eligibility` : `${ch1.toUpperCase()} Follow-up`,
      ch1 === 'call'
        ? `Completed introductory call with ${l.name} covering ${l.course} eligibility and live weekend schedule.`
        : ch1 === 'whatsapp'
        ? `Shared UGC-DEB approved ${l.course} brochure & DEB-ID step-by-step guide.`
        : ch1 === 'sms'
        ? `EduCRM: Callback confirmed for ${l.course} counselling. -EDUCRM`
        : ch1 === 'video'
        ? `Scheduled 15-min Jitsi counselling session to compare ${l.course} universities.`
        : ch1 === 'walk_in'
        ? `Front-desk walk-in visit logged at Gurgaon HQ for ${l.course} guidance.`
        : `Sent detailed ${l.course} fee breakdown and brochure attachment.`,
      ch1 === 'whatsapp' ? 'WA_UGC_BROCHURE' : ch1 === 'sms' ? 'SMS_DLT_CALLBACK' : null,
      ch1 === 'call' ? 'completed' : ch1 === 'video' ? 'scheduled' : ch1 === 'walk_in' ? 'checked_in' : 'delivered',
      ch1 === 'call'
        ? { provider: 'Asterisk SIP Office Bridge', duration_sec: 180 + i * 19, outcome: 'Connected — Interested', transcript_summary: `Student requested ${l.course} fee sheet and DEB-ID assistance.` }
        : ch1 === 'email'
        ? { provider: 'AWS SES', attachments: [`${l.course.replace(/\s+/g, '_')}_Brochure.pdf`] }
        : ch1 === 'video'
        ? { provider: 'Self-hosted Jitsi Meet', room_url: `https://meet.educrm.internal/EduCRM-${l.id.toUpperCase()}`, invite_parent: l.age < 18 }
        : ch1 === 'walk_in'
        ? { provider: 'Front-Desk Console', branch: 'Gurgaon HQ', visitor_badge_id: `VIS-${4100 + i}`, parent_accompanying: l.age < 18 }
        : { provider: 'EduCRM Gateway' },
      daysAgo(3 - (i % 3))
    );

    addEvent(l.id, ch2, ch2 === 'walk_in' ? 'in_person' : 'outbound', ch2 === 'walk_in' ? 'front_desk' : 'counsellor', l.counsellor,
      ch2 === 'email' ? `Fee & EMI Comparison — ${l.course}` : null,
      l.lang === 'HI'
        ? `आपके ${l.course} विकल्पों के लिए सेमेस्टर फीस और आसान EMI विवरण साझा कर दिया गया है।`
        : `Shared flexible semester EMI schedule and UGC-DEB verification checklist for ${l.course}.`,
      ch2 === 'whatsapp' ? 'WA_FEE_EMI' : null,
      ch2 === 'walk_in' ? 'checked_in' : ch2 === 'call' ? 'completed' : 'read',
      ch2 === 'call'
        ? { provider: 'Asterisk SIP Office Bridge', duration_sec: 245, outcome: 'EMI Discussed', transcript_summary: 'Reviewed zero-cost EMI plans and DEB-ID prerequisites.' }
        : ch2 === 'walk_in'
        ? { provider: 'Front-Desk Console', branch: 'Noida Sector 62', visitor_badge_id: `VIS-${4200 + i}`, parent_accompanying: l.age < 18 }
        : { provider: 'EduCRM Gateway', delivery_tick: 'read' },
      hoursAgo(10 + i * 2)
    );

    if (i % 2 === 0) {
      addEvent(l.id, ch3, 'outbound', 'counsellor', l.counsellor,
        ch3 === 'email' ? 'DEB-ID Portal Walkthrough' : null,
        `Sent step-by-step ABC ID & DEB-ID portal registration link for ${l.course}.`,
        ch3 === 'whatsapp' ? 'WA_DEBID_GUIDE' : null,
        ch3 === 'walk_in' ? 'checked_in' : ch3 === 'call' ? 'completed' : ch3 === 'video' ? 'scheduled' : 'delivered',
        ch3 === 'video'
          ? { provider: 'Self-hosted Jitsi Meet', room_url: `https://meet.educrm.internal/DEB-${l.id.toUpperCase()}`, invite_parent: l.age < 18 }
          : ch3 === 'call'
          ? { provider: 'Asterisk SIP Office Bridge', duration_sec: 310, outcome: 'Ready for DEB-ID', transcript_summary: 'Ready to create ABC ID and DEB-ID this week.' }
          : { provider: 'EduCRM Gateway' },
        hoursAgo(3 + (i % 7))
      );
    }
  }

  // 7. Seed Valid SHA-256 Hash-Chained Audit Logs
  const seedAudits = [
    { action: 'LEAD_CAPTURED', actorId: 'student_simulator', actorRole: 'external', deviceId: 'PUBLIC-WEB-FORM', ip: '203.0.113.45', entityType: 'student', entityId: tokenMap.stu_1001, severity: 'info', meta: { course: 'Online MBA', encrypted: 'AES-256-GCM' }, ts: daysAgo(4) },
    { action: 'CHANNEL_OUTBOUND', actorId: 'usr_c_ananya', actorRole: 'counsellor', deviceId: 'DEV-GGN-01', ip: '10.24.0.15', entityType: 'channel_event', entityId: 'evt_call_1001', severity: 'info', meta: { student_token: tokenMap.stu_1001, channel: 'call', in_memory_wiped: true }, ts: daysAgo(3) },
    { action: 'PROFILE_VIEW', actorId: 'usr_c_ananya', actorRole: 'counsellor', deviceId: 'DEV-GGN-01', ip: '10.24.0.15', entityType: 'student', entityId: tokenMap.stu_1002, severity: 'info', meta: { masked_only: true, is_minor: true }, ts: hoursAgo(5) },
    { action: 'MINOR_OUTREACH_BLOCKED', actorId: 'usr_c_ananya', actorRole: 'counsellor', deviceId: 'DEV-GGN-01', ip: '10.24.0.15', entityType: 'student', entityId: tokenMap.stu_1002, severity: 'warning', meta: { channel: 'whatsapp', age: 17, reason: 'DPDP Sec 9 parental consent pending' }, ts: hoursAgo(4) },
    { action: 'CONSENT_VERIFIED', actorId: 'usr_c_vikram', actorRole: 'counsellor', deviceId: 'DEV-GGN-02', ip: '10.24.0.16', entityType: 'student', entityId: tokenMap.stu_1009, severity: 'info', meta: { guardian_relation: 'Father', consent_method: 'OTP + DigiLocker Mock' }, ts: daysAgo(2) },
    { action: 'UNAUTHORIZED_ACCESS', actorId: 'usr_c_vikram', actorRole: 'counsellor', deviceId: 'DEV-PERSONAL-99', ip: '49.36.82.11', entityType: 'security_gate', entityId: '/api/students', severity: 'critical', meta: { code: 'NETWORK_DENIED', reason: 'Attempted login from Home Wi-Fi' }, ts: hoursAgo(3) },
    { action: 'BLOCKED_EXPORT', actorId: 'usr_c_pooja', actorRole: 'counsellor', deviceId: 'DEV-NOI-01', ip: '10.25.0.22', entityType: 'exfiltration_guard', entityId: '/api/students/export', severity: 'critical', meta: { format_requested: 'csv', blocked: true }, ts: hoursAgo(2) },
    { action: 'STAGE_CHANGED', actorId: 'usr_c_ananya', actorRole: 'counsellor', deviceId: 'DEV-GGN-01', ip: '10.24.0.15', entityType: 'student', entityId: tokenMap.stu_1001, severity: 'info', meta: { from: 'counselling_call', to: 'ugc_deb_shortlisted' }, ts: hoursAgo(1) },
    { action: 'RULES_UPDATED', actorId: 'usr_tl_rohan', actorRole: 'team_lead', deviceId: 'DEV-GGN-01', ip: '10.24.0.15', entityType: 'allocation_rules', entityId: 'default', severity: 'info', meta: { round_robin: true, language_match: true, course_spec: true }, ts: minsAgo(45) },
    { action: 'CHANNEL_INBOUND', actorId: 'student_simulator', actorRole: 'external', deviceId: 'META-WA-WEBHOOK', ip: '203.0.113.45', entityType: 'channel_event', entityId: 'evt_wa_1001', severity: 'info', meta: { student_token: tokenMap.stu_1001, channel: 'whatsapp' }, ts: minsAgo(38) },
  ];

  for (const a of seedAudits) {
    appendAuditLogSync(
      {
        actorId: a.actorId,
        actorRole: a.actorRole,
        deviceId: a.deviceId,
        ipAddress: a.ip,
        action: a.action,
        entityType: a.entityType,
        entityId: a.entityId,
        severity: a.severity,
        metadata: a.meta,
        createdAt: a.ts,
      },
      { persist: false }
    );
  }

  saveDb();

  const check = verifyAuditChain();
  console.log(`Seed complete! Audit chain valid=${check.valid}, entries=${check.totalEntries}, head=${check.headHash.slice(0, 16)}...`);
  return check;
}
