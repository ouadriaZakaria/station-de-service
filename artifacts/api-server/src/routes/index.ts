import { Router, type IRouter } from "express";
import healthRouter from "./health";
import stationRouter from "./station";

const router: IRouter = Router();

router.use(healthRouter);
router.use(stationRouter);

export default router;
