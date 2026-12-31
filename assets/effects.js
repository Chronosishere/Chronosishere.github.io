// Follows the system's reduced-motion setting unless the visitor chooses otherwise
const systemReduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const animate = (localStorage.getItem('motion') || (systemReduced ? 'off' : 'on')) === 'on';
document.documentElement.classList.toggle('still', !animate);

const toggle = document.getElementById('motion');
toggle.textContent = animate ? 'Motion: on' : 'Motion: off';
toggle.addEventListener('click', () => {
  localStorage.setItem('motion', animate ? 'off' : 'on');
  location.reload();
});

{
  const phrases = ['malware analysis', 'reverse engineering', 'kernel debugging'];
  const typed = document.getElementById('typed');
  let phrase = 0;
  let length = phrases[0].length;
  let step = -1;

  function type() {
    length += step;
    typed.textContent = phrases[phrase].slice(0, length);
    let delay = step > 0 ? 80 : 40;
    if (length === 0) {
      step = 1;
      phrase = (phrase + 1) % phrases.length;
    } else if (length === phrases[phrase].length) {
      step = -1;
      delay = 1800;
    }
    setTimeout(type, delay);
  }
  if (animate) setTimeout(type, 1800);

  const canvas = document.getElementById('network');
  const context = canvas.getContext('2d');
  const pointer = { x: -999, y: -999 };
  let dots = [];

  function resize() {
    canvas.width = canvas.clientWidth;
    canvas.height = canvas.clientHeight;
    dots = Array.from({ length: Math.min(80, Math.floor(canvas.width / 18)) }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      dx: (Math.random() - 0.5) * 0.4,
      dy: (Math.random() - 0.5) * 0.4
    }));
  }

  function line(a, b, limit) {
    const distance = Math.hypot(a.x - b.x, a.y - b.y);
    if (distance > limit) return;
    context.strokeStyle = `rgba(94, 234, 212, ${0.25 * (1 - distance / limit)})`;
    context.beginPath();
    context.moveTo(a.x, a.y);
    context.lineTo(b.x, b.y);
    context.stroke();
  }

  function draw() {
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = 'rgba(94, 234, 212, 0.4)';
    dots.forEach((dot, i) => {
      dot.x += dot.dx;
      dot.y += dot.dy;
      if (dot.x < 0 || dot.x > canvas.width) dot.dx *= -1;
      if (dot.y < 0 || dot.y > canvas.height) dot.dy *= -1;
      context.fillRect(dot.x, dot.y, 2, 2);
      for (let j = i + 1; j < dots.length; j++) line(dot, dots[j], 120);
      line(dot, pointer, 180);
    });
    if (animate) requestAnimationFrame(draw);
  }

  // A still frame has to be redrawn here, because resizing clears the canvas
  // Mobile address bars fire resize while scrolling; only a size change matters
  addEventListener('resize', () => {
    if (canvas.width === canvas.clientWidth && canvas.height === canvas.clientHeight) return;
    resize();
    if (!animate) draw();
  });
  if (animate) addEventListener('pointermove', e => {
    const box = canvas.getBoundingClientRect();
    pointer.x = e.clientX - box.left;
    pointer.y = e.clientY - box.top;
  });
  resize();
  draw();
}
