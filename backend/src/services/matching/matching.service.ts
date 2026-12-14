import mongoose from 'mongoose';
import { StudentProfile, MentorProfile, User, MentorMatch, Feedback } from '../../models';
import { MentorMatchResult, MatchScoreBreakdown } from '../../types';
import { config } from '../../config';
import { aiService } from '../ai/ai.service';

/**
 * Hybrid matching engine:
 * - Deterministic weighted scoring (always available)
 * - Optional AI semantic boost + explanation
 * Returns top N mentors with full explainability.
 */
export class MatchingService {
  private readonly weights = {
    skillSimilarity: 0.3,
    careerInterestSimilarity: 0.2,
    learningGoalSimilarity: 0.15,
    industryRelevance: 0.15,
    experienceCompatibility: 0.1,
    availabilityCompatibility: 0.1,
  };

  private jaccard(a: string[], b: string[]): number {
    if (!a.length && !b.length) return 0;
    const setA = new Set(a.map((s) => s.toLowerCase().trim()));
    const setB = new Set(b.map((s) => s.toLowerCase().trim()));
    const intersection = [...setA].filter((x) => setB.has(x)).length;
    const union = new Set([...setA, ...setB]).size;
    return union === 0 ? 0 : intersection / union;
  }

  private sharedItems(a: string[], b: string[]): string[] {
    const setB = new Set(b.map((s) => s.toLowerCase().trim()));
    return a.filter((s) => setB.has(s.toLowerCase().trim()));
  }

  private skillGaps(studentSkills: string[], mentorSkills: string[], studentGaps: string[]): string[] {
    const mentorSet = new Set(mentorSkills.map((s) => s.toLowerCase()));
    const gaps = studentGaps.length
      ? studentGaps.filter((g) => mentorSet.has(g.toLowerCase()) || mentorSkills.some((m) => m.toLowerCase().includes(g.toLowerCase())))
      : [];
    // Also surface mentor skills the student doesn't have
    const studentSet = new Set(studentSkills.map((s) => s.toLowerCase()));
    const extra = mentorSkills.filter((m) => !studentSet.has(m.toLowerCase())).slice(0, 5);
    return [...new Set([...gaps, ...extra])].slice(0, 8);
  }

  private experienceScore(studentExpYears: number, mentorYears: number): number {
    // Prefer mentors with more experience, but not overwhelmingly senior for juniors
    if (mentorYears < 2) return 0.4;
    if (studentExpYears < 1 && mentorYears >= 3 && mentorYears <= 12) return 1;
    if (mentorYears >= studentExpYears + 2) return 0.9;
    if (mentorYears >= studentExpYears) return 0.7;
    return 0.5;
  }

  private availabilityScore(status: string, current: number, max: number): number {
    if (status === 'unavailable') return 0;
    if (status === 'limited') return 0.6;
    if (current >= max) return 0.2;
    const remaining = (max - current) / max;
    return 0.5 + remaining * 0.5;
  }

  computeDeterministicScore(
    student: {
      skills: string[];
      interests: string[];
      learningGoals: string[];
      careerGoals: string[];
      preferredIndustry: string[];
      skillGaps: string[];
      experienceYearsApprox: number;
    },
    mentor: {
      skills: string[];
      expertise: string[];
      industry: string[];
      specialization: string[];
      experienceYears: number;
      availability: { status: string };
      currentMentees: number;
      maxMentees: number;
    }
  ): { percentage: number; breakdown: MatchScoreBreakdown; sharedSkills: string[]; gaps: string[] } {
    const skillSim = this.jaccard(student.skills, [...mentor.skills, ...mentor.expertise]);
    const interestSim = this.jaccard(
      [...student.interests, ...student.careerGoals],
      [...mentor.expertise, ...mentor.specialization]
    );
    const goalSim = this.jaccard(student.learningGoals, [...mentor.skills, ...mentor.expertise, ...mentor.specialization]);
    const industryRel = this.jaccard(student.preferredIndustry, mentor.industry);
    const expCompat = this.experienceScore(student.experienceYearsApprox, mentor.experienceYears);
    const availCompat = this.availabilityScore(
      mentor.availability?.status || 'available',
      mentor.currentMentees,
      mentor.maxMentees
    );

    const breakdown: MatchScoreBreakdown = {
      skillSimilarity: Math.round(skillSim * 100),
      careerInterestSimilarity: Math.round(interestSim * 100),
      learningGoalSimilarity: Math.round(goalSim * 100),
      industryRelevance: Math.round(industryRel * 100),
      experienceCompatibility: Math.round(expCompat * 100),
      availabilityCompatibility: Math.round(availCompat * 100),
      semanticBoost: 0,
    };

    let score =
      skillSim * this.weights.skillSimilarity +
      interestSim * this.weights.careerInterestSimilarity +
      goalSim * this.weights.learningGoalSimilarity +
      industryRel * this.weights.industryRelevance +
      expCompat * this.weights.experienceCompatibility +
      availCompat * this.weights.availabilityCompatibility;

    // Normalize to 0–100
    const percentage = Math.min(100, Math.max(0, Math.round(score * 100)));

    const sharedSkills = this.sharedItems(student.skills, [...mentor.skills, ...mentor.expertise]);
    const gaps = this.skillGaps(student.skills, [...mentor.skills, ...mentor.expertise], student.skillGaps);

    return { percentage, breakdown, sharedSkills, gaps };
  }

  async matchStudentToMentors(studentUserId: string, topN = 3): Promise<MentorMatchResult[]> {
    const studentProfile = await StudentProfile.findOne({ user: studentUserId });
    if (!studentProfile) {
      throw new Error('Student profile not found. Please complete your profile first.');
    }

    const mentors = await MentorProfile.find({
      'availability.status': { $in: ['available', 'limited'] },
    }).populate('user', 'firstName lastName avatar email');

    if (!mentors.length) {
      return [];
    }

    const studentExpYears = studentProfile.experience?.length || 0;

    const results: MentorMatchResult[] = [];

    for (const mentor of mentors) {
      const user = mentor.user as any;
      if (!user || user._id.toString() === studentUserId) continue;

      const { percentage, breakdown, sharedSkills, gaps } = this.computeDeterministicScore(
        {
          skills: studentProfile.skills || [],
          interests: studentProfile.interests || [],
          learningGoals: studentProfile.learningGoals || [],
          careerGoals: studentProfile.careerGoals || [],
          preferredIndustry: studentProfile.preferredIndustry || [],
          skillGaps: studentProfile.skillGaps || [],
          experienceYearsApprox: studentExpYears,
        },
        {
          skills: mentor.skills || [],
          expertise: mentor.expertise || [],
          industry: mentor.industry || [],
          specialization: mentor.specialization || [],
          experienceYears: mentor.experienceYears,
          availability: mentor.availability,
          currentMentees: mentor.currentMentees,
          maxMentees: mentor.maxMentees,
        }
      );

      // Optional AI semantic boost (capped)
      let semanticBoost = 0;
      let aiExplanation = '';
      if (config.openai.enabled) {
        try {
          const aiResult = await aiService.compareProfiles(
            {
              skills: studentProfile.skills,
              goals: studentProfile.careerGoals,
              interests: studentProfile.interests,
              gaps: studentProfile.skillGaps,
            },
            {
              expertise: mentor.expertise,
              skills: mentor.skills,
              industry: mentor.industry,
              bio: mentor.bio,
            }
          );
          semanticBoost = Math.min(10, Math.max(0, aiResult.boost));
          aiExplanation = aiResult.explanation;
          breakdown.semanticBoost = semanticBoost;
        } catch {
          // fallback silently
        }
      }

      const finalPercentage = Math.min(100, percentage + semanticBoost);

      const reasons: string[] = [];
      if (sharedSkills.length) reasons.push(`Shared skills: ${sharedSkills.slice(0, 4).join(', ')}`);
      if (breakdown.industryRelevance > 50) reasons.push('Strong industry alignment');
      if (breakdown.learningGoalSimilarity > 40) reasons.push('Aligns with your learning goals');
      if (mentor.experienceYears >= 5) reasons.push(`${mentor.experienceYears}+ years of experience`);
      if (mentor.availability.status === 'available') reasons.push('Currently available for mentorship');

      const suggestedFocus =
        gaps.slice(0, 3).join(', ') ||
        studentProfile.learningGoals?.[0] ||
        studentProfile.careerGoals?.[0] ||
        'Career development and skill growth';

      results.push({
        mentorId: user._id.toString(),
        mentor: {
          id: user._id.toString(),
          name: `${user.firstName} ${user.lastName}`,
          title: mentor.title,
          company: mentor.company,
          expertise: mentor.expertise,
          skills: mentor.skills,
          industry: mentor.industry,
          experienceYears: mentor.experienceYears,
          bio: mentor.bio,
          avatar: user.avatar,
          availability: mentor.availability.status,
        },
        matchPercentage: finalPercentage,
        sharedSkills,
        relevantExpertise: mentor.expertise.slice(0, 5),
        compatibilityExplanation:
          aiExplanation ||
          `Match based on ${sharedSkills.length} shared skills, ${breakdown.industryRelevance}% industry relevance, and ${breakdown.learningGoalSimilarity}% learning goal alignment.`,
        identifiedSkillGaps: gaps,
        reasons,
        suggestedFocus,
        scoreBreakdown: breakdown,
      });
    }

    results.sort((a, b) => b.matchPercentage - a.matchPercentage);
    let top = results.slice(0, topN);

    try {
      for (const r of top) {
        const stats = await Feedback.aggregate([
          { $match: { to: new mongoose.Types.ObjectId(r.mentorId) } },
          { $group: { _id: '$to', avg: { $avg: '$rating' }, count: { $sum: 1 } } },
        ]);
        if (stats[0]) {
          (r as any).averageRating = Math.round(stats[0].avg * 10) / 10;
          (r as any).ratingCount = stats[0].count;
        }
      }
    } catch {
      // ratings optional
    }

    // Persist match history (best effort)
    for (const r of top) {
      try {
        await MentorMatch.create({
          student: studentUserId,
          mentor: r.mentorId,
          matchPercentage: r.matchPercentage,
          scoreBreakdown: r.scoreBreakdown,
          sharedSkills: r.sharedSkills,
          identifiedSkillGaps: r.identifiedSkillGaps,
          reasons: r.reasons,
          suggestedFocus: r.suggestedFocus,
          explanation: r.compatibilityExplanation,
        });
      } catch {
        // ignore duplicate / write errors
      }
    }

    return top;
  }
}

export const matchingService = new MatchingService();
