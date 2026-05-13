const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const scoreEl = document.getElementById('score-val');
const levelEl = document.getElementById('level-val');
const gameOverEl = document.getElementById('game-over');
const startMenuEl = document.getElementById('start-menu');
const finalScoreEl = document.getElementById('final-score');
const flashOverlay = document.getElementById('flash-overlay');

let gameWidth, gameHeight;
let score = 0;
let level = 1;
let isGameOver = true;
let isGameStarted = false;
let animationId;

// Game Settings
const PLAYER_SIZE = 40;
const COLLECTIBLE_SIZE = 35;
const ENEMY_SIZE = 35;
const INITIAL_ENEMY_COUNT = 2;
const BASE_PLAYER_SPEED = 5;

// State
const keys = {};
let wizard = {
    x: 0,
    y: 0,
    size: PLAYER_SIZE,
    emoji: '🧙‍♂️',
    speed: BASE_PLAYER_SPEED
};

let hoodedFigures = [];
let chasers = [];
let particles = [];

class Particle {
    constructor(x, y, color) {
        this.x = x;
        this.y = y;
        this.size = Math.random() * 5 + 2;
        this.speedX = (Math.random() - 0.5) * 10;
        this.speedY = (Math.random() - 0.5) * 10;
        this.color = color;
        this.life = 1.0;
        this.decay = Math.random() * 0.02 + 0.02;
    }
    update() {
        this.x += this.speedX;
        this.y += this.speedY;
        this.life -= this.decay;
    }
    draw() {
        ctx.globalAlpha = this.life;
        ctx.fillStyle = this.color;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1.0;
    }
}

function init() {
    resize();
    // Don't start loop yet
}

function startGame() {
    isGameStarted = true;
    isGameOver = false;
    startMenuEl.style.display = 'none';
    resetGameState();
    spawnHoodedFigures(5);
    spawnChasers(INITIAL_ENEMY_COUNT);
    gameLoop();
}

function resize() {
    gameWidth = window.innerWidth;
    gameHeight = window.innerHeight;
    canvas.width = gameWidth;
    canvas.height = gameHeight;
    
    // Position wizard in center
    if (!isGameOver) {
        wizard.x = gameWidth / 2;
        wizard.y = gameHeight / 2;
    }
}

function resetGameState() {
    score = 0;
    level = 1;
    isGameOver = false;
    hoodedFigures = [];
    chasers = [];
    scoreEl.innerText = score;
    levelEl.innerText = level;
    gameOverEl.style.display = 'none';
    wizard.x = gameWidth / 2;
    wizard.y = gameHeight / 2;
}

function spawnHoodedFigures(count) {
    for (let i = 0; i < count; i++) {
        hoodedFigures.push({
            x: Math.random() * (gameWidth - 40) + 20,
            y: Math.random() * (gameHeight - 40) + 20,
            emoji: '👤',
            size: COLLECTIBLE_SIZE
        });
    }
}

function spawnChasers(count) {
    for (let i = 0; i < count; i++) {
        // Spawn away from player
        let rx, ry;
        do {
            rx = Math.random() * gameWidth;
            ry = Math.random() * gameHeight;
        } while (Math.hypot(rx - wizard.x, ry - wizard.y) < 300);

        chasers.push({
            x: rx,
            y: ry,
            emoji: '🧟‍♂️', // Bald green person
            size: ENEMY_SIZE,
            speed: 1.5 + (level * 0.2)
        });
    }
}

window.addEventListener('keydown', (e) => keys[e.key.toLowerCase()] = true);
window.addEventListener('keyup', (e) => keys[e.key.toLowerCase()] = false);
window.addEventListener('resize', resize);

function update() {
    if (isGameOver) return;

    // Movement
    if (keys['w'] || keys['arrowup']) wizard.y -= wizard.speed;
    if (keys['s'] || keys['arrowdown']) wizard.y += wizard.speed;
    if (keys['a'] || keys['arrowleft']) wizard.x -= wizard.speed;
    if (keys['d'] || keys['arrowright']) wizard.x += wizard.speed;

    // Boundary checks
    wizard.x = Math.max(wizard.size/2, Math.min(gameWidth - wizard.size/2, wizard.x));
    wizard.y = Math.max(wizard.size/2, Math.min(gameHeight - wizard.size/2, wizard.y));

    // Update Hooded Figures (Collectibles)
    for (let i = hoodedFigures.length - 1; i >= 0; i--) {
        const h = hoodedFigures[i];
        const dist = Math.hypot(wizard.x - h.x, wizard.y - h.y);
        
        if (dist < (wizard.size + h.size) / 2) {
            // Particles
            for(let p=0; p<15; p++) particles.push(new Particle(h.x, h.y, '#7d5fff'));
            
            hoodedFigures.splice(i, 1);
            score++;
            scoreEl.innerText = score;
            
            // Spawn a replacement
            spawnHoodedFigures(1);

            // Level Up logic
            if (score % 5 === 0) {
                levelUp();
            }
        }
    }

    // Update Particles
    for (let i = particles.length - 1; i >= 0; i--) {
        particles[i].update();
        if (particles[i].life <= 0) particles.splice(i, 1);
    }

    // Update Chasers (Enemies)
    for (let chaser of chasers) {
        const angle = Math.atan2(wizard.y - chaser.y, wizard.x - chaser.x);
        chaser.x += Math.cos(angle) * chaser.speed;
        chaser.y += Math.sin(angle) * chaser.speed;

        const dist = Math.hypot(wizard.x - chaser.x, wizard.y - chaser.y);
        if (dist < (wizard.size + chaser.size) / 2 - 5) {
            endGame();
        }
    }
}

function levelUp() {
    level++;
    levelEl.innerText = level;
    
    // Increase speed and number of chasers
    spawnChasers(1);
    chasers.forEach(c => c.speed += 0.3);

    // Visual feedback
    flashOverlay.style.animation = 'none';
    void flashOverlay.offsetWidth; // trigger reflow
    flashOverlay.style.animation = 'flash 0.5s ease-out';
}

function endGame() {
    isGameOver = true;
    finalScoreEl.innerText = score;
    gameOverEl.style.display = 'flex';
    cancelAnimationFrame(animationId);
}

function restartGame() {
    isGameOver = false;
    gameOverEl.style.display = 'none';
    resetGameState();
    spawnHoodedFigures(5);
    spawnChasers(INITIAL_ENEMY_COUNT);
    gameLoop();
}

function draw() {
    ctx.clearRect(0, 0, gameWidth, gameHeight);

    // Draw grid background (subtle)
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.03)';
    ctx.lineWidth = 1;
    const gridSize = 50;
    for (let x = 0; x < gameWidth; x += gridSize) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, gameHeight);
        ctx.stroke();
    }
    for (let y = 0; y < gameHeight; y += gridSize) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(gameWidth, y);
        ctx.stroke();
    }

    // Draw hooded figures
    ctx.font = `${COLLECTIBLE_SIZE}px serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let h of hoodedFigures) {
        ctx.shadowBlur = 10;
        ctx.shadowColor = 'rgba(255, 255, 255, 0.2)';
        ctx.fillText(h.emoji, h.x, h.y);
    }

    // Draw chasers
    ctx.font = `${ENEMY_SIZE}px serif`;
    for (let c of chasers) {
        ctx.shadowBlur = 15;
        ctx.shadowColor = 'rgba(0, 255, 0, 0.3)';
        ctx.fillText(c.emoji, c.x, c.y);
    }

    // Draw wizard
    ctx.font = `${wizard.size}px serif`;
    ctx.shadowBlur = 20;
    ctx.shadowColor = 'rgba(125, 95, 255, 0.8)';
    ctx.fillText(wizard.emoji, wizard.x, wizard.y);
    
    // Draw particles
    ctx.shadowBlur = 0;
    for (let p of particles) p.draw();
}

function gameLoop() {
    update();
    draw();
    if (!isGameOver) {
        animationId = requestAnimationFrame(gameLoop);
    }
}

// Start the game
init();
