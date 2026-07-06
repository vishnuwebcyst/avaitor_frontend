import { Link } from "@tanstack/react-router";
import { ChevronLeft } from "lucide-react";
import type { ReactNode } from "react";

export function ScreenHeader({
  title,
  subtitle,
  back = "/home",
  right,
}: {
  title: string;
  subtitle?: string;
  back?: string;
  right?: ReactNode;
}) {
  return (
    <header className="sticky top-0 z-40 flex items-center gap-3 px-4 pt-4 pb-3 backdrop-blur-xl">
      <Link to={back} className="glass grid h-10 w-10 shrink-0 place-items-center rounded-full">
        <ChevronLeft size={18} />
      </Link>
      <div className="min-w-0 flex-1">
        <h1 className="truncate text-base font-bold text-foreground">{title}</h1>
        {subtitle ? <p className="truncate text-[11px] text-muted-foreground">{subtitle}</p> : null}
      </div>
      {right}
    </header>
  );
}
