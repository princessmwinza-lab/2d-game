import { useEffect, useRef, useState } from 'react';
import { gameAudio } from '../lib/audio';
import { GAME_WIDTH, GAME_HEIGHT } from '../lib/constants';
import { Player, Enemy, Bullet, PowerUp, Particle, Star, WeaponType, PermanentUpgrade, EnemyType, PowerUpType } from '../types';
import HUD from './HUD';
import { Sparkles, Trophy, Sword, RefreshCw, ChevronRight } from 'lucide-react';

interface GameCanvasProps {
  upgrades: PermanentUpgrade[];
  onGameFinished: (finalScore: number, bossesKilled: number, maxMultiplier: number) => void;
  isMuted: boolean;
  onMuteToggle: () => void;
}

export default function GameCanvas({
  upgrades,
  onGameFinished,
  isMuted,
  onMuteToggle,
}: GameCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Core visual state to trigger HUD renders (via React)
  const [hudState, setHudState] = useState({
    health: 3,
    maxHealth: 3,
    shield: 0,
    score: 0,
    credits: 0,
    multiplier: 1,
    comboStreak: 0,
    weaponType: 'SINGLE' as WeaponType,
    weaponCooldown: 0,
  });

  const [isPaused, setIsPaused] = useState(false);
  const [showSaveScoreModal, setShowSaveScoreModal] = useState(false);
  const [pilotName, setPilotName] = useState('');

  // Permanent stat multipliers from upgrades list
  const getUpgradeLevel = (id: string) => upgrades.find((u) => u.id === id)?.level || 0;
  
  const healthUpgrade = getUpgradeLevel('health');
  const fireRateUpgrade = getUpgradeLevel('firerate');
  const damageUpgrade = getUpgradeLevel('damage');
  const magnetUpgrade = getUpgradeLevel('magnet');

  // Game values adjusted based on upgrade levels
  const maxPlayerHealth = 3 + healthUpgrade;
  const baseShootCooldown = Math.max(12, 28 - fireRateUpgrade * 3.5); // lower frames is faster recharge
  const playerDamage = 1 + damageUpgrade * 0.2;
  const magnetRadius = 60 + magnetUpgrade * 45;

  // Refs to keep values readable inside the animation frame loop without stale closures
  const stateRef = useRef({
    player: {
      x: GAME_WIDTH / 2,
      y: GAME_HEIGHT - 100,
      width: 44,
      height: 44,
      speed: 7.5,
      targetX: GAME_WIDTH / 2,
      targetY: GAME_HEIGHT - 100,
      health: maxPlayerHealth,
      maxHealth: maxPlayerHealth,
      shield: 0,
      shieldMax: 180, // frames (3 seconds)
      score: 0,
      credits: 0,
      multiplier: 1,
      comboStreak: 0,
      shootCooldown: 0,
      weaponType: 'SINGLE' as WeaponType,
      weaponCooldown: 0,
    } as Player,
    enemies: [] as Enemy[],
    bullets: [] as Bullet[],
    powerups: [] as PowerUp[],
    particles: [] as Particle[],
    stars: [] as Star[],
    bossActive: false,
    bossHealth: 0,
    bossMaxHealth: 0,
    waveCount: 0,
    spawnTimer: 0,
    bossSpawnTimer: 0,
    screenShake: { x: 0, y: 0, duration: 0, intensity: 0 },
    keys: {} as Record<string, boolean>,
    frameId: 0,
    lastTime: 0,
    isMobileTouch: false,
    highestMultiplier: 1,
    bossesKilled: 0,
    runCoinsEarned: 0,
  });

  // Track pointer movements
  const handlePointer = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const scale = Math.min(canvas.width / GAME_WIDTH, canvas.height / GAME_HEIGHT);
    const offsetX = (canvas.width - GAME_WIDTH * scale) / 2;
    const offsetY = (canvas.height - GAME_HEIGHT * scale) / 2;

    const gameX = (clientX - rect.left - offsetX) / scale;
    const gameY = (clientY - rect.top - offsetY) / scale;

    // Constrain position to actual bounds
    stateRef.current.player.targetX = Math.max(30, Math.min(GAME_WIDTH - 30, gameX));
    stateRef.current.player.targetY = Math.max(GAME_HEIGHT / 2, Math.min(GAME_HEIGHT - 35, gameY));
  };

  // Keyboard Event Listeners for backup
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      stateRef.current.keys[e.key.toLowerCase()] = true;
      if (e.key === ' ' || e.key === 'q' || e.key === 'e') {
        e.preventDefault(); // Stop window scroll-down on space
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      stateRef.current.keys[e.key.toLowerCase()] = false;
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, []);

  // Set up stars layers (background parallax)
  useEffect(() => {
    const tempStars: Star[] = [];
    const colors = ['#ffffff', '#a5f3fc', '#e0f2fe', '#fef08a'];
    for (let i = 0; i < 90; i++) {
      tempStars.push({
        x: Math.random() * GAME_WIDTH,
        y: Math.random() * GAME_HEIGHT,
        size: Math.random() * 2 + 0.5,
        speed: Math.random() * 2 + 0.5,
        color: colors[Math.floor(Math.random() * colors.length)],
      });
    }
    stateRef.current.stars = tempStars;
  }, []);

  // Web Audio Context setup and Music Launching on mount
  useEffect(() => {
    gameAudio.initCtx();
    gameAudio.startMusic();
    return () => {
      gameAudio.stopMusic();
    };
  }, [isMuted]);

  // Main Canvas lifecycle
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Handle high density resizing
    const resizeCanvas = () => {
      const parent = containerRef.current;
      if (!parent) return;

      const size = Math.min(parent.clientWidth, parent.clientHeight, 850);
      canvas.width = size;
      canvas.height = size;
    };

    resizeCanvas();
    const resizeObserver = new ResizeObserver(() => resizeCanvas());
    if (containerRef.current) {
      resizeObserver.observe(containerRef.current);
    }

    // TRIGGER SCREEN SHAKE
    const triggerShake = (intensity: number, duration: number) => {
      stateRef.current.screenShake = { x: 0, y: 0, duration, intensity };
    };

    // SPAWN PARTICLES
    const spawnExplosionParticles = (x: number, y: number, color: string, count: number = 8, speedBoost: number = 1.5) => {
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const velocity = (Math.random() * 4 + 2) * speedBoost;
        stateRef.current.particles.push({
          id: Math.random().toString(),
          x,
          y,
          vx: Math.cos(angle) * velocity,
          vy: Math.sin(angle) * velocity,
          radius: Math.random() * 3 + 1,
          color,
          alpha: 1,
          decay: Math.random() * 0.02 + 0.015,
        });
      }
    };

    // MAIN GAME LOOP FANCY RENDERER
    const gameLoop = (timestamp: number) => {
      if (isPaused || showSaveScoreModal) {
        stateRef.current.frameId = requestAnimationFrame(gameLoop);
        return;
      }

      const { player, enemies, bullets, powerups, particles, stars, screenShake } = stateRef.current;

      // Handle Screen Shake calculation
      if (screenShake.duration > 0) {
        screenShake.x = (Math.random() - 0.5) * screenShake.intensity;
        screenShake.y = (Math.random() - 0.5) * screenShake.intensity;
        screenShake.duration--;
      } else {
        screenShake.x = 0;
        screenShake.y = 0;
      }

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // ASPECT RATIO TRANSLATION MATRIX
      const scale = Math.min(canvas.width / GAME_WIDTH, canvas.height / GAME_HEIGHT);
      const offsetX = (canvas.width - GAME_WIDTH * scale) / 2;
      const offsetY = (canvas.height - GAME_HEIGHT * scale) / 2;

      ctx.save();
      ctx.translate(offsetX + screenShake.x, offsetY + screenShake.y);
      ctx.scale(scale, scale);

      // BOUNDS CLIPPING
      ctx.strokeStyle = '#27272a';
      ctx.lineWidth = 2;
      ctx.strokeRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

      // 1. ANIMATE & DRAW STARS
      stars.forEach((star) => {
        star.y += star.speed;
        if (star.y > GAME_HEIGHT) {
          star.y = 0;
          star.x = Math.random() * GAME_WIDTH;
        }
        ctx.fillStyle = star.color;
        ctx.beginPath();
        ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
        ctx.fill();
      });

      // 2. DETECT CORE MOVEMENT INPUTS (KEYBOARD OR EMBED TOUCH DRIFTING)
      const keys = stateRef.current.keys;
      let moveSpeed = player.speed;
      if (keys['w'] || keys['arrowup']) player.y -= moveSpeed;
      if (keys['s'] || keys['arrowdown']) player.y += moveSpeed;
      if (keys['a'] || keys['arrowleft']) player.x -= moveSpeed;
      if (keys['d'] || keys['arrowright']) player.x += moveSpeed;

      // Soft interpolation if pointer/mouse action is active
      if (stateRef.current.isMobileTouch) {
        player.x += (player.targetX - player.x) * 0.24;
        player.y += (player.targetY - player.y) * 0.24;
      }

      // Keep inside boundary walls safely
      player.x = Math.max(22, Math.min(GAME_WIDTH - 22, player.x));
      player.y = Math.max(GAME_HEIGHT / 2, Math.min(GAME_HEIGHT - 22, player.y));

      // 3. ENGINES FLAME VFX
      if (Math.random() > 0.3) {
        stateRef.current.particles.push({
          id: Math.random().toString(),
          x: player.x,
          y: player.y + 20,
          vx: (Math.random() - 0.5) * 2,
          vy: Math.random() * 3 + 3,
          radius: Math.random() * 2.5 + 1,
          color: player.shield > 0 ? '#38bdf8' : '#f43f5e',
          alpha: 0.8,
          decay: 0.04,
        });
      }

      // 4. WEAPON AUTO-FIRING SCHEDULING
      if (player.shootCooldown > 0) {
        player.shootCooldown--;
      } else {
        // Fire player weapons!
        gameAudio.playLaser();
        const laserDmg = playerDamage;

        const spawnBullet = (bx: number, by: number, vx: number, vy: number) => {
          bullets.push({
            id: Math.random().toString(),
            x: bx,
            y: by,
            vx,
            vy,
            radius: 4,
            isPlayerOwned: true,
            damage: laserDmg,
            color: '#34d399',
          });
        };

        if (player.weaponType === 'SINGLE') {
          spawnBullet(player.x, player.y - 18, 0, -11);
        } else if (player.weaponType === 'DOUBLE') {
          spawnBullet(player.x - 12, player.y - 12, 0, -11);
          spawnBullet(player.x + 12, player.y - 12, 0, -11);
        } else if (player.weaponType === 'TRIPLE') {
          spawnBullet(player.x - 14, player.y - 10, -2, -10.5);
          spawnBullet(player.x, player.y - 18, 0, -11);
          spawnBullet(player.x + 14, player.y - 10, 2, -10.5);
        } else if (player.weaponType === 'OVERDRIVE') {
          spawnBullet(player.x - 6, player.y - 16, 0, -14);
          spawnBullet(player.x + 6, player.y - 16, 0, -14);
        }

        // Set cooldown. Overdrive features half cooldown!
        const modifier = player.weaponType === 'OVERDRIVE' ? 0.35 : 1;
        player.shootCooldown = Math.max(3, baseShootCooldown * modifier);
      }

      // Handle weapon countdown
      if (player.weaponType !== 'SINGLE') {
        player.weaponCooldown--;
        if (player.weaponCooldown <= 0) {
          player.weaponType = 'SINGLE';
        }
      }

      // Handle Shield Countdown
      if (player.shield > 0) {
        player.shield--;
      }

      // 5. DRAW PLAYER VESSEL
      ctx.save();
      ctx.shadowBlur = 15;
      ctx.shadowColor = player.shield > 0 ? '#22d3ee' : '#34d399';

      // Neon body shape
      ctx.strokeStyle = '#10b981';
      ctx.fillStyle = '#064e3b';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(player.x, player.y - 20); // Top tip
      ctx.lineTo(player.x - 20, player.y + 16); // Bottom right wing
      ctx.lineTo(player.x - 8, player.y + 10); // Wing notch
      ctx.lineTo(player.x + 8, player.y + 10); // Wing notch
      ctx.lineTo(player.x + 20, player.y + 16); // Bottom left wing
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Cockpit Glow
      ctx.fillStyle = '#34d399';
      ctx.beginPath();
      ctx.moveTo(player.x, player.y - 12);
      ctx.lineTo(player.x - 6, player.y + 2);
      ctx.lineTo(player.x + 6, player.y + 2);
      ctx.closePath();
      ctx.fill();

      // Wing Cannons
      ctx.fillStyle = '#a7f3d0';
      ctx.fillRect(player.x - 14, player.y, 3, 8);
      ctx.fillRect(player.x + 11, player.y, 3, 8);

      // Render Force Shield Ring if active
      if (player.shield > 0) {
        ctx.strokeStyle = '#22d3ee';
        ctx.fillStyle = 'rgba(34, 211, 238, 0.12)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(player.x, player.y - 2, 34, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();

      // 6. DETECT ENEMY SPAWNS
      stateRef.current.spawnTimer++;
      const currentWaveMultiplier = 1 + Math.floor(player.score / 2500) * 0.22;

      // Spawners logic
      if (stateRef.current.spawnTimer >= Math.max(30, 90 / currentWaveMultiplier)) {
        stateRef.current.spawnTimer = 0;
        stateRef.current.waveCount++;

        // Random types based on progression
        const roll = Math.random();
        let nameType: EnemyType = 'BASIC';
        let hp = 1;
        let speed = 2.5;
        let value = 100;

        if (player.score > 4000 && roll > 0.8) {
          nameType = 'KAMIKAZE';
          hp = 2;
          speed = 4.2;
          value = 250;
        } else if (player.score > 2000 && roll > 0.55) {
          nameType = 'SHOOTER';
          hp = 2.5;
          speed = 1.6;
          value = 200;
        } else if (roll > 0.75) {
          nameType = 'FAST';
          hp = 0.8;
          speed = 4.0;
          value = 150;
        }

        enemies.push({
          id: Math.random().toString(),
          type: nameType,
          x: Math.random() * (GAME_WIDTH - 60) + 30,
          y: -40,
          width: nameType === 'SHOOTER' ? 40 : 32,
          height: nameType === 'SHOOTER' ? 40 : 32,
          speed,
          health: hp * currentWaveMultiplier,
          maxHealth: hp * currentWaveMultiplier,
          scoreValue: value,
          shootCooldown: Math.random() * 80 + 40,
          angle: Math.random() * Math.PI,
        });

        // Trigger Elite Boss if score hits targets and boss isn't already flying
        if (!stateRef.current.bossActive && player.score > 0 && Math.floor(player.score / 6000) > stateRef.current.bossesKilled) {
          stateRef.current.bossActive = true;
          const hpBoss = 35 + stateRef.current.bossesKilled * 15;
          stateRef.current.bossHealth = hpBoss;
          stateRef.current.bossMaxHealth = hpBoss;

          enemies.push({
            id: 'BOSS_SHIPS',
            type: 'BOSS',
            x: GAME_WIDTH / 2,
            y: -100,
            width: 90,
            height: 70,
            speed: 1.2,
            health: hpBoss,
            maxHealth: hpBoss,
            scoreValue: 1500,
            shootCooldown: 40,
            angle: 0,
          });
          gameAudio.playLevelUp(); // Alarm note
        }
      }

      // 7. HANDLE ENEMIES & DRAW
      for (let i = enemies.length - 1; i >= 0; i--) {
        const enemy = enemies[i];

        // Hit vibration shaking
        if (enemy.shakeAmount && enemy.shakeAmount > 0) {
          enemy.shakeAmount -= 0.6;
        }

        // Behavior / Path Movement AI
        if (enemy.type === 'BASIC') {
          enemy.y += enemy.speed;
        } else if (enemy.type === 'FAST') {
          enemy.y += enemy.speed;
          enemy.x += Math.sin(enemy.y * 0.05) * 1.5;
        } else if (enemy.type === 'SHOOTER') {
          enemy.y += enemy.speed;
          enemy.x += Math.sin(enemy.y * 0.02) * 2;
          
          // periodic shooting
          enemy.shootCooldown--;
          if (enemy.shootCooldown <= 0) {
            enemy.shootCooldown = 110 + Math.random() * 40;
            bullets.push({
              id: Math.random().toString(),
              x: enemy.x,
              y: enemy.y + 15,
              vx: 0,
              vy: 5.5,
              radius: 4.5,
              isPlayerOwned: false,
              damage: 1,
              color: '#d946ef', // plasma magenta
            });
            gameAudio.playEnemyLaser();
          }
        } else if (enemy.type === 'KAMIKAZE') {
          // target player's general coordinates
          const dx = player.x - enemy.x;
          enemy.x += Math.sign(dx) * 1.5;
          enemy.y += enemy.speed;
        } else if (enemy.type === 'BOSS') {
          // Slide in, then loop side-to-side
          if (enemy.y < 120) {
            enemy.y += enemy.speed * 2;
          } else {
            enemy.angle += 0.015;
            enemy.x = GAME_WIDTH / 2 + Math.sin(enemy.angle) * 250;
            
            // spits circular spreads!
            enemy.shootCooldown--;
            if (enemy.shootCooldown <= 0) {
              enemy.shootCooldown = 60 - Math.min(25, stateRef.current.bossesKilled * 3);
              const count = 8;
              for (let k = 0; k < count; k++) {
                const bulletAngle = (k / count) * Math.PI * 2 + (enemy.angle * 0.8);
                bullets.push({
                  id: Math.random().toString(),
                  x: enemy.x,
                  y: enemy.y + 10,
                  vx: Math.cos(bulletAngle) * 4.5,
                  vy: Math.sin(bulletAngle) * 4.5,
                  radius: 5,
                  isPlayerOwned: false,
                  damage: 1,
                  color: '#fa5252',
                });
              }
              gameAudio.playEnemyLaser();
            }
          }
        }

        // Draw individual enemy
        ctx.save();
        if (enemy.shakeAmount && enemy.shakeAmount > 0) {
          ctx.translate((Math.random() - 0.5) * enemy.shakeAmount, (Math.random() - 0.5) * enemy.shakeAmount);
        }

        ctx.shadowBlur = 10;
        if (enemy.type === 'BASIC') {
          ctx.strokeStyle = '#22c55e'; // Lime
          ctx.fillStyle = '#052e16';
          ctx.shadowColor = '#22c55e';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(enemy.x, enemy.y + 14);
          ctx.lineTo(enemy.x - 14, enemy.y - 12);
          ctx.lineTo(enemy.x, enemy.y - 4);
          ctx.lineTo(enemy.x + 14, enemy.y - 12);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        } else if (enemy.type === 'FAST') {
          ctx.strokeStyle = '#eab308'; // Amber gold scout
          ctx.fillStyle = '#422006';
          ctx.shadowColor = '#eab308';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(enemy.x, enemy.y + 16);
          ctx.lineTo(enemy.x - 10, enemy.y - 10);
          ctx.lineTo(enemy.x, enemy.y - 1);
          ctx.lineTo(enemy.x + 10, enemy.y - 10);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        } else if (enemy.type === 'SHOOTER') {
          ctx.strokeStyle = '#c084fc'; // Purple fighter
          ctx.fillStyle = '#3b0764';
          ctx.shadowColor = '#c084fc';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(enemy.x, enemy.y - 15);
          ctx.lineTo(enemy.x - 18, enemy.y - 5);
          ctx.lineTo(enemy.x - 14, enemy.y + 15);
          ctx.lineTo(enemy.x, enemy.y);
          ctx.lineTo(enemy.x + 14, enemy.y + 15);
          ctx.lineTo(enemy.x + 18, enemy.y - 5);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        } else if (enemy.type === 'KAMIKAZE') {
          // pulsing alarm look
          ctx.strokeStyle = '#ef4444';
          ctx.fillStyle = '#450a0a';
          ctx.shadowColor = '#ef4444';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(enemy.x, enemy.y, 14, 0, Math.PI * 2);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          
          // Inner glowing red core
          ctx.fillStyle = '#f87171';
          ctx.beginPath();
          ctx.arc(enemy.x, enemy.y, 7 + Math.sin(timestamp * 0.01) * 3, 0, Math.PI * 2);
          ctx.fill();
        } else if (enemy.type === 'BOSS') {
          // Colossal Boss UI
          ctx.strokeStyle = '#f87171';
          ctx.fillStyle = '#5c1d1d';
          ctx.shadowColor = '#ef4444';
          ctx.shadowBlur = 18;
          ctx.lineWidth = 4;
          
          // Complex warship hull representation
          ctx.beginPath();
          ctx.moveTo(enemy.x, enemy.y + 35);
          ctx.lineTo(enemy.x - 45, enemy.y + 5);
          ctx.lineTo(enemy.x - 40, enemy.y - 30);
          ctx.lineTo(enemy.x - 15, enemy.y - 20);
          ctx.lineTo(enemy.x, enemy.y - 32);
          ctx.lineTo(enemy.x + 15, enemy.y - 20);
          ctx.lineTo(enemy.x + 40, enemy.y - 30);
          ctx.lineTo(enemy.x + 45, enemy.y + 5);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // Core pulsing power grid
          ctx.fillStyle = '#ef4444';
          ctx.beginPath();
          ctx.arc(enemy.x, enemy.y, 12, 0, Math.PI * 2);
          ctx.fill();

          // Float health slider
          ctx.restore(); // Exit shake translation context cleanly for HUD labels
          ctx.save();
          const percent = (stateRef.current.bossHealth / stateRef.current.bossMaxHealth) * 100;
          ctx.fillStyle = 'rgba(0,0,0,0.7)';
          ctx.fillRect(enemy.x - 50, enemy.y - 48, 100, 6);
          ctx.fillStyle = '#ef4444';
          ctx.fillRect(enemy.x - 50, enemy.y - 48, percent, 6);
          ctx.strokeStyle = '#3f3f46';
          ctx.lineWidth = 1;
          ctx.strokeRect(enemy.x - 50, enemy.y - 48, 100, 6);
        }
        ctx.restore();

        // Check if bounds breached
        if (enemy.y > GAME_HEIGHT + 30) {
          enemies.splice(i, 1);
          if (enemy.type === 'BOSS') {
            stateRef.current.bossActive = false;
          }
          // Breaking lines causes mild combo drop!
          player.comboStreak = 0;
          player.multiplier = 1;
          continue;
        }

        // COLISION CHECK - ENEMY HITS PLAYER SHIP
        const distToPlayer = Math.hypot(player.x - enemy.x, player.y - enemy.y);
        if (distToPlayer < (enemy.width / 2 + 15)) {
          // Collision!
          enemies.splice(i, 1);
          if (enemy.type === 'BOSS') {
            stateRef.current.bossActive = false;
          }

          if (player.shield > 0) {
            player.shield = 0;
            triggerShake(12, 10);
            gameAudio.playHit();
            spawnExplosionParticles(enemy.x, enemy.y, '#22d3ee', 12);
          } else {
            player.health -= 1;
            player.comboStreak = 0;
            player.multiplier = 1;
            triggerShake(24, 18);
            gameAudio.playHit();
            spawnExplosionParticles(player.x, player.y, '#f43f5e', 20, 2);

            // Verify if player perished
            if (player.health <= 0) {
              gameAudio.playGameOver();
              gameAudio.stopMusic();
              setShowSaveScoreModal(true);
            }
          }
        }
      }

      // 8. TICK & DRAW BULLETS
      for (let i = bullets.length - 1; i >= 0; i--) {
        const bullet = bullets[i];
        bullet.x += bullet.vx;
        bullet.y += bullet.vy;

        // Draw bullet line glow
        ctx.save();
        ctx.shadowBlur = 8;
        ctx.shadowColor = bullet.color;
        ctx.fillStyle = bullet.color;
        ctx.beginPath();
        ctx.arc(bullet.x, bullet.y, bullet.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Check out of bounds
        if (bullet.y < -15 || bullet.y > GAME_HEIGHT + 15 || bullet.x < -15 || bullet.x > GAME_WIDTH + 15) {
          bullets.splice(i, 1);
          continue;
        }

        // Bullet Collisions
        if (bullet.isPlayerOwned) {
          // Hits enemy
          for (let j = enemies.length - 1; j >= 0; j--) {
            const enemy = enemies[j];
            const bulletDist = Math.hypot(bullet.x - enemy.x, bullet.y - enemy.y);
            if (bulletDist < (enemy.width / 2 + bullet.radius)) {
              bullets.splice(i, 1); // remove laser beam
              enemy.health -= bullet.damage;
              enemy.shakeAmount = 6;
              gameAudio.playHit();
              spawnExplosionParticles(bullet.x, bullet.y, '#34d399', 4, 0.8);

              // Check if enemy perished
              if (enemy.health <= 0) {
                enemies.splice(j, 1);
                gameAudio.playExplosion(enemy.type === 'BOSS');

                // Reward score & increment multipliers!
                player.score += Math.floor(enemy.scoreValue * player.multiplier);
                player.comboStreak += 1;
                player.multiplier = Math.min(5, 1 + Math.floor(player.comboStreak / 4));
                if (player.multiplier > stateRef.current.highestMultiplier) {
                  stateRef.current.highestMultiplier = player.multiplier;
                }

                spawnExplosionParticles(enemy.x, enemy.y, enemy.type === 'BOSS' ? '#f87171' : '#a7f3d0', 14, 1.3);

                if (enemy.type === 'BOSS') {
                  stateRef.current.bossActive = false;
                  stateRef.current.bossesKilled += 1;
                  triggerShake(45, 30);
                }

                // Drop power-ups or crystal credits
                const dropChance = Math.random();
                if (dropChance < 0.25 || enemy.type === 'BOSS') {
                  // Drop permanent power-up item
                  const items: PowerUpType[] = ['SHIELD', 'TRIPLE', 'REPAIR', 'OVERDRIVE'];
                  const picked = enemy.type === 'BOSS' ? 'OVERDRIVE' : items[Math.floor(Math.random() * items.length)];
                  powerups.push({
                    id: Math.random().toString(),
                    type: picked,
                    x: enemy.x,
                    y: enemy.y,
                    width: 24,
                    height: 24,
                    speed: 1.8,
                    pulseScale: 1,
                  });
                } else {
                  // Drop standard crystal credits!
                  const creditQty = enemy.type === 'FAST' ? 2 : 1;
                  for (let w = 0; w < creditQty; w++) {
                    stateRef.current.particles.push({
                      id: `credit_${Math.random()}`,
                      x: enemy.x + (Math.random() - 0.5) * 10,
                      y: enemy.y + (Math.random() - 0.5) * 10,
                      vx: (Math.random() - 0.5) * 2.5,
                      vy: (Math.random() - 2) * 1.5,
                      radius: 3.5, // acts as item width in draw loop
                      color: '#fbbf24', // golden crystal amber
                      alpha: 1, // does NOT decay traditionally, stays solid to represent currency
                      decay: -1, // -1 signals standard currency coin behavior
                    });
                  }
                }
              }
              break;
            }
          }
        } else {
          // Enemy laser hits player!
          const playerDist = Math.hypot(bullet.x - player.x, bullet.y - player.y);
          if (playerDist < (bullet.radius + 15)) {
            bullets.splice(i, 1);

            if (player.shield > 0) {
              player.shield = 0;
              triggerShake(10, 8);
              gameAudio.playHit();
              spawnExplosionParticles(player.x, player.y, '#22d3ee', 12);
            } else {
              player.health -= 1;
              player.comboStreak = 0;
              player.multiplier = 1;
              triggerShake(24, 18);
              gameAudio.playHit();
              spawnExplosionParticles(player.x, player.y, '#f43f5e', 20, 2.2);

              if (player.health <= 0) {
                gameAudio.playGameOver();
                gameAudio.stopMusic();
                setShowSaveScoreModal(true);
              }
            }
          }
        }
      }

      // 9. POWER-UPS LOGIC & DRAW
      for (let i = powerups.length - 1; i >= 0; i--) {
        const item = powerups[i];
        item.y += item.speed;

        // Magnetism pull trigger
        const distMagnet = Math.hypot(player.x - item.x, player.y - item.y);
        if (distMagnet < magnetRadius) {
          const moveAngle = Math.atan2(player.y - item.y, player.x - item.x);
          item.x += Math.cos(moveAngle) * 5.5;
          item.y += Math.sin(moveAngle) * 5.5;
        }

        // Pulsing shape scale
        item.pulseScale = 1 + Math.sin(timestamp * 0.015) * 0.15;

        // Draw individual item icon
        ctx.save();
        ctx.shadowBlur = 12;

        let col = '#a855f7';
        if (item.type === 'SHIELD') col = '#22d3ee';
        if (item.type === 'REPAIR') col = '#f43f5e';
        if (item.type === 'TRIPLE') col = '#fbbf24';
        if (item.type === 'OVERDRIVE') col = '#fb923c';

        ctx.strokeStyle = col;
        ctx.shadowColor = col;
        ctx.lineWidth = 2.5;
        ctx.fillStyle = '#18181b';

        ctx.beginPath();
        ctx.rect(item.x - 10 * item.pulseScale, item.y - 10 * item.pulseScale, 20 * item.pulseScale, 20 * item.pulseScale);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Inner marker
        ctx.fillStyle = col;
        ctx.fillRect(item.x - 4, item.y - 4, 8, 8);
        ctx.restore();

        // Bounds removal
        if (item.y > GAME_HEIGHT + 35) {
          powerups.splice(i, 1);
          continue;
        }

        // Collection trigger
        if (distMagnet < (item.width / 2 + 18)) {
          powerups.splice(i, 1);
          gameAudio.playPowerup();

          if (item.type === 'SHIELD') {
            player.shield = player.shieldMax;
          } else if (item.type === 'REPAIR') {
            player.health = Math.min(player.maxHealth, player.health + 1);
            gameAudio.playHeal();
          } else if (item.type === 'TRIPLE') {
            player.weaponType = 'TRIPLE';
            player.weaponCooldown = 300; // 5 seconds of triple shot
          } else if (item.type === 'OVERDRIVE') {
            player.weaponType = 'OVERDRIVE';
            player.weaponCooldown = 300; // 5 seconds rapid auto fire!
          }
        }
      }

      // 10. ADVANCED GOLDEN CRYISTAL PARTICLES (COINS MAGNET & RENDER)
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        
        // Check if currency coin
        if (p.decay === -1) {
          // Standard gravity & floating down bounds
          p.vy += 0.04;
          p.x += p.vx;
          p.y += p.vy;
          p.vx *= 0.96; // drag

          // boundary wall bounces
          if (p.x < 10 || p.x > GAME_WIDTH - 10) p.vx *= -1;

          // Magnetism pull on golden currency crystals
          const distCoin = Math.hypot(player.x - p.x, player.y - p.y);
          if (distCoin < magnetRadius) {
            const pullAngle = Math.atan2(player.y - p.y, player.x - p.x);
            p.x += Math.cos(pullAngle) * 6.8;
            p.y += Math.sin(pullAngle) * 6.8;
          }

          // collection check
          if (distCoin < 20) {
            particles.splice(i, 1);
            player.credits += 1;
            stateRef.current.runCoinsEarned += 1;
            gameAudio.playLaser(); // ultra high-pitched credit blip is handled by short laser laser trigger!
            continue;
          }

          if (p.y > GAME_HEIGHT + 20) {
            particles.splice(i, 1);
            continue;
          }

          // Draw floating crystal diamonds
          ctx.save();
          ctx.shadowBlur = 8;
          ctx.shadowColor = p.color;
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y - 6);
          ctx.lineTo(p.x - 4, p.y);
          ctx.lineTo(p.x, p.y + 6);
          ctx.lineTo(p.x + 4, p.y);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        } else {
          // Standard particle fading debris
          p.x += p.vx;
          p.y += p.vy;
          p.alpha -= p.decay;

          if (p.alpha <= 0) {
            particles.splice(i, 1);
            continue;
          }

          ctx.save();
          ctx.globalAlpha = p.alpha;
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      ctx.restore(); // Restore outer scale-safe canvas matrix

      // 11. BIND REACT HUD RENDERS
      setHudState({
        health: player.health,
        maxHealth: player.maxHealth,
        shield: player.shield,
        score: player.score,
        credits: player.credits,
        multiplier: player.multiplier,
        comboStreak: player.comboStreak,
        weaponType: player.weaponType,
        weaponCooldown: player.weaponCooldown,
      });

      stateRef.current.frameId = requestAnimationFrame(gameLoop);
    };

    // Begin looping
    stateRef.current.frameId = requestAnimationFrame(gameLoop);

    return () => {
      cancelAnimationFrame(stateRef.current.frameId);
      resizeObserver.disconnect();
    };
  }, [isPaused, maxPlayerHealth, baseShootCooldown, playerDamage, magnetRadius, showSaveScoreModal]);

  // Handle saving score records
  const saveFlightLog = () => {
    if (!pilotName.trim()) return;

    // save to storage
    const storedScoresStr = localStorage.getItem('space_shooter_high_scores');
    let logs = [];
    if (storedScoresStr) {
      try {
        logs = JSON.parse(storedScoresStr);
      } catch (e) {
        logs = [];
      }
    }

    const payload = {
      name: pilotName.toUpperCase().slice(0, 10),
      score: stateRef.current.player.score,
      maxMultiplier: stateRef.current.highestMultiplier,
      bossesKilled: stateRef.current.bossesKilled,
      date: new Date().toISOString().slice(0, 10),
    };

    logs.push(payload);
    localStorage.setItem('space_shooter_high_scores', JSON.stringify(logs));

    // Save earned coins
    const bankStr = localStorage.getItem('space_shooter_coins');
    const existingCoins = bankStr ? parseInt(bankStr, 10) || 0 : 0;
    localStorage.setItem('space_shooter_coins', String(existingCoins + stateRef.current.runCoinsEarned));

    onGameFinished(stateRef.current.player.score, stateRef.current.bossesKilled, stateRef.current.highestMultiplier);
  };

  return (
    <div
      ref={containerRef}
      id="gameboard-container"
      className="relative flex items-center justify-center w-full h-full bg-zinc-950 overflow-hidden select-none"
    >
      {/* Absolute canvas sheet */}
      <canvas
        ref={canvasRef}
        id="game-viewport"
        className="block bg-zinc-950 cursor-crosshair max-w-full max-h-full aspect-square md:rounded-2xl border border-zinc-900 shadow-[0_0_50px_rgba(0,0,0,0.8)]"
        onMouseMove={(e) => {
          stateRef.current.isMobileTouch = true;
          handlePointer(e.clientX, e.clientY);
        }}
        onTouchStart={(e) => {
          stateRef.current.isMobileTouch = true;
          if (e.touches[0]) {
            handlePointer(e.touches[0].clientX, e.touches[0].clientY);
          }
        }}
        onTouchMove={(e) => {
          if (e.touches[0]) {
            handlePointer(e.touches[0].clientX, e.touches[0].clientY);
          }
        }}
      />

      {/* Embedded High-Contrast HUD layer */}
      {!showSaveScoreModal && (
        <HUD
          {...hudState}
          isPaused={isPaused}
          onPauseToggle={() => setIsPaused((prev) => !prev)}
          isMuted={isMuted}
          onMuteToggle={onMuteToggle}
        />
      )}

      {/* Game Paused Overlay */}
      {isPaused && (
        <div id="paused-glass" className="absolute inset-0 bg-zinc-950/80 backdrop-blur-md flex flex-col justify-center items-center p-6 z-20">
          <div className="bg-zinc-900 border border-zinc-805 p-8 rounded-2xl flex flex-col items-center max-w-sm text-center shadow-2xl">
            <h2 className="text-3xl font-black text-white tracking-widest font-sans flex items-center gap-2 mb-2">
              <Sparkles className="w-6 h-6 text-amber-400" />
              SYSTEM PAUSED
            </h2>
            <p className="text-xs text-zinc-400 font-mono mb-6 uppercase tracking-wider">
              DRIVE THRU SENSORS HALTED. CURRENT INTEGRATION SCORE IS {stateRef.current.player.score.toLocaleString()} PTS.
            </p>
            <button
              onClick={() => setIsPaused(false)}
              className="w-full py-3 bg-gradient-to-r from-cyan-500 to-indigo-500 hover:from-cyan-400 hover:to-indigo-400 text-white rounded-xl text-sm font-bold font-mono tracking-widest transition-all cursor-pointer shadow-lg hover:shadow-[0_0_15px_rgba(6,182,212,0.3)] hover:scale-102"
            >
              RESUME ENGAGEMENT
            </button>
            <button
              onClick={() => {
                if (confirm('Abandon this active flight sequence? Unsubmitted statistics will be lost.')) {
                  onGameFinished(0, 0, 1);
                }
              }}
              className="mt-3.5 text-xs text-zinc-500 hover:text-red-400 font-mono transition-colors cursor-pointer"
            >
              ABORT MISSION
            </button>
          </div>
        </div>
      )}

      {/* GAME OVER SUBMISSION MODAL */}
      {showSaveScoreModal && (
        <div id="gameover-saving-overlay" className="absolute inset-0 bg-zinc-950/90 flex justify-center items-center p-4 z-30 animate-fade-in">
          <div className="bg-zinc-900 border border-zinc-800 p-6 md:p-8 rounded-3xl max-w-md w-full text-center shadow-2xl relative">
            <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-red-600/10 border border-red-500/30 text-red-500 text-xs font-mono font-bold uppercase tracking-widest px-4 py-1 rounded-full flex items-center gap-1 shadow-md">
              <Sword className="w-3.5 h-3.5" />
              VESSEL PERISHED
            </div>

            <h2 className="text-3xl font-black text-white tracking-tight mt-3 mb-1 font-sans">
              FLIGHT SEQUENCE CONCLUDED
            </h2>
            <p className="text-xs text-zinc-400 font-mono tracking-wider uppercase">
              your hull crumpled in Sector Null.
            </p>

            {/* Run Score summaries */}
            <div className="bg-zinc-950/80 border border-zinc-800 rounded-2xl p-4 my-6 grid grid-cols-3 gap-2 text-center">
              <div className="flex flex-col border-r border-zinc-850">
                <span className="text-[10px] text-zinc-400 font-mono">SCORED</span>
                <span className="text-base font-bold text-white font-mono mt-0.5">
                  {stateRef.current.player.score.toLocaleString()}
                </span>
                <span className="text-[8px] text-zinc-500 font-mono mt-0.5">points</span>
              </div>
              <div className="flex flex-col border-r border-zinc-850">
                <span className="text-[10px] text-zinc-400 font-mono">ELITES</span>
                <span className="text-base font-bold text-emerald-400 font-mono mt-0.5">
                  {stateRef.current.bossesKilled}
                </span>
                <span className="text-[8px] text-zinc-500 font-mono mt-0.5">destroyed</span>
              </div>
              <div className="flex flex-col">
                <span className="text-[10px] text-zinc-400 font-mono">CREDITS</span>
                <span className="text-base font-bold text-amber-400 font-mono mt-0.5">
                  +{stateRef.current.runCoinsEarned}
                </span>
                <span className="text-[8px] text-zinc-500 font-mono mt-0.5">salvaged</span>
              </div>
            </div>

            {/* Form Pilot Name Signature */}
            <div className="flex flex-col gap-2.5 text-left mb-6">
              <label htmlFor="pilot-input-field" className="text-[10px] uppercase font-mono tracking-widest text-zinc-400 flex items-center gap-1">
                <Trophy className="w-3.5 h-3.5 text-amber-500" />
                SIGN LEADERBOARD LOGS
              </label>
              <div className="flex gap-2">
                <input
                  id="pilot-input-field"
                  type="text"
                  maxLength={10}
                  value={pilotName}
                  onChange={(e) => setPilotName(e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/gi, ''))}
                  placeholder="PILOT CALLSIGN"
                  className="bg-zinc-950 border border-zinc-800 focus:border-cyan-500 font-mono text-sm px-4 py-3 rounded-xl text-zinc-100 flex-grow uppercase focus:outline-none tracking-widest placeholder-zinc-700"
                />
                <button
                  disabled={!pilotName.trim()}
                  onClick={saveFlightLog}
                  className="px-5 bg-gradient-to-r from-cyan-500 to-indigo-500 hover:from-cyan-400 hover:to-indigo-400 text-white rounded-xl text-xs font-bold font-mono cursor-pointer disabled:bg-zinc-850 disabled:from-zinc-850 disabled:to-zinc-850 disabled:border-zinc-800 disabled:text-zinc-650 disabled:cursor-not-allowed flex items-center justify-center gap-1 transition-all"
                >
                  SUBMIT <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <button
              onClick={() => {
                // save coins to hangar even without score record submission!
                const bankStr = localStorage.getItem('space_shooter_coins');
                const existingCoins = bankStr ? parseInt(bankStr, 10) || 0 : 0;
                localStorage.setItem('space_shooter_coins', String(existingCoins + stateRef.current.runCoinsEarned));
                
                onGameFinished(0, 0, 1);
              }}
              className="text-xs text-zinc-500 hover:text-zinc-300 font-mono leading-none tracking-wide hover:underline cursor-pointer"
            >
              SKIP SUBMISSION / DISCARD STATS
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
