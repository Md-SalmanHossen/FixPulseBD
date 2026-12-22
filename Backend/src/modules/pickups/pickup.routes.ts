// src/modules/pickups/pickup.routes.ts
import { Router } from "express";
import { authentication, authorization } from "../../middlewares/auth.middleware.js";
import { validate } from "../../middlewares/validate.middleware.js";
import { idParamSchema } from "../../utils/commonSchemas.utils.js";
import * as pickupController from "./pickup.controller.js";
import {
  assignPickupSchema,
  collectDeviceSchema,
  listPickupsQuerySchema,
  updatePickupStatusSchema,
} from "./pickup.validation.js";

const router = Router();
router.use(authentication);

router.post("/", authorization("ADMIN"), validate({ body: assignPickupSchema }), pickupController.assignPickup);
router.get(
  "/",
  authorization("ADMIN", "STAFF"),
  validate({ query: listPickupsQuerySchema }),
  pickupController.listPickups,
);
router.patch(
  "/:id/status",
  authorization("STAFF"),
  validate({ params: idParamSchema, body: updatePickupStatusSchema }),
  pickupController.updatePickupStatus,
);
router.patch(
  "/:id/collect",
  authorization("STAFF"),
  validate({ params: idParamSchema, body: collectDeviceSchema }),
  pickupController.collectDevice,
);

export default router;