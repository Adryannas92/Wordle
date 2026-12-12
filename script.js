
const ROWS = 6;
const COLS = 5;

const START_DATE = Date.UTC(2026, 11, 11);
);
const MS_PER_DAY = 24 * 60 * 60 * 1000;

function getDayIndex() {
    const now = new Date();

    const today = Date.UTC(
        now.getUTCFullYear(),
        now.getUTCMonth(),
        now.getUTCDate()
    );

    return Math.max(
        0,
        Math.floor((today - START_DATE) / MS_PER_DAY)
    );
}

function getDailyWord() {
    const index = getDayIndex() % ANSWER_WORDS.length;

    return ANSWER_WORDS[index];
}

let targetWord = getDailyWord();
let gameMode = "daily";

let gameOver = false;

const board = document.getElementById("board");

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

const keyboard = document.getElementById("keyboard");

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
            button.textContent = key === "BACKSPACE" ? "âŚ«" : key;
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
let currentRow = 0;
let currentCol = 0;

const message = document.getElementById("message");
function addLetter(letter) {
    if (currentCol < COLS) {
        const tile = document.getElementById(
            `tile-${currentRow}-${currentCol}`
        );

        tile.textContent = letter;
        tile.classList.add("filled");

        currentCol++;
        message.textContent = "";
    }
}
function deleteLetter() {
    if (currentCol > 0) {
        currentCol--;

        const tile = document.getElementById(
            `tile-${currentRow}-${currentCol}`
        );

        tile.textContent = "";
        tile.classList.remove("filled");

        message.textContent = "";
    }
}

function submitGuess() {
    if (gameOver) {
        return;
    }

    if (currentCol !== COLS) {
        message.textContent = "Not enough letters!";
        return;
    }

    let guess = "";

    for (let col = 0; col < COLS; col++) {
        const tile = document.getElementById(
            `tile-${currentRow}-${col}`
        );

        guess += tile.textContent;
    }
if (!VALID_WORDS.has(guess)) {
    message.textContent = "Not in word list!";
    return;
}
    const result = evaluateGuess(guess);

updateKeyboard(guess, result);

    for (let col = 0; col < COLS; col++) {
        const tile = document.getElementById(
            `tile-${currentRow}-${col}`
        );

        tile.classList.add(result[col]);
    }

    if (guess === targetWord) {
        message.textContent = "Congratulations! You won!";
        gameOver = true;
        return;
    }

    currentRow++;
    currentCol = 0;

    if (currentRow === ROWS) {
        message.textContent = `Game over! The word was ${targetWord}.`;
        gameOver = true;
    } else {
        message.textContent = "";
    }
}

function handleKey(key) {
    if (gameOver) {
        return;
    }

    if (key === "ENTER") {
        submitGuess();
    } else if (key === "BACKSPACE") {
        deleteLetter();
    } else if (/^[A-Z]$/.test(key)) {
        addLetter(key);
    }
}
document.addEventListener("keydown", event => {
    if (event.ctrlKey || event.altKey || event.metaKey) {
        return;
    }

    const key = event.key.toUpperCase();

    if (key === "ENTER" ||
        key === "BACKSPACE" ||
        /^[A-Z]$/.test(key)) {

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

    // First pass: correct letters
    for (let i = 0; i < COLS; i++) {
        if (guess[i] === targetWord[i]) {
            result[i] = "correct";
            remaining[i] = null;
        }
    }

    // Second pass: misplaced letters
    for (let i = 0; i < COLS; i++) {
        if (result[i] === "correct") {
            continue;
        }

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

        const button = keyboard.querySelector(
            `[data-key="${letter}"]`
        );

        if (!button) {
            continue;
        }

        const oldStatus = button.dataset.status;

        const oldPriority = colorPriority[oldStatus] || 0;
        const newPriority = colorPriority[newStatus];

        if (newPriority > oldPriority) {
            button.classList.remove(
                "absent", "present", "correct"
            );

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

        tile.classList.remove(
            "filled",
            "correct",
            "present",
            "absent"
        );
    });

    document.querySelectorAll(".key").forEach(button => {
        button.classList.remove(
            "correct",
            "present",
            "absent"
        );

        delete button.dataset.status;
    });
}

const dailyButton = document.getElementById("daily-mode");
const practiceButton = document.getElementById("practice-mode");
const puzzleNumber = document.getElementById("puzzle-number");

function updateModeDisplay() {
    dailyButton.classList.toggle(
        "active", gameMode === "daily"
    );

    practiceButton.classList.toggle(
        "active", gameMode === "practice"
    );

    if (gameMode === "daily") {
        puzzleNumber.textContent =
            `Daily Wordle #${getDayIndex() + 1}`;
    } else {
        puzzleNumber.textContent = "Practice Mode";
    }
}

dailyButton.addEventListener("click", () => {
    if (gameMode === "daily") {
        return;
    }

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

updateModeDisplay();


