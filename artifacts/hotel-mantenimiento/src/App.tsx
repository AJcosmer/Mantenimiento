import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";

import AppLayout from "@/components/layout/app-layout";
import Dashboard from "@/pages/dashboard";
import MantenimientosPage from "@/pages/mantenimientos";
import MantenimientoDetallePage from "@/pages/mantenimiento-detalle";
import HistorialPage from "@/pages/historial";
import HabitacionesPage from "@/pages/habitaciones";
import EmpleadosPage from "@/pages/empleados";
import CatalogoPage from "@/pages/catalogo";
import ReportesPage from "@/pages/reportes";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
    },
  },
});

function Router() {
  return (
    <AppLayout>
      <Switch>
        <Route path="/" component={Dashboard} />
        <Route path="/mantenimientos" component={MantenimientosPage} />
        <Route path="/mantenimientos/:id" component={MantenimientoDetallePage} />
        <Route path="/historial" component={HistorialPage} />
        <Route path="/habitaciones" component={HabitacionesPage} />
        <Route path="/empleados" component={EmpleadosPage} />
        <Route path="/catalogo" component={CatalogoPage} />
        <Route path="/reportes" component={ReportesPage} />
        <Route component={NotFound} />
      </Switch>
    </AppLayout>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
