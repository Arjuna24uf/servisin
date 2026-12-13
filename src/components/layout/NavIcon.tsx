import { ArrowDownUp, ChartColumn, ClipboardList, House, Package, Settings, Users, Wallet, type LucideIcon } from "lucide-react";
import type { NavIcon as NavIconName } from "@/features/navigation/navItems";

const ICONS: Record<NavIconName, LucideIcon> = {
  home: House,
  users: Users,
  clipboard: ClipboardList,
  wallet: Wallet,
  package: Package,
  chart: ChartColumn,
  sort: ArrowDownUp,
  settings: Settings,
};

/**
 * Ikon Lucide untuk item menu.
 */
export function NavIcon({ name, className }: { name: NavIconName; className?: string }) {
  const Icon = ICONS[name];
  return <Icon className={className} aria-hidden />;
}
