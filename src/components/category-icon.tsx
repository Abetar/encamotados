import { BriefcaseBusiness, Heart, House, LayoutGrid, PawPrint, ShoppingBag, UserRound, UsersRound, Wallet } from 'lucide-react';

const icons = {
  Casa: House, Finanzas: Wallet, Chamba: BriefcaseBusiness, Salud: Heart,
  Compras: ShoppingBag, Familia: UsersRound, Mascotas: PawPrint, Personal: UserRound, Otros: LayoutGrid,
};

export function CategoryIcon({ category }: { category: string }) {
  const Icon = icons[category as keyof typeof icons] ?? LayoutGrid;
  return <span className="bubble-category-icon" aria-hidden="true"><Icon size={21} strokeWidth={1.7} /></span>;
}
