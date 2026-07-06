import { Link } from "@tanstack/react-router";
import { Headphones, Bell, User } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { api } from "../../lib/api";
import { useState, useEffect } from "react";

export function TopBar() {
  const [mounted, setMounted] = useState(false);

  const { data: user } = useQuery({
    queryKey: ["auth_user"],
    queryFn: () => api.auth.getUser(),
    refetchInterval: 5000,
    enabled: mounted,
  });

  const { data: settings } = useQuery({
    queryKey: ["settings"],
    queryFn: () => api.getSettings(),
    enabled: mounted,
  });

  useEffect(() => {
    setMounted(true);
  }, []);

  const siteTitle = settings?.site_name || "Daman Superstar";

  return (
    <header className="sticky top-0 z-40 px-4 py-3 bg-[#0d0e1c]/80 backdrop-blur-xl border-b border-white/5 flex items-center justify-between select-none">
      <Link to="/home" className="flex items-center gap-1.5">
        {/* Crown or wings symbol */}
        <span className="text-amber-400 text-lg">👑</span>
        <span className="text-sm font-black tracking-wider uppercase bg-gradient-to-r from-amber-400 via-amber-200 to-amber-500 bg-clip-text text-transparent">
          {siteTitle}
        </span>
      </Link>
      
      <div className="flex items-center gap-3">
        <Link to="/support" className="p-2 rounded-full bg-white/5 text-muted-foreground hover:text-white transition cursor-pointer">
          <Headphones size={16} />
        </Link>
        <Link to="/profile" className="p-2 rounded-full bg-white/5 text-muted-foreground hover:text-white transition cursor-pointer">
          <User size={16} />
        </Link>
      </div>
    </header>
  );
}
