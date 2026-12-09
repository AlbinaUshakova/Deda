// src/components/BlocksGrid.tsx
'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { blockPointerAnchor } from '@/lib/blockPointer';
import { useGameClock } from '@/lib/useGameClock';
import {readGameRecord,saveGameRecord} from '@/lib/gameRecord';
import { createPortal } from 'react-dom';

const BOARD_SIZE = 8;
const PREVIEW_SCALE = 0.78;
const BOARD_PIXEL_SIZE = 'var(--game-board-size, min(56dvh, clamp(240px, 100%, 480px)))';
const GRID_GAP_PX = 4;

type CellColor = string | null;
type ShapeCell = { r: number; c: number };

type Difficulty = 'easy' | 'medium' | 'hard';

type Shape = { id: string; cells: ShapeCell[]; difficulty: Difficulty };
type Piece = { id: string; shape: Shape; color: string };

type HoverPos = { row: number; col: number } | null;
type DragState = { piece: Piece; pointerX: number; pointerY: number; lift: number } | null;

type BlocksGridProps = {
  roundId: number;
  onRoundFinished: () => void;
  onRestartRequested: () => void;
  onGameOver: () => void;
  topActions?: React.ReactNode;
  paletteSlotId?: string;
  palettePlacement?: 'side' | 'bottom';
};

type ClearedCell = {
  r: number;
  c: number;
  color1: string;
  color2: string;
};

const SHAPES: Shape[] = [
  {
    id: 'line4',
    difficulty: 'easy',
    cells: [
      { r: 0, c: 0 },
      { r: 0, c: 1 },
      { r: 0, c: 2 },
      { r: 0, c: 3 },
    ],
  },
  {
    id: 'L3',
    difficulty: 'easy',
    cells: [
      { r: 0, c: 0 },
      { r: 1, c: 0 },
      { r: 1, c: 1 },
    ],
  },
  {
    id: 'square3',
    difficulty: 'medium',
    cells: [
      { r: 0, c: 0 },
      { r: 0, c: 1 },
      { r: 0, c: 2 },
      { r: 1, c: 0 },
      { r: 1, c: 1 },
      { r: 1, c: 2 },
      { r: 2, c: 0 },
      { r: 2, c: 1 },
      { r: 2, c: 2 },
    ],
  },
  {
    id: 'bigL',
    difficulty: 'hard',
    cells: [
      { r: 0, c: 0 },
      { r: 1, c: 0 },
      { r: 2, c: 0 },
      { r: 2, c: 1 },
    ],
  },
  {
    id: 'line3',
    difficulty: 'easy',
    cells: [
      { r: 0, c: 0 },
      { r: 0, c: 1 },
      { r: 0, c: 2 },
    ],
  },
  {
    id: 'square2',
    difficulty: 'easy',
    cells: [
      { r: 0, c: 0 },
      { r: 0, c: 1 },
      { r: 1, c: 0 },
      { r: 1, c: 1 },
    ],
  },
  {
    id: 'plus5',
    difficulty: 'medium',
    cells: [
      { r: 0, c: 1 },
      { r: 1, c: 0 },
      { r: 1, c: 1 },
      { r: 1, c: 2 },
      { r: 2, c: 1 },
    ],
  },
  {
    id: 'U5',
    difficulty: 'hard',
    cells: [
      { r: 0, c: 0 },
      { r: 0, c: 2 },
      { r: 1, c: 0 },
      { r: 1, c: 1 },
      { r: 1, c: 2 },
    ],
  },
  {
    id: 'T4',
    difficulty: 'medium',
    cells: [
      { r: 0, c: 0 },
      { r: 0, c: 1 },
      { r: 0, c: 2 },
      { r: 1, c: 1 },
    ],
  },
  {
    id: 'zigzag4',
    difficulty: 'medium',
    cells: [
      { r: 0, c: 0 },
      { r: 0, c: 1 },
      { r: 1, c: 1 },
      { r: 1, c: 2 },
    ],
  },
  {
    id: 'single1',
    difficulty: 'easy',
    cells: [{ r: 0, c: 0 }],
  },
  {
    id: 'vline4',
    difficulty: 'medium',
    cells: [
      { r: 0, c: 0 },
      { r: 1, c: 0 },
      { r: 2, c: 0 },
      { r: 3, c: 0 },
    ],
  },
  {
    id: 'vline3',
    difficulty: 'easy',
    cells: [
      { r: 0, c: 0 },
      { r: 1, c: 0 },
      { r: 2, c: 0 },
    ],
  },
];

const TYPE_COLORS = [
  'var(--shape-orange)',
  'var(--shape-purple)',
  'var(--shape-blue)',
  'var(--shape-green)',
];

function randomInt(max: number): number {
  return Math.floor(Math.random() * max);
}

function randomPaletteColor() {
  return TYPE_COLORS[randomInt(TYPE_COLORS.length)];
}

function pickDistinctBagColors(count: number): string[] {
  const shuffledColors = [...TYPE_COLORS];
  for (let i = shuffledColors.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffledColors[i], shuffledColors[j]] = [shuffledColors[j], shuffledColors[i]];
  }
  return shuffledColors.slice(0, count);
}

function createEmptyBoard(): CellColor[][] {
  return Array.from({ length: BOARD_SIZE }, () =>
    Array<CellColor>(BOARD_SIZE).fill(null),
  );
}

function getBoardFillRatio(board: CellColor[][]): number {
  const total = BOARD_SIZE * BOARD_SIZE;
  let filled = 0;

  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      if (board[r][c] !== null) filled++;
    }
  }

  return filled / total;
}

// можно ли поставить фигуру в конкретное место
function canPlace(
  board: CellColor[][],
  shape: Shape,
  baseRow: number,
  baseCol: number,
): boolean {
  const minRow = Math.min(...shape.cells.map(cell => cell.r));
  const maxRow = Math.max(...shape.cells.map(cell => cell.r));
  const minCol = Math.min(...shape.cells.map(cell => cell.c));
  const maxCol = Math.max(...shape.cells.map(cell => cell.c));

  if (baseRow + minRow < 0 || baseCol + minCol < 0) return false;
  if (baseRow + maxRow >= BOARD_SIZE || baseCol + maxCol >= BOARD_SIZE) return false;

  for (const cell of shape.cells) {
    const r = baseRow + cell.r;
    const c = baseCol + cell.c;
    if (r < 0 || r >= BOARD_SIZE || c < 0 || c >= BOARD_SIZE) return false;
    if (board[r][c] !== null) return false;
  }
  return true;
}

// физически кладём фигуру на поле
function placePiece(
  board: CellColor[][],
  shape: Shape,
  baseRow: number,
  baseCol: number,
  color: string,
) {
  if (!canPlace(board, shape, baseRow, baseCol)) {
    return board.map(row => [...row]);
  }

  const next = board.map(row => [...row]);
  for (const cell of shape.cells) {
    const r = baseRow + cell.r;
    const c = baseCol + cell.c;
    next[r][c] = color;
  }
  return next;
}

// фигура вообще где-то помещается на текущем поле?
function shapeHasAnyMove(board: CellColor[][], shape: Shape): boolean {
  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      if (canPlace(board, shape, r, c)) return true;
    }
  }
  return false;
}

function isLineShape(shape: Shape): boolean {
  const sameRow = shape.cells.every(cell => cell.r === shape.cells[0].r);
  const sameCol = shape.cells.every(cell => cell.c === shape.cells[0].c);
  return sameRow || sameCol;
}

// ровно 3 разных фигуры
// минимум одна точно ставится
// остальные могут быть «заглушками» и усложнять игру
function makeBag(board: CellColor[][]): Piece[] {
  const fill = getBoardFillRatio(board);

  // фигуры, которые вообще можно куда-то поставить
  const availableShapes = SHAPES.filter(shape =>
    shapeHasAnyMove(board, shape),
  );

  // если нет ни одной доступной фигуры — честный game over
  if (availableShapes.length === 0) {
    return [];
  }

  // веса сложностей в зависимости от заполненности
  let weights: { easy: number; medium: number; hard: number };

  if (fill < 0.25) {
    weights = { easy: 6, medium: 3, hard: 1 };
  } else if (fill < 0.6) {
    weights = { easy: 4, medium: 3, hard: 2 };
  } else {
    weights = { easy: 8, medium: 1, hard: 0 };
  }

  const shapeWeight = (shape: Shape) =>
    shape.difficulty === 'easy'
      ? weights.easy
      : shape.difficulty === 'medium'
        ? weights.medium
        : weights.hard;

  // --- 1. выбираем ОДНУ гарантированно ставящуюся фигуру (из availableShapes) ---

  const poolAvailable: Shape[] = [];
  for (const s of availableShapes) {
    const w = Math.max(shapeWeight(s), 1);
    for (let i = 0; i < w; i++) {
      poolAvailable.push(s);
    }
  }

  const guaranteedShape =
    poolAvailable.length > 0
      ? poolAvailable[randomInt(poolAvailable.length)]
      : availableShapes[randomInt(availableShapes.length)];

  const pickedShapes: Shape[] = [guaranteedShape];
  const usedIds = new Set<string>([guaranteedShape.id]);
  let pickedLineShapes = isLineShape(guaranteedShape) ? 1 : 0;

  // --- 2. добираем до 3 разных фигур из ВСЕХ SHAPES (могут не влезать) ---

  const poolAll: Shape[] = [];
  for (const s of SHAPES) {
    const w = Math.max(shapeWeight(s), 1);
    for (let i = 0; i < w; i++) {
      poolAll.push(s);
    }
  }

  // тасуем общий пул
  for (let i = poolAll.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [poolAll[i], poolAll[j]] = [poolAll[j], poolAll[i]];
  }

  for (const s of poolAll) {
    if (pickedShapes.length >= 3) break;
    if (usedIds.has(s.id)) continue; // только разные фигуры
    if (pickedLineShapes >= 1 && isLineShape(s)) continue; // в одной раздаче допускаем максимум одну линейную фигуру
    pickedShapes.push(s);
    usedIds.add(s.id);
    if (isLineShape(s)) pickedLineShapes += 1;
  }

  // safety: если вдруг ещё не набрали 3 (например, мало фигур в SHAPES)
  if (pickedShapes.length < 3) {
    for (const s of SHAPES) {
      if (pickedShapes.length >= 3) break;
      if (usedIds.has(s.id)) continue;
      if (pickedLineShapes >= 1 && isLineShape(s)) continue;
      pickedShapes.push(s);
      usedIds.add(s.id);
      if (isLineShape(s)) pickedLineShapes += 1;
    }
  }

  const now = Date.now();
  const bagColors = pickDistinctBagColors(pickedShapes.length);

  return pickedShapes.map((shape, idx) => ({
    id: `p_${shape.id}_${now}_${idx}`,
    shape,
    // В одной раздаче все 3 фигуры должны иметь разные цвета.
    color: bagColors[idx],
  }));
}

function clearLines(board: CellColor[][]) {
  let cleared = 0;
  let next = board.map(row => [...row]);
  const clearedCellsRaw: { r: number; c: number }[] = [];

  // строки
  for (let r = 0; r < BOARD_SIZE; r++) {
    if (next[r].every(c => c !== null)) {
      cleared++;
      for (let c = 0; c < BOARD_SIZE; c++) {
        clearedCellsRaw.push({ r, c });
        next[r][c] = null;
      }
    }
  }

  // столбцы
  for (let c = 0; c < BOARD_SIZE; c++) {
    let full = true;
    for (let r = 0; r < BOARD_SIZE; r++) {
      if (next[r][c] === null) {
        full = false;
        break;
      }
    }
    if (full) {
      cleared++;
      for (let r = 0; r < BOARD_SIZE; r++) {
        clearedCellsRaw.push({ r, c });
        next[r][c] = null;
      }
    }
  }

  return { board: next, cleared, clearedCellsRaw };
}

function hasAnyMove(board: CellColor[][], pieces: Piece[]): boolean {
  for (const piece of pieces) {
    for (let r = 0; r < BOARD_SIZE; r++) {
      for (let c = 0; c < BOARD_SIZE; c++) {
        if (canPlace(board, piece.shape, r, c)) return true;
      }
    }
  }
  return false;
}

function findNearestValidPos(
  board: CellColor[][],
  shape: Shape,
  baseRow: number,
  baseCol: number,
  radius: number,
): HoverPos {
  if (canPlace(board, shape, baseRow, baseCol)) {
    return { row: baseRow, col: baseCol };
  }

  let best: HoverPos = null;
  let bestDist = Infinity;

  for (let dr = -radius; dr <= radius; dr++) {
    for (let dc = -radius; dc <= radius; dc++) {
      const r = baseRow + dr;
      const c = baseCol + dc;
      if (r < 0 || r >= BOARD_SIZE || c < 0 || c >= BOARD_SIZE) continue;
      if (!canPlace(board, shape, r, c)) continue;

      const d = Math.abs(dr) + Math.abs(dc);
      if (d < bestDist) {
        bestDist = d;
        best = { row: r, col: c };
      }
    }
  }
  return best;
}

export default function BlocksGrid({
  roundId,
  onRoundFinished,
  onRestartRequested,
  onGameOver,
  topActions,
  paletteSlotId = 'blocks-palette-slot',
  palettePlacement = 'side',
}: BlocksGridProps) {
  const { paused, scheduleGame, cancelGame } = useGameClock();
  const [board, setBoard] = useState<CellColor[][]>(() => createEmptyBoard());
  const [bag, setBag] = useState<Piece[]>([]);
  const [drag, setDrag] = useState<DragState>(null);
  const [hover, setHover] = useState<HoverPos>(null);

  const [score, setScore] = useState(0);
  const [record,setRecord] = useState(0);
  useEffect(()=>{const update=()=>setRecord(readGameRecord());update();window.addEventListener('storage',update);return()=>window.removeEventListener('storage',update);},[]);
  useEffect(()=>{if(score>record)setRecord(saveGameRecord(score));},[score,record]);
  const [gameOver, setGameOver] = useState(false);
  const [showPlacementTip, setShowPlacementTip] = useState(false);
  useEffect(() => { try { setShowPlacementTip(!localStorage.getItem('deda_blocks_placement_seen')); } catch { setShowPlacementTip(true); } }, []);
  const [selectedPiece, setSelectedPiece] = useState<Piece | null>(null);
  const lossTimerRef = useRef<number | null>(null);
  const [clearedCells, setClearedCells] = useState<ClearedCell[]>([]);

  const boardRef = useRef<HTMLDivElement | null>(null);
  const [cellSize, setCellSize] = useState(48);

  const [paletteContainer, setPaletteContainer] = useState<HTMLElement | null>(
    null,
  );
  const boardPixelSize = BOARD_PIXEL_SIZE;

  useEffect(() => {
    const el = document.getElementById(paletteSlotId);
    setPaletteContainer(el);
  }, [paletteSlotId, roundId]);

  useEffect(() => {
    const measure = () => {
      if (!boardRef.current) return;
      const rect = boardRef.current.getBoundingClientRect();
      if (!rect.width) return;
      const size = (rect.width - GRID_GAP_PX * (BOARD_SIZE - 1)) / BOARD_SIZE;
      if (Number.isFinite(size) && size > 0) {
        setCellSize(size);
      }
    };

    measure();
    window.addEventListener('resize', measure);

    let ro: ResizeObserver | null = null;
    if (typeof window !== 'undefined' && 'ResizeObserver' in window && boardRef.current) {
      ro = new ResizeObserver(() => measure());
      ro.observe(boardRef.current);
    }

    return () => {
      window.removeEventListener('resize', measure);
      if (ro) ro.disconnect();
    };
  }, []);

  const queueGameOver = useCallback(() => {
    if (lossTimerRef.current) cancelGame(lossTimerRef.current);
    lossTimerRef.current = scheduleGame(() => { setGameOver(true); setSelectedPiece(null); onGameOver(); }, 600);
  }, [onGameOver, scheduleGame, cancelGame]);
  useEffect(() => () => { if(lossTimerRef.current) cancelGame(lossTimerRef.current); }, [cancelGame]);

  const commitMove = useCallback((piece: Piece, row: number, col: number) => {
    if(paused || gameOver || !bag.some(item => item.id === piece.id) || !canPlace(board,piece.shape,row,col)) return;
    setShowPlacementTip(false);
    try { localStorage.setItem('deda_blocks_placement_seen', '1'); } catch {}
    const result = clearLines(placePiece(board,piece.shape,row,col,piece.color));
    setBoard(result.board); setScore(value => value + result.cleared); setHover(null); setSelectedPiece(null);
    if(result.cleared > 0 && result.clearedCellsRaw.length) {
      setClearedCells(result.clearedCellsRaw.map(cell => ({...cell,color1:randomPaletteColor(),color2:randomPaletteColor()})));
      scheduleGame(() => setClearedCells([]),1900);
    }
    const rest = bag.filter(item => item.id !== piece.id);
    setBag(rest);
    if(rest.length === 0) onRoundFinished();
    else if(!hasAnyMove(result.board,rest)) queueGameOver();
  },[bag,board,gameOver,paused,onRoundFinished,queueGameOver,scheduleGame]);

  // новый раунд: подбираем мешок
  useEffect(() => {
    if (roundId <= 0) return;

    const newBag = makeBag(board);
    setBag(newBag);

    if (newBag.length === 0 || !hasAnyMove(board, newBag)) {
      queueGameOver();
    } else {
      setGameOver(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roundId]);

  useEffect(() => { if (paused) { setDrag(null); setHover(null); setSelectedPiece(null); } }, [paused]);

  // drag & drop
  useEffect(() => {
    if (!drag) return;

    const onMove = (e: PointerEvent) => {
      setDrag(prev =>
        prev ? { ...prev, pointerX: e.clientX, pointerY: e.clientY } : prev,
      );

      if (!boardRef.current) {
        setHover(null);
        return;
      }

      const piece = drag.piece;
      if (!piece) {
        setHover(null);
        return;
      }

      const rect = boardRef.current.getBoundingClientRect();

      const maxCol = Math.max(...piece.shape.cells.map(c => c.c)) + 1;
      const maxRow = Math.max(...piece.shape.cells.map(c => c.r)) + 1;

      const {col:baseCol,row:baseRow} = blockPointerAnchor(e.clientX,e.clientY,rect.left,rect.top,cellSize,maxCol,maxRow,drag.lift);

      const nearest = findNearestValidPos(
        board,
        piece.shape,
        baseRow,
        baseCol,
        2,
      );
      setHover(nearest);
    };

    const onUp = (event: PointerEvent) => {
      const piece=drag.piece;
      const rect=boardRef.current?.getBoundingClientRect();
      setDrag(null);setHover(null);
      if(!rect || paused || gameOver) return;
      const width=Math.max(...piece.shape.cells.map(cell => cell.c))+1;
      const height=Math.max(...piece.shape.cells.map(cell => cell.r))+1;
      const {col,row}=blockPointerAnchor(event.clientX,event.clientY,rect.left,rect.top,cellSize,width,height,drag.lift);
      const position=findNearestValidPos(board,piece.shape,row,col,2);
      if(position) commitMove(piece,position.row,position.col);
    };

    const onCancel = () => { setDrag(null); setHover(null); };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onCancel);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onCancel);
    };
  }, [drag,board,cellSize,gameOver,paused,commitMove]);

  const dragPiece = drag?.piece ?? null;

  const startDrag = (piece: Piece, e: React.PointerEvent) => {
    if (paused || !bag.find(p => p.id === piece.id) || gameOver) return;
    e.preventDefault();
    setDrag({ piece, pointerX: e.clientX, pointerY: e.clientY, lift:e.pointerType==='touch'?70:0 });
  };

  const handleRestart = () => {
    if(lossTimerRef.current) cancelGame(lossTimerRef.current);
    setSelectedPiece(null);
    setBoard(createEmptyBoard());
    setScore(0);
    setBag([]);
    setGameOver(false);
    setDrag(null);
    setHover(null);
    setClearedCells([]);
    onRestartRequested();
  };

  let ghostWidth = 0;
  let ghostHeight = 0;
  if (dragPiece) {
    const maxCol = Math.max(...dragPiece.shape.cells.map(c => c.c)) + 1;
    const maxRow = Math.max(...dragPiece.shape.cells.map(c => c.r)) + 1;
    ghostWidth = maxCol * cellSize;
    ghostHeight = maxRow * cellSize;
  }
  return (
    <div className="blocks-grid-root flex justify-center w-full py-2">
      <div className="flex w-full max-w-6xl justify-center">
        <div
          className="flex flex-col items-stretch relative"
          style={{ width: `min(100%, ${boardPixelSize})` }}
        >
          <div className="mb-[clamp(4px,0.8vh,8px)] px-1 relative z-[70]">
            <div className="blocks-grid-score">
              <span>Очки: <strong>{score}</strong></span><span>Рекорд: <strong>{record}</strong></span>
              {topActions}
            </div>
          </div>

          {/* поле */}
          <div
            ref={boardRef}
            role="group"
            aria-label="Игровое поле 8 на 8"
            className={`blocks-grid-board relative grid grid-cols-8 gap-[4px]${gameOver ? ' is-finished' : ''}`}
            style={{
              width: '100%',
              aspectRatio: '1 / 1',
              minHeight: 240,
              marginTop: 0,
            }}
          >
            {board.map((row, r) =>
              row.map((color, c) => {
                const showHover =
                  hover &&
                  dragPiece &&
                  canPlace(board, dragPiece.shape, hover.row, hover.col) &&
                  dragPiece.shape.cells.some(
                    cell =>
                      cell.r + hover.row === r &&
                      cell.c + hover.col === c,
                  );

                const flash = clearedCells.find(
                  cell => cell.r === r && cell.c === c,
                );

                return (
                  <button
                    key={`${r}-${c}`}
                    type="button"
                    data-row={r}
                    data-col={c}
                    aria-label={`Ряд ${r+1}, клетка ${c+1}${color ? ', занята' : ', свободна'}`}
                    disabled={gameOver || paused}
                    tabIndex={selectedPiece && r===0 && c===0 ? 0 : -1}
                    onClick={() => { if(selectedPiece) commitMove(selectedPiece,r,c); }}
                    onKeyDown={event => {
                      const offset:Record<string,[number,number]>={ArrowLeft:[0,-1],ArrowRight:[0,1],ArrowUp:[-1,0],ArrowDown:[1,0]};
                      const delta=offset[event.key]; if(!delta) return;event.preventDefault();
                      boardRef.current?.querySelector<HTMLButtonElement>(`[data-row="${Math.max(0,Math.min(7,r+delta[0]))}"][data-col="${Math.max(0,Math.min(7,c+delta[1]))}"]`)?.focus();
                    }}
                    className="blocks-grid-cell relative overflow-hidden rounded-lg bg-[var(--grid-cell)] transition-all duration-150"
                  >
                    {color && (
                      <div
                        className="blocks-grid-filled-cell w-full h-full"
                        style={{ backgroundColor: color, borderRadius: 8 }}
                      />
                    )}

                    {showHover && (
                      <div className="blocks-grid-hover-cell absolute inset-[3px] rounded-md pointer-events-none" style={{backgroundColor:dragPiece?.color}} aria-hidden="true"/>
                    )}

                    {flash && (
                      <div
                        className="absolute inset-[2px] rounded-md cell-flash pointer-events-none"
                        style={
                          {
                            '--c1': flash.color1,
                            '--c2': flash.color2,
                          } as React.CSSProperties
                        }
                      />
                    )}
                  </button>
                );
              }),
            )}

            {gameOver && (
              <div className="game-over-backdrop">
                <div className="game-over-dialog" role="dialog" aria-labelledby="game-over-title" aria-describedby="game-over-description">
                  <h2 id="game-over-title">Ходов больше нет</h2>
                  <p id="game-over-description">Можно сыграть ещё или вернуться к чтению.</p>
                  <div className="game-over-actions">
                    <button autoFocus type="button" onClick={handleRestart} className="ui-button ui-button-primary">Сыграть снова</button>
                    <Link href="/study/all" className="ui-button ui-button-secondary">Читать</Link>
                  </div>
                </div>
              </div>
            )}

          </div>

          {showPlacementTip && roundId > 0 && !gameOver && <p className="blocks-placement-hint">Перетащи фигуру на поле</p>}

        </div>
      </div>

      {/* призрак фигуры */}
      {drag && dragPiece && (
        <div
          className="pointer-events-none fixed z-[1000]"
          style={{
            left: drag.pointerX - ghostWidth / 2,
            top: drag.pointerY - ghostHeight / 2 - drag.lift,
          }}
        >
          <PieceSVG piece={dragPiece} cellSize={cellSize} />
        </div>
      )}

      {/* палитра фигур слева */}
      {paletteContainer && !gameOver &&
        createPortal(
          <div
            className={
              palettePlacement === 'bottom'
                ? 'flex w-full flex-row items-center justify-center gap-[clamp(14px,2.2vw,24px)] overflow-hidden py-2'
                : 'flex h-full w-full flex-col items-center justify-center gap-[clamp(16px,2.8vh,30px)] overflow-visible py-1'
            }
          >
            {bag.map((piece,index) => {
              const widthCells =
                Math.max(...piece.shape.cells.map(c => c.c)) + 1;
              const heightCells =
                Math.max(...piece.shape.cells.map(c => c.r)) + 1;
              const isDragging = dragPiece?.id === piece.id;

              const previewCellSize = cellSize * PREVIEW_SCALE;

              return (
                <button
                  key={piece.id}
                  type="button"
                  aria-label={`Фигура ${index+1}, ${piece.shape.cells.length} клеток`}
                  disabled={paused}
                  aria-pressed={selectedPiece?.id === piece.id}
                  onClick={event => {setSelectedPiece(piece);if(event.detail===0) boardRef.current?.querySelector<HTMLButtonElement>('[data-row="0"][data-col="0"]')?.focus();}}
                  onPointerDown={e => startDrag(piece, e)}
                  className="game-piece-button cursor-pointer touch-none"
                  style={{
                    width: widthCells * previewCellSize,
                    height: heightCells * previewCellSize,
                    opacity: isDragging ? 0.2 : 1,
                  }}
                >
                  <PieceSVG piece={piece} cellSize={previewCellSize} />
                </button>
              );
            })}
          </div>,
          paletteContainer,
        )}

      <style jsx>{`
        @keyframes flashTwice {
          0% {
            opacity: 0;
            transform: scale(1);
            background: var(--c1);
          }
          10% {
            opacity: 1;
            transform: scale(1.05);
          }
          25% {
            opacity: 0;
          }
          50% {
            opacity: 1;
            transform: scale(1.08);
            background: var(--c2);
          }
          75% {
            opacity: 0;
            transform: scale(0.95);
          }
          100% {
            opacity: 0;
            transform: scale(0.9);
          }
        }

        .cell-flash {
          animation: flashTwice 1.8s ease-in-out forwards;
        }
      `}</style>
    </div>
  );
}

function PieceSVG({ piece, cellSize }: { piece: Piece; cellSize: number }) {
  const widthCells = Math.max(...piece.shape.cells.map(c => c.c)) + 1;
  const heightCells = Math.max(...piece.shape.cells.map(c => c.r)) + 1;

  return (
    <svg width={widthCells * cellSize} height={heightCells * cellSize}>
      {piece.shape.cells.map((cell, i) => (
        <rect
          key={i}
          x={cell.c * cellSize}
          y={cell.r * cellSize}
          width={cellSize}
          height={cellSize}
          rx={cellSize * 0.25}
          ry={cellSize * 0.25}
          fill={piece.color}
        />
      ))}
    </svg>
  );
}
