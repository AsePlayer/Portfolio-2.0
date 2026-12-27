import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { escapeHtml, renderDocument } from './render-site.mjs';
import { validateContent } from './validate-content.mjs';
import os from 'node:os';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const data = JSON.parse(fs.readFileSync(path.join(root, 'data/site.json'), 'utf8'));
const template = fs.readFileSync(path.join(root, 'templates/index.html'), 'utf8');
const examples = (content) => content.selectedWork.items;
const structuredData = (html) => [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((match) => JSON.parse(match[1]));

test('professional case studies, credentials, and contact ship as HTML', () => {
  assert.deepEqual(validateContent(data, root), []);
  const html = renderDocument(data, template, 2026);
  for (const value of [data.hero.subheadline, data.selectedWork.headline, ...data.expertise.items.flatMap(item => [item.title, item.text]),
    ...examples(data).flatMap(item => [item.title, ...item.paragraphs, ...item.technologies]),
    data.contact.text, ...data.education.items.map(item => item.title)]) {
    assert.ok(html.includes(escapeHtml(value)), 'Missing content: ' + value);
  }
  assert.ok(html.includes('href="mailto:' + data.person.email + '"'));
  assert.ok(!html.includes('<form') && !html.includes('{{'));
});

test('content is escaped in text, attributes, and structured data', () => {
  const copy = structuredClone(data);
  copy.person.name = 'Ryan <script>alert("x")</script>';
  const example = examples(copy)[0];
  example.title = '" onclick="alert(1)';
  example.paragraphs[0] = '<img src=x onerror=alert(1)>';
  examples(copy)[0].technologies[0] = '<script>bad()</script>';
  copy.contact.headline = '"><script>alert(1)</script>';
  const html = renderDocument(copy, template, 2026);
  assert.ok(!html.includes('<script>alert'));
  assert.ok(html.includes('Ryan &lt;script&gt;alert(&quot;x&quot;)'));
  assert.ok(html.includes('&lt;img src=x onerror=alert(1)&gt;'));
  const schema = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
  assert.equal(schema.name, copy.person.name);
});

test('invalid selected-work and nested case-study structures fail without crashing', () => {
  for (const value of [null, {}, {items: 'incorrect'}, {items: [null]}, {items: [{featured: true}, null]}]) {
    const copy = structuredClone(data);
    copy.selectedWork = value;
    assert.ok(validateContent(copy, root).some(error => error.includes('selectedWork')));
  }
});

test('broken anchors, unsafe URLs, public phone numbers, and résumé traversal fail validation', () => {
  const edits = [
    (copy) => { copy.nav[0].href = '#missing'; },
    (copy) => { copy.links.github = 'javascript:alert(1)'; },
    (copy) => { copy.contact.text += ' Call 555-123-4567'; },
    (copy) => { copy.person.resume = '../private.pdf'; }
  ];
  for (const edit of edits) {
    const copy = structuredClone(data);
    edit(copy);
    assert.ok(validateContent(copy, root).length > 0);
  }
});

test('experience distinguishes independent work and the earlier volunteer period', () => {
  const html = renderDocument(data, template);
  for (const item of data.experience.items) {
    for (const value of [item.role, item.organization, item.date]) assert.ok(html.includes(escapeHtml(value)));
    for (const entry of item.responsibilities) assert.ok(html.includes(`<li>${escapeHtml(entry)}</li>`));
  }
  assert.equal(data.experience.items[1].type, 'Independent Development');
  assert.ok(html.includes(data.experience.items[1].type));
  assert.match(data.experience.items[2].note, /volunteered .*2015 to 2017/i);
  assert.ok(html.includes(data.experience.items[2].note));
});

test('employment details require substantive entries and render as plain text', () => {
  const copy = structuredClone(data);
  const role = copy.experience.items[0];
  for (const value of [undefined, [], 'Reporting', ['']]) {
    role.responsibilities = value;
    assert.ok(validateContent(copy, root).some(error => error.includes('responsibilities')));
  }
  role.responsibilities = ['<b>Reports</b>'];
  assert.ok(renderDocument(copy, template).includes('<li>&lt;b&gt;Reports&lt;/b&gt;</li>'));
});

test('a missing optional résumé or profile leaves no empty links', () => {
  const copy = structuredClone(data);
  copy.person.resume = '';
  copy.links.github = '';
  copy.nav = copy.nav.filter(item => item.href.startsWith('#'));
  copy.hero.actions = copy.hero.actions.filter(item => item.href.startsWith('#'));
  assert.deepEqual(validateContent(copy, root), []);
  assert.doesNotMatch(renderDocument(copy, template), /href=""|href="[^"]+\.pdf"|GitHub profile/);
});

test('professional work has seven accessible disclosures in the eight-section portfolio', () => {
  const html = renderDocument(data, template);
  assert.deepEqual([...html.matchAll(/<section id="([^"]+)"/g)].map(m => m[1]),
    ['home', 'expertise', 'work', 'experience', 'projects', 'skills', 'education', 'contact']);
  assert.equal((html.match(/<details /g) || []).length, 7);
  for (const item of examples(data)) {
    const id = 'work-' + item.id;
    const body = html.split('<details id="' + id + '" class="case-study">')[1].split('</details>')[0];
    assert.ok(body.includes('<summary aria-labelledby="' + id + '-title">'));
    assert.ok(body.includes('id="' + id + '-title">' + escapeHtml(item.title)));
    assert.deepEqual([...body.matchAll(/<p>(.*?)<\/p>/g)].map(match => match[1]), item.paragraphs.map(escapeHtml));
    assert.ok(body.indexOf('<h3>Capabilities</h3>') > body.lastIndexOf('</p>'));
    assert.deepEqual([...body.matchAll(/<li>(.*?)<\/li>/g)].map(match => match[1]), item.technologies.map(escapeHtml));
  }
});

test('resume PDF opens directly from navigation, hero, and compact contact links', () => {
  const html = renderDocument(data, template, 2026);
  assert.equal(data.nav.find((item) => item.label === 'Résumé').href, data.person.resume);
  assert.ok(html.includes(`<a href="${data.person.resume}" target="_blank" rel="noopener noreferrer">Résumé</a>`));
  const links = [...html.matchAll(/<a\b[^>]*>/g)].filter(([tag]) => tag.includes(`href="${data.person.resume}"`));
  assert.equal(links.length, 3);
  for (const [tag] of links) assert.ok(tag.includes('target="_blank"') && tag.includes('noopener noreferrer'));
  const contact = html.match(/<section id="contact"[\s\S]*?<\/section>/)[0];
  assert.equal((contact.match(/<a\b/g) || []).length, 4);
  assert.ok(contact.includes('LinkedIn') && contact.includes(data.person.email));
  assert.ok(!html.includes('<form') && !contact.includes('YouTube'));
  assert.deepEqual(Object.keys(data.links), ['linkedin','github']);
});

test('retired metrics, resume panels, and unrelated social links fail validation', () => {
  const edits = [
    (copy) => { copy.impact = null; },
    (copy) => { copy.impact = {items:[]}; },
    (copy) => { copy.resume = {headline:'Want the full picture?'}; },
    (copy) => { copy.links.youtube = 'https://www.youtube.com/@AsePlayer'; },
    (copy) => { copy.nav.find((item) => item.label === 'Résumé').href = '#resume'; },
    (copy) => { copy.nav.find((item) => item.label === 'Résumé').href = 'data/other.pdf'; },
    (copy) => { examples(copy)[0].metric = 'missing'; },
    (copy) => { examples(copy)[0].metric = {}; }
  ];
  for (const edit of edits) {
    const copy = structuredClone(data);
    edit(copy);
    assert.ok(validateContent(copy, root).length > 0);
  }
});

test('case-study fields, narrative paragraphs, and capabilities are validated', () => {
  const edits = [
    copy => { examples(copy)[0].featured = false; },
    copy => { copy.selectedWork.items.at(-1).featured = true; },
    copy => { examples(copy)[1].id = examples(copy)[0].id; },
    copy => { examples(copy)[0].id = 'Invalid ID'; },
    copy => { examples(copy)[0].featured = 'true'; },
    copy => { delete examples(copy)[0].paragraphs; },
    copy => { examples(copy)[0].paragraphs = []; },
    copy => { examples(copy)[0].technologies = []; },
    copy => { examples(copy)[0].technologies = 'SQL'; },
    copy => { examples(copy)[0].technologies = Array(7).fill('SQL'); },
    copy => { examples(copy)[0].paragraphs = 'text'; },
    copy => { examples(copy)[0].paragraphs[0] = 'A'.repeat(601); },
    copy => { examples(copy)[0].title = 'Magazine Circulation Automation'; },
    copy => { examples(copy)[0].paragraphs[0] = '  '; },
    copy => { examples(copy)[1].paragraphs[1] = null; }
  ];
  for (const edit of edits) {
    const copy = structuredClone(data);
    edit(copy);
    assert.ok(validateContent(copy, root).length > 0);
  }
});



test('source and markup omit metrics and unsupported technologies', () => {
  const copy = JSON.stringify(data) + renderDocument(data, template);
  assert.doesNotMatch(copy, /subscribers|\d+M\+ views|magazine circulation|Power BI|selected impact|class="example-scale"/i);
  assert.ok(!copy.includes('id="impact"') && !copy.includes('id="resume"'));
  const withMetrics = structuredClone(data);
  withMetrics.projects.items[2].highlight = 'Subscribers';
  assert.ok(validateContent(withMetrics, root).length);
});

test('professional identity, work and employer are consistent across page and metadata', () => {
  const html = renderDocument(data, template);
  const hero = html.match(/<section id="home"[\s\S]*?<\/section>/)[0];
  assert.equal(data.person.title, 'Data Operations & Business Intelligence');
  assert.ok(hero.includes(escapeHtml(data.person.title)));
  assert.ok(data.seo.title.includes(data.person.title) && data.seo.image.alt.includes(data.person.title));
  assert.ok(hero.includes('href="#work"') && hero.includes('mailto:' + data.person.email));
  const person = structuredData(html)[0];
  assert.equal(person.jobTitle, 'Data Operations Coordinator');
  assert.equal(person.worksFor.name, data.person.currentEmployer);
});

test('expertise, skills, education, and credential links are validated', () => {
  assert.deepEqual(data.skills.groups.map(group => group.title), ['Data & Analytics', 'Systems & Automation', 'Applied AI']);
  assert.equal(data.expertise.items.length, 4);
  assert.deepEqual(data.education.items.map(item => item.title),
    ['Bachelor of Science in Computer Science', 'Salesforce Certified Data 360 Consultant']);
  const html = renderDocument(data, template);
  assert.ok(html.includes('Cum Laude') && html.includes(data.education.items[1].link.href));
  for (const edit of [
    copy => copy.expertise.items.pop(),
    copy => { copy.expertise.items[0].icon = 'missing'; },
    copy => copy.skills.groups.pop(),
    copy => { copy.education.items[1].link.href = 'javascript:alert(1)'; },
    copy => { copy.skills.groups[0].items = ['SQL', '']; }
  ]) {
    const copy = structuredClone(data);
    edit(copy);
    assert.ok(validateContent(copy, root).length);
  }
});

test('only rendered case studies can be navigation and hero destinations', () => {
  const copy = structuredClone(data);
  copy.nav[0].href = '#work-' + examples(copy)[0].id;
  copy.hero.actions[0].href = '#work-' + examples(copy)[1].id;
  assert.deepEqual(validateContent(copy, root), []);
  copy.nav[0].href = '#work-missing';
  assert.ok(validateContent(copy, root).some(error => error.includes('Navigation target')));
});

test('public identity stays aligned with Data Operations Coordinator and avoids title inflation', () => {
  assert.equal(data.person.currentRole, 'Data Operations Coordinator');
  assert.equal(data.experience.items[0].role, data.person.currentRole);
  assert.equal(data.seo.jobTitle, data.person.currentRole);
  for (const edit of [
    (copy) => { copy.person.title = 'Data Analyst'; },
    (copy) => { copy.seo.description = 'Ryan is a data and operations analyst.'; },
    ...['Solutions Architect', 'Senior Analyst', 'Data Engineer', 'Data Architect', 'Salesforce Architect', 'Business Systems Analyst', 'expert', 'thought leader', 'enterprise leader'].map((title) =>
      (copy) => { copy.hero.subheadline = `Ryan is a ${title}.`; }),
    (copy) => { copy.person.currentRole = copy.seo.jobTitle = 'Data Architect'; },
    (copy) => { copy.experience.items[0].role = 'Platform Manager'; },
    (copy) => { copy.seo.jobTitle = 'Business Systems Analyst'; }
  ]) {
    const copy = structuredClone(data);
    edit(copy);
    assert.ok(validateContent(copy, root).length > 0);
  }
});

test('case-study structured data stay linked to Person and escape text', () => {
  const copy = structuredClone(data);
  examples(copy)[0].paragraphs[0] = 'Example </script><script>alert(1)</script>';
  examples(copy)[0].paragraphs[1] = '<img src=x onerror=alert(1)>';
  const html = renderDocument(copy, template, 2026);
  const blocks = structuredData(html);
  assert.equal(blocks.length, 2);
  assert.equal(blocks[0]['@type'], 'Person');
  const work = blocks[1].itemListElement;
  assert.equal(work.length, examples(copy).length);
  work.forEach(({item, position}, i) => {
    const study = examples(copy)[i];
    assert.equal(position, i + 1);
    assert.equal(item['@type'], 'CreativeWork');
    assert.equal(item.name, study.title);
    assert.equal(item.author['@id'], blocks[0]['@id']);
    assert.equal(item.text, study.paragraphs.join('\n\n'));
    assert.equal(item.url, data.seo.url + '#work-' + study.id);
  });
  assert.ok(!html.includes('<script>alert(1)') && !html.includes('<img src=x'));
});

test('optional share image validates its asset and renders absolute social metadata', () => {
  const fixtureRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'portfolio-share-'));
  const asset = 'share.png';
  // Small fixture exercises optional images independently of the production share asset.
  fs.writeFileSync(path.join(fixtureRoot, asset), Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jf1sAAAAASUVORK5CYII=', 'base64'));
  try {
    const copy = structuredClone(data);
    copy.person.resume = '';
    copy.nav = copy.nav.filter((item) => item.href.startsWith('#'));
    copy.hero.actions = copy.hero.actions.filter((item) => item.href.startsWith('#'));
    delete copy.projects;
    copy.nav = copy.nav.filter(item => item.href !== '#projects');
    copy.seo.image = {path:asset,alt:'Ryan & his work'};
    assert.deepEqual(validateContent(copy, fixtureRoot), []);
    const html = renderDocument(copy, template, 2026);
    assert.ok(html.includes('property="og:image" content="https://ryanscott.org/share.png"'));
    assert.ok(html.includes('name="twitter:image" content="https://ryanscott.org/share.png"'));
    assert.ok(html.includes('name="twitter:card" content="summary_large_image"'));
    assert.ok(html.includes('Ryan &amp; his work'));
    for (const unsafe of ['missing.png', '../private.png', 'https://other.example/share.png', 'share.svg']) {
      copy.seo.image.path = unsafe;
      assert.ok(validateContent(copy, fixtureRoot).some((error) => /image|Share image/.test(error)));
    }
    const withoutImage = structuredClone(data);
    delete withoutImage.seo.image;
    assert.ok(!renderDocument(withoutImage, template, 2026).includes('property="og:image"'));
  } finally {
    fs.unlinkSync(path.join(fixtureRoot, asset));
    fs.rmdirSync(fixtureRoot);
  }
});

test('the production share PNG exists, matches its dimensions, and ships correct metadata', () => {
  const asset = fs.readFileSync(path.join(root,data.seo.image.path));
  assert.equal(asset.subarray(0,8).toString('hex'), '89504e470d0a1a0a');
  assert.equal(asset.readUInt32BE(16), 1200);
  assert.equal(asset.readUInt32BE(20), 630);
  const html = renderDocument(data,template,2026);
  assert.ok(html.includes('property="og:image" content="https://ryanscott.org/assets/social-preview.png"'));
  assert.ok(html.includes('property="og:image:width" content="1200"'));
  assert.ok(html.includes('property="og:image:height" content="630"'));
  assert.ok(html.includes('name="twitter:image" content="https://ryanscott.org/assets/social-preview.png"'));
  const copy = structuredClone(data);
  copy.seo.image.width = 1100;
  assert.ok(validateContent(copy,root).some((error) => error.includes('dimensions')));
  copy.seo.image.width = '1200';
  assert.ok(validateContent(copy,root).some((error) => error.includes('positive integers')));
});

test('app screenshots match the 4:3 space reserved in project cards', () => {
  const html = renderDocument(data, template);
  for (const {preview} of data.projects.items.filter(item => item.preview?.endsWith('.png'))) {
    const png = fs.readFileSync(path.join(root, preview));
    const width = png.readUInt32BE(16);
    const height = png.readUInt32BE(20);
    assert.equal(width * 3, height * 4, preview);
    assert.ok(html.includes(`src="${preview}" alt="" width="${width}" height="${height}"`));
  }
});

test('project links and local previews stay separate from professional work', () => {
  const html = renderDocument(data, template);
  const work = html.match(/<section id="work"[\s\S]*?<\/section>/)[0];
  const projects = html.match(/<section id="projects"[\s\S]*?<\/section>/)[0];
  assert.deepEqual(data.projects.items.map(item => item.id), ['stretch-finder', 'what-we-eating', 'aseplayer']);
  for (const item of data.projects.items) {
    assert.ok(!work.includes(item.title));
    assert.ok(projects.includes(escapeHtml(item.title)) && projects.includes(escapeHtml(item.summary)));
    assert.ok(projects.includes('src="' + item.preview + '"') && projects.includes('href="' + item.href + '"'));
    if (item.href.startsWith('/')) {
      const app = fs.readFileSync(path.join(root, item.href, 'index.html'), 'utf8');
      assert.ok(app.includes('../../#projects'));
    } else assert.ok(projects.includes('href="' + item.href + '" target="_blank" rel="noopener noreferrer"'));
  }
  for (const edit of [
    project => { project.preview = 'assets/../example.png'; },
    project => { project.preview = 'assets/missing.png'; },
    project => { project.href = '/projects/../'; },
    project => { project.href = 'javascript:alert(1)'; }
  ]) {
    const copy = structuredClone(data);
    edit(copy.projects.items[0]);
    assert.ok(validateContent(copy, root).length);
  }
});
