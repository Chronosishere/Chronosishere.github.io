const content = document.getElementById('content');
const slug = new URLSearchParams(location.search).get('p') || '';

async function load() {
  // Only plain folder names, so the URL can't point outside posts/
  if (!/^[a-z0-9-]+$/i.test(slug)) throw new Error('Invalid report name');
  const base = new URL(`posts/${slug}/`, location.href);
  const response = await fetch(new URL('index.md', base));
  if (!response.ok) throw new Error('Missing report');
  content.innerHTML = DOMPurify.sanitize(marked.parse(await response.text()));
  // Image paths in Markdown are relative to the report's folder
  content.querySelectorAll('img').forEach(img => { img.src = new URL(img.getAttribute('src'), base); });
  const heading = content.querySelector('h1');
  if (heading) document.title = `${heading.textContent} | Chronosishere`;
  addContents(heading);
  addCover(base, heading);
  addCopyButtons();
  // Section links only exist now, so the browser couldn't follow one on its own
  if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
}

function addContents(title) {
  const nav = document.createElement('nav');
  nav.className = 'toc';
  content.querySelectorAll('h2').forEach((section, i) => {
    section.id = `section-${i}`;
    const link = document.createElement('a');
    link.href = `#${section.id}`;
    link.textContent = section.textContent;
    nav.append(link);
  });
  if (title && nav.children.length) title.after(nav);
}

function addCover(base, title) {
  const cover = document.createElement('img');
  cover.className = 'cover';
  cover.alt = '';
  cover.addEventListener('error', () => cover.remove());
  cover.src = new URL('cover.svg', base);
  if (title) title.before(cover);
}

function addCopyButtons() {
  content.querySelectorAll('pre').forEach(pre => {
    const wrapper = document.createElement('div');
    wrapper.className = 'code-block';
    const button = document.createElement('button');
    button.className = 'copy';
    button.textContent = 'Copy';
    button.addEventListener('click', () => {
      navigator.clipboard.writeText(pre.textContent)
        .then(() => { button.textContent = 'Copied'; })
        .catch(() => { button.textContent = 'Copy failed'; });
      setTimeout(() => { button.textContent = 'Copy'; }, 1500);
    });
    pre.replaceWith(wrapper);
    wrapper.append(pre, button);
  });
}

addEventListener('scroll', () => {
  const room = document.documentElement.scrollHeight - innerHeight;
  document.getElementById('progress').style.width = `${room > 0 ? (scrollY / room) * 100 : 0}%`;
});

load().catch(() => { content.textContent = 'Report not found.'; });
