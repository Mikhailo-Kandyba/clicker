const timeEl = document.getElementById("time");
const scoreEl = document.getElementById("score");
const clickBtn = document.getElementById("clickBtn");
const startBtn = document.getElementById("startBtn");
const msg = document.getElementById("msg");
const soundToggle = document.getElementById("sound");
const floatEl = document.getElementById("float");

let time = 10;
let score = 0;
let timer = null;
let running = false;

let audioCtx = null;
function beep(freq, ms){
    if(!soundToggle.checked) return;
    if(!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();

    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();

    osc.frequency.value = freq;
    osc.type = "triangle";

    const now = audioCtx.currentTime;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.06, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + ms/1000);

    osc.connect(gain);
    gain.connect(audioCtx.destination);

    osc.start();
    osc.stop(now + ms/1000);
}

function updateUI(){
    timeEl.textContent = time;
    scoreEl.textContent = score;
}

function showFloat(){
    floatEl.style.animation = "none";
    void floatEl.offsetWidth;
    floatEl.style.animation = "";
}

function pulseBtn(){
    clickBtn.classList.remove("pulse");
    void clickBtn.offsetWidth;
    clickBtn.classList.add("pulse");
}

function startGame(){
    time = 10;
    score = 0;
    updateUI();

    running = true;
    clickBtn.disabled = false;
    startBtn.disabled = true;
    msg.textContent = "Поїхали!";

    beep(650, 80);

    timer = setInterval(() => {
        time--;
        updateUI();

        if(time <= 0){
            endGame();
        }
    }, 1000);
}

function endGame(){
    clearInterval(timer);
    timer = null;

    running = false;
    clickBtn.disabled = true;
    startBtn.disabled = false;

    beep(220, 140); // фінішний звук
    msg.textContent = "Готово! Результат: " + score;
}

function doClick(){
    if(!running) return;
    score++;
    updateUI();

    beep(420, 50);
    pulseBtn();
    showFloat();
}

clickBtn.addEventListener("click", doClick);
startBtn.addEventListener("click", startGame);

window.addEventListener("keydown", (e) => {
    if(e.code === "Space"){
        e.preventDefault();
        doClick();
    }
});

updateUI();
