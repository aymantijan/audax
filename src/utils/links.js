// Course material lives where it already is (chantier 9): a Drive / OneDrive /
// Dropbox folder, a PDF, a video… VAUDAX keeps links, recognises the service,
// and reads lists pasted in one go. Pure: tests/links.test.mjs.

const PROVIDERS = [
  { key: 'gdrive', label: 'Google Drive', re: /(^|\.)drive\.google\.com$/ },
  { key: 'gdocs', label: 'Google Docs', re: /(^|\.)docs\.google\.com$/ },
  { key: 'onedrive', label: 'OneDrive', re: /(^|\.)(onedrive\.live\.com|1drv\.ms|sharepoint\.com)$/ },
  { key: 'dropbox', label: 'Dropbox', re: /(^|\.)dropbox\.com$/ },
  { key: 'icloud', label: 'iCloud', re: /(^|\.)icloud\.com$/ },
  { key: 'notion', label: 'Notion', re: /(^|\.)(notion\.so|notion\.site)$/ },
  { key: 'classroom', label: 'Google Classroom', re: /(^|\.)classroom\.google\.com$/ },
  { key: 'teams', label: 'Teams', re: /(^|\.)teams\.(microsoft|live)\.com$/ },
  { key: 'moodle', label: 'Moodle', re: /moodle/ },
  { key: 'youtube', label: 'YouTube', re: /(^|\.)(youtube\.com|youtu\.be)$/ },
  { key: 'github', label: 'GitHub', re: /(^|\.)github\.com$/ },
];

// "drive.google.com/…" or "www.x.com" → https://…; anything else unchanged.
export function normalizeUrl(raw) {
  const s = String(raw || '').trim();
  if (!s) return '';
  if (/^https?:\/\//i.test(s)) return s;
  if (/^[\w-]+(\.[\w-]+)+(\/\S*)?$/.test(s)) return `https://${s}`;
  return s;
}

export const isUrl = (s) => { try { const u = new URL(normalizeUrl(s)); return u.protocol === 'http:' || u.protocol === 'https:'; } catch { return false; } };

// → { provider, label, type, name } — type follows RESOURCE_TYPES (utils/tracks.js).
export function detectLink(raw) {
  const url = normalizeUrl(raw);
  let u;
  try { u = new URL(url); } catch { return { provider: 'web', label: 'Lien', type: 'link', name: '' }; }
  const host = u.hostname.toLowerCase();
  const file = decodeURIComponent(u.pathname.split('/').filter(Boolean).pop() || '');
  const pdf = /\.pdf$/i.test(u.pathname);
  const p = PROVIDERS.find((x) => x.re.test(host));
  const name = /\.[a-z0-9]{2,5}$/i.test(file) ? file.replace(/\.[a-z0-9]{2,5}$/i, '').replace(/[-_]+/g, ' ') : '';
  if (p) return { provider: p.key, label: p.label, type: p.key === 'youtube' ? 'video' : 'link', name, folder: /\/folders?\//.test(u.pathname) || /folder|redir/.test(u.search + u.pathname) };
  if (pdf) return { provider: 'pdf', label: 'PDF', type: 'article', name };
  return { provider: 'web', label: host.replace(/^www\./, ''), type: 'link', name };
}

// One link per line: "Titre | lien", "Titre : lien", "Titre lien" or just "lien".
export function parseLinkLines(text) {
  return String(text || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .map((line) => {
      const m = line.match(/(https?:\/\/\S+|\b[\w-]+(\.[\w-]+)+\/\S*)/i);
      if (!m) return null;
      const url = normalizeUrl(m[0].replace(/[),.;]+$/, ''));
      const title = line.replace(m[0], '').replace(/^[\s\-–—•*|:]+|[\s\-–—|:]+$/g, '').trim();
      const d = detectLink(url);
      return { url, title: title || d.name || d.label, type: d.type, provider: d.provider };
    })
    .filter(Boolean);
}

export function cleanProgrammeText(raw) {
  return String(raw || '')
    .replace(/\$([^$]+)\$/g, (_, math) =>
      math
        .replace(/\\leftrightarrow\b/g, '↔')
        .replace(/\\times\b/g, '×')
        .replace(/\\text\{([^}]*)\}/g, '$1')
        .replace(/\\([a-zA-Z]+)/g, '$1')
        .replace(/([A-Za-z])_([A-Za-z0-9]+)/g, '$1$2')
        .replace(/[{}]/g, '')
    )
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/__([^_]+)__/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

// Structured course plan → optional Axes (Blocs), Chapters, and Sections (with key points).
// Keeps flat 2-level pasted plans (Chapter -> tasks) working identically.
export function parseStructuredProgramme(text) {
  const axes = [];
  const chapters = [];
  let currentAxis = null;
  let currentChapter = null;

  const ensureChapter = () => {
    if (!currentChapter) {
      currentChapter = {
        axisKey: currentAxis?.key || null,
        title: 'Programme',
        url: '',
        items: [],
        _sectionMode: false,
      };
      chapters.push(currentChapter);
    }
    return currentChapter;
  };

  for (const raw of String(text || '').split(/\r?\n/)) {
    const trimmed = raw.trim();
    if (!trimmed || /^([-*_])\1{2,}$/.test(trimmed)) continue;

    const m = raw.match(/https?:\/\/\S+/i);
    const url = m ? m[0].replace(/[),.;]+$/, '') : '';
    const withoutUrl = raw.replace(m ? m[0] : '', '');

    const isIndented = /^(\s{2,}|\t)/.test(raw);
    const isBullet = /^\s*[-•*–]\s+/.test(withoutUrl);

    if (isIndented || isBullet) {
      const cleaned = cleanProgrammeText(withoutUrl.replace(/^\s*[-•*–]\s+/, '').replace(/[\s|:–-]+$/, ''));
      if (!cleaned && !url) continue;
      const ch = ensureChapter();
      const label = cleaned || detectLink(url).label;
      if (ch._sectionMode && ch.items.length > 0) {
        ch.items[ch.items.length - 1].points.push(url ? `${label} (${url})` : label);
      } else {
        ch.items.push({ title: label, url, points: [] });
      }
      continue;
    }

    const h1 = withoutUrl.match(/^\s*#\s+(.+)$/);
    const h2 = withoutUrl.match(/^\s*##\s+(.+)$/);
    const h3 = withoutUrl.match(/^\s*###\s+(.+)$/);
    const boldLine = withoutUrl.match(/^\s*\*\*([^*]+)\*\*\s*$/);

    const cleanedRaw = cleanProgrammeText(
      (h3?.[1] || h2?.[1] || h1?.[1] || boldLine?.[1] || withoutUrl).replace(/[\s|:–-]+$/, '')
    );
    if (!cleanedRaw && !url) continue;

    if (h1 || (!h2 && !h3 && !boldLine && /^(?:Axe|Bloc)\b/i.test(cleanedRaw))) {
      currentAxis = { key: `ax-${axes.length}`, title: cleanedRaw || detectLink(url).label };
      axes.push(currentAxis);
      currentChapter = null;
      continue;
    }

    if (h2 || (!h3 && !boldLine && /^(?:Chapitre|Ch\.?)\s*\d+/i.test(cleanedRaw))) {
      currentChapter = {
        axisKey: currentAxis?.key || null,
        title: cleanedRaw || detectLink(url).label,
        url,
        items: [],
        _sectionMode: false,
      };
      chapters.push(currentChapter);
      continue;
    }

    if (h3 || boldLine || /^Section\s+\d+/i.test(cleanedRaw)) {
      const ch = ensureChapter();
      ch._sectionMode = true;
      ch.items.push({ title: cleanedRaw || detectLink(url).label, url, points: [] });
      continue;
    }

    currentChapter = {
      axisKey: currentAxis?.key || null,
      title: cleanedRaw || detectLink(url).label,
      url,
      items: [],
      _sectionMode: false,
    };
    chapters.push(currentChapter);
  }

  return {
    axes,
    chapters: chapters.map(({ _sectionMode, ...ch }) => ch),
  };
}

// A pasted course plan → chapters with tasks. A line starting with "-", "•",
// "*", "–" or an indent is a task of the chapter above; any other line is a
// chapter. "1.", "I." or "Chapitre 2 :" prefixes are kept as typed. A link in
// a line is kept on the chapter or task (url).
export function parseProgramme(text) {
  const chapters = [];
  for (const raw of String(text || '').split(/\r?\n/)) {
    if (!raw.trim()) continue;
    const task = /^(\s{2,}|\t)/.test(raw) || /^\s*[-•*–]\s+/.test(raw);
    const m = raw.match(/https?:\/\/\S+/i);
    const url = m ? m[0].replace(/[),.;]+$/, '') : '';
    const title = raw.replace(m ? m[0] : '', '').replace(/^\s*[-•*–]\s+/, '').replace(/[\s|:–-]+$/, '').trim();
    if (!title && !url) continue;
    if (task && chapters.length) chapters[chapters.length - 1].items.push({ title: title || detectLink(url).label, url });
    else chapters.push({ title: title || detectLink(url).label, url, items: [] });
  }
  return chapters;
}
