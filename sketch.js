let worldScene; // 宣告全域場景物件變數
let camYaw = Math.PI / 4; // 水平方位角（45 度）
let camPitch = Math.PI / 4; // 俯仰角（45 度）
let viewSize = 760; // 攝影機視距縮放值
let isDragging = false; // 左鍵按壓旗標
let lastMouseX = 0; // 前次滑鼠 X
let lastMouseY = 0; // 前次滑鼠 Y
let currentFovRad = Math.PI / 3; // 目前透視視角（弧度）

const pressedKeys = {
  up: false,
  down: false,
  left: false,
  right: false
};

function setup() {
  createCanvas(windowWidth, windowHeight, WEBGL); // 建立 3D WEBGL 畫布
  angleMode(RADIANS); // 統一使用弧度
  noStroke(); // 取消預設邊線
  worldScene = new WorldScene(); // 建立場景實例
  window.worldScene = worldScene; // 掛載到 window 供 HTML 介面呼叫

  if (window.pendingPlayerConfig) {
    worldScene.startGame(window.pendingPlayerConfig);
  }
}

function draw() {
  background(214, 236, 248); // 天空背景色
  let fovDeg = map(mouseY, 0, height, 50, 20, true); // 滑鼠上下控制 FOV
  currentFovRad = radians(fovDeg);
  let aspect = width / height;
  let nearClip = 10;
  let farClip = 4000;
  perspective(currentFovRad, aspect, nearClip, farClip);

  let camX = viewSize * cos(camPitch) * sin(camYaw);
  let camY = -viewSize * sin(camPitch);
  let camZ = viewSize * cos(camPitch) * cos(camYaw);
  camera(camX, camY, camZ, 0, 0, 0, 0, 1, 0);

  if (worldScene) {
    worldScene.setMovementInput(pressedKeys, camYaw);
    worldScene.update(deltaTime / 1000);
    worldScene.display();
  }
}

function keyPressed() {
  if (
    keyCode === UP_ARROW ||
    keyCode === DOWN_ARROW ||
    keyCode === LEFT_ARROW ||
    keyCode === RIGHT_ARROW
  ) {
    if (keyCode === UP_ARROW) pressedKeys.up = true;
    if (keyCode === DOWN_ARROW) pressedKeys.down = true;
    if (keyCode === LEFT_ARROW) pressedKeys.left = true;
    if (keyCode === RIGHT_ARROW) pressedKeys.right = true;
    return false; // 防止方向鍵捲動瀏覽器畫面
  }
}

function keyReleased() {
  if (keyCode === UP_ARROW) pressedKeys.up = false;
  if (keyCode === DOWN_ARROW) pressedKeys.down = false;
  if (keyCode === LEFT_ARROW) pressedKeys.left = false;
  if (keyCode === RIGHT_ARROW) pressedKeys.right = false;
}

window.addEventListener("blur", () => {
  pressedKeys.up = false;
  pressedKeys.down = false;
  pressedKeys.left = false;
  pressedKeys.right = false;
});

function mousePressed() {
  if (worldScene && worldScene.isQuizOpen) return;
  if (mouseButton === LEFT) {
    isDragging = true;
    lastMouseX = mouseX;
    lastMouseY = mouseY;
  }
}

function mouseDragged() {
  if (worldScene && worldScene.isQuizOpen) return;
  if (isDragging && mouseButton === LEFT) {
    let dx = mouseX - lastMouseX;
    let dy = mouseY - lastMouseY;
    camYaw -= dx * 0.008;
    camPitch = constrain(camPitch + dy * 0.008, radians(15), radians(80));
    lastMouseX = mouseX;
    lastMouseY = mouseY;
  }
}

function mouseReleased() {
  if (mouseButton === LEFT) {
    isDragging = false;
  }
}

function mouseWheel(event) {
  if (worldScene && worldScene.isQuizOpen) return false;
  viewSize = constrain(viewSize + event.delta * 0.6, 260, 1500);
  return false;
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}