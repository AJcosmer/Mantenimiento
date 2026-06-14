import { useGetDashboardResumen, useGetMantenimientosPorEstado, useGetActividadReciente, useGetHabitacionesEstado, useGetEmpleadosActivos } from "@workspace/api-client-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Wrench, CheckCircle2, Clock, AlertCircle } from "lucide-react";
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
  const { data: resumen, isLoading: isLoadingResumen } = useGetDashboardResumen();
  const { data: estadoData, isLoading: isLoadingEstado } = useGetMantenimientosPorEstado();
  const { data: actividad, isLoading: isLoadingActividad } = useGetActividadReciente({ limite: 5 });

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">Dashboard</h1>
        <p className="text-muted-foreground mt-2">Visión general del estado de mantenimiento del hotel.</p>
      </div>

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
                  <XAxis dataKey="descripcion" tickLine={false} axisLine={false} tick={{fill: "hsl(var(--muted-foreground))"}} />
                  <YAxis tickLine={false} axisLine={false} tick={{fill: "hsl(var(--muted-foreground))"}} />
                  <Tooltip 
                    cursor={{fill: "hsl(var(--muted))"}}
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
