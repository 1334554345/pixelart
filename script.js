const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");

const onionCanvas = document.getElementById("onionCanvas");
const onionCtx = onionCanvas.getContext("2d");

const gridOverlay = document.getElementById("gridOverlay");
const toggleGridCheckbox = document.getElementById("toggleGrid");

const colorInput = document.getElementById("color");
const sizeSelect = document.getElementById("size");
const brushSizeSelect = document.getElementById("brushSize");

let gridSize = Number(sizeSelect.value);
let brushSize = Number(brushSizeSelect.value);
let color = colorInput.value;

let tool = "pencil";
let drawing = false;

// Guarda o último pixel desenhado
let lastX = null;
let lastY = null;

// Histórico
let history = [];

// -------------------------
// ESTADO DA ANIMAÇÃO
// -------------------------
let frames = [];
let currentFrameIndex = 0;
let isPlaying = false;
let playInterval = null;
const MAX_FRAMES = 60;

// Elementos HTML de Animação
const timelineEl = document.getElementById("timeline");
const frameInfoEl = document.getElementById("frameInfo");
const fpsInput = document.getElementById("fps");
const loopCheckbox = document.getElementById("loop");
const onionSkinCheckbox = document.getElementById("onionSkin");

// -------------------------
// CRIAR CANVAS & INICIALIZAR
// -------------------------

function createCanvas() {
    gridSize = Number(sizeSelect.value);

    canvas.width = gridSize;
    canvas.height = gridSize;

    onionCanvas.width = gridSize;
    onionCanvas.height = gridSize;

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, gridSize, gridSize);

    // Reinicia a estrutura de frames ao mudar tamanho
    frames = [canvas.toDataURL()];
    currentFrameIndex = 0;
    renderTimeline();
    updateOnionSkin();
    updateGrid();
    saveHistory();
}

createCanvas();

// -------------------------
// ATUALIZAR GRADE
// -------------------------

function updateGrid() {
    if (toggleGridCheckbox.checked) {
        gridOverlay.style.display = "block";
        gridOverlay.style.backgroundSize = `${100 / gridSize}% ${100 / gridSize}%`;
    } else {
        gridOverlay.style.display = "none";
    }
}

toggleGridCheckbox.addEventListener("change", updateGrid);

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
// CONFIGURAÇÕES DE FERRAMENTA
// -------------------------

colorInput.addEventListener("input", () => {
    color = colorInput.value;
});

brushSizeSelect.addEventListener("change", () => {
    brushSize = Number(brushSizeSelect.value);
});

document.getElementById("pencil").onclick = () => { tool = "pencil"; };
document.getElementById("eraser").onclick = () => { tool = "eraser"; };
document.getElementById("eyedropper").onclick = () => { tool = "eyedropper"; };

// -------------------------
// PEGAR POSIÇÃO DO MOUSE
// -------------------------

function getMousePosition(event) {
    const rect = canvas.getBoundingClientRect();

    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;

    const x = Math.floor((event.clientX - rect.left) * scaleX);
    const y = Math.floor((event.clientY - rect.top) * scaleY);

    return { x, y };
}

// -------------------------
// DESENHAR PIXEL COM SUPORTE A TAMANHOS
// -------------------------

function paintPixel(x, y) {
    if (x < 0 || y < 0 || x >= gridSize || y >= gridSize) return;

    if (tool === "eyedropper") {
        const pixel = ctx.getImageData(x, y, 1, 1).data;
        const hex = "#" + [pixel[0], pixel[1], pixel[2]]
            .map(v => v.toString(16).padStart(2, "0"))
            .join("");

        colorInput.value = hex;
        color = hex;
        tool = "pencil";
        return;
    }

    ctx.fillStyle = (tool === "eraser") ? "#ffffff" : color;

    // Calcula o deslocamento para centralizar a área do pincel
    const offset = Math.floor(brushSize / 2);
    const startX = x - offset;
    const startY = y - offset;

    for (let bx = 0; bx < brushSize; bx++) {
        for (let by = 0; by < brushSize; by++) {
            const px = startX + bx;
            const py = startY + by;
            if (px >= 0 && py >= 0 && px < gridSize && py < gridSize) {
                ctx.fillRect(px, py, 1, 1);
            }
        }
    }
}

// -------------------------
// DESENHAR LINHA
// -------------------------

function drawLine(x0, y0, x1, y1) {
    const dx = Math.abs(x1 - x0);
    const dy = Math.abs(y1 - y0);

    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;

    let err = dx - dy;

    while (true) {
        paintPixel(x0, y0);
        if (x0 === x1 && y0 === y1) break;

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
// EVENTOS DO MOUSE
// -------------------------

canvas.addEventListener("mousedown", event => {
    if (isPlaying) return;
    drawing = true;
    const { x, y } = getMousePosition(event);
    lastX = x;
    lastY = y;
    paintPixel(x, y);
});

canvas.addEventListener("mousemove", event => {
    if (!drawing || isPlaying) return;
    const { x, y } = getMousePosition(event);
    if (x === lastX && y === lastY) return;

    drawLine(lastX, lastY, x, y);
    lastX = x;
    lastY = y;
});

window.addEventListener("mouseup", () => {
    if (drawing) {
        drawing = false;
        lastX = null;
        lastY = null;
        saveHistory();
        syncCurrentFrameFromCanvas();
    }
});

// -------------------------
// GERENCIAMENTO DA ANIMAÇÃO
// -------------------------

function syncCurrentFrameFromCanvas() {
    frames[currentFrameIndex] = canvas.toDataURL();
    renderTimeline();
}

function loadFrameToCanvas(index) {
    currentFrameIndex = index;
    const img = new Image();
    img.onload = () => {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0);
        renderTimeline();
        updateOnionSkin();
    };
    img.src = frames[currentFrameIndex];
}

function updateOnionSkin() {
    onionCtx.clearRect(0, 0, onionCanvas.width, onionCanvas.height);

    if (onionSkinCheckbox.checked && currentFrameIndex > 0 && !isPlaying) {
        const img = new Image();
        img.onload = () => {
            onionCtx.clearRect(0, 0, onionCanvas.width, onionCanvas.height);
            onionCtx.drawImage(img, 0, 0);
        };
        img.src = frames[currentFrameIndex - 1];
    }
}

onionSkinCheckbox.addEventListener("change", updateOnionSkin);

function renderTimeline() {
    timelineEl.innerHTML = "";

    frames.forEach((frameData, i) => {
        const frameDiv = document.createElement("div");
        frameDiv.className = `frame ${i === currentFrameIndex ? "active" : ""}`;
        frameDiv.onclick = () => {
            if (!isPlaying) loadFrameToCanvas(i);
        };

        const img = document.createElement("img");
        img.src = frameData;

        const numDiv = document.createElement("div");
        numDiv.className = "frame-number";
        numDiv.innerText = i + 1;

        frameDiv.appendChild(img);
        frameDiv.appendChild(numDiv);
        timelineEl.appendChild(frameDiv);
    });

    frameInfoEl.innerText = `Frame ${currentFrameIndex + 1} / ${frames.length}`;
}

// -------------------------
// BOTÕES DE ANIMAÇÃO
// -------------------------

document.getElementById("addFrame").onclick = () => {
    if (frames.length >= MAX_FRAMES) {
        alert("Limite máximo de 60 frames atingido!");
        return;
    }

    const tempCanvas = document.createElement("canvas");
    tempCanvas.width = gridSize;
    tempCanvas.height = gridSize;
    const tempCtx = tempCanvas.getContext("2d");
    tempCtx.fillStyle = "#ffffff";
    tempCtx.fillRect(0, 0, gridSize, gridSize);

    frames.splice(currentFrameIndex + 1, 0, tempCanvas.toDataURL());
    loadFrameToCanvas(currentFrameIndex + 1);
};

document.getElementById("duplicateFrame").onclick = () => {
    if (frames.length >= MAX_FRAMES) {
        alert("Limite máximo de 60 frames atingido!");
        return;
    }

    frames.splice(currentFrameIndex + 1, 0, frames[currentFrameIndex]);
    loadFrameToCanvas(currentFrameIndex + 1);
};

document.getElementById("deleteFrame").onclick = () => {
    if (frames.length <= 1) {
        alert("A animação precisa de pelo menos 1 frame!");
        return;
    }

    frames.splice(currentFrameIndex, 1);
    const newIndex = Math.min(currentFrameIndex, frames.length - 1);
    loadFrameToCanvas(newIndex);
};

document.getElementById("previousFrame").onclick = () => {
    if (currentFrameIndex > 0) {
        loadFrameToCanvas(currentFrameIndex - 1);
    }
};

document.getElementById("nextFrame").onclick = () => {
    if (currentFrameIndex < frames.length - 1) {
        loadFrameToCanvas(currentFrameIndex + 1);
    }
};

// -------------------------
// PLAY / STOP
// -------------------------

document.getElementById("play").onclick = () => {
    if (isPlaying || frames.length < 2) return;

    isPlaying = true;
    updateOnionSkin();
    const fps = parseInt(fpsInput.value) || 12;
    const interval = 1000 / fps;

    playInterval = setInterval(() => {
        if (currentFrameIndex >= frames.length - 1) {
            if (loopCheckbox.checked) {
                currentFrameIndex = 0;
            } else {
                stopAnimation();
                return;
            }
        } else {
            currentFrameIndex++;
        }
        
        const img = new Image();
        img.onload = () => {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            ctx.drawImage(img, 0, 0);
            renderTimeline();
        };
        img.src = frames[currentFrameIndex];
    }, interval);
};

function stopAnimation() {
    if (playInterval) {
        clearInterval(playInterval);
        playInterval = null;
    }
    isPlaying = false;
    updateOnionSkin();
}

document.getElementById("stop").onclick = stopAnimation;

// -------------------------
// EXPORTAR GIF
// -------------------------

document.getElementById("downloadGif").onclick = () => {
    if (frames.length < 2) {
        alert("São necessários pelo menos 2 frames para exportar um GIF!");
        return;
    }

    const btn = document.getElementById("downloadGif");
    const origText = btn.innerText;
    btn.innerText = "⏳ Gerando GIF...";
    btn.disabled = true;

    const fps = parseInt(fpsInput.value) || 12;

    gifshot.createGIF({
        images: frames,
        gifWidth: canvas.width,
        gifHeight: canvas.height,
        interval: 1 / fps,
        numFrames: frames.length,
        sampleInterval: 10
    }, function (obj) {
        if (!obj.error) {
            const link = document.createElement("a");
            link.download = "pixel-art-animada.gif";
            link.href = obj.image;
            link.click();
        } else {
            alert("Erro ao gerar o GIF.");
        }
        btn.innerText = origText;
        btn.disabled = false;
    });
};

// -------------------------
// OUTRAS OPÇÕES
// -------------------------

document.getElementById("clear").onclick = () => {
    if (!confirm("Deseja apagar o frame atual?")) return;

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    saveHistory();
    syncCurrentFrameFromCanvas();
};

sizeSelect.addEventListener("change", () => {
    createCanvas();
});

document.getElementById("download").onclick = () => {
    const link = document.createElement("a");
    link.download = "minha-pixel-art.png";
    link.href = canvas.toDataURL("image/png");
    link.click();
};