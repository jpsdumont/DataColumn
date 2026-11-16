import { Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { FileImage, LogOut, MapPin, ScanLine, UserRound } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Logo } from "@/components/Logo";
import { useAuth } from "@/lib/auth-context";
import { supabase } from "@/integrations/supabase/client";

const tabs = [
  { to: "/painel", label: "Meus exames", icon: FileImage },
  { to: "/enviar", label: "Enviar raio X", icon: ScanLine },
  { to: "/clinicas", label: "Clínicas e médicos", icon: MapPin },
  { to: "/perfil", label: "Meu perfil", icon: UserRound },
] as const;

export function AppHeader() {
  const { session, ready } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  async function handleSignOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Logo />
        {ready && !session && (
          <Button asChild variant="hero" size="sm" className="px-5">
            <Link to="/auth">Entrar</Link>
          </Button>
        )}
        {session && (
          <Button variant="ghost" size="sm" onClick={handleSignOut} className="text-muted-foreground">
            <LogOut /> <span className="hidden sm:inline">Sair</span>
          </Button>
        )}
      </div>
      {session && (
        <nav className="mx-auto max-w-6xl overflow-x-auto px-2 sm:px-4">
          <ul className="flex min-w-max gap-1">
            {tabs.map(({ to, label, icon: Icon }) => (
              <li key={to}>
                <Link
                  to={to}
                  className="flex items-center gap-2 border-b-2 border-transparent px-3 py-3 text-sm text-muted-foreground transition-colors hover:text-foreground"
                  activeProps={{ className: "!border-primary !text-foreground font-medium" }}
                >
                  <Icon className="size-4" />
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </header>
  );
}
