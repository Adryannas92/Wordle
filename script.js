
const ROWS = 6;
const COLS = 5;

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
