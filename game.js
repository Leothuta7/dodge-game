const videoElement = document.getElementById('webcam');
const canvasElement = document.getElementById('gameCanvas');
const canvasCtx = canvasElement.getContext('2d');
const scoreText = document.getElementById('score');
const nicknameInput = document.getElementById('nicknameInput');

// Load Character & Obstacle Images
const playerImg = new Image();
playerImg.src = 'player1.png'; 

const obstacleImg = new Image();
obstacleImg.src = 'obstacle.png'; 

let gameState = 'START'; 

let playerX = 400; 
let targetPlayerX = 400; 
let score = 0;
let playerNickname = '';
let obstacles = [];
let spawnInterval = null;

// Leaderboard Storage (Top 5)
let leaderboard = JSON.parse(localStorage.getItem('dti_leaderboard')) || [];

// Balanced Difficulty Settings
let baseSpeed = 4.5; 
let spawnRate = 950;  
let warningTimer = 0;

// Button Event Listener
canvasElement.addEventListener('click', (event) => {
  const rect = canvasElement.getBoundingClientRect();
  const clickX = event.clientX - rect.left;
  const clickY = event.clientY - rect.top;

  if (gameState === 'START') {
    // Start Button Click Area (Y: 330 to 380)
    if (clickX >= 300 && clickX <= 500 && clickY >= 330 && clickY <= 380) {
      if (nicknameInput.value.trim() === '') {
        alert('กรุณากรอกชื่อของคุณก่อนเริ่มเกม! (Please enter a nickname)');
        return;
      }
      playerNickname = nicknameInput.value.trim();
      startGame();
    }
  } else if (gameState === 'GAMEOVER') {
    // 1. Play Again with Same Name Button (Left: X: 190 to 390, Y: 460 to 510)
    if (clickX >= 190 && clickX <= 390 && clickY >= 460 && clickY <= 510) {
      startGame();
    }
    // 2. New Player Button (Right: X: 410 to 610, Y: 460 to 510)
    else if (clickX >= 410 && clickX <= 610 && clickY >= 460 && clickY <= 510) {
      resetToStartScreen();
    }
  }
});

function startGame() {
  score = 0;
  obstacles = [];
  baseSpeed = 4.5;
  spawnRate = 950;
  warningTimer = 0;
  scoreText.innerText = score;
  gameState = 'PLAYING';

  // Hide nickname input while playing
  nicknameInput.style.display = 'none';

  resetSpawner();
}

function resetToStartScreen() {
  gameState = 'START';
  nicknameInput.value = '';
  nicknameInput.style.display = 'block';
  nicknameInput.focus();
}

function resetSpawner() {
  if (spawnInterval) clearInterval(spawnInterval);
  spawnInterval = setInterval(createObstacle, spawnRate);
}

function createObstacle() {
  if (gameState !== 'PLAYING') return;
  obstacles.push({
    x: Math.random() * (canvasElement.width - 50),
    y: -50,
    speed: baseSpeed + Math.random() * 1.5,
    size: 50
  });
}

function triggerGameOver() {
  gameState = 'GAMEOVER';
  if (spawnInterval) clearInterval(spawnInterval);
  
  // Save Score to Leaderboard
  saveScore(playerNickname, score);
}

function saveScore(name, newScore) {
  leaderboard.push({ name: name, score: newScore });
  leaderboard.sort((a, b) => b.score - a.score);
  leaderboard = leaderboard.slice(0, 5);
  localStorage.setItem('dti_leaderboard', JSON.stringify(leaderboard));
}

function updateGame() {
  canvasCtx.clearRect(0, 0, canvasElement.width, canvasElement.height);

  // Smooth movement interpolation
  playerX += (targetPlayerX - playerX) * 0.25;

  if (gameState === 'START') {
    drawStartScreen();
  } 
  else if (gameState === 'PLAYING') {
    // Draw Player Image (Size: 60x60)
    const playerSize = 60;
    const playerY = 520;

    canvasCtx.shadowBlur = 10;
    canvasCtx.shadowColor = 'rgba(0, 255, 204, 0.5)';
    
    if (playerImg.complete && playerImg.naturalWidth !== 0) {
      canvasCtx.drawImage(playerImg, playerX - playerSize / 2, playerY, playerSize, playerSize);
    } else {
      canvasCtx.fillStyle = '#fc8600';
      canvasCtx.beginPath();
      canvasCtx.roundRect(playerX - 30, playerY, 60, 30, 8);
      canvasCtx.fill();
    }

    // Draw & Update Obstacle Images
    canvasCtx.shadowBlur = 8;
    canvasCtx.shadowColor = 'rgba(255, 0, 85, 0.5)';

    for (let i = obstacles.length - 1; i >= 0; i--) {
      let obs = obstacles[i];
      obs.y += obs.speed;
      
      if (obstacleImg.complete && obstacleImg.naturalWidth !== 0) {
        canvasCtx.drawImage(obstacleImg, obs.x, obs.y, obs.size, obs.size);
      } else {
        canvasCtx.fillStyle = '#ffffff';
        canvasCtx.beginPath();
        canvasCtx.roundRect(obs.x, obs.y, obs.size, obs.size, 6);
        canvasCtx.fill();
      }

      canvasCtx.shadowBlur = 0;

      // Collision Check
      const padding = 8;
      if (
        obs.y + obs.size - padding >= playerY &&
        obs.y + padding <= playerY + playerSize &&
        obs.x + obs.size - padding >= playerX - playerSize / 2 &&
        obs.x + padding <= playerX + playerSize / 2
      ) {
        triggerGameOver();
        break;
      }

      // Scoring & Moderate Difficulty Scaling
      if (obs.y > canvasElement.height) {
        obstacles.splice(i, 1);
        score += 10;
        scoreText.innerText = score;

        if (score > 0 && score % 50 === 0) {
          if (baseSpeed < 11) baseSpeed += 1.0;
          if (spawnRate > 400) {
            spawnRate -= 60;
            resetSpawner();
          }
          warningTimer = 90; 
        }
      }
    }

    if (warningTimer > 0) {
      drawSpeedWarning();
      warningTimer--;
    }
  } 
  else if (gameState === 'GAMEOVER') {
    drawGameOverScreen();
  }

  requestAnimationFrame(updateGame);
}

// Visual Overlays & Leaderboard Rendering
function drawSpeedWarning() {
  canvasCtx.shadowBlur = 0;
  canvasCtx.fillStyle = 'rgba(255, 204, 0, 0.95)';
  canvasCtx.font = 'bold 26px sans-serif';
  canvasCtx.textAlign = 'center';
  canvasCtx.fillText('⚠️ ความเร็วเพิ่มขึ้น! SPEED UP!', 400, 100);
}

function drawStartScreen() {
  canvasCtx.shadowBlur = 0;
  canvasCtx.fillStyle = 'rgba(0, 0, 0, 0.8)';
  canvasCtx.fillRect(0, 0, canvasElement.width, canvasElement.height);

  canvasCtx.fillStyle = '#00ffcc';
  canvasCtx.font = 'bold 34px sans-serif';
  canvasCtx.textAlign = 'center';
  canvasCtx.fillText('DTI Motion Dodge Game', 400, 150);

  canvasCtx.fillStyle = '#ffffff';
  canvasCtx.font = '18px sans-serif';
  canvasCtx.fillText('เอียงหัวซ้าย-ขวา เพื่อหลบสิ่งกีดขวาง', 400, 190);
  
  canvasCtx.fillStyle = '#e6edf3';
  canvasCtx.font = '16px sans-serif';
  canvasCtx.fillText('ป้อนชื่อของคุณเพื่อเริ่มเล่น:', 400, 240);

  // Start Button
  canvasCtx.fillStyle = '#00ffcc';
  canvasCtx.beginPath();
  canvasCtx.roundRect(300, 330, 200, 50, 10);
  canvasCtx.fill();

  canvasCtx.fillStyle = '#000000';
  canvasCtx.font = 'bold 20px sans-serif';
  canvasCtx.fillText('เริ่มเกม (START)', 400, 362);

  // Render Leaderboard on Start Screen
  drawLeaderboard(400, 420);
}

function drawGameOverScreen() {
  canvasCtx.shadowBlur = 0;
  canvasCtx.fillStyle = 'rgba(0, 0, 0, 0.85)';
  canvasCtx.fillRect(0, 0, canvasElement.width, canvasElement.height);

  canvasCtx.fillStyle = '#ff0055';
  canvasCtx.font = 'bold 40px sans-serif';
  canvasCtx.textAlign = 'center';
  canvasCtx.fillText('GAME OVER', 400, 130);

  canvasCtx.fillStyle = '#ffffff';
  canvasCtx.font = '22px sans-serif';
  canvasCtx.fillText(`ผู้เล่น: ${playerNickname} | คะแนน: ${score} คะแนน`, 400, 175);

  // Render Top 5 Leaderboard
  drawLeaderboard(400, 220);

  // Button 1: Play Again with Same Name (Left side)
  canvasCtx.fillStyle = '#00ffcc';
  canvasCtx.beginPath();
  canvasCtx.roundRect(190, 460, 200, 50, 10);
  canvasCtx.fill();

  canvasCtx.fillStyle = '#000000';
  canvasCtx.font = 'bold 18px sans-serif';
  canvasCtx.fillText('เล่นอีกครั้ง (REPLAY)', 290, 492);

  // Button 2: Switch / New Player (Right side)
  canvasCtx.fillStyle = '#ffcc00';
  canvasCtx.beginPath();
  canvasCtx.roundRect(410, 460, 200, 50, 10);
  canvasCtx.fill();

  canvasCtx.fillStyle = '#000000';
  canvasCtx.font = 'bold 18px sans-serif';
  canvasCtx.fillText('เปลี่ยนผู้เล่นใหม่', 510, 492);
}

function drawLeaderboard(startX, startY) {
  canvasCtx.fillStyle = '#00ffcc';
  canvasCtx.font = 'bold 18px sans-serif';
  canvasCtx.textAlign = 'center';
  canvasCtx.fillText('🏆 TOP 5 LEADERBOARD 🏆', startX, startY);

  if (leaderboard.length === 0) {
    canvasCtx.fillStyle = '#8b949e';
    canvasCtx.font = '16px sans-serif';
    canvasCtx.fillText('ยังไม่มีประวัติคะแนน', startX, startY + 30);
    return;
  }

  canvasCtx.font = '16px sans-serif';
  leaderboard.forEach((entry, index) => {
    canvasCtx.fillStyle = index === 0 ? '#ffd700' : '#ffffff';
    const text = `${index + 1}. ${entry.name} - ${entry.score} คะแนน`;
    canvasCtx.fillText(text, startX, startY + 30 + (index * 24));
  });
}

// MediaPipe Setup
function onResults(results) {
  if (results.multiFaceLandmarks && results.multiFaceLandmarks.length > 0) {
    const noseX = results.multiFaceLandmarks[0][1].x; 
    targetPlayerX = noseX * canvasElement.width; 
  }
}

const faceMesh = new FaceMesh({
  locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/face_mesh/${file}`
});

faceMesh.setOptions({
  maxNumFaces: 1,
  refineLandmarks: false,
  minDetectionConfidence: 0.5,
  minTrackingConfidence: 0.5
});

faceMesh.onResults(onResults);

const camera = new Camera(videoElement, {
  onFrame: async () => {
    await faceMesh.send({ image: videoElement });
  },
  width: 800,
  height: 600
});
camera.start();

updateGame();