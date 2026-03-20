'use client'

import { useEffect, useRef, useState, useCallback } from 'react'

const GRID_SIZE = 20
const CELL_SIZE = 20
const GAME_SPEED = 120
const FOOD_COUNT = 15

const FOOD_COLORS = [
  '#ef4444', '#f97316', '#eab308', '#f59e0b',
  '#ec4899', '#a855f7', '#6366f1', '#3b82f6',
  '#06b6d4', '#14b8a6', '#f43f5e', '#8b5cf6'
]

type Direction = 'UP' | 'DOWN' | 'LEFT' | 'RIGHT'

interface Position {
  x: number
  y: number
}

interface FoodItem extends Position {
  color: string
}

type GameState = 'idle' | 'playing' | 'gameover'

export default function SnakeGame() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [gameState, setGameState] = useState<GameState>('idle')
  const [score, setScore] = useState(0)
  const [highScore, setHighScore] = useState(0)

  const snakeRef = useRef<Position[]>([{ x: 10, y: 10 }])
  const foodsRef = useRef<FoodItem[]>([])
  const directionRef = useRef<Direction | null>(null)
  const nextDirectionRef = useRef<Direction | null>(null)
  const scoreRef = useRef(0)
  const highScoreRef = useRef(0)
  const gameStateRef = useRef<GameState>('idle')

  useEffect(() => {
    scoreRef.current = score
  }, [score])

  useEffect(() => {
    highScoreRef.current = highScore
  }, [highScore])

  useEffect(() => {
    gameStateRef.current = gameState
  }, [gameState])

  const addNewFood = useCallback(() => {
    const snake = snakeRef.current
    const foods = foodsRef.current
    let newFood: Position
    let attempts = 0
    const maxAttempts = 100

    do {
      newFood = {
        x: Math.floor(Math.random() * GRID_SIZE),
        y: Math.floor(Math.random() * GRID_SIZE),
      }
      attempts++
    } while (
      attempts < maxAttempts &&
      (snake.some((segment) => segment.x === newFood.x && segment.y === newFood.y) ||
       foods.some((food) => food.x === newFood.x && food.y === newFood.y))
    )

    if (attempts >= maxAttempts) return null
    const color = FOOD_COLORS[Math.floor(Math.random() * FOOD_COLORS.length)]
    return { ...newFood, color }
  }, [])

  const initFoods = useCallback(() => {
    foodsRef.current = []
    for (let i = 0; i < FOOD_COUNT; i++) {
      const newFood = addNewFood()
      if (newFood) {
        foodsRef.current.push(newFood)
      }
    }
  }, [addNewFood])

  const draw = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    ctx.fillStyle = '#1a1a2e'
    ctx.fillRect(0, 0, canvas.width, canvas.height)

    ctx.strokeStyle = '#16213e'
    ctx.lineWidth = 0.5
    for (let i = 0; i <= GRID_SIZE; i++) {
      ctx.beginPath()
      ctx.moveTo(i * CELL_SIZE, 0)
      ctx.lineTo(i * CELL_SIZE, GRID_SIZE * CELL_SIZE)
      ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(0, i * CELL_SIZE)
      ctx.lineTo(GRID_SIZE * CELL_SIZE, i * CELL_SIZE)
      ctx.stroke()
    }

    const foods = foodsRef.current
    foods.forEach((food) => {
      ctx.fillStyle = food.color
      ctx.shadowColor = food.color
      ctx.shadowBlur = 10
      ctx.beginPath()
      ctx.arc(
        food.x * CELL_SIZE + CELL_SIZE / 2,
        food.y * CELL_SIZE + CELL_SIZE / 2,
        CELL_SIZE / 2 - 2,
        0,
        Math.PI * 2
      )
      ctx.fill()
    })
    ctx.shadowBlur = 0

    const snake = snakeRef.current
    snake.forEach((segment, index) => {
      if (index === 0) {
        const headX = segment.x * CELL_SIZE + CELL_SIZE / 2
        const headY = segment.y * CELL_SIZE + CELL_SIZE / 2
        const headRadius = CELL_SIZE / 2 - 1
        
        ctx.fillStyle = '#4ade80'
        ctx.shadowColor = '#22c55e'
        ctx.shadowBlur = 8
        ctx.beginPath()
        ctx.arc(headX, headY, headRadius, 0, Math.PI * 2)
        ctx.fill()
        ctx.shadowBlur = 0

        ctx.strokeStyle = '#166534'
        ctx.lineWidth = 1.5
        ctx.lineCap = 'round'

        const angle = directionRef.current === 'UP' ? -Math.PI / 2 :
                      directionRef.current === 'DOWN' ? Math.PI / 2 :
                      directionRef.current === 'LEFT' ? Math.PI : 0

        ctx.save()
        ctx.translate(headX, headY)
        ctx.rotate(angle)

        ctx.beginPath()
        ctx.arc(-3, -4, 2, 0, Math.PI * 2)
        ctx.stroke()
        ctx.beginPath()
        ctx.arc(3, -4, 2, 0, Math.PI * 2)
        ctx.stroke()

        ctx.beginPath()
        ctx.arc(0, 1, 3, 0, Math.PI)
        ctx.stroke()

        ctx.beginPath()
        ctx.moveTo(-4, 6)
        ctx.quadraticCurveTo(-2, 8, 0, 6)
        ctx.quadraticCurveTo(2, 8, 4, 6)
        ctx.stroke()

        ctx.strokeStyle = '#166534'
        ctx.lineWidth = 1
        ctx.beginPath()
        ctx.moveTo(headRadius - 2, -2)
        ctx.lineTo(headRadius + 3, -3)
        ctx.moveTo(headRadius - 2, 2)
        ctx.lineTo(headRadius + 3, 3)
        ctx.stroke()

        ctx.restore()
      } else {
        const alpha = 1 - (index / snake.length) * 0.4
        const bodyRadius = CELL_SIZE / 2 - 2
        
        ctx.fillStyle = `rgba(74, 222, 128, ${alpha})`
        ctx.shadowColor = '#22c55e'
        ctx.shadowBlur = 4
        ctx.beginPath()
        ctx.arc(
          segment.x * CELL_SIZE + CELL_SIZE / 2,
          segment.y * CELL_SIZE + CELL_SIZE / 2,
          bodyRadius,
          0,
          Math.PI * 2
        )
        ctx.fill()
        ctx.shadowBlur = 0
      }
    })

    ctx.shadowBlur = 0
  }, [])

  const startGame = useCallback(() => {
    snakeRef.current = [{ x: 10, y: 10 }]
    const directions: Direction[] = ['UP', 'DOWN', 'LEFT', 'RIGHT']
    const randomDirection = directions[Math.floor(Math.random() * 4)]
    directionRef.current = randomDirection
    nextDirectionRef.current = randomDirection
    gameStateRef.current = 'playing'
    setScore(0)
    initFoods()
    setGameState('playing')
  }, [initFoods])

  useEffect(() => {
    if (gameState !== 'playing') return

    const runGameStep = () => {
      if (!nextDirectionRef.current) return
      directionRef.current = nextDirectionRef.current
      const snake = snakeRef.current
      const head = { ...snake[0] }

      switch (directionRef.current) {
        case 'UP':
          head.y -= 1
          break
        case 'DOWN':
          head.y += 1
          break
        case 'LEFT':
          head.x -= 1
          break
        case 'RIGHT':
          head.x += 1
          break
      }

      if (head.x < 0 || head.x >= GRID_SIZE || head.y < 0 || head.y >= GRID_SIZE) {
        setGameState('gameover')
        if (scoreRef.current > highScoreRef.current) {
          setHighScore(scoreRef.current)
        }
        return
      }

      if (snake.some((segment) => segment.x === head.x && segment.y === head.y)) {
        setGameState('gameover')
        if (scoreRef.current > highScoreRef.current) {
          setHighScore(scoreRef.current)
        }
        return
      }

      snake.unshift(head)

      const foodIndex = foodsRef.current.findIndex(
        (food) => food.x === head.x && food.y === head.y
      )

      if (foodIndex !== -1) {
        setScore((prev) => prev + 10)
        foodsRef.current.splice(foodIndex, 1)
        const newFood = addNewFood()
        if (newFood) {
          foodsRef.current.push(newFood)
        }
      } else {
        snake.pop()
      }

      draw()
    }

    const intervalId = setInterval(runGameStep, GAME_SPEED)
    return () => clearInterval(intervalId)
  }, [gameState, draw, addNewFood])

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === ' ') {
        if (gameStateRef.current !== 'playing') {
          startGame()
        }
        e.preventDefault()
        return
      }

      if (gameStateRef.current !== 'playing') return

      const currentDir = directionRef.current

      const canChangeDirection = (newDir: Direction) => {
        if (!currentDir) return true
        const opposite: Record<Direction, Direction> = {
          'UP': 'DOWN',
          'DOWN': 'UP',
          'LEFT': 'RIGHT',
          'RIGHT': 'LEFT'
        }
        return currentDir !== opposite[newDir]
      }

      switch (e.key) {
        case 'ArrowUp':
        case 'w':
        case 'W':
          if (canChangeDirection('UP')) {
            nextDirectionRef.current = 'UP'
          }
          e.preventDefault()
          break
        case 'ArrowDown':
        case 's':
        case 'S':
          if (canChangeDirection('DOWN')) {
            nextDirectionRef.current = 'DOWN'
          }
          e.preventDefault()
          break
        case 'ArrowLeft':
        case 'a':
        case 'A':
          if (canChangeDirection('LEFT')) {
            nextDirectionRef.current = 'LEFT'
          }
          e.preventDefault()
          break
        case 'ArrowRight':
        case 'd':
        case 'D':
          if (canChangeDirection('RIGHT')) {
            nextDirectionRef.current = 'RIGHT'
          }
          e.preventDefault()
          break
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [startGame])

  useEffect(() => {
    draw()
  }, [draw])

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex flex-col items-center justify-center p-4">
      <div className="mb-4 text-center">
        <h1 className="text-3xl font-bold text-white mb-1">贪吃蛇游戏</h1>
        <p className="text-slate-400 text-sm">使用方向键或 WASD 控制</p>
      </div>

      <div className="flex gap-4 mb-4">
        <div className="bg-slate-800/50 border border-slate-700 rounded-lg px-4 py-3 min-w-[100px]">
          <p className="text-xs text-slate-400 text-center">分数</p>
          <p className="text-2xl font-bold text-green-400 text-center">{score}</p>
        </div>
        <div className="bg-slate-800/50 border border-slate-700 rounded-lg px-4 py-3 min-w-[100px]">
          <p className="text-xs text-slate-400 text-center">最高分</p>
          <p className="text-2xl font-bold text-yellow-400 text-center">{highScore}</p>
        </div>
      </div>

      <div className="relative">
        <div className="bg-slate-800/30 border border-slate-600 p-2 rounded-xl shadow-2xl shadow-green-500/10">
          <canvas
            ref={canvasRef}
            width={GRID_SIZE * CELL_SIZE}
            height={GRID_SIZE * CELL_SIZE}
            className="rounded-lg"
          />
        </div>

        {(gameState === 'idle' || gameState === 'gameover') && (
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm rounded-lg flex flex-col items-center justify-center gap-4">
            {gameState === 'gameover' && (
              <div className="text-center">
                <p className="text-2xl font-bold text-red-400 mb-2">游戏结束</p>
                <p className="text-lg text-white">
                  得分: <span className="text-green-400 font-bold">{score}</span>
                </p>
                {score === highScore && score > 0 && (
                  <p className="text-yellow-400 mt-2">新纪录!</p>
                )}
              </div>
            )}
            {gameState === 'idle' && (
              <p className="text-lg text-slate-300 mb-2">准备好了吗？</p>
            )}
            <button
              onClick={startGame}
              className="bg-green-500 hover:bg-green-600 text-white font-semibold px-8 py-3 text-lg rounded-lg shadow-lg shadow-green-500/30 transition-all hover:scale-105"
            >
              {gameState === 'gameover' ? '再来一局' : '开始游戏'}
            </button>
          </div>
        )}
      </div>

      <div className="mt-4 grid grid-cols-3 gap-1">
        <div></div>
        <button className="bg-slate-800 border border-slate-600 text-slate-300 h-10 w-10 rounded-lg hover:bg-slate-700">
          ↑
        </button>
        <div></div>
        <button className="bg-slate-800 border border-slate-600 text-slate-300 h-10 w-10 rounded-lg hover:bg-slate-700">
          ←
        </button>
        <button className="bg-slate-800 border border-slate-600 text-slate-300 h-10 w-10 rounded-lg hover:bg-slate-700">
          ↓
        </button>
        <button className="bg-slate-800 border border-slate-600 text-slate-300 h-10 w-10 rounded-lg hover:bg-slate-700">
          →
        </button>
      </div>

      <footer className="mt-6 text-slate-500 text-sm text-center">
        方向键或 WASD 控制 · 空格键开始游戏
      </footer>
    </div>
  )
}
