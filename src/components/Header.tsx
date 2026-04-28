import { Link, useLocation } from "@tanstack/react-router";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { LayoutDashboard, MapPin, PlusCircle, User, LogOut, Sparkles } from "lucide-react";

const NAV = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/map", label: "Map", icon: MapPin },
  { to: "/submit", label: "Report", icon: PlusCircle },
  { to: "/profile", label: "Profile", icon: User },
] as const;

export function Header() {
  const { user, signOut } = useAuth();
  const loc = useLocation();

  return (
    <header className="sticky top-0 z-40 glass-strong border-b">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 md:px-8">
        <Link to="/" className="flex items-center gap-2 group">
          <div className="relative grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-primary to-accent glow">
            <Sparkles className="h-5 w-5 text-primary-foreground" />
          </div>
          <div className="leading-none">
            <div className="font-display text-lg font-bold tracking-tight">AI CrowdSense</div>
            <div className="text-[10px] uppercase tracking-widest text-muted-foreground">Community Intelligence</div>
          </div>
        </Link>

        {user && (
          <nav className="hidden md:flex items-center gap-1">
            {NAV.map(({ to, label, icon: Icon }) => {
              const active = loc.pathname.startsWith(to);
              return (
                <Link
                  key={to}
                  to={to}
                  className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition ${
                    active ? "bg-primary/15 text-primary" : "text-muted-foreground hover:text-foreground hover:bg-white/5"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {label}
                </Link>
              );
            })}
          </nav>
        )}

        <div className="flex items-center gap-2">
          {user ? (
            <Button variant="ghost" size="sm" onClick={signOut}>
              <LogOut className="h-4 w-4 mr-1" /> Sign out
            </Button>
          ) : (
            <>
              <Link to="/auth"><Button variant="ghost" size="sm">Sign in</Button></Link>
              <Link to="/auth"><Button size="sm" className="bg-gradient-to-r from-primary to-accent text-primary-foreground glow">Get started</Button></Link>
            </>
          )}
        </div>
      </div>

      {user && (
        <nav className="md:hidden flex justify-around border-t border-border/50 px-2 py-1">
          {NAV.map(({ to, label, icon: Icon }) => {
            const active = loc.pathname.startsWith(to);
            return (
              <Link key={to} to={to} className={`flex flex-col items-center gap-0.5 rounded-md px-3 py-1.5 text-[10px] ${active ? "text-primary" : "text-muted-foreground"}`}>
                <Icon className="h-4 w-4" />
                {label}
              </Link>
            );
          })}
        </nav>
      )}
    </header>
  );
}
