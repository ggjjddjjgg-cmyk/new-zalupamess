import { useState, useEffect, useRef, useCallback } from 'react';

// Types
interface Player {
  x: number;
  y: number;
  velocityY: number;
  isJumping: boolean;
  rotation: number;
  color: string;
}

interface Obstacle {
  x: number;
  y: number;
  width: number;
  height: number;
  type: 'spike' | 'block' | 'platform';
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
}

interface GameState {
  isPlaying: boolean;
  isPaused: boolean;
  isGameOver: boolean;
  score: number;
  highScore: number;
  level: number;
  speed: number;
}

// Color themes
const THEMES = [
  { name: 'Classic', cube: '#00FF00', bg: '#1a1a2e', bg2: '#16213e', obstacle: '#FF0000', ground: '#0f0f23' },
  { name: 'Fire', cube: '#FF6B35', bg: '#1a0505', bg2: '#2d0a0a', obstacle: '#FF0000', ground: '#1a0505' },
  { name: 'Ice', cube: '#00D4FF', bg: '#051a1a', bg2: '#0a2d2d', obstacle: '#FFFFFF', ground: '#051a1a' },
  { name: 'Demon', cube: '#8B0000', bg: '#0a0000', bg2: '#1a0000', obstacle: '#FF0000', ground: '#0a0000' },
  { name: 'Space', cube: '#9D4EDD', bg: '#0f0f1a', bg2: '#1a1a2f', obstacle: '#00FF00', ground: '#0f0f1a' },
];

// Initial game settings
const GAME_CONFIG = {
  gravity: 0.6,
  jumpForce: -12,
  groundY: 0.75,
  initialSpeed: 6,
  speedIncrease: 0.1,
  obstacleSpacing: 400,
};

export default function GeometryDashGame() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number | undefined>(undefined);
  const [gameState, setGameState] = useState<GameState>({
    isPlaying: false,
    isPaused: false,
    isGameOver: false,
    score: 0,
    highScore: 0,
    level: 1,
    speed: GAME_CONFIG.initialSpeed,
  });
  
  const [player, setPlayer] = useState<Player>({
    x: 100,
    y: 0,
    velocityY: 0,
    isJumping: false,
    rotation: 0,
    color: THEMES[0].cube,
  });
  
  const [obstacles, setObstacles] = useState<Obstacle[]>([]);
  const [particles, setParticles] = useState<Particle[]>([]);
  const [currentTheme, setCurrentTheme] = useState(0);
  const [showMenu, setShowMenu] = useState(true);
  const [showSettings, setShowSettings] = useState(false);
  const [speed, setSpeed] = useState(6);
  
  const keysPressed = useRef<Set<string>>(new Set());
  const scoreRef = useRef(0);
  const gameLoopRef = useRef<number | undefined>(undefined);

  // Initialize obstacles for level
  const generateObstacles = useCallback((startX: number, count: number): Obstacle[] => {
    const obs: Obstacle[] = [];
    let x = startX;
    
    for (let i = 0; i < count; i++) {
      const type = Math.random() > 0.3 ? 'spike' : 'block';
      const hasPlatform = Math.random() > 0.7;
      
      if (type === 'spike') {
        obs.push({
          x,
          y: 0,
          width: 30,
          height: 30,
          type: 'spike',
        });
      } else {
        obs.push({
          x,
          y: 0,
          width: 40,
          height: 40,
          type: 'block',
        });
      }
      
      if (hasPlatform) {
        obs.push({
          x: x + 100,
          y: -80,
          width: 80,
          height: 20,
          type: 'platform',
        });
      }
      
      x += GAME_CONFIG.obstacleSpacing + Math.random() * 200;
    }
    
    return obs;
  }, []);

  // Create death particles
  const createDeathParticles = useCallback((x: number, y: number, color: string): Particle[] => {
    const parts: Particle[] = [];
    for (let i = 0; i < 20; i++) {
      parts.push({
        x,
        y,
        vx: (Math.random() - 0.5) * 15,
        vy: (Math.random() - 0.5) * 15,
        life: 1,
        color,
      });
    }
    return parts;
  }, []);

  // Main game loop
  const gameLoop = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    const theme = THEMES[currentTheme];
    const groundY = canvas.height * GAME_CONFIG.groundY;
    
    // Update player
    setPlayer(prev => {
      let newVelocityY = prev.velocityY + GAME_CONFIG.gravity;
      let newY = prev.y + newVelocityY;
      let newIsJumping = prev.isJumping;
      let newRotation = prev.rotation;
      
      // Ground collision
      if (newY >= groundY) {
        newY = groundY;
        newVelocityY = 0;
        newIsJumping = false;
        newRotation = Math.round(newRotation / 90) * 90; // Snap rotation
      } else {
        newRotation += newVelocityY * 3;
      }
      
      return {
        ...prev,
        y: newY,
        velocityY: newVelocityY,
        isJumping: newIsJumping,
        rotation: newRotation,
      };
    });
    
    // Update obstacles
    setObstacles(prev => {
      return prev
        .map(obs => ({ ...obs, x: obs.x - speed }))
        .filter(obs => obs.x > -100);
    });
    
    // Update particles
    setParticles(prev => {
      return prev
        .map(p => ({
          ...p,
          x: p.x + p.vx,
          y: p.y + p.vy,
          vy: p.vy + 0.3,
          life: p.life - 0.02,
        }))
        .filter(p => p.life > 0);
    });
    
    // Generate new obstacles if needed
    setObstacles(prev => {
      const lastObs = prev[prev.length - 1];
      if (!lastObs || lastObs.x < 2000) {
        const newObs = generateObstacles(lastObs ? lastObs.x + 300 : 800, 5);
        return [...prev, ...newObs];
      }
      return prev;
    });
    
    // Collision detection
    const playerBox = {
      x: player.x - 15,
      y: player.y - 15,
      width: 30,
      height: 30,
    };
    
    let collision = false;
    
    obstacles.forEach(obs => {
      const obsBox = {
        x: obs.x,
        y: groundY + obs.y,
        width: obs.width,
        height: obs.height,
      };
      
      if (obs.type === 'spike') {
        obsBox.y = groundY - obs.height;
      } else if (obs.type === 'block') {
        obsBox.y = groundY - obs.height;
      }
      
      if (
        playerBox.x < obsBox.x + obsBox.width &&
        playerBox.x + playerBox.width > obsBox.x &&
        playerBox.y < obsBox.y + obsBox.height &&
        playerBox.y + playerBox.height > obsBox.y
      ) {
        collision = true;
      }
    });
    
    if (collision && !gameState.isGameOver) {
      setGameState(prev => ({
        ...prev,
        isPlaying: false,
        isGameOver: true,
      }));
      
      setParticles(createDeathParticles(player.x, player.y, theme.cube));
      
      if (scoreRef.current > gameState.highScore) {
        setGameState(prev => ({
          ...prev,
          highScore: scoreRef.current,
        }));
      }
      
      return;
    }
    
    // Update score
    scoreRef.current += speed * 0.1;
    setGameState(prev => ({
      ...prev,
      score: Math.floor(scoreRef.current),
    }));
    
    // Draw game
    draw(ctx, canvas, groundY, scoreRef.current);
    
    if (gameState.isPlaying) {
      gameLoopRef.current = requestAnimationFrame(gameLoop);
    }
  }, [gameState.isPlaying, player, obstacles, particles, speed, currentTheme, gameState.isGameOver, gameState.highScore, generateObstacles, createDeathParticles]);

  // Draw function
  const draw = (ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement, groundY: number, score: number) => {
    const theme = THEMES[currentTheme];
    
    // Clear and draw background
    const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
    gradient.addColorStop(0, theme.bg);
    gradient.addColorStop(1, theme.bg2);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // Draw stars/particles in background
    ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
    for (let i = 0; i < 50; i++) {
      const x = (i * 137 + score * 0.1) % canvas.width;
      const y = (i * 73) % (canvas.height * 0.7);
      ctx.beginPath();
      ctx.arc(x, y, Math.random() * 2, 0, Math.PI * 2);
      ctx.fill();
    }
    
    // Draw ground
    ctx.fillStyle = theme.ground;
    ctx.fillRect(0, groundY, canvas.width, canvas.height - groundY);
    
    // Draw ground line
    ctx.strokeStyle = theme.cube;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, groundY);
    ctx.lineTo(canvas.width, groundY);
    ctx.stroke();
    
    // Draw ground decorations
    ctx.fillStyle = theme.ground;
    for (let i = 0; i < canvas.width; i += 50) {
      const x = (i - (score * 10) % 50);
      ctx.fillRect(x, groundY + 10, 30, 5);
    }
    
    // Draw obstacles
    obstacles.forEach(obs => {
      if (obs.type === 'spike') {
        ctx.fillStyle = theme.obstacle;
        ctx.beginPath();
        ctx.moveTo(obs.x + obs.width / 2, groundY - obs.height);
        ctx.lineTo(obs.x + obs.width, groundY);
        ctx.lineTo(obs.x, groundY);
        ctx.closePath();
        ctx.fill();
        
        // Glow effect
        ctx.shadowColor = theme.obstacle;
        ctx.shadowBlur = 10;
        ctx.fill();
        ctx.shadowBlur = 0;
      } else if (obs.type === 'block') {
        ctx.fillStyle = theme.obstacle;
        ctx.fillRect(obs.x, groundY - obs.height, obs.width, obs.height);
        
        // Block pattern
        ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
        ctx.fillRect(obs.x, groundY - obs.height, obs.width, 5);
      } else if (obs.type === 'platform') {
        ctx.fillStyle = theme.obstacle;
        ctx.fillRect(obs.x, obs.y, obs.width, obs.height);
        
        // Support pillars
        ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
        ctx.fillRect(obs.x + 5, obs.y, 5, groundY - obs.y);
        ctx.fillRect(obs.x + obs.width - 10, obs.y, 5, groundY - obs.y);
      }
    });
    
    // Draw player
    if (!gameState.isGameOver) {
      ctx.save();
      ctx.translate(player.x + 15, player.y + 15);
      ctx.rotate((player.rotation * Math.PI) / 180);
      ctx.translate(-15, -15);
      
      // Cube shadow
      ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
      ctx.fillRect(3, 3, 30, 30);
      
      // Cube body
      ctx.fillStyle = theme.cube;
      ctx.fillRect(0, 0, 30, 30);
      
      // Cube details
      ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
      ctx.fillRect(0, 0, 30, 8);
      ctx.fillRect(0, 0, 8, 30);
      
      // Cube glow
      ctx.shadowColor = theme.cube;
      ctx.shadowBlur = 15;
      ctx.fillRect(0, 0, 30, 30);
      ctx.shadowBlur = 0;
      
      ctx.restore();
    }
    
    // Draw death particles
    particles.forEach(p => {
      ctx.fillStyle = p.color;
      ctx.globalAlpha = p.life;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 5, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;
    
    // Draw score
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 24px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`Score: ${Math.floor(score)}`, 20, 40);
    
    ctx.font = '16px monospace';
    ctx.fillText(`Best: ${gameState.highScore}`, 20, 65);
    
    // Draw speed
    ctx.textAlign = 'right';
    ctx.fillText(`Speed: ${speed.toFixed(1)}x`, canvas.width - 20, 40);
  };

  // Start game
  const startGame = useCallback(() => {
    scoreRef.current = 0;
    setObstacles([]);
    setParticles([]);
    
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const groundY = canvas.height * GAME_CONFIG.groundY;
    
    setPlayer({
      x: 100,
      y: groundY,
      velocityY: 0,
      isJumping: false,
      rotation: 0,
      color: THEMES[currentTheme].cube,
    });
    
    // Generate initial obstacles
    setTimeout(() => {
      setObstacles(generateObstacles(600, 8));
    }, 0);
    
    setGameState(prev => ({
      ...prev,
      isPlaying: true,
      isPaused: false,
      isGameOver: false,
      score: 0,
      level: 1,
      speed: speed,
    }));
    
    setShowMenu(false);
  }, [speed, currentTheme, generateObstacles]);

  // Jump
  const jump = useCallback(() => {
    if (!player.isJumping && gameState.isPlaying && !gameState.isGameOver) {
      setPlayer(prev => ({
        ...prev,
        velocityY: GAME_CONFIG.jumpForce,
        isJumping: true,
      }));
      
      // Create jump particles
      const canvas = canvasRef.current;
      if (canvas) {
        const groundY = canvas.height * GAME_CONFIG.groundY;
        const parts: Particle[] = [];
        for (let i = 0; i < 5; i++) {
          parts.push({
            x: player.x + 15,
            y: groundY,
            vx: (Math.random() - 0.5) * 5,
            vy: Math.random() * -3,
            life: 0.5,
            color: THEMES[currentTheme].cube,
          });
        }
        setParticles(prev => [...prev, ...parts]);
      }
    }
  }, [player.isJumping, player.x, gameState.isPlaying, gameState.isGameOver, currentTheme]);

  // Handle key press
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        e.preventDefault();
        keysPressed.current.add(e.code);
        jump();
      }
      
      if (e.code === 'Escape') {
        setGameState(prev => ({
          ...prev,
          isPaused: !prev.isPaused,
        }));
      }
    };
    
    const handleKeyUp = (e: KeyboardEvent) => {
      keysPressed.current.delete(e.code);
    };
    
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [jump]);

  // Handle click/touch
  const handleClick = () => {
    if (gameState.isGameOver) {
      startGame();
    } else if (gameState.isPaused) {
      setGameState(prev => ({ ...prev, isPaused: false }));
    } else {
      jump();
    }
  };

  // Game loop effect
  useEffect(() => {
    if (gameState.isPlaying && !gameState.isPaused) {
      animationRef.current = requestAnimationFrame(gameLoop);
    }
    
    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [gameState.isPlaying, gameState.isPaused, gameLoop]);

  // Initialize
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const updateSize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    
    updateSize();
    window.addEventListener('resize', updateSize);
    
    return () => window.removeEventListener('resize', updateSize);
  }, []);

  return (
    <div className="relative w-full h-screen overflow-hidden" style={{ background: THEMES[currentTheme].bg }}>
      <canvas
        ref={canvasRef}
        onClick={handleClick}
        className="cursor-pointer block"
        style={{ width: '100%', height: '100%' }}
      />
      
      {/* Menu */}
      {showMenu && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/70">
          <div className="text-center">
            {/* Title */}
            <h1 className="text-6xl font-black mb-2" style={{ 
              background: `linear-gradient(180deg, ${THEMES[currentTheme].cube}, ${THEMES[currentTheme].obstacle})`,
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              textShadow: 'none',
            }}>
              GEOMETRY
            </h1>
            <h1 className="text-6xl font-black mb-8" style={{ 
              background: `linear-gradient(180deg, ${THEMES[currentTheme].obstacle}, ${THEMES[currentTheme].cube})`,
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
            }}>
              DASH
            </h1>
            
            {/* Play Button */}
            <button
              onClick={startGame}
              className="px-12 py-4 text-2xl font-bold rounded-lg mb-6 transition-all hover:scale-105"
              style={{ 
                backgroundColor: THEMES[currentTheme].cube,
                color: '#000',
              }}
            >
              ▶ PLAY
            </button>
            
            {/* High Score */}
            <p className="text-white mb-6">
              Best Score: <span className="font-bold">{gameState.highScore}</span>
            </p>
            
            {/* Menu Buttons */}
            <div className="flex gap-4 justify-center">
              <button
                onClick={() => setShowSettings(true)}
                className="px-6 py-2 text-white rounded-lg bg-white/20 hover:bg-white/30 transition-colors"
              >
                ⚙ Settings
              </button>
            </div>
            
            {/* Instructions */}
            <p className="text-white/60 mt-8 text-sm">
              Press SPACE, CLICK or TAP to jump
            </p>
          </div>
        </div>
      )}
      
      {/* Settings Modal */}
      {showSettings && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/80">
          <div className="bg-gray-900 p-8 rounded-xl max-w-md w-full mx-4">
            <h2 className="text-2xl font-bold text-white mb-6">⚙ Settings</h2>
            
            {/* Speed Slider */}
            <div className="mb-6">
              <label className="text-white block mb-2">Speed: {speed}</label>
              <input
                type="range"
                min="3"
                max="12"
                step="0.5"
                value={speed}
                onChange={(e) => setSpeed(parseFloat(e.target.value))}
                className="w-full"
              />
            </div>
            
            {/* Theme Selection */}
            <div className="mb-6">
              <label className="text-white block mb-2">Theme</label>
              <div className="flex gap-2 flex-wrap">
                {THEMES.map((theme, index) => (
                  <button
                    key={index}
                    onClick={() => setCurrentTheme(index)}
                    className={`w-10 h-10 rounded-lg transition-transform ${
                      currentTheme === index ? 'ring-2 ring-white scale-110' : ''
                    }`}
                    style={{ backgroundColor: theme.cube }}
                  />
                ))}
              </div>
            </div>
            
            {/* Close Button */}
            <button
              onClick={() => setShowSettings(false)}
              className="w-full py-3 bg-white/20 text-white rounded-lg hover:bg-white/30 transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      )}
      
      {/* Game Over */}
      {gameState.isGameOver && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80">
          <h2 className="text-5xl font-black text-red-500 mb-4">DEATH</h2>
          <p className="text-2xl text-white mb-2">Score: {gameState.score}</p>
          {gameState.score >= gameState.highScore && gameState.score > 0 && (
            <p className="text-xl text-yellow-400 mb-4">🏆 NEW HIGH SCORE!</p>
          )}
          <p className="text-white/60 mb-6">Best: {gameState.highScore}</p>
          
          <div className="flex gap-4">
            <button
              onClick={startGame}
              className="px-8 py-3 text-lg font-bold rounded-lg"
              style={{ 
                backgroundColor: THEMES[currentTheme].cube,
                color: '#000',
              }}
            >
              🔄 RETRY
            </button>
            <button
              onClick={() => {
                setShowMenu(true);
                setGameState(prev => ({
                  ...prev,
                  isPlaying: false,
                  isGameOver: false,
                }));
              }}
              className="px-8 py-3 text-lg font-bold rounded-lg bg-white/20 text-white hover:bg-white/30 transition-colors"
            >
              🏠 MENU
            </button>
          </div>
        </div>
      )}
      
      {/* Pause Overlay */}
      {gameState.isPaused && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/80">
          <div className="text-center">
            <h2 className="text-4xl font-black text-white mb-4">PAUSED</h2>
            <p className="text-white/60 mb-6">Press ESC to resume</p>
          </div>
        </div>
      )}
    </div>
  );
}