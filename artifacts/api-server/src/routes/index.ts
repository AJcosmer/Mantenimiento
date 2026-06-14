import { Router, type IRouter } from "express";
import healthRouter from "./health";
import maestraRouter from "./maestra";
import habitacionesRouter from "./habitaciones";
import empleadosRouter from "./empleados";
import mantenimientosRouter from "./mantenimientos";
import historialRouter from "./historial";
import dashboardRouter from "./dashboard";
import reportesRouter from "./reportes";
import alertasRouter from "./alertas";

const router: IRouter = Router();

router.use(healthRouter);
router.use(maestraRouter);
router.use(habitacionesRouter);
router.use(empleadosRouter);
router.use(mantenimientosRouter);
router.use(historialRouter);
router.use(dashboardRouter);
router.use(reportesRouter);
router.use(alertasRouter);

export default router;
