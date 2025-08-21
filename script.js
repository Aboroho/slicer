const HEIGHT = window.innerHeight;
const WIDTH = window.innerWidth;
const CORNER_RADIUS = 12;
const canvas = document.querySelector("canvas");
const rect = canvas.getBoundingClientRect();
canvas.height = HEIGHT;
canvas.width = WIDTH;
const ctx = canvas.getContext("2d");
const mouseDownCoord = { x: null, y: null };
const currentMouseCoord = { x: null, y: null };
let mouseDown = false;
let dragAncor = { x: null, y: null };

let tempRect = null;
let selectedRect = null;
let rects = [];
let dragging = false;

function getRandomColor() {
  const colors = ["#FF5733", "#33FF57", "#3357FF", "#F1C40F"]; 
  return colors[Math.floor(Math.random() * colors.length)]
}

class Rectangle {
  constructor(
    x,
    y,
    width,
    height,
    color,
    tl = CORNER_RADIUS,
    tr = CORNER_RADIUS,
    br = CORNER_RADIUS,
    bl = CORNER_RADIUS
  ) {
    Object.assign(this, {x, y, width, height, color, tl, tr, br, bl})
  }

  draw() {
    ctx.beginPath();
    ctx.roundRect(this.x, this.y, this.width, this.height, [
      this.tl,
      this.tr,
      this.br,
      this.bl,
    ]);
    ctx.globalAlpha = 0.8;
    ctx.strokeStyle = "black";
    ctx.fillStyle = this.color;
    ctx.fill();
    ctx.stroke();
    ctx.closePath();
    ctx.globalAlpha = 1
  }

  update(x, y) {
    this.x = x;
    this.y = y;
  }
}

function drawLine(a, b, c, d) {
  ctx.beginPath();
  ctx.moveTo(a, b);
  ctx.lineTo(c, d);
  ctx.strokeStyle = "blue";
  ctx.stroke();
  ctx.closePath();
}

const getRectStart = (startCoords, endCoords) => ({
  x: Math.min(startCoords.x, endCoords.x),
  y: Math.min(startCoords.y, endCoords.y),
});

const calculateDim = (startCoords, endCoords) => ({
  width: Math.abs(startCoords.x - endCoords.x),
  height: Math.abs(startCoords.y - endCoords.y),
});

const getDragOffset = (startCoords, endCoords) => ({
  x: endCoords.x - startCoords.x,
  y: endCoords.y - startCoords.y,
});


function getSelectedRect(rects, mouseDownCoord) {
  const { x: tX, y: tY } = mouseDownCoord;
  return rects.reduce((selectedRect, rect) => {
    const x = rect.x;
    const y = rect.y;

    if (x <= tX && x + rect.width >= tX && y <= tY && y + rect.height >= tY) {
      if (!selectedRect) return rect;
      return selectedRect.z > rect.z ? selectedRect : rect;
    }
    return selectedRect;
  }, null);
}

function handleDrawRect(mouseEndCoords) {
  if (!mouseDownCoord.x || !mouseDownCoord.y) return;

  const { x, y } = getRectStart(mouseDownCoord, currentMouseCoord);
  const { width, height } = calculateDim(mouseDownCoord, currentMouseCoord);

  tempRect = {
    x,
    y,
    width,
    height,
    color: tempRect && tempRect.color ? tempRect.color : getRandomColor(),
  };

  ctx.beginPath();
  ctx.roundRect(x, y, width, height, CORNER_RADIUS);
  ctx.stroke();
  ctx.globalAlpha = .8;
  ctx.fillStyle = tempRect.color;
  ctx.fill();
  ctx.closePath();
  ctx.globalAlpha = 1;
}

function handleDrag(rect) {
  const { x, y } = getDragOffset(dragAncor, currentMouseCoord);
  dragAncor = { ...currentMouseCoord };
  if (x > 0 || y > 0) dragging = true;
  rect.update(rect.x + x, rect.y + y);
}

function handleHorizontalCut(y) {
  const newRects = [];

  rects.forEach((rect) => {
    if (y >= rect.y && y <= rect.y + rect.height) {
      const topHeight = y - rect.y;
      // top rectangle
      newRects.push(
        new Rectangle(
          rect.x,
          rect.y,
          rect.width,
          topHeight,
          rect.color,
          rect.tl,
          rect.tr,
          0,
          0
        )
      );

      // bottom rectangle
      newRects.push(
        new Rectangle(
          rect.x,
          y,
          rect.width,
          rect.height - topHeight,
          rect.color,
          0,
          0,
          rect.br,
          rect.bl
        )
      );
    } else {
      newRects.push(rect);
    }
  });
  rects = newRects;
}

function handleVerticleCut(x) {
  const newRects = [];

  rects.forEach((rect) => {
    if (x >= rect.x && x <= rect.x + rect.width) {
      const leftWidth = x - rect.x;
      // left rectangle
      newRects.push(
        new Rectangle(
          rect.x,
          rect.y,
          leftWidth,
          rect.height,
          rect.color,
          rect.tl,
          0,
          0,
          rect.bl
        )
      );

      // right rectangle
      newRects.push(
        new Rectangle(
          x,
          rect.y,
          rect.width - leftWidth,
          rect.height,
          rect.color,
          0,
          rect.tr,
          rect.br,
          0
        )
      );
    } else {
      newRects.push(rect);
    }
  });
  rects = newRects;
}

function animate() {
  ctx.clearRect(0, 0, WIDTH, HEIGHT);
  const { x: currentX, y: currentY } = currentMouseCoord;

  rects.forEach((rect) => {
    rect.draw();
  });

  if (selectedRect) {
    handleDrag(selectedRect);
    canvas.style.cursor = "grab";
  } else {
    handleDrawRect({ currentX, currentY });
    canvas.style.cursor = "crosshair";
  }

  // verticle line
  drawLine(currentX, 0, currentX, HEIGHT);
  // horizontal line
  drawLine(0, currentY, WIDTH, currentY);

  requestAnimationFrame(animate);
}

canvas.addEventListener("mousemove", (e) => {
  const x = e.clientX - rect.left;
  const y = e.clientY - rect.top;

  currentMouseCoord.x = x;
  currentMouseCoord.y = y;

  if (mouseDown) dragging = true;
});

canvas.addEventListener("mousedown", (e) => {
  const x = e.clientX - rect.left;
  const y = e.clientY - rect.top;

  mouseDownCoord.x = x;
  mouseDownCoord.y = y;
  dragAncor = mouseDownCoord;
  mouseDown = true;

  selectedRect = getSelectedRect(rects, mouseDownCoord);
});

window.addEventListener("mouseup", (e) => {
  mouseDownCoord.x = null;
  mouseDownCoord.y = null;
  const clickedX = e.clientX - rect.left;
  const clickedY = e.clientY - rect.top;

  const { x, y, width, height, color } = tempRect || {};

  if (!selectedRect && width * height >= 4)
    rects.push(new Rectangle(x, y, width, height, color));

  if (!dragging) {
    handleHorizontalCut(clickedY);
    handleVerticleCut(clickedX);
  }
  mouseDown = false;
  selectedRect = null;
  tempRect = null;
  dragging = false;
});

window.addEventListener('resize',()=>{
    canvas.height = window.innerHeight;
    canvas.width = window.innerWidth;
})

animate();
