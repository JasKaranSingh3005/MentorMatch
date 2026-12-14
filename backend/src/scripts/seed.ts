/**
 * Development seed script.
 * Demo accounts (DO NOT use in production):
 *   student@demo.com / Demo1234!
 *   mentor@demo.com  / Demo1234!
 *   admin@demo.com   / Demo1234!
 */
import mongoose from 'mongoose';
import { config } from '../config';
import {
  User,
  StudentProfile,
  MentorProfile,
  MentorshipRequest,
  MentorshipPlan,
} from '../models';

const DEMO_PASSWORD = 'Demo1234!';

const mentorData = [
  {
    email: 'mentor@demo.com',
    firstName: 'Alex',
    lastName: 'Chen',
    title: 'Senior Software Engineer',
    company: 'TechNova',
    expertise: ['Full-Stack Development', 'System Design', 'Mentorship'],
    skills: ['TypeScript', 'React', 'Node.js', 'MongoDB', 'AWS', 'System Design'],
    industry: ['Technology', 'SaaS'],
    experienceYears: 8,
    bio: 'Passionate about helping early-career engineers grow. 8 years building scalable web products.',
  },
  {
    email: 'priya.sharma@demo.com',
    firstName: 'Priya',
    lastName: 'Sharma',
    title: 'Product Manager',
    company: 'ProductLab',
    expertise: ['Product Strategy', 'User Research', 'Roadmapping'],
    skills: ['Product Management', 'Agile', 'SQL', 'Figma', 'A/B Testing'],
    industry: ['Technology', 'Consumer'],
    experienceYears: 6,
    bio: 'Former engineer turned PM. Love coaching aspiring product managers.',
  },
  {
    email: 'james.wilson@demo.com',
    firstName: 'James',
    lastName: 'Wilson',
    title: 'Data Science Lead',
    company: 'DataCraft',
    expertise: ['Machine Learning', 'Data Engineering', 'Analytics'],
    skills: ['Python', 'SQL', 'TensorFlow', 'Spark', 'Statistics'],
    industry: ['Technology', 'Finance'],
    experienceYears: 10,
    bio: 'Helping analysts transition into ML and data science roles.',
  },
  {
    email: 'sofia.martinez@demo.com',
    firstName: 'Sofia',
    lastName: 'Martinez',
    title: 'UX Design Director',
    company: 'DesignFirst',
    expertise: ['UX Research', 'Design Systems', 'Leadership'],
    skills: ['Figma', 'User Research', 'Prototyping', 'Design Systems', 'Accessibility'],
    industry: ['Technology', 'Design'],
    experienceYears: 9,
    bio: 'Building inclusive design cultures and mentoring junior designers.',
  },
  {
    email: 'david.kim@demo.com',
    firstName: 'David',
    lastName: 'Kim',
    title: 'DevOps Engineer',
    company: 'CloudOps',
    expertise: ['Cloud Infrastructure', 'CI/CD', 'Kubernetes'],
    skills: ['Docker', 'Kubernetes', 'Terraform', 'AWS', 'GitHub Actions'],
    industry: ['Technology', 'Cloud'],
    experienceYears: 7,
    bio: 'Infrastructure as code advocate. Happy to mentor on cloud and DevOps careers.',
  },
  {
    email: 'emma.brown@demo.com',
    firstName: 'Emma',
    lastName: 'Brown',
    title: 'Marketing Strategy Lead',
    company: 'GrowthCo',
    expertise: ['Growth Marketing', 'Brand Strategy', 'Content'],
    skills: ['SEO', 'Content Marketing', 'Analytics', 'Campaign Management'],
    industry: ['Marketing', 'SaaS'],
    experienceYears: 5,
    bio: 'Helping marketers build data-informed growth careers.',
  },
  {
    email: 'raj.patel@demo.com',
    firstName: 'Raj',
    lastName: 'Patel',
    title: 'Cybersecurity Specialist',
    company: 'SecureNet',
    expertise: ['Application Security', 'Threat Modeling', 'Compliance'],
    skills: ['Security', 'Penetration Testing', 'OWASP', 'Risk Assessment'],
    industry: ['Technology', 'Security'],
    experienceYears: 11,
    bio: 'Security mentor for engineers moving into AppSec roles.',
  },
  {
    email: 'lisa.nguyen@demo.com',
    firstName: 'Lisa',
    lastName: 'Nguyen',
    title: 'Engineering Manager',
    company: 'ScaleUp',
    expertise: ['Engineering Leadership', 'Career Growth', 'Team Building'],
    skills: ['Leadership', 'Coaching', 'Hiring', 'Agile', 'Communication'],
    industry: ['Technology'],
    experienceYears: 12,
    bio: 'Focused on helping ICs grow into senior and leadership tracks.',
  },
  {
    email: 'omar.hassan@demo.com',
    firstName: 'Omar',
    lastName: 'Hassan',
    title: 'Mobile Engineer',
    company: 'AppWorks',
    expertise: ['iOS', 'Android', 'Cross-platform'],
    skills: ['Swift', 'Kotlin', 'React Native', 'Flutter', 'Mobile Architecture'],
    industry: ['Technology', 'Mobile'],
    experienceYears: 6,
    bio: 'Mobile specialist mentoring developers into mobile careers.',
  },
  {
    email: 'nina.kovac@demo.com',
    firstName: 'Nina',
    lastName: 'Kovac',
    title: 'Career Coach & Recruiter',
    company: 'PathForward',
    expertise: ['Interview Prep', 'Resume Strategy', 'Career Transitions'],
    skills: ['Coaching', 'Interviewing', 'Negotiation', 'Personal Branding'],
    industry: ['HR', 'Technology'],
    experienceYears: 8,
    bio: 'Specializes in career transitions and interview readiness.',
  },
];

const studentData = [
  {
    email: 'student@demo.com',
    firstName: 'Sam',
    lastName: 'Taylor',
    skills: ['JavaScript', 'HTML', 'CSS', 'Git'],
    interests: ['Web Development', 'Startups'],
    careerGoals: ['Become a full-stack developer'],
    learningGoals: ['Master React', 'Learn Node.js', 'Build portfolio'],
    skillGaps: ['TypeScript', 'System Design', 'Backend'],
    preferredIndustry: ['Technology', 'SaaS'],
  },
  {
    email: 'jordan.lee@demo.com',
    firstName: 'Jordan',
    lastName: 'Lee',
    skills: ['Python', 'Excel', 'SQL basics'],
    interests: ['Data Science', 'AI'],
    careerGoals: ['Transition into data science'],
    learningGoals: ['Machine learning fundamentals', 'Portfolio projects'],
    skillGaps: ['Statistics', 'ML models', 'Feature engineering'],
    preferredIndustry: ['Technology', 'Finance'],
  },
  {
    email: 'maya.singh@demo.com',
    firstName: 'Maya',
    lastName: 'Singh',
    skills: ['Figma', 'Sketch', 'User research basics'],
    interests: ['UX Design', 'Product'],
    careerGoals: ['Land a junior UX role'],
    learningGoals: ['Design systems', 'Usability testing'],
    skillGaps: ['Prototyping', 'Accessibility', 'Portfolio storytelling'],
    preferredIndustry: ['Technology', 'Design'],
  },
];

// Generate more students
for (let i = 4; i <= 15; i++) {
  studentData.push({
    email: `student${i}@demo.com`,
    firstName: `Student${i}`,
    lastName: 'Demo',
    skills: ['JavaScript', 'Python', 'Communication'].slice(0, (i % 3) + 1),
    interests: ['Technology', 'Career Growth'],
    careerGoals: ['Grow professionally'],
    learningGoals: ['Build skills', 'Network'],
    skillGaps: ['Leadership', 'System Design'],
    preferredIndustry: ['Technology'],
  });
}

async function seed() {
  await mongoose.connect(config.mongoUri);
  console.log('Connected. Clearing collections...');
  await Promise.all([
    User.deleteMany({}),
    StudentProfile.deleteMany({}),
    MentorProfile.deleteMany({}),
    MentorshipRequest.deleteMany({}),
    MentorshipPlan.deleteMany({}),
  ]);

  // Admin
  const admin = await User.create({
    email: 'admin@demo.com',
    password: DEMO_PASSWORD,
    firstName: 'Admin',
    lastName: 'User',
    role: 'admin',
    isEmailVerified: true,
  });
  console.log('Admin created:', admin.email);

  // Mentors
  for (const m of mentorData) {
    const user = await User.create({
      email: m.email,
      password: DEMO_PASSWORD,
      firstName: m.firstName,
      lastName: m.lastName,
      role: 'mentor',
      isEmailVerified: true,
    });
    await MentorProfile.create({
      user: user._id,
      title: m.title,
      company: m.company,
      expertise: m.expertise,
      skills: m.skills,
      industry: m.industry,
      specialization: m.expertise,
      experienceYears: m.experienceYears,
      bio: m.bio,
      availability: { status: 'available', hoursPerWeek: 4 },
      maxMentees: 5,
      currentMentees: 0,
      rating: 4 + Math.random(),
      totalReviews: Math.floor(Math.random() * 20),
      isVerified: true,
      languages: ['English'],
    });
    console.log('Mentor:', m.email);
  }

  // Students
  for (const s of studentData) {
    const user = await User.create({
      email: s.email,
      password: DEMO_PASSWORD,
      firstName: s.firstName,
      lastName: s.lastName,
      role: 'student',
      isEmailVerified: true,
    });
    await StudentProfile.create({
      user: user._id,
      skills: s.skills,
      interests: s.interests,
      careerGoals: s.careerGoals,
      learningGoals: s.learningGoals,
      skillGaps: s.skillGaps,
      preferredIndustry: s.preferredIndustry,
      preferredMentorshipStyle: 'structured',
      education: [
        {
          institution: 'State University',
          degree: 'Bachelor',
          field: 'Computer Science',
          current: true,
        },
      ],
    });
    console.log('Student:', s.email);
  }

  console.log('\n=== DEMO CREDENTIALS (development only) ===');
  console.log('Student: student@demo.com / Demo1234!');
  console.log('Mentor:  mentor@demo.com  / Demo1234!');
  console.log('Admin:   admin@demo.com   / Demo1234!');
  console.log('==========================================\n');

  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
