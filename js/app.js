let currentIdx = 0;
let score = 0;
let streak = 0;
let answered = false;
let selectedHouse = { name: "Gryffinkyeom", icon: "🦁" };
let timerInterval = null;
let timeLeft = GAME_CONFIG.QUESTION_TIME_LIMIT;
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

  if (type === "correct") {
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
  document.getElementById("btn-sound").textContent = soundEnabled ? "🔊" : "🔇";
}

// Jejak Sparkle Kursor Emas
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

function getShopeeLink() {
  const custom = localStorage.getItem("kyeomwarts_shopee_link");
  if (custom) return custom;
  try {
    return atob(GAME_CONFIG.ENCODED_SHOPEE_LINK);
  } catch (e) {
    return "https://shopee.co.id/";
  }
}

function startQuiz() {
  currentIdx = 0;
  score = 0;
  streak = 0;
  answered = false;

  document.getElementById("screen-start").classList.add("hidden");
  document.getElementById("screen-result").classList.add("hidden");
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
  feedbackBox.innerHTML = `<strong>⏳ Waktu Mantra Habis!</strong> ${q.fact}`;
  feedbackBox.classList.remove("hidden");
  document.getElementById("btn-next").classList.remove("hidden");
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
  btnNext.textContent = currentIdx === QUESTIONS_DATA.length - 1 ? "Lihat Hasil Ujian ✨" : "Lanjut ke Mantra Berikutnya →";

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
    feedbackBox.innerHTML = `<strong>✨ Mantra Berhasil!</strong> ${q.fact}`;
  } else {
    streak = 0;
    playMagicTone("wrong");
    selectedBtn.classList.add("option-wrong");
    feedbackBox.className = "p-4 rounded-2xl mb-5 text-sm leading-relaxed border bg-red-900/50 border-amber-400/50 text-amber-100 animate-shake";
    feedbackBox.innerHTML = `<strong>💥 Mantra Melenceng!</strong> ${q.fact}`;
  }

  updateStreakUI();
  feedbackBox.classList.remove("hidden");
  document.getElementById("btn-next").classList.remove("hidden");
}

function nextQuestion() {
  currentIdx++;
  if (currentIdx < QUESTIONS_DATA.length) {
    renderQuestion();
  } else {
    showResult();
  }
}

function showResult() {
  clearInterval(timerInterval);
  document.getElementById("screen-quiz").classList.add("hidden");
  document.getElementById("screen-result").classList.remove("hidden");

  const nameInput = document.getElementById("player-name").value.trim();
  const playerName = nameInput || "Carat 218";

  if (score === QUESTIONS_DATA.length) {
    playMagicTone("win");
    document.getElementById("result-perfect").classList.remove("hidden");
    document.getElementById("result-fail").classList.add("hidden");
    document.getElementById("winner-name").textContent = playerName;
    document.getElementById("winner-house").textContent = `${selectedHouse.icon} ${selectedHouse.name}`;

    const shopeeLink = getShopeeLink();
    document.getElementById("shopee-claim-btn").href = shopeeLink;

    launchConfetti();
  } else {
    document.getElementById("result-perfect").classList.add("hidden");
    document.getElementById("result-fail").classList.remove("hidden");
    document.getElementById("final-score-text").textContent = score;
  }
}

function restartQuiz() {
  document.getElementById("screen-result").classList.add("hidden");
  document.getElementById("screen-start").classList.remove("hidden");
}

function copyShopeeLink() {
  navigator.clipboard.writeText(getShopeeLink()).then(() => {
    alert("Link hadiah Shopee berhasil disalin! 🛍️✨");
  });
}

function downloadCertificate() {
  const canvas = document.getElementById("cert-canvas");
  const ctx = canvas.getContext("2d");
  const playerName = document.getElementById("player-name").value.trim() || "Carat 218";

  const grad = ctx.createLinearGradient(0, 0, 900, 560);
  grad.addColorStop(0, "#6e0404");
  grad.addColorStop(1, "#2a0101");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 900, 560);

  ctx.save();
  ctx.strokeStyle = "rgba(246, 185, 30, 0.08)";
  ctx.lineWidth = 22;
  for (let i = -560; i < 900; i += 65) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 560, 560);
    ctx.stroke();
  }
  ctx.restore();

  ctx.strokeStyle = "#f6b91e";
  ctx.lineWidth = 7;
  ctx.strokeRect(24, 24, 852, 512);
  ctx.lineWidth = 2;
  ctx.strokeRect(38, 38, 824, 484);

  ctx.fillStyle = "#ffcf48";
  ctx.font = "bold 20px Georgia, serif";
  ctx.textAlign = "center";
  ctx.fillText("KYEOMWARTS • DOKYEOM MAGICAL BIRTHDAY", 450, 95);

  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 38px Georgia, serif";
  ctx.fillText("SERTIFIKAT PENYIHIR AGUNG", 450, 152);

  ctx.fillStyle = "#fde68a";
  ctx.font = "18px sans-serif";
  ctx.fillText("Diberikan dengan penuh kebanggaan kepada:", 450, 208);

  ctx.fillStyle = "#f6b91e";
  ctx.font = "bold 46px Georgia, serif";
  ctx.fillText(playerName, 450, 275);

  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 22px sans-serif";
  ctx.fillText(`Asrama ${selectedHouse.name} • Skor Sempurna 10/10`, 450, 330);

  ctx.fillStyle = "#fef3c7";
  ctx.font = "italic 17px Georgia, serif";
  ctx.fillText("“Brave Hearts, Bright Smile, Celebrating Our Dokyeom”", 450, 385);

  ctx.fillStyle = "#f6b91e";
  ctx.font = "bold 21px Georgia, serif";
  ctx.fillText("Kepala Sekolah Dokyeom 🦉⚔️", 450, 468);

  const link = document.createElement("a");
  link.download = `Sertifikat-Kyeomwarts-${playerName.replace(/\s+/g, "-")}.png`;
  link.href = canvas.toDataURL("image/png");
  link.click();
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

// Modal Pengaturan
function openSettingsModal() {
  document.getElementById("settings-modal").classList.remove("hidden");
  document.getElementById("pin-section").classList.remove("hidden");
  document.getElementById("link-editor-section").classList.add("hidden");
  document.getElementById("pin-error").classList.add("hidden");
  document.getElementById("host-pin-input").value = "";
}

function closeSettingsModal() {
  document.getElementById("settings-modal").classList.add("hidden");
}

function verifyPin() {
  const entered = document.getElementById("host-pin-input").value.trim();
  if (entered === GAME_CONFIG.HOST_PIN) {
    document.getElementById("pin-section").classList.add("hidden");
    document.getElementById("link-editor-section").classList.remove("hidden");
    const currentUrl = getShopeeLink();
    document.getElementById("shopee-url-input").value = currentUrl;
    document.getElementById("encoded-output").value = btoa(currentUrl);
  } else {
    document.getElementById("pin-error").classList.remove("hidden");
  }
}

function saveShopeeSettings() {
  const newUrl = document.getElementById("shopee-url-input").value.trim();
  if (!newUrl) return alert("Masukkan URL Shopee yang valid!");
  localStorage.setItem("kyeomwarts_shopee_link", newUrl);
  document.getElementById("encoded-output").value = btoa(newUrl);
  alert("Tersimpan! Salin kode Base64 di atas ke variabel ENCODED_SHOPEE_LINK di file js/config.js sebelum push ke GitHub ✨");
}

function copyEncodedLink() {
  const code = document.getElementById("encoded-output").value;
  navigator.clipboard.writeText(code).then(() => {
    alert("Kode Base64 berhasil disalin!");
  });
}