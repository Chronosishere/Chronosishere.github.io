const list = document.getElementById('reports');
const search = document.getElementById('search');
const sort = document.getElementById('sort');
const chips = document.getElementById('tags');
let posts = [];
let activeTag = 'All';

function element(tag, text, className) {
  const node = document.createElement(tag);
  node.textContent = text;
  if (className) node.className = className;
  return node;
}

function card(post, index) {
  const link = element('a', '', 'card');
  // Entries with a url were published elsewhere
  link.href = post.url || `post.html?p=${encodeURIComponent(post.slug)}`;
  if (post.url) {
    link.target = '_blank';
    link.rel = 'noopener';
  }
  link.style.animationDelay = `${index * 80}ms`;
  const cover = document.createElement('img');
  cover.src = post.cover || `posts/${post.slug}/cover.svg`;
  cover.alt = '';
  // Reports without artwork simply show no image
  cover.addEventListener('error', () => cover.remove());
  const body = element('div', '', 'card-body');
  const meta = element('div', '', 'card-meta');
  meta.append(element('small', post.date));
  if (post.draft) meta.append(element('small', 'Draft', 'badge'));
  body.append(meta, element('h2', post.title), element('p', post.summary), element('small', post.tags.join(' · ')));
  link.append(cover, body);
  // The glow follows the pointer
  link.addEventListener('pointermove', e => {
    const box = link.getBoundingClientRect();
    link.style.setProperty('--x', `${e.clientX - box.left}px`);
    link.style.setProperty('--y', `${e.clientY - box.top}px`);
  });
  return link;
}

function render() {
  const term = search.value.trim().toLowerCase();
  const matches = posts
    .filter(p => activeTag === 'All' || p.tags.includes(activeTag))
    .filter(p => [p.title, ...p.tags].join(' ').toLowerCase().includes(term))
    // "Newest first" lists finished work ahead of drafts
    .sort((a, b) => sort.value === 'title'
      ? a.title.localeCompare(b.title)
      : Boolean(a.draft) - Boolean(b.draft) || b.date.localeCompare(a.date));
  list.replaceChildren(...matches.map(card));
  if (!matches.length) list.textContent = 'No reports found.';
}

function countUp(id, total) {
  const node = document.getElementById(id);
  let value = 0;
  const timer = setInterval(() => {
    value = Math.min(value + 1, total);
    node.textContent = value;
    if (value === total) clearInterval(timer);
  }, 120);
}

fetch('posts/posts.json')
  .then(r => r.json())
  .then(data => {
    posts = data;
    const tags = [...new Set(posts.flatMap(p => p.tags))];
    for (const tag of ['All', ...tags]) {
      const chip = element('button', tag);
      chip.type = 'button';
      chip.setAttribute('aria-pressed', tag === activeTag);
      chip.addEventListener('click', () => {
        activeTag = tag;
        for (const other of chips.children) other.setAttribute('aria-pressed', other === chip);
        render();
      });
      chips.append(chip);
    }
    countUp('stat-reports', posts.length);
    countUp('stat-topics', tags.length);
    search.addEventListener('input', render);
    sort.addEventListener('change', render);
    render();
    // The cards make the page taller, so a jump from another page has to be repeated
    if (location.hash === '#research') document.getElementById('research').scrollIntoView();
  })
  .catch(() => { list.textContent = 'Could not load reports. Check posts/posts.json.'; });

document.addEventListener('keydown', e => {
  if (e.key === '/' && !(document.activeElement instanceof HTMLInputElement)) {
    e.preventDefault();
    search.focus();
  }
});
