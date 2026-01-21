"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  LayoutDashboard,
  Package,
  Printer,
  ClipboardList,
  Settings,
  BarChart3,
  FolderOpen,
  ChevronDown,
  Boxes,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/Button"
import { ScrollArea } from "@/components/ui/scroll-area"

const mainNavItems = [
  {
    title: "Dashboard",
    href: "/",
    icon: LayoutDashboard,
  },
  {
    title: "Pedidos",
    href: "/pedidos",
    icon: Package,
  },
  {
    title: "Produção",
    href: "/producao",
    icon: ClipboardList,
  },
  {
    title: "Registro",
    href: "/registro",
    icon: ClipboardList,
  },
  {
    title: "Impressoras",
    href: "/impressoras",
    icon: Printer,
  },
  {
    title: "Cadastros",
    href: "/cadastros",
    icon: FolderOpen,
    children: [
      { title: "Filamentos", href: "/cadastros/filamentos" },
      { title: "Produtos", href: "/cadastros/produtos" },
    ],
  },
  {
    title: "Relatórios",
    href: "/relatorios",
    icon: BarChart3,
  },
  {
    title: "Configurações",
    href: "/configuracoes",
    icon: Settings,
  },
]

export function AppSidebar() {
  const pathname = usePathname()
  const [openSubmenu, setOpenSubmenu] = React.useState<string | null>("Cadastros")

  return (
    <div className="flex h-screen w-64 flex-col border-r border-[hsl(var(--border))] bg-[hsl(var(--card))]">
      {/* Logo */}
      <div className="flex h-16 items-center border-b border-[hsl(var(--border))] px-6">
        <Link href="/" className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))]">
            <Boxes className="h-5 w-5" />
          </div>
          <span className="text-xl font-bold">3DSync</span>
        </Link>
      </div>

      {/* Navigation */}
      <ScrollArea className="flex-1 px-3 py-4">
        <nav className="flex flex-col gap-1">
          {mainNavItems.map((item) => {
            const isActive = pathname === item.href ||
              (item.href !== "/" && pathname.startsWith(item.href))
            const hasChildren = item.children && item.children.length > 0
            const isOpen = openSubmenu === item.title

            if (hasChildren) {
              return (
                <div key={item.title}>
                  <Button
                    variant="ghost"
                    className={cn(
                      "w-full justify-start gap-3 h-11",
                      isActive && "bg-[hsl(var(--accent))]"
                    )}
                    onClick={() => setOpenSubmenu(isOpen ? null : item.title)}
                  >
                    <item.icon className="h-5 w-5" />
                    <span className="flex-1 text-left">{item.title}</span>
                    <ChevronDown
                      className={cn(
                        "h-4 w-4 transition-transform",
                        isOpen && "rotate-180"
                      )}
                    />
                  </Button>
                  {isOpen && (
                    <div className="ml-4 mt-1 flex flex-col gap-1 border-l border-[hsl(var(--border))] pl-4">
                      {item.children.map((child) => (
                        <Button
                          key={child.href}
                          variant="ghost"
                          size="sm"
                          className={cn(
                            "justify-start h-9",
                            pathname === child.href && "bg-[hsl(var(--accent))]"
                          )}
                          asChild
                        >
                          <Link href={child.href}>{child.title}</Link>
                        </Button>
                      ))}
                    </div>
                  )}
                </div>
              )
            }

            return (
              <Button
                key={item.title}
                variant="ghost"
                className={cn(
                  "justify-start gap-3 h-11",
                  isActive && "bg-[hsl(var(--accent))]"
                )}
                asChild
              >
                <Link href={item.href}>
                  <item.icon className="h-5 w-5" />
                  {item.title}
                </Link>
              </Button>
            )
          })}
        </nav>
      </ScrollArea>

      {/* Footer Info */}
      <div className="border-t border-[hsl(var(--border))] p-4">
        <div className="rounded-lg bg-[hsl(var(--muted))] p-3">
          <p className="text-xs font-medium mb-1">Sync Automático</p>
          <p className="text-xs text-[hsl(var(--muted-foreground))]">
            Pedidos sincronizam a cada 5 min
          </p>
        </div>
      </div>
    </div>
  )
}
