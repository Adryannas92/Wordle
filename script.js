const ROWS = 6;
const COLS = 5;

const START_DATE = Date.UTC(2026, 11, 11);
const MS_PER_DAY = 24 * 60 * 60 * 1000;
const STATS_KEY = "wordleDailyStats";

function getDayIndex() {
    const now = new Date();
    const today = Date.UTC(
        now.getUTCFullYear(),
        now.getUTCMonth(),
        now.getUTCDate()
    );

    return Math.max(0, Math.floor((today - START_DATE) / MS_PER_DAY));
}

function getDailyWord() {
    return ANSWER_WORDS[getDayIndex() % ANSWER_WORDS.length];
}

let targetWord = getDailyWord();
let gameMode = "daily";
let gameOver = false;

const board = document.getElementById("board");
const keyboard = document.getElementById("keyboard");
const message = document.getElementById("message");

let currentRow = 0;
let currentCol = 0;

function createBoard() {
    for (let row = 0; row < ROWS; row++) {
        for (let col = 0; col < COLS; col++) {
            const tile = document.createElement("div");
            tile.classList.add("tile");
            tile.id = `tile-${row}-${col}`;
            board.appendChild(tile);
        }
    }
}

createBoard();

const keyboardRows = [
    ["Q", "W", "E", "R", "T", "Y", "U", "I", "O", "P"],
    ["A", "S", "D", "F", "G", "H", "J", "K", "L"],
    ["ENTER", "Z", "X", "C", "V", "B", "N", "M", "BACKSPACE"]
];

function createKeyboard() {
    keyboardRows.forEach(row => {
        const rowElement = document.createElement("div");
        rowElement.classList.add("keyboard-row");

        row.forEach(key => {
            const button = document.createElement("button");
            button.classList.add("key");
            button.textContent = key === "BACKSPACE" ? "⌫" : key;
            button.dataset.key = key;

            if (key === "ENTER" || key === "BACKSPACE") {
                button.classList.add("wide-key");
            }

            rowElement.appendChild(button);
        });

        keyboard.appendChild(rowElement);
    });
}

createKeyboard();

function addLetter(letter) {
    if (gameOver || currentCol >= COLS) return;

    const tile = document.getElementById(`tile-${currentRow}-${currentCol}`);
    tile.textContent = letter;
    tile.classList.add("filled");

    currentCol++;
    message.textContent = "";
}

function deleteLetter() {
    if (gameOver || currentCol <= 0) return;

    currentCol--;

    const tile = document.getElementById(`tile-${currentRow}-${currentCol}`);
    tile.textContent = "";
    tile.classList.remove("filled");

    message.textContent = "";
}

function submitGuess() {
    if (gameOver) return;

    if (currentCol !== COLS) {
        message.textContent = "Not enough letters!";
        return;
    }

    let guess = "";

    for (let col = 0; col < COLS; col++) {
        const tile = document.getElementById(`tile-${currentRow}-${col}`);
        guess += tile.textContent;
    }

    if (!VALID_WORDS.has(guess)) {
        message.textContent = "Not in word list!";
        return;
    }

    const result = evaluateGuess(guess);
    updateKeyboard(guess, result);

    for (let col = 0; col < COLS; col++) {
        const tile = document.getElementById(`tile-${currentRow}-${col}`);
        tile.classList.add(result[col]);
    }

    if (guess === targetWord) {
        message.textContent = "Congratulations! You won!";
        gameOver = true;
        recordDailyResult(true, currentRow + 1);
        showResult(true, currentRow + 1);
        return;
    }

    currentRow++;
    currentCol = 0;

    if (currentRow === ROWS) {
        message.textContent = `Game over! The word was ${targetWord}.`;
        gameOver = true;
        recordDailyResult(false, 0);
        showResult(false, 0);
    } else {
        message.textContent = "";
    }
}

function handleKey(key) {
    if (gameOver) return;

    if (key === "ENTER") {
        submitGuess();
    } else if (key === "BACKSPACE") {
        deleteLetter();
    } else if (/^[A-Z]$/.test(key)) {
        addLetter(key);
    }
}

document.addEventListener("keydown", event => {
    if (event.ctrlKey || event.altKey || event.metaKey) return;

    const key = event.key.toUpperCase();

    if (key === "ENTER" || key === "BACKSPACE" || /^[A-Z]$/.test(key)) {
        event.preventDefault();
        handleKey(key);
    }
});

keyboard.addEventListener("click", event => {
    const button = event.target.closest("button");

    if (button) {
        handleKey(button.dataset.key);
    }
});

function evaluateGuess(guess) {
    const result = Array(COLS).fill("absent");
    const remaining = targetWord.split("");

    for (let i = 0; i < COLS; i++) {
        if (guess[i] === targetWord[i]) {
            result[i] = "correct";
            remaining[i] = null;
        }
    }

    for (let i = 0; i < COLS; i++) {
        if (result[i] === "correct") continue;

        const index = remaining.indexOf(guess[i]);

        if (index !== -1) {
            result[i] = "present";
            remaining[index] = null;
        }
    }

    return result;
}

const colorPriority = {
    absent: 1,
    present: 2,
    correct: 3
};

function updateKeyboard(guess, result) {
    for (let i = 0; i < COLS; i++) {
        const letter = guess[i];
        const newStatus = result[i];

        const button = keyboard.querySelector(`[data-key="${letter}"]`);
        if (!button) continue;

        const oldStatus = button.dataset.status;
        const oldPriority = colorPriority[oldStatus] || 0;
        const newPriority = colorPriority[newStatus];

        if (newPriority > oldPriority) {
            button.classList.remove("absent", "present", "correct");
            button.classList.add(newStatus);
            button.dataset.status = newStatus;
        }
    }
}

function resetGame() {
    currentRow = 0;
    currentCol = 0;
    gameOver = false;
    message.textContent = "";

    document.querySelectorAll(".tile").forEach(tile => {
        tile.textContent = "";
        tile.classList.remove("filled", "correct", "present", "absent");
    });

    document.querySelectorAll(".key").forEach(button => {
        button.classList.remove("correct", "present", "absent");
        delete button.dataset.status;
    });
}

// DAILY STATISTICS

function createEmptyStats() {
    return {
        played: 0,
        wins: 0,
        currentStreak: 0,
        maxStreak: 0,
        lastPlayedDay: null,
        guessDistribution: [0, 0, 0, 0, 0, 0]
    };
}

function loadStats() {
    try {
        const savedStats = localStorage.getItem(STATS_KEY);

        if (!savedStats) return createEmptyStats();

        const parsedStats = JSON.parse(savedStats);

        if (
            typeof parsedStats.played !== "number" ||
            typeof parsedStats.wins !== "number" ||
            !Array.isArray(parsedStats.guessDistribution) ||
            parsedStats.guessDistribution.length !== 6
        ) {
            return createEmptyStats();
        }

        return parsedStats;
    } catch (error) {
        console.error("Could not load statistics:", error);
        return createEmptyStats();
    }
}

let dailyStats = loadStats();

function saveStats() {
    try {
        localStorage.setItem(STATS_KEY, JSON.stringify(dailyStats));
    } catch (error) {
        console.error("Could not save statistics:", error);
        message.textContent = "Statistics could not be saved in this browser.";
    }
}

function recordDailyResult(won, attempts) {
    if (gameMode !== "daily") return;

    const today = getDayIndex();

    if (dailyStats.lastPlayedDay === today) return;

    dailyStats.played++;

    if (won) {
        dailyStats.wins++;
        dailyStats.guessDistribution[attempts - 1]++;

        if (dailyStats.lastPlayedDay === today - 1) {
            dailyStats.currentStreak++;
        } else {
            dailyStats.currentStreak = 1;
        }

        dailyStats.maxStreak = Math.max(
            dailyStats.maxStreak,
            dailyStats.currentStreak
        );
    } else {
        dailyStats.currentStreak = 0;
    }

    dailyStats.lastPlayedDay = today;

    saveStats();
    renderStats();
}

function renderStats() {
    document.getElementById("played-stat").textContent = dailyStats.played;

    const winPercentage = dailyStats.played === 0
        ? 0
        : Math.round((dailyStats.wins / dailyStats.played) * 100);

    document.getElementById("win-stat").textContent = `${winPercentage}%`;
    document.getElementById("streak-stat").textContent = dailyStats.currentStreak;
    document.getElementById("max-streak-stat").textContent = dailyStats.maxStreak;

    const distribution = document.getElementById("guess-distribution");
    distribution.innerHTML = "";

    const highestCount = Math.max(1, ...dailyStats.guessDistribution);

    dailyStats.guessDistribution.forEach((count, index) => {
        const row = document.createElement("div");
        row.classList.add("distribution-row");

        const number = document.createElement("span");
        number.textContent = index + 1;

        const bar = document.createElement("div");
        bar.classList.add("distribution-bar");

        const value = document.createElement("span");
        value.textContent = count;

        bar.style.width = `${Math.max(
            count === 0 ? 0 : 8,
            (count / highestCount) * 100
        )}%`;

        bar.appendChild(value);
        row.appendChild(number);
        row.appendChild(bar);
        distribution.appendChild(row);
    });
}

// GAME MODES

const dailyButton = document.getElementById("daily-mode");
const practiceButton = document.getElementById("practice-mode");
const puzzleNumber = document.getElementById("puzzle-number");

function updateModeDisplay() {
    dailyButton.classList.toggle("active", gameMode === "daily");
    practiceButton.classList.toggle("active", gameMode === "practice");

    if (gameMode === "daily") {
        puzzleNumber.textContent = `Daily Wordle #${getDayIndex() + 1}`;
    } else {
        puzzleNumber.textContent = "Practice Mode";
    }
}

dailyButton.addEventListener("click", () => {
    if (gameMode === "daily") return;

    gameMode = "daily";
    targetWord = getDailyWord();

    resetGame();
    updateModeDisplay();
});

practiceButton.addEventListener("click", () => {
    gameMode = "practice";

    targetWord = ANSWER_WORDS[
        Math.floor(Math.random() * ANSWER_WORDS.length)
    ];

    resetGame();
    updateModeDisplay();
});

// STATISTICS BUTTON

const statsButton = document.getElementById("stats-button");
const statsPanel = document.getElementById("stats-panel");

statsButton.addEventListener("click", () => {
    const isHidden = statsPanel.hidden;
    statsPanel.hidden = !isHidden;

    if (isHidden) {
        renderStats();
        statsButton.textContent = "Close Statistics";
    } else {
        statsButton.textContent = "Statistics";
    }
});

renderStats();
updateModeDisplay();

// RESULT SCREEN AND SHARING

function showResult(won, attempts) {
    const panel = document.getElementById("result-panel");
    const title = document.getElementById("result-title");
    const word = document.getElementById("result-word");
    const attemptText = document.getElementById("result-attempts");

    title.textContent = won ? "You won!" : "Game Over!";
    word.textContent = `The word was: ${targetWord}`;

    attemptText.textContent = won
        ? `Solved in ${attempts} of ${ROWS} attempts`
        : `You used all ${ROWS} attempts`;

    panel.hidden = false;

    createShareGrid();

    document.getElementById("share-message").textContent = "";
}

function createShareGrid() {
    const shareGrid = document.getElementById("share-grid");
    shareGrid.innerHTML = "";

    const completedRows = currentRow + (gameOver && currentRow < ROWS ? 1 : 0);

    for (let row = 0; row < Math.min(completedRows, ROWS); row++) {
        for (let col = 0; col < COLS; col++) {
            const tile = document.getElementById(`tile-${row}-${col}`);

            let emoji = "⬛";

            if (tile.classList.contains("correct")) {
                emoji = "🟩";
            } else if (tile.classList.contains("present")) {
                emoji = "🟨";
            }

            const square = document.createElement("span");
            square.textContent = emoji;
            shareGrid.appendChild(square);
        }

        const lineBreak = document.createElement("br");
        shareGrid.appendChild(lineBreak);
    }
}

function createShareText() {
    const won = message.textContent.includes("Congratulations");
    const attempts = won ? currentRow + 1 : "X";

    const heading = gameMode === "daily"
        ? `Wordle #${getDayIndex() + 1}`
        : "Wordle Practice";

    let result = `${heading} ${attempts}/${ROWS}\n\n`;

    const completedRows = won ? currentRow + 1 : ROWS;

    for (let row = 0; row < completedRows; row++) {
        for (let col = 0; col < COLS; col++) {
            const tile = document.getElementById(`tile-${row}-${col}`);

            if (tile.classList.contains("correct")) {
                result += "🟩";
            } else if (tile.classList.contains("present")) {
                result += "🟨";
            } else {
                result += "⬛";
            }
        }

        result += "\n";
    }

    return result;
}

document.getElementById("share-button").addEventListener("click", async () => {
    const shareText = createShareText();
    const shareMessage = document.getElementById("share-message");

    try {
        await navigator.clipboard.writeText(shareText);
        shareMessage.textContent = "Result copied! You can share it now.";
    } catch (error) {
        const textArea = document.createElement("textarea");
        textArea.value = shareText;
        document.body.appendChild(textArea);
        textArea.select();

        const copied = document.execCommand("copy");
        textArea.remove();

        shareMessage.textContent = copied
            ? "Result copied! You can share it now."
            : "Could not copy the result. Please try again.";
    }
});
