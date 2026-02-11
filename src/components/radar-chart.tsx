"use client"

import { cn } from "@/lib/utils"

interface RadarChartProps {
  dimensions: {
    label: string
    value: number // 0-1
  }[]
  size?: number
  className?: string
}

export function RadarChart({ dimensions, size = 180, className }: RadarChartProps) {
  const cx = size / 2
  const cy = size / 2
  const radius = size * 0.38
  const n = dimensions.length
  const angleStep = (2 * Math.PI) / n

  function point(i: number, r: number): [number, number] {
    const angle = angleStep * i - Math.PI / 2
    return [cx + r * Math.cos(angle), cy + r * Math.sin(angle)]
  }

  function polygon(r: number): string {
    return dimensions.map((_, i) => point(i, r).join(",")).join(" ")
  }

  const dataPoints = dimensions.map((d, i) => point(i, radius * d.value))

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      className={cn("shrink-0", className)}
    >
      {/* Grid rings */}
      {[0.25, 0.5, 0.75, 1].map((scale) => (
        <polygon
          key={scale}
          points={polygon(radius * scale)}
          fill="none"
          stroke="currentColor"
          strokeWidth={scale === 1 ? 0.75 : 0.5}
          className="text-border"
        />
      ))}

      {/* Axis lines */}
      {dimensions.map((_, i) => {
        const [x, y] = point(i, radius)
        return (
          <line
            key={i}
            x1={cx}
            y1={cy}
            x2={x}
            y2={y}
            stroke="currentColor"
            strokeWidth={0.5}
            className="text-border"
          />
        )
      })}

      {/* Data polygon */}
      <polygon
        points={dataPoints.map((p) => p.join(",")).join(" ")}
        fill="currentColor"
        fillOpacity={0.15}
        stroke="currentColor"
        strokeWidth={1.5}
        className="text-accent"
      />

      {/* Data points */}
      {dataPoints.map(([x, y], i) => (
        <circle
          key={i}
          cx={x}
          cy={y}
          r={2.5}
          fill="currentColor"
          className="text-accent"
        />
      ))}

      {/* Labels */}
      {dimensions.map((d, i) => {
        const [x, y] = point(i, radius + 18)
        return (
          <text
            key={i}
            x={x}
            y={y}
            textAnchor="middle"
            dominantBaseline="central"
            className="fill-muted-foreground text-[9px]"
          >
            {d.label}
          </text>
        )
      })}
    </svg>
  )
}
