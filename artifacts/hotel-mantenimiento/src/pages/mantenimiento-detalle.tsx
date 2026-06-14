import { Link, useParams } from "wouter";
import {
  useGetMantenimiento,
  useGetMantenimientoHistorial,
  useCreateHistorial,
  useListEmpleados,
  useListMaestra,
  getGetMantenimientoQueryKey,
  getGetMantenimientoHistorialQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowLeft, Clock, User, Home, Plus, ClipboardList } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useState } from "react";

const histSchema = z.object({
  fecha_hima: z.string().min(1),
  observacion_hima: z.string().optional(),
  id_emple: z.coerce.number().min(1),
  id_estado_mant: z.coerce.number().min(1),
});
type HistForm = z.infer<typeof histSchema>;

const estadoBadge: Record<string, string> = {
  pendiente: "bg-amber-100 text-amber-800 border-amber-200",
  "en proceso": "bg-blue-100 text-blue-800 border-blue-200",
  completado: "bg-green-100 text-green-800 border-green-200",
  cancelado: "bg-gray-100 text-gray-700 border-gray-200",
};
function getEstadoClass(estado: string) {
  const key = (estado || "").toLowerCase();
  for (const [k, v] of Object.entries(estadoBadge)) {
    if (key.includes(k)) return v;
  }
  return "bg-gray-100 text-gray-700 border-gray-200";
}

export default function MantenimientoDetallePage() {
  const params = useParams<{ id: string }>();
  const id = Number(params.id);
  const qc = useQueryClient();
  const { toast } = useToast();
  const [dialogOpen, setDialogOpen] = useState(false);

  const { data: mant, isLoading } = useGetMantenimiento(id, { query: { enabled: !!id, queryKey: getGetMantenimientoQueryKey(id) } });
  const { data: historial, isLoading: isLoadingHist } = useGetMantenimientoHistorial(id, { query: { enabled: !!id, queryKey: getGetMantenimientoHistorialQueryKey(id) } });
  const { data: empleados } = useListEmpleados();
  const { data: estados } = useListMaestra({ tipo_maes: "ESTADO_MANT" });
  const createHist = useCreateHistorial();

  const form = useForm<HistForm>({
    resolver: zodResolver(histSchema),
    defaultValues: { fecha_hima: new Date().toISOString().slice(0, 16), observacion_hima: "", id_emple: 0, id_estado_mant: 0 },
  });

  async function onSubmit(values: HistForm) {
    await createHist.mutateAsync({ data: { ...values, fecha_hima: new Date(values.fecha_hima).toISOString(), id_mant: id } });
    qc.invalidateQueries({ queryKey: getGetMantenimientoHistorialQueryKey(id) });
    toast({ title: "Entrada de historial agregada" });
    setDialogOpen(false);
    form.reset();
  }

  const mantData = mant as Record<string, unknown> | undefined;

  return (
    <div className="p-8 max-w-5xl mx-auto space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/mantenimientos">
          <Button variant="outline" size="icon" className="h-9 w-9">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Mantenimiento #{id}</h1>
          <p className="text-muted-foreground mt-1">Detalle y línea de tiempo del trabajo</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-1">
          <CardHeader><CardTitle className="text-base">Información General</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            {isLoading ? (
              <div className="space-y-3">{[...Array(4)].map((_, i) => <Skeleton key={i} className="h-8 w-full" />)}</div>
            ) : mantData ? (
              <>
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-muted"><Home className="h-4 w-4 text-primary" /></div>
                  <div>
                    <p className="text-xs text-muted-foreground">Habitación</p>
                    <p className="font-semibold">Hab. {mantData.numero_habi as number}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-muted"><User className="h-4 w-4 text-primary" /></div>
                  <div>
                    <p className="text-xs text-muted-foreground">Empleado Asignado</p>
                    <p className="font-semibold">{mantData.nombre_emple as string}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-muted"><Clock className="h-4 w-4 text-primary" /></div>
                  <div>
                    <p className="text-xs text-muted-foreground">Fecha</p>
                    <p className="font-semibold">{new Date(mantData.fecha_mant as string).toLocaleString("es-ES")}</p>
                  </div>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground mb-2">Estado Actual</p>
                  <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium border ${getEstadoClass(mantData.estado_nombre as string)}`}>
                    {mantData.estado_nombre as string}
                  </span>
                </div>
                {mantData.descripcion_mant && (
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">Descripción</p>
                    <p className="text-sm text-foreground bg-muted/50 rounded-lg p-3">{mantData.descripcion_mant as string}</p>
                  </div>
                )}
              </>
            ) : (
              <p className="text-sm text-muted-foreground">Mantenimiento no encontrado</p>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-base">Historial de Cambios</CardTitle>
              <CardDescription>Linea de tiempo del mantenimiento</CardDescription>
            </div>
            <Button size="sm" onClick={() => setDialogOpen(true)} className="gap-2" data-testid="button-add-historial">
              <Plus className="h-3.5 w-3.5" /> Agregar
            </Button>
          </CardHeader>
          <CardContent>
            {isLoadingHist ? (
              <div className="space-y-4">{[...Array(3)].map((_, i) => <Skeleton key={i} className="h-16 w-full" />)}</div>
            ) : (
              <div className="relative">
                {(historial as Record<string, unknown>[] | undefined)?.length === 0 && (
                  <div className="text-center py-10 text-muted-foreground">
                    <ClipboardList className="h-8 w-8 mx-auto mb-2 opacity-30" />
                    <p>Sin entradas en el historial</p>
                  </div>
                )}
                <div className="space-y-0">
                  {(historial as Record<string, unknown>[] | undefined)?.map((h, i) => (
                    <div key={h.id_hima as number} className="flex gap-4" data-testid={`hist-item-${h.id_hima}`}>
                      <div className="flex flex-col items-center">
                        <div className={`w-3 h-3 rounded-full mt-1.5 border-2 ${i === 0 ? "bg-primary border-primary" : "bg-background border-muted-foreground/30"}`} />
                        {i < ((historial as unknown[]).length - 1) && <div className="w-0.5 flex-1 bg-border mt-1" />}
                      </div>
                      <div className="pb-6 flex-1">
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${getEstadoClass(h.estado_nombre as string)}`}>
                            {h.estado_nombre as string}
                          </span>
                          <span className="text-xs text-muted-foreground">{new Date(h.fecha_hima as string).toLocaleString("es-ES")}</span>
                        </div>
                        {!!(h.observacion_hima as string | null) && (
                          <p className="text-sm text-foreground mt-1">{h.observacion_hima as string}</p>
                        )}
                        <p className="text-xs text-muted-foreground mt-1">por {h.nombre_emple as string}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Agregar Entrada al Historial</DialogTitle></DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField control={form.control} name="fecha_hima" render={({ field }) => (
                <FormItem>
                  <FormLabel>Fecha y Hora</FormLabel>
                  <FormControl><Input type="datetime-local" {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <div className="grid grid-cols-2 gap-4">
                <FormField control={form.control} name="id_emple" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Empleado</FormLabel>
                    <Select onValueChange={field.onChange} value={String(field.value || "")}>
                      <FormControl><SelectTrigger><SelectValue placeholder="Seleccionar" /></SelectTrigger></FormControl>
                      <SelectContent>{empleados?.map((e) => <SelectItem key={e.id_emple} value={String(e.id_emple)}>{e.nombre_emple}</SelectItem>)}</SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="id_estado_mant" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Estado</FormLabel>
                    <Select onValueChange={field.onChange} value={String(field.value || "")}>
                      <FormControl><SelectTrigger><SelectValue placeholder="Seleccionar" /></SelectTrigger></FormControl>
                      <SelectContent>{estados?.map((e) => <SelectItem key={e.id_maes} value={String(e.id_maes)}>{e.descripcion_maes}</SelectItem>)}</SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )} />
              </div>
              <FormField control={form.control} name="observacion_hima" render={({ field }) => (
                <FormItem>
                  <FormLabel>Observación</FormLabel>
                  <FormControl><Textarea rows={3} placeholder="Descripción del cambio..." {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>Cancelar</Button>
                <Button type="submit" disabled={createHist.isPending}>{createHist.isPending ? "Guardando..." : "Agregar"}</Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
