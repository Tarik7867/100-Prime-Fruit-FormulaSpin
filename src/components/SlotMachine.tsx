import { useEffect, useRef } from 'react';
import { Application, Assets, Container, Sprite, Graphics, Texture } from 'pixi.js';
import bgImage from '@/assets/bg_landscape.png';
import logoImage from '@/assets/logo.png';
import reelFrameImage from '@/assets/reel_frame.png';
import startSpinImage from '@/assets/start_spin.png';
import stopSpinImage from '@/assets/stop_spin.png';
import cherryImage from '@/assets/symbols/H1.png';
import lemonImage from '@/assets/symbols/H2.png';
import grapeImage from '@/assets/symbols/H3.png';
import watermelonImage from '@/assets/symbols/L1.png';
import orangeImage from '@/assets/symbols/L2.png';
import strawberryImage from '@/assets/symbols/L3.png';
import plumImage from '@/assets/symbols/L4.png';
import bellImage from '@/assets/symbols/Scatter.png';
import { SymbolType } from '@/types/slot';

interface ReelSymbol {
  sprite: Sprite;
  type: SymbolType;
}

interface Reel {
  container: Container;
  symbols: ReelSymbol[];
  position: number;
  spinning: boolean;
  spinSpeed: number;
  targetStopTime?: number;
}

const SYMBOL_TYPES: SymbolType[] = [
  'cherry', 'lemon', 'grape', 'watermelon', 'orange', 'strawberry', 'plum', 'bell'
];

const GAME_WIDTH = 2340;
const GAME_HEIGHT = 1080;
const REEL_COUNT = 5;
const SYMBOLS_VISIBLE = 3;
const SYMBOL_SIZE = 200;
const SYMBOL_SPACING = 90;
const REEL_PADDING_X = 20;

export const SlotMachine = () => {
  const canvasRef = useRef<HTMLDivElement>(null);
  const appRef = useRef<Application | null>(null);
  const reelsRef = useRef<Reel[]>([]);
  const spinButtonRef = useRef<Sprite | null>(null);
  
  const isSpinningRef = useRef(false);
  const isStoppingRef = useRef(false);
  
  
  const autoStopTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  
  const texturesRef = useRef<Record<SymbolType, Texture>>({} as Record<SymbolType, Texture>);

  useEffect(() => {
    if (appRef.current) return;

    const initPixi = async () => {
      const app = new Application();
      await app.init({ 
        width: GAME_WIDTH, 
        height: GAME_HEIGHT, 
        backgroundColor: 0x1a0a2e, 
        resolution: window.devicePixelRatio || 1, 
        autoDensity: true,
        preference: 'webgl',
      });
      
      if (!canvasRef.current) return;
      canvasRef.current.appendChild(app.canvas);
      appRef.current = app;

      await Assets.load([
        bgImage, logoImage, reelFrameImage, startSpinImage, stopSpinImage,
        cherryImage, lemonImage, grapeImage, watermelonImage, orangeImage,
        strawberryImage, plumImage, bellImage
      ]);

      texturesRef.current = {
        cherry: Texture.from(cherryImage),
        lemon: Texture.from(lemonImage),
        grape: Texture.from(grapeImage),
        watermelon: Texture.from(watermelonImage),
        orange: Texture.from(orangeImage),
        strawberry: Texture.from(strawberryImage),
        plum: Texture.from(plumImage),
        bell: Texture.from(bellImage),
      };

      setupScene(app);

      const handleResize = () => {
        const canvas = app.canvas; 
        const parent = canvas.parentElement;
        if (!parent) return;
        const scale = Math.min(parent.clientWidth / GAME_WIDTH, parent.clientHeight / GAME_HEIGHT);
        canvas.style.width = `${GAME_WIDTH * scale}px`;
        canvas.style.height = `${GAME_HEIGHT * scale}px`;
      };

      handleResize();
      window.addEventListener('resize', handleResize);
    };

    initPixi();

    return () => {
      
      if (autoStopTimeoutRef.current) clearTimeout(autoStopTimeoutRef.current);
      
      if (appRef.current) {
        appRef.current.destroy(true, { children: true });
        appRef.current = null;
      }
    };
  }, []);

  const setupScene = (app: Application) => {
    const bg = Sprite.from(bgImage);
    bg.width = GAME_WIDTH;
    bg.height = GAME_HEIGHT;
    app.stage.addChild(bg);

    const logo = Sprite.from(logoImage);
    logo.anchor.set(0.5);
    logo.x = GAME_WIDTH / 2;
    logo.y = 120;
    logo.scale.set(0.8);
    app.stage.addChild(logo);

    const reelStartX = 390;
    const reelSpacing = 325;
    const reelY = 210;

    const reelFrames = Sprite.from(reelFrameImage);
    reelFrames.x = reelStartX - 40;
    reelFrames.y = reelY - 40;
    reelFrames.scale.set(1.1);
    app.stage.addChild(reelFrames);

    reelsRef.current = [];
    for (let i = 0; i < REEL_COUNT; i++) {
      const reel = createReel(app, reelStartX + i * reelSpacing, reelY);
      reelsRef.current.push(reel);
    }

    const spinButton = Sprite.from(startSpinImage);
    spinButton.anchor.set(0.5);
    spinButton.x = GAME_WIDTH - 230;
    spinButton.y = GAME_HEIGHT / 2 + 60;
    spinButton.scale.set(0.7);
    spinButton.eventMode = 'static'; 
    spinButton.cursor = 'pointer';
    spinButtonRef.current = spinButton;
    
    spinButton.on('pointerdown', handleSpinInteraction);
    app.stage.addChild(spinButton);

    app.ticker.add(() => updateReels());
  };

  const createReel = (app: Application, x: number, y: number): Reel => {
    const reelContainer = new Container();
    reelContainer.x = x;
    reelContainer.y = y;
    app.stage.addChild(reelContainer);

    const symbolsContainer = new Container();
    reelContainer.addChild(symbolsContainer);

    const symbols: ReelSymbol[] = [];
    const symbolCount = 20;

    for (let i = 0; i < symbolCount; i++) {
      const symbolType = SYMBOL_TYPES[Math.floor(Math.random() * SYMBOL_TYPES.length)];
      const sprite = createSymbolSprite(symbolType);
      sprite.x = SYMBOL_SIZE / 2 + REEL_PADDING_X;
      sprite.y = i * (SYMBOL_SIZE + SYMBOL_SPACING) + SYMBOL_SIZE / 2;
      symbolsContainer.addChild(sprite);
      symbols.push({ sprite, type: symbolType });
    }

    const mask = new Graphics();
    mask.rect(REEL_PADDING_X, 0, SYMBOL_SIZE, SYMBOLS_VISIBLE * (SYMBOL_SIZE + SYMBOL_SPACING));
    mask.fill(0xffffff);
    
    reelContainer.addChild(mask);
    symbolsContainer.mask = mask;

    return { container: symbolsContainer, symbols, position: 0, spinning: false, spinSpeed: 0 };
  };

  const createSymbolSprite = (type: SymbolType): Sprite => {
    const texture = texturesRef.current[type];
    const sprite = new Sprite(texture);
    sprite.anchor.set(0.5);
    sprite.width = SYMBOL_SIZE * 0.8;
    sprite.height = SYMBOL_SIZE * 0.8;
    return sprite;
  };


  const handleSpinInteraction = () => {
    if (!spinButtonRef.current) return;
    if (isStoppingRef.current) return;

    if (isSpinningRef.current) {
     
      if (autoStopTimeoutRef.current) {
        clearTimeout(autoStopTimeoutRef.current);
        autoStopTimeoutRef.current = null;
      }
      
      performStop(); 
    } else {
      // === КОРИСТУВАЧ НАТИСНУВ СТАРТ ===
      isSpinningRef.current = true;
      isStoppingRef.current = false;
      spinButtonRef.current.texture = Texture.from(stopSpinImage);

      // старт
      reelsRef.current.forEach((reel) => {
        reel.spinning = true;
        reel.spinSpeed = 30 + Math.random() * 10;
        reel.targetStopTime = undefined;
      });

    
      autoStopTimeoutRef.current = setTimeout(() => {
    
        if (isSpinningRef.current && !isStoppingRef.current) {
            performStop();
        }
      }, 3000); 
    }
  };

  
  // виклик її і від кнопки і від таймера
  const performStop = () => {
    isStoppingRef.current = true; 
    if (spinButtonRef.current) {
        spinButtonRef.current.texture = Texture.from(startSpinImage);
    }
    stopReels();
  };

  const stopReels = () => {
    reelsRef.current.forEach((reel, index) => {
      setTimeout(() => {
        reel.targetStopTime = Date.now() + 300; 
      }, index * 150);
    });
  };

  const updateReels = () => {
    if (!isSpinningRef.current) return;

    let allStopped = true;

    reelsRef.current.forEach((reel) => {
      if (reel.spinning) {
        allStopped = false;

        if (reel.targetStopTime && Date.now() >= reel.targetStopTime) {
          const targetPosition =
            Math.round(reel.position / (SYMBOL_SIZE + SYMBOL_SPACING)) *
            (SYMBOL_SIZE + SYMBOL_SPACING);
            
          const diff = targetPosition - reel.position;
          
          if (Math.abs(diff) < 5) {
            reel.position = targetPosition;
            reel.spinning = false;
            reel.spinSpeed = 0;
            reel.targetStopTime = undefined;
          } else {
            reel.position += diff * 0.3;
          }
        } else {
          reel.position += reel.spinSpeed;
        }
      }

      const totalHeight = reel.symbols.length * (SYMBOL_SIZE + SYMBOL_SPACING);
      reel.symbols.forEach((symbol, index) => {
        const baseY = index * (SYMBOL_SIZE + SYMBOL_SPACING);
        let y = baseY - (reel.position % totalHeight);
        
        if (y < -SYMBOL_SIZE) {
          y += totalHeight;
          if (reel.spinning && !reel.targetStopTime) {
            const newType = SYMBOL_TYPES[Math.floor(Math.random() * SYMBOL_TYPES.length)];
            symbol.type = newType;
            symbol.sprite.texture = texturesRef.current[newType];
          }
        }
        symbol.sprite.y = y + SYMBOL_SIZE / 2;
      });
    });

    if (allStopped) {
      isSpinningRef.current = false;
      isStoppingRef.current = false;
      // Очист таймер
      if (autoStopTimeoutRef.current) {
        clearTimeout(autoStopTimeoutRef.current);
        autoStopTimeoutRef.current = null;
      }
      if (spinButtonRef.current) {
         spinButtonRef.current.texture = Texture.from(startSpinImage);
      }
    }
  };

  return (
    <div className="w-full h-screen flex items-center justify-center bg-background overflow-hidden">
      <div
        ref={canvasRef}
        className="relative max-w-full max-h-full flex items-center justify-center"
        style={{ aspectRatio: `${GAME_WIDTH}/${GAME_HEIGHT}` }}
      />
    </div>
  );
};