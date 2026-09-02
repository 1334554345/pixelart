const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");

const colorInput = document.getElementById("color");
const sizeSelect = document.getElementById("size");

let gridSize = Number(sizeSelect.value);
let color = colorInput.value;

let tool = "pencil";
let drawing = false;

// Guarda o último pixel desenhado
let lastX = null;
let lastY = null;

// Histórico
let history = [];


// -------------------------
// CRIAR CANVAS
// -------------------------

function createCanvas() {

    gridSize = Number(sizeSelect.value);

    canvas.width = gridSize;
    canvas.height = gridSize;

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, gridSize, gridSize);

    saveHistory();
}

createCanvas();


// -------------------------
// HISTÓRICO
// -------------------------

function saveHistory() {

    if (history.length > 30) {
        history.shift();
    }

    history.push(
        ctx.getImageData(
            0,
            0,
            canvas.width,
            canvas.height
        )
    );
}


// -------------------------
// COR
// -------------------------

colorInput.addEventListener("input", () => {
    color = colorInput.value;
});


// -------------------------
// FERRAMENTAS
// -------------------------

document.getElementById("pencil").onclick = () => {
    tool = "pencil";
};

document.getElementById("eraser").onclick = () => {
    tool = "eraser";
};

document.getElementById("eyedropper").onclick = () => {
    tool = "eyedropper";
};


// -------------------------
// PEGAR POSIÇÃO DO MOUSE
// -------------------------

function getMousePosition(event) {

    const rect = canvas.getBoundingClientRect();

    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;

    const x = Math.floor(
        (event.clientX - rect.left) * scaleX
    );

    const y = Math.floor(
        (event.clientY - rect.top) * scaleY
    );

    return { x, y };
}


// -------------------------
// DESENHAR PIXEL
// -------------------------

function paintPixel(x, y) {

    if (
        x < 0 ||
        y < 0 ||
        x >= gridSize ||
        y >= gridSize
    ) {
        return;
    }

    // Conta-gotas
    if (tool === "eyedropper") {

        const pixel = ctx.getImageData(x, y, 1, 1).data;

        const hex =
            "#" +
            [pixel[0], pixel[1], pixel[2]]
                .map(v =>
                    v.toString(16).padStart(2, "0")
                )
                .join("");

        colorInput.value = hex;
        color = hex;

        tool = "pencil";

        return;
    }

    // Borracha
    if (tool === "eraser") {
        ctx.fillStyle = "#ffffff";
    } else {
        ctx.fillStyle = color;
    }

    ctx.fillRect(x, y, 1, 1);
}


// -------------------------
// DESENHAR LINHA SEM BURACOS
// -------------------------

function drawLine(x0, y0, x1, y1) {

    const dx = Math.abs(x1 - x0);
    const dy = Math.abs(y1 - y0);

    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;

    let err = dx - dy;

    while (true) {

        paintPixel(x0, y0);

        if (x0 === x1 && y0 === y1) {
            break;
        }

        const e2 = 2 * err;

        if (e2 > -dy) {
            err -= dy;
            x0 += sx;
        }

        if (e2 < dx) {
            err += dx;
            y0 += sy;
        }
    }
}


// -------------------------
// MOUSE DOWN
// -------------------------

canvas.addEventListener("mousedown", event => {

    drawing = true;

    const { x, y } = getMousePosition(event);

    lastX = x;
    lastY = y;

    paintPixel(x, y);
});


// -------------------------
// MOUSE MOVE
// -------------------------

canvas.addEventListener("mousemove", event => {

    if (!drawing) return;

    const { x, y } = getMousePosition(event);

    // Só desenha se realmente mudou de posição
    if (x === lastX && y === lastY) {
        return;
    }

    // Desenha todos os pixels entre a posição anterior
    // e a posição atual
    drawLine(lastX, lastY, x, y);

    lastX = x;
    lastY = y;
});


// -------------------------
// MOUSE UP
// -------------------------

window.addEventListener("mouseup", () => {

    if (drawing) {

        drawing = false;

        lastX = null;
        lastY = null;

        saveHistory();
    }
});


// -------------------------
// LIMPAR
// -------------------------

document.getElementById("clear").onclick = () => {

    if (!confirm("Deseja apagar toda a Pixel Art?")) {
        return;
    }

    ctx.fillStyle = "#ffffff";

    ctx.fillRect(
        0,
        0,
        canvas.width,
        canvas.height
    );

    saveHistory();
};


// -------------------------
// ALTERAR TAMANHO
// -------------------------

sizeSelect.addEventListener("change", () => {

    createCanvas();

});


// -------------------------
// DOWNLOAD
// -------------------------

document.getElementById("download").onclick = () => {

    const link = document.createElement("a");

    link.download = "minha-pixel-art.png";

    link.href = canvas.toDataURL("image/png");

    link.click();
};