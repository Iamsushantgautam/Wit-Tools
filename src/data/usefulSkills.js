import uiAnimationSkillZip from '../assets/Skills/ui-animation-skill.zip?url';

export const USEFUL_SKILLS = [
  {
    id: 'ui-animation-skill',
    slug: 'ui-animation-skill',
    title: 'UI Animation Skill',
    description:
      'Motion designer agent skill for Remotion (React) product promos, app concepts, AI/SaaS launch reels, and Apple-style UI animations tuned on 24 studied reference reels.',
    category: 'Design & Motion',
    kind: 'zip',
    downloadUrl: uiAnimationSkillZip,
    downloadFilename: 'ui-animation-skill.zip',
    githubUrl: '',
    sourceLabel: 'ui-animation-skill.zip',
    summaryLines: [
      'ui-animation/SKILL.md (Motion designer prompt & workflow)',
      'ui-animation/references/05-idea-library.md',
      'ui-animation/references/09-kit-api.md',
      'ui-animation/references/videos/ (Studied reference reel breakdowns)',
    ],
    installSteps: [
      {
        title: 'Download the skill ZIP',
        body: 'Click Download ZIP above to save ui-animation-skill.zip directly to your computer.',
      },
      {
        title: 'Extract the skill folder',
        body: 'Unzip the archive so you have the ui-animation directory containing SKILL.md and its references folder.',
      },
      {
        title: 'Add it to your agent skills path',
        body: 'Place the ui-animation folder inside your project .agents/skills/ or global agent skills directory.',
      },
      {
        title: 'Trigger it in your prompt',
        body: 'Ask your AI coding agent for a Remotion UI animation, app promo, or launch reel and it will load the skill.',
      },
    ],
    features: [
      'Includes core SKILL.md instructions for Remotion (React) UI motion reels',
      'Backed by 24 frame-by-frame studied reference reel breakdowns',
      'Covers camera motion, easing curves, transitions, pacing, and typography',
      'Works offline as a self-contained ZIP skill package',
    ],
    tags: ['UI Animation', 'Remotion', 'React', 'Motion Reels', 'SKILL.md', 'ZIP'],
    createdAt: '2026-12-25',
    updatedAt: '2026-12-25',
    isFree: true,
  },
  {
    id: 'jiwa-skill',
    slug: 'jiwa-voice-assistant',
    title: 'Jiwa Voice Assistant',
    description:
      'Open-source hands-free desktop voice assistant for Windows and macOS supporting Hindi, English, and Hinglish commands for desktop automation.',
    category: 'Voice & Automation',
    kind: 'github',
    downloadUrl: '',
    downloadFilename: '',
    githubUrl: 'https://github.com/AryaBandhu/jiwa',
    sourceLabel: 'github.com/AryaBandhu/jiwa',
    summaryLines: [
      'Repository: AryaBandhu/jiwa',
      'Platforms: Windows and macOS desktop environments',
      'Wake trigger: "Hey Jiwa"',
      'Languages: Hindi, English, and Hinglish voice commands',
    ],
    installSteps: [
      {
        title: 'Open the GitHub repository',
        body: 'Click Open on GitHub above to view source code, releases, and documentation at AryaBandhu/jiwa.',
      },
      {
        title: 'Download or clone locally',
        body: 'Clone the repository with git or grab a packaged build from the repository Releases page.',
      },
      {
        title: 'Follow repository setup steps',
        body: 'Install required dependencies and grant microphone/desktop automation permissions per the README.',
      },
      {
        title: 'Run hands-free voice commands',
        body: 'Say "Hey Jiwa" to open apps, click UI elements, or arrange windows in Hindi, English, or Hinglish.',
      },
    ],
    features: [
      'Hands-free "Hey Jiwa" wake trigger for desktop control',
      'Multilingual command recognition across Hindi, English, and Hinglish',
      'Supports opening applications, clicking controls, and arranging windows',
      'Open-source codebase hosted on GitHub for Windows and macOS',
    ],
    tags: ['Jiwa', 'Voice Assistant', 'Windows', 'macOS', 'Hinglish', 'GitHub'],
    createdAt: '2026-12-25',
    updatedAt: '2026-12-25',
    isFree: true,
  },
];

export function findUsefulSkillBySlug(slug) {
  return USEFUL_SKILLS.find((skill) => skill.slug === slug) || null;
}

export default USEFUL_SKILLS;
