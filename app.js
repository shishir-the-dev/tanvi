/* ==========================================================================
   TANVI'S BIRTHDAY UNIVERSE — Interactive Engine
   Edit the CONFIG block below to personalize the message, song, or date.
   ========================================================================== */

const CONFIG = {
  // Easily edit Tanvi's personalized birthday message here:
  birthdayMessage:
    "Tanvi, wishing you a birthday filled with laughter, unexpected magic, and moments worth keeping forever.\n\n" +
    "December 31 marks the end of a year — and the beginning of your very next chapter. May it bring you exciting adventures, quiet joy, bold dreams, and countless reasons to smile.\n\n" +
    "Keep being wonderfully, unapologetically you. Happy Birthday!",
  signature: "— Shishir ✨",

  // Birthday target (IST / UTC+5:30)
  birthdayISO: "2026-12-31T00:00:00+05:30",

  // Easily swap the audio file, title, or artist here:
  songSrc: "tanvi-birthday-song.mp3",
  songTitle: "Let It Snow Tonight - Tanvi's Highlight",
  songArtist: "Treblo · Custom Birthday Track",

  storageKey: "tanviUniverseScoresV2"
};

/* ---------- Utility Helpers ---------- */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const clamp = (n, min, max) => Math.max(min, Math.min(max, n));

function formatTime(sec) {
  if (!Number.isFinite(sec) || sec < 0) return "0:00";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

function showToast(text) {
  const container = $("#toastContainer");
  if (!container) return;
  const el = document.createElement("div");
  el.className = "toast";
  el.textContent = text;
  container.appendChild(el);
  setTimeout(() => {
    el.style.transition = "opacity 0.35s ease, transform 0.35s ease";
    el.style.opacity = "0";
    el.style.transform = "translateY(10px)";
    setTimeout(() => el.remove(), 380);
  }, 3000);
}

/* ==========================================================================
   1. SYNTHESIZED SOUND EFFECTS (Arcade — Respects Mute Toggle)
   ========================================================================== */
const SFX = (() => {
  let ctx = null;
  let muted = false;

  function ensureCtx() {
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) ctx = new AudioCtx();
    }
    if (ctx && ctx.state === "suspended") ctx.resume().catch(() => {});
    return ctx;
  }

  function tone(freq, duration = 0.09, type = "sine", gainVal = 0.08, slideTo = null) {
    if (muted) return;
    const c = ensureCtx();
    if (!c) return;
    const now = c.currentTime;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
    gain.gain.setValueAtTime(gainVal, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(now);
    osc.stop(now + duration + 0.01);
  }

  return {
    isMuted: () => muted,
    toggle() {
      muted = !muted;
      return muted;
    },
    catchStar(bonus = false) {
      tone(bonus ? 880 : 620, 0.11, "triangle", 0.09, bonus ? 1320 : 940);
    },
    flip() {
      tone(380, 0.055, "sine", 0.05, 520);
    },
    match() {
      tone(523, 0.1, "triangle", 0.08);
      setTimeout(() => tone(659, 0.12, "triangle", 0.08), 75);
      setTimeout(() => tone(784, 0.18, "triangle", 0.08), 150);
    },
    pop() {
      tone(280, 0.06, "sine", 0.1, 740);
    },
    tapGo() {
      tone(740, 0.08, "triangle", 0.08, 1080);
    },
    best() {
      [523, 659, 784, 1046].forEach((f, i) => {
        setTimeout(() => tone(f, 0.16, "triangle", 0.08), i * 80);
      });
    }
  };
})();

/* ==========================================================================
   2. NAVIGATION & SCROLL-DRIVEN CHOREOGRAPHY
   ========================================================================== */
function initScrollAndNav() {
  const nav = $("#siteNav");
  const navLinks = $("#navLinks");
  const menuToggle = $("#menuToggle");
  const root = document.documentElement;
  const sections = $$("main section[id]");
  const navItems = $$("[data-nav]");
  const chapterDots = $$("[data-chapter]");

  // Mobile menu toggle
  menuToggle.addEventListener("click", () => {
    const open = navLinks.classList.toggle("is-open");
    menuToggle.setAttribute("aria-expanded", String(open));
    menuToggle.textContent = open ? "✕" : "☰";
  });

  navLinks.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      navLinks.classList.remove("is-open");
      menuToggle.setAttribute("aria-expanded", "false");
      menuToggle.textContent = "☰";
    });
  });

  // Scroll-linked CSS variables via requestAnimationFrame
  let ticking = false;
  function updateScrollVars() {
    const y = window.scrollY || window.pageYOffset;
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const scrollProgress = clamp(y / maxScroll, 0, 1);
    const heroProgress = clamp(y / Math.max(420, window.innerHeight * 0.85), 0, 1);

    root.style.setProperty("--scroll-p", scrollProgress.toFixed(4));
    root.style.setProperty("--hero-p", heroProgress.toFixed(4));
    nav.classList.toggle("scrolled", y > 24);
    ticking = false;
  }

  window.addEventListener("scroll", () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(updateScrollVars);
    }
  }, { passive: true });
  updateScrollVars();

  // Reveal observer
  const revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          revealObserver.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.14, rootMargin: "0px 0px -40px 0px" }
  );
  $$(".reveal").forEach((el) => revealObserver.observe(el));

  // Active section highlighter for Nav & Chapter Rail
  const sectionObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const id = entry.target.id;
        navItems.forEach((a) => a.classList.toggle("active", a.dataset.nav === id));
        chapterDots.forEach((d) => d.classList.toggle("active", d.dataset.chapter === id));
      });
    },
    { rootMargin: "-38% 0px -48% 0px", threshold: 0.01 }
  );
  sections.forEach((s) => sectionObserver.observe(s));
}

/* ==========================================================================
   3. GALAXY STARFIELD CANVAS (Parallax + Subtle Shooting Stars)
   ========================================================================== */
function initGalaxyCanvas() {
  const canvas = $("#universeCanvas");
  const ctx = canvas.getContext("2d");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let w = 0;
  let h = 0;
  let stars = [];
  let shooters = [];

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const count = Math.min(130, Math.floor((w * h) / 11500));
    stars = Array.from({ length: count }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      r: 0.6 + Math.random() * 1.6,
      depth: 0.12 + Math.random() * 0.45,
      phase: Math.random() * Math.PI * 2,
      speed: 0.6 + Math.random() * 1.6,
      hue: Math.random() < 0.25 ? "215,190,255" : Math.random() < 0.2 ? "165,220,255" : "255,255,255"
    }));
  }

  function spawnShooter() {
    if (shooters.length > 1 || Math.random() > 0.014) return;
    shooters.push({
      x: Math.random() * w * 0.85,
      y: Math.random() * h * 0.35,
      vx: 5 + Math.random() * 4,
      vy: 2.2 + Math.random() * 2.2,
      life: 1
    });
  }

  function frame(now) {
    ctx.clearRect(0, 0, w, h);
    const scrollY = window.scrollY || 0;
    const t = now * 0.001;

    for (const s of stars) {
      const py = ((s.y - scrollY * s.depth) % h + h) % h;
      const alpha = 0.25 + 0.65 * (0.5 + 0.5 * Math.sin(t * s.speed + s.phase));
      ctx.fillStyle = `rgba(${s.hue},${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(s.x, py, s.r, 0, Math.PI * 2);
      ctx.fill();
    }

    if (!reducedMotion) {
      spawnShooter();
      shooters = shooters.filter((sh) => {
        sh.x += sh.vx;
        sh.y += sh.vy;
        sh.life -= 0.022;
        if (sh.life <= 0) return false;
        const grad = ctx.createLinearGradient(sh.x, sh.y, sh.x - sh.vx * 14, sh.y - sh.vy * 14);
        grad.addColorStop(0, `rgba(255,240,210,${sh.life})`);
        grad.addColorStop(1, "rgba(155,92,255,0)");
        ctx.strokeStyle = grad;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(sh.x, sh.y);
        ctx.lineTo(sh.x - sh.vx * 14, sh.y - sh.vy * 14);
        ctx.stroke();
        return true;
      });
      requestAnimationFrame(frame);
    }
  }

  resize();
  window.addEventListener("resize", resize);
  if (reducedMotion) {
    frame(0);
  } else {
    requestAnimationFrame(frame);
  }
}

/* ==========================================================================
   4. FIREWORKS & CONFETTI CANVAS ENGINE
   ========================================================================== */
const CelebrationFX = (() => {
  const canvas = $("#confettiCanvas");
  const ctx = canvas.getContext("2d");
  let particles = [];
  let raf = null;
  let w = 0;
  let h = 0;
  const palette = ["#b884ff", "#53b8ff", "#ff77cb", "#ffe09a", "#ffffff", "#6af7bd"];

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function startLoop() {
    if (raf) return;
    function tick() {
      ctx.clearRect(0, 0, w, h);
      particles = particles.filter((p) => {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += p.gravity;
        p.vx *= 0.992;
        p.life -= p.decay;
        if (p.life <= 0) return false;

        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.fillStyle = p.color;
        if (p.shape === "rect") {
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          p.rot += p.vrot;
          ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.66);
        } else {
          ctx.shadowBlur = 10;
          ctx.shadowColor = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
        return true;
      });

      if (particles.length > 0) {
        raf = requestAnimationFrame(tick);
      } else {
        raf = null;
        ctx.clearRect(0, 0, w, h);
      }
    }
    raf = requestAnimationFrame(tick);
  }

  function fireworkBurst(x, y, count = 46) {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.25;
      const speed = 1.8 + Math.random() * 5.2;
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        gravity: 0.06,
        decay: 0.011 + Math.random() * 0.012,
        life: 1,
        size: 1.8 + Math.random() * 2.4,
        color: palette[Math.floor(Math.random() * palette.length)],
        shape: "dot"
      });
    }
    startLoop();
  }

  function confettiShower(count = 110) {
    for (let i = 0; i < count; i++) {
      particles.push({
        x: Math.random() * w,
        y: -20 - Math.random() * h * 0.35,
        vx: (Math.random() - 0.5) * 2.8,
        vy: 2 + Math.random() * 3.4,
        gravity: 0.035,
        decay: 0.004 + Math.random() * 0.004,
        life: 1,
        size: 6 + Math.random() * 5,
        rot: Math.random() * Math.PI,
        vrot: (Math.random() - 0.5) * 0.2,
        color: palette[Math.floor(Math.random() * palette.length)],
        shape: "rect"
      });
    }
    startLoop();
  }

  resize();
  window.addEventListener("resize", resize);

  return {
    fireworkBurst,
    confettiShower,
    miniCelebrate() {
      fireworkBurst(w * 0.5, h * 0.32, 34);
      confettiShower(45);
    },
    grandFinale() {
      confettiShower(140);
      const bursts = [
        [0.24, 0.28, 0],
        [0.76, 0.24, 240],
        [0.5, 0.22, 480],
        [0.32, 0.42, 820],
        [0.72, 0.38, 1080],
        [0.5, 0.3, 1400]
      ];
      bursts.forEach(([xr, yr, delay]) => {
        setTimeout(() => fireworkBurst(w * xr, h * yr, 56), delay);
      });
    }
  };
})();

/* ==========================================================================
   5. COUNTDOWN TO DECEMBER 31, 2026
   ========================================================================== */
function initCountdown() {
  const target = new Date(CONFIG.birthdayISO).getTime();
  const cdWrap = $("#countdown");
  const liveBadge = $("#countdownLive");

  function tick() {
    const diff = target - Date.now();
    if (diff <= 0) {
      cdWrap.classList.add("hidden");
      liveBadge.classList.remove("hidden");
      return;
    }
    const d = Math.floor(diff / 86400000);
    const h = Math.floor(diff / 3600000) % 24;
    const m = Math.floor(diff / 60000) % 60;
    const s = Math.floor(diff / 1000) % 60;
    $("#cdDays").textContent = String(d);
    $("#cdHours").textContent = String(h).padStart(2, "0");
    $("#cdMins").textContent = String(m).padStart(2, "0");
    $("#cdSecs").textContent = String(s).padStart(2, "0");
  }

  tick();
  setInterval(tick, 1000);
}

/* ==========================================================================
   6. TYPING BIRTHDAY MESSAGE REVEAL
   ========================================================================== */
function initBirthdayMessage() {
  const targetEl = $("#birthdayMessage");
  const sigEl = $("#messageSignature");
  const replayBtn = $("#replayTypingBtn");
  const text = CONFIG.birthdayMessage;
  sigEl.textContent = CONFIG.signature;

  let timer = null;
  let started = false;

  function runTyping() {
    clearInterval(timer);
    targetEl.innerHTML = "";
    const textNode = document.createTextNode("");
    const cursor = document.createElement("span");
    cursor.className = "typing-cursor";
    targetEl.append(textNode, cursor);

    let i = 0;
    timer = setInterval(() => {
      if (i >= text.length) {
        clearInterval(timer);
        setTimeout(() => cursor.remove(), 1400);
        return;
      }
      textNode.textContent += text[i];
      i++;
    }, 22);
  }

  const obs = new IntersectionObserver(
    (entries) => {
      if (entries[0].isIntersecting && !started) {
        started = true;
        runTyping();
        obs.disconnect();
      }
    },
    { threshold: 0.35 }
  );
  obs.observe(targetEl);

  replayBtn.addEventListener("click", () => {
    started = true;
    runTyping();
  });
}

/* ==========================================================================
   7. PREMIUM MUSIC PLAYER & VISUALIZER (NO AUTOPLAY)
   ========================================================================== */
function initMusicPlayer() {
  const audio = $("#birthdayAudio");
  const shell = $("#musicShell");
  const playBtn = $("#playPauseBtn");
  const restartBtn = $("#restartTrackBtn");
  const muteBtn = $("#muteTrackBtn");
  const seekSlider = $("#seekSlider");
  const volumeSlider = $("#volumeSlider");
  const curTimeEl = $("#currentTime");
  const durEl = $("#totalDuration");
  const statusEl = $("#musicStatus");
  const canvas = $("#audioVisualizer");
  const ctx = canvas.getContext("2d");

  $("#songTitle").textContent = CONFIG.songTitle;
  $("#songArtist").textContent = CONFIG.songArtist;
  const srcEl = audio.querySelector("source");
  if (srcEl && srcEl.getAttribute("src") !== CONFIG.songSrc) {
    srcEl.setAttribute("src", CONFIG.songSrc);
    audio.load();
  }
  audio.volume = Number(volumeSlider.value);

  // Web Audio analyser (gracefully falls back to animated bars if restricted)
  let audioCtx = null;
  let analyser = null;
  let freqData = null;
  let audioGraphReady = false;
  let fallbackPhase = 0;

  function setupAnalyser() {
    if (audioGraphReady) return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      audioCtx = new AudioCtx();
      const source = audioCtx.createMediaElementSource(audio);
      analyser = audioCtx.createAnalyser();
      analyser.fftSize = 64;
      freqData = new Uint8Array(analyser.frequencyBinCount);
      source.connect(analyser);
      analyser.connect(audioCtx.destination);
      audioGraphReady = true;
    } catch {
      audioGraphReady = false;
    }
  }

  function resizeViz() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    canvas.width = Math.max(120, rect.width) * dpr;
    canvas.height = Math.max(32, rect.height) * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resizeViz();
  window.addEventListener("resize", resizeViz);

  function drawVisualizer() {
    const w = canvas.getBoundingClientRect().width;
    const h = canvas.getBoundingClientRect().height;
    ctx.clearRect(0, 0, w, h);

    const bars = 28;
    const gap = 4;
    const barW = Math.max(2, (w - gap * (bars - 1)) / bars);
    const playing = !audio.paused && !audio.ended;
    let energySum = 0;

    if (playing && audioGraphReady && analyser) {
      analyser.getByteFrequencyData(freqData);
    }
    fallbackPhase += playing ? 0.14 : 0.02;

    for (let i = 0; i < bars; i++) {
      let norm = 0.08;
      if (playing) {
        if (audioGraphReady && analyser) {
          norm = Math.max(0.1, freqData[i % freqData.length] / 255);
        } else {
          norm = 0.22 + 0.58 * Math.abs(Math.sin(fallbackPhase + i * 0.42)) * (0.6 + 0.4 * Math.sin(fallbackPhase * 0.6 + i));
        }
      } else {
        norm = 0.12 + 0.06 * Math.sin(fallbackPhase + i * 0.45);
      }

      energySum += norm;
      const barH = Math.max(4, norm * (h - 4));
      const x = i * (barW + gap);
      const y = (h - barH) / 2;

      const grad = ctx.createLinearGradient(0, y, 0, y + barH);
      grad.addColorStop(0, "#e1c4ff");
      grad.addColorStop(0.55, "#8b6bff");
      grad.addColorStop(1, "#46b5ff");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(x, y, barW, barH, 4) : ctx.rect(x, y, barW, barH);
      ctx.fill();
    }

    const avgEnergy = playing ? energySum / bars : 0;
    document.documentElement.style.setProperty("--music-energy", avgEnergy.toFixed(3));
    requestAnimationFrame(drawVisualizer);
  }
  requestAnimationFrame(drawVisualizer);

  playBtn.addEventListener("click", async () => {
    setupAnalyser();
    if (audioCtx && audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
    if (audio.paused) {
      try {
        await audio.play();
      } catch {
        statusEl.textContent = "Couldn't play audio. Confirm tanvi-birthday-song.mp3 is alongside index.html.";
      }
    } else {
      audio.pause();
    }
  });

  restartBtn.addEventListener("click", () => {
    audio.currentTime = 0;
    if (audio.paused) {
      audio.play().catch(() => {});
    }
  });

  audio.addEventListener("play", () => {
    playBtn.textContent = "❚❚";
    playBtn.setAttribute("aria-label", "Pause song");
    shell.classList.add("is-playing");
    statusEl.textContent = "Now playing · Feel the birthday vibe ✨";
  });

  audio.addEventListener("pause", () => {
    playBtn.textContent = "▶";
    playBtn.setAttribute("aria-label", "Play song");
    shell.classList.remove("is-playing");
    statusEl.textContent = "Paused · Tap play to continue.";
  });

  audio.addEventListener("loadedmetadata", () => {
    durEl.textContent = formatTime(audio.duration);
  });

  audio.addEventListener("timeupdate", () => {
    if (audio.duration) {
      seekSlider.value = String((audio.currentTime / audio.duration) * 100);
      curTimeEl.textContent = formatTime(audio.currentTime);
    }
  });

  seekSlider.addEventListener("input", () => {
    if (audio.duration) {
      audio.currentTime = (Number(seekSlider.value) / 100) * audio.duration;
    }
  });

  volumeSlider.addEventListener("input", () => {
    audio.volume = Number(volumeSlider.value);
    if (audio.volume > 0 && audio.muted) {
      audio.muted = false;
      muteBtn.textContent = "🔊";
    }
  });

  muteBtn.addEventListener("click", () => {
    audio.muted = !audio.muted;
    muteBtn.textContent = audio.muted ? "🔇" : "🔊";
  });
}

/* ==========================================================================
   8. ARCADE SCOREBOARD (localStorage)
   ========================================================================== */
const Scoreboard = (() => {
  const defaults = { stars: 0, memory: null, reaction: null, balloons: 0, games: 0 };
  let state = { ...defaults };

  try {
    const saved = JSON.parse(localStorage.getItem(CONFIG.storageKey) || "null");
    if (saved) state = { ...defaults, ...saved };
  } catch {
    state = { ...defaults };
  }

  function persist() {
    try {
      localStorage.setItem(CONFIG.storageKey, JSON.stringify(state));
    } catch {
      // Ignore private-browsing storage errors
    }
  }

  function flashTile(id) {
    const tile = $(id);
    if (!tile) return;
    tile.classList.remove("flash-best");
    void tile.offsetWidth;
    tile.classList.add("flash-best");
  }

  function render() {
    const memText = state.memory != null ? `${state.memory} moves` : "—";
    const reactText = state.reaction != null ? `${state.reaction} ms` : "—";

    $("#cardBestStars").textContent = String(state.stars);
    $("#cardBestMemory").textContent = memText;
    $("#cardBestReaction").textContent = reactText;
    $("#cardBestBalloons").textContent = String(state.balloons);

    $("#boardStars").textContent = String(state.stars);
    $("#boardMemory").textContent = memText;
    $("#boardReaction").textContent = reactText;
    $("#boardBalloons").textContent = String(state.balloons);

    $("#totalGamesText").textContent = `${state.games} game${state.games === 1 ? "" : "s"} played on this device`;
  }

  function record(game, value) {
    state.games++;
    let isBest = false;

    if (game === "stars" && value > state.stars) {
      state.stars = value;
      isBest = true;
      flashTile("#tileStars");
    } else if (game === "memory" && (state.memory === null || value < state.memory)) {
      state.memory = value;
      isBest = true;
      flashTile("#tileMemory");
    } else if (game === "reaction" && (state.reaction === null || value < state.reaction)) {
      state.reaction = value;
      isBest = true;
      flashTile("#tileReaction");
    } else if (game === "balloons" && value > state.balloons) {
      state.balloons = value;
      isBest = true;
      flashTile("#tileBalloons");
    }

    persist();
    render();

    if (isBest) {
      SFX.best();
      CelebrationFX.miniCelebrate();
      showToast("🏆 New Personal Best!");
    }
    return isBest;
  }

  function reset() {
    state = { ...defaults };
    persist();
    render();
    showToast("Scoreboard reset.");
  }

  render();
  return { get: () => ({ ...state }), record, reset };
})();

/* ==========================================================================
   9. TANVI'S ARCADE — FOUR FULLY PLAYABLE MINI-GAMES
   ========================================================================== */
function initArcade() {
  const modal = $("#gameModal");
  const titleEl = $("#modalTitle");
  const container = $("#gameContainer");
  const closeBtn = $("#closeModalBtn");
  const sfxBtn = $("#sfxToggleBtn");
  const resetBtn = $("#resetScoresBtn");
  let activeCleanup = () => {};

  // Two-tap safe score reset
  let resetArmed = false;
  let resetTimer = null;
  resetBtn.addEventListener("click", () => {
    if (!resetArmed) {
      resetArmed = true;
      resetBtn.textContent = "Tap again to reset";
      resetTimer = setTimeout(() => {
        resetArmed = false;
        resetBtn.textContent = "Reset scores";
      }, 3200);
      return;
    }
    clearTimeout(resetTimer);
    resetArmed = false;
    resetBtn.textContent = "Reset scores";
    Scoreboard.reset();
  });

  sfxBtn.addEventListener("click", () => {
    const muted = SFX.toggle();
    sfxBtn.textContent = muted ? "🔇" : "🔊";
    sfxBtn.setAttribute("aria-label", muted ? "Unmute sound effects" : "Mute sound effects");
  });

  function openGame(type) {
    activeCleanup();
    container.innerHTML = "";
    modal.classList.add("is-open");
    document.body.style.overflow = "hidden";

    if (type === "stars") activeCleanup = mountCatchStars(titleEl, container);
    if (type === "memory") activeCleanup = mountMemoryMatch(titleEl, container);
    if (type === "reaction") activeCleanup = mountReactionRush(titleEl, container);
    if (type === "balloons") activeCleanup = mountPopBalloons(titleEl, container);
  }

  function closeGame() {
    activeCleanup();
    activeCleanup = () => {};
    modal.classList.remove("is-open");
    document.body.style.overflow = "";
  }

  $$("[data-game]").forEach((btn) => {
    btn.addEventListener("click", () => openGame(btn.dataset.game));
  });
  closeBtn.addEventListener("click", closeGame);
  modal.addEventListener("click", (e) => {
    if (e.target === modal) closeGame();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && modal.classList.contains("is-open")) closeGame();
  });
}

function makeBtn(label, cls, onClick) {
  const b = document.createElement("button");
  b.type = "button";
  b.className = cls;
  b.textContent = label;
  b.addEventListener("click", onClick);
  return b;
}

/* ---------- GAME 1: CATCH THE STARS ---------- */
function mountCatchStars(titleEl, root) {
  titleEl.textContent = "⭐ Catch the Stars";
  root.innerHTML = `
    <div class="game-stats">
      <div class="stat-pill">Score:<strong id="stScore">0</strong></div>
      <div class="stat-pill">Time:<strong id="stTime">30</strong>s</div>
    </div>
    <div class="game-status" id="stMsg">Move with touch, mouse, or arrow keys!</div>
    <div class="playfield" id="stField">
      <div class="star-basket" id="stBasket"></div>
    </div>
    <div class="game-actions" id="stActions"></div>
  `;

  const field = $("#stField", root);
  const basket = $("#stBasket", root);
  const scoreEl = $("#stScore", root);
  const timeEl = $("#stTime", root);
  const msgEl = $("#stMsg", root);
  const actionsEl = $("#stActions", root);

  const basketW = 78;
  let basketX = (field.clientWidth - basketW) / 2;
  let score = 0;
  let left = 30;
  let running = false;
  let items = [];
  let raf = null;
  let timer = null;
  let keys = { left: false, right: false };

  function setBasketX(x) {
    basketX = clamp(x, 0, Math.max(0, field.clientWidth - basketW));
    basket.style.left = `${basketX}px`;
  }
  setBasketX((field.clientWidth - basketW) / 2);

  function onPointer(e) {
    if (!running) return;
    const rect = field.getBoundingClientRect();
    setBasketX(e.clientX - rect.left - basketW / 2);
  }
  const onKeyDown = (e) => {
    if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") keys.left = true;
    if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") keys.right = true;
  };
  const onKeyUp = (e) => {
    if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") keys.left = false;
    if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") keys.right = false;
  };

  field.addEventListener("pointermove", onPointer);
  field.addEventListener("pointerdown", onPointer);
  document.addEventListener("keydown", onKeyDown);
  document.addEventListener("keyup", onKeyUp);

  function popScore(x, y, text) {
    const p = document.createElement("span");
    p.className = "score-pop";
    p.textContent = text;
    p.style.left = `${x}px`;
    p.style.top = `${y}px`;
    field.appendChild(p);
    setTimeout(() => p.remove(), 660);
  }

  function start() {
    clearInterval(timer);
    cancelAnimationFrame(raf);
    items.forEach((o) => o.el.remove());
    items = [];
    score = 0;
    left = 30;
    running = true;
    scoreEl.textContent = "0";
    timeEl.textContent = "30";
    msgEl.textContent = "Catch ⭐ (+1) and rare 💎 (+3)!";
    actionsEl.innerHTML = "";

    let last = performance.now();
    let lastSpawn = 0;

    function loop(now) {
      if (!running) return;
      const dt = Math.min(40, now - last);
      last = now;

      // Smooth keyboard movement
      const moveSpeed = 0.48 * dt;
      if (keys.left) setBasketX(basketX - moveSpeed);
      if (keys.right) setBasketX(basketX + moveSpeed);

      // Escalating spawn rate
      const spawnInterval = Math.max(250, 720 - (30 - left) * 14);
      if (now - lastSpawn > spawnInterval) {
        lastSpawn = now;
        const isGem = Math.random() < 0.14;
        const el = document.createElement("div");
        el.className = "falling-star";
        el.textContent = isGem ? "💎" : "⭐";
        const x = Math.random() * Math.max(10, field.clientWidth - 30);
        el.style.left = `${x}px`;
        el.style.top = "-30px";
        field.appendChild(el);
        items.push({
          el,
          x,
          y: -30,
          pts: isGem ? 3 : 1,
          speed: 1.8 + Math.random() * 1.1 + (30 - left) * 0.08
        });
      }

      const bTop = field.clientHeight - 44;
      const bBottom = field.clientHeight - 10;

      items = items.filter((item) => {
        item.y += item.speed * (dt / 16);
        item.el.style.top = `${item.y}px`;

        const hitX = item.x + 24 >= basketX && item.x <= basketX + basketW;
        const hitY = item.y + 24 >= bTop && item.y <= bBottom;

        if (hitX && hitY) {
          score += item.pts;
          scoreEl.textContent = String(score);
          SFX.catchStar(item.pts > 1);
          basket.classList.remove("catch-flash");
          void basket.offsetWidth;
          basket.classList.add("catch-flash");
          popScore(item.x, bTop - 8, `+${item.pts}`);
          item.el.remove();
          return false;
        }

        if (item.y > field.clientHeight + 20) {
          item.el.remove();
          return false;
        }
        return true;
      });

      raf = requestAnimationFrame(loop);
    }

    raf = requestAnimationFrame(loop);
    timer = setInterval(() => {
      left--;
      timeEl.textContent = String(Math.max(0, left));
      if (left <= 0) finish();
    }, 1000);
  }

  function finish() {
    running = false;
    cancelAnimationFrame(raf);
    clearInterval(timer);
    items.forEach((o) => o.el.remove());
    items = [];
    const isBest = Scoreboard.record("stars", score);
    msgEl.textContent = isBest
      ? `🎉 New personal best! You scored ${score}!`
      : `Time's up! Final score: ${score}.`;
    actionsEl.appendChild(makeBtn("Play Again", "btn btn-primary", start));
  }

  actionsEl.appendChild(makeBtn("Start Game", "btn btn-primary", start));

  return () => {
    running = false;
    cancelAnimationFrame(raf);
    clearInterval(timer);
    field.removeEventListener("pointermove", onPointer);
    field.removeEventListener("pointerdown", onPointer);
    document.removeEventListener("keydown", onKeyDown);
    document.removeEventListener("keyup", onKeyUp);
  };
}

/* ---------- GAME 2: MEMORY MATCH ---------- */
function mountMemoryMatch(titleEl, root) {
  titleEl.textContent = "🧠 Memory Match";
  root.innerHTML = `
    <div class="game-stats">
      <div class="stat-pill">Moves:<strong id="mmMoves">0</strong></div>
      <div class="stat-pill">Pairs Left:<strong id="mmPairs">6</strong></div>
      <div class="stat-pill">Time:<strong id="mmTime">0:00</strong></div>
    </div>
    <div class="game-status" id="mmMsg">Flip two cards to find matching birthday pairs.</div>
    <div class="memory-grid" id="mmGrid"></div>
    <div class="game-actions" id="mmActions"></div>
  `;

  const grid = $("#mmGrid", root);
  const movesEl = $("#mmMoves", root);
  const pairsEl = $("#mmPairs", root);
  const timeEl = $("#mmTime", root);
  const msgEl = $("#mmMsg", root);
  const actionsEl = $("#mmActions", root);

  const symbols = ["🎂", "⭐", "💜", "🎈", "🎁", "❄️"];
  let deck = [];
  let firstIdx = null;
  let locked = false;
  let moves = 0;
  let matched = 0;
  let secs = 0;
  let timer = null;

  function shuffle(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function setup() {
    clearInterval(timer);
    deck = shuffle([...symbols, ...symbols]);
    firstIdx = null;
    locked = false;
    moves = 0;
    matched = 0;
    secs = 0;

    movesEl.textContent = "0";
    pairsEl.textContent = String(symbols.length);
    timeEl.textContent = "0:00";
    msgEl.textContent = "Flip two cards to find matching birthday pairs.";
    grid.innerHTML = "";
    actionsEl.innerHTML = "";

    deck.forEach((sym, i) => {
      const card = document.createElement("button");
      card.type = "button";
      card.className = "memory-card";
      card.dataset.idx = String(i);
      card.setAttribute("aria-label", `Memory card ${i + 1}`);
      card.innerHTML = `
        <span class="memory-card__inner">
          <span class="memory-card__face memory-card__front">✦</span>
          <span class="memory-card__face memory-card__back">${sym}</span>
        </span>
      `;
      card.addEventListener("click", () => flip(i, card));
      grid.appendChild(card);
    });

    actionsEl.appendChild(makeBtn("Restart", "btn btn-glass", setup));
    timer = setInterval(() => {
      secs++;
      timeEl.textContent = formatTime(secs);
    }, 1000);
  }

  function flip(i, cardEl) {
    if (locked || cardEl.classList.contains("is-flipped") || cardEl.classList.contains("is-matched")) return;

    SFX.flip();
    cardEl.classList.add("is-flipped");

    if (firstIdx === null) {
      firstIdx = i;
      return;
    }

    moves++;
    movesEl.textContent = String(moves);
    const firstCard = grid.querySelector(`[data-idx="${firstIdx}"]`);

    if (deck[firstIdx] === deck[i]) {
      firstCard.classList.add("is-matched");
      cardEl.classList.add("is-matched");
      matched++;
      pairsEl.textContent = String(symbols.length - matched);
      firstIdx = null;
      SFX.match();

      if (matched === symbols.length) {
        clearInterval(timer);
        const isBest = Scoreboard.record("memory", moves);
        msgEl.textContent = isBest
          ? `🏆 New best! Cleared in ${moves} moves (${formatTime(secs)})!`
          : `🎉 Victory! Cleared in ${moves} moves (${formatTime(secs)}).`;
        actionsEl.innerHTML = "";
        actionsEl.appendChild(makeBtn("Play Again", "btn btn-primary", setup));
      }
    } else {
      locked = true;
      const prev = firstCard;
      firstIdx = null;
      setTimeout(() => {
        prev.classList.remove("is-flipped");
        cardEl.classList.remove("is-flipped");
        locked = false;
      }, 720);
    }
  }

  setup();
  return () => clearInterval(timer);
}

/* ---------- GAME 3: REACTION RUSH ---------- */
function mountReactionRush(titleEl, root) {
  titleEl.textContent = "⚡ Reaction Rush";
  root.innerHTML = `
    <div class="game-stats">
      <div class="stat-pill">Attempts Left:<strong id="rrLeft">5</strong></div>
      <div class="stat-pill">Best:<strong id="rrBest">—</strong></div>
      <div class="stat-pill">Average:<strong id="rrAvg">—</strong></div>
    </div>
    <div class="reaction-stage" id="rrStage" role="button" tabindex="0">
      <h4 id="rrHead">Ready for the challenge?</h4>
      <p id="rrSub">Tap Start below to begin your 5-attempt test.</p>
    </div>
    <div class="attempt-chips" id="rrChips"></div>
    <div class="game-actions" id="rrActions"></div>
  `;

  const stage = $("#rrStage", root);
  const headEl = $("#rrHead", root);
  const subEl = $("#rrSub", root);
  const leftEl = $("#rrLeft", root);
  const bestEl = $("#rrBest", root);
  const avgEl = $("#rrAvg", root);
  const chipsEl = $("#rrChips", root);
  const actionsEl = $("#rrActions", root);

  const TOTAL = 5;
  let attempts = [];
  let state = "ready"; // ready | wait | go | early | between | done
  let goAt = 0;
  let timeout = null;
  let tapLock = false;

  function renderStats() {
    leftEl.textContent = String(TOTAL - attempts.length);
    if (attempts.length) {
      const best = Math.min(...attempts);
      const avg = Math.round(attempts.reduce((a, b) => a + b, 0) / attempts.length);
      bestEl.textContent = `${best} ms`;
      avgEl.textContent = `${avg} ms`;
    } else {
      bestEl.textContent = "—";
      avgEl.textContent = "—";
    }
    chipsEl.innerHTML = attempts
      .map((ms, i) => `<span class="attempt-chip">#${i + 1} · ${ms} ms</span>`)
      .join("");
  }

  function startRound() {
    clearTimeout(timeout);
    state = "wait";
    stage.className = "reaction-stage is-wait";
    headEl.textContent = "Wait for green...";
    subEl.textContent = "Stay focused. Tap the moment the screen turns green!";
    actionsEl.innerHTML = "";

    const delay = 1400 + Math.random() * 2900;
    timeout = setTimeout(() => {
      if (state !== "wait") return;
      state = "go";
      goAt = performance.now();
      stage.className = "reaction-stage is-go";
      headEl.textContent = "TAP NOW!";
      subEl.textContent = "Go! Go! Go!";
    }, delay);
  }

  function handleTap() {
    if (tapLock) return;
    tapLock = true;
    setTimeout(() => (tapLock = false), 140);

    if (state === "ready" || state === "between" || state === "early") {
      startRound();
      return;
    }

    if (state === "wait") {
      clearTimeout(timeout);
      state = "early";
      stage.className = "reaction-stage is-early";
      headEl.textContent = "Too Early!";
      subEl.textContent = "Wait for the green signal. Tap to retry this attempt.";
      return;
    }

    if (state === "go") {
      const elapsed = Math.max(1, Math.round(performance.now() - goAt));
      attempts.push(elapsed);
      SFX.tapGo();
      renderStats();

      if (attempts.length >= TOTAL) {
        state = "done";
        const best = Math.min(...attempts);
        const avg = Math.round(attempts.reduce((a, b) => a + b, 0) / attempts.length);
        const isBest = Scoreboard.record("reaction", best);
        stage.className = "reaction-stage";
        headEl.textContent = isBest ? `New Best: ${best} ms! ⚡` : `Average: ${avg} ms`;
        subEl.textContent =
          best < 210
            ? "Lightning-fast reflexes! Unreal speed."
            : best < 290
              ? "Seriously quick! Awesome focus."
              : "Solid run! Think you can shave off a few milliseconds?";
        actionsEl.appendChild(makeBtn("Play Again", "btn btn-primary", resetGame));
      } else {
        state = "between";
        stage.className = "reaction-stage";
        headEl.textContent = `${elapsed} ms`;
        subEl.textContent = `Attempt ${attempts.length} of ${TOTAL} saved. Tap for the next round!`;
      }
    }
  }

  function resetGame() {
    clearTimeout(timeout);
    attempts = [];
    state = "ready";
    stage.className = "reaction-stage";
    headEl.textContent = "Ready for the challenge?";
    subEl.textContent = "Tap Start below to begin your 5-attempt test.";
    actionsEl.innerHTML = "";
    actionsEl.appendChild(makeBtn("Start", "btn btn-primary", startRound));
    renderStats();
  }

  stage.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    if (state !== "done") handleTap();
  });

  stage.addEventListener("keydown", (e) => {
    if ((e.key === " " || e.key === "Enter") && state !== "done") {
      e.preventDefault();
      handleTap();
    }
  });

  resetGame();
  return () => clearTimeout(timeout);
}

/* ---------- GAME 4: POP THE BALLOONS ---------- */
function mountPopBalloons(titleEl, root) {
  titleEl.textContent = "🎈 Pop the Balloons";
  root.innerHTML = `
    <div class="game-stats">
      <div class="stat-pill">Popped:<strong id="blScore">0</strong></div>
      <div class="stat-pill">Time:<strong id="blTime">30</strong>s</div>
    </div>
    <div class="game-status" id="blMsg">Tap balloons before they float into the night sky!</div>
    <div class="playfield playfield--balloons" id="blField"></div>
    <div class="game-actions" id="blActions"></div>
  `;

  const field = $("#blField", root);
  const scoreEl = $("#blScore", root);
  const timeEl = $("#blTime", root);
  const msgEl = $("#blMsg", root);
  const actionsEl = $("#blActions", root);

  const balloonIcons = ["🎈", "🎈", "💜", "🩷", "🩵"];
  const burstColors = ["#ff77cb", "#b884ff", "#46b5ff", "#ffe09a", "#ffffff"];
  let score = 0;
  let left = 30;
  let running = false;
  let balloons = [];
  let timer = null;
  let raf = null;

  function burstParticles(x, y) {
    for (let i = 0; i < 9; i++) {
      const p = document.createElement("span");
      p.className = "pop-particle";
      const ang = (Math.PI * 2 * i) / 9 + Math.random() * 0.4;
      const dist = 22 + Math.random() * 28;
      p.style.left = `${x}px`;
      p.style.top = `${y}px`;
      p.style.background = burstColors[i % burstColors.length];
      p.style.setProperty("--dx", `${Math.cos(ang) * dist}px`);
      p.style.setProperty("--dy", `${Math.sin(ang) * dist}px`);
      field.appendChild(p);
      setTimeout(() => p.remove(), 500);
    }
  }

  function start() {
    clearInterval(timer);
    cancelAnimationFrame(raf);
    balloons.forEach((b) => b.el.remove());
    balloons = [];
    field.innerHTML = "";
    score = 0;
    left = 30;
    running = true;
    scoreEl.textContent = "0";
    timeEl.textContent = "30";
    msgEl.textContent = "Pop as many as you can!";
    actionsEl.innerHTML = "";

    let last = performance.now();
    let lastSpawn = 0;

    function loop(now) {
      if (!running) return;
      const dt = Math.min(40, now - last);
      last = now;

      const spawnGap = Math.max(300, 680 - (30 - left) * 12);
      if (now - lastSpawn > spawnGap) {
        lastSpawn = now;
        const el = document.createElement("button");
        el.type = "button";
        el.className = "balloon-btn";
        el.textContent = balloonIcons[Math.floor(Math.random() * balloonIcons.length)];
        el.setAttribute("aria-label", "Pop balloon");
        const x = Math.random() * Math.max(20, field.clientWidth - 56);
        el.style.left = `${x}px`;
        el.style.bottom = "-64px";
        field.appendChild(el);

        const item = {
          el,
          y: -64,
          x,
          speed: 1.2 + Math.random() * 1.1 + (30 - left) * 0.055,
          swayPhase: Math.random() * Math.PI * 2,
          alive: true
        };

        el.addEventListener("pointerdown", (e) => {
          e.stopPropagation();
          if (!running || !item.alive) return;
          item.alive = false;
          score++;
          scoreEl.textContent = String(score);
          SFX.pop();
          const rect = el.getBoundingClientRect();
          const fRect = field.getBoundingClientRect();
          burstParticles(rect.left - fRect.left + rect.width / 2, rect.top - fRect.top + rect.height / 2);
          el.classList.add("popped");
          setTimeout(() => el.remove(), 160);
        });

        balloons.push(item);
      }

      balloons = balloons.filter((b) => {
        if (!b.alive) return false;
        b.y += b.speed * (dt / 16);
        const sway = Math.sin(now * 0.003 + b.swayPhase) * 10;
        b.el.style.bottom = `${b.y}px`;
        b.el.style.transform = `translateX(${sway}px)`;
        if (b.y > field.clientHeight + 40) {
          b.el.remove();
          return false;
        }
        return true;
      });

      raf = requestAnimationFrame(loop);
    }

    raf = requestAnimationFrame(loop);
    timer = setInterval(() => {
      left--;
      timeEl.textContent = String(Math.max(0, left));
      if (left <= 0) finish();
    }, 1000);
  }

  function finish() {
    running = false;
    clearInterval(timer);
    cancelAnimationFrame(raf);
    balloons.forEach((b) => b.el.remove());
    balloons = [];
    const isBest = Scoreboard.record("balloons", score);
    msgEl.textContent = isBest
      ? `🎉 New personal best! ${score} balloons popped!`
      : `Round complete! You popped ${score} balloons.`;
    actionsEl.appendChild(makeBtn("Play Again", "btn btn-primary", start));
  }

  actionsEl.appendChild(makeBtn("Start Game", "btn btn-primary", start));

  return () => {
    running = false;
    clearInterval(timer);
    cancelAnimationFrame(raf);
  };
}

/* ==========================================================================
   10. THE GRAND SURPRISE REVEAL
   ========================================================================== */
function initGrandSurprise() {
  const openBtn = $("#openSurpriseBtn");
  const locked = $("#surpriseLocked");
  const revealed = $("#surpriseRevealed");
  const replayBtn = $("#replayFireworksBtn");

  openBtn.addEventListener("click", () => {
    locked.classList.add("hidden");
    revealed.classList.add("is-open");
    SFX.best();
    CelebrationFX.grandFinale();
  });

  replayBtn.addEventListener("click", () => {
    CelebrationFX.grandFinale();
  });
}

/* ==========================================================================
   BOOT
   ========================================================================== */
document.addEventListener("DOMContentLoaded", () => {
  initScrollAndNav();
  initGalaxyCanvas();
  initCountdown();
  initBirthdayMessage();
  initMusicPlayer();
  initArcade();
  initGrandSurprise();
});
