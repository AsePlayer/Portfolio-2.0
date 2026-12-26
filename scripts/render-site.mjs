export function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[character]);
}

function escapeContent(value) {
  if (typeof value === 'string') return escapeHtml(value);
  if (Array.isArray(value)) return value.map(escapeContent);
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, escapeContent(item)]));
  }
  return value;
}

export function renderDocument(data, template, year = new Date().getUTCFullYear()) {
  const safe = escapeContent(data);
  const schema = {
    '@context': 'https://schema.org', '@type': 'Person',
    '@id': `${data.seo.url}#person`,
    name: data.person.name, url: data.seo.url, email: `mailto:${data.person.email}`,
    jobTitle: data.seo.jobTitle,
    worksFor: { '@type': 'Organization', name: data.person.currentEmployer },
    sameAs: Object.values(data.links).filter(isUsableLink),
    knowsAbout: data.seo.knowsAbout
  };
  const workSchema = {
    '@context': 'https://schema.org', '@type': 'ItemList',
    name: data.selectedWork.headline,
    itemListElement: data.selectedWork.items.map((item, index) => ({
      '@type': 'ListItem', position: index + 1,
      item: {
        '@type': 'CreativeWork', name: item.title, abstract: item.summary,
        url: `${data.seo.url}#work-${item.id}`,
        author: {'@id': `${data.seo.url}#person`}
      }
    }))
  };
  const jsonLd = (value) => `<script type="application/ld+json">${JSON.stringify(value, null, 2).replaceAll('<', '\\u003c')}</script>`;
  const shareImage = data.seo.image ? escapeHtml(new URL(data.seo.image.path, data.seo.url).href) : '';
  const values = {
    name: safe.person.name, initials: safe.person.initials, year,
    navigation: safe.nav.map(({ href, label }) => `<li><a href="${href}"${newTabAttributes(href)}>${label}${href === '#contact' ? icon('external') : ''}</a></li>`).join(''),
    content: [
      heroSection(safe), expertiseSection(safe.expertise), selectedWorkSection(safe.selectedWork),
      experienceSection(safe.experience), projectsSection(safe.projects), skillsSection(safe.skills),
      educationSection(safe.education), contactSection(safe)
    ].join('\n'),
    metadata: `<title>${safe.seo.title}</title>
  <meta name="description" content="${safe.seo.description}">
  <meta name="author" content="${safe.person.name}">
  <link rel="canonical" href="${safe.seo.url}">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="${safe.person.name} Portfolio">
  <meta property="og:title" content="${safe.seo.title}">
  <meta property="og:description" content="${safe.seo.socialDescription}">
  <meta property="og:url" content="${safe.seo.url}">
  ${shareImage ? `<meta property="og:image" content="${shareImage}">
  <meta property="og:image:alt" content="${safe.seo.image.alt}">
  ${safe.seo.image.width ? `<meta property="og:image:width" content="${safe.seo.image.width}">
  <meta property="og:image:height" content="${safe.seo.image.height}">` : ''}` : ''}
  <meta name="twitter:card" content="${shareImage ? 'summary_large_image' : 'summary'}">
  <meta name="twitter:title" content="${safe.seo.title}">
  <meta name="twitter:description" content="${safe.seo.socialDescription}">
  ${shareImage ? `<meta name="twitter:image" content="${shareImage}">
  <meta name="twitter:image:alt" content="${safe.seo.image.alt}">` : ''}
  ${jsonLd(schema)}
  ${jsonLd(workSchema)}`
  };
  return template.replace(/\{\{(\w+)\}\}/g, (match, key) => {
    if (!(key in values)) throw new Error(`Unknown template placeholder: ${key}`);
    return values[key];
  }).replace(/\r\n/g, '\n').replace(/[\t ]+$/gm, '');
}

const icons = {
  linkedin: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.98 3.5C4.98 4.88 3.86 6 2.48 6S0 4.88 0 3.5 1.12 1 2.5 1s2.48 1.12 2.48 2.5zM.5 8h3.98v16H.5V8zM9.5 8h3.82v2.18h.05c.53-1 1.82-2.06 3.75-2.06C21.2 8.12 24 10 24 14.46V24h-4v-8.7c0-2.16-.04-4.94-3-4.94-3 0-3.46 2.34-3.46 4.76V24h-4V8z"/></svg>',
  github: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 .5C5.73.5.9 5.33.9 11.6c0 4.78 3.1 8.83 7.4 10.26.54.1.74-.24.74-.53 0-.26-.01-1.12-.02-2.03-3.01.66-3.64-1.45-3.64-1.45-.49-1.26-1.2-1.6-1.2-1.6-.98-.67.07-.66.07-.66 1.08.08 1.65 1.11 1.65 1.11.96 1.64 2.52 1.17 3.14.9.1-.7.38-1.17.69-1.44-2.4-.27-4.93-1.2-4.93-5.36 0-1.18.42-2.14 1.11-2.9-.11-.28-.48-1.4.11-2.92 0 0 .9-.29 2.95 1.11a10.2 10.2 0 0 1 5.38 0c2.04-1.4 2.94-1.11 2.94-1.11.59 1.52.22 2.64.11 2.92.69.76 1.11 1.72 1.11 2.9 0 4.17-2.53 5.08-4.94 5.35.39.33.73.98.73 1.98 0 1.43-.01 2.58-.01 2.93 0 .29.2.63.75.52 4.3-1.44 7.39-5.48 7.39-10.26C23.1 5.33 18.27.5 12 .5z"/></svg>',
};

const drawings = {
  down: '<path d="M12 4v16m-7-7 7 7 7-7"/>',
  external: '<path d="M6 18 18 6M6 6h12v12"/>',
  document: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M8 12h8M8 16h6"/>',
  email: '<rect x="2" y="4" width="20" height="16" rx="2.5"/><path d="m3 6 9 7 9-7"/>',
  chart: '<path d="M3 3v18h18M7 17v-4m6 4v-7m6 7V7M7 9l5-4 3 1 5-4"/>',
  database: '<ellipse cx="11" cy="5" rx="8" ry="3"/><path d="M3 5v13c0 1.7 3.6 3 8 3M19 5v6M3 11c0 1.7 3.6 3 8 3h1m2.5 4 2.5 2.5 5-6"/>',
  systems: '<rect x="8" y="2" width="8" height="6" rx="1.4"/><rect x="1.5" y="16" width="7" height="6" rx="1.4"/><rect x="15.5" y="16" width="7" height="6" rx="1.4"/><path d="M12 8v4m-7 4v-4h14v4"/>',
  workflow: '<path d="M4 8a9 9 0 0 1 15-2l2 2m0-5v5h-5M20 16a9 9 0 0 1-15 2l-2-2m0 5v-5h5M13 7l-4 6h6l-4 5"/>',
  degree: '<path d="m2 9 10-5 10 5-10 5zM6 11v6q6 5 12 0v-6M22 9v7"/>',
  award: '<circle cx="12" cy="9" r="7"/><path d="m8 15-1 7 5-3 5 3-1-7M9 9l2 2 4-4"/>'
};

function icon(name) {
  return icons[name] || `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${drawings[name]}</svg>`;
}

function heroSection({person, hero, links}) {
  const profiles = [
    ['linkedin', 'LinkedIn profile', links.linkedin],
    ['github', 'GitHub profile', links.github],
    ['email', `Email ${person.name}`, `mailto:${person.email}`]
  ].filter(([, , href]) => isUsableLink(href));

  return `<section id="home" class="hero" aria-labelledby="name">
    <div class="container hero-inner">
      <div class="hero-copy">
        <h1 id="name">${person.name}</h1>
        <p class="headline">${person.title}</p>
        <p class="subheadline">${hero.subheadline}</p>
        <div class="hero-actions">
          ${hero.actions.map(({label, href, style}) => `<a class="button ${style}" href="${href}"${newTabAttributes(href)}>${href === person.resume ? icon('document') : ''}${label}${href.startsWith('#') ? icon('down') : ''}</a>`).join('')}
          <div class="profiles">
            ${profiles.map(([key, label, href]) => `<a href="${href}" aria-label="${label}" title="${label}"${newTabAttributes(href)}>${icon(key)}</a>`).join('')}
          </div>
        </div>
      </div>
      <img class="hero-art" src="assets/data-layers.svg" alt="" width="640" height="520">
    </div>
  </section>`;
}

function section(id, title, body) {
  return `<section id="${id}" class="section" aria-labelledby="${id}-heading">
    <div class="container">
      <h2 id="${id}-heading">${title}</h2>
      ${body}
    </div>
  </section>`;
}

function expertiseSection({headline, items}) {
  return section('expertise', headline, `<ul class="expertise-list">
    ${items.map(item => `<li>
      <span class="symbol">${icon(item.icon)}</span>
      <h3>${item.title}</h3>
      <p>${item.text}</p>
    </li>`).join('')}
  </ul>`);
}

function selectedWorkSection({headline, items}) {
  return section('work', headline, `<div class="studies">
    ${items.map(study => `<details id="work-${study.id}" class="case-study">
      <summary aria-labelledby="work-${study.id}-title" aria-describedby="work-${study.id}-summary">
        <span class="category">${study.category}</span>
        <span class="case-intro">
          <span class="case-title" id="work-${study.id}-title">${study.title}</span>
          <span id="work-${study.id}-summary">${study.summary}</span>
        </span>
        <span class="expand" aria-hidden="true"></span>
      </summary>
      <div class="case-body">
        <div class="case-text">
          <p>${study.challenge}</p>
          <p>${study.approach}</p>
          ${study.breakdown ? `<dl class="breakdown">
            ${study.breakdown.map(entry => `<div><dt>${entry.label}</dt><dd>${entry.text}</dd></div>`).join('')}
          </dl>` : ''}
          ${study.flow ? `<ol class="flow" aria-label="Workflow">${study.flow.map(step => `<li>${step}</li>`).join('')}</ol>` : ''}
          <p class="outcome">${study.outcome}</p>
        </div>
        <div class="methods">
          <h3>Tools &amp; methods</h3>
          <ul>${study.technologies.map(item => `<li>${item}</li>`).join('')}</ul>
        </div>
      </div>
    </details>`).join('')}
  </div>`);
}

function experienceSection({headline, items}) {
  return section('experience', headline, `<ol class="experience-list">
    ${items.map(item => `<li>
      <p class="dates">${item.date}${item.type ? `<span class="employment-type">${item.type}</span>` : ''}</p>
      <div>
        <h3>${item.role}</h3>
        <p class="employer">${item.organization}</p>
        <ul class="responsibilities">
          ${item.responsibilities.map(text => `<li>${text}</li>`).join('')}
        </ul>
        ${item.note ? `<p class="note">${item.note}</p>` : ''}
      </div>
    </li>`).join('')}
  </ol>`);
}

function projectsSection(projects) {
  if (!projects) return '';
  return section('projects', projects.headline, `<ul class="project-list">
    ${projects.items.map(project => `<li>
      <a href="${project.href}"${newTabAttributes(project.href)} aria-labelledby="project-${project.id}-action project-${project.id}">
        ${project.preview ? `<img src="${project.preview}" alt="" width="900" height="520" loading="lazy">` : ''}
        <h3 id="project-${project.id}">${project.title}</h3>
        <p>${project.summary}</p>
        <p class="project-tools">${project.technologies.join(' · ')}</p>
        <span class="text-link" id="project-${project.id}-action">${project.actionLabel || 'Open project'} ${icon('external')}</span>
      </a>
    </li>`).join('')}
  </ul>`);
}

function skillsSection({headline, groups}) {
  return section('skills', headline, `<div class="skill-groups">
    ${groups.map(group => `<div>
      <h3>${group.title}</h3>
      <ul>${group.items.map(item => `<li>${item}</li>`).join('')}</ul>
    </div>`).join('')}
  </div>`);
}

function educationSection({headline, items}) {
  return section('education', headline, `<ul class="credentials">
    ${items.map(item => `<li>
      <span class="symbol">${icon(item.icon)}</span>
      <div>
        <h3>${item.title}</h3>
        <p>${item.organization} · ${item.detail}</p>
        ${item.link && isUsableLink(item.link.href) ? `<a class="text-link" href="${item.link.href}"${newTabAttributes(item.link.href)}>${item.link.label} ${icon('external')}</a>` : ''}
      </div>
    </li>`).join('')}
  </ul>`);
}

function contactSection({contact, person, links}) {
  const destinations = [
    ['email', person.email, `mailto:${person.email}`],
    ['linkedin', 'LinkedIn', links.linkedin],
    ['github', 'GitHub', links.github],
    ['document', 'View résumé (PDF)', person.resume]
  ].filter(([, , href]) => isUsableLink(href));

  return section('contact', contact.headline, `<p>${contact.text}</p>
    <ul class="contact-links">
      ${destinations.map(([key, label, href]) => `<li><a href="${href}"${newTabAttributes(href)}>${icon(key)}${label}</a></li>`).join('')}
    </ul>`);
}

function newTabAttributes(href) {
  const opensInNewTab = /^https?:\/\//i.test(href) || /\.pdf(?:[?#]|$)/i.test(href);
  return opensInNewTab ? ' target="_blank" rel="noopener noreferrer"' : '';
}

function isUsableLink(value) {
  return typeof value === 'string' && value.trim() !== '' && value.trim() !== '#';
}
