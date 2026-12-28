/**
 * Context-aware AI Counsellor Co-Pilot (Human-in-the-Loop).
 * Generates editable reply drafts tailored to Indian online higher education (UGC-DEB, DEB-ID, EMI),
 * student's course, language (EN/HI), pipeline stage, and minor guard status.
 */
export function generateCopilotDraft({ student, channel = 'whatsapp', recentEvents = [] }) {
  const firstName = String(student.full_name || 'there').split(' ')[0];
  const course = student.course_interest || 'Online MBA';
  const lang = student.language === 'HI' ? 'HI' : 'EN';
  const stage = student.stage || 'new_inquiry';
  const isMinorPending = Number(student.is_minor) === 1 && student.parental_consent_status !== 'verified';
  const lastStudentMsg = recentEvents.find((e) => e.direction === 'inbound')?.body || '';

  if (isMinorPending) {
    return {
      draft:
        lang === 'HI'
          ? `नोट (DPDP Minor Guard): ${firstName} की उम्र ${student.age} वर्ष है। किसी भी आउटरीच से पहले कृपया माता-पिता/अभिभावक की सत्यापित सहमति (Verifiable Parental Consent) दर्ज करें।`
          : `Note (DPDP Minor Guard): ${firstName} is ${student.age} years old. Please capture Verifiable Parental Consent with a parent/guardian before dispatching outbound communication.`,
      subject: channel === 'email' ? `Parental Consent Required — ${course} Application` : null,
      tone: 'DPDP Compliance Notice',
      minorBlocked: true,
    };
  }

  let subject = null;
  let draft = '';

  if (lang === 'HI') {
    const hiByStage = {
      new_inquiry: `नमस्ते ${firstName} जी! EduCRM एडमिशन डेस्क से मैं आपकी ${course} पूछताछ के लिए संपर्क कर रहा/रही हूँ। सभी विश्वविद्यालय UGC-DEB से मान्यता प्राप्त हैं और आसान नो-कॉस्ट EMI विकल्प उपलब्ध हैं। क्या आज शाम 10 मिनट की काउंसलिंग कॉल के लिए समय सही रहेगा?`,
      counselling_call: `धन्यवाद ${firstName} जी! जैसा कि हमारी बातचीत में तय हुआ, मैं आपको ${course} के लिए टॉप 3 UGC-DEB मान्यता प्राप्त विश्वविद्यालयों का ब्रोशर और फीस/EMI विवरण भेज रहा/रही हूँ। कोई सवाल हो तो बेझिझक यहीं रिप्लाई करें।`,
      ugc_deb_shortlisted: `नमस्ते ${firstName} जी, आपकी शॉर्टलिस्ट की गई ${course} यूनिवर्सिटी का नया बैच जल्द शुरू हो रहा है। अगला कदम है आधिकारिक UGC-DEB पोर्टल पर DEB-ID बनाना (सिर्फ 5 मिनट लगते हैं)। क्या मैं आपको स्टेप-बाय-स्टेप गाइड या वीडियो कॉल लिंक भेजूँ?`,
      portal_applied_deb_id: `बहुत बढ़िया ${firstName} जी! आपका ${course} आवेदन प्रगति पर है। कृपया अपना DEB-ID नंबर और मार्कशीट स्कैन अपलोड करें ताकि हम सीट कन्फर्मेशन और स्कॉलरशिप रिव्यू पूरा कर सकें।`,
      enrolled: `बधाई हो ${firstName} जी! ${course} में आपका एडमिशन कन्फर्म हो गया है। LMS लॉगिन और ओरिएंटेशन शेड्यूल आपके ईमेल पर साझा कर दिया जाएगा। शुभकामनाएँ!`,
    };
    draft = hiByStage[stage] || hiByStage.new_inquiry;
    if (lastStudentMsg && /fee|emi|cost|फीस/i.test(lastStudentMsg)) {
      draft = `नमस्ते ${firstName} जी! ${course} की सेमेस्टर फीस लगभग ₹22,000–₹42,000 के बीच है (विश्वविद्यालय के अनुसार) और ₹3,500/माह से आसान EMI उपलब्ध है। क्या मैं आपके लिए पूरा तुलनात्मक ब्रोशर भेज दूँ?`;
    }
    if (channel === 'email') {
      subject = `${course} — UGC-DEB मार्गदर्शन एवं फीस विवरण (${firstName})`;
    } else if (channel === 'sms') {
      draft = `Namaste ${firstName}, EduCRM se aapki ${course} counselling ke liye callback request confirm hai. UGC-DEB details jaldi share hongi. -EDUCRM`;
    }
  } else {
    const enByStage = {
      new_inquiry: `Hi ${firstName}, thank you for your interest in ${course}! Our counsellors help you compare UGC-DEB approved universities with flexible EMI plans and weekend live classes. Would you prefer a quick 10-minute counselling call today or the brochure on WhatsApp?`,
      counselling_call: `Great speaking with you, ${firstName}! As discussed, I'm sharing the UGC-DEB approved ${course} brochure along with semester-wise fees and zero-cost EMI options. Let me know which university fits your schedule so we can proceed to DEB-ID creation.`,
      ugc_deb_shortlisted: `Hi ${firstName}, your shortlisted ${course} university intake is closing soon. The next step is generating your mandatory DEB-ID on the UGC-DEB portal (takes ~5 minutes with your ABC ID). Shall I share the step-by-step guide or set up a quick Jitsi screen-share?`,
      portal_applied_deb_id: `Hi ${firstName}, quick reminder to complete your ${course} document upload (10th/12th/Graduation marksheet + ABC/DEB-ID confirmation) so our admission team can lock your scholarship waiver and batch seat.`,
      enrolled: `Congratulations ${firstName}! Welcome to your ${course} batch. Your LMS onboarding invite and orientation schedule will arrive shortly — reach out here anytime if you need help.`,
    };
    draft = enByStage[stage] || enByStage.new_inquiry;
    if (lastStudentMsg && /fee|emi|cost|price|scholarship/i.test(lastStudentMsg)) {
      draft = `Hi ${firstName}, great question! UGC-DEB approved ${course} programs typically range from ₹22,000–₹42,000/semester with zero-cost EMI starting at ~₹3,500/month. I can share the side-by-side comparison sheet and scholarship eligibility right away — would you like that here?`;
    } else if (lastStudentMsg && /deb|ugc|valid|government|degree/i.test(lastStudentMsg)) {
      draft = `Hi ${firstName}, yes! Every university we shortlist is 100% UGC-DEB entitled (equivalent to on-campus degrees for jobs and higher studies). We also guide you step-by-step through mandatory ABC ID and DEB-ID verification on the official portal.`;
    }
    if (channel === 'email') {
      subject = `Your ${course} Roadmap — UGC-DEB Universities, Fees & DEB-ID Guide`;
    } else if (channel === 'sms') {
      draft = `Hi ${firstName}, EduCRM counselling confirmation for ${course}. Reply/join our portal link for UGC-DEB brochure & EMI sheet. -EDUCRM`;
    } else if (channel === 'video') {
      draft = `Hi ${firstName}, let's walk through your ${course} university comparison and DEB-ID portal steps live on a 15-min secure Jitsi video session. Feel free to invite a parent/guardian too!`;
    }
  }

  return {
    draft,
    subject,
    tone: lang === 'HI' ? 'Warm Consultative (Hindi)' : 'Warm Consultative (English)',
    minorBlocked: false,
    basedOn: {
      course,
      stage,
      language: lang,
      channel,
      usedLastInbound: Boolean(lastStudentMsg),
    },
  };
}

/**
 * Zero-PII AI Counsellor Intelligence:
 * Scores lead conversion intent (0-100), recommends the next-best action,
 * and summarizes recent sanitized thread context without exposing raw PII.
 */
export function generateLeadInsights({ student, recentEvents = [] }) {
  const course = student.course_interest || 'Online MBA';
  const stage = student.stage || 'new_inquiry';
  const lang = student.language === 'HI' ? 'HI' : 'EN';
  const isMinorPending = Number(student.is_minor) === 1 && student.parental_consent_status !== 'verified';
  const consentWithdrawn = Number(student.dpdp_consent_given) === 0;
  const unreadCount = Number(student.unread_count || 0);
  const ugcVerified = Boolean(Number(student.ugc_deb_verified));
  const hasDebId = Boolean(student.deb_id_number);

  let checklist = {};
  try {
    checklist = JSON.parse(student.doc_checklist_json || '{}');
  } catch {
    checklist = {};
  }
  const checkKeys = ['ugc_shortlist', 'abc_id', 'deb_id', 'academic_docs', 'photo_id', 'fee_emi_ack'];
  const completedChecks = checkKeys.filter((k) => Boolean(checklist[k])).length;

  const inboundMsgs = recentEvents.filter((e) => e.direction === 'inbound');
  const latestInbound = inboundMsgs[0]?.body || '';
  const channelSet = new Set(recentEvents.map((e) => e.channel));

  // Compute deterministic intent score (0-100)
  let score = 38;
  const factors = [];

  if (stage === 'enrolled') {
    score = 100;
    factors.push('Already enrolled & confirmed');
  } else {
    const stageBoost = {
      new_inquiry: 12,
      counselling_call: 22,
      ugc_deb_shortlisted: 34,
      portal_applied_deb_id: 44,
    };
    score += stageBoost[stage] || 10;
    if (stage === 'portal_applied_deb_id') factors.push('Active portal / DEB-ID stage');
    else if (stage === 'ugc_deb_shortlisted') factors.push('University shortlisted');

    if (unreadCount > 0) {
      score += 10;
      factors.push(`${unreadCount} unread student repl${unreadCount > 1 ? 'ies' : 'y'}`);
    }
    if (ugcVerified) {
      score += 8;
      factors.push('UGC-DEB eligibility verified');
    }
    if (hasDebId) {
      score += 10;
      factors.push('DEB-ID generated');
    }
    if (completedChecks >= 3) {
      score += 6;
      factors.push(`${completedChecks}/6 docs completed`);
    }
    if (/fee|emi|cost|scholarship|join|enroll|admission|deb/i.test(latestInbound)) {
      score += 8;
      factors.push('High-intent fee/admission query');
    }
    if (channelSet.size >= 3) {
      score += 5;
      factors.push(`Engaged across ${channelSet.size} channels`);
    }
    score = Math.min(98, Math.max(15, score));
  }

  let tier = 'Warm Lead';
  let nextBestAction = {
    label: 'Send WhatsApp Brochure',
    description: `Share curated UGC-DEB approved ${course} brochure in ${lang === 'HI' ? 'Hindi' : 'English'}.`,
    actionType: 'wa_brochure',
    channel: 'whatsapp',
  };

  if (consentWithdrawn) {
    score = 0;
    tier = 'Consent Withdrawn';
    nextBestAction = {
      label: 'Outreach Halted (DPDP)',
      description: 'Student withdrew consent. Re-obtain verifiable opt-in before contacting.',
      actionType: 'consent_hold',
      channel: null,
    };
    factors.length = 0;
    factors.push('DPDP consent withdrawn by applicant');
  } else if (isMinorPending) {
    tier = 'Compliance Hold';
    nextBestAction = {
      label: 'Verify Parental Consent',
      description: `DPDP Sec. 9 lock active (Age ${student.age}). Capture Rule 10 verifiable guardian consent first.`,
      actionType: 'verify_consent',
      channel: null,
    };
    factors.unshift('Under-18 minor lock active');
  } else if (stage === 'enrolled') {
    tier = 'Enrolled';
    nextBestAction = {
      label: 'Send Welcome Onboarding',
      description: `Share ${course} LMS orientation checklist via Email or WhatsApp.`,
      actionType: 'wa_brochure',
      channel: 'email',
    };
  } else if (/fee|emi|cost|scholarship/i.test(latestInbound)) {
    tier = score >= 75 ? 'High Intent' : 'Warm Lead';
    nextBestAction = {
      label: 'Share Fee & EMI Breakdown',
      description: `Student asked about pricing — send zero-cost EMI sheet on WhatsApp (${lang}).`,
      actionType: 'wa_emi',
      channel: 'whatsapp',
    };
  } else if (stage === 'ugc_deb_shortlisted' || (stage === 'portal_applied_deb_id' && !hasDebId)) {
    tier = 'High Intent';
    nextBestAction = {
      label: 'Send DEB-ID Guide',
      description: 'Guide applicant through 3-step DigiLocker ABC ID & DEB-ID portal verification.',
      actionType: 'deb_id_guide',
      channel: 'whatsapp',
    };
  } else if (stage === 'new_inquiry') {
    tier = score >= 72 ? 'High Intent' : 'Warm Lead';
    nextBestAction = {
      label: 'Start SIP Discovery Call',
      description: `Place masked office-bridge call to confirm ${course} goals and batch timing.`,
      actionType: 'call_bridge',
      channel: 'call',
    };
  } else if (score >= 78) {
    tier = 'High Intent';
    nextBestAction = {
      label: 'Schedule Jitsi Video Room',
      description: 'Offer a 15-min live screen-share (invite parent if helpful) to close enrollment.',
      actionType: 'video_session',
      channel: 'video',
    };
  } else if (score < 55) {
    tier = 'Needs Nurturing';
  }

  // Build concise zero-PII thread summary
  const summary =
    recentEvents.length === 0
      ? `Fresh ${course} lead (${lang}). No touchpoints recorded yet.`
      : `Active across ${channelSet.size} channel${channelSet.size > 1 ? 's' : ''} (${recentEvents.length} recent events). ${
          latestInbound
            ? `Latest student query mentions ${
                /fee|emi|cost/i.test(latestInbound)
                  ? 'fees & EMI options'
                  : /deb|ugc|valid|govt/i.test(latestInbound)
                  ? 'UGC-DEB validity / DEB-ID'
                  : 'course details & next steps'
              }.`
            : 'Awaiting next student reply.'
        } ${completedChecks}/6 admission documents verified.`;

  return {
    score,
    tier,
    factors: factors.slice(0, 4),
    nextBestAction,
    summary,
    piiFree: true,
    generatedAt: new Date().toISOString(),
  };
}
