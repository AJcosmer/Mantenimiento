import { useState } from "react";
import { Link } from "wouter";
import {
  useListMantenimientos,
  useCreateMantenimiento,
  useUpdateMantenimiento,
  useDeleteMantenimiento,
  useListHabitaciones,
  useListEmpleados,
  useListMaestra,
  getListMantenimientosQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Textarea } from "@/components/ui/textarea";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Plus, Trash2, Pencil, Eye, Wrench, Filter, Timer } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const mantSchema = z.object({
  fecha_mant: z.string().min(1, "Fecha requerida"),
  descripcion_mant: z.string().optional(),
  id_habi: z.coerce.number().min(1, "Seleccione una habitación"),
  id_emple: z.coerce.number().min(1, "Seleccione un empleado"),
  id_estado_maes: z.coerce.number().min(1, "Seleccione un estado"),
});
type MantForm = z.infer<typeof mantSchema>;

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

export default function MantenimientosPage() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [filterHabi, setFilterHabi] = useState<string>("");
  const [filterEmple, setFilterEmple] = useState<string>("");
  const [filterEstado, setFilterEstado] = useState<string>("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editItem, setEditItem] = useState<{ id_mant: number } & MantForm | null>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);

  const params: Record<string, number> = {};
  if (filterHabi && filterHabi !== "all") params.id_habi = Number(filterHabi);
  if (filterEmple && filterEmple !== "all") params.id_emple = Number(filterEmple);
  if (filterEstado && filterEstado !== "all") params.id_estado_maes = Number(filterEstado);

  const { data: mantenimientos, isLoading } = useListMantenimientos(params);
  const { data: habitaciones } = useListHabitaciones();
  const { data: empleados } = useListEmpleados();
  const { data: estados } = useListMaestra({ tipo_maes: "ESTADO_MANT" });

  const createMant = useCreateMantenimiento();
  const updateMant = useUpdateMantenimiento();
  const deleteMant = useDeleteMantenimiento();

  const form = useForm<MantForm>({
    resolver: zodResolver(mantSchema),
    defaultValues: {
      fecha_mant: new Date().toISOString().slice(0, 16),
      descripcion_mant: "",
      id_habi: 0,
      id_emple: 0,
      id_estado_maes: 0,
    },
  });

  function openCreate() {
    setEditItem(null);
    form.reset({ fecha_mant: new Date().toISOString().slice(0, 16), descripcion_mant: "", id_habi: 0, id_emple: 0, id_estado_maes: 0 });
    setDialogOpen(true);
  }

  function openEdit(item: Record<string, unknown>) {
    const fecha = item.fecha_mant ? new Date(item.fecha_mant as string).toISOString().slice(0, 16) : "";
    setEditItem({ id_mant: item.id_mant as number, fecha_mant: fecha, descripcion_mant: (item.descripcion_mant as string) || "", id_habi: item.id_habi as number, id_emple: item.id_emple as number, id_estado_maes: item.id_estado_maes as number });
    form.reset({ fecha_mant: fecha, descripcion_mant: (item.descripcion_mant as string) || "", id_habi: item.id_habi as number, id_emple: item.id_emple as number, id_estado_maes: item.id_estado_maes as number });
    setDialogOpen(true);
  }

  async function onSubmit(values: MantForm) {
    const payload = { ...values, fecha_mant: new Date(values.fecha_mant).toISOString() };
    if (editItem) {
      await updateMant.mutateAsync({ id: editItem.id_mant, data: payload });
      toast({ title: "Mantenimiento actualizado" });
    } else {
      await createMant.mutateAsync({ data: payload });
      toast({ title: "Mantenimiento creado" });
    }
    qc.invalidateQueries({ queryKey: getListMantenimientosQueryKey() });
    setDialogOpen(false);
  }

  async function confirmDelete() {
    if (!deleteId) return;
    await deleteMant.mutateAsync({ id: deleteId });
    qc.invalidateQueries({ queryKey: getListMantenimientosQueryKey() });
    toast({ title: "Mantenimiento eliminado", variant: "destructive" });
    setDeleteId(null);
  }

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Mantenimientos</h1>
          <p className="text-muted-foreground mt-1">Gestiona las órdenes de trabajo del hotel</p>
        </div>
        <Button data-testid="button-crear-mantenimiento" onClick={openCreate} className="gap-2">
          <Plus className="h-4 w-4" /> Nueva Orden
        </Button>
      </div>

      <Card>
        <CardHeader className="pb-4">
          <div className="flex flex-wrap gap-3">
            <Filter className="h-4 w-4 mt-2 text-muted-foreground" />
            <Select value={filterEstado} onValueChange={setFilterEstado}>
              <SelectTrigger className="w-[160px]" data-testid="select-filter-estado">
                <SelectValue placeholder="Estado" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos los estados</SelectItem>
                {estados?.map((e) => <SelectItem key={e.id_maes} value={String(e.id_maes)}>{e.descripcion_maes}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={filterHabi} onValueChange={setFilterHabi}>
              <SelectTrigger className="w-[160px]" data-testid="select-filter-habi">
                <SelectValue placeholder="Habitación" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas</SelectItem>
                {habitaciones?.map((h) => <SelectItem key={h.id_habi} value={String(h.id_habi)}>Hab. {h.numero_habi}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={filterEmple} onValueChange={setFilterEmple}>
              <SelectTrigger className="w-[180px]" data-testid="select-filter-emple">
                <SelectValue placeholder="Empleado" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos</SelectItem>
                {empleados?.map((e) => <SelectItem key={e.id_emple} value={String(e.id_emple)}>{e.nombre_emple}</SelectItem>)}
              </SelectContent>
            </Select>
            {(filterEstado || filterHabi || filterEmple) && (
              <Button variant="ghost" size="sm" onClick={() => { setFilterEstado(""); setFilterHabi(""); setFilterEmple(""); }}>Limpiar</Button>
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
                    <th className="text-left py-3 px-3 font-semibold text-muted-foreground">Habitación</th>
                    <th className="text-left py-3 px-3 font-semibold text-muted-foreground">Empleado</th>
                    <th className="text-left py-3 px-3 font-semibold text-muted-foreground">Descripción</th>
                    <th className="text-left py-3 px-3 font-semibold text-muted-foreground">Estado</th>
                    <th className="text-left py-3 px-3 font-semibold text-muted-foreground">
                      <span className="flex items-center gap-1"><Timer className="h-3.5 w-3.5" />Duración</span>
                    </th>
                    <th className="text-right py-3 px-3 font-semibold text-muted-foreground">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {(mantenimientos as Record<string, unknown>[] | undefined)?.map((m) => (
                    <tr key={m.id_mant as number} className="border-b hover:bg-muted/30 transition-colors" data-testid={`row-mant-${m.id_mant}`}>
                      <td className="py-3 px-3 font-mono text-xs text-muted-foreground">#{m.id_mant as number}</td>
                      <td className="py-3 px-3">{new Date(m.fecha_mant as string).toLocaleDateString("es-ES")}</td>
                      <td className="py-3 px-3 font-medium">Hab. {m.numero_habi as number}</td>
                      <td className="py-3 px-3">{m.nombre_emple as string}</td>
                      <td className="py-3 px-3 text-muted-foreground max-w-[200px] truncate">{(m.descripcion_mant as string) || "—"}</td>
                      <td className="py-3 px-3">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${getEstadoClass(m.estado_nombre as string)}`}>
                          {m.estado_nombre as string}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-sm">
                        {(m.duracion_horas as number | null) != null ? (
                          <span className="flex items-center gap-1 text-green-700 font-medium">
                            <Timer className="h-3.5 w-3.5" />
                            {(m.duracion_horas as number).toFixed(1)}h
                          </span>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </td>
                      <td className="py-3 px-3">
                        <div className="flex items-center justify-end gap-2">
                          <Link href={`/mantenimientos/${m.id_mant}`}>
                            <Button variant="ghost" size="icon" className="h-8 w-8" data-testid={`button-view-mant-${m.id_mant}`}>
                              <Eye className="h-4 w-4" />
                            </Button>
                          </Link>
                          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(m)} data-testid={`button-edit-mant-${m.id_mant}`}>
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => setDeleteId(m.id_mant as number)} data-testid={`button-delete-mant-${m.id_mant}`}>
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {(!mantenimientos || (mantenimientos as unknown[]).length === 0) && (
                    <tr><td colSpan={8} className="text-center py-12 text-muted-foreground">
                      <Wrench className="h-8 w-8 mx-auto mb-2 opacity-30" />
                      No hay mantenimientos registrados
                    </td></tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>{editItem ? "Editar Mantenimiento" : "Nueva Orden de Mantenimiento"}</DialogTitle>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField control={form.control} name="fecha_mant" render={({ field }) => (
                <FormItem>
                  <FormLabel>Fecha y Hora</FormLabel>
                  <FormControl><Input type="datetime-local" {...field} data-testid="input-fecha-mant" /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <div className="grid grid-cols-2 gap-4">
                <FormField control={form.control} name="id_habi" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Habitación</FormLabel>
                    <Select onValueChange={field.onChange} value={String(field.value || "")}>
                      <FormControl><SelectTrigger data-testid="select-habi"><SelectValue placeholder="Seleccionar" /></SelectTrigger></FormControl>
                      <SelectContent>
                        {habitaciones?.map((h) => <SelectItem key={h.id_habi} value={String(h.id_habi)}>Hab. {h.numero_habi}</SelectItem>)}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="id_emple" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Empleado</FormLabel>
                    <Select onValueChange={field.onChange} value={String(field.value || "")}>
                      <FormControl><SelectTrigger data-testid="select-emple"><SelectValue placeholder="Seleccionar" /></SelectTrigger></FormControl>
                      <SelectContent>
                        {empleados?.map((e) => <SelectItem key={e.id_emple} value={String(e.id_emple)}>{e.nombre_emple}</SelectItem>)}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )} />
              </div>
              <FormField control={form.control} name="id_estado_maes" render={({ field }) => (
                <FormItem>
                  <FormLabel>Estado</FormLabel>
                  <Select onValueChange={field.onChange} value={String(field.value || "")}>
                    <FormControl><SelectTrigger data-testid="select-estado"><SelectValue placeholder="Seleccionar estado" /></SelectTrigger></FormControl>
                    <SelectContent>
                      {estados?.map((e) => <SelectItem key={e.id_maes} value={String(e.id_maes)}>{e.descripcion_maes}</SelectItem>)}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name="descripcion_mant" render={({ field }) => (
                <FormItem>
                  <FormLabel>Descripción</FormLabel>
                  <FormControl><Textarea rows={3} placeholder="Describa el trabajo a realizar..." {...field} data-testid="textarea-descripcion" /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>Cancelar</Button>
                <Button type="submit" disabled={createMant.isPending || updateMant.isPending} data-testid="button-submit-mant">
                  {createMant.isPending || updateMant.isPending ? "Guardando..." : editItem ? "Actualizar" : "Crear"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleteId} onOpenChange={(o) => !o && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmar eliminación</AlertDialogTitle>
            <AlertDialogDescription>Esta acción no se puede deshacer. Se eliminara el mantenimiento y su historial.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Eliminar</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
