const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

const scoreEl = document.getElementById("score");
const bestScoreEl = document.getElementById("bestScore");
const popup = document.getElementById("gameOverPopup");
const finalScoreEl = document.getElementById("finalScore");

const volumeSlider = document.getElementById("volumeSlider");
const soundMenu = document.getElementById("soundMenu");

/* 🔊 SOUNDS */

const eatSound = new Audio("snakeeatapple.mp3");
const bonusSound = new Audio("5pointsapple.mp3");
const spawnSound = new Audio("applepopupsound.mp3");
const gameOverSound = new Audio("gameover.mp3");
const bgMusic = new Audio("backgroundmusic.mp3");

bgMusic.loop = true;

/* 🔊 AUDIO SETTINGS */

let volume = Number(localStorage.getItem("snakeVolume")) ?? 0.5;
let muted = localStorage.getItem("snakeMuted") === "true";

volumeSlider.value = volume;

function applyVolume(){
  const v = muted ? 0 : volume;
  [eatSound, bonusSound, spawnSound, gameOverSound, bgMusic].forEach(s => s.volume = v);
}
applyVolume();

function toggleSoundMenu(){
  soundMenu.classList.toggle("hidden");
}

function toggleMute(){
  muted = !muted;
  localStorage.setItem("snakeMuted", muted);
  applyVolume();
}

volumeSlider.oninput = e => {
  volume = e.target.value;
  localStorage.setItem("snakeVolume", volume);
  applyVolume();
};

/* 📱 AUDIO UNLOCK */

let audioUnlocked = false;

function unlockAudio(){
  if(audioUnlocked) return;
  audioUnlocked = true;

  bgMusic.play().then(()=>{
    bgMusic.pause();
    bgMusic.currentTime = 0;
  }).catch(()=>{});
}

document.addEventListener("touchstart", unlockAudio, {once:true});
document.addEventListener("mousedown", unlockAudio, {once:true});
document.addEventListener("keydown", unlockAudio, {once:true});

/* SAFE PLAY */

function playSound(sound){
  if(!audioUnlocked || muted) return;
  sound.currentTime = 0;
  sound.play().catch(()=>{});
}

/* GAME CONSTANTS */

const wall = 8;
const TILE = 16;
const WARNING_TILES = 3;

let snake, food, dir, nextDir;
let stars = [];

let speed = 2.4;
let grow = 0;
let score = 0;
let applesEaten = 0;
let running = true;

/* 🏆 BEST SCORE */

let bestScore = Number(localStorage.getItem("snakeBest")) || 0;
bestScoreEl.textContent = bestScore;

/* ⭐ STARS */

function createStars(){
  stars = [];
  for(let i=0;i<80;i++){
    stars.push({
      x:Math.random()*canvas.width,
      y:Math.random()*canvas.height,
      r:Math.random()*1.5,
      a:Math.random(),
      s:Math.random()*0.02
    });
  }
}

function updateStars(){
  stars.forEach(st=>{
    st.a += st.s;
    if(st.a > 1) st.a = 0;
  });
}

function drawStars(){
  stars.forEach(st=>{
    ctx.beginPath();
    ctx.arc(st.x, st.y, st.r, 0, Math.PI*2);
    ctx.fillStyle = "rgba(0,255,225,"+st.a+")";
    ctx.fill();
  });
}

/* 🟥 EDGE WARNING GLOW */

function drawWallWarning(){

  if(!running) return;

  const head = snake[0];
  let dist;

  if(dir.x === 1) dist = canvas.width - wall - head.x;
  if(dir.x === -1) dist = head.x - wall;
  if(dir.y === 1) dist = canvas.height - wall - head.y;
  if(dir.y === -1) dist = head.y - wall;

  if(dist / TILE > WARNING_TILES) return;

  ctx.strokeStyle = "#ff3b3b";
  ctx.lineWidth = 4;
  ctx.shadowBlur = 20;
  ctx.shadowColor = "#ff3b3b";

  if(dir.x === 1)
    ctx.strokeRect(canvas.width-wall, wall, wall, canvas.height-wall*2);

  if(dir.x === -1)
    ctx.strokeRect(0, wall, wall, canvas.height-wall*2);

  if(dir.y === 1)
    ctx.strokeRect(wall, canvas.height-wall, canvas.width-wall*2, wall);

  if(dir.y === -1)
    ctx.strokeRect(wall, 0, canvas.width-wall*2, wall);

  ctx.shadowBlur = 0;
}

/* INIT */

function init(){

  popup.classList.add("hidden");

  snake = [];
  for(let i=0;i<20;i++){
    snake.push({x:160 - i*8, y:200});
  }

  dir = {x:1,y:0};
  nextDir = {x:1,y:0};

  score = 0;
  grow = 0;
  applesEaten = 0;
  running = true;

  scoreEl.textContent = score;

  spawnFood();
  createStars();

  if(audioUnlocked && !muted){
    bgMusic.currentTime = 0;
    bgMusic.play().catch(()=>{});
  }
}

/* 🍎 FOOD */

function spawnFood(){

  const bonus = (applesEaten + 1) % 10 === 0;

  food = {
    x: Math.random() * (canvas.width - wall*2) + wall,
    y: Math.random() * (canvas.height - wall*2) + wall,
    bonus
  };

  playSound(spawnSound);
}

/* 💀 GAME OVER */

function triggerGameOver(){

  running = false;

  playSound(gameOverSound);
  bgMusic.pause();

  finalScoreEl.textContent = "Score: " + score;
  popup.classList.remove("hidden");
}

/* 🔁 RESTART */

function restartGame(){
  init();
}

/* INPUT */

function setDir(newDir){

  if(!running) return;
  if(newDir.x === -dir.x && newDir.y === -dir.y) return;

  nextDir = newDir;
}

document.addEventListener("keydown", e => {

  if(e.key==="ArrowUp"||e.key==="w") setDir({x:0,y:-1});
  if(e.key==="ArrowDown"||e.key==="s") setDir({x:0,y:1});
  if(e.key==="ArrowLeft"||e.key==="a") setDir({x:-1,y:0});
  if(e.key==="ArrowRight"||e.key==="d") setDir({x:1,y:0});
});

/* UPDATE */

function update(){

  updateStars();
  if(!running) return;

  dir = nextDir;

  const head = {
    x: snake[0].x + dir.x * speed,
    y: snake[0].y + dir.y * speed
  };

  if(
    head.x < wall ||
    head.y < wall ||
    head.x > canvas.width - wall ||
    head.y > canvas.height - wall
  ){
    triggerGameOver();
    return;
  }

  for(let i=6;i<snake.length;i++){
    const dx = head.x - snake[i].x;
    const dy = head.y - snake[i].y;
    if(Math.sqrt(dx*dx + dy*dy) < 8){
      triggerGameOver();
      return;
    }
  }

  snake.unshift(head);

  const dx = head.x - food.x;
  const dy = head.y - food.y;

  if(Math.sqrt(dx*dx + dy*dy) < (food.bonus ? 12 : 10)){

    applesEaten++;

    if(food.bonus){
      score += 5;
      grow += 20;
      playSound(bonusSound);
    }else{
      score += 1;
      grow += 10;
      playSound(eatSound);
    }

    if(score > bestScore){
      bestScore = score;
      localStorage.setItem("snakeBest", bestScore);
      bestScoreEl.textContent = bestScore;
    }

    scoreEl.textContent = score;

    spawnFood();
  }

  if(grow > 0) grow--;
  else snake.pop();

  draw();
}

/* DRAW */

function draw(){
  ctx.clearRect(0,0,canvas.width,canvas.height);
  drawStars();
  drawWallWarning();   // ⭐ EDGE GLOW CALLED HERE
  drawSnake();
  drawFood();
}

function drawSnake(){
  snake.forEach((s,i)=>{
    ctx.beginPath();
    ctx.arc(s.x,s.y,i?6:7,0,Math.PI*2);
    ctx.fillStyle = i ? "#00ffe1" : "#7dffea";
    ctx.shadowBlur = 8;
    ctx.shadowColor = "#00ffe1";
    ctx.fill();
  });
  ctx.shadowBlur = 0;
}

function drawFood(){

  ctx.beginPath();
  ctx.arc(food.x, food.y, food.bonus ? 10 : 6, 0, Math.PI*2);

  ctx.fillStyle = food.bonus ? "#ffd300" : "#ff4d6d";
  ctx.shadowBlur = food.bonus ? 20 : 0;
  ctx.shadowColor = "#ffd300";

  ctx.fill();
  ctx.shadowBlur = 0;
}

/* LOOP */

function gameLoop(){
  update();
  requestAnimationFrame(gameLoop);
}

init();
gameLoop();
