import OpenAI from 'openai';
import { config } from '../../config';
import { MentorshipPlanContent } from '../../types';

/**
 * Modular AI service layer.
 * - Uses OpenAI when OPENAI_API_KEY is set
 * - Provides clear development fallbacks otherwise
 * Never fabricates mentor data; only enhances explanations and structured generation.
 */
export class AIService {
  private client: OpenAI | null = null;

  constructor() {
    if (config.openai.enabled && config.openai.apiKey) {
      this.client = new OpenAI({ apiKey: config.openai.apiKey });
    }
  }

  get isEnabled(): boolean {
    return Boolean(this.client);
  }

  async compareProfiles(
    student: { skills: string[]; goals: string[]; interests: string[]; gaps: string[] },
    mentor: { expertise: string[]; skills: string[]; industry: string[]; bio: string }
  ): Promise<{ boost: number; explanation: string }> {
    if (!this.client) {
      return {
        boost: 0,
        explanation: 'Deterministic match score (AI semantic analysis unavailable).',
      };
    }

    const prompt = `You are a career mentorship matching expert. Compare this student and mentor and respond ONLY with valid JSON:
{
  "boost": <number 0-10>,
  "explanation": "<1-2 sentence explanation of compatibility>"
}

Student: skills=${student.skills.join(', ')}; goals=${student.goals.join(', ')}; interests=${student.interests.join(', ')}; gaps=${student.gaps.join(', ')}
Mentor: expertise=${mentor.expertise.join(', ')}; skills=${mentor.skills.join(', ')}; industry=${mentor.industry.join(', ')}; bio=${mentor.bio.slice(0, 300)}`;

    try {
      const completion = await this.client.chat.completions.create({
        model: config.openai.model,
        messages: [
          { role: 'system', content: 'Respond only with valid JSON. No markdown.' },
          { role: 'user', content: prompt },
        ],
        temperature: 0.3,
        max_tokens: 200,
      });

      const text = completion.choices[0]?.message?.content || '{}';
      const parsed = JSON.parse(text.replace(/```json|```/g, '').trim());
      return {
        boost: Math.min(10, Math.max(0, Number(parsed.boost) || 0)),
        explanation: String(parsed.explanation || ''),
      };
    } catch {
      return { boost: 0, explanation: 'AI comparison temporarily unavailable; using deterministic score.' };
    }
  }

  async generateMentorshipPlan(input: {
    studentName: string;
    careerGoals: string[];
    skills: string[];
    skillGaps: string[];
    learningGoals: string[];
    mentorExpertise: string[];
    mentorBio: string;
    preferredFocus?: string;
  }): Promise<MentorshipPlanContent> {
    const fallback = this.fallbackPlan(input);

    if (!this.client) {
      return fallback;
    }

    const prompt = `Generate a structured 8-week mentorship plan as pure JSON matching this schema:
{
  "careerObjective": string,
  "currentSkillAssessment": string,
  "identifiedSkillGaps": string[],
  "learningObjectives": string[],
  "weeklySchedule": [{"week": number, "focus": string, "activities": string[], "resources": string[]}],
  "milestones": [{"title": string, "description": string, "targetWeek": number, "criteria": string}],
  "practicalAssignments": [{"title": string, "description": string, "dueWeek": number}],
  "recommendedResources": [{"title": string, "type": string, "url": string, "description": string}],
  "interactionSchedule": string,
  "expectedOutcomes": string[],
  "evaluationCriteria": string[]
}

Student: ${input.studentName}
Career goals: ${input.careerGoals.join(', ')}
Skills: ${input.skills.join(', ')}
Skill gaps: ${input.skillGaps.join(', ')}
Learning goals: ${input.learningGoals.join(', ')}
Preferred focus: ${input.preferredFocus || 'general career growth'}
Mentor expertise: ${input.mentorExpertise.join(', ')}
Mentor context: ${input.mentorBio.slice(0, 400)}

Make it practical, actionable, and tailored. Respond ONLY with JSON.`;

    try {
      const completion = await this.client.chat.completions.create({
        model: config.openai.model,
        messages: [
          { role: 'system', content: 'You are an expert career coach. Respond only with valid JSON.' },
          { role: 'user', content: prompt },
        ],
        temperature: 0.5,
        max_tokens: 2500,
      });

      const text = completion.choices[0]?.message?.content || '';
      const cleaned = text.replace(/```json|```/g, '').trim();
      const plan = JSON.parse(cleaned) as MentorshipPlanContent;
      // Basic validation
      if (!plan.careerObjective || !plan.weeklySchedule?.length) {
        return fallback;
      }
      return plan;
    } catch (err) {
      console.warn('[AI] Plan generation failed, using fallback', err);
      return fallback;
    }
  }

  async careerAssistant(
    messages: Array<{ role: 'user' | 'assistant' | 'system'; content: string }>,
    context: { profileSummary: string; planSummary?: string }
  ): Promise<string> {
    if (!this.client) {
      return this.fallbackAssistantReply(messages[messages.length - 1]?.content || '');
    }

    const system = `You are MentorMatch Career Guidance Assistant. Be practical, encouraging, and specific.
Student context: ${context.profileSummary}
${context.planSummary ? `Active mentorship plan: ${context.planSummary}` : ''}
Clearly label suggestions as AI-generated guidance, not verified professional advice.
Keep responses concise (under 400 words).`;

    try {
      const completion = await this.client.chat.completions.create({
        model: config.openai.model,
        messages: [{ role: 'system', content: system }, ...messages],
        temperature: 0.6,
        max_tokens: 800,
      });
      return completion.choices[0]?.message?.content || 'I could not generate a response right now.';
    } catch {
      return this.fallbackAssistantReply(messages[messages.length - 1]?.content || '');
    }
  }

  private fallbackPlan(input: {
    careerGoals: string[];
    skills: string[];
    skillGaps: string[];
    learningGoals: string[];
    mentorExpertise: string[];
    preferredFocus?: string;
  }): MentorshipPlanContent {
    const focus = input.preferredFocus || input.learningGoals[0] || input.careerGoals[0] || 'Career development';
    const gaps = input.skillGaps.length ? input.skillGaps : ['Communication', 'Portfolio building', 'Interview skills'];

    return {
      careerObjective: input.careerGoals[0] || `Develop expertise toward: ${focus}`,
      currentSkillAssessment: `Current skills include: ${input.skills.slice(0, 8).join(', ') || 'to be assessed'}. Primary focus areas identified with mentor expertise in ${input.mentorExpertise.slice(0, 3).join(', ')}.`,
      identifiedSkillGaps: gaps,
      learningObjectives: [
        `Strengthen: ${gaps[0] || focus}`,
        'Build a measurable portfolio or project',
        'Improve professional communication and networking',
        'Prepare for target role interviews or applications',
      ],
      weeklySchedule: Array.from({ length: 8 }, (_, i) => ({
        week: i + 1,
        focus: i < 2 ? 'Foundation & goal alignment' : i < 5 ? `Skill development: ${gaps[i % gaps.length]}` : 'Application & review',
        activities: [
          '1:1 mentor check-in',
          `Focused practice on ${gaps[i % gaps.length] || focus}`,
          'Document progress and questions',
        ],
        resources: ['Mentor-recommended reading', 'Hands-on exercise'],
      })),
      milestones: [
        { title: 'Goals & baseline confirmed', description: 'Agree on objectives and success metrics', targetWeek: 1, criteria: 'Written goals approved by mentor' },
        { title: 'First skill demonstration', description: 'Complete a small project or exercise', targetWeek: 4, criteria: 'Mentor feedback received' },
        { title: 'Portfolio / case study ready', description: 'Produce shareable work sample', targetWeek: 6, criteria: 'Document reviewed' },
        { title: 'Final review & next steps', description: 'Reflect on progress and plan next phase', targetWeek: 8, criteria: 'Exit review completed' },
      ],
      practicalAssignments: [
        { title: 'Skills self-assessment', description: 'Rate current skills and prioritize gaps', dueWeek: 1 },
        { title: 'Mini project', description: `Build something that practices ${gaps[0] || focus}`, dueWeek: 4 },
        { title: 'Mock interview or presentation', description: 'Practice with mentor feedback', dueWeek: 7 },
      ],
      recommendedResources: [
        { title: 'Mentor office hours', type: 'session', description: 'Weekly 1:1' },
        { title: 'Industry reading list', type: 'article', description: 'Curated by mentor' },
        { title: 'Practice platform / exercises', type: 'tool', description: 'Hands-on drills' },
      ],
      interactionSchedule: 'Weekly 30–45 min 1:1; async check-ins mid-week as needed',
      expectedOutcomes: [
        'Clearer career direction',
        'Measurable skill improvement in priority areas',
        'At least one portfolio artifact',
        'Actionable next-step plan',
      ],
      evaluationCriteria: [
        'Milestone completion rate',
        'Quality of submitted work',
        'Student self-assessment progress',
        'Mentor qualitative feedback',
      ],
    };
  }

  private fallbackAssistantReply(lastUserMessage: string): string {
    const lower = lastUserMessage.toLowerCase();
    if (lower.includes('resume') || lower.includes('cv')) {
      return `[AI guidance – offline mode]\nFocus your resume on quantified impact, relevant skills, and clear role targeting. Lead with a short professional summary, then experience with metrics, then skills. Tailor keywords to each job description. For a deeper review, complete your profile and connect with a mentor.`;
    }
    if (lower.includes('interview')) {
      return `[AI guidance – offline mode]\nPrepare STAR stories for common behavioral questions, review fundamentals for your target role, and practice explaining projects clearly. Schedule a mock interview with your mentor when available.`;
    }
    if (lower.includes('roadmap') || lower.includes('career path')) {
      return `[AI guidance – offline mode]\nA practical roadmap usually includes: (1) clarify target role, (2) map skill gaps, (3) deliberate practice + projects, (4) network and mentorship, (5) apply and iterate. Use the MentorMatch matching feature for personalized mentor recommendations.`;
    }
    return `[AI guidance – offline mode]\nI can help with career paths, skill gaps, learning plans, interview prep, and resume tips once the OpenAI API key is configured. Meanwhile, complete your student profile and use AI Mentor Discovery for tailored mentor matches based on your skills and goals.`;
  }
}

export const aiService = new AIService();
