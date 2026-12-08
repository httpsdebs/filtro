const normalize = text => text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim();
const motion = matchMedia("(prefers-reduced-motion: reduce)");
const search = document.querySelector("#search");
const order = document.querySelector("#order");
const tags = [...document.querySelectorAll("[name=tag]")];
const grid = document.querySelector("#cards");
const cards = [...grid.children];
const labels = new Map(cards.map(card => [card, normalize(card.querySelector(".pad").textContent)]));
const alphabetical = new Intl.Collator("pt-BR");
const canvas = document.querySelector("#particles");
const context = canvas.getContext("2d");
const duration = 350;
const exits = new Map();
const arrivals = new Map();
let desired = [...cards];
let frame = 0;

function resize() {
  if (!context) return;
  const dpr = Math.min(devicePixelRatio || 1, 1.5);
  canvas.width = Math.round(innerWidth * dpr);
  canvas.height = Math.round(innerHeight * dpr);
  context.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener("resize", resize, { passive:true });
resize();

function particlesFor(card, rect) {
  const tone = getComputedStyle(card).getPropertyValue("--tone").trim();
  const colors = [tone, tone, "#09090b", "#6546f5", "#f8fafc"];
  const particles = [];
  for (let row = 0; row < 8; row++) {
    for (let column = 0; column < 10; column++) {
      const x = (column + Math.random()) / 10;
      const y = (row + Math.random()) / 8;
      particles.push({
        x:rect.left + rect.width * x, y:rect.top + rect.height * y,
        vx:(x - .5) * 135 + Math.random() * 22, vy:(y - .64) * 97 - Math.random() * 65,
        size:4 + Math.random() * 11, color:colors[(row + column * 3) % colors.length]
      });
    }
  }
  return particles;
}
function tick(now) {
  frame = 0;
  context.clearRect(0, 0, innerWidth, innerHeight);
  for (const [card, exit] of exits) {
    const progress = Math.min(1, (now - exit.start) / duration);
    if (progress === 1) {
      exits.delete(card);
      card.hidden = true;
      card.classList.remove("is-leaving");
      continue;
    }
    context.globalAlpha = 1 - progress;
    const scrollOffset = exit.scroll - window.scrollY;
    for (const particle of exit.particles) {
      context.fillStyle = particle.color;
      const size = particle.size * (1 - progress * .68);
      context.fillRect(particle.x + particle.vx * progress, particle.y + scrollOffset + particle.vy * progress + 34 * progress ** 2, size, size);
    }
  }
  context.globalAlpha = 1;
  if (exits.size) frame = requestAnimationFrame(tick);
  else layout(true);
}
function layout(animate) {
  const visible = new Set(desired);
  const ordered = [...desired, ...cards.filter(card => !visible.has(card))];
  if (!ordered.every((card, index) => grid.children[index] === card)) grid.append(...ordered);
  for (const card of cards) {
    const entering = card.hidden && visible.has(card);
    card.hidden = !visible.has(card);
    if (!entering || !animate || motion.matches) continue;
    const arrival = card.animate([
      { clipPath:"polygon(0 0, 100% 0, 72% 0, 0 24%)" },
      { clipPath:"polygon(0 0, 100% 0, 100% 100%, 0 100%)" }
    ], { duration:430, easing:"cubic-bezier(.22,1,.36,1)" });
    arrivals.set(card, arrival);
    arrival.onfinish = () => arrivals.delete(card);
    arrival.oncancel = () => arrivals.delete(card);
  }
}
function update(animate = true) {
  const selected = tags.filter(tag => tag.checked).map(tag => tag.value);
  const query = normalize(search.value);
  desired = cards.filter(card => labels.get(card).includes(query)
    && selected.every(tag => card.dataset.tags.split(",").includes(tag)));
  if (order.value !== "original") {
    const direction = order.value === "asc" ? 1 : -1;
    desired.sort((a, b) => direction * alphabetical.compare(a.dataset.title, b.dataset.title));
  }
  document.querySelector("#count").textContent = desired.length
    ? desired.length + (desired.length === 1 ? " efeito encontrado" : " efeitos encontrados")
    : "Nenhum efeito encontrado.";
  if (!animate || motion.matches || !context) {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    exits.clear();
    context?.clearRect(0, 0, innerWidth, innerHeight);
    for (const card of cards) card.classList.remove("is-leaving");
    for (const animation of arrivals.values()) animation.cancel();
    layout(false);
    return;
  }
  const visible = new Set(desired);
  for (const card of cards) {
    if (visible.has(card)) {
      if (exits.delete(card)) card.classList.remove("is-leaving");
      continue;
    }
    if (card.hidden || exits.has(card)) continue;
    arrivals.get(card)?.cancel();
    const rect = card.getBoundingClientRect();
    if (rect.bottom <= 0 || rect.top >= innerHeight) {
      card.hidden = true;
      continue;
    }
    exits.set(card, { start:performance.now(), scroll:window.scrollY, particles:particlesFor(card, rect) });
    card.classList.add("is-leaving");
  }
  if (exits.size) {
    if (!frame) frame = requestAnimationFrame(tick);
  } else {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    context.clearRect(0, 0, innerWidth, innerHeight);
    layout(true);
  }
}
search.addEventListener("input", () => update());
order.addEventListener("change", () => update());
tags.forEach(tag => tag.addEventListener("change", () => update()));
motion.addEventListener("change", () => update(false));
document.querySelector("#clear").addEventListener("click", () => {
  search.value = "";
  order.value = "original";
  tags.forEach(tag => { tag.checked = false; });
  update();
});
grid.addEventListener("click", event => {
  const button = event.target.closest("button");
  if (!button) return;
  const original = button.closest(".card").classList.toggle("original");
  button.setAttribute("aria-pressed", String(original));
});
update(false);
