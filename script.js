import { words } from "./data/words.js";

let gameMode = "multipleChoice";
let currentWord = "";
let score = 0;
let mistakes = {};
let streak = 0;
let gameWon = false;

let points = 0;
let unlockedItems = [];

let level = 1;
let pointsForNextLevel = 10;

const rewards = [
  { name: "Sticker 1 ⭐", cost: 5 },
  { name: "Sticker 2 🌈", cost: 10 },
  { name: "Pet Hat 🎩", cost: 15 }
];

const playBtn = document.getElementById("playWord");
const checkBtn = document.getElementById("checkAnswer");
const input = document.getElementById("answerInput");
const feedback = document.getElementById("feedback");
const scoreDisplay = document.getElementById("score");
const streakDisplay = document.getElementById("streak");
const toggleBtn = document.getElementById("toggleMode");
const xpFill = document.getElementById("xpFill");
const winScreen = document.getElementById("winScreen");
const playAgainBtn = document.getElementById("playAgain");

const pointsDisplay = document.getElementById("points");
const rewardsDisplay = document.getElementById("rewards");
const levelDisplay = document.getElementById("level");
const itemMap = {
  "Sticker 1 ⭐": "stickers",
  "Sticker 2 🌈": "rainbow",
  "Pet Hat 🎩": "hat"
};

function startNewRound() {
  if (gameWon) return;
  updateModeLabel();
  getRandomWord();
  resetFeedback();
  renderModeUI();
  speakWord(currentWord);

  if (gameMode === "typing") {
    input.focus();
  }
}

function renderModeUI() {
  if (gameMode === "typing") {
    input.style.display = "block";
    checkBtn.style.display = "inline-block";
    document.getElementById("multipleChoice").classList.add("hidden");
  } else {
    input.style.display = "none";
    checkBtn.style.display = "none";
    document.getElementById("multipleChoice").classList.remove("hidden");
    generateChoices();
  }
}

function resetFeedback() {
  feedback.textContent = "";
  feedback.className = "feedback";
}

function updateModeLabel() {
  toggleBtn.textContent =
    gameMode === "typing"
      ? "🎮 Modus: Typen"
      : "🎮 Modus: Kiezen";
}

function getRandomWord() {
  if (!words || words.length === 0) return;

  const difficultWords = words.filter(w => mistakes[w]);

  if (difficultWords.length > 0 && Math.random() < 0.6) {
    currentWord =
      difficultWords[Math.floor(Math.random() * difficultWords.length)];
  } else {
    currentWord = words[Math.floor(Math.random() * words.length)];
  }

  console.log("Current word:", currentWord); // ✅ correct place
}

function speakWord(word) {
  if (!word) return;

  speechSynthesis.cancel();

  const utterance = new SpeechSynthesisUtterance(word);
  utterance.lang = "nl-NL";
  speechSynthesis.speak(utterance);
}

function addScore() {
  score++;
  scoreDisplay.textContent = "Score: " + score;
}

function addStreak() {
  streak++;
  streakDisplay.textContent = "Streak: " + streak;
}

function resetStreak() {
  streak = 0;
  streakDisplay.textContent = "Streak: 0";
}

function addPoints(amount) {
  points += amount;
  pointsDisplay.textContent = "Punten: " + points;

  checkRewards();
  updateXPBar();
  checkLevelUp();
}

function updateXPBar() {
  const progress = (points / pointsForNextLevel) * 100;
  xpFill.style.width = progress + "%";
}

function checkRewards() {
  rewards.forEach(item => {
    if (points >= item.cost && !unlockedItems.includes(item.name + level)) {
      
      unlockedItems.push(item.name + level);

      rewardsDisplay.textContent =
        "Verzamelingen: " + unlockedItems.join(", ");

      const elementId = itemMap[item.name];
      const el = document.getElementById(elementId);

      if (el) {
        el.classList.remove("hidden");
        el.classList.remove("unlock-pop");
        void el.offsetWidth;
        el.classList.add("unlock-pop");
      }

      const isRare = item.cost >= 10;

      feedback.textContent = isRare
        ? "🌟 RARE UNLOCK: " + item.name
        : "🎁 Vrijgespeeld: " + item.name;

      feedback.className = "feedback correct";

      spawnConfetti();
      playUnlockSound();
    }
  });
}

function checkLevelUp() {
  if (points >= pointsForNextLevel) {
    level++;
    points = 0;

    pointsForNextLevel += 5; // harder each level

    levelDisplay.textContent = "Level: " + level;
    pointsDisplay.textContent = "Punten: " + points;

    feedback.textContent = "🚀 Level Up! Level " + level;
    feedback.className = "feedback correct";

    spawnConfetti();
    playUnlockSound();
  }
}

function checkMilestones() {
  if (score === 10) bigReward("🎉 10 goed!");
  if (score === 25) bigReward("🔥 25 goed!");
  if (score === 50) bigReward("💪 50 goed!");
}

function spawnConfetti() {
  const container = document.createElement("div");
  container.style.position = "fixed";
  container.style.top = "0";
  container.style.left = "0";
  container.style.width = "100%";
  container.style.height = "100%";
  container.style.pointerEvents = "none";
  container.style.overflow = "hidden";
  document.body.appendChild(container);

  const emojis = ["🎉", "⭐", "✨", "🌈", "🎊"];

  for (let i = 0; i < 25; i++) {
    const piece = document.createElement("div");
    piece.textContent = emojis[Math.floor(Math.random() * emojis.length)];
    piece.style.position = "absolute";
    piece.style.left = Math.random() * 100 + "vw";
    piece.style.top = "-10vh";
    piece.style.fontSize = "20px";
    piece.style.animation = `fall ${1 + Math.random() * 2}s linear`;

    container.appendChild(piece);
  }

  setTimeout(() => container.remove(), 2500);
}

function generateChoices() {
  const container = document.getElementById("choices");
  container.innerHTML = "";

  let options = new Set([currentWord]);
  let attempts = 0;

  while (options.size < 3 && attempts < 10) {
    attempts++;
    options.add(generateWrongAnswer(currentWord));
  }

  while (options.size < 3) {
    options.add(words[Math.floor(Math.random() * words.length)]);
  }

  Array.from(options)
    .sort(() => Math.random() - 0.5)
    .forEach(option => {
      const btn = document.createElement("button");
      btn.textContent = option;
      btn.classList.add("choice-btn");

      btn.onclick = () => handleChoice(option);

      container.appendChild(btn);
    });
}

function handleChoice(selected) {
  if (selected === currentWord) {
    feedback.textContent = "Goed gedaan! 🎉";
    feedback.className = "feedback correct";

    addScore();
    addStreak();
    addPoints(1);
    checkWinCondition();

    if (!gameWon) {
    startNewRound();
}
  } else {
    feedback.textContent = "Bijna! Luister nog eens 🙂";
    feedback.className = "feedback wrong";

    speakWord(currentWord);
    trackMistake();

    resetStreak();
  }
}

function checkWinCondition() {
  if (
    (gameMode === "multipleChoice" && streak >= 100) ||
    (gameMode === "typing" && streak >= 50)
  ) {
    gameWon = true;

    winScreen.classList.remove("hidden");
    spawnConfetti();
    playUnlockSound();
  }
}

function checkAnswer() {
  const answer = input.value.trim().toLowerCase();

  if (answer === currentWord) {
    feedback.textContent = "Goed gedaan! 🎉";
    feedback.className = "feedback correct";

    addScore();
    addStreak();
    addPoints(1);
    checkMilestones();
    checkWinCondition();

    if (!gameWon) {
    input.value = "";
    startNewRound();
}
  } else {
    feedback.textContent = "Bijna goed, probeer nog eens 🙂";
    feedback.className = "feedback wrong";

    speakWord(currentWord);
    trackMistake();

    resetStreak();
  }
}

function bigReward(text) {
  feedback.textContent = text;
  feedback.className = "feedback correct";

  spawnConfetti();
  playUnlockSound();
}

function trackMistake() {
  if (!mistakes[currentWord]) {
    mistakes[currentWord] = 0;
  }
  mistakes[currentWord]++;
}

function generateWrongAnswer(word) {
  const patterns = [
    word.replace(/aa/g, "a"),
    word.replace(/oo/g, "o"),
    word.replace(/ee/g, "e"),
    word + word[word.length - 1]
  ];

  const filtered = patterns.filter(w => w && w !== word);
  return filtered[Math.floor(Math.random() * filtered.length)];
}

function playUnlockSound() {
  const ctx = new (window.AudioContext || window.webkitAudioContext)();

  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();

  oscillator.type = "triangle";
  oscillator.frequency.value = 800;

  gain.gain.setValueAtTime(0.2, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3);

  oscillator.connect(gain);
  gain.connect(ctx.destination);

  oscillator.start();
  oscillator.stop(ctx.currentTime + 0.3);
}

playBtn.onclick = () => speakWord(currentWord);

checkBtn.onclick = checkAnswer;

toggleBtn.onclick = () => {
  gameMode = gameMode === "typing" ? "multipleChoice" : "typing";
  startNewRound();
};

input.addEventListener("keydown", e => {
  if (e.key === "Enter") checkAnswer();
});

setTimeout(() => {
  startNewRound();
}, 600);