# Frontend — React + Vite + Tailwind

## Estrutura
```
frontend/src/
├── api/           # Axios client + hooks de API
├── components/    # Reusáveis (charts/, cards/, filters/, ui/)
├── pages/         # Páginas (1 por rota)
├── contexts/      # AuthContext, FilterContext
├── hooks/         # Custom hooks
├── types/         # TypeScript interfaces
└── utils/         # Formatters, colors
```

## Convenções
- TypeScript strict em tudo
- Componentes funcionais + hooks
- Custom hook por endpoint: `useDashboard()`, `useTerapeutas()`, etc.
- Tailwind utility classes — não CSS modules
- Framer Motion para animações de page/card
- Recharts para todos os gráficos
- Lucide React para ícones
- Dark mode via classe `dark` no `<html>` (Tailwind darkMode: 'class')

## Design system
- Paleta: Teal #0D9488 (primary), Burnt Orange #D97706 (accent), Stone grays
- Font: DM Sans (body) + JetBrains Mono (números)
- Cards: `rounded-2xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900`
- Skeleton loading em toda seção data-driven
- Estilo: Linear.app / Vercel dashboard — limpo, sem gradientes pesados

## Padrão de hook
```tsx
export function useDashboard() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    api.get('/dashboard').then(r => setData(r.data)).finally(() => setLoading(false));
  }, []);
  return { data, loading };
}
```
