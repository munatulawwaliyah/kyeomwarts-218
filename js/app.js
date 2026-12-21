let currentIdx = 0;
let score = 0;
let streak = 0;
let answered = false;
let quizFailed = false;
let selectedHouse = { name: "Gryffinkyeom", icon: "" };
let timerInterval = null;
let gateInterval = null;
let timeLeft = GAME_CONFIG.QUESTION_TIME_LIMIT;
let quizStartTime = 0;
let soundEnabled = true;

const audioCtx = new (window.AudioContext || window.webkitAudioContext)();

function playMagicTone(type) {
  if (!soundEnabled) return;
  if (audioCtx.state === "suspended") audioCtx.resume();

  const now = audioCtx.currentTime;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.connect(gain);
  gain.connect(audioCtx.destination);

  if (type === "tick") {
    osc.type = "sine";
    osc.frequency.setValueAtTime(660, now);
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    osc.start(now);
    osc.stop(now + 0.15);
  } else if (type === "go") {
    osc.type = "triangle";
    osc.frequency.setValueAtTime(880, now);
    osc.frequency.setValueAtTime(1174.66, now + 0.08);
    gain.gain.setValueAtTime(0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
    osc.start(now);
    osc.stop(now + 0.35);
  } else if (type === "correct") {
    osc.type = "triangle";
    osc.frequency.setValueAtTime(523.25, now);
    osc.frequency.setValueAtTime(659.25, now + 0.08);
    osc.frequency.setValueAtTime(783.99, now + 0.16);
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
    osc.start(now);
    osc.stop(now + 0.45);
  } else if (type === "wrong") {
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.linearRampToValueAtTime(160, now + 0.28);
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    osc.start(now);
    osc.stop(now + 0.3);
  } else if (type === "win") {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      const o = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      o.type = "triangle";
      o.connect(g);
      g.connect(audioCtx.destination);
      o.frequency.setValueAtTime(freq, now + i * 0.12);
      g.gain.setValueAtTime(0.18, now + i * 0.12);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.12 + 0.5);
      o.start(now + i * 0.12);
      o.stop(now + i * 0.12 + 0.5);
    });
  }
}

function toggleSound() {
  soundEnabled = !soundEnabled;
  const btn = document.getElementById("btn-sound");
  if (btn) btn.textContent = soundEnabled ? "🔊" : "🔇";

  const bgm = document.getElementById("bgm-countdown");
  const gateScreen = document.getElementById("screen-gate");
  if (bgm) {
    if (soundEnabled && gateScreen && !gateScreen.classList.contains("hidden")) {
      bgm.play().catch(() => {});
    } else {
      bgm.pause();
    }
  }
}

// ==========================================
// 1. EVENT COUNTDOWN GATE (BEFORE OPENING)
// ==========================================
function initEventGate() {
  const targetTime = new Date(GAME_CONFIG.EVENT_OPEN_DATE).getTime();
  const isBypassed = sessionStorage.getItem("kyeomwarts_gate_bypass") === "true";

  if (isNaN(targetTime) || Date.now() >= targetTime || isBypassed) {
    openCastleGate();
    return;
  }

  document.getElementById("screen-start").classList.add("hidden");
  document.getElementById("screen-gate").classList.remove("hidden");

  function updateGateClock() {
    const diff = targetTime - Date.now();
    if (diff <= 0) {
      clearInterval(gateInterval);
      playMagicTone("win");
      openCastleGate();
      return;
    }

    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
    const mins = Math.floor((diff / 1000 / 60) % 60);
    const secs = Math.floor((diff / 1000) % 60);

    document.getElementById("cd-days").textContent = String(days).padStart(2, "0");
    document.getElementById("cd-hours").textContent = String(hours).padStart(2, "0");
    document.getElementById("cd-mins").textContent = String(mins).padStart(2, "0");
    document.getElementById("cd-secs").textContent = String(secs).padStart(2, "0");
  }

  updateGateClock();
  gateInterval = setInterval(updateGateClock, 1000);
}

function openCastleGate() {
  document.getElementById("screen-gate").classList.add("hidden");
  document.getElementById("screen-start").classList.remove("hidden");
}

function bypassGatePrompt() {
  const pin = prompt("Enter Host Spell Code to unlock the gate for testing:");
  if (pin === GAME_CONFIG.HOST_PIN) {
    clearInterval(gateInterval);
    sessionStorage.setItem("kyeomwarts_gate_bypass", "true");
    openCastleGate();
  } else if (pin !== null) {
    alert("Incorrect spell code!");
  }
}

window.addEventListener("DOMContentLoaded", initEventGate);

// ==========================================
// 2. 3-2-1 COUNTDOWN BEFORE FIRST QUESTION
// ==========================================
function beginPreGameCountdown() {
  document.getElementById("screen-start").classList.add("hidden");
  document.getElementById("screen-result").classList.add("hidden");
  document.getElementById("screen-ready").classList.remove("hidden");

  const numEl = document.getElementById("ready-number");
  const subEl = document.getElementById("ready-subtitle");
  let count = 3;

  numEl.textContent = count;
  subEl.textContent = "The first spell is about to appear!";
  playMagicTone("tick");

  const readyTimer = setInterval(() => {
    count--;
    if (count > 0) {
      numEl.textContent = count;
      playMagicTone("tick");
    } else if (count === 0) {
      numEl.textContent = "GO!";
      subEl.textContent = "Fighting Hae! ⚔️✨";
      playMagicTone("go");
    } else {
      clearInterval(readyTimer);
      document.getElementById("screen-ready").classList.add("hidden");
      startQuiz();
    }
  }, 850);
}

// Golden Sparkle Cursor Trail
let lastSparkle = 0;
document.addEventListener("mousemove", (e) => {
  const now = Date.now();
  if (now - lastSparkle < 55) return;
  lastSparkle = now;

  const dot = document.createElement("div");
  dot.className = "sparkle-dot";
  dot.style.left = e.clientX + "px";
  dot.style.top = e.clientY + "px";
  document.body.appendChild(dot);
  setTimeout(() => dot.remove(), 700);
});

function selectHouse(name, icon, btnEl) {
  selectedHouse = { name, icon };
  document.querySelectorAll(".house-card").forEach(el => el.classList.remove("house-selected"));
  btnEl.classList.add("house-selected");
}

function startQuiz() {
  currentIdx = 0;
  score = 0;
  streak = 0;
  answered = false;
  quizFailed = false;
  quizStartTime = Date.now();

  document.getElementById("screen-quiz").classList.remove("hidden");
  document.getElementById("q-total").textContent = QUESTIONS_DATA.length;

  renderQuestion();
}

function startTimer() {
  clearInterval(timerInterval);
  timeLeft = GAME_CONFIG.QUESTION_TIME_LIMIT;
  updateTimerUI();

  timerInterval = setInterval(() => {
    timeLeft -= 0.1;
    if (timeLeft <= 0) {
      timeLeft = 0;
      clearInterval(timerInterval);
      handleTimeout();
    }
    updateTimerUI();
  }, 100);
}

function updateTimerUI() {
  document.getElementById("time-left").textContent = Math.ceil(timeLeft);
  const pct = Math.max(0, (timeLeft / GAME_CONFIG.QUESTION_TIME_LIMIT) * 100);
  document.getElementById("timer-bar").style.width = `${pct}%`;

  const pill = document.getElementById("timer-pill");
  if (timeLeft <= 4) {
    pill.className = "px-3 py-1 rounded-full bg-red-600/50 border border-amber-300 text-amber-200 font-bold animate-pulse";
  } else {
    pill.className = "px-3 py-1 rounded-full bg-black/55 border border-amber-400/50 text-amber-300 font-bold";
  }
}

function handleTimeout() {
  if (answered) return;
  answered = true;
  quizFailed = true;
  streak = 0;
  updateStreakUI();
  playMagicTone("wrong");

  const q = QUESTIONS_DATA[currentIdx];
  const allBtns = document.querySelectorAll("#options-container button");
  allBtns.forEach((btn, idx) => {
    btn.disabled = true;
    if (idx === q.answer) btn.classList.add("option-correct");
  });

  const feedbackBox = document.getElementById("feedback-box");
  feedbackBox.className = "p-4 rounded-2xl mb-5 text-sm leading-relaxed border bg-red-900/50 border-amber-400/50 text-amber-100 animate-shake";
  feedbackBox.innerHTML = `<strong>⏳ Time's Up!</strong> ${q.fact}`;
  feedbackBox.classList.remove("hidden");

  const btnNext = document.getElementById("btn-next");
  btnNext.textContent = "See Quiz Result ✨";
  btnNext.classList.remove("hidden");
}

function updateStreakUI() {
  const badge = document.getElementById("streak-badge");
  if (streak >= 2) {
    badge.textContent = `🔥 ${streak}x Streak!`;
    badge.classList.remove("hidden");
  } else {
    badge.classList.add("hidden");
  }
}

function renderQuestion() {
  answered = false;
  const q = QUESTIONS_DATA[currentIdx];

  document.getElementById("q-current").textContent = currentIdx + 1;
  document.getElementById("live-score").textContent = score;
  document.getElementById("q-house").textContent = q.house;
  document.getElementById("q-text").textContent = q.question;

  const feedbackBox = document.getElementById("feedback-box");
  feedbackBox.classList.add("hidden");

  const btnNext = document.getElementById("btn-next");
  btnNext.classList.add("hidden");
  btnNext.textContent = currentIdx === QUESTIONS_DATA.length - 1 ? "See Quiz Result ✨" : "Next Question →";

  const container = document.getElementById("options-container");
  container.innerHTML = "";

  const letters = ["A", "B", "C", "D"];
  q.options.forEach((opt, idx) => {
    const btn = document.createElement("button");
    btn.className = "option-btn w-full text-left p-4 rounded-2xl flex items-center gap-3.5 text-sm sm:text-base cursor-pointer";
    btn.innerHTML = `
      <span class="w-8 h-8 rounded-full bg-amber-400/20 border border-amber-400/60 text-amber-300 font-bold flex items-center justify-center shrink-0 text-xs">
        ${letters[idx]}
      </span>
      <span>${opt}</span>
    `;
    btn.onclick = () => selectAnswer(idx, btn);
    container.appendChild(btn);
  });

  startTimer();
}

function selectAnswer(selectedIdx, selectedBtn) {
  if (answered) return;
  answered = true;
  clearInterval(timerInterval);

  const q = QUESTIONS_DATA[currentIdx];
  const allBtns = document.querySelectorAll("#options-container button");
  const feedbackBox = document.getElementById("feedback-box");
  const btnNext = document.getElementById("btn-next");

  allBtns.forEach((btn, idx) => {
    btn.disabled = true;
    if (idx === q.answer) btn.classList.add("option-correct");
  });

  if (selectedIdx === q.answer) {
    score++;
    streak++;
    playMagicTone("correct");
    document.getElementById("live-score").textContent = score;
    feedbackBox.className = "p-4 rounded-2xl mb-5 text-sm leading-relaxed border bg-emerald-900/45 border-emerald-400/60 text-emerald-100";
    feedbackBox.innerHTML = `<strong>✨ Spell Succeeded!</strong> ${q.fact}`;
  } else {
    quizFailed = true;
    streak = 0;
    playMagicTone("wrong");
    selectedBtn.classList.add("option-wrong");
    feedbackBox.className = "p-4 rounded-2xl mb-5 text-sm leading-relaxed border bg-red-900/50 border-amber-400/50 text-amber-100 animate-shake";
    feedbackBox.innerHTML = `<strong>💥 Spell Missed!</strong> ${q.fact}`;
    btnNext.textContent = "See Quiz Result ✨";
  }

  updateStreakUI();
  feedbackBox.classList.remove("hidden");
  btnNext.classList.remove("hidden");
}

function nextQuestion() {
  if (quizFailed) {
    showResult();
    return;
  }

  currentIdx++;
  if (currentIdx < QUESTIONS_DATA.length) {
    renderQuestion();
  } else {
    showResult();
  }
}

async function showResult() {
  clearInterval(timerInterval);
  document.getElementById("screen-quiz").classList.add("hidden");
  document.getElementById("screen-result").classList.remove("hidden");

  const nameInput = document.getElementById("player-name").value.trim();
  const playerName = nameInput || "Carat 218";
  const totalTimeSec = parseFloat(((Date.now() - quizStartTime) / 1000).toFixed(1));
  const startIso = new Date(quizStartTime).toISOString();

  if (score === QUESTIONS_DATA.length) {
    // 1. Tampilkan layar menang & konfeti INSTAN tanpa nunggu database
    playMagicTone("win");
    document.getElementById("result-perfect").classList.remove("hidden");
    document.getElementById("result-fail").classList.add("hidden");
    document.getElementById("winner-name").textContent = playerName;
    document.getElementById("winner-house").textContent = `${selectedHouse.icon ? selectedHouse.icon + " " : ""}${selectedHouse.name}`;
    launchConfetti();

    // Tampilkan placeholder loading kecil khusus di box leaderboard & klaim
    const listContainer = document.getElementById("result-leaderboard-list");
    if (listContainer) {
      listContainer.innerHTML = `<div class="text-center py-4 text-xs text-amber-200/80 animate-pulse">Updating global leaderboard... ✨</div>`;
    }
    const claimBox = document.getElementById("shopee-claim-box");
    const claimBtn = document.getElementById("btn-shopee-claim");
    const claimStatus = document.getElementById("shopee-claim-status");
    if (claimBox && claimStatus) {
      claimStatus.textContent = "Checking your global rank...";
      if (claimBtn) claimBtn.classList.add("hidden");
      claimBox.classList.remove("hidden");
    }

    // 2. Baru simpan & ambil leaderboard terbaru
    await saveToLeaderboard(playerName, selectedHouse, score, totalTimeSec, startIso);
    const list = await getLeaderboard();
    renderLeaderboard("result-leaderboard-list", list);

    // 3. Cek apakah pemain masuk Top 20 dengan skor 10/10
    const myRankIndex = list.findIndex(
      entry =>
        entry.name === playerName &&
        entry.score === QUESTIONS_DATA.length &&
        Math.abs(entry.time - totalTimeSec) < 0.05
    );

    if (claimBox && claimBtn && claimStatus) {
      if (myRankIndex !== -1 && myRankIndex < GAME_CONFIG.TOP_WINNER_LIMIT) {
        claimStatus.textContent = `Congratulations! You ranked #${myRankIndex + 1} among the first ${GAME_CONFIG.TOP_WINNER_LIMIT} wizards!`;
        claimBtn.href = GAME_CONFIG.SHOPEE_FREEBIES_LINK;
        claimBtn.classList.remove("hidden");
      } else {
        claimStatus.textContent = `All ${GAME_CONFIG.TOP_WINNER_LIMIT} freebie slots have already been claimed by earlier wizards. Thank you for playing!`;
        claimBtn.classList.add("hidden");
      }
    }
  } else {
    // 1. Tampilkan layar gagal INSTAN tanpa nunggu database
    document.getElementById("result-perfect").classList.add("hidden");
    document.getElementById("result-fail").classList.remove("hidden");
    document.getElementById("final-score-text").textContent = score;

    // 2. Simpan skor di background (tidak menghalangi UI)
    saveToLeaderboard(playerName, selectedHouse, score, totalTimeSec, startIso);
  }
}

function restartQuiz() {
  document.getElementById("screen-result").classList.add("hidden");
  document.getElementById("screen-start").classList.remove("hidden");
}

function launchConfetti() {
  const colors = ["#f6b91e", "#ffd147", "#9e1b1b", "#ffffff", "#ff9e2c"];
  for (let i = 0; i < 70; i++) {
    const conf = document.createElement("div");
    conf.className = "confetti";
    conf.style.left = Math.random() * 100 + "vw";
    conf.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
    conf.style.borderRadius = Math.random() > 0.5 ? "50%" : "2px";
    conf.style.animationDuration = (Math.random() * 2 + 2) + "s";
    document.body.appendChild(conf);
    setTimeout(() => conf.remove(), 4200);
  }
}

// ==========================================
// 3. KYEOMWARTS GLOBAL LEADERBOARD (SUPABASE)
// ==========================================
function formatShortDate(rawDate) {
  if (!rawDate) return "";
  const parsed = new Date(rawDate);
  if (!isNaN(parsed.getTime())) {
    const datePart = parsed.toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short"
    });
    const timePart = parsed.toLocaleTimeString("en-GB", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false
    });
    const msPart = String(parsed.getMilliseconds()).padStart(3, "0");
    return `${datePart}, ${timePart}.${msPart}`;
  }
  return String(rawDate);
}

async function getLeaderboard() {
  try {
    // Urutkan: score DESC -> start_time ASC -> time ASC, limit 20
    const url = `${GAME_CONFIG.SUPABASE_URL}/rest/v1/leaderboard?select=*&order=score.desc,start_time.asc,time.asc&limit=${GAME_CONFIG.TOP_WINNER_LIMIT}`;
    const res = await fetch(url, {
      headers: {
        apikey: GAME_CONFIG.SUPABASE_ANON_KEY
      }
    });
    if (!res.ok) {
      const errText = await res.text();
      console.error("Supabase error:", res.status, errText);
      return [];
    }
    const rows = await res.json();

    return rows.map(row => ({
      name: row.name || "Carat 218",
      houseName: row.house_name || "Gryffinkyeom",
      houseIcon: "",
      score: Number(row.score || 0),
      time: Number(row.time || 0),
      date: row.start_time
    }));
  } catch (e) {
    console.error("Failed to fetch leaderboard:", e);
    return [];
  }
}

async function saveToLeaderboard(name, house, finalScore, durationSec, startIso) {
  const payload = {
    name,
    house_name: house.name,
    score: finalScore,
    time: durationSec,
    start_time: startIso || new Date().toISOString()
  };

  try {
    await fetch(`${GAME_CONFIG.SUPABASE_URL}/rest/v1/leaderboard`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: GAME_CONFIG.SUPABASE_ANON_KEY,
        Prefer: "return=minimal"
      },
      body: JSON.stringify(payload)
    });
  } catch (e) {
    console.error("Failed to save score:", e);
  }
}

async function clearLeaderboardPrompt() {
  const pin = prompt("Enter Host Spell Code to reset the Leaderboard:");
  if (pin === GAME_CONFIG.HOST_PIN) {
    if (confirm("Are you sure you want to delete all Leaderboard data?")) {
      await fetch(`${GAME_CONFIG.SUPABASE_URL}/rest/v1/leaderboard?id=gt.0`, {
        method: "DELETE",
        headers: {
          apikey: GAME_CONFIG.SUPABASE_ANON_KEY
        }
      });
      await renderLeaderboard("leaderboard-list");
      await renderLeaderboard("result-leaderboard-list");
      alert("Leaderboard has been reset!");
    }
  } else if (pin !== null) {
    alert("Incorrect spell code!");
  }
}

async function renderLeaderboard(targetId = "leaderboard-list", preloadedList = null) {
  const container = document.getElementById(targetId);
  if (!container) return;

  if (!preloadedList) {
    container.innerHTML = `
      <div class="text-center py-6 text-xs text-amber-200/80 animate-pulse">
        Loading global leaderboard... ✨
      </div>
    `;
  }

  const list = preloadedList || (await getLeaderboard());

  if (list.length === 0) {
    container.innerHTML = `
      <div class="text-center py-6 text-xs text-amber-100/70">
        No wizards have completed the trial yet. Be the first! 🦉✨
      </div>
    `;
    return;
  }

  const medals = ["🥇", "🥈", "🥉"];
  container.innerHTML = list.map((entry, idx) => {
    const rankBadge = medals[idx] || `#${idx + 1}`;
    const isTop3 = idx < 3;
    return `
      <div class="flex items-center justify-between gap-3 p-3 rounded-xl border ${
        isTop3 ? "bg-amber-500/15 border-amber-400/50" : "bg-black/45 border-amber-400/20"
      }">
        <div class="flex items-center gap-3 min-w-0">
          <span class="w-7 text-center font-bold text-amber-300 shrink-0 text-sm">${rankBadge}</span>
          <div class="min-w-0">
            <div class="text-sm font-bold text-white truncate">${entry.name}</div>
            <div class="text-[11px] text-amber-200/80">${entry.houseIcon ? entry.houseIcon + " " : ""}${entry.houseName} • ${formatShortDate(entry.date)}</div>
          </div>
        </div>
        <div class="text-right shrink-0">
          <div class="text-sm font-black ${entry.score === QUESTIONS_DATA.length ? "text-emerald-300" : "text-amber-300"}">${entry.score}/${QUESTIONS_DATA.length}</div>
          <div class="text-[11px] text-amber-100/70">⏱️ ${entry.time}s</div>
        </div>
      </div>
    `;
  }).join("");
}

function openLeaderboardModal() {
  document.getElementById("leaderboard-modal").classList.remove("hidden");
  renderLeaderboard("leaderboard-list");
}

function closeLeaderboardModal() {
  document.getElementById("leaderboard-modal").classList.add("hidden");
}

// ==========================================
// BACKGROUND MUSIC (COUNTDOWN GATE)
// ==========================================
function startCountdownBgm() {
  const bgm = document.getElementById("bgm-countdown");
  if (!bgm || !soundEnabled) return;

  bgm.volume = 0.35; // Volume lembut (0.0 - 1.0)
  bgm.play().catch(() => {
    // Jika browser memblokir autoplay, musik otomatis nyala saat klik pertama
    const unlockBgm = () => {
      const gateScreen = document.getElementById("screen-gate");
      if (soundEnabled && gateScreen && !gateScreen.classList.contains("hidden")) {
        bgm.play().catch(() => {});
      }
      document.removeEventListener("click", unlockBgm);
      document.removeEventListener("touchstart", unlockBgm);
    };
    document.addEventListener("click", unlockBgm, { once: true });
    document.addEventListener("touchstart", unlockBgm, { once: true });
  });
}

function stopCountdownBgm() {
  const bgm = document.getElementById("bgm-countdown");
  if (!bgm) return;
  bgm.pause();
  bgm.currentTime = 0;
}