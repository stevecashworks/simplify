import {
  ArrowLeftRight,
  BarChart3,
  Blocks,
  Briefcase,
  Code2,
  Cpu,
  CreditCard,
  Database,
  FileText,
  Globe,
  Home,
  Images,
  Layers,
  LayoutDashboard,
  Lock,
  Mail,
  Package,
  Receipt,
  Settings,
  Shield,
  ShieldCheck,
  ShoppingCart,
  Smartphone,
  Sparkles,
  Users,
  Wallet,
  Workflow,
  Wrench,
  type LucideProps,
} from 'lucide-react';
import type { ComponentType } from 'react';

const ICON_MAP: Record<string, ComponentType<LucideProps>> = {
  Globe,
  Code2,
  Layers,
  Blocks,
  Workflow,
  LayoutDashboard,
  Wallet,
  ArrowLeftRight,
  CreditCard,
  BarChart3,
  ShieldCheck,
  Shield,
  Home,
  Images,
  FileText,
  Mail,
  Smartphone,
  Package,
  ShoppingCart,
  Users,
  Receipt,
  Database,
  Cpu,
  Lock,
  Briefcase,
  Settings,
  Wrench,
  Sparkles,
};

export const ICON_OPTIONS = Object.keys(ICON_MAP);

export function DynamicIcon({
  name,
  className = 'h-5 w-5',
  strokeWidth = 1.75,
}: {
  name?: string;
  className?: string;
  strokeWidth?: number;
}) {
  const Icon = (name && ICON_MAP[name]) || Layers;
  return <Icon className={className} strokeWidth={strokeWidth} aria-hidden="true" />;
}
