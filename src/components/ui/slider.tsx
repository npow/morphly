"use client"

import * as React from "react"
import { cn } from "@/lib/utils"

interface SliderProps {
  value: number
  onChange?: (value: number) => void
  min?: number
  max?: number
  step?: number
  disabled?: boolean
  className?: string
}

const Slider = React.forwardRef<HTMLDivElement, SliderProps>(
  (
    {
      value,
      onChange,
      min = 0,
      max = 100,
      step = 1,
      disabled = false,
      className,
    },
    ref
  ) => {
    const trackRef = React.useRef<HTMLDivElement>(null)
    const [isDragging, setIsDragging] = React.useState(false)

    const percentage = ((value - min) / (max - min)) * 100

    const updateValue = React.useCallback(
      (clientX: number) => {
        if (!trackRef.current || disabled) return
        const rect = trackRef.current.getBoundingClientRect()
        const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width))
        const rawValue = min + ratio * (max - min)
        const steppedValue = Math.round(rawValue / step) * step
        const clampedValue = Math.max(min, Math.min(max, steppedValue))
        onChange?.(clampedValue)
      },
      [min, max, step, disabled, onChange]
    )

    React.useEffect(() => {
      if (!isDragging) return

      const handleMouseMove = (e: MouseEvent) => {
        e.preventDefault()
        updateValue(e.clientX)
      }
      const handleMouseUp = () => setIsDragging(false)

      document.addEventListener("mousemove", handleMouseMove)
      document.addEventListener("mouseup", handleMouseUp)
      return () => {
        document.removeEventListener("mousemove", handleMouseMove)
        document.removeEventListener("mouseup", handleMouseUp)
      }
    }, [isDragging, updateValue])

    return (
      <div
        ref={ref}
        className={cn(
          "relative flex w-full touch-none select-none items-center py-2",
          disabled && "opacity-50 pointer-events-none",
          className
        )}
      >
        <div
          ref={trackRef}
          className="relative h-1.5 w-full cursor-pointer rounded-full bg-muted"
          onMouseDown={(e) => {
            updateValue(e.clientX)
            setIsDragging(true)
          }}
        >
          {/* Filled track */}
          <div
            className="absolute h-full rounded-full bg-accent"
            style={{ width: `${percentage}%` }}
          />
          {/* Thumb */}
          <div
            className={cn(
              "absolute top-1/2 -translate-y-1/2 -translate-x-1/2 h-4 w-4 rounded-full border-2 border-accent bg-background shadow-sm transition-shadow",
              isDragging && "ring-2 ring-ring ring-offset-2 ring-offset-background"
            )}
            style={{ left: `${percentage}%` }}
            onMouseDown={(e) => {
              e.stopPropagation()
              setIsDragging(true)
            }}
            role="slider"
            tabIndex={0}
            aria-valuemin={min}
            aria-valuemax={max}
            aria-valuenow={value}
            onKeyDown={(e) => {
              if (e.key === "ArrowRight" || e.key === "ArrowUp") {
                e.preventDefault()
                onChange?.(Math.min(max, value + step))
              } else if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
                e.preventDefault()
                onChange?.(Math.max(min, value - step))
              }
            }}
          />
        </div>
      </div>
    )
  }
)
Slider.displayName = "Slider"

export { Slider }
