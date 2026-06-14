import { useState } from "react";
import {
  useListHistorial,
  useCreateHistorial,
  useDeleteHistorial,
  useListEmpleados,
  useListMaestra,
  useListMantenimientos,
  getListHistorialQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Plus, Trash2, History, Filter } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const histSchema = z.object({
  fecha_hima: z.string().min(1),
  observacion_hima: z.string().optional(),
  id_mant: z.coerce.number().min(1, "Seleccione un mantenimiento"),
  id_emple: z.coerce.number().min(1, "Seleccione un empleado"),
  id_estado_mant: z.coerce.number().min(1, "Seleccione un estado"),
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
  for (const [k, v] of Object.entries(estadoBadge)) { if (key.includes(k)) return v; }
  return "bg-gray-100 text-gray-700 border-gray-200";
}

export default function HistorialPage() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [filterMant, setFilterMant] = useState<string>("");
  const [filterEmple, setFilterEmple] = useState<string>("");

  const params: Record<string, number> = {};
  if (filterMant && filterMant !== "all") params.id_mant = Number(filterMant);
  if (filterEmple && filterEmple !== "all") params.id_emple = Number(filterEmple);

  const { data: historial, isLoading } = useListHistorial(params);
  const { data: empleados } = useListEmpleados();
  const { data: estados } = useListMaestra({ tipo_maes: "ESTADO_MANT" });
  const { data: mantenimientos } = useListMantenimientos({});
  const create = useCreateHistorial();
  const remove = useDeleteHistorial();

  const form = useForm<HistForm>({
    resolver: zodResolver(histSchema),
    defaultValues: { fecha_hima: new Date().toISOString().slice(0, 16), observacion_hima: "", id_mant: 0, id_emple: 0, id_estado_mant: 0 },
  });

  async function onSubmit(values: HistForm) {
    await create.mutateAsync({ data: { ...values, fecha_hima: new Date(values.fecha_hima).toISOString() } });
    qc.invalidateQueries({ queryKey: getListHistorialQueryKey() });
    toast({ title: "Entrada de historial agregada" });
    setDialogOpen(false);
    form.reset();
  }

  async function confirmDelete() {
    if (!deleteId) return;
    await remove.mutateAsync({ id: deleteId });
    qc.invalidateQueries({ queryKey: getListHistorialQueryKey() });
    toast({ title: "Entrada eliminada", variant: "destructive" });
    setDeleteId(null);
  }

  return (
    <div className="p-8 max-w-6xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Historial de Mantenimiento</h1>
          <p className="text-muted-foreground mt-1">Registro completo de cambios y observaciones</p>
        </div>
        <Button onClick={() => setDialogOpen(true)} className="gap-2" data-testid="button-agregar-historial">
          <Plus className="h-4 w-4" /> Agregar Entrada
        </Button>
      </div>

      <Card>
        <CardHeader className="pb-4">
          <div className="flex flex-wrap gap-3">
            <Filter className="h-4 w-4 mt-2 text-muted-foreground" />
            <Select value={filterMant} onValueChange={setFilterMant}>
              <SelectTrigger className="w-[180px]"><SelectValue placeholder="Mantenimiento" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos</SelectItem>
                {(mantenimientos as Record<string, unknown>[] | undefined)?.map((m) => (
                  <SelectItem key={m.id_mant as number} value={String(m.id_mant)}>Mant. #{m.id_mant as number} - Hab. {m.numero_habi as number}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={filterEmple} onValueChange={setFilterEmple}>
              <SelectTrigger className="w-[180px]"><SelectValue placeholder="Empleado" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos</SelectItem>
                {empleados?.map((e) => <SelectItem key={e.id_emple} value={String(e.id_emple)}>{e.nombre_emple}</SelectItem>)}
              </SelectContent>
            </Select>
            {(filterMant || filterEmple) && (
              <Button variant="ghost" size="sm" onClick={() => { setFilterMant(""); setFilterEmple(""); }}>Limpiar</Button>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-3">{[...Array(5)].map((_, i) => <Skeleton key={i} className="h-14 w-full" />)}</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b">
                    <th className="text-left py-3 px-3 font-semibold text-muted-foreground">ID</th>
                    <th className="text-left py-3 px-3 font-semibold text-muted-foreground">Fecha</th>
                    <th className="text-left py-3 px-3 font-semibold text-muted-foreground">Mantenimiento</th>
                    <th className="text-left py-3 px-3 font-semibold text-muted-foreground">Empleado</th>
                    <th className="text-left py-3 px-3 font-semibold text-muted-foreground">Observación</th>
                    <th className="text-left py-3 px-3 font-semibold text-muted-foreground">Estado</th>
                    <th className="text-right py-3 px-3 font-semibold text-muted-foreground">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {(historial as Record<string, unknown>[] | undefined)?.map((h) => (
                    <tr key={h.id_hima as number} className="border-b hover:bg-muted/30 transition-colors" data-testid={`row-hist-${h.id_hima}`}>
                      <td className="py-3 px-3 font-mono text-xs text-muted-foreground">#{h.id_hima as number}</td>
                      <td className="py-3 px-3">{new Date(h.fecha_hima as string).toLocaleString("es-ES", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" })}</td>
                      <td className="py-3 px-3 font-medium">#{h.id_mant as number}</td>
                      <td className="py-3 px-3">{h.nombre_emple as string}</td>
                      <td className="py-3 px-3 text-muted-foreground max-w-[200px] truncate">{(h.observacion_hima as string) || "—"}</td>
                      <td className="py-3 px-3">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${getEstadoClass(h.estado_nombre as string)}`}>
                          {h.estado_nombre as string}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right">
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => setDeleteId(h.id_hima as number)} data-testid={`button-delete-hist-${h.id_hima}`}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </td>
                    </tr>
                  ))}
                  {(!historial || (historial as unknown[]).length === 0) && (
                    <tr><td colSpan={7} className="text-center py-12 text-muted-foreground">
                      <History className="h-8 w-8 mx-auto mb-2 opacity-30" />
                      No hay registros en el historial
                    </td></tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Nueva Entrada de Historial</DialogTitle></DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField control={form.control} name="fecha_hima" render={({ field }) => (
                <FormItem>
                  <FormLabel>Fecha y Hora</FormLabel>
                  <FormControl><Input type="datetime-local" {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name="id_mant" render={({ field }) => (
                <FormItem>
                  <FormLabel>Mantenimiento</FormLabel>
                  <Select onValueChange={field.onChange} value={String(field.value || "")}>
                    <FormControl><SelectTrigger><SelectValue placeholder="Seleccionar mantenimiento" /></SelectTrigger></FormControl>
                    <SelectContent>
                      {(mantenimientos as Record<string, unknown>[] | undefined)?.map((m) => (
                        <SelectItem key={m.id_mant as number} value={String(m.id_mant)}>#{m.id_mant as number} - Hab. {m.numero_habi as number}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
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
                <Button type="submit" disabled={create.isPending}>{create.isPending ? "Guardando..." : "Agregar"}</Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleteId} onOpenChange={(o) => !o && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Eliminar entrada</AlertDialogTitle>
            <AlertDialogDescription>Esta acción eliminará la entrada del historial permanentemente.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete} className="bg-destructive text-destructive-foreground">Eliminar</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
