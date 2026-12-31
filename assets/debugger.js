// A tiny simulator: it decodes a harmless string, one instruction at a time
const dbg = (() => {
  const KEY = 0x5a;
  const MESSAGE = 'everything has meaning';
  const BASE = 0x140001000;
  const hex = (value, width = 2) => value.toString(16).padStart(width, '0');
  const address = value => `00000001\`${hex(value % 0x100000000, 8)}`;

  const program = [
    { text: 'lea   rsi, [buffer]', note: 'Point rsi at the encoded bytes.', run: s => { s.rsi = BASE + 0x2000; } },
    { text: 'xor   rcx, rcx', note: 'Set the counter to zero.', run: s => { s.rcx = 0; s.zf = 1; } },
    { text: 'mov   al, [rsi+rcx]', note: 'Load one encoded byte.', run: s => { s.rax = s.memory[s.rcx]; } },
    { text: 'xor   al, 5Ah', note: 'Decode it with the key.', run: s => { s.rax ^= KEY; s.zf = Number(s.rax === 0); } },
    { text: 'mov   [rsi+rcx], al', note: 'Write the decoded byte back.', run: s => { s.memory[s.rcx] = s.rax; s.changed = s.rcx; } },
    { text: 'inc   rcx', note: 'Move to the next byte.', run: s => { s.rcx += 1; s.zf = 0; } },
    { text: `cmp   rcx, ${hex(MESSAGE.length)}h`, note: 'Have all the bytes been decoded?', run: s => { s.zf = Number(s.rcx === MESSAGE.length); } },
    { text: 'jne   decode_loop', note: 'If not, go round again.', run: s => (s.zf ? undefined : 2) },
    { text: 'ret', note: 'Done. The buffer now has a meaning.', run: s => { s.done = true; } }
  ];

  const breakpoints = new Set();
  let state;
  let timer;

  const code = document.getElementById('disassembly');
  const registers = document.getElementById('registers');
  const memory = document.getElementById('memory');
  const note = document.getElementById('note');

  function reset() {
    clearInterval(timer);
    state = { ip: 0, rax: 0, rcx: 0, rsi: 0, zf: 0, done: false, changed: -1, steps: 0,
      memory: [...MESSAGE].map(c => c.charCodeAt(0) ^ KEY) };
  }

  const printable = byte => (byte >= 32 && byte < 127 ? String.fromCharCode(byte) : '.');
  const registerText = () => `rax=${hex(state.rax, 16)}\nrcx=${hex(state.rcx, 16)}\nrsi=${hex(state.rsi, 16)}\nrip=${hex(BASE + state.ip * 4, 16)}\nzf=${state.zf}`;
  const decoded = () => state.memory.map(printable).join('');
  const current = () => `${address(BASE + state.ip * 4)}  ${program[state.ip].text}`;

  function render() {
    if (!code) return;
    code.replaceChildren(...program.flatMap((line, i) => {
      const row = document.createElement('button');
      row.type = 'button';
      row.className = 'line';
      row.classList.toggle('current', i === state.ip && !state.done);
      row.classList.toggle('breakpoint', breakpoints.has(i));
      row.setAttribute('aria-pressed', breakpoints.has(i));
      row.textContent = `${i}  ${line.text}`;
      row.addEventListener('click', () => { toggle(i); });
      if (i !== 2) return [row];
      const label = document.createElement('div');
      label.className = 'label';
      label.textContent = 'decode_loop:';
      return [label, row];
    }));
    registers.textContent = registerText();
    memory.replaceChildren(...state.memory.map((byte, i) => {
      const cell = document.createElement('span');
      cell.textContent = `${hex(byte)} ${printable(byte)}`;
      if (i < state.rcx || i === state.changed) cell.className = 'decoded';
      return cell;
    }));
    note.textContent = state.done
      ? `Decoded in ${state.steps} instructions: "${decoded()}"`
      : `Next: ${program[state.ip].note}`;
  }

  function execute() {
    const target = program[state.ip].run(state);
    state.steps += 1;
    if (!state.done) state.ip = target === undefined ? state.ip + 1 : target;
  }

  const finished = () => `Program has exited. "${decoded()}". Type .restart to run it again.`;

  function step() {
    clearInterval(timer);
    if (state.done) return finished();
    state.changed = -1;
    execute();
    render();
    return state.done ? finished() : current();
  }

  // Runs to the next breakpoint or the end; animated only when motion is on
  function go(report = () => {}) {
    clearInterval(timer);
    if (state.done) return finished();
    const stopped = () => state.done || breakpoints.has(state.ip);
    const summary = () => (state.done ? finished() : `Breakpoint hit: ${current()}`);
    if (document.documentElement.classList.contains('still')) {
      do execute(); while (!stopped());
      render();
      return summary();
    }
    timer = setInterval(() => {
      execute();
      render();
      if (stopped()) {
        clearInterval(timer);
        report(summary());
      }
    }, 45);
    return 'Running…';
  }

  function toggle(i) {
    if (!Number.isInteger(i) || !program[i]) return `Use a line number from 0 to ${program.length - 1}.`;
    const added = !breakpoints.delete(i);
    if (added) breakpoints.add(i);
    render();
    return `Breakpoint ${added ? 'set' : 'cleared'} on line ${i}.`;
  }

  reset();
  render();

  const api = {
    step,
    go,
    toggle,
    restart: () => { reset(); render(); return 'Restarted.'; },
    registers: registerText,
    list: () => [...breakpoints].sort().map(i => `${i}  ${program[i].text}`).join('\n') || 'No breakpoints.',
    clear: () => { breakpoints.clear(); render(); return 'All breakpoints cleared.'; },
    disassembly: () => program.map((line, i) => `${i === state.ip && !state.done ? '>' : ' '} ${address(BASE + i * 4)}  ${line.text}`).join('\n'),
    dump: () => Array.from({ length: Math.ceil(state.memory.length / 8) }, (_, row) => {
      const bytes = state.memory.slice(row * 8, row * 8 + 8);
      return `${hex(row * 8, 4)}  ${bytes.map(b => hex(b)).join(' ').padEnd(23)}  ${bytes.map(printable).join('')}`;
    }).join('\n')
  };

  document.getElementById('dbg-step')?.addEventListener('click', () => { step(); });
  document.getElementById('dbg-go')?.addEventListener('click', () => { go(); });
  document.getElementById('dbg-restart')?.addEventListener('click', () => { api.restart(); });

  return api;
})();
