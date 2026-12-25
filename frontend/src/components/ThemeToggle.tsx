import { useEffect, useState } from "react";
import { useTheme } from "next-themes";
import { Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Alterna entre o tema claro e o tema escuro do sistema. O tema fica salvo no navegador. */
export default function ThemeToggle({
  className,
  showLabel = false,
  variant = "ghost",
}: {
  className?: string;
  showLabel?: boolean;
  variant?: "ghost" | "outline";
}) {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const dark = mounted && resolvedTheme === "dark";
  const label = dark ? "Modo claro" : "Modo escuro";

  return (
    <Button
      type="button"
      variant={variant}
      size={showLabel ? "sm" : "icon"}
      onClick={() => setTheme(dark ? "light" : "dark")}
      aria-label={label}
      aria-pressed={dark}
      title={label}
      data-testid="theme-toggle"
      className={className}
    >
      {dark ? <Sun className="size-4" aria-hidden="true" /> : <Moon className="size-4" aria-hidden="true" />}
      {showLabel ? <span>{label}</span> : null}
    </Button>
  );
}
