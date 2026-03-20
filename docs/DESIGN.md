# Design System — Allos Analytics

## Paleta

### Tailwind config extend
```js
colors: {
  primary: {
    50: '#F0FDFA', 100: '#CCFBF1', 200: '#99F6E4', 300: '#5EEAD4',
    400: '#2DD4BF', 500: '#14B8A6', 600: '#0D9488', 700: '#0F766E',
    800: '#115E59', 900: '#134E4A', DEFAULT: '#0D9488'
  },
  accent: {
    50: '#FFFBEB', 100: '#FEF3C7', 200: '#FDE68A', 300: '#FCD34D',
    400: '#FBBF24', 500: '#F59E0B', 600: '#D97706', 700: '#B45309',
    DEFAULT: '#D97706'
  }
}
```

### Cores semânticas
- Sucesso: `emerald-600` (#059669)
- Perigo: `red-600` (#DC2626)
- Aviso: `amber-600` (#D97706)
- Info: `primary-600` (#0D9488)

### Cores dos charts (Recharts)
```ts
export const CHART_COLORS = {
  primary: '#0D9488',
  secondary: '#D97706',
  tertiary: '#7C3AED',
  quaternary: '#2563EB',
  muted: '#A8A29E',
  series: ['#0D9488', '#D97706', '#7C3AED', '#2563EB', '#DC2626', '#059669', '#EC4899', '#F97316']
};
```

## Tipografia
- **Display/Headings:** DM Sans 700, 600
- **Body:** DM Sans 400, 500
- **Mono/dados:** JetBrains Mono 400, 500

```html
<link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet">
```

## Componentes base

### KPI Card
```
rounded-2xl border border-stone-200 dark:border-stone-700
bg-white dark:bg-stone-900 p-6
```
- Número: `text-3xl font-bold font-mono text-stone-900 dark:text-stone-50`
- Label: `text-sm text-stone-500 dark:text-stone-400`
- Variação: badge verde/vermelho com arrow ↑↓

### Table
```
divide-y divide-stone-100 dark:divide-stone-800
```
- Header: `text-xs uppercase tracking-wider text-stone-500 font-medium`
- Row hover: `hover:bg-stone-50 dark:hover:bg-stone-800/50 cursor-pointer transition`

### Badge
```
inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium
bg-primary-50 text-primary-700 dark:bg-primary-900/30 dark:text-primary-300
```

### Sidebar
```
w-64 → colapsado w-16
bg-stone-900 text-stone-300
```
- Item ativo: `bg-primary-600/10 text-primary-400 border-l-2 border-primary-500`
- Item hover: `hover:bg-stone-800 hover:text-stone-100`

## Animações (Framer Motion)

### Page enter
```tsx
<motion.div
  initial={{ opacity: 0, y: 20 }}
  animate={{ opacity: 1, y: 0 }}
  transition={{ duration: 0.3 }}
>
```

### Card stagger
```tsx
<motion.div
  initial={{ opacity: 0, y: 10 }}
  animate={{ opacity: 1, y: 0 }}
  transition={{ delay: index * 0.05 }}
>
```

### Card hover
```
hover:-translate-y-0.5 hover:shadow-md transition-all duration-200
```

## Estilo geral
- Sem gradientes pesados
- Sem sombras grandes (max shadow-md)
- Espaço generoso entre seções (gap-6 ou gap-8)
- Referências visuais: Linear.app, Vercel dashboard, Stripe dashboard
