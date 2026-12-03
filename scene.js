class WorldScene { // 定義主場景類別，整合夢幻島嶼、橋樑、佈置、5 個數學集章點、NPC 與鍵盤操控玩家
  constructor() {
    this.time = 0;
    this.waterY = 6;
    this.gameStarted = false;
    this.isQuizOpen = false;
    this.playerRadius = 11;
    this.moveInput = { up: false, down: false, left: false, right: false };
    this.moveCamYaw = Math.PI / 4;
    this.stripeTex = this.createMacaronStripeTexture();
    this.softShadowTex = this.createSoftShadowTexture();
    this.bluePatternBgTex = this.createBluePatternBackgroundTexture();
    this.faceTextures = {
      smileW: this.createCinnamorollFaceTexture("smileW"),
      happyOpen: this.createCinnamorollFaceTexture("happyOpen"),
      blissArc: this.createCinnamorollFaceTexture("blissArc")
    };
    this.platforms = [
      { id: 0, x: -230, y: -14, z: 70, size: 190, height: 28, bobPhase: 0.0 },
      { id: 1, x: 20, y: -14, z: -130, size: 210, height: 28, bobPhase: 1.8 },
      { id: 2, x: 230, y: -14, z: 95, size: 185, height: 28, bobPhase: 3.6 }
    ];
    this.bridges = [
      { fromIdx: 0, toIdx: 1, width: 46, railHeight: 16 },
      { fromIdx: 1, toIdx: 2, width: 46, railHeight: 16 },
      { fromIdx: 0, toIdx: 2, width: 42, railHeight: 16 }
    ];
    this.trees = [];
    this.benches = [];
    this.lamps = [];
    this.desserts = [];
    this.houses = [];
    this.flowersAndGrass = [];
    this.skyClouds = [];
    this.populateProps();
    this.stampPoints = this.createStampPoints();
    this.islandWaypoints = this.buildIslandWaypoints();
    this.actors = this.createActors();
    this.player = null;
    this.playerNameTex = null;
    window.worldScene = this;
  }

  setMovementInput(keysObj, camYaw) {
    if (!keysObj) return;
    this.moveInput.up = Boolean(keysObj.up);
    this.moveInput.down = Boolean(keysObj.down);
    this.moveInput.left = Boolean(keysObj.left);
    this.moveInput.right = Boolean(keysObj.right);
    if (typeof camYaw === "number") {
      this.moveCamYaw = camYaw;
    }
  }

  // 建立 5 個分布於三座島嶼上的數學選擇題集章點
  createStampPoints() {
    return [
      {
        id: 0,
        x: -245,
        z: 105,
        platformIdx: 0,
        radius: 15,
        solved: false,
        cooldown: 0,
        question: "大耳狗買了 3 盒肉桂捲，每盒有 8 個，吃掉 5 個後還剩幾個？",
        options: ["18 個", "19 個", "21 個", "24 個"],
        answerIndex: 1
      },
      {
        id: 1,
        x: -175,
        z: 75,
        platformIdx: 0,
        radius: 15,
        solved: false,
        cooldown: 0,
        question: "計算算式：36 ÷ 4 + 7 × 2 ＝ ？",
        options: ["23", "32", "18", "25"],
        answerIndex: 0
      },
      {
        id: 2,
        x: -25,
        z: -65,
        platformIdx: 1,
        radius: 15,
        solved: false,
        cooldown: 0,
        question: "一個正方形花園的邊長是 9 公尺，它的周長是多少公尺？",
        options: ["18 公尺", "27 公尺", "36 公尺", "81 公尺"],
        answerIndex: 2
      },
      {
        id: 3,
        x: 72,
        z: -68,
        platformIdx: 1,
        radius: 15,
        solved: false,
        cooldown: 0,
        question: "馬卡龍 1 顆 25 元，買 6 顆付 200 元，應找回多少元？",
        options: ["40 元", "50 元", "60 元", "75 元"],
        answerIndex: 1
      },
      {
        id: 4,
        x: 215,
        z: 65,
        platformIdx: 2,
        radius: 15,
        solved: false,
        cooldown: 0,
        question: "下午 2 時 40 分開始散步，走了 45 分鐘後是幾時幾分？",
        options: ["3 時 15 分", "3 時 20 分", "3 時 25 分", "3 時 35 分"],
        answerIndex: 2
      }
    ];
  }

  markStampSolved(stampId) {
    let st = this.stampPoints.find((s) => s.id === stampId);
    if (st) {
      st.solved = true;
    }
    this.isQuizOpen = false;
    if (typeof window.updateStampProgressUI === "function") {
      window.updateStampProgressUI(this.stampPoints);
    }
  }

  snoozeStamp(stampId) {
    let st = this.stampPoints.find((s) => s.id === stampId);
    if (st) {
      st.cooldown = 2.0;
    }
    this.isQuizOpen = false;
  }

  startGame(config = {}) {
    let cleanName = (config.nickname || "大耳狗旅人").trim().slice(0, 12) || "大耳狗旅人";
    let coat = Array.isArray(config.coat) ? config.coat : [252, 250, 246];
    let accColor = Array.isArray(config.accColor) ? config.accColor : [246, 152, 182];
    let accType = config.accType || "pinkBow";

    let safeStart = this.findNearestCollisionFreePoint(-240, 50, 0) || { x: -240, z: 50 };
    this.player = {
      type: "player",
      nickname: cleanName,
      x: safeStart.x,
      z: safeStart.z,
      platformIdx: 0,
      yaw: 0.4,
      speed: 72,
      phase: 0,
      moving: false,
      coat: coat,
      expr: "happyOpen",
      accessory: accType,
      accColor: accColor
    };
    this.playerNameTex = this.createNicknameTexture(cleanName);
    this.gameStarted = true;
    this.isQuizOpen = false;

    if (typeof window.updateStampProgressUI === "function") {
      window.updateStampProgressUI(this.stampPoints);
    }
  }

  createNicknameTexture(nickname) {
    let pg = createGraphics(256, 64);
    pg.clear();
    pg.fill(255, 252, 248, 242);
    pg.stroke(120, 158, 198);
    pg.strokeWeight(3);
    pg.rect(18, 10, 220, 44, 18);
    pg.noStroke();
    pg.fill(68, 76, 98);
    pg.textAlign(CENTER, CENTER);
    pg.textSize(22);
    pg.text(nickname, 128, 33);
    return pg;
  }

  getObstacles() {
    let obs = [];
    for (let tr of this.trees) {
      obs.push({ x: tr.x, z: tr.z, r: 13 * tr.scale });
    }
    for (let hs of this.houses) {
      obs.push({ x: hs.x, z: hs.z, r: 14.5 * hs.scale });
    }
    for (let bn of this.benches) {
      obs.push({ x: bn.x, z: bn.z, r: 12 });
    }
    for (let lm of this.lamps) {
      obs.push({ x: lm.x, z: lm.z, r: 7.5 });
    }
    for (let ds of this.desserts) {
      obs.push({ x: ds.x, z: ds.z, r: 9.5 });
    }
    for (let ac of this.actors) {
      if (ac.type === "fly") continue;
      let ax = ac.type === "play" && ac.currX !== undefined ? ac.currX : ac.x;
      let az = ac.type === "play" && ac.currZ !== undefined ? ac.currZ : ac.z;
      obs.push({ x: ax, z: az, r: 11 });
    }
    return obs;
  }

  isBlockedByObstacle(x, z, padRadius) {
    let obs = this.getObstacles();
    for (let o of obs) {
      if (dist(x, z, o.x, o.z) < o.r + padRadius) {
        return true;
      }
    }
    return false;
  }

  isPointOnIslandOrBridge(x, z) {
    for (let b of this.bridges) {
      let pA = this.platforms[b.fromIdx];
      let pB = this.platforms[b.toIdx];
      let midX = (pA.x + pB.x) * 0.5;
      let midZ = (pA.z + pB.z) * 0.5;
      let dx = pB.x - pA.x;
      let dz = pB.z - pA.z;
      let len = sqrt(dx * dx + dz * dz);
      let spanLen = max(1, len - 70);
      let ux = dx / len;
      let uz = dz / len;
      let relX = x - midX;
      let relZ = z - midZ;
      let along = abs(relX * ux + relZ * uz);
      let perp = abs(-relX * uz + relZ * ux);
      if (along <= spanLen * 0.5 + 8 && perp <= b.width * 0.5 - 2) {
        return { walkable: true, islandIdx: null };
      }
    }

    for (let i = 0; i < this.platforms.length; i++) {
      let p = this.platforms[i];
      let half = p.size * 0.5 - this.playerRadius * 0.75;
      if (abs(x - p.x) <= half && abs(z - p.z) <= half) {
        return { walkable: true, islandIdx: i };
      }
    }

    return { walkable: false, islandIdx: null };
  }

  findNearestCollisionFreePoint(x, z, islandIdx) {
    let check = this.isPointOnIslandOrBridge(x, z);
    if (check.walkable && !this.isBlockedByObstacle(x, z, this.playerRadius)) {
      return { x: x, z: z };
    }
    for (let rStep = 6; rStep <= 48; rStep += 6) {
      for (let k = 0; k < 16; k++) {
        let ang = (TWO_PI / 16) * k;
        let tx = x + cos(ang) * rStep;
        let tz = z + sin(ang) * rStep;
        let c = this.isPointOnIslandOrBridge(tx, tz);
        if (c.walkable && !this.isBlockedByObstacle(tx, tz, this.playerRadius)) {
          return { x: tx, z: tz };
        }
      }
    }
    return null;
  }

  checkStampPointTriggers(dt) {
    if (!this.gameStarted || !this.player) return;
    for (let st of this.stampPoints) {
      if (st.cooldown > 0) {
        st.cooldown = max(0, st.cooldown - dt);
      }
      if (st.solved || st.cooldown > 0 || this.isQuizOpen) continue;

      let d = dist(this.player.x, this.player.z, st.x, st.z);
      if (d <= st.radius + 5) {
        this.player.moving = false;
        this.moveInput.up = false;
        this.moveInput.down = false;
        this.moveInput.left = false;
        this.moveInput.right = false;
        this.isQuizOpen = true;
        if (typeof window.openStampQuizModal === "function") {
          window.openStampQuizModal(st);
        }
        break;
      }
    }
  }

  // 依據上下左右鍵與攝影機水平角度計算 XZ 移動向量
  getArrowMoveVector() {
    let forwardInput = (this.moveInput.up ? 1 : 0) - (this.moveInput.down ? 1 : 0);
    let rightInput = (this.moveInput.right ? 1 : 0) - (this.moveInput.left ? 1 : 0);
    if (forwardInput === 0 && rightInput === 0) {
      return null;
    }

    // 攝影機位於 (sin(yaw), cos(yaw)) 看向原點，畫面「上」對應 XZ 平面 (-sin(yaw), -cos(yaw))
    let fwdX = -sin(this.moveCamYaw);
    let fwdZ = -cos(this.moveCamYaw);
    // 畫面「右」對應 XZ 平面 (cos(yaw), -sin(yaw))
    let rightX = cos(this.moveCamYaw);
    let rightZ = -sin(this.moveCamYaw);

    let vx = fwdX * forwardInput + rightX * rightInput;
    let vz = fwdZ * forwardInput + rightZ * rightInput;
    let len = sqrt(vx * vx + vz * vz);
    if (len < 0.0001) return null;
    return { x: vx / len, z: vz / len };
  }

  updatePlayer(dt) {
    if (!this.gameStarted || !this.player) return;
    let loc = this.isPointOnIslandOrBridge(this.player.x, this.player.z);
    if (loc.walkable && loc.islandIdx !== null) {
      this.player.platformIdx = loc.islandIdx;
    }

    this.checkStampPointTriggers(dt);

    if (this.isQuizOpen) {
      this.player.moving = false;
      return;
    }

    let dir = this.getArrowMoveVector();
    if (!dir) {
      this.player.moving = false;
      return;
    }

    this.player.moving = true;
    this.player.yaw = atan2(dir.x, dir.z);
    this.player.phase += dt * 9.5;

    let step = this.player.speed * dt;
    let tryX = this.player.x + dir.x * step;
    let tryZ = this.player.z + dir.z * step;

    let walkFull = this.isPointOnIslandOrBridge(tryX, tryZ);
    let obsFull = this.isBlockedByObstacle(tryX, tryZ, this.playerRadius);
    if (walkFull.walkable && !obsFull) {
      this.player.x = tryX;
      this.player.z = tryZ;
      if (walkFull.islandIdx !== null) {
        this.player.platformIdx = walkFull.islandIdx;
      }
      return;
    }

    // 分軸滑動，方便沿著島嶼邊緣、橋口或障礙物順暢移動
    let slideX = this.player.x + dir.x * step;
    let walkX = this.isPointOnIslandOrBridge(slideX, this.player.z);
    let obsX = this.isBlockedByObstacle(slideX, this.player.z, this.playerRadius);
    if (walkX.walkable && !obsX) {
      this.player.x = slideX;
      if (walkX.islandIdx !== null) this.player.platformIdx = walkX.islandIdx;
      return;
    }

    let slideZ = this.player.z + dir.z * step;
    let walkZ = this.isPointOnIslandOrBridge(this.player.x, slideZ);
    let obsZ = this.isBlockedByObstacle(this.player.x, slideZ, this.playerRadius);
    if (walkZ.walkable && !obsZ) {
      this.player.z = slideZ;
      if (walkZ.islandIdx !== null) this.player.platformIdx = walkZ.islandIdx;
    }
  }

  createBluePatternBackgroundTexture() {
    let pg = createGraphics(1024, 1024);
    pg.background(148, 198, 236);
    let items = [
      { x: 140, y: 150, s: 1.0, rot: -0.25, kind: "donut", c: [255, 196, 214] },
      { x: 340, y: 120, s: 0.95, rot: 0.2, kind: "lollipop", c: [255, 186, 208] },
      { x: 560, y: 160, s: 1.05, rot: -0.15, kind: "cupcake", c: [194, 232, 198] },
      { x: 780, y: 130, s: 1.0, rot: 0.3, kind: "starPop", c: [176, 212, 248] },
      { x: 910, y: 260, s: 0.95, rot: -0.2, kind: "cookie", c: [255, 244, 224] },
      { x: 120, y: 420, s: 1.0, rot: 0.18, kind: "icecream", c: [182, 212, 248] },
      { x: 310, y: 360, s: 0.95, rot: -0.3, kind: "cookie", c: [255, 244, 224] },
      { x: 520, y: 430, s: 1.0, rot: 0.22, kind: "donut", c: [194, 232, 198] },
      { x: 740, y: 390, s: 0.95, rot: -0.18, kind: "heart", c: [255, 192, 212] },
      { x: 900, y: 540, s: 1.0, rot: 0.25, kind: "lollipop", c: [255, 186, 208] },
      { x: 170, y: 690, s: 1.0, rot: -0.22, kind: "cupcake", c: [255, 196, 214] },
      { x: 390, y: 640, s: 1.0, rot: 0.15, kind: "starPop", c: [176, 212, 248] },
      { x: 610, y: 710, s: 0.95, rot: -0.25, kind: "icecream", c: [255, 196, 214] },
      { x: 820, y: 690, s: 1.0, rot: 0.2, kind: "donut", c: [255, 196, 214] },
      { x: 240, y: 890, s: 0.95, rot: 0.2, kind: "heart", c: [182, 212, 248] },
      { x: 480, y: 880, s: 1.0, rot: -0.15, kind: "cookie", c: [255, 244, 224] },
      { x: 710, y: 890, s: 0.95, rot: 0.25, kind: "lollipop", c: [255, 186, 208] }
    ];
    for (let it of items) {
      pg.push();
      pg.translate(it.x, it.y);
      pg.rotate(it.rot);
      pg.scale(it.s);
      pg.stroke(142, 118, 108, 175);
      pg.strokeWeight(3);
      if (it.kind === "donut") {
        pg.fill(it.c[0], it.c[1], it.c[2], 210);
        pg.ellipse(0, 0, 56, 44);
        pg.fill(148, 198, 236);
        pg.ellipse(0, 0, 18, 13);
      } else if (it.kind === "lollipop") {
        pg.fill(245, 242, 250, 215);
        pg.rect(-3, 14, 6, 28, 3);
        pg.fill(it.c[0], it.c[1], it.c[2], 215);
        pg.ellipse(0, 0, 40, 40);
        pg.noFill();
        pg.arc(0, 0, 18, 18, 0, PI + HALF_PI);
      } else if (it.kind === "starPop") {
        pg.fill(245, 242, 250, 215);
        pg.rect(-3, 14, 6, 26, 3);
        pg.fill(it.c[0], it.c[1], it.c[2], 215);
        pg.beginShape();
        for (let k = 0; k < 10; k++) {
          let r = k % 2 === 0 ? 24 : 11;
          let a = (PI / 5) * k - HALF_PI;
          pg.vertex(cos(a) * r, sin(a) * r);
        }
        pg.endShape(CLOSE);
      } else if (it.kind === "cupcake") {
        pg.fill(255, 245, 232, 215);
        pg.quad(-18, 2, 18, 2, 13, 24, -13, 24);
        pg.fill(it.c[0], it.c[1], it.c[2], 215);
        pg.ellipse(0, -4, 42, 24);
        pg.fill(248, 142, 170, 225);
        pg.ellipse(0, -19, 11, 11);
      } else if (it.kind === "icecream") {
        pg.fill(242, 214, 174, 215);
        pg.triangle(-18, 2, 18, 2, 0, 34);
        pg.fill(it.c[0], it.c[1], it.c[2], 215);
        pg.ellipse(0, -6, 36, 26);
        pg.ellipse(0, -20, 28, 20);
      } else if (it.kind === "cookie") {
        pg.fill(it.c[0], it.c[1], it.c[2], 215);
        pg.ellipse(0, 0, 44, 44);
        pg.fill(168, 136, 112, 200);
        pg.noStroke();
        pg.ellipse(-9, -6, 5, 5);
        pg.ellipse(8, -8, 5, 5);
        pg.ellipse(0, 8, 5, 5);
      } else if (it.kind === "heart") {
        pg.fill(it.c[0], it.c[1], it.c[2], 215);
        pg.beginShape();
        pg.vertex(0, 18);
        pg.bezierVertex(-26, 2, -24, -20, 0, -6);
        pg.bezierVertex(24, -20, 26, 2, 0, 18);
        pg.endShape(CLOSE);
      }
      pg.pop();
    }
    return pg;
  }

  createMacaronStripeTexture() {
    let pg = createGraphics(256, 128);
    pg.background(255, 226, 148);
    pg.fill(78, 72, 86);
    pg.noStroke();
    let step = 32;
    for (let i = -pg.height; i < pg.width + pg.height; i += step) {
      pg.beginShape();
      pg.vertex(i, 0);
      pg.vertex(i + 14, 0);
      pg.vertex(i + 14 - pg.height, pg.height);
      pg.vertex(i - pg.height, pg.height);
      pg.endShape(CLOSE);
    }
    return pg;
  }

  createSoftShadowTexture() {
    let pg = createGraphics(128, 128);
    pg.clear();
    let ctx = pg.drawingContext;
    let grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 62);
    grad.addColorStop(0, "rgba(75, 62, 92, 0.28)");
    grad.addColorStop(0.55, "rgba(75, 62, 92, 0.12)");
    grad.addColorStop(1, "rgba(75, 62, 92, 0.0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
    return pg;
  }

  createCinnamorollFaceTexture(exprType) {
    let pg = createGraphics(256, 128);
    pg.clear();
    pg.noStroke();
    pg.fill(255, 178, 202, 225);
    pg.ellipse(62, 78, 32, 16);
    pg.ellipse(194, 78, 32, 16);
    if (exprType === "blissArc") {
      pg.noFill();
      pg.stroke(56, 178, 232);
      pg.strokeWeight(5.5);
      pg.arc(82, 58, 20, 14, PI, TWO_PI);
      pg.arc(174, 58, 20, 14, PI, TWO_PI);
    } else {
      pg.fill(56, 178, 232);
      pg.ellipse(82, 54, 15, 22);
      pg.ellipse(174, 54, 15, 22);
      pg.fill(255, 255, 255, 230);
      pg.ellipse(79, 49, 5.5, 6.5);
      pg.ellipse(171, 49, 5.5, 6.5);
    }
    if (exprType === "happyOpen") {
      pg.fill(238, 118, 142);
      pg.stroke(154, 108, 72);
      pg.strokeWeight(3);
      pg.arc(128, 68, 28, 25, 0, PI, CHORD);
    } else {
      pg.noFill();
      pg.stroke(154, 108, 72);
      pg.strokeWeight(3.8);
      pg.arc(117, 67, 19, 12, 0.1, PI - 0.1);
      pg.arc(139, 67, 19, 12, 0.1, PI - 0.1);
    }
    return pg;
  }

  populateProps() {
    this.trees.push({ x: -280, z: 20, platformIdx: 0, scale: 1.05, hasPurple: false });
    this.trees.push({ x: -185, z: 120, platformIdx: 0, scale: 0.88, hasPurple: true });
    this.trees.push({ x: -45, z: -185, platformIdx: 1, scale: 1.12, hasPurple: true });
    this.trees.push({ x: 95, z: -90, platformIdx: 1, scale: 0.95, hasPurple: false });
    this.trees.push({ x: 275, z: 45, platformIdx: 2, scale: 1.08, hasPurple: false });
    this.trees.push({ x: 185, z: 145, platformIdx: 2, scale: 0.92, hasPurple: true });

    this.benches.push({ x: -235, z: 135, rotY: 0.25, platformIdx: 0 });
    this.benches.push({ x: 25, z: -195, rotY: 0, platformIdx: 1 });
    this.benches.push({ x: 245, z: 140, rotY: -0.35, platformIdx: 2 });

    this.lamps.push({ x: -165, z: 15, platformIdx: 0 });
    this.lamps.push({ x: -35, z: -115, platformIdx: 1 });
    this.lamps.push({ x: 175, z: 55, platformIdx: 2 });

    this.houses.push({ x: -268, z: -12, rotY: 0.35, platformIdx: 0, wall: [252, 244, 248], roof: [248, 166, 194], scale: 1.0 });
    this.houses.push({ x: -198, z: 18, rotY: -0.4, platformIdx: 0, wall: [246, 248, 255], roof: [194, 166, 238], scale: 0.85 });
    this.houses.push({ x: -22, z: -182, rotY: 0.15, platformIdx: 1, wall: [252, 244, 248], roof: [152, 206, 244], scale: 1.05 });
    this.houses.push({ x: 76, z: -176, rotY: -0.3, platformIdx: 1, wall: [248, 250, 246], roof: [248, 166, 194], scale: 0.9 });
    this.houses.push({ x: 268, z: 22, rotY: -0.45, platformIdx: 2, wall: [252, 244, 248], roof: [194, 166, 238], scale: 1.0 });
    this.houses.push({ x: 196, z: 32, rotY: 0.4, platformIdx: 2, wall: [246, 248, 255], roof: [152, 206, 244], scale: 0.85 });

    this.desserts.push({ x: -215, z: 85, platformIdx: 0, kind: "macaronTower", macaronColor: [255, 176, 202] });
    this.desserts.push({ x: -262, z: 105, platformIdx: 0, kind: "cakeAndMacarons", macaronColor: [194, 166, 238] });
    this.desserts.push({ x: 15, z: -110, platformIdx: 1, kind: "cakeAndMacarons", macaronColor: [168, 222, 245] });
    this.desserts.push({ x: 64, z: -135, platformIdx: 1, kind: "macaronTower", macaronColor: [255, 176, 202] });
    this.desserts.push({ x: 215, z: 90, platformIdx: 2, kind: "macaronTower", macaronColor: [168, 222, 245] });
    this.desserts.push({ x: 256, z: 112, platformIdx: 2, kind: "cakeAndMacarons", macaronColor: [255, 176, 202] });

    let flowerColors = [
      [255, 174, 202],
      [194, 166, 242],
      [166, 218, 248]
    ];
    for (let pIdx = 0; pIdx < this.platforms.length; pIdx++) {
      let p = this.platforms[pIdx];
      for (let k = 0; k < 14; k++) {
        let ang = k * 2.39996 + pIdx * 1.1;
        let rad = 18 + (k % 5) * 14;
        let fx = p.x + cos(ang) * rad;
        let fz = p.z + sin(ang) * rad;
        if (this.isPointInsideIsland(fx, fz, pIdx, 12)) {
          this.flowersAndGrass.push({
            x: fx,
            z: fz,
            platformIdx: pIdx,
            hasFlower: k % 2 === 0,
            petalColor: flowerColors[k % flowerColors.length],
            scale: 0.85 + (k % 3) * 0.2
          });
        }
      }
    }

    this.skyClouds.push({ x: -160, y: -155, z: -220, s: 1.25, phase: 0.0 });
    this.skyClouds.push({ x: 140, y: -175, z: -260, s: 1.15, phase: 1.6 });
    this.skyClouds.push({ x: -20, y: -195, z: -340, s: 1.35, phase: 3.1 });
  }

  buildIslandWaypoints() {
    let pts = [
      { x: -245, z: 55, platformIdx: 0, bridgeFrom: null, bridgeTo: null },
      { x: -195, z: 35, platformIdx: 0, bridgeFrom: null, bridgeTo: null },
      { x: -215, z: 115, platformIdx: 0, bridgeFrom: null, bridgeTo: null },
      { x: -35, z: -95, platformIdx: 1, bridgeFrom: null, bridgeTo: null },
      { x: 20, z: -135, platformIdx: 1, bridgeFrom: null, bridgeTo: null },
      { x: 75, z: -95, platformIdx: 1, bridgeFrom: null, bridgeTo: null },
      { x: 185, z: 75, platformIdx: 2, bridgeFrom: null, bridgeTo: null },
      { x: 215, z: 115, platformIdx: 2, bridgeFrom: null, bridgeTo: null },
      { x: 245, z: 65, platformIdx: 2, bridgeFrom: null, bridgeTo: null }
    ];
    for (let b of this.bridges) {
      let pA = this.platforms[b.fromIdx];
      let pB = this.platforms[b.toIdx];
      pts.push({
        x: (pA.x + pB.x) * 0.5,
        z: (pA.z + pB.z) * 0.5,
        platformIdx: b.fromIdx,
        bridgeFrom: b.fromIdx,
        bridgeTo: b.toIdx
      });
    }
    return pts;
  }

  createActors() {
    return [
      { type: "walk", x: -245, z: 55, platformIdx: 0, targetIdx: 9, speed: 34, phase: 0.0, coat: [252, 250, 246], expr: "smileW", accessory: "none" },
      { type: "walk", x: 20, z: -135, platformIdx: 1, targetIdx: 10, speed: 32, phase: 1.7, coat: [226, 188, 156], expr: "happyOpen", accessory: "pinkFlower" },
      { type: "bike", x: -215, z: 115, platformIdx: 0, targetIdx: 11, speed: 48, phase: 0.5, coat: [252, 250, 246], frameColor: [244, 146, 174], expr: "happyOpen", accessory: "pinkBow" },
      { type: "bike", x: 185, z: 75, platformIdx: 2, targetIdx: 10, speed: 46, phase: 2.4, coat: [248, 228, 158], frameColor: [142, 198, 236], expr: "smileW", accessory: "yellowFlower" },
      { type: "play", x: -225, z: 58, platformIdx: 0, radius: 16, orbitAngle: 0.0, phase: 0.3, coat: [248, 228, 158], expr: "happyOpen", accessory: "blueBow" },
      { type: "jump", x: 45, z: -150, platformIdx: 1, yaw: 0.35, phase: 1.1, coat: [252, 250, 246], expr: "blissArc", accessory: "pinkBow" },
      { type: "eat", x: 232, z: 108, platformIdx: 2, yaw: -0.45, phase: 0.8, coat: [226, 188, 156], expr: "happyOpen", accessory: "pinkFlower" },
      { type: "fly", cx: -85, cy: -138, cz: -140, rx: 52, rz: 26, speed: 0.75, phase: 0.2, coat: [252, 250, 246], expr: "smileW", accessory: "blueBow" },
      { type: "fly", cx: 110, cy: -152, cz: -165, rx: 46, rz: 24, speed: 0.68, phase: 2.5, coat: [252, 250, 246], expr: "happyOpen", accessory: "pinkBow" }
    ];
  }

  getPlatformSurfaceY(idx) {
    let p = this.platforms[idx];
    let bob = sin(this.time * 1.4 + p.bobPhase) * 2.2;
    return p.y + bob - p.height * 0.5;
  }

  getActorGroundY(actor) {
    let baseSurf = this.getPlatformSurfaceY(actor.platformIdx);
    for (let b of this.bridges) {
      let pA = this.platforms[b.fromIdx];
      let pB = this.platforms[b.toIdx];
      let midX = (pA.x + pB.x) * 0.5;
      let midZ = (pA.z + pB.z) * 0.5;
      let dx = pB.x - pA.x;
      let dz = pB.z - pA.z;
      let len = sqrt(dx * dx + dz * dz);
      let spanLen = max(1, len - 70);
      let ux = dx / len;
      let uz = dz / len;
      let relX = actor.x - midX;
      let relZ = actor.z - midZ;
      let along = abs(relX * ux + relZ * uz);
      let perp = abs(-relX * uz + relZ * ux);
      if (along <= spanLen * 0.5 + 8 && perp <= b.width * 0.5 + 4) {
        let yA = this.getPlatformSurfaceY(b.fromIdx);
        let yB = this.getPlatformSurfaceY(b.toIdx);
        let t = constrain((along / (spanLen * 0.5)) * 0.5 + 0.5, 0, 1);
        return lerp(yA, yB, t) - 0.5;
      }
    }
    return baseSurf;
  }

  isPointInsideIsland(x, z, platformIdx, margin) {
    let p = this.platforms[platformIdx];
    let half = p.size * 0.5 - margin;
    return abs(x - p.x) <= half && abs(z - p.z) <= half;
  }

  pickNextWaypoint(actor) {
    let currPt = this.islandWaypoints[actor.targetIdx];
    if (currPt && currPt.bridgeFrom !== null && currPt.bridgeTo !== null) {
      let nextIslandIdx = actor.platformIdx === currPt.bridgeFrom ? currPt.bridgeTo : currPt.bridgeFrom;
      actor.platformIdx = nextIslandIdx;
      let candidates = [];
      for (let i = 0; i < this.islandWaypoints.length; i++) {
        if (this.islandWaypoints[i].bridgeFrom === null && this.islandWaypoints[i].platformIdx === nextIslandIdx) {
          candidates.push(i);
        }
      }
      if (candidates.length > 0) {
        return candidates[floor(random(candidates.length))];
      }
    }
    let options = [];
    for (let i = 0; i < this.islandWaypoints.length; i++) {
      if (i === actor.targetIdx) continue;
      let pt = this.islandWaypoints[i];
      let isSameIslandPt = pt.bridgeFrom === null && pt.platformIdx === actor.platformIdx;
      let isConnectedBridge = pt.bridgeFrom === actor.platformIdx || pt.bridgeTo === actor.platformIdx;
      if (isSameIslandPt || isConnectedBridge) {
        options.push(i);
      }
    }
    if (options.length > 0) {
      return options[floor(random(options.length))];
    }
    return actor.targetIdx;
  }

  update(dt) {
    this.time += dt;
    this.updatePlayer(dt);
    for (let actor of this.actors) {
      if (actor.type === "walk" || actor.type === "bike") {
        let target = this.islandWaypoints[actor.targetIdx];
        let dx = target.x - actor.x;
        let dz = target.z - actor.z;
        let dist = sqrt(dx * dx + dz * dz);
        let stepDist = actor.speed * dt;
        if (dist <= stepDist || dist < 0.001) {
          actor.x = target.x;
          actor.z = target.z;
          actor.targetIdx = this.pickNextWaypoint(actor);
        } else {
          actor.x += (dx / dist) * stepDist;
          actor.z += (dz / dist) * stepDist;
          actor.yaw = atan2(dx, dz);
        }
        actor.phase += dt * (actor.type === "bike" ? 10 : 7);
      } else if (actor.type === "play") {
        actor.orbitAngle += dt * 1.9;
        let px = actor.x + cos(actor.orbitAngle) * actor.radius;
        let pz = actor.z + sin(actor.orbitAngle) * actor.radius;
        if (this.isPointInsideIsland(px, pz, actor.platformIdx, 16)) {
          actor.currX = px;
          actor.currZ = pz;
        } else {
          actor.currX = actor.x;
          actor.currZ = actor.z;
        }
        actor.yaw = atan2(-sin(actor.orbitAngle), cos(actor.orbitAngle));
        actor.phase += dt * 9.5;
      } else if (actor.type === "jump") {
        actor.phase += dt * 6.5;
        actor.yaw += sin(this.time * 1.5) * dt * 0.6;
      } else if (actor.type === "eat") {
        actor.phase += dt * 7.5;
      } else if (actor.type === "fly") {
        actor.phase += dt * 5.0;
        let ang = this.time * actor.speed + actor.phase;
        let vx = -sin(ang) * actor.rx;
        let vz = cos(ang) * actor.rz;
        actor.x = actor.cx + cos(ang) * actor.rx;
        actor.z = actor.cz + sin(ang) * actor.rz;
        actor.y = actor.cy + sin(this.time * 1.8 + actor.phase) * 9.5;
        actor.yaw = atan2(vx, vz);
      }
    }
  }

  display() {
    this.setupLighting();
    this.drawBluePatternBackdrop();
    this.drawSkyClouds();
    this.drawWater();
    this.drawBridges();
    this.drawPlatforms();
    this.drawStampPoints();
    this.drawProps();
    this.drawActors();
    this.drawPlayer();
  }

  // 繪製 5 個集章點：未答對為空心橘色圓圈，答對後變為實心橘色圓圈
  drawStampPoints() {
    for (let st of this.stampPoints) {
      let surfY = this.getPlatformSurfaceY(st.platformIdx);
      let pulse = sin(this.time * 4.5 + st.id) * 1.2;

      push();
      translate(st.x, surfY + 1.1, st.z);
      rotateX(HALF_PI);
      noStroke();

      if (st.solved) {
        // 答對後：畫上實心的橘色圓圈
        emissiveMaterial(248, 126, 28);
        cylinder(st.radius, 2.2, 24, 1);
      } else {
        // 原本未答對：空心的橘色圓圈
        emissiveMaterial(252, 136, 36);
        torus(st.radius + pulse * 0.4, 2.1, 24, 12);
      }
      pop();
    }
  }

  drawPlayer() {
    if (!this.gameStarted || !this.player) return;
    let groundY = this.getActorGroundY(this.player);
    this.drawSoftShadowDisc(this.player.x, groundY, this.player.z, 12.5, 12.5);
    let swing = this.player.moving ? sin(this.player.phase) * 0.48 : sin(this.time * 2.2) * 0.06;
    let hop = this.player.moving ? abs(sin(this.player.phase)) * 1.4 : 0;

    push();
    translate(this.player.x, groundY - hop, this.player.z);
    rotateY(this.player.yaw || 0);

    push();
    translate(0, -6.2, 0);
    this.drawCinnamorollBodyAndTail(this.player);
    pop();

    push();
    translate(0, -17.4, 0.4);
    this.drawCinnamorollHeadAndEars(this.player, undefined, false);
    pop();

    for (let side of [-1, 1]) {
      push();
      translate(side * 2.4, -2.0, 0);
      rotateX(side * swing);
      this.drawSmallLimb(2.1, 2.2, 2.5, this.player.coat);
      pop();
      push();
      translate(side * 4.5, -7.8, 0);
      rotateX(-side * swing);
      this.drawSmallLimb(1.9, 2.4, 2.0, this.player.coat);
      pop();
    }

    if (this.playerNameTex) {
      push();
      translate(0, -33.5, 0);
      rotateY(-(this.player.yaw || 0));
      noStroke();
      ambientMaterial(255);
      texture(this.playerNameTex);
      plane(34, 8.5);
      pop();
    }

    pop();
  }

  drawSkyClouds() {
    for (let cl of this.skyClouds) {
      let floatY = cl.y + sin(this.time * 1.1 + cl.phase) * 4.0;
      push();
      translate(cl.x, floatY, cl.z);
      scale(cl.s);
      ambientMaterial(248, 250, 255);
      sphere(14, 12, 10);
      translate(-11, 2, 0);
      sphere(10, 10, 8);
      translate(22, 0, 0);
      sphere(10, 10, 8);
      pop();
    }
  }

  drawBluePatternBackdrop() {
    push();
    translate(0, -140, -920);
    ambientMaterial(242);
    texture(this.bluePatternBgTex);
    plane(2200, 1450);
    pop();
  }

  setupLighting() {
    ambientLight(175, 185, 202);
    directionalLight(238, 232, 222, -0.45, -0.85, -0.35);
    directionalLight(145, 178, 212, 0.55, -0.4, 0.65);
  }

  drawWater() {
    push();
    translate(0, this.waterY, 0);
    rotateX(HALF_PI);
    ambientMaterial(152, 204, 234);
    plane(2600, 2600);
    pop();
  }

  drawSoftShadowDisc(x, y, z, radiusX, radiusZ) {
    push();
    translate(x, y + 0.35, z);
    rotateX(HALF_PI);
    tint(255, 225);
    texture(this.softShadowTex);
    plane(radiusX * 2, radiusZ * 2);
    noTint();
    pop();
  }

  drawPlatforms() {
    for (let i = 0; i < this.platforms.length; i++) {
      let p = this.platforms[i];
      let surfaceY = this.getPlatformSurfaceY(i);
      let centerY = surfaceY + p.height * 0.5;
      this.drawSoftShadowDisc(p.x, this.waterY + 0.2, p.z, p.size * 0.62, p.size * 0.62);
      push();
      translate(p.x, centerY, p.z);
      ambientMaterial(238);
      texture(this.stripeTex);
      box(p.size, p.height, p.size);
      pop();
      push();
      translate(p.x, surfaceY + 0.6, p.z);
      ambientMaterial(158, 212, 156);
      box(p.size - 4, 1.4, p.size - 4);
      pop();
    }
  }

  drawBridges() {
    for (let b of this.bridges) {
      let pA = this.platforms[b.fromIdx];
      let pB = this.platforms[b.toIdx];
      let yA = this.getPlatformSurfaceY(b.fromIdx);
      let yB = this.getPlatformSurfaceY(b.toIdx);
      let x1 = pA.x, z1 = pA.z, x2 = pB.x, z2 = pB.z;
      let midX = (x1 + x2) * 0.5;
      let midY = ((yA + yB) * 0.5) + 1.5;
      let midZ = (z1 + z2) * 0.5;
      let dx = x2 - x1, dz = z2 - z1;
      let spanLen = sqrt(dx * dx + dz * dz) - 70;
      let angleY = atan2(dx, dz);
      this.drawSoftShadowDisc(midX, this.waterY + 0.2, midZ, spanLen * 0.55, b.width * 0.65);
      push();
      translate(midX, midY, midZ);
      rotateY(angleY);
      push();
      ambientMaterial(206, 170, 132);
      box(b.width, 4, spanLen);
      pop();
      let halfW = b.width * 0.5 - 2;
      let railY = -b.railHeight;
      for (let side of [-1, 1]) {
        push();
        translate(side * halfW, railY, 0);
        ambientMaterial(248, 218, 126);
        box(2.6, 2.6, spanLen);
        pop();
        let postCount = 5;
        for (let k = 0; k < postCount; k++) {
          let t = postCount === 1 ? 0 : (k / (postCount - 1)) - 0.5;
          let pz = t * (spanLen - 6);
          push();
          translate(side * halfW, -b.railHeight * 0.5, pz);
          ambientMaterial(248, 218, 126);
          cylinder(1.6, b.railHeight);
          pop();
        }
      }
      pop();
    }
  }

  drawProps() {
    for (let fg of this.flowersAndGrass) {
      let surfY = this.getPlatformSurfaceY(fg.platformIdx);
      this.drawFlowerOrGrass(fg.x, surfY, fg.z, fg.hasFlower, fg.petalColor, fg.scale);
    }
    for (let hs of this.houses) {
      let surfY = this.getPlatformSurfaceY(hs.platformIdx);
      this.drawSoftShadowDisc(hs.x, surfY, hs.z, 18 * hs.scale, 15 * hs.scale);
      this.drawDreamHouse(hs.x, surfY, hs.z, hs.rotY, hs.wall, hs.roof, hs.scale);
    }
    for (let tr of this.trees) {
      let surfY = this.getPlatformSurfaceY(tr.platformIdx);
      this.drawSoftShadowDisc(tr.x, surfY, tr.z, 26 * tr.scale, 22 * tr.scale);
      this.drawPolyTree(tr.x, surfY, tr.z, tr.scale, tr.hasPurple);
    }
    for (let bn of this.benches) {
      let surfY = this.getPlatformSurfaceY(bn.platformIdx);
      this.drawSoftShadowDisc(bn.x, surfY, bn.z, 20, 12);
      this.drawBench(bn.x, surfY, bn.z, bn.rotY);
    }
    for (let lm of this.lamps) {
      let surfY = this.getPlatformSurfaceY(lm.platformIdx);
      this.drawSoftShadowDisc(lm.x, surfY, lm.z, 12, 12);
      this.drawStreetLamp(lm.x, surfY, lm.z);
    }
    for (let ds of this.desserts) {
      let surfY = this.getPlatformSurfaceY(ds.platformIdx);
      this.drawSoftShadowDisc(ds.x, surfY, ds.z, 14, 14);
      this.drawMacaronDessertProp(ds.x, surfY, ds.z, ds.kind, ds.macaronColor);
    }
  }

  drawDreamHouse(x, baseY, z, rotY, wallRgb, roofRgb, s) {
    push();
    translate(x, baseY, z);
    rotateY(rotY);
    scale(s);
    push();
    translate(0, -8, 0);
    ambientMaterial(wallRgb[0], wallRgb[1], wallRgb[2]);
    box(18, 16, 16);
    pop();
    push();
    translate(0, -16.5, 0);
    scale(1.18, 0.56, 1.06);
    ambientMaterial(roofRgb[0], roofRgb[1], roofRgb[2]);
    sphere(10.5, 14, 10);
    pop();
    push();
    translate(-3.5, -4.5, 8.2);
    ambientMaterial(218, 174, 134);
    box(4.2, 9, 0.8);
    pop();
    push();
    translate(4.2, -9.5, 8.2);
    ambientMaterial(168, 224, 248);
    box(4.4, 4.4, 0.8);
    pop();
    pop();
  }

  drawFlowerOrGrass(x, baseY, z, hasFlower, petalRgb, s) {
    push();
    translate(x, baseY, z);
    scale(s);
    ambientMaterial(122, 204, 144);
    for (let i = 0; i < 3; i++) {
      let ang = (TWO_PI / 3) * i;
      push();
      translate(cos(ang) * 1.5, -1.3, sin(ang) * 1.5);
      scale(1.15, 0.72, 0.85);
      sphere(1.6, 8, 6);
      pop();
    }
    if (hasFlower) {
      push();
      translate(0, -3.6, 0);
      ambientMaterial(petalRgb[0], petalRgb[1], petalRgb[2]);
      for (let k = 0; k < 5; k++) {
        let a = (TWO_PI / 5) * k;
        push();
        translate(cos(a) * 1.6, 0, sin(a) * 1.6);
        sphere(1.05, 8, 6);
        pop();
      }
      ambientMaterial(252, 222, 118);
      sphere(0.95, 8, 6);
      pop();
    }
    pop();
  }

  drawPolyTree(x, baseY, z, s, hasPurple) {
    push();
    translate(x, baseY, z);
    scale(s);
    let trunkH = 26;
    push();
    translate(0, -trunkH * 0.5, 0);
    ambientMaterial(168, 128, 98);
    cylinder(4.2, trunkH, 8, 1);
    pop();
    let crowns = [
      { dx: 0, dy: -trunkH - 11, dz: 0, r: 15.5, purple: false },
      { dx: -10, dy: -trunkH - 5, dz: 6, r: 11.5, purple: hasPurple },
      { dx: 10, dy: -trunkH - 7, dz: -5, r: 8.8, purple: false }
    ];
    for (let c of crowns) {
      push();
      translate(c.dx, c.dy, c.dz);
      if (c.purple) {
        ambientMaterial(188, 158, 232);
      } else {
        ambientMaterial(128, 206, 152);
      }
      sphere(c.r, 7, 5);
      pop();
    }
    pop();
  }

  drawBench(x, baseY, z, rotY) {
    push();
    translate(x, baseY, z);
    rotateY(rotY);
    ambientMaterial(218, 176, 136);
    push();
    translate(0, -8, 0);
    box(30, 2.4, 11);
    pop();
    push();
    translate(0, -14.5, -4.5);
    rotateX(-0.18);
    box(30, 8, 2.2);
    pop();
    ambientMaterial(118, 122, 142);
    for (let sx of [-12, 12]) {
      push();
      translate(sx, -4, 0);
      cylinder(1.5, 8);
      pop();
      push();
      translate(sx, -11.5, 0);
      box(2.2, 1.8, 11.5);
      pop();
    }
    pop();
  }

  drawStreetLamp(x, baseY, z) {
    push();
    translate(x, baseY, z);
    ambientMaterial(118, 122, 142);
    push();
    translate(0, -1.5, 0);
    box(8, 3, 8);
    pop();
    push();
    translate(0, -23, 0);
    cylinder(1.8, 42);
    pop();
    push();
    translate(4.5, -43.5, 0);
    box(11, 2.2, 2.2);
    pop();
    push();
    translate(9, -41.5, 0);
    emissiveMaterial(252, 236, 170);
    sphere(3.6, 10, 8);
    pop();
    pop();
  }

  drawMacaronDessertProp(x, baseY, z, kind, macaronColor) {
    push();
    translate(x, baseY, z);
    push();
    translate(0, -4.5, 0);
    ambientMaterial(246, 240, 244);
    cylinder(7.2, 1.4, 14, 1);
    translate(0, 2.2, 0);
    cylinder(1.5, 3.5, 10, 1);
    pop();
    if (kind === "macaronTower") {
      for (let tier = 0; tier < 2; tier++) {
        let my = -6.2 - tier * 3.8;
        let mx = tier === 0 ? -2.2 : 1.8;
        let mz = tier === 0 ? 1.2 : -1.4;
        push();
        translate(mx, my, mz);
        ambientMaterial(macaronColor[0], macaronColor[1], macaronColor[2]);
        push();
        translate(0, -1.1, 0);
        scale(1.15, 0.55, 1.15);
        sphere(2.2, 10, 8);
        pop();
        push();
        ambientMaterial(248, 244, 238);
        cylinder(2.1, 1.1, 12, 1);
        pop();
        push();
        translate(0, 1.1, 0);
        scale(1.15, 0.55, 1.15);
        ambientMaterial(macaronColor[0], macaronColor[1], macaronColor[2]);
        sphere(2.2, 10, 8);
        pop();
        pop();
      }
    } else {
      push();
      translate(-1.5, -6.6, 0.5);
      ambientMaterial(246, 214, 170);
      cylinder(3.2, 2.8, 12, 1);
      translate(0, -1.6, 0);
      ambientMaterial(244, 136, 162);
      sphere(1.6, 10, 8);
      pop();
      push();
      translate(3.0, -6.0, -1.0);
      ambientMaterial(macaronColor[0], macaronColor[1], macaronColor[2]);
      scale(1.1, 0.65, 1.1);
      sphere(2.0, 10, 8);
      pop();
    }
    pop();
  }

  drawRoundDroopyEar(side, coatRgb, flapAnim, isFlying) {
    push();
    translate(side * 10.2, -4.2, -0.5);
    if (isFlying) {
      rotateZ(side * (1.22 + flapAnim * 0.25));
      translate(0, 9.2, 0);
      ambientMaterial(coatRgb[0], coatRgb[1], coatRgb[2]);
      scale(0.98, 2.05, 0.78);
      sphere(5.2, 14, 12);
    } else {
      rotateZ(side * (0.48 + flapAnim * 0.25));
      translate(0, 8.2, 0);
      ambientMaterial(coatRgb[0], coatRgb[1], coatRgb[2]);
      scale(0.96, 1.85, 0.80);
      sphere(5.2, 14, 12);
    }
    pop();
  }

  drawCinnamorollBodyAndTail(actor) {
    push();
    scale(1.0, 1.05, 0.88);
    ambientMaterial(actor.coat[0], actor.coat[1], actor.coat[2]);
    sphere(5.3, 14, 12);
    pop();
    let tailWag = sin(actor.phase * 1.2) * 0.25;
    push();
    translate(0, -3.8, -4.5);
    rotateX(-0.65 + tailWag);
    ambientMaterial(actor.coat[0], actor.coat[1], actor.coat[2]);
    sphere(2.3, 10, 8);
    pop();
  }

  drawSmallLimb(rx, ry, rz, coatRgb) {
    push();
    scale(rx / 2.2, ry / 2.2, rz / 2.2);
    ambientMaterial(coatRgb[0], coatRgb[1], coatRgb[2]);
    sphere(2.2, 10, 8);
    pop();
  }

  drawHeadAccessory(type, headRy, customColor) {
    if (!type || type === "none") return;
    push();
    translate(0, -headRy - 1.0, 2.2);
    if (type === "pinkBow" || type === "blueBow" || type === "bow") {
      let bowColor = customColor || (type === "pinkBow" ? [246, 152, 182] : [142, 198, 238]);
      ambientMaterial(bowColor[0], bowColor[1], bowColor[2]);
      for (let side of [-1, 1]) {
        push();
        translate(side * 3.1, 0, 0);
        rotateZ(side * 0.35);
        box(4.0, 2.4, 1.8);
        pop();
      }
      push();
      sphere(1.4, 10, 8);
      pop();
    } else if (type === "pinkFlower" || type === "yellowFlower" || type === "flower") {
      let petalColor = customColor || (type === "pinkFlower" ? [248, 162, 190] : [248, 222, 126]);
      ambientMaterial(petalColor[0], petalColor[1], petalColor[2]);
      for (let i = 0; i < 5; i++) {
        let ang = (TWO_PI / 5) * i;
        push();
        translate(cos(ang) * 2.4, sin(ang) * 2.4, 0);
        sphere(1.5, 8, 6);
        pop();
      }
      push();
      ambientMaterial(248, 214, 104);
      sphere(1.3, 8, 6);
      pop();
    }
    pop();
  }

  drawCinnamorollHeadAndEars(actor, flapOverride, isFlying) {
    let headRx = 11.0, headRy = 7.8, headRz = 8.8;
    let flapAnim = flapOverride !== undefined ? flapOverride : sin(actor.phase * 0.8) * 0.25;
    push();
    scale(headRx / 8.0, headRy / 8.0, headRz / 8.0);
    ambientMaterial(actor.coat[0], actor.coat[1], actor.coat[2]);
    sphere(8.0, 16, 14);
    pop();
    this.drawHeadAccessory(actor.accessory, headRy, actor.accColor);
    push();
    translate(0, 0.4, headRz + 0.12);
    tint(255, 255);
    texture(this.faceTextures[actor.expr]);
    plane(headRx * 1.82, headRy * 1.15);
    noTint();
    pop();
    for (let side of [-1, 1]) {
      this.drawRoundDroopyEar(side, actor.coat, flapAnim, isFlying);
    }
  }

  drawActors() {
    for (let actor of this.actors) {
      if (actor.type === "fly") {
        this.drawCinnamorollFlyer(actor);
        continue;
      }
      let groundY = this.getActorGroundY(actor);
      if (actor.type === "walk") {
        this.drawSoftShadowDisc(actor.x, groundY, actor.z, 11.5, 11.5);
        this.drawCinnamorollWalker(actor, groundY);
      } else if (actor.type === "bike") {
        this.drawSoftShadowDisc(actor.x, groundY, actor.z, 11.5, 11.5);
        this.drawCinnamorollCyclist(actor, groundY);
      } else if (actor.type === "play") {
        this.drawSoftShadowDisc(actor.currX, groundY, actor.currZ, 11.5, 11.5);
        this.drawCinnamorollPlayer(actor, groundY);
      } else if (actor.type === "jump") {
        let jumpH = abs(sin(actor.phase)) * 15;
        let shadowScale = map(jumpH, 0, 15, 11.5, 6.5);
        this.drawSoftShadowDisc(actor.x, groundY, actor.z, shadowScale, shadowScale);
        this.drawCinnamorollJumper(actor, groundY, jumpH);
      } else if (actor.type === "eat") {
        this.drawSoftShadowDisc(actor.x, groundY, actor.z, 11.5, 11.5);
        this.drawCinnamorollEater(actor, groundY);
      }
    }
  }

  drawCinnamorollFlyer(actor) {
    let tiltPitch = sin(actor.phase * 0.4) * 0.14;
    push();
    translate(actor.x, actor.y, actor.z);
    rotateY(actor.yaw || 0);
    rotateX(tiltPitch);
    push();
    translate(0, 6.2, -0.5);
    this.drawCinnamorollBodyAndTail(actor);
    pop();
    push();
    translate(0, -1.8, 0.4);
    this.drawCinnamorollHeadAndEars(actor, sin(actor.phase * 0.7) * 0.4, true);
    pop();
    for (let side of [-1, 1]) {
      push();
      translate(side * 4.8, 4.2, 0.6);
      rotateZ(side * 1.15);
      this.drawSmallLimb(2.0, 2.3, 2.0, actor.coat);
      pop();
      push();
      translate(side * 2.2, 10.6, -0.5);
      rotateX(-0.35);
      this.drawSmallLimb(2.0, 2.0, 2.3, actor.coat);
      pop();
    }
    pop();
  }

  drawCinnamorollWalker(actor, groundY) {
    let swing = sin(actor.phase) * 0.45;
    let hop = abs(sin(actor.phase)) * 1.1;
    push();
    translate(actor.x, groundY - hop, actor.z);
    rotateY(actor.yaw || 0);
    push();
    translate(0, -6.2, 0);
    this.drawCinnamorollBodyAndTail(actor);
    pop();
    push();
    translate(0, -17.4, 0.4);
    this.drawCinnamorollHeadAndEars(actor, undefined, false);
    pop();
    for (let side of [-1, 1]) {
      push();
      translate(side * 2.4, -2.0, 0);
      rotateX(side * swing);
      this.drawSmallLimb(2.1, 2.2, 2.5, actor.coat);
      pop();
      push();
      translate(side * 4.5, -7.8, 0);
      rotateX(-side * swing);
      this.drawSmallLimb(1.9, 2.4, 2.0, actor.coat);
      pop();
    }
    pop();
  }

  drawCinnamorollCyclist(actor, groundY) {
    let pedalSwing = sin(actor.phase) * 0.42;
    push();
    translate(actor.x, groundY, actor.z);
    rotateY(actor.yaw || 0);
    ambientMaterial(84, 88, 108);
    for (let wz of [-5.5, 5.5]) {
      push();
      translate(0, -3.5, wz);
      rotateZ(HALF_PI);
      cylinder(3.5, 1.8, 12, 1);
      pop();
    }
    push();
    translate(0, -6.5, 0);
    ambientMaterial(actor.frameColor[0], actor.frameColor[1], actor.frameColor[2]);
    box(1.8, 1.8, 11);
    pop();
    push();
    translate(0, -7.2, -0.8);
    rotateX(0.2 + pedalSwing * 0.1);
    this.drawCinnamorollBodyAndTail(actor);
    push();
    translate(0, -10.8, 0.8);
    this.drawCinnamorollHeadAndEars(actor, undefined, false);
    pop();
    for (let side of [-1, 1]) {
      push();
      translate(side * 4.4, -2.0, 1.4);
      rotateX(-0.75);
      this.drawSmallLimb(1.8, 2.2, 1.9, actor.coat);
      pop();
      push();
      translate(side * 2.3, 2.5, 0);
      rotateX(side * pedalSwing - 0.35);
      this.drawSmallLimb(2.0, 1.9, 2.2, actor.coat);
      pop();
    }
    pop();
    pop();
  }

  drawCinnamorollPlayer(actor, groundY) {
    let hop = abs(sin(actor.phase)) * 3.2;
    let wave = sin(actor.phase * 1.4) * 0.45;
    push();
    translate(actor.currX, groundY - hop, actor.currZ);
    rotateY(actor.yaw || 0);
    push();
    translate(0, -6.2, 0);
    this.drawCinnamorollBodyAndTail(actor);
    pop();
    push();
    translate(0, -17.4, 0.4);
    this.drawCinnamorollHeadAndEars(actor, undefined, false);
    pop();
    for (let side of [-1, 1]) {
      push();
      translate(side * 4.5, -8.8, 0);
      rotateZ(side * (2.3 + wave));
      this.drawSmallLimb(1.9, 2.4, 2.0, actor.coat);
      pop();
      push();
      translate(side * 2.4, -2.0, 0);
      rotateX(side * sin(actor.phase) * 0.65);
      this.drawSmallLimb(2.1, 2.2, 2.5, actor.coat);
      pop();
    }
    pop();
  }

  drawCinnamorollJumper(actor, groundY, jumpH) {
    let armRaise = map(jumpH, 0, 15, 0.4, 2.4);
    push();
    translate(actor.x, groundY - jumpH, actor.z);
    rotateY(actor.yaw || 0);
    push();
    translate(0, -6.2, 0);
    this.drawCinnamorollBodyAndTail(actor);
    pop();
    push();
    translate(0, -17.4, 0.4);
    this.drawCinnamorollHeadAndEars(actor, sin(actor.phase) * 0.55, false);
    pop();
    for (let side of [-1, 1]) {
      push();
      translate(side * 4.5, -8.5, 0);
      rotateZ(side * armRaise);
      this.drawSmallLimb(1.9, 2.4, 2.0, actor.coat);
      pop();
      push();
      translate(side * 2.6, -2.0, 0);
      rotateZ(side * (jumpH / 15) * 0.35);
      this.drawSmallLimb(2.1, 2.2, 2.5, actor.coat);
      pop();
    }
    pop();
  }

  drawCinnamorollEater(actor, groundY) {
    let chew = sin(actor.phase) * 0.25;
    let headNod = sin(actor.phase * 2) * 0.08;
    push();
    translate(actor.x, groundY, actor.z);
    rotateY(actor.yaw || 0);
    push();
    translate(0, -6.2, 0);
    this.drawCinnamorollBodyAndTail(actor);
    pop();
    push();
    translate(0, -17.4, 0.4);
    rotateX(headNod);
    this.drawCinnamorollHeadAndEars(actor, undefined, false);
    pop();
    push();
    translate(0, -10.5 - chew * 2.2, 5.8);
    ambientMaterial(222, 170, 120);
    cylinder(2.4, 2.0, 12, 1);
    translate(0, -1.1, 0);
    ambientMaterial(248, 244, 238);
    sphere(1.5, 10, 8);
    pop();
    for (let side of [-1, 1]) {
      push();
      translate(side * 3.4, -9.2 - chew * 1.8, 3.2);
      rotateX(-1.05 - chew);
      rotateZ(-side * 0.35);
      this.drawSmallLimb(1.9, 2.4, 2.0, actor.coat);
      pop();
      push();
      translate(side * 2.4, -1.8, 0);
      this.drawSmallLimb(2.1, 2.2, 2.5, actor.coat);
      pop();
    }
    pop();
  }
}