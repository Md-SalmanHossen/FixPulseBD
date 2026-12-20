// src/modules/auth/auth.routes.ts
// URL → middleware chain → controller.
import { Router } from "express";
import { validate } from "../../middlewares/validate.middleware.js";
import * as authController from "./auth.controller.js";
import {authentication} from "../../middlewares/auth.middleware.js"

import {
  changePasswordSchema,
  loginSchema,
  registerSchema,
  updateProfileSchema,
} from "./auth.validation.js";

const router = Router();

router.post("/register", validate({ body: registerSchema }), authController.register);
router.post("/login", validate({ body: loginSchema }), authController.login);

router.get("/me", authentication, authController.getProfile);

router.patch("/me", authentication, validate({
   body: updateProfileSchema 
}), authController.updateProfile);

router.patch("/change-password",authentication,validate({
   body: changePasswordSchema 
}),authController.changePassword,);

export default router;