// La página se lee completa sin JavaScript. Aquí están el menú, las animaciones y el formulario.
const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const animate = document.documentElement.classList.contains('anim');

/* ---------- Menú en pantallas pequeñas ---------- */
const toggle = $('.nav-toggle');
const nav = $('.site-nav');

function setMenu(open) {
  nav.classList.toggle('is-open', open);
  toggle.setAttribute('aria-expanded', String(open));
  toggle.textContent = open ? 'Cerrar' : 'Menú';
}

toggle.addEventListener('click', () => setMenu(!nav.classList.contains('is-open')));
nav.addEventListener('click', (event) => {
  if (event.target.closest('a')) setMenu(false);
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && nav.classList.contains('is-open')) {
    setMenu(false);
    toggle.focus();
  }
});

/* ---------- Pausar los movimientos continuos (lluvia, viento, sol, olas) ---------- */
const motion = $('.motion');
motion.addEventListener('click', () => {
  const paused = document.documentElement.classList.toggle('is-paused');
  motion.textContent = paused ? 'Reanudar animaciones' : 'Pausar animaciones';
});

/* ---------- Dibujos que se trazan al aparecer ----------
   is-on: ya apareció una vez.  is-visible: está en pantalla ahora (lluvia y viento se pausan fuera de ella). */
const culms = $('.culms');
const observer = new IntersectionObserver((entries) => {
  entries.forEach(({ target, isIntersecting }) => {
    target.classList.toggle('is-visible', isIntersecting);
    if (!isIntersecting || target.classList.contains('is-on')) return;
    target.classList.add('is-on');
    if (target === culms) setTimeout(() => culms.classList.add('is-ready'), 1400);
  });
}, { threshold: 0.2 });
$$('.draw, .ink, .culms, .flight').forEach((element) => observer.observe(element));

/* ---------- Animaciones que avanzan con el scroll ----------
   measure() dice a qué avance (0 a 1) debería ir el dibujo; render() lo pinta con un poco de inercia. */
const clamp = (n) => Math.min(Math.max(n, 0), 1);

function scrub(measure, render) {
  if (!animate) return render(1);
  let value = clamp(measure());
  let running = 0;
  const tick = () => {
    const goal = clamp(measure());
    value += (goal - value) * 0.14;
    if (Math.abs(goal - value) < 0.0008) value = goal;
    render(value);
    running = value === goal ? 0 : requestAnimationFrame(tick);
  };
  const wake = () => { if (!running) running = requestAnimationFrame(tick); };
  addEventListener('scroll', wake, { passive: true });
  addEventListener('resize', wake);
  render(value);
}

// Avance de un elemento que cruza la pantalla: 0 al entrar por abajo, 1 cuando sube a la parte de arriba.
const crossing = (element, from = 0.9, to = 0.2) => () => {
  const { top, height } = element.getBoundingClientRect();
  const middle = top + height / 2;
  return (innerHeight * from - middle) / (innerHeight * (from - to));
};

/* ---------- Producto estrella: la casa se desarma ---------- */
const track = $('.build__track');
const layers = $$('.layer'); // de la base al techo
const parts = $$('.build__list li'); // del techo a la base
const house = $('.build__all');

if (animate) {
  scrub(() => {
    const { top, height } = track.getBoundingClientRect();
    return (80 - top) / ((height - innerHeight + 80) * 0.85);
  }, (progress) => {
    let opened = 0;
    layers.forEach((layer, i) => {
      const order = layers.length - 1 - i; // primero se levanta el techo
      const t = clamp((progress - 0.06 - order * 0.09) / 0.3);
      const open = t * t * (3 - 2 * t);
      const { a, b } = layer.dataset;
      layer.style.transform = `translateY(${(a - (a - b) * open).toFixed(1)}px)`;
      layer.style.setProperty('--open', open.toFixed(3));
      if (t > 0.35) opened = Math.max(opened, order + 1);
      if (i === 0) {
        // Armada se ve grande; al abrirse se aleja para que quepan todas las capas.
        const near = 1 - clamp(progress * 2.6);
        house.style.setProperty('--far', clamp((0.35 - near) / 0.35).toFixed(3)); // los nombres esperan a que quepan
        house.style.transform = `translateY(${(-90 * near).toFixed(1)}px) scale(${(1 + near * (innerWidth > 900 ? 0.5 : 0.1)).toFixed(3)})`;
      }
    });
    parts.forEach((part, i) => part.classList.toggle('is-now', i === opened - 1));
  });
}

/* ---------- Sostenibilidad: el jeep recorre el camino ---------- */
const road = $('.road');
if (animate) scrub(crossing(road, 1, 0.25), (progress) => road.style.setProperty('--go', progress.toFixed(4)));

/* ---------- Encuéntranos: el ave vuela de Concepción a Cali ---------- */
const route = $('.flight__path');
const bird = $('.flight__bird');
const routeLength = route.getTotalLength();
scrub(crossing($('.flight'), 0.85, 0.25), (progress) => {
  const at = progress * routeLength;
  const p = route.getPointAtLength(at);
  const q = route.getPointAtLength(Math.min(at + 6, routeLength));
  const back = route.getPointAtLength(Math.max(at - 6, 0));
  const tilt = (Math.atan2(q.y - back.y, back.x - q.x) * 180) / Math.PI; // vuela hacia la izquierda
  bird.setAttribute('transform', `translate(${p.x} ${p.y}) scale(-1 1) rotate(${(tilt * 0.6).toFixed(1)})`);
});

/* ---------- Nuestra historia: la línea crece con el scroll ---------- */
const timeline = $('.timeline');
const milestones = $$('li', timeline);
const SVG = 'http://www.w3.org/2000/svg';
const art = document.createElementNS(SVG, 'svg');
art.setAttribute('class', 'timeline__art');
art.setAttribute('aria-hidden', 'true');
timeline.append(art);

let stops = [];   // altura de cada hito
let samples = []; // puntos de la línea, para ubicar la punta
let grown = 0;    // altura dibujada
let frame = 0;

function buildTimeline() {
  const width = timeline.clientWidth;
  const height = timeline.clientHeight;
  const narrow = getComputedStyle(milestones[1]).marginLeft === getComputedStyle(milestones[0]).marginLeft;
  const x = narrow ? 34 : width / 2;
  const sway = narrow ? 14 : 34;
  stops = milestones.map((li) => li.offsetTop + li.offsetHeight / 2);

  // Sismograma: oscila cada vez más fuerte hasta 2010 y luego se calma.
  const swing = narrow ? 26 : 110;
  const peaks = [0.05, -0.08, 0.12, -0.3, 0.5, -0.85, 1, -0.7, 0.9, -0.45, 0.3, -0.12];
  let line = `M${x} 0`;
  peaks.forEach((peak, i) => {
    line += `L${(x + peak * swing).toFixed(1)} ${((stops[0] - 14) * (i + 1) / (peaks.length + 1)).toFixed(1)}`;
  });
  line += `L${x} ${stops[0]}`;

  // De ahí en adelante, una curva tranquila de hito en hito.
  const curve = (from, to, side) => {
    const third = (to - from) / 3;
    return `C${x + side * sway} ${from + third} ${x - side * sway} ${to - third} ${x} ${to}`;
  };
  for (let i = 1; i < 4; i += 1) line += curve(stops[i - 1], stops[i], i % 2 ? 1 : -1);
  const next = `M${x} ${stops[3]}${curve(stops[3], stops[4], 1)}`;

  const leaf = (y, side, size) =>
    `<path class="timeline__leaf" data-y="${y}" style="transform-origin:${side > 0 ? 0 : 100}% 100%" d="M${x} ${y}c${side * size * 0.15} ${-size * 0.55} ${side * size * 0.6} ${-size * 0.75} ${side * size} ${-size * 0.7}c${-side * size * 0.1} ${size * 0.5} ${-side * size * 0.5} ${size * 0.8} ${-side * size} ${size * 0.7}Z"/>`;
  const leaves = stops.slice(1, 4).map((y, i) => {
    const side = narrow ? 1 : (i % 2 ? -1 : 1);
    const size = narrow ? 30 : 58;
    return leaf(y, side, size) + leaf(y + 16, -side, size * 0.7);
  }).join('');

  art.setAttribute('viewBox', `0 0 ${width} ${height}`);
  art.innerHTML = `
    <clipPath id="grow"><rect width="${width}" height="${height}"/></clipPath>
    <path class="timeline__base" d="${line}"/>
    <g clip-path="url(#grow)">
      <path class="timeline__line" d="${line}"/>
      <path class="timeline__line timeline__line--next" d="${next}"/>
    </g>
    ${leaves}
    <circle class="timeline__tip" r="9"/>`;

  samples = $$('.timeline__line', art).flatMap((path) => {
    const length = path.getTotalLength();
    return Array.from({ length: 160 }, (_, i) => path.getPointAtLength((length * i) / 159));
  });
  if (!animate) grown = timeline.clientHeight; // sin animación se muestra completa
  paintTimeline();
}

function paintTimeline() {
  $('#grow rect', art).setAttribute('height', grown);
  const tip = samples.find((point) => point.y >= grown) || samples[samples.length - 1];
  $('.timeline__tip', art).setAttribute('transform', `translate(${tip.x} ${tip.y})`);
  milestones.forEach((li, i) => li.classList.toggle('is-reached', grown >= stops[i] - 60));
  $$('.timeline__leaf', art).forEach((leaf) => leaf.classList.toggle('is-reached', grown >= Number(leaf.dataset.y) - 4));
}

function growTimeline() {
  // La punta sigue una línea imaginaria al 65 % de la altura de la pantalla.
  const target = Math.min(Math.max(innerHeight * 0.65 - timeline.getBoundingClientRect().top, 0), stops[4]);
  grown += (target - grown) * 0.14;
  if (Math.abs(target - grown) < 0.5) grown = target;
  paintTimeline();
  frame = grown === target ? 0 : requestAnimationFrame(growTimeline);
}

if (animate) {
  addEventListener('scroll', () => {
    if (!frame) frame = requestAnimationFrame(growTimeline);
  }, { passive: true });
}
new ResizeObserver(() => {
  buildTimeline();
  if (animate && !frame) frame = requestAnimationFrame(growTimeline);
}).observe(timeline);

/* ---------- TÉCNICA: cada guadua abre su valor ---------- */
const tabs = $$('.culm', culms);
culms.setAttribute('role', 'tablist');
culms.setAttribute('aria-label', 'Valores');

function selectValue(tab) {
  tabs.forEach((other) => {
    const active = other === tab;
    other.setAttribute('aria-selected', String(active));
    other.tabIndex = active ? 0 : -1;
    $(other.hash).classList.toggle('is-active', active);
  });
}

tabs.forEach((tab, i) => {
  const panel = $(tab.hash);
  tab.setAttribute('role', 'tab');
  tab.setAttribute('aria-controls', panel.id);
  tab.style.setProperty('--i', i);
  panel.tabIndex = 0;
  panel.setAttribute('role', 'tabpanel');
  panel.setAttribute('aria-labelledby', tab.id);
  tab.addEventListener('click', (event) => {
    event.preventDefault();
    selectValue(tab);
  });
  tab.addEventListener('keydown', (event) => {
    const moves = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1, ' ': i };
    if (!(event.key in moves)) return;
    event.preventDefault();
    const next = tabs[(moves[event.key] + tabs.length) % tabs.length];
    selectValue(next);
    next.focus();
  });
});
selectValue(tabs[0]);

/* ---------- Innovación: 40 postes, 40 metros de pared ----------
   Cuadrado de 10 m de lado = 100 m².  Círculo de 40 m de perímetro = 40² / 4π = 127 m².
   Escala del dibujo: 22 unidades por metro. */
const posts = $$('#plan-posts .post');
const buttons = $$('.plan__switch button');
const square = posts.map((_, i) => {
  const side = Math.floor(i / 10);
  const step = (i % 10) * 22 - 110;
  return [[step, -110], [110, step], [-step, 110], [-110, -step]][side];
});
const round = posts.map((_, i) => {
  const angle = (i / 40) * 2 * Math.PI - (3 * Math.PI) / 4;
  const radius = (40 / (2 * Math.PI)) * 22;
  return [radius * Math.cos(angle), radius * Math.sin(angle)];
});
let roundness = 1;
let planFrame = 0;

function drawPlan(t) {
  roundness = t;
  const points = square.map(([x, y], i) => [x + (round[i][0] - x) * t, y + (round[i][1] - y) * t]);
  posts.forEach((post, i) => post.setAttribute('transform', `translate(${points[i][0].toFixed(1)} ${points[i][1].toFixed(1)})`));
  $('#plan-floor').setAttribute('d', `M${points.map((p) => p.map((n) => n.toFixed(1)).join(' ')).join('L')}Z`);
  $('#plan-area').textContent = Math.round(100 + (1600 / (4 * Math.PI) - 100) * t);
}

function showShape(shape) {
  const from = roundness;
  const to = shape === 'round' ? 1 : 0;
  const start = performance.now();
  buttons.forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.shape === shape)));
  $('#plan-note').textContent = to ? '27 m² más con la misma pared' : '40 metros de pared, 100 m²';
  cancelAnimationFrame(planFrame);
  if (!animate) return drawPlan(to);
  const step = (now) => {
    const p = Math.min((now - start) / 1300, 1);
    const eased = p < 0.5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2;
    drawPlan(from + (to - from) * eased);
    if (p < 1) planFrame = requestAnimationFrame(step);
  };
  planFrame = requestAnimationFrame(step);
}

buttons.forEach((button) => button.addEventListener('click', () => showShape(button.dataset.shape)));
drawPlan(1);

if (animate) {
  // La primera vez que se ve, la casa pasa sola de cuadrada a redonda.
  const figure = $('.plan__figure');
  const once = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    once.disconnect();
    drawPlan(0);
    showShape('round');
  }, { threshold: 0.6 });
  once.observe(figure);
}

/* ---------- Formulario: cada respuesta levanta una parte de la casa ----------
   Es una muestra: no envía ni guarda nada. */
const form = $('#quote-form');
const hint = $('#plan-hint');
const piece = (name) => $$(`[data-piece="${name}"]`);
const people = $$('[data-person]');

function buildHouse() {
  const value = (id) => $(id).value.trim();
  const count = Number(value('#f-personas')) || 0;
  const steps = [
    ['base', value('#f-nombre'), 'Escribe tu nombre y ponemos la base.'],
    ['columnas', value('#f-ciudad'), 'Con la ciudad levantamos las columnas.'],
    ['muros', value('#f-tipo'), 'Elige el tipo de proyecto y subimos los muros.'],
    [null, count > 0, 'Falta la gente: ¿cuántos van a vivir aquí?'],
    ['techo', $('input[name="subsidio"]:checked'), 'Con el dato del subsidio ponemos el techo.'],
    ['sol', value('#f-tel'), 'Déjanos un teléfono para terminar.'],
  ];
  steps.forEach(([name, done]) => name && piece(name).forEach((part) => part.classList.toggle('is-built', Boolean(done))));
  piece('vecinos').forEach((part) => part.classList.toggle('is-built', value('#f-tipo') === 'social'));
  people.forEach((person) => person.classList.toggle('is-built', Number(person.dataset.person) <= count));
  const next = steps.find(([, done]) => !done);
  hint.textContent = next ? next[2] : 'Así va tu casa Fenix.';
}

form.addEventListener('input', buildHouse);
form.addEventListener('submit', (event) => {
  event.preventDefault();
  $('#form-status').textContent = 'Este formulario es una muestra y no envía datos. Escríbenos por correo o WhatsApp.';
});
buildHouse();
