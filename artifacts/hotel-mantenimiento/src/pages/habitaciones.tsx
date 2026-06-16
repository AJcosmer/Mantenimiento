import { useState } from "react";
import {
  useListHabitaciones,
  useCreateHabitacion,
  useUpdateHabitacion,
  useDeleteHabitacion,
  useListMaestra,
  getListHabitacionesQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
import { Plus, Trash2, Pencil, DoorClosed } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const habiSchema = z.object({
  numero_habi: z.coerce.number().min(1, "Número requerido"),
  id_tiha: z.coerce.number().min(1, "Seleccione un tipo"),
});
type HabiForm = z.infer<typeof habiSchema>;

export default function HabitacionesPage() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);

  const { data: habitaciones, isLoading } = useListHabitaciones();
  const { data: tipos } = useListMaestra({ tipo_maes: "TIPO_HABITACION" });
  const create = useCreateHabitacion();
  const update = useUpdateHabitacion();
  const remove = useDeleteHabitacion();

  const form = useForm<HabiForm>({
    resolver: zodResolver(habiSchema),
    defaultValues: { numero_habi: 0, id_tiha: 0 },
  });

  function openCreate() {
    setEditId(null);
    form.reset({ numero_habi: 0, id_tiha: 0 });
    setDialogOpen(true);
  }

  function openEdit(h: Record<string, unknown>) {
    setEditId(h.id_habi as number);
    form.reset({ numero_habi: h.numero_habi as number, id_tiha: h.id_tiha as number });
    setDialogOpen(true);
  }

  async function onSubmit(values: HabiForm) {
    try {
      if (editId !== null) {
        await update.mutateAsync({ id: editId, data: values });
        toast({ title: "Habitación actualizada" });
      } else {
        await create.mutateAsync({ data: values });
        toast({ title: "Habitación creada" });
      }
      qc.invalidateQueries({ queryKey: getListHabitacionesQueryKey() });
      setDialogOpen(false);
    } catch {
      toast({ title: "Error al guardar", description: "Revisa los datos e intenta de nuevo.", variant: "destructive" });
    }
  }

  async function confirmDelete() {
    if (!deleteId) return;
    await remove.mutateAsync({ id: deleteId });
    qc.invalidateQueries({ queryKey: getListHabitacionesQueryKey() });
    toast({ title: "Habitación eliminada", variant: "destructive" });
    setDeleteId(null);
  }

  return (
    <div className="p-8 max-w-5xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Habitaciones</h1>
          <p className="text-muted-foreground mt-1">Gestiona las habitaciones del hotel</p>
        </div>
        <Button onClick={openCreate} className="gap-2" data-testid="button-crear-habitacion">
          <Plus className="h-4 w-4" /> Nueva Habitación
        </Button>
      </div>

      <Card>
        <CardContent className="pt-6">
          {isLoading ? (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {[...Array(8)].map((_, i) => <Skeleton key={i} className="h-28 rounded-xl" />)}
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {(habitaciones as Record<string, unknown>[] | undefined)?.map((h) => (
                <div key={h.id_habi as number} className="relative group rounded-xl border border-border bg-card p-4 hover:shadow-md transition-all" data-testid={`card-habi-${h.id_habi}`}>
                  <div className="flex flex-col h-full">
                    <div className="flex items-center justify-between mb-3">
                      <div className="p-2 rounded-lg bg-primary/10">
                        <DoorClosed className="h-5 w-5 text-primary" />
                      </div>
                      <div className="flex gap-1">
                        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(h)} data-testid={`button-edit-habi-${h.id_habi}`}>
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => setDeleteId(h.id_habi as number)} data-testid={`button-delete-habi-${h.id_habi}`}>
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                    <p className="text-2xl font-bold text-foreground">#{h.numero_habi as number}</p>
                    <p className="text-xs text-muted-foreground mt-1">{(h.tipo_nombre as string) || "Sin tipo"}</p>
                  </div>
                </div>
              ))}
              {(!habitaciones || (habitaciones as unknown[]).length === 0) && (
                <div className="col-span-4 text-center py-12 text-muted-foreground">
                  <DoorClosed className="h-8 w-8 mx-auto mb-2 opacity-30" />
                  No hay habitaciones registradas
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{editId !== null ? "Editar Habitación" : "Nueva Habitación"}</DialogTitle></DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField control={form.control} name="numero_habi" render={({ field }) => (
                <FormItem>
                  <FormLabel>Número de Habitación</FormLabel>
                  <FormControl><Input type="number" {...field} data-testid="input-numero-habi" /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name="id_tiha" render={({ field }) => (
                <FormItem>
                  <FormLabel>Tipo de Habitación</FormLabel>
                  <Select onValueChange={field.onChange} value={String(field.value || "")}>
                    <FormControl><SelectTrigger data-testid="select-tipo-habi"><SelectValue placeholder="Seleccionar tipo" /></SelectTrigger></FormControl>
                    <SelectContent>
                      {tipos?.map((t) => <SelectItem key={t.id_maes} value={String(t.id_maes)}>{t.descripcion_maes}</SelectItem>)}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )} />
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>Cancelar</Button>
                <Button type="submit" disabled={create.isPending || update.isPending} data-testid="button-submit-habi">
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
            <AlertDialogTitle>Eliminar habitación</AlertDialogTitle>
            <AlertDialogDescription>Esta acción eliminará la habitación permanentemente.</AlertDialogDescription>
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
