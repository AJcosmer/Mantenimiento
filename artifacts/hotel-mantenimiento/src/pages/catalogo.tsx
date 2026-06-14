import { useState } from "react";
import {
  useListMaestra,
  useCreateMaestra,
  useUpdateMaestra,
  useDeleteMaestra,
  getListMaestraQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Plus, Trash2, Pencil, Database, DoorOpen, CheckCircle, Briefcase, UserCheck } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const TIPOS = [
  { key: "TIPO_HABITACION", label: "Tipos de Habitación", icon: DoorOpen, color: "text-blue-600 bg-blue-50" },
  { key: "ESTADO_MANT", label: "Estados de Mantenimiento", icon: CheckCircle, color: "text-green-600 bg-green-50" },
  { key: "CARGO", label: "Cargos", icon: Briefcase, color: "text-purple-600 bg-purple-50" },
  { key: "CANDIDATO", label: "Tipos de Contratación", icon: UserCheck, color: "text-amber-600 bg-amber-50" },
];

const maestraSchema = z.object({
  tipo_maes: z.string().min(1, "Tipo requerido"),
  descripcion_maes: z.string().min(1, "Descripción requerida"),
});
type MaestraForm = z.infer<typeof maestraSchema>;

function TipoSection({ tipo, label, icon: Icon, color }: { tipo: string; label: string; icon: React.ComponentType<{ className?: string }>; color: string }) {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editItem, setEditItem] = useState<{ id_maes: number; tipo_maes: string; descripcion_maes: string } | null>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);

  const { data: items, isLoading } = useListMaestra({ tipo_maes: tipo });
  const create = useCreateMaestra();
  const update = useUpdateMaestra();
  const remove = useDeleteMaestra();

  const form = useForm<MaestraForm>({
    resolver: zodResolver(maestraSchema),
    defaultValues: { tipo_maes: tipo, descripcion_maes: "" },
  });

  function openCreate() {
    setEditItem(null);
    form.reset({ tipo_maes: tipo, descripcion_maes: "" });
    setDialogOpen(true);
  }

  function openEdit(item: { id_maes: number; tipo_maes: string; descripcion_maes: string }) {
    setEditItem(item);
    form.reset({ tipo_maes: item.tipo_maes, descripcion_maes: item.descripcion_maes });
    setDialogOpen(true);
  }

  async function onSubmit(values: MaestraForm) {
    if (editItem) {
      await update.mutateAsync({ id: editItem.id_maes, data: values });
      toast({ title: "Registro actualizado" });
    } else {
      await create.mutateAsync({ data: values });
      toast({ title: "Registro creado" });
    }
    qc.invalidateQueries({ queryKey: getListMaestraQueryKey({ tipo_maes: tipo }) });
    setDialogOpen(false);
  }

  async function confirmDelete() {
    if (!deleteId) return;
    await remove.mutateAsync({ id: deleteId });
    qc.invalidateQueries({ queryKey: getListMaestraQueryKey({ tipo_maes: tipo }) });
    toast({ title: "Registro eliminado", variant: "destructive" });
    setDeleteId(null);
  }

  return (
    <>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-3">
          <div className="flex items-center gap-3">
            <div className={`p-2 rounded-lg ${color}`}>
              <Icon className="h-4 w-4" />
            </div>
            <div>
              <CardTitle className="text-base">{label}</CardTitle>
              <CardDescription className="text-xs font-mono">{tipo}</CardDescription>
            </div>
          </div>
          <Button size="sm" onClick={openCreate} variant="outline" className="gap-1.5 h-8" data-testid={`button-crear-${tipo}`}>
            <Plus className="h-3.5 w-3.5" /> Agregar
          </Button>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-2">{[...Array(3)].map((_, i) => <Skeleton key={i} className="h-9 w-full" />)}</div>
          ) : (
            <div className="space-y-1">
              {(items as { id_maes: number; tipo_maes: string; descripcion_maes: string }[])?.map((item) => (
                <div key={item.id_maes} className="group flex items-center justify-between rounded-lg px-3 py-2 hover:bg-muted/50 transition-colors" data-testid={`item-maes-${item.id_maes}`}>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-muted-foreground font-mono w-8">#{item.id_maes}</span>
                    <span className="text-sm font-medium">{item.descripcion_maes}</span>
                  </div>
                  <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(item)} data-testid={`button-edit-maes-${item.id_maes}`}>
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => setDeleteId(item.id_maes)} data-testid={`button-delete-maes-${item.id_maes}`}>
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              ))}
              {(!items || (items as unknown[]).length === 0) && (
                <p className="text-center text-sm text-muted-foreground py-4">Sin registros</p>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{editItem ? "Editar Registro" : `Nuevo registro en ${label}`}</DialogTitle></DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField control={form.control} name="descripcion_maes" render={({ field }) => (
                <FormItem>
                  <FormLabel>Descripción</FormLabel>
                  <FormControl><Input placeholder={`Descripción para ${label}...`} {...field} data-testid="input-descripcion-maes" /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>Cancelar</Button>
                <Button type="submit" disabled={create.isPending || update.isPending} data-testid="button-submit-maes">
                  {create.isPending || update.isPending ? "Guardando..." : editItem ? "Actualizar" : "Crear"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleteId} onOpenChange={(o) => !o && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Eliminar registro</AlertDialogTitle>
            <AlertDialogDescription>Esta acción no se puede deshacer.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete} className="bg-destructive text-destructive-foreground">Eliminar</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

export default function CatalogoPage() {
  return (
    <div className="p-8 max-w-6xl mx-auto space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Catálogo Maestra</h1>
        <p className="text-muted-foreground mt-1">Gestiona los tipos, estados y categorías del sistema</p>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {TIPOS.map((t) => (
          <TipoSection key={t.key} tipo={t.key} label={t.label} icon={t.icon} color={t.color} />
        ))}
      </div>
    </div>
  );
}
