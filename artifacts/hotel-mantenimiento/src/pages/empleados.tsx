import { useState } from "react";
import {
  useListEmpleados,
  useCreateEmpleado,
  useUpdateEmpleado,
  useDeleteEmpleado,
  useListMaestra,
  useGetEmpleadosActivos,
  getListEmpleadosQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Plus, Trash2, Pencil, Users, Phone, Briefcase } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const empleSchema = z.object({
  nombre_emple: z.string().min(1, "Nombre requerido"),
  telefono_emple: z.string().optional(),
  id_cand: z.coerce.number().min(1, "Seleccione un tipo de contratación"),
  id_cargo: z.coerce.number().min(1, "Seleccione un cargo"),
});
type EmpleForm = z.infer<typeof empleSchema>;

export default function EmpleadosPage() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);

  const { data: empleados, isLoading } = useListEmpleados();
  const { data: stats } = useGetEmpleadosActivos();
  const { data: cargos } = useListMaestra({ tipo_maes: "CARGO" });
  const { data: candidatos } = useListMaestra({ tipo_maes: "CANDIDATO" });
  const create = useCreateEmpleado();
  const update = useUpdateEmpleado();
  const remove = useDeleteEmpleado();

  const form = useForm<EmpleForm>({
    resolver: zodResolver(empleSchema),
    defaultValues: { nombre_emple: "", telefono_emple: "", id_cand: 0, id_cargo: 0 },
  });

  function openCreate() {
    setEditId(null);
    form.reset({ nombre_emple: "", telefono_emple: "", id_cand: 0, id_cargo: 0 });
    setDialogOpen(true);
  }

  function openEdit(e: Record<string, unknown>) {
    setEditId(e.id_emple as number);
    form.reset({ nombre_emple: e.nombre_emple as string, telefono_emple: (e.telefono_emple as string) || "", id_cand: e.id_cand as number, id_cargo: e.id_cargo as number });
    setDialogOpen(true);
  }

  async function onSubmit(values: EmpleForm) {
    if (editId !== null) {
      await update.mutateAsync({ id: editId, data: values });
      toast({ title: "Empleado actualizado" });
    } else {
      await create.mutateAsync({ data: values });
      toast({ title: "Empleado creado" });
    }
    qc.invalidateQueries({ queryKey: getListEmpleadosQueryKey() });
    setDialogOpen(false);
  }

  async function confirmDelete() {
    if (!deleteId) return;
    await remove.mutateAsync({ id: deleteId });
    qc.invalidateQueries({ queryKey: getListEmpleadosQueryKey() });
    toast({ title: "Empleado eliminado", variant: "destructive" });
    setDeleteId(null);
  }

  const statsMap = new Map((stats as Record<string, unknown>[] | undefined)?.map((s) => [s.id_emple as number, s]));

  return (
    <div className="p-8 max-w-6xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Empleados</h1>
          <p className="text-muted-foreground mt-1">Personal de mantenimiento del hotel</p>
        </div>
        <Button onClick={openCreate} className="gap-2" data-testid="button-crear-empleado">
          <Plus className="h-4 w-4" /> Nuevo Empleado
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {isLoading ? (
          [...Array(5)].map((_, i) => <Skeleton key={i} className="h-44 rounded-xl" />)
        ) : (
          (empleados as Record<string, unknown>[] | undefined)?.map((e) => {
            const s = statsMap.get(e.id_emple as number);
            return (
              <Card key={e.id_emple as number} className="group hover:shadow-md transition-all" data-testid={`card-emple-${e.id_emple}`}>
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center font-bold text-primary">
                        {(e.nombre_emple as string).charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <CardTitle className="text-base">{e.nombre_emple as string}</CardTitle>
                        <CardDescription className="flex items-center gap-1 mt-0.5">
                          <Briefcase className="h-3 w-3" />
                          {(e.cargo_nombre as string) || "Sin cargo"}
                        </CardDescription>
                      </div>
                    </div>
                    <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(e)} data-testid={`button-edit-emple-${e.id_emple}`}>
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => setDeleteId(e.id_emple as number)} data-testid={`button-delete-emple-${e.id_emple}`}>
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="pt-0 space-y-3">
                  {!!(e.telefono_emple as string | null) && (
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Phone className="h-3.5 w-3.5" />
                      {e.telefono_emple as string}
                    </div>
                  )}
                  {s && (
                    <div className="grid grid-cols-4 gap-2 pt-2 border-t border-border">
                      <div className="text-center">
                        <p className="text-lg font-bold text-foreground">{(s as Record<string, unknown>).total_mantenimientos as number}</p>
                        <p className="text-xs text-muted-foreground">Total</p>
                      </div>
                      <div className="text-center">
                        <p className="text-lg font-bold text-green-600">{(s as Record<string, unknown>).completados as number}</p>
                        <p className="text-xs text-muted-foreground">Completos</p>
                      </div>
                      <div className="text-center">
                        <p className="text-lg font-bold text-blue-600">{(s as Record<string, unknown>).en_proceso as number}</p>
                        <p className="text-xs text-muted-foreground">En proceso</p>
                      </div>
                      <div className="text-center">
                        <p className="text-lg font-bold text-amber-600">{(s as Record<string, unknown>).pendientes as number}</p>
                        <p className="text-xs text-muted-foreground">Pendientes</p>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })
        )}
        {!isLoading && (!empleados || (empleados as unknown[]).length === 0) && (
          <div className="col-span-3 text-center py-12 text-muted-foreground">
            <Users className="h-8 w-8 mx-auto mb-2 opacity-30" />
            No hay empleados registrados
          </div>
        )}
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{editId !== null ? "Editar Empleado" : "Nuevo Empleado"}</DialogTitle></DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField control={form.control} name="nombre_emple" render={({ field }) => (
                <FormItem>
                  <FormLabel>Nombre Completo</FormLabel>
                  <FormControl><Input placeholder="Carlos Rodríguez" {...field} data-testid="input-nombre-emple" /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name="telefono_emple" render={({ field }) => (
                <FormItem>
                  <FormLabel>Teléfono</FormLabel>
                  <FormControl><Input placeholder="3001234567" {...field} data-testid="input-telefono-emple" /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <div className="grid grid-cols-2 gap-4">
                <FormField control={form.control} name="id_cand" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Tipo Contratación</FormLabel>
                    <Select onValueChange={field.onChange} value={String(field.value || "")}>
                      <FormControl><SelectTrigger><SelectValue placeholder="Seleccionar" /></SelectTrigger></FormControl>
                      <SelectContent>{candidatos?.map((c) => <SelectItem key={c.id_maes} value={String(c.id_maes)}>{c.descripcion_maes}</SelectItem>)}</SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="id_cargo" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Cargo</FormLabel>
                    <Select onValueChange={field.onChange} value={String(field.value || "")}>
                      <FormControl><SelectTrigger><SelectValue placeholder="Seleccionar" /></SelectTrigger></FormControl>
                      <SelectContent>{cargos?.map((c) => <SelectItem key={c.id_maes} value={String(c.id_maes)}>{c.descripcion_maes}</SelectItem>)}</SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )} />
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>Cancelar</Button>
                <Button type="submit" disabled={create.isPending || update.isPending} data-testid="button-submit-emple">
                  {create.isPending || update.isPending ? "Guardando..." : editId !== null ? "Actualizar" : "Crear"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleteId} onOpenChange={(o) => !o && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Eliminar empleado</AlertDialogTitle>
            <AlertDialogDescription>Esta acción eliminará el empleado permanentemente.</AlertDialogDescription>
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
