import fs from 'fs';
import path from 'path';

// Cache for loaded data
let employeeProfilesCache: any[] | null = null;
let skillsListCache: any[] | null = null;

// CSV parser
function parseSimpleCSV(csvText: string) {
  const lines = csvText.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (lines.length === 0) return [];
  const headers = lines[0].split(',').map(h => h.trim());
  return lines.slice(1).map(line => {
    const parts = line.split(',');
    const obj: Record<string, string> = {};
    for (let i = 0; i < headers.length; i++) {
      obj[headers[i]] = (parts[i] ?? '').trim();
    }
    return obj;
  });
}

// Load data once and cache it
export function loadEmployeeProfiles() {
  if (employeeProfilesCache) return employeeProfilesCache;
  
  try {
    const profilesPath = path.join(process.cwd(), 'public', 'Employee_Profiles.json');
    employeeProfilesCache = JSON.parse(fs.readFileSync(profilesPath, 'utf8'));
  } catch (err) {
    console.error('Error loading employee profiles:', err);
    employeeProfilesCache = [];
  }
  return employeeProfilesCache;
}

export function loadSkillsList() {
  if (skillsListCache) return skillsListCache;

  try {
    const skillsCsvPath = path.join(process.cwd(), 'public', 'Functions & Skills(List).csv');
    const csvData = fs.readFileSync(skillsCsvPath, 'utf8');
    skillsListCache = parseSimpleCSV(csvData);
  } catch (err) {
    console.error('Error loading skills list:', err);
    skillsListCache = [];
  }
  return skillsListCache;
}

// Generate summaries (also cached)
let profilesSummaryCache: string = '';
let skillsSummaryCache: string = '';

export function getProfilesSummary() {
  if (profilesSummaryCache) return profilesSummaryCache;

  const profiles = loadEmployeeProfiles();
  if (!profiles || profiles.length === 0) return '';

  profilesSummaryCache = profiles
    .filter(p => typeof p === 'object' && p.personal_info && p.employment_info)
    .map((p: any, idx: number) =>
      `Employee ${idx + 1}:\nName: ${p.personal_info?.name || 'N/A'}\nJob Title: ${p.employment_info?.job_title || 'N/A'}\nDepartment: ${p.employment_info?.department || 'N/A'}\nSkills: ${(p.skills || []).map((s: any) => s.skill_name).join(', ') || 'N/A'}\nCompetencies: ${(p.competencies || []).map((c: any) => c.name + ' (' + c.level + ')').join(', ') || 'N/A'}\nProjects: ${(p.projects || []).map((pr: any) => pr.project_name + ' (' + pr.role + ')').join(', ') || 'N/A'}\nEducation: ${(p.education || []).map((ed: any) => (ed.degree ? ed.degree + ' at ' + (ed.institution || '') : '')).join(', ') || 'N/A'}\n`
    )
    .join('\n---\n');

  return profilesSummaryCache;
}

export function getSkillsSummary() {
  if (skillsSummaryCache) return skillsSummaryCache;

  const skillsList = loadSkillsList();
  if (skillsList.length === 0) return '';

  const grouped: { [key: string]: string[] } = {};
  for (const row of skillsList) {
    const func = row['Function / Unit / Skill'] || row[Object.keys(row)[0]] || 'Unknown';
    const spec = row['Specialisation / Unit'] || row[Object.keys(row)[1]] || '';
    if (!grouped[func]) grouped[func] = [];
    if (spec) grouped[func].push(spec);
  }

  skillsSummaryCache = Object.entries(grouped)
    .map(([func, specs]) => `${func}: ${Array.from(new Set(specs)).join(', ')}`)
    .join('\n');

  return skillsSummaryCache;
}