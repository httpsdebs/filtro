const normalize = text => text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim();
const motion = window.studio.motion;
const search = document.querySelector("#search");
const order = document.querySelector("#order");
const tags = [...document.querySelectorAll("[name=tag]")];
const grid = document.querySelector("#cards");
const cards = [...grid.children];
const labels = new Map(cards.map(card => [card, normalize(card.querySelector(".pad").textContent)]));
const alphabetical = new Intl.Collator("pt-BR");
const canvas = document.querySelector("#particles");
const context = canvas.getContext("2d");
const chart = document.querySelector("#tag-plot");
const films = [];
const springs = new Map();
const reveals = new Set();
const plots = new Map();
const pointer = {x:-1000,y:-1000};
let frame = 0;
let last = 0;
for (const tag of tags) {
  const button = document.createElement("button");
  button.type = "button";
  const label = document.createElement("span");
  const track = document.createElement("span");
  const fill = document.createElement("span");
  track.className = "bar-track";
  track.setAttribute("aria-hidden","true");
  fill.className = "bar-fill";
  track.append(fill);
  button.append(label,track);
  button.addEventListener("click", () => { tag.checked = !tag.checked; update(); });
  chart.append(button);
  plots.set(tag,{button,label,fill});
}
function resize() {
  if (!context) return;
  const scale = Math.min(devicePixelRatio || 1,1.5);
  canvas.width = Math.round(innerWidth * scale);
  canvas.height = Math.round(innerHeight * scale);
  context.setTransform(scale,0,0,scale,0,0);
}
window.addEventListener("resize",resize,{passive:true});
resize();
window.addEventListener("pointermove", event => { pointer.x=event.clientX;pointer.y=event.clientY; }, {passive:true});
window.addEventListener("blur", () => { pointer.x=pointer.y=-1000; });

function snapshot(card,rect) {
  const shot = document.createElement("canvas");
  shot.width = Math.ceil(rect.width);
  shot.height = Math.ceil(rect.height);
  const draw = shot.getContext("2d");
  if (!draw) return shot;
  const computed = getComputedStyle(card);
  const tone = computed.backgroundColor;
  draw.fillStyle = tone;
  draw.fillRect(0,0,shot.width,shot.height);
  draw.strokeStyle = "#09090b";
  draw.lineWidth = 3;
  draw.strokeRect(0,0,shot.width,shot.height);
  const sample = card.querySelector(".sample");
  const sampleBox = sample.getBoundingClientRect();
  const graphic = Math.max(1,sampleBox.height - 26);
  if (sample.naturalWidth) {
    draw.filter = getComputedStyle(sample).filter;
    const scale = Math.min((shot.width - 16) / sample.naturalWidth, graphic / sample.naturalHeight);
    const w = sample.naturalWidth * scale;
    const h = sample.naturalHeight * scale;
    draw.drawImage(sample,(shot.width - w) / 2,(sampleBox.height - h) / 2,w,h);
    draw.filter = "none";
  }
  draw.beginPath();
  draw.moveTo(0,sampleBox.height);
  draw.lineTo(shot.width,sampleBox.height);
  draw.stroke();
  draw.fillStyle = "#09090b";
  draw.font = "800 20px Syne, sans-serif";
  draw.fillText(card.dataset.title,13,sampleBox.height + 45,Math.max(1,shot.width - 26));
  draw.font = "11px monospace";
  draw.fillText(card.dataset.tags,13,sampleBox.height + 24,Math.max(1,shot.width - 26));
  return shot;
}
function explode(card, rect) {
  if (!context || films.length >= 360 || rect.width < 10 || rect.height < 10) return;
  const shot = snapshot(card,rect);
  const columns = 9;
  const rows = 8;
  const w = shot.width / columns;
  const h = shot.height / rows;
  for (let col = 0; col < columns; col++) for (let row = 0; row < rows; row++) {
    films.push({
      shot,sx:col*w,sy:row*h,w,h,x:rect.left+(col+.5)*w,y:rect.top+(row+.5)*h,
      vx:(col-4)*37+(Math.random()-.5)*85,vy:(row-4)*14-90-Math.random()*85,
      spin:(Math.random()-.5)*13,angle:0,life:.52 + Math.random()*.18
    });
  }
}
function schedule() {
  if (!frame && !document.hidden && !motion.matches) frame = requestAnimationFrame(tick);
}
function tick(time) {
  frame = 0;
  const dt = last ? Math.min(.026,(time - last) / 1000) : 1 / 60;
  last = time;
  context?.clearRect(0,0,innerWidth,innerHeight);
  for (let i = films.length - 1; i >= 0; i--) {
    const f = films[i];
    f.life -= dt;
    if (f.life <= 0) { films.splice(i,1); continue; }
    const dx = f.x - pointer.x;
    const dy = f.y - pointer.y;
    const d = Math.hypot(dx,dy) || 1;
    const repulsion = Math.max(0,1 - d / 100) * 830;
    f.vx += dx / d * repulsion * dt;
    f.vy += (dy / d * repulsion + 510) * dt;
    f.x += f.vx * dt;
    f.y += f.vy * dt;
    f.angle += f.spin * dt;
    context.save();
    context.translate(f.x,f.y);
    context.rotate(f.angle);
    context.globalAlpha = Math.min(1,f.life * 3.6);
    context.drawImage(f.shot,f.sx,f.sy,f.w,f.h,-f.w/2,-f.h/2,f.w,f.h);
    context.restore();
  }
  for (const [card,spring] of springs) {
    for (const axis of ["x","y"]) {
      const v = axis === "x" ? "vx" : "vy";
      spring[v] += (-182 * spring[axis] - 20 * spring[v]) * dt;
      spring[axis] += spring[v] * dt;
    }
    if (Math.abs(spring.x)+Math.abs(spring.y)+Math.abs(spring.vx)+Math.abs(spring.vy) < 1) {
      card.style.transform = "";
      springs.delete(card);
    } else card.style.transform = `translate3d(${spring.x}px,${spring.y}px,0)`;
  }
  if (films.length || springs.size) schedule(); else last = 0;
}
function settle() {
  if (frame) cancelAnimationFrame(frame);
  frame = last = 0;
  films.length = 0;
  for (const card of springs.keys()) card.style.transform = "";
  springs.clear();
  reveals.forEach(animation => animation.cancel());
  reveals.clear();
  context?.clearRect(0,0,innerWidth,innerHeight);
}
function update(animate = true) {
  const enabled = animate && !motion.matches && !document.hidden;
  const query = normalize(search.value);
  const active = tags.filter(tag => tag.checked).map(tag => tag.value);
  const selected = cards.filter(card => labels.get(card).includes(query) && active.every(tag => card.dataset.tags.split(",").includes(tag)));
  if (order.value !== "original") {
    const dir = order.value === "asc" ? 1 : -1;
    selected.sort((a,b)=>dir * alphabetical.compare(a.dataset.title,b.dataset.title));
  }
  const visible = new Set(selected);
  const before = new Map();
  if (enabled) for (const card of cards) if (!card.hidden) before.set(card,card.getBoundingClientRect());
  for (const card of cards) {
    const pos = before.get(card);
    if (!visible.has(card) && pos?.bottom > 0 && pos.top < innerHeight) explode(card,pos);
    card.style.transform = "";
  }
  springs.clear();
  const ordered = [...selected,...cards.filter(card=>!visible.has(card))];
  if (!ordered.every((card,i)=>grid.children[i] === card)) grid.append(...ordered);
  const entering = cards.filter(card=>card.hidden && visible.has(card));
  for (const card of cards) card.hidden = !visible.has(card);
  if (enabled) {
    const moves = selected.filter(card=>before.has(card)).map(card=>[card,before.get(card),card.getBoundingClientRect()]);
    for (const [card,from,to] of moves) {
      const x=from.left-to.left;
      const y=from.top-to.top;
      if (Math.abs(x)+Math.abs(y)<1) continue;
      springs.set(card,{x,y,vx:0,vy:0});
      card.style.transform=`translate3d(${x}px,${y}px,0)`;
    }
    for (const card of entering) {
      const reveal = card.animate([
        {clipPath:"polygon(0 0,100% 0,63% 0,0 30%)"},
        {clipPath:"polygon(0 0,100% 0,100% 100%,0 100%)"}
      ],{duration:450,easing:"cubic-bezier(.22,1,.36,1)"});
      reveals.add(reveal);
      reveal.onfinish = reveal.oncancel = () => reveals.delete(reveal);
    }
    schedule();
  }
  document.querySelector("#count").textContent = selected.length === 0 ? "Nenhum efeito encontrado." : selected.length + (selected.length === 1 ? " efeito encontrado" : " efeitos encontrados");
  for (const [tag,plot] of plots) {
    const count = selected.filter(card=>card.dataset.tags.split(",").includes(tag.value)).length;
    plot.label.textContent = tag.value + " · " + count;
    plot.button.setAttribute("aria-pressed",String(tag.checked));
    plot.fill.style.setProperty("--fraction",(selected.length ? count/selected.length*100 : 0)+"%");
  }
}
function quickFind() { search.focus(); search.select(); }
document.querySelector("#quick-find").addEventListener("click",quickFind);
document.addEventListener("keydown",event => {
  const k = event.key.toLowerCase();
  const modifier = event.ctrlKey || event.metaKey;
  const editing = event.target.closest("input,select,textarea,[contenteditable]");
  if ((modifier && k === "k") || (!editing && !modifier && !event.altKey && k === "/")) {
    event.preventDefault();
    quickFind();
  }
});
search.addEventListener("input",()=>update());
order.addEventListener("change",()=>update());
tags.forEach(tag=>tag.addEventListener("change",()=>update()));
motion.addEventListener("change",settle);
document.addEventListener("visibilitychange",()=>{ if(document.hidden) settle(); });
document.querySelector("#clear").addEventListener("click",()=>{
  search.value="";
  order.value="original";
  tags.forEach(tag=>{tag.checked=false;});
  update();
});
grid.addEventListener("click",event=>{
  const button=event.target.closest("button");
  if (!button) return;
  const original=button.closest(".card").classList.toggle("original");
  button.setAttribute("aria-pressed",String(original));
});
update(false);
