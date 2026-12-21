import { Router } from "express";
import authRoutes from "../modules/auth/auth.routes.js";
import bookingRoutes from "../modules/bookings/booking.routes.js";
import categoryRoutes from "../modules/categories/category.routes.js";
import userRoutes from "../modules/users/user.routes.js";

const router = Router();

router.get("/health", (_req, res) => {
  res.json({
    success: true,
    message: "FixPulse BD API is running",
    timestamp: new Date().toISOString(),
  });
});

router.use("/auth", authRoutes);
router.use("/users", userRoutes);
router.use("/categories", categoryRoutes);
router.use("/bookings", bookingRoutes);

export default router;