"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card"
import { cn } from "@/lib/utils"
import { TrendingUp, TrendingDown, Minus } from "lucide-react"

interface KPICardProps {
  title: string
  value: string | number
  description?: string
  icon?: React.ReactNode
  trend?: {
    value: number
    label?: string
  }
  className?: string
  variant?: "default" | "success" | "warning" | "info"
}

export function KPICard({
  title,
  value,
  description,
  icon,
  trend,
  className,
  variant = "default",
}: KPICardProps) {
  const variantStyles = {
    default: "",
    success: "border-[hsl(var(--success))]/30 bg-[hsl(var(--success))]/5",
    warning: "border-[hsl(var(--warning))]/30 bg-[hsl(var(--warning))]/5",
    info: "border-[hsl(var(--info))]/30 bg-[hsl(var(--info))]/5",
  }

  const valueStyles = {
    default: "",
    success: "text-[hsl(var(--success))]",
    warning: "text-[hsl(var(--warning))]",
    info: "text-[hsl(var(--info))]",
  }

  const getTrendIcon = () => {
    if (!trend) return null
    if (trend.value > 0) return <TrendingUp className="h-3 w-3" />
    if (trend.value < 0) return <TrendingDown className="h-3 w-3" />
    return <Minus className="h-3 w-3" />
  }

  const getTrendColor = () => {
    if (!trend) return ""
    if (trend.value > 0) return "text-[hsl(var(--success))]"
    if (trend.value < 0) return "text-[hsl(var(--destructive))]"
    return "text-[hsl(var(--muted-foreground))]"
  }

  return (
    <Card className={cn(variantStyles[variant], className)}>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-sm font-medium text-[hsl(var(--muted-foreground))]">
          {title}
        </CardTitle>
        {icon && (
          <div className="text-[hsl(var(--muted-foreground))]">
            {icon}
          </div>
        )}
      </CardHeader>
      <CardContent>
        <div className={cn("text-2xl font-bold", valueStyles[variant])}>
          {value}
        </div>
        <div className="flex items-center gap-2 mt-1">
          {trend && (
            <span className={cn("flex items-center gap-1 text-xs font-medium", getTrendColor())}>
              {getTrendIcon()}
              {trend.value > 0 ? "+" : ""}
              {trend.value}%
              {trend.label && (
                <span className="text-[hsl(var(--muted-foreground))] font-normal">
                  {trend.label}
                </span>
              )}
            </span>
          )}
          {description && !trend && (
            <p className="text-xs text-[hsl(var(--muted-foreground))]">
              {description}
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
