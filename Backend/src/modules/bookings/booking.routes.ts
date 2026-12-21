// src/modules/bookings/booking.routes.ts
import { Router } from "express";
import { authentication, authorization } from "../../middlewares/auth.middleware.js";
import { validate } from "../../middlewares/validate.middleware.js";
import { idParamSchema } from "../../utils/commonSchemas.utils.js";
import * as bookingController from "./booking.controller.js";
import {
  cancelBookingSchema,
  createBookingSchema,
  listBookingsQuerySchema,
} from "./booking.validation.js";

const router = Router();

router.use(authentication); // every booking route needs a logged-in user

router.post(
  "/",
  authorization("CUSTOMER"),
  validate({ body: createBookingSchema }),
  bookingController.createBooking,
);
// All roles: the service filters the list by role (ownership).
router.get("/", validate({ query: listBookingsQuerySchema }), bookingController.listBookings);
router.get("/:id", validate({ params: idParamSchema }), bookingController.getBooking);
router.patch(
  "/:id/cancel",
  authorization("CUSTOMER", "ADMIN"),
  validate({ params: idParamSchema, body: cancelBookingSchema }),
  bookingController.cancelBooking,
);

export default router;