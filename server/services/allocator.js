import { queryAll, queryOne, run } from '../db/index.js';

export const COURSE_LEVEL_MAP = {
  'Online MBA': 'PG',
  'Online MCA': 'PG',
  'Online M.Com': 'PG',
  'Online MA': 'PG',
  'Online BBA': 'UG',
  'Online BCA': 'UG',
  'Online B.Com': 'UG',
  'Online BA': 'UG',
};

export function getProgramLevel(course) {
  return COURSE_LEVEL_MAP[course] || (/\b(MBA|MCA|M\.Com|MA)\b/i.test(course) ? 'PG' : 'UG');
}

export function getAllocationRules() {
  const row = queryOne('SELECT * FROM allocation_rules WHERE id = ?', ['default']);
  if (!row) {
    return {
      id: 'default',
      round_robin_enabled: 1,
      language_match_enabled: 1,
      course_specialization_enabled: 1,
      round_robin_cursor: 0,
      updated_by: 'system',
      updated_at: new Date().toISOString(),
    };
  }
  return row;
}

/**
 * Determine which counsellor should receive a lead based on active routing rules.
 * Supports dryRun=true (for Team Lead rule tester) without mutating round_robin_cursor.
 */
export function selectCounsellor({ courseInterest, language = 'EN', dryRun = false }) {
  const rules = getAllocationRules();
  const counsellors = queryAll(
    "SELECT id, name, branch, languages_json, specializations_json FROM users WHERE role = 'counsellor' AND is_active = 1 ORDER BY id ASC"
  );

  if (!counsellors.length) {
    return { counsellor: null, rationale: ['No active counsellors available.'] };
  }

  let pool = [...counsellors];
  const rationale = [];
  const level = getProgramLevel(courseInterest);

  // 1. Language Match filter
  if (rules.language_match_enabled) {
    const langMatches = pool.filter((c) => {
      const langs = JSON.parse(c.languages_json || '[]');
      return langs.includes(language);
    });
    if (langMatches.length > 0) {
      pool = langMatches;
      rationale.push(`Language Match (${language}): narrowed to ${pool.length} counsellor(s)`);
    } else {
      rationale.push(`Language Match (${language}): no exact match, kept full pool`);
    }
  }

  // 2. Course Specialization filter
  if (rules.course_specialization_enabled) {
    const specMatches = pool.filter((c) => {
      const specs = JSON.parse(c.specializations_json || '[]');
      return specs.includes(courseInterest) || specs.includes(level);
    });
    if (specMatches.length > 0) {
      pool = specMatches;
      rationale.push(`Course Specialization (${courseInterest}): narrowed to ${pool.length} counsellor(s)`);
    } else {
      rationale.push(`Course Specialization (${courseInterest}): fallback to current pool`);
    }
  }

  // 3. Load balancing / Round-Robin
  let chosen;
  if (rules.round_robin_enabled) {
    const cursor = Number(rules.round_robin_cursor || 0);
    const idx = cursor % pool.length;
    chosen = pool[idx];
    rationale.push(`Round-Robin (slot ${idx + 1}/${pool.length}): assigned to ${chosen.name}`);

    if (!dryRun) {
      run(
        'UPDATE allocation_rules SET round_robin_cursor = ?, updated_at = ? WHERE id = ?',
        [cursor + 1, new Date().toISOString(), 'default']
      );
    }
  } else {
    // Pick counsellor with fewest active non-enrolled leads
    const withLoads = pool.map((c) => {
      const cnt = queryOne(
        "SELECT COUNT(*) AS cnt FROM students WHERE assigned_counsellor_id = ? AND stage != 'enrolled'",
        [c.id]
      );
      return { c, load: Number(cnt?.cnt || 0) };
    });
    withLoads.sort((a, b) => a.load - b.load);
    chosen = withLoads[0].c;
    rationale.push(`Lowest Active Load (${withLoads[0].load} open leads): assigned to ${chosen.name}`);
  }

  return {
    counsellor: {
      id: chosen.id,
      name: chosen.name,
      branch: chosen.branch,
      languages: JSON.parse(chosen.languages_json || '[]'),
      specializations: JSON.parse(chosen.specializations_json || '[]'),
    },
    rationale,
    appliedRules: {
      round_robin_enabled: Boolean(rules.round_robin_enabled),
      language_match_enabled: Boolean(rules.language_match_enabled),
      course_specialization_enabled: Boolean(rules.course_specialization_enabled),
    },
  };
}
