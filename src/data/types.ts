export type Lang = 'ru' | 'en';

export type Profile = {
  name: string;
  role: string;
  headline: string;
  status: string;
  summary: string[];
  location: string;
  format: string;
  experience: string;
  languages: string;
  education: string;
  employment: string;
  photoAlt: string;
  photoCaption: string;
  hudLeft: string;
  hudRight: string;
};

export type Metric = {
  value?: string;
  num?: number;
  dec?: number;
  suffix?: string;
  label: string;
  note: string;
  accent: string;
};

export type Highlight = { title: string; text: string; accent: string; icon: string };

export type Job = {
  company: string;
  role: string;
  period: string;
  duration: string;
  place: string;
  url?: string;
  accent: string;
  context: string;
  achievements: string[];
  duties: string[];
  stack: string[];
};

export type EarlyJob = { period: string; company: string; role: string; text: string };

export type SkillLine = { title: string; items: string[] };

export type ProjectLink = { label: string; href: string; internal?: boolean };

export type Project = {
  id: string;
  name: string;
  status: string;
  accent: string;
  icon: string;
  summary: string;
  points: string[];
  stack: string[];
  links: ProjectLink[];
  featured?: boolean;
};

export type Cv = {
  profile: Profile;
  metrics: Metric[];
  highlights: Highlight[];
  jobs: Job[];
  earlyCareer: EarlyJob[];
  skills: SkillLine[];
  projects: Project[];
};

export type Skill = { name: string; level: number; group: string; evidence: string };
export type SkillGroup = { id: string; label: string; accent: string };
export type Browser = { id: string; name: string; icon: string };
export type CellState = 'full' | 'partial' | 'na';
export type Cell = { s: CellState; n: string };
export type EnvRow = { id: string; name: string; sub: string; icon: string; cells: Record<string, Cell> };
export type StateMeta = Record<CellState, { label: string; glyph: string; color: string }>;
export type TestCase = { id: string; name: string; group: string; ms: number; risk: number };
export type Suite = { id: string; label: string; groups: string[]; note: string };
export type StackCat = {
  id: string;
  title: string;
  icon: string;
  accent: string;
  wide?: boolean;
  items: { name: string; icon: string }[];
};

export type Lab = {
  ticker: string[];
  levelLegend: string[];
  skillGroups: SkillGroup[];
  skills: Skill[];
  browsers: Browser[];
  stateMeta: StateMeta;
  envMatrix: EnvRow[];
  coverageNote: string;
  tests: TestCase[];
  suites: Suite[];
  stack: StackCat[];
};
