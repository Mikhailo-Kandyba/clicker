// --- Elements
const clickBtn = document.getElementById("clickBtn");
const startBtn = document.getElementById("startBtn");
const resetBtn = document.getElementById("resetBtn");
const soundToggle = document.getElementById("soundToggle");
const durationSelect = document.getElementById("durationSelect");

const timeEl = document.getElementById("time");
const scoreEl = document.getElementById("score");
const bestEl = document.getElementById("best");
const comboEl = document.getElementById("combo");
const msgEl = document.getElementById("message");
const floatingLayer = document.getElementById("floatingLayer");

// --- Game state
let running = false;
let score = 0;

let duration = Number(durationSelect.value);
let timeLeft = duration;

let timerId = null;

// combo: якщо кліки часті — множник зростає
let combo = 1;
let lastClickAt = 0;

// --- Best score
const BEST_KEY = "clickrush_best";
let best = Number(localStorage.getItem(BEST_KEY) || 0);
bestEl.textContent = best;

// --- Simple sounds (WebAudio, без файлів)
let audioCtx = null;
function beep({ freq = 440, type = "sine", durationMs = 60, gain = 0.05 } = {}) {
    if (!soundToggle.checked) return;
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();

    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const g = audioCtx.createGain();

    osc.type = type;
    osc.frequency.value = freq;

    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(gain, now + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, now + durationMs / 1000);

    osc.connect(g);
    g.connect(audioCtx.destination);

    osc.start(now);
    osc.stop(now + durationMs / 1000);
}

function playClickSound(mult) {
    // трішки різні тони залежно від комбо
    const base = 360 + Math.min(mult, 6) * 40;
    beep({ freq: base, type: "triangle", durationMs: 45, gain: 0.045 });
}

function playStartSound() {
    beep({ freq: 520, type: "sine", durationMs: 80, gain: 0.06 });
    setTimeout(() => beep({ freq: 720, type: "sine", durationMs: 80, gain: 0.05 }), 90);
}
function playEndSound() {
    beep({ freq: 220, type: "sine", durationMs: 120, gain: 0.06 });
    setTimeout(() => beep({ freq: 160, type: "sine", durationMs: 140, gain: 0.05 }), 120);
}

// --- UI helpers
function setMessage(text, kind = "") {
    msgEl.textContent = text;
    msgEl.style.color = kind === "good" ? "var(--good)" : kind === "bad" ? "var(--bad)" : "";
}

function setRunningUI(isRunning) {
    running = isRunning;
    clickBtn.classList.toggle("disabled", !running);
    clickBtn.disabled = !running;

    startBtn.disabled = running;
    durationSelect.disabled = running;

    if (!running) {
        clickBtn.classList.remove("pulse");
    }
}

function updateUI() {
    scoreEl.textContent = score;
    timeEl.textContent = timeLeft.toFixed(1);
    comboEl.textContent = `x${combo}`;
}

function resetGame() {
    clearInterval(timerId);
    timerId = null;

    score = 0;
    combo = 1;
    duration = Number(durationSelect.value);
    timeLeft = duration;

    setRunningUI(false);
    setMessage("Натисни «Старт», щоб почати.");
    updateUI();
}

function endGame() {
    clearInterval(timerId);
    timerId = null;

    setRunningUI(false);
    playEndSound();

    if (score > best) {
        best = score;
        localStorage.setItem(BEST_KEY, String(best));
        bestEl.textContent = best;
        setMessage(`Новий рекорд! 🎉 ${score} очок`, "good");
    } else {
        setMessage(`Фініш! Твій результат: ${score}. Спробуєш ще?`, "");
    }
}

function startGame() {
    duration = Number(durationSelect.value);
    timeLeft = duration;
    score = 0;
    combo = 1;
    lastClickAt = 0;

    setRunningUI(true);
    setMessage("Поїхали! 🔥");
    updateUI();
    playStartSound();

    const tickMs = 100; // 0.1s
    timerId = setInterval(() => {
        timeLeft -= tickMs / 1000;
        if (timeLeft <= 0) {
            timeLeft = 0;
            updateUI();
            endGame();
            return;
        }
        updateUI();
    }, tickMs);
}

// floating + animation
function spawnFloatingText(text, x, y, good = true) {
    const el = document.createElement("div");
    el.className = "float";
    el.textContent = text;
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    el.style.color = good ? "var(--good)" : "var(--accent)";
    floatingLayer.appendChild(el);

    el.addEventListener("animationend", () => el.remove());
}

function bumpButton() {
    clickBtn.classList.remove("pulse");
    // перезапуск анімації
    void clickBtn.offsetWidth;
    clickBtn.classList.add("pulse");
}

// --- Core click logic
function handleClick(clientX, clientY) {
    if (!running) return;

    const now = performance.now();
    const delta = now - lastClickAt;
    lastClickAt = now;

    // combo rule:
    // якщо клік < 250ms — росте до 6
    // якщо повільніше — падає
    if (delta > 0 && delta < 250) combo = Math.min(6, combo + 1);
    else combo = Math.max(1, combo - 1);

    const gain = combo; // очки за клік = combo
    score += gain;

    // sound + animation
    playClickSound(combo);
    bumpButton();

    // floating text near click position (в межах арени)
    const rect = floatingLayer.getBoundingClientRect();
    const x = Math.min(Math.max(10, clientX - rect.left), rect.width - 30);
    const y = Math.min(Math.max(10, clientY - rect.top), rect.height - 30);

    spawnFloatingText(`+${gain}`, x, y, combo >= 4);

    updateUI();
}

// --- Events
clickBtn.addEventListener("click", (e) => {
    handleClick(e.clientX, e.clientY);
});

startBtn.addEventListener("click", () => startGame());

resetBtn.addEventListener("click", () => {
    localStorage.removeItem(BEST_KEY);
    best = 0;
    bestEl.textContent = "0";
    resetGame();
    setMessage("Рекорд і гра скинуті.");
});

durationSelect.addEventListener("change", () => {
    duration = Number(durationSelect.value);
    timeLeft = duration;
    updateUI();
});

window.addEventListener("keydown", (e) => {
    if (e.code === "Space") {
        e.preventDefault();
        // якщо не запущено — Space стартує
        if (!running) startGame();
        else handleClick(window.innerWidth / 2, window.innerHeight / 2);
    }
});

// init
resetGame();
