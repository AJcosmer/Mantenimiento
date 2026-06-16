import { useGetDashboardResumen, useGetMantenimientosPorEstado, useGetActividadReciente, useListAlertas, useResolverAlerta, getListAlertasQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Wrench, CheckCircle2, Clock, AlertCircle, BellRing, X, Home, User } from "lucide-react";
import { Link } from "wouter";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

export default function Dashboard() {
  const qc = useQueryClient();
  const { data: resumen, isLoading: isLoadingResumen } = useGetDashboardResumen();
  const { data: estadoData, isLoading: isLoadingEstado } = useGetMantenimientosPorEstado();
  const { data: actividad, isLoading: isLoadingActividad } = useGetActividadReciente({ limite: 5 });
  const { data: alertas, isLoading: isLoadingAlertas } = useListAlertas({ activa: 1 });
  const resolverAlerta = useResolverAlerta();

  async function handleResolverAlerta(idAlerta: number) {
    await resolverAlerta.mutateAsync({ id: idAlerta });
    qc.invalidateQueries({ queryKey: getListAlertasQueryKey() });
  }

  const alertasList = (alertas as Record<string, unknown>[] | undefined) ?? [];

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">Dashboard</h1>
        <p className="text-muted-foreground mt-2">Visión general del estado de mantenimiento del hotel.</p>
      </div>

      {/* ── PANEL DE ALERTAS (Trigger 1) ─────────────────────────────── */}
      {!isLoadingAlertas && alertasList.length > 0 && (
        <div className="rounded-xl border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 p-4 space-y-3">
          <div className="flex items-center gap-2">
            <BellRing className="h-5 w-5 text-amber-600 dark:text-amber-400 animate-pulse" />
            <h2 className="font-semibold text-amber-800 dark:text-amber-300 text-sm">
              {alertasList.length} alerta{alertasList.length > 1 ? "s" : ""} activa{alertasList.length > 1 ? "s" : ""} — mantenimientos pendientes sin atender
            </h2>
          </div>
          <div className="space-y-2">
            {alertasList.map((a) => (
              <div
                key={a.id_alerta as number}
                className="flex items-center justify-between rounded-lg bg-white dark:bg-amber-900/20 border border-amber-100 dark:border-amber-700/50 px-4 py-2.5 shadow-sm"
                data-testid={`alerta-${a.id_alerta}`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <AlertCircle className="h-4 w-4 text-amber-500 flex-shrink-0" />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">{a.mensaje as string}</p>
                    <div className="flex items-center gap-3 mt-0.5 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <Home className="h-3 w-3" /> Hab. {a.numero_habi as number}
                      </span>
                      <span className="flex items-center gap-1">
                        <User className="h-3 w-3" /> {a.nombre_emple as string}
                      </span>
                      <span>{new Date(a.fecha_alerta as string).toLocaleString("es-ES", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}</span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 ml-4 flex-shrink-0">
                  <Link href={`/mantenimientos/${a.id_mant as number}`}>
                    <Button variant="outline" size="sm" className="h-7 text-xs gap-1">
                      <Wrench className="h-3 w-3" /> Ver
                    </Button>
                  </Link>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 text-muted-foreground hover:text-destructive"
                    onClick={() => handleResolverAlerta(a.id_alerta as number)}
                    data-testid={`resolver-alerta-${a.id_alerta}`}
                    title="Descartar alerta"
                  >
                    <X className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── KPI CARDS ─────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Mantenimientos"
          value={resumen?.total_mantenimientos}
          icon={<Wrench className="h-5 w-5 text-primary" />}
          loading={isLoadingResumen}
        />
        <StatCard
          title="Pendientes"
          value={resumen?.mantenimientos_pendientes}
          icon={<AlertCircle className="h-5 w-5 text-destructive" />}
          loading={isLoadingResumen}
        />
        <StatCard
          title="En Proceso"
          value={resumen?.mantenimientos_en_proceso}
          icon={<Clock className="h-5 w-5 text-accent" />}
          loading={isLoadingResumen}
        />
        <StatCard
          title="Completados"
          value={resumen?.mantenimientos_completados}
          icon={<CheckCircle2 className="h-5 w-5 text-green-600" />}
          loading={isLoadingResumen}
        />
      </div>

      {/* ── CHART + ACTIVITY ──────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <Card className="lg:col-span-2 border-border shadow-sm">
          <CardHeader>
            <CardTitle>Mantenimientos por Estado</CardTitle>
            <CardDescription>Distribución actual de las órdenes de trabajo</CardDescription>
          </CardHeader>
          <CardContent className="h-[300px]">
            {isLoadingEstado ? (
              <Skeleton className="w-full h-full" />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={estadoData || []}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
                  <XAxis dataKey="descripcion" tickLine={false} axisLine={false} tick={{ fill: "hsl(var(--muted-foreground))" }} />
                  <YAxis tickLine={false} axisLine={false} tick={{ fill: "hsl(var(--muted-foreground))" }} />
                  <Tooltip
                    cursor={{ fill: "hsl(var(--muted))" }}
                    contentStyle={{ borderRadius: "8px", border: "1px solid hsl(var(--border))", backgroundColor: "hsl(var(--card))" }}
                  />
                  <Bar dataKey="cantidad" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card className="border-border shadow-sm">
          <CardHeader>
            <CardTitle>Actividad Reciente</CardTitle>
            <CardDescription>Últimas actualizaciones</CardDescription>
          </CardHeader>
          <CardContent>
            {isLoadingActividad ? (
              <div className="space-y-4">
                {[...Array(4)].map((_, i) => (
                  <Skeleton key={i} className="h-12 w-full" />
                ))}
              </div>
            ) : (
              <div className="space-y-6">
                {actividad?.map((item) => (
                  <div key={item.id_mant} className="flex gap-4 items-start">
                    <div className="mt-0.5 bg-muted p-2 rounded-full">
                      <Wrench className="h-4 w-4 text-primary" />
                    </div>
                    <div className="flex-1 space-y-1">
                      <p className="text-sm font-medium leading-none">
                        Hab. {item.numero_habi} - {item.estado_nombre}
                      </p>
                      <p className="text-sm text-muted-foreground line-clamp-1">
                        {item.descripcion_mant || "Sin descripción"}
                      </p>
                      <div className="flex items-center text-xs text-muted-foreground">
                        <span className="font-medium text-foreground/80">{item.nombre_emple}</span>
                        <span className="mx-2">•</span>
                        <span>{new Date(item.fecha_mant).toLocaleDateString()}</span>
                      </div>
                    </div>
                  </div>
                ))}
                {actividad?.length === 0 && (
                  <p className="text-sm text-muted-foreground text-center py-4">No hay actividad reciente</p>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function StatCard({ title, value, icon, loading }: { title: string; value?: number; icon: React.ReactNode; loading: boolean }) {
  return (
    <Card className="border-border shadow-sm transition-all hover-elevate">
      <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
        <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
        {icon}
      </CardHeader>
      <CardContent>
        {loading ? (
          <Skeleton className="h-8 w-20" />
        ) : (
          <div className="text-3xl font-bold text-foreground">{value || 0}</div>
        )}
      </CardContent>
    </Card>
  );
}
