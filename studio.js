window.studioSettings = {
  "art": "print",
  "palette": [
    "#f8fafc",
    "#09090b",
    "#6844f5",
    "#e1ff4f"
  ],
  "sides": 3,
  "pitch": 540,
  "wave": "square",
  "sounds": "#clear, #tag-plot button, .card button"
};

(() => {
  const settings = window.studioSettings;
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const pictures = new Map();

  function seedFor(text) {
    let seed = 2166136261;
    for (const letter of text) seed = Math.imul(seed ^ letter.charCodeAt(0), 16777619);
    return () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  }
  function illustration(key) {
    if (pictures.has(key)) return pictures.get(key);
    const random = seedFor(key);
    const canvas = document.createElement("canvas");
    const [base, dark, bright, pale] = settings.palette;
    canvas.width = settings.art === "impasto" ? 1000 : 640;
    canvas.height = settings.art === "impasto" ? 1250 : 800;
    const ctx = canvas.getContext("2d");
    if (!ctx) return "";
    const w = canvas.width;
    const h = canvas.height;
    const ground = ctx.createLinearGradient(0, 0, w, h);
    ground.addColorStop(0, dark);
    ground.addColorStop(1, base);
    ctx.fillStyle = ground;
    ctx.fillRect(0, 0, w, h);
    const colors = [base, dark, bright, pale];
    for (let i = 0; i < (settings.art === "impasto" ? 8800 : 1700); i++) {
      const x = random() * w;
      const y = random() * h;
      const swirl = Math.atan2(y - h * .36, x - w * .56) + Math.PI * .5;
      const angle = settings.art === "impasto" ? swirl + Math.sin(y / 57) * .7 : swirl * .52;
      const length = 3 + random() * (settings.art === "impasto" ? 39 : 21);
      ctx.strokeStyle = colors[Math.floor(random() * colors.length)];
      ctx.globalAlpha = .12 + random() * .4;
      ctx.lineWidth = .8 + random() * (settings.art === "impasto" ? 6 : 3);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + Math.cos(angle + .4) * length * .6, y + Math.sin(angle + .4) * length * .6, x + Math.cos(angle) * length, y + Math.sin(angle) * length);
      ctx.stroke();
    }
    ctx.globalAlpha = .75;
    ctx.strokeStyle = pale;
    if (settings.art === "impasto") {
      for (const [x, y, radius] of [[.22,.25,.12], [.64,.37,.17], [.78,.69,.095]]) {
        for (let i = 0; i < 120; i++) {
          const angle = random() * Math.PI * 2;
          ctx.strokeStyle = colors[2 + i % 2];
          ctx.lineWidth = 2 + random() * 5;
          ctx.beginPath();
          ctx.arc(x * w, y * h, (radius * w + i * .4), angle, angle + .09 + random() * .29);
          ctx.stroke();
        }
      }
    } else {
      ctx.lineWidth = 1.4;
      for (let i = 0; i < 10; i++) {
        const scale = .19 + .043 * i;
        const cx = w * .5;
        const cy = h * .43;
        const size = w * scale;
        ctx.beginPath();
        for (let side = 0; side <= settings.sides; side++) {
          const a = side / settings.sides * Math.PI * 2 + i * .07;
          const x = cx + size * Math.cos(a);
          const y = cy + size * Math.sin(a);
          if (side === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
    }
    const result = canvas.toDataURL("image/webp", .87);
    if (pictures.size >= 12) pictures.delete(pictures.keys().next().value);
    pictures.set(key, result);
    return result;
  }
  function repair(image) {
    if (!(image instanceof HTMLImageElement) || image.currentSrc.startsWith("data:") || image.src.startsWith("data:")) return;
    const key = image.getAttribute("src") || image.alt;
    if (!key) return;
    const art = illustration(key);
    if (!art) return;
    image.removeAttribute("srcset");
    image.dataset.procedural = "true";
    if (settings.art === "impasto") image.alt = "Estudo procedural de pinceladas, exibido no lugar da reprodução";
    image.src = art;
  }
  document.addEventListener("error", event => repair(event.target), true);
  document.querySelectorAll("img").forEach(image => {
    if (image.complete && !image.naturalWidth) repair(image);
  });

  const toggle = document.querySelector("#studio-audio");
  let engine;
  let bus;
  let turbine;
  let turbineFilter;
  let enabled = false;
  let desired = false;
  let revision = 0;
  const Audio = window.AudioContext || window.webkitAudioContext;
  function muteTurbine() {
    turbine?.stop();
    turbine = undefined;
    turbineFilter = undefined;
  }
  function tune(warp = Number(document.querySelector("#warp")?.value || 1), speed = warp) {
    if (!turbine || !engine) return;
    turbine.frequency.setTargetAtTime(26 + warp * 8 + speed * 1.8, engine.currentTime, .22);
    turbineFilter.frequency.setTargetAtTime(100 + warp * 66, engine.currentTime, .25);
  }
  function startTurbine() {
    if (settings.art !== "quantum" || turbine || !enabled || document.hidden) return;
    turbine = engine.createOscillator();
    turbineFilter = engine.createBiquadFilter();
    turbineFilter.type = "lowpass";
    turbineFilter.Q.value = .9;
    const volume = engine.createGain();
    volume.gain.value = .045;
    turbine.type = "sawtooth";
    turbine.connect(turbineFilter).connect(volume).connect(bus);
    turbine.start();
    tune();
  }
  function play(note = 0) {
    if (!enabled || document.hidden || engine?.state !== "running") return;
    const oscillator = engine.createOscillator();
    const envelope = engine.createGain();
    const t = engine.currentTime;
    const frequency = settings.pitch * Math.pow(2, (note % 7) / 12);
    oscillator.type = settings.wave;
    oscillator.frequency.setValueAtTime(frequency * 1.18, t);
    oscillator.frequency.exponentialRampToValueAtTime(frequency, t + .095);
    envelope.gain.setValueAtTime(.001, t);
    envelope.gain.exponentialRampToValueAtTime(.055, t + .012);
    envelope.gain.exponentialRampToValueAtTime(.001, t + .13);
    oscillator.connect(envelope).connect(bus);
    oscillator.start(t);
    oscillator.stop(t + .145);
  }
  function reflect() {
    toggle.setAttribute("aria-pressed", String(desired));
    toggle.textContent = desired ? "Som ligado" : "Som desligado";
  }
  if (!Audio) toggle.disabled = true;
  toggle.addEventListener("click", async () => {
    desired = !desired;
    const change = ++revision;
    reflect();
    if (!desired) {
      enabled = false;
      muteTurbine();
      if (engine) {
        bus.gain.setTargetAtTime(0, engine.currentTime, .015);
        await engine.suspend().catch(() => {});
      }
      return;
    }
    try {
      if (!engine) {
        engine = new Audio();
        bus = engine.createGain();
        bus.gain.value = 0;
        bus.connect(engine.destination);
      }
      await engine.resume();
      if (change !== revision || !desired || document.hidden) return;
      enabled = true;
      bus.gain.setTargetAtTime(.7, engine.currentTime, .025);
      startTurbine();
      play();
    } catch {
      if (change !== revision) return;
      enabled = desired = false;
      reflect();
    }
  });
  document.addEventListener("visibilitychange", async () => {
    if (!engine || !desired) return;
    if (document.hidden) {
      enabled = false;
      muteTurbine();
      await engine.suspend().catch(() => {});
    } else {
      await engine.resume().catch(() => {});
      if (!desired || document.hidden || engine.state !== "running") return;
      enabled = true;
      bus.gain.setTargetAtTime(.7, engine.currentTime, .025);
      startTurbine();
    }
  });
  document.addEventListener("click", event => {
    const trigger = event.target.closest(settings.sounds);
    if (trigger && trigger !== toggle) play(Number(trigger.dataset.step || trigger.dataset.add || trigger.dataset.work || 0));
  });
  window.studio = { motion, play, tune, illustration };
})();
