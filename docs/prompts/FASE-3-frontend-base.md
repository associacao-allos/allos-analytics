# Fase 3 — Frontend: Setup + Layout + Dashboard

O backend já está rodando na porta 8000. Agora montar o frontend.

## 1. Scaffold
```bash
npm create vite@latest frontend -- --template react-ts
cd frontend
npm install tailwindcss @tailwindcss/vite recharts framer-motion lucide-react axios
```

## 2. Configurar
- Tailwind com darkMode: 'class' e paleta custom (ver `docs/DESIGN.md`)
- Google Fonts: DM Sans + JetBrains Mono
- Axios instance em `src/api/client.ts` com baseURL http://localhost:8000/api e interceptor JWT
- React Router com rotas: /, /terapeutas, /terapeutas/:id, /comparativo, /resultados, /competencias, /financeiro, /login

## 3. Layout
- Sidebar fixa (w-64, colapsável) com Lucide icons
- Header com título da página + dark mode toggle + user info
- PageContainer com max-w-7xl

## 4. Dashboard (página /)
- 6 KPI cards no topo com counter animation
- AreaChart consultas/mês (Recharts)
- BarChart top 10 terapeutas
- Donut distribuição por núcleo
- Skeleton loading states
- Framer Motion stagger nos cards

## 5. Login
- Tela simples com campos username/password
- Chama POST /api/auth/login
- Salva token no AuthContext + localStorage

Veja `docs/DESIGN.md` para paleta, tipografia e componentes.
