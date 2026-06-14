import { useState } from "react";
import {
  useListHabitaciones,
  useListEmpleados,
  useListMaestra,
} from "@workspace/api-client-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { FileText, Download, Loader2, ClipboardList, Users, BarChart3 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const API_BASE = "/api";

async function downloadPdf(url: string, filename: string) {
  const res = await fetch(url);
  if (!res.ok) throw new Error("Error generando el reporte");
  const blob = await res.blob();
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = filename;
  link.click();
  URL.revokeObjectURL(link.href);
}

function buildQuery(params: Record<string, string | undefined>) {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => { if (v) q.append(k, v); });
  const s = q.toString();
  return s ? `?${s}` : "";
}

export default function ReportesPage() {
  const { toast } = useToast();
  const [loadingMant, setLoadingMant] = useState(false);
  const [loadingHist, setLoadingHist] = useState(false);
  const [loadingEmple, setLoadingEmple] = useState(false);

  const [mantDesde, setMantDesde] = useState("");
  const [mantHasta, setMantHasta] = useState("");
  const [mantEstado, setMantEstado] = useState("");
  const [mantEmple, setMantEmple] = useState("");
  const [mantHabi, setMantHabi] = useState("");

  const [histDesde, setHistDesde] = useState("");
  const [histHasta, setHistHasta] = useState("");
  const [histMant, setHistMant] = useState("");

  const { data: habitaciones } = useListHabitaciones();
  const { data: empleados } = useListEmpleados();
  const { data: estados } = useListMaestra({ tipo_maes: "ESTADO_MANT" });

  async function handleMant() {
    setLoadingMant(true);
    try {
      await downloadPdf(
        `${API_BASE}/reportes/mantenimientos${buildQuery({ desde: mantDesde, hasta: mantHasta, id_estado_maes: mantEstado !== "all" ? mantEstado : undefined, id_emple: mantEmple !== "all" ? mantEmple : undefined, id_habi: mantHabi !== "all" ? mantHabi : undefined })}`,
        "reporte_mantenimientos.pdf"
      );
      toast({ title: "Reporte descargado", description: "reporte_mantenimientos.pdf" });
    } catch {
      toast({ title: "Error al generar reporte", variant: "destructive" });
    } finally {
      setLoadingMant(false);
    }
  }

  async function handleHist() {
    setLoadingHist(true);
    try {
      await downloadPdf(
        `${API_BASE}/reportes/historial${buildQuery({ desde: histDesde, hasta: histHasta, id_mant: histMant !== "all" ? histMant : undefined })}`,
        "reporte_historial.pdf"
      );
      toast({ title: "Reporte descargado", description: "reporte_historial.pdf" });
    } catch {
      toast({ title: "Error al generar reporte", variant: "destructive" });
    } finally {
      setLoadingHist(false);
    }
  }

  async function handleEmple() {
    setLoadingEmple(true);
    try {
      await downloadPdf(`${API_BASE}/reportes/empleados`, "reporte_empleados.pdf");
      toast({ title: "Reporte descargado", description: "reporte_empleados.pdf" });
    } catch {
      toast({ title: "Error al generar reporte", variant: "destructive" });
    } finally {
      setLoadingEmple(false);
    }
  }

  return (
    <div className="p-8 max-w-5xl mx-auto space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Reportes</h1>
        <p className="text-muted-foreground mt-1">Genera y descarga reportes en PDF</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Reporte de Mantenimientos */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-primary/10">
                <ClipboardList className="h-5 w-5 text-primary" />
              </div>
              <div>
                <CardTitle className="text-base">Reporte de Mantenimientos</CardTitle>
                <CardDescription>Lista filtrada de órdenes de trabajo</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Desde</Label>
                <Input type="date" value={mantDesde} onChange={(e) => setMantDesde(e.target.value)} data-testid="input-mant-desde" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Hasta</Label>
                <Input type="date" value={mantHasta} onChange={(e) => setMantHasta(e.target.value)} data-testid="input-mant-hasta" />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Estado</Label>
              <Select value={mantEstado} onValueChange={setMantEstado}>
                <SelectTrigger><SelectValue placeholder="Todos los estados" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos los estados</SelectItem>
                  {estados?.map((e) => <SelectItem key={e.id_maes} value={String(e.id_maes)}>{e.descripcion_maes}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Empleado</Label>
                <Select value={mantEmple} onValueChange={setMantEmple}>
                  <SelectTrigger><SelectValue placeholder="Todos" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos</SelectItem>
                    {empleados?.map((e) => <SelectItem key={e.id_emple} value={String(e.id_emple)}>{e.nombre_emple}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Habitación</Label>
                <Select value={mantHabi} onValueChange={setMantHabi}>
                  <SelectTrigger><SelectValue placeholder="Todas" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todas</SelectItem>
                    {(habitaciones as { id_habi: number; numero_habi: number }[])?.map((h) => (
                      <SelectItem key={h.id_habi} value={String(h.id_habi)}>Hab. {h.numero_habi}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <Button onClick={handleMant} disabled={loadingMant} className="w-full gap-2" data-testid="button-download-mant">
              {loadingMant ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
              {loadingMant ? "Generando..." : "Descargar PDF"}
            </Button>
          </CardContent>
        </Card>

        {/* Reporte de Historial */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-accent/10">
                <FileText className="h-5 w-5 text-accent" />
              </div>
              <div>
                <CardTitle className="text-base">Reporte de Historial</CardTitle>
                <CardDescription>Historial de cambios y observaciones</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Desde</Label>
                <Input type="date" value={histDesde} onChange={(e) => setHistDesde(e.target.value)} data-testid="input-hist-desde" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Hasta</Label>
                <Input type="date" value={histHasta} onChange={(e) => setHistHasta(e.target.value)} data-testid="input-hist-hasta" />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Mantenimiento ID (opcional)</Label>
              <Input
                type="number"
                placeholder="Ej: 5"
                value={histMant}
                onChange={(e) => setHistMant(e.target.value)}
                data-testid="input-hist-mant-id"
              />
            </div>
            <div className="pt-8">
              <Button onClick={handleHist} disabled={loadingHist} className="w-full gap-2" data-testid="button-download-hist">
                {loadingHist ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
                {loadingHist ? "Generando..." : "Descargar PDF"}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Reporte de Empleados */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-green-500/10">
                  <Users className="h-5 w-5 text-green-600" />
                </div>
                <div>
                  <CardTitle className="text-base">Reporte de Estadísticas por Empleado</CardTitle>
                  <CardDescription>Total de mantenimientos, completados y en proceso por empleado</CardDescription>
                </div>
              </div>
              <Button onClick={handleEmple} disabled={loadingEmple} className="gap-2" data-testid="button-download-emple">
                {loadingEmple ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
                {loadingEmple ? "Generando..." : "Descargar PDF"}
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              Este reporte incluye todos los empleados con su cantidad total de mantenimientos asignados, completados y en proceso. No requiere filtros adicionales.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
