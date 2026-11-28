export interface MatchExplanation {
  totalScore: number | null;
  semanticScore: number | null;
  skillScore: number | null;
  experienceScore: number | null;
  educationScore: number | null;
  locationScore: number | null;
  workModeScore: number | null;
  matchedSkills: string[];
  missingSkills: string[];
  explanation?: string | null;
}
