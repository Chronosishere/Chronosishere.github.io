const output = document.getElementById('output');
const command = document.getElementById('command');
const terminal = document.getElementById('terminal');
const dock = document.getElementById('dock');
let reports = [];

fetch('posts/posts.json').then(r => r.json()).then(data => { reports = data; }).catch(() => {});

function print(text) {
  // No blank lines at the top of a cleared console
  output.append(output.textContent ? `\n${text}` : text.trimStart());
  output.scrollTop = output.scrollHeight;
}

function show(id) {
  const still = document.documentElement.classList.contains('still');
  document.getElementById(id).scrollIntoView({ behavior: still ? 'auto' : 'smooth' });
}

function filterReports(term) {
  const search = document.getElementById('search');
  search.value = term;
  search.dispatchEvent(new Event('input'));
  show('research');
}

const sections = ['focus', 'debugger', 'research'];

const commands = {
  help: () => [
    'Explore',
    '  ls                list reports',
    '  open <name>       open a report',
    '  find <word>       search reports',
    '  cd <section>      focus, debugger, research',
    '  about             open the about page',
    '  github, linkedin  my profiles',
    'Debugger',
    '  t or p            run one instruction',
    '  g                 run to a breakpoint or the end',
    '  bp <line>         set or clear a breakpoint',
    '  bl, bc            list or clear breakpoints',
    '  r, u, db          registers, code, memory',
    '  .restart          start the program again',
    'Console',
    '  whoami, focus, motion, clear'
  ].join('\n'),
  ls: () => reports.map(r => r.slug + (r.draft ? '  (draft)' : '')).join('\n') || 'No reports.',
  open: name => {
    const report = reports.find(r => r.slug === name);
    if (!report) return 'Unknown report. Try "ls".';
    location.href = report.url || `post.html?p=${encodeURIComponent(name)}`;
    return 'Opening…';
  },
  find: term => {
    filterReports(term || '');
    return term ? `Showing reports that match "${term}".` : 'Showing all reports.';
  },
  cd: name => {
    if (!sections.includes(name)) return `Sections: ${sections.join(', ')}`;
    show(name);
    return `Moved to ${name}.`;
  },
  about: () => { location.href = 'about.html'; return 'Opening…'; },
  github: () => { location.href = 'https://github.com/Chronosishere'; return 'Opening…'; },
  linkedin: () => { location.href = 'https://www.linkedin.com/in/chronosishere/'; return 'Opening…'; },
  whoami: () => 'Ayush Singh Sachan, Security Researcher.',
  focus: () => 'Kernel debugging\nMalware analysis\nReverse engineering',
  motion: () => { document.getElementById('motion').click(); return 'Switching motion…'; },
  t: () => dbg.step(),
  p: () => dbg.step(),
  g: () => dbg.go(print),
  bp: line => dbg.toggle(line === undefined ? NaN : Number(line)),
  bl: () => dbg.list(),
  bc: () => dbg.clear(),
  r: () => dbg.registers(),
  u: () => dbg.disassembly(),
  db: () => dbg.dump(),
  '.restart': () => dbg.restart()
};

const history = [];
let position = 0;

function run(line) {
  const [name, ...rest] = line.trim().toLowerCase().split(/\s+/);
  if (!name) return;
  history.push(line.trim());
  position = history.length;
  if (name === 'clear') {
    output.textContent = '';
    return;
  }
  const reply = Object.hasOwn(commands, name)
    ? commands[name](rest.join(' ') || undefined)
    : 'Command not found. Try "help".';
  print(`\n0: kd> ${line.trim()}\n${reply}`);
}

document.getElementById('prompt').addEventListener('submit', e => {
  e.preventDefault();
  run(command.value);
  command.value = '';
});

// Up and down recall earlier commands; Tab completes a command or report name
command.addEventListener('keydown', e => {
  if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
    e.preventDefault();
    position = Math.max(0, Math.min(history.length, position + (e.key === 'ArrowUp' ? -1 : 1)));
    command.value = history[position] || '';
  } else if (e.key === 'Tab' && command.value && !e.shiftKey) {
    const words = command.value.split(' ');
    const last = words.pop();
    const options = words.length ? [...reports.map(r => r.slug), ...sections] : Object.keys(commands);
    const match = options.find(option => option.startsWith(last) && option !== last);
    if (match) {
      e.preventDefault();
      command.value = [...words, match].join(' ');
    }
  }
});

// Tappable shortcuts, mainly for phones
document.querySelectorAll('[data-command]').forEach(button => {
  button.addEventListener('click', () => run(button.dataset.command));
});

function setDocked(docked) {
  // Keep the hero from collapsing while the console floats
  terminal.parentElement.style.minHeight = docked ? `${terminal.parentElement.offsetHeight}px` : '';
  terminal.classList.toggle('docked', docked);
  dock.setAttribute('aria-expanded', docked);
  dock.textContent = docked ? 'Close console ×' : '>_ Console';
  if (docked) command.focus({ preventScroll: true });
}

// The floating button isn't needed while the console itself is on screen
new IntersectionObserver(([entry]) => dock.classList.toggle('offstage', entry.isIntersecting), { threshold: 0.3 })
  .observe(terminal.parentElement);

dock.addEventListener('click', () => setDocked(!terminal.classList.contains('docked')));
document.addEventListener('keydown', e => {
  if (e.key === '`') {
    e.preventDefault();
    setDocked(!terminal.classList.contains('docked'));
  } else if (e.key === 'Escape' && terminal.classList.contains('docked')) {
    setDocked(false);
  }
});
