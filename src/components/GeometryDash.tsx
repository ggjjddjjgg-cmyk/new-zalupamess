import React, { useState, useEffect, useCallback, useRef } from 'react';

// Types
interface Obstacle {
  x: number;
  y: number;
  width: number;
  height: number;
  type: 'spike' | 'block' | 'platform' | 'lava' | 'saw';
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  life: number;
  size: number;
}

type Theme = 'classic' | 'fire' | 'ice' | 'demon' | 'space';

interface ThemeColors {
  background: string;
  player: string;
  obstacle: string;
  ground: string;
  accent: string;
  particle: string;
}

const THEMES: Record<Theme, ThemeColors> = {
  classic: {
    background: '#1a1a2e',
    player: '#00ff88',
    obstacle: '#ff4444',
    ground: '#16213e',
    accent: '#e94560',
    particle: '#00ff88',
  },
  fire: {
    background: '#1a0000',
    player: '#ff6600',
    obstacle: '#ff0000',
    ground: '#330000',
    accent: '#ffcc00',
    particle: '#ff9900',
  },
  ice: {
    background: '#0a0a2e',
    player: '#00ccff',
    obstacle: '#99ddff',
    ground: '#1a1a3e',
    accent: '#ffffff',
    particle: '#aaddff',
  },
  demon: {
    background: '#0a0a0a',
    player: '#ff0066',
    obstacle: '#660033',
    ground: '#1a0a1a',
    accent: '#ff0033',
    particle: '#ff00aa',
  },
  space: {
    background: '#000011',
    player: '#00ffcc',
    obstacle: '#ff00ff',
    ground: '#111122',
    accent: '#ffff00',
    particle: '#00aaff',
  },
};

const GeometryDash: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [gameState, setGameState] = useState<'menu' | 'playing' | 'paused' | 'dead'>('menu');
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(() => {
    const saved = localStorage.getItem('geometryDashHighScore');
    return saved ? parseInt(saved) : 0;
  });
  const [theme, setTheme] = useState<Theme>('classic');
  const [speed, setSpeed] = useState(6);
  const [paused, setPaused] = useState(false);
  const [showMenu, setShowMenu] = useState(true);

  // Game refs
  const playerY = useRef(300);
  const playerVy = useRef(0);
  const isJumping = useRef(false);
  const obstacles = useRef<Obstacle[]>([]);
  const particles = useRef<Particle[]>([]);
  const scoreRef = useRef(0);
  const lastObstacleTime = useRef(0);
  const gameLoopRef = useRef<number>(0);
  const groundY = useRef(350);

  const jump = useCallback(() => {
    if (gameState === 'playing' && !isJumping.current) {
      playerVy.current = -12 - (speed * 0.5);
      isJumping.current = true;
    }
  }, [gameState, speed]);

  const resetGame = useCallback(() => {
    playerY.current = groundY.current - 40;
    playerVy.current = 0;
    isJumping.current = false;
    obstacles.current = [];
    particles.current = [];
    scoreRef.current = 0;
    setScore(0);
    lastObstacleTime.current = Date.now();
  }, []);

  const createCollision = (x: number, type: Obstacle['type']): Obstacle => {
    const sizes = {
      spike: { width: 25, height: 25 },
      block: { width: 35, height: 35 },
      platform: { width: 60, height: 15 },
      lava: { width: 80, height: 20 },
      saw: { width: 30, height: 30 },
    };
    const size = sizes[type];
    
    if (type === 'lava' || type === 'platform') {
      return { x, y: groundY.current - size.height, ...size, type };
    }
    if (type === 'spike') {
      return { x, y: groundY.current - size.height, ...size, type };
    }
    return { x, y: groundY.current - size.height - Math.random() * 60, ...size, type };
  };

  const spawnObstacle = useCallback(() => {
    const types: Obstacle['type'][] = ['spike', 'spike', 'spike', 'block', 'platform', 'lava', 'saw'];
    const type = types[Math.floor(Math.random() * types.length)];
    
    // Different heights for blocks - blocks are on ground level
    
    obstacles.current.push(createCollision(700, type));
  }, []);

  const createDeathParticles = (x: number, y: number, color: string) => {
    for (let i = 0; i < 30; i++) {
      particles.current.push({
        x,
        y,
        vx: (Math.random() - 0.5) * 15,
        vy: (Math.random() - 0.5) * 15 - 5,
        color,
        life: 1,
        size: Math.random() * 8 + 4,
      });
    }
  };

  const checkCollision = (playerX: number, playerYVal: number, playerW: number, playerH: number, obs: Obstacle): boolean => {
    const padding = 8;
    return (
      playerX + padding < obs.x + obs.width &&
      playerX + playerW - padding > obs.x &&
      playerYVal + padding < obs.y + obs.height &&
      playerYVal + playerH - padding > obs.y
    );
  };

  const render = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const colors = THEMES[theme];
    const playerX = 100;
    const playerW = 35;
    const playerH = 35;

    // Background
    ctx.fillStyle = colors.background;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Stars effect for space theme
    if (theme === 'space') {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
      for (let i = 0; i < 50; i++) {
        const sx = (i * 73 + scoreRef.current * 0.1) % canvas.width;
        const sy = (i * 47) % (groundY.current - 50);
        ctx.beginPath();
        ctx.arc(sx, sy, 1, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Ground
    ctx.fillStyle = colors.ground;
    ctx.fillRect(0, groundY.current, canvas.width, canvas.height - groundY.current);
    
    // Ground line
    ctx.strokeStyle = colors.accent;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, groundY.current);
    ctx.lineTo(canvas.width, groundY.current);
    ctx.stroke();

    // Ground pattern
    ctx.fillStyle = colors.obstacle;
    for (let i = 0; i < 20; i++) {
      const gx = ((i * 50 - scoreRef.current * speed * 0.5) % (canvas.width + 100)) - 50;
      ctx.fillRect(gx, groundY.current + 10, 30, 3);
    }

    // Player
    const playerDrawY = gameState === 'dead' ? playerY.current : playerY.current;
    ctx.fillStyle = colors.player;
    ctx.save();
    ctx.translate(playerX + playerW / 2, playerDrawY + playerH / 2);
    
    // Rotation based on velocity
    if (gameState === 'playing') {
      ctx.rotate(playerVy.current * 0.05);
    }
    
    // Draw cube with glow
    ctx.shadowColor = colors.player;
    ctx.shadowBlur = 15;
    ctx.fillRect(-playerW / 2, -playerH / 2, playerW, playerH);
    
    // Inner detail
    ctx.fillStyle = colors.background;
    ctx.fillRect(-playerW / 4, -playerH / 4, playerW / 2, playerH / 2);
    ctx.restore();

    // Obstacles
    obstacles.current.forEach((obs) => {
      ctx.fillStyle = colors.obstacle;
      ctx.shadowColor = colors.obstacle;
      ctx.shadowBlur = 10;

      if (obs.type === 'spike') {
        ctx.beginPath();
        ctx.moveTo(obs.x, obs.y + obs.height);
        ctx.lineTo(obs.x + obs.width / 2, obs.y);
        ctx.lineTo(obs.x + obs.width, obs.y + obs.height);
        ctx.closePath();
        ctx.fill();
      } else if (obs.type === 'block') {
        ctx.fillRect(obs.x, obs.y, obs.width, obs.height);
        ctx.fillStyle = colors.ground;
        ctx.fillRect(obs.x + 5, obs.y + 5, obs.width - 10, obs.height - 10);
      } else if (obs.type === 'platform') {
        ctx.fillRect(obs.x, obs.y, obs.width, obs.height);
        ctx.fillStyle = colors.accent;
        ctx.fillRect(obs.x, obs.y, obs.width, 3);
      } else if (obs.type === 'lava') {
        ctx.fillRect(obs.x, obs.y, obs.width, obs.height);
        // Lava effect
        const gradient = ctx.createLinearGradient(obs.x, obs.y, obs.x, obs.y + obs.height);
        gradient.addColorStop(0, '#ff0000');
        gradient.addColorStop(0.5, '#ff6600');
        gradient.addColorStop(1, '#ffcc00');
        ctx.fillStyle = gradient;
        ctx.fillRect(obs.x + 3, obs.y + 3, obs.width - 6, obs.height - 6);
      } else if (obs.type === 'saw') {
        ctx.beginPath();
        const sawCenterX = obs.x + obs.width / 2;
        const sawCenterY = obs.y + obs.height / 2;
        const teeth = 8;
        for (let i = 0; i < teeth; i++) {
          const angle = (i / teeth) * Math.PI * 2 + (scoreRef.current * 0.2);
          const innerR = obs.width / 4;
          const outerR = obs.width / 2;
          const x1 = sawCenterX + Math.cos(angle) * innerR;
          const y1 = sawCenterY + Math.sin(angle) * innerR;
          const x2 = sawCenterX + Math.cos(angle + Math.PI / teeth) * outerR;
          const y2 = sawCenterY + Math.sin(angle + Math.PI / teeth) * outerR;
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
        }
        ctx.strokeStyle = colors.obstacle;
        ctx.lineWidth = 3;
        ctx.stroke();
      }

      ctx.shadowBlur = 0;
    });

    // Particles
    particles.current.forEach((p) => {
      ctx.globalAlpha = p.life;
      ctx.fillStyle = p.color;
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;

    // Score
    ctx.fillStyle = colors.player;
    ctx.font = 'bold 24px monospace';
    ctx.textAlign = 'right';
    ctx.fillText(`${scoreRef.current}m`, canvas.width - 20, 40);

    // High score
    ctx.font = '16px monospace';
    ctx.fillStyle = colors.accent;
    ctx.fillText(`BEST: ${highScore}m`, canvas.width - 20, 65);

    // Speed indicator
    ctx.textAlign = 'left';
    ctx.fillStyle = colors.accent;
    ctx.fillText(`SPEED: ${speed}x`, 20, 40);

  }, [theme, speed, highScore, gameState]);

  const gameLoop = useCallback(() => {
    if (gameState !== 'playing' || paused) {
      render();
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    const colors = THEMES[theme];
    const playerX = 100;
    const playerW = 35;
    const playerH = 35;

    // Physics
    playerVy.current += 0.6; // Gravity
    playerY.current += playerVy.current;

    // Ground check
    if (playerY.current >= groundY.current - playerH) {
      playerY.current = groundY.current - playerH;
      playerVy.current = 0;
      isJumping.current = false;
    }

    // Move obstacles
    obstacles.current.forEach((obs) => {
      obs.x -= speed;
    });

    // Remove off-screen obstacles
    obstacles.current = obstacles.current.filter((obs) => obs.x > -100);

    // Collision detection
    let collision = false;
    obstacles.current.forEach((obs) => {
      if (checkCollision(playerX, playerY.current, playerW, playerH, obs)) {
        collision = true;
      }
    });

    if (collision) {
      createDeathParticles(playerX + playerW / 2, playerY.current + playerH / 2, colors.player);
      setGameState('dead');
      
      if (scoreRef.current > highScore) {
        setHighScore(scoreRef.current);
        localStorage.setItem('geometryDashHighScore', scoreRef.current.toString());
      }
      render();
      return;
    }

    // Spawn obstacles
    const now = Date.now();
    if (now - lastObstacleTime.current > 1500 / speed * (0.8 + Math.random() * 0.4)) {
      spawnObstacle();
      lastObstacleTime.current = now;
    }

    // Update score
    scoreRef.current += 1;
    setScore(scoreRef.current);

    // Update particles
    particles.current.forEach((p) => {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.3;
      p.life -= 0.02;
    });
    particles.current = particles.current.filter((p) => p.life > 0);

    render();
    gameLoopRef.current = requestAnimationFrame(gameLoop);
  }, [gameState, paused, theme, speed, spawnObstacle, render, highScore]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        e.preventDefault();
        if (gameState === 'menu' || gameState === 'dead') {
          setGameState('playing');
          resetGame();
        } else if (gameState === 'paused') {
          setPaused(false);
        } else {
          jump();
        }
      }
      if (e.code === 'Escape') {
        if (gameState === 'playing') {
          setPaused(!paused);
          setGameState(paused ? 'playing' : 'paused');
        } else if (gameState === 'paused') {
          setGameState('menu');
        }
      }
    };

    const handleClick = () => {
      if (gameState === 'menu' || gameState === 'dead') {
        setGameState('playing');
        resetGame();
      } else if (gameState === 'playing' || gameState === 'paused') {
        if (paused) {
          setPaused(false);
        }
        jump();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    canvasRef.current?.addEventListener('click', handleClick);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      canvasRef.current?.removeEventListener('click', handleClick);
    };
  }, [gameState, paused, jump, resetGame]);

  useEffect(() => {
    if (gameState === 'playing' && !paused) {
      gameLoopRef.current = requestAnimationFrame(gameLoop);
    }
    return () => cancelAnimationFrame(gameLoopRef.current);
  }, [gameState, paused, gameLoop]);

  const handleStart = () => {
    setShowMenu(false);
    setGameState('playing');
    resetGame();
  };

  if (showMenu) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center" style={{ backgroundColor: THEMES[theme].background }}>
        <div className="text-center">
          <h1 className="text-5xl font-bold mb-2" style={{ color: THEMES[theme].player }}>GEOMETRY DASH</h1>
          <p className="mb-8" style={{ color: THEMES[theme].accent }}>Перепрыгни все препятствия!</p>
          
          <div className="mb-6">
            <label className="block mb-2" style={{ color: THEMES[theme].obstacle }}>Тема:</label>
            <select
              value={theme}
              onChange={(e) => setTheme(e.target.value as Theme)}
              className="px-4 py-2 rounded-lg text-black"
            >
              <option value="classic">🔥 Classic</option>
              <option value="fire">🔥 Fire</option>
              <option value="ice">❄️ Ice</option>
              <option value="demon">💀 Demon</option>
              <option value="space">🌌 Space</option>
            </select>
          </div>
          
          <div className="mb-6">
            <label className="block mb-2" style={{ color: THEMES[theme].obstacle }}>Скорость:</label>
            <input
              type="range"
              min="3"
              max="12"
              value={speed}
              onChange={(e) => setSpeed(parseInt(e.target.value))}
              className="w-64"
            />
            <p style={{ color: THEMES[theme].accent }}>{speed}x</p>
          </div>
          
          <button
            onClick={handleStart}
            className="px-8 py-4 text-xl font-bold rounded-lg hover:scale-105 transition-transform"
            style={{ backgroundColor: THEMES[theme].player, color: THEMES[theme].background }}
          >
            ИГРАТЬ
          </button>
          
          <p className="mt-4 text-sm" style={{ color: THEMES[theme].obstacle }}>
            Пробел / Клик - прыжок | ESC - пауза
          </p>
          
          <p className="mt-2" style={{ color: THEMES[theme].accent }}>
            Рекорд: {highScore}m
          </p>
        </div>
        
        <button
          onClick={() => window.close()}
          className="mt-8 px-4 py-2 rounded-lg"
          style={{ backgroundColor: 'transparent', border: `2px solid ${THEMES[theme].obstacle}`, color: THEMES[theme].obstacle }}
        >
          Назад к трейдингу X
        </button>
      </div>
    );
  }

  return (
    <div className="relative">
      <canvas
        ref={canvasRef}
        width={800}
        height={400}
        className="rounded-lg"
        style={{ display: 'block', margin: '0 auto' }}
      />
      
      {gameState === 'dead' && (
        <div className="absolute inset-0 flex items-center justify-center" style={{ backgroundColor: 'rgba(0,0,0,0.7)' }}>
          <div className="text-center">
            <h2 className="text-4xl font-bold mb-2" style={{ color: THEMES[theme].obstacle }}>💀 ПОГИБ!</h2>
            <p className="text-2xl mb-4" style={{ color: THEMES[theme].player }}>{score}m</p>
            {score >= highScore && (
              <p className="text-xl mb-4" style={{ color: THEMES[theme].accent }}>🎉 НОВЫЙ РЕКОРД!</p>
            )}
            <button
              onClick={() => {
                setGameState('playing');
                resetGame();
              }}
              className="px-6 py-3 text-lg font-bold rounded-lg"
              style={{ backgroundColor: THEMES[theme].player, color: THEMES[theme].background }}
            >
              RETRY
            </button>
            <button
              onClick={() => setShowMenu(true)}
              className="block mx-auto mt-4 px-4 py-2 rounded-lg"
              style={{ border: `2px solid ${THEMES[theme].obstacle}`, color: THEMES[theme].obstacle }}
            >
              МЕНЮ
            </button>
          </div>
        </div>
      )}
      
      {gameState === 'paused' && (
        <div className="absolute inset-0 flex items-center justify-center" style={{ backgroundColor: 'rgba(0,0,0,0.7)' }}>
          <div className="text-center">
            <h2 className="text-4xl font-bold mb-4" style={{ color: THEMES[theme].player }}>⏸ ПАУЗА</h2>
            <p className="mb-4" style={{ color: THEMES[theme].accent }}>Пробел - продолжить</p>
            <button
              onClick={() => {
                setGameState('playing');
                setPaused(false);
              }}
              className="px-6 py-3 text-lg font-bold rounded-lg"
              style={{ backgroundColor: THEMES[theme].player, color: THEMES[theme].background }}
            >
              ПРОДОЛЖИТЬ
            </button>
          </div>
        </div>
      )}
      
      <div className="mt-4 text-center" style={{ color: THEMES[theme].obstacle }}>
        <h3 className="text-lg font-bold mb-2">Препятствия:</h3>
        <div className="flex flex-wrap justify-center gap-4">
          <span className="flex items-center gap-1">🔺 Шипы</span>
          <span className="flex items-center gap-1">⬜ Блок</span>
          <span className="flex items-center gap-1">➖ Платформа</span>
          <span className="flex items-center gap-1">🔥 Лава</span>
          <span className="flex items-center gap-1">⚙️ Пила</span>
        </div>
      </div>
    </div>
  );
};

export default GeometryDash;