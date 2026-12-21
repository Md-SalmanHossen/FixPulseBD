// src/modules/categories/category.routes.ts
import { Router } from "express";
import { authentication, authorization } from "../../middlewares/auth.middleware.js";
import { validate } from "../../middlewares/validate.middleware.js";
import * as categoryController from "./category.controller.js";
import { createCategorySchema } from "./category.validation.js";

const router = Router();

// Public: the booking form needs the category list.
router.get("/", categoryController.listCategories);
router.post(
  "/",
  authentication,
  authorization("ADMIN"),
  validate({ body: createCategorySchema }),
  categoryController.createCategory,
);

export default router;