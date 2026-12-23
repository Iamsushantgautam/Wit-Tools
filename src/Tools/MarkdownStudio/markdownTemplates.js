export const SECTION_LIBRARY = [
  {
    id: 'title-desc',
    name: 'Title and Description',
    markdown: `<h1 align="center">Hi 👋, I'm Your Name</h1>

<h3 align="center">
Full-Stack Developer | Open Source Contributor | Tech Enthusiast
</h3>

<p align="center">
Passionate developer focused on building scalable, responsive, and user-focused applications. Skilled in modern web technologies, clean architecture, and developer tooling. Always exploring performance optimization, scalable system design, and collaborative open-source projects.
</p>`,
  },
  {
    id: 'hr-line',
    name: 'HR Line',
    markdown: `---`,
  },
  {
    id: 'unordered-list',
    name: 'Unordered List',
    markdown: `- First list item\n- Second list item\n- Third list item`,
  },
  {
    id: 'ordered-list',
    name: 'Ordered List',
    markdown: `1. First step\n2. Second step\n3. Third step`,
  },
  {
    id: 'task-list',
    name: 'Task List (Checklist)',
    markdown: `- [x] Completed task\n- [ ] Pending task\n- [ ] Upcoming task`,
  },
  {
    id: 'blockquote',
    name: 'Blockquote',
    markdown: `> Highlighted quote or important callout note goes here.`,
  },
  {
    id: 'code-block',
    name: 'Code Block',
    markdown: `\`\`\`javascript\nfunction greet(name) {\n  return \`Hello, \${name}!\`;\n}\n\`\`\``,
  },
  {
    id: 'table-block',
    name: 'Table',
    markdown: `| Column 1 | Column 2 | Column 3 |\n| --- | --- | --- |\n| Row 1 | Value | Details |\n| Row 2 | Value | Details |`,
  },
  {
    id: 'bar-graph',
    name: 'Bar Graph (Chart)',
    markdown: `## Monthly Growth\n\n\`\`\`mermaid\nxychart-beta\n  title "Monthly Active Users"\n  x-axis [Jan, Feb, Mar, Apr, May, Jun]\n  bar [120, 190, 260, 340, 420, 560]\n\`\`\``,
  },
  {
    id: 'line-graph',
    name: 'Line Graph (Chart)',
    markdown: `## Performance Trend\n\n\`\`\`mermaid\nxychart-beta\n  title "API Response Time (req/s)"\n  x-axis [Week 1, Week 2, Week 3, Week 4, Week 5]\n  line [240, 310, 295, 420, 510]\n\`\`\``,
  },
  {
    id: 'pie-chart',
    name: 'Pie Chart (Mermaid)',
    markdown: `## Tech Stack Breakdown\n\n\`\`\`mermaid\npie title Module Usage\n  "Frontend" : 45\n  "Backend API" : 30\n  "Database" : 15\n  "DevOps" : 10\n\`\`\``,
  },
  {
    id: 'flowchart-diagram',
    name: 'Flowchart Diagram',
    markdown: `## System Architecture\n\n\`\`\`mermaid\nflowchart LR\n  A[Client App] --> B[API Gateway]\n  B -->|Auth| C[Auth Service]\n  B -->|Data| D[(Database)]\n\`\`\``,
  },
  {
    id: 'metrics-chart',
    name: 'Metrics Score Graph',
    markdown: `## Lighthouse Scores\n\n\`\`\`chart\ntitle: Core Web Metrics\ntype: bar\nPerformance: 96\nAccessibility: 98\nBest Practices: 94\nSEO: 95\n\`\`\``,
  },
  {
    id: 'github-stats',
    name: 'GitHub Stats Graphs',
    markdown: `## GitHub Stats\n\n<p align="center">\n  <img src="https://github-readme-stats.vercel.app/api?username=username&show_icons=true&theme=default" alt="GitHub Stats" height="165" />\n  <img src="https://github-readme-stats.vercel.app/api/top-langs/?username=username&layout=compact&theme=default" alt="Top Languages" height="165" />\n</p>`,
  },
  {
    id: 'callout-alerts',
    name: 'Callout Alerts',
    markdown: `> [!NOTE]\n> Helpful background context for readers setting up the project.\n\n> [!TIP]\n> Recommended workflow or shortcut to save time.\n\n> [!IMPORTANT]\n> Key configuration requirement before running in production.`,
  },
  {
    id: 'project-showcase',
    name: 'Project Showcase List',
    markdown: `## Featured Projects\n\n- **Project One** — Brief one-sentence description of what it does and the tech used. ([Live Demo](https://example.com) · [GitHub](https://github.com/username/project-one))\n- **Project Two** — Brief one-sentence description highlighting key features and stack. ([Live Demo](https://example.com) · [GitHub](https://github.com/username/project-two))\n- **Project Three** — Brief one-sentence description focused on performance and usability. ([Live Demo](https://example.com) · [GitHub](https://github.com/username/project-three))`,
  },
  {
    id: 'comparison-table',
    name: 'Feature Comparison Table',
    markdown: `## Feature Comparison\n\n| Feature | Starter | Pro | Enterprise |\n| --- | :---: | :---: | :---: |\n| Core Tools | ✅ | ✅ | ✅ |\n| Custom Export | ❌ | ✅ | ✅ |\n| API Access | ❌ | ✅ | ✅ |\n| Priority Support | ❌ | ❌ | ✅ |`,
  },
  {
    id: 'changelog-block',
    name: 'Changelog',
    markdown: `## Changelog\n\n### v1.2.0\n- Added interactive graph and flowchart blocks\n- Improved mobile responsiveness and export options\n\n### v1.1.0\n- Added custom color and layout controls`,
  },
  {
    id: 'social-media',
    name: 'Social Media',
    markdown: `<p align="left">\n  <a href="https://linkedin.com/in/username" target="_blank"><img src="https://raw.githubusercontent.com/rahuldkjain/github-profile-readme-generator/master/src/images/icons/Social/linked-in-alt.svg" alt="LinkedIn" height="32" /></a>&nbsp;&nbsp;\n  <a href="https://github.com/username" target="_blank"><img src="https://raw.githubusercontent.com/rahuldkjain/github-profile-readme-generator/master/src/images/icons/Social/github.svg" alt="GitHub" height="32" /></a>&nbsp;&nbsp;\n  <a href="https://x.com/username" target="_blank"><img src="https://raw.githubusercontent.com/rahuldkjain/github-profile-readme-generator/master/src/images/icons/Social/twitter.svg" alt="X / Twitter" height="32" /></a>&nbsp;&nbsp;\n  <a href="https://instagram.com/username" target="_blank"><img src="https://raw.githubusercontent.com/rahuldkjain/github-profile-readme-generator/master/src/images/icons/Social/instagram.svg" alt="Instagram" height="32" /></a>&nbsp;&nbsp;\n  <a href="https://youtube.com/@username" target="_blank"><img src="https://raw.githubusercontent.com/rahuldkjain/github-profile-readme-generator/master/src/images/icons/Social/youtube.svg" alt="YouTube" height="32" /></a>\n</p>`,
  },
  {
    id: 'opportunities',
    name: 'Opportunities',
    markdown: `### 💼 Opportunities\n\nOpen to **Internships** and **Full Time Roles**`,
  },
  {
    id: 'technical-expertise',
    name: 'Technical Expertise Icons',
    markdown: `### Technical Expertise\n\n<p align="left">\n  <img src="https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/bootstrap/bootstrap-original.svg" alt="Bootstrap" height="38" />&nbsp;&nbsp;\n  <img src="https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/c/c-original.svg" alt="C" height="38" />&nbsp;&nbsp;\n  <img src="https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/css3/css3-original.svg" alt="CSS3" height="38" />&nbsp;&nbsp;\n  <img src="https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/express/express-original.svg" alt="Express" height="38" />&nbsp;&nbsp;\n  <img src="https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/html5/html5-original.svg" alt="HTML5" height="38" />&nbsp;&nbsp;\n  <img src="https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/javascript/javascript-original.svg" alt="JavaScript" height="38" />&nbsp;&nbsp;\n  <img src="https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/laravel/laravel-original.svg" alt="Laravel" height="38" />&nbsp;&nbsp;\n  <img src="https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/mongodb/mongodb-original.svg" alt="MongoDB" height="38" />&nbsp;&nbsp;\n  <img src="https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/mysql/mysql-original.svg" alt="MySQL" height="38" />&nbsp;&nbsp;\n  <img src="https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/nodejs/nodejs-original.svg" alt="Node.js" height="38" />&nbsp;&nbsp;\n  <img src="https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/python/python-original.svg" alt="Python" height="38" />&nbsp;&nbsp;\n  <img src="https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/react/react-original.svg" alt="React" height="38" />&nbsp;&nbsp;\n  <img src="https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/tailwindcss/tailwindcss-original.svg" alt="Tailwind CSS" height="38" />\n</p>`,
  },
  {
    id: 'badges',
    name: 'Badges',
    markdown: `![Version](https://img.shields.io/badge/version-1.0.0-blue.svg) ![License](https://img.shields.io/badge/license-MIT-green.svg) ![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)`,
  },
  {
    id: 'features',
    name: 'Features',
    markdown: `## Features\n\n- Fast, lightweight, and privacy-first workflow\n- Responsive interface on desktop and mobile\n- Clean modular architecture and easy configuration\n- Cross-platform support`,
  },
  {
    id: 'demo',
    name: 'Demo',
    markdown: `## Demo\n\n- **Live Preview:** [https://example.com](https://example.com)\n- **Documentation:** [https://docs.example.com](https://docs.example.com)`,
  },
  {
    id: 'screenshots',
    name: 'Screenshots',
    markdown: `## Screenshots\n\n![App Screenshot](https://placehold.co/900x480/0f172a/ffffff?text=App+Preview)`,
  },
  {
    id: 'tech-stack',
    name: 'Tech Stack',
    markdown: `## Tech Stack\n\n- **Frontend:** React, Vite, CSS\n- **Backend:** Node.js, Express\n- **Database:** PostgreSQL / MongoDB\n- **Deployment:** Vercel / Docker`,
  },
  {
    id: 'installation',
    name: 'Installation',
    markdown: `## Installation\n\nClone the repository and install dependencies:\n\n\`\`\`bash\ngit clone https://github.com/username/project-name.git\ncd project-name\nnpm install\nnpm run dev\n\`\`\``,
  },
  {
    id: 'env-vars',
    name: 'Environment Variables',
    markdown: `## Environment Variables\n\nCreate a \`.env\` file in the root directory and configure:\n\n| Variable | Description | Example |\n| --- | --- | --- |\n| \`PORT\` | Server listening port | \`3000\` |\n| \`API_KEY\` | External service API key | \`your_api_key_here\` |\n| \`DATABASE_URL\` | Database connection string | \`postgres://localhost:5432/app\` |`,
  },
  {
    id: 'usage',
    name: 'Usage / Examples',
    markdown: `## Usage\n\n\`\`\`javascript\nimport { createClient } from 'your-package';\n\nconst client = createClient({ apiKey: process.env.API_KEY });\nconst result = await client.run();\nconsole.log(result);\n\`\`\``,
  },
  {
    id: 'api-reference',
    name: 'API Reference',
    markdown: `## API Reference\n\n### Get all items\n\n\`\`\`http\nGET /api/items\n\`\`\`\n\n| Parameter | Type | Description |\n| --- | --- | --- |\n| \`limit\` | \`number\` | Maximum items to return |\n| \`offset\` | \`number\` | Pagination offset |`,
  },
  {
    id: 'folder-structure',
    name: 'Folder Structure',
    markdown: `## Folder Structure\n\n\`\`\`text\n.\n├── src/\n│   ├── components/\n│   ├── pages/\n│   ├── utils/\n│   └── App.jsx\n├── public/\n└── package.json\n\`\`\``,
  },
  {
    id: 'running-tests',
    name: 'Running Tests',
    markdown: `## Running Tests\n\nTo run unit and integration tests:\n\n\`\`\`bash\nnpm run test\n\`\`\``,
  },
  {
    id: 'roadmap',
    name: 'Roadmap',
    markdown: `## Roadmap\n\n- [x] Core MVP release\n- [x] Responsive mobile layout\n- [ ] Dark mode theme toggle\n- [ ] Plugin & webhook integrations`,
  },
  {
    id: 'contributing',
    name: 'Contributing',
    markdown: `## Contributing\n\nContributions are always welcome!\n\n1. Fork the repository\n2. Create your feature branch (\`git checkout -b feat/amazing-feature\`)\n3. Commit your changes (\`git commit -m "Add amazing feature"\`)\n4. Push to the branch and open a Pull Request`,
  },
  {
    id: 'acknowledgements',
    name: 'Acknowledgements',
    markdown: `## Acknowledgements\n\n- [Awesome README Templates](https://github.com/matiassingers/awesome-readme)\n- [Shields.io Badges](https://shields.io)\n- All open-source contributors who helped shape this project`,
  },
  {
    id: 'authors',
    name: 'Authors',
    markdown: `## Authors\n\n- [@username](https://github.com/username)`,
  },
  {
    id: 'faq',
    name: 'FAQ',
    markdown: `## FAQ\n\n### Is this free to use?\n\nYes, this project is open-source and free for personal and commercial use.\n\n### Where can I report bugs?\n\nOpen an issue in the repository issue tracker with steps to reproduce.`,
  },
  {
    id: 'license',
    name: 'License',
    markdown: `## License\n\nDistributed under the [MIT License](https://choosealicense.com/licenses/mit/).`,
  },
  {
    id: 'appendix',
    name: 'Appendix',
    markdown: `## Appendix\n\nAdditional architecture notes, benchmarks, and migration guides can be placed here.`,
  },
];

export const MARKDOWN_TEMPLATES = [
  {
    id: 'open-source',
    title: 'Open Source Project',
    badge: 'Popular',
    desc: 'Complete GitHub repository README with badges, features, install steps, contributing, and MIT license.',
    filename: 'README.md',
    sectionIds: ['title-desc', 'badges', 'features', 'installation', 'usage', 'contributing', 'license'],
  },
  {
    id: 'web-app',
    title: 'SaaS / Web App Docs',
    badge: 'Full Stack',
    desc: 'Product overview, live demo links, tech stack, environment variables table, and roadmap checklist.',
    filename: 'README.md',
    sectionIds: ['title-desc', 'demo', 'features', 'tech-stack', 'env-vars', 'installation', 'roadmap', 'authors'],
  },
  {
    id: 'npm-cli',
    title: 'NPM Package / Library',
    badge: 'Developer',
    desc: 'Clean package docs focused on installation, code usage examples, API options table, and tests.',
    filename: 'README.md',
    sectionIds: ['title-desc', 'badges', 'installation', 'usage', 'api-reference', 'running-tests', 'license'],
  },
  {
    id: 'api-docs',
    title: 'REST API Documentation',
    badge: 'Backend',
    desc: 'Endpoint reference, request parameters table, environment configuration, and folder structure.',
    filename: 'API.md',
    sectionIds: ['title-desc', 'tech-stack', 'env-vars', 'api-reference', 'folder-structure', 'faq'],
  },
  {
    id: 'github-profile',
    title: 'GitHub Profile README',
    badge: 'Portfolio',
    desc: 'Personal developer introduction highlighting skills, featured work, and ways to connect.',
    filename: 'README.md',
    customMarkdown: `# Hi there, I'm Alex Morgan

Full-Stack Developer building fast, accessible web apps and open-source developer tools.

## About Me

- Currently working on browser-first productivity utilities
- Focused on React, TypeScript, Node.js, and system design
- Always happy to collaborate on open-source projects

## Tech Stack

| Area | Tools |
| --- | --- |
| Frontend | React, Next.js, Vite, Tailwind CSS |
| Backend | Node.js, Express, PostgreSQL, Redis |
| DevOps | Docker, GitHub Actions, Vercel |

## Connect With Me

- Portfolio: [https://example.com](https://example.com)
- GitHub: [@alexmorgan](https://github.com/alexmorgan)
- Email: [hello@example.com](mailto:hello@example.com)`,
  },
  {
    id: 'changelog',
    title: 'Changelog / Release Notes',
    badge: 'Releases',
    desc: 'Structured Keep-a-Changelog format with version headings, Added/Changed/Fixed groups.',
    filename: 'CHANGELOG.md',
    customMarkdown: `# Changelog

All notable changes to this project will be documented in this file.

## [1.2.0] - 2026-12-23

### Added
- Interactive Markdown previewer and template gallery
- One-click GitHub README importer

### Changed
- Improved responsive layout across mobile screens

### Fixed
- Fixed fenced code block wrapping inside narrow containers

## [1.0.0] - 2026-11-01

### Added
- Initial public release`,
  },
];

let sectionUid = 0;

export function generateSectionUid() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `sec-${crypto.randomUUID()}`;
  }
  return `sec-${Date.now().toString(36)}-${(++sectionUid).toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 7)}`;
}

export function createSectionItem(presetId, overrideTitle, overrideMarkdown) {
  const preset = SECTION_LIBRARY.find((s) => s.id === presetId);
  const name = overrideTitle || preset?.name || 'Custom Section';
  const markdown = overrideMarkdown ?? preset?.markdown ?? `## ${name}\n\nWrite your content here.`;
  return {
    uid: generateSectionUid(),
    presetId: preset?.id || 'custom',
    name,
    defaultMarkdown: markdown,
    markdown,
  };
}

export function buildSectionsFromTemplate(template) {
  if (!template) return [createSectionItem('title-desc')];
  if (template.customMarkdown) {
    return parseMarkdownToSections(template.customMarkdown);
  }
  return template.sectionIds.map((id) => createSectionItem(id));
}

export function parseMarkdownToSections(rawText) {
  const text = String(rawText || '').replace(/\r\n/g, '\n').trim();
  if (!text) return [createSectionItem('title-desc')];

  const lines = text.split('\n');
  const groups = [];
  let currentName = 'Introduction';
  let buffer = [];
  let inCodeFence = false;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (/^```/.test(line.trim())) {
      inCodeFence = !inCodeFence;
      buffer.push(line);
      continue;
    }

    if (!inCodeFence && /^#{1,2}\s+(.+)$/.test(line)) {
      if (buffer.some((l) => l.trim().length > 0)) {
        groups.push({ name: currentName, markdown: buffer.join('\n').trim() });
      }
      const match = line.match(/^#{1,2}\s+(.+)$/);
      currentName = match[1].replace(/[*_`[\]]/g, '').trim() || 'Section';
      buffer = [line];
    } else if (!inCodeFence && /^<h[12]\b[^>]*>(.+?)<\/h[12]>/i.test(line.trim())) {
      if (buffer.some((l) => l.trim().length > 0)) {
        groups.push({ name: currentName, markdown: buffer.join('\n').trim() });
      }
      const hMatch = line.trim().match(/^<h[12]\b[^>]*>(.+?)<\/h[12]>/i);
      currentName = hMatch[1].replace(/<[^>]+>/g, '').trim() || 'Section';
      buffer = [line];
    } else {
      buffer.push(line);
    }
  }

  if (buffer.some((l) => l.trim().length > 0)) {
    groups.push({ name: currentName, markdown: buffer.join('\n').trim() });
  }

  if (groups.length === 0) {
    return [createSectionItem('custom', 'Document', text)];
  }

  return groups.map((g) => createSectionItem('custom', g.name, g.markdown));
}

function parseGithubInput(rawInput) {
  const clean = String(rawInput || '').trim();
  if (!clean) return { type: 'invalid' };

  // Direct raw URL
  if (/^https?:\/\/raw\.githubusercontent\.com\//i.test(clean) || /\.md(\?.*)?$/i.test(clean)) {
    if (clean.includes('github.com/') && clean.includes('/blob/')) {
      const converted = clean
        .replace('https://github.com/', 'https://raw.githubusercontent.com/')
        .replace('/blob/', '/');
      return { type: 'raw', url: converted };
    }
    return { type: 'raw', url: clean };
  }

  // GitHub repo URL or owner/repo shorthand
  const urlMatch = clean.match(/github\.com\/([^/\s]+)\/([^/\s#?]+)/i);
  if (urlMatch) {
    return {
      type: 'repo',
      owner: urlMatch[1],
      repo: urlMatch[2].replace(/\.git$/i, ''),
    };
  }

  const shortMatch = clean.match(/^([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+)$/);
  if (shortMatch) {
    return { type: 'repo', owner: shortMatch[1], repo: shortMatch[2] };
  }

  return { type: 'invalid' };
}

export async function fetchGithubReadme(rawInput) {
  const parsed = parseGithubInput(rawInput);
  if (parsed.type === 'invalid') {
    throw new Error('Enter a public GitHub repo (e.g. facebook/react), GitHub URL, or raw .md link.');
  }

  if (parsed.type === 'raw') {
    const res = await fetch(parsed.url);
    if (!res.ok) throw new Error(`Could not fetch Markdown file (HTTP ${res.status}).`);
    const content = await res.text();
    const filePart = parsed.url.split('/').pop()?.split('?')[0] || 'README.md';
    const rawBaseUrl = parsed.url.replace(/[^/]*(\?.*)?$/, '');
    return { markdown: content, filename: filePart, sourceLabel: parsed.url, rawBaseUrl };
  }

  // Use GitHub REST API raw accept header (CORS-friendly, no base64 decode issues)
  const apiUrl = `https://api.github.com/repos/${encodeURIComponent(parsed.owner)}/${encodeURIComponent(parsed.repo)}/readme`;
  const res = await fetch(apiUrl, {
    headers: { Accept: 'application/vnd.github.raw+json' },
  });

  if (res.ok) {
    const content = await res.text();
    return {
      markdown: content,
      filename: `${parsed.repo}-README.md`,
      sourceLabel: `github.com/${parsed.owner}/${parsed.repo}`,
      rawBaseUrl: `https://raw.githubusercontent.com/${parsed.owner}/${parsed.repo}/HEAD/`,
    };
  }

  // Fallback to common branch raw URLs
  for (const branch of ['main', 'master']) {
    const rawBaseUrl = `https://raw.githubusercontent.com/${parsed.owner}/${parsed.repo}/${branch}/`;
    const rawUrl = `${rawBaseUrl}README.md`;
    const rawRes = await fetch(rawUrl);
    if (rawRes.ok) {
      const content = await rawRes.text();
      return {
        markdown: content,
        filename: `${parsed.repo}-README.md`,
        sourceLabel: `github.com/${parsed.owner}/${parsed.repo}`,
        rawBaseUrl,
      };
    }
  }

  throw new Error(
    `Could not find a public README for "${parsed.owner}/${parsed.repo}" (status ${res.status}).`
  );
}
