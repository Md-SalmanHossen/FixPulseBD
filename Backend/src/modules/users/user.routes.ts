
import { Router } from "express";
import { authentication, authorization } from "../../middlewares/auth.middleware.js";
import { idParamSchema } from "../../utils/commonSchemas.utils.js";
import * as userController from "./user.controller.js";
import { createUserSchema, listUsersQuerySchema, updateUserSchema } from "./user.validation.js";
import { validate } from "../../middlewares/validate.middleware.js";

const router = Router();

router.use(authentication, authorization("ADMIN"));

router.get("/", validate({query: listUsersQuerySchema }), userController.listUsers);
router.post("/", validate({ body: createUserSchema }), userController.createUser);
router.get("/:id", validate({ params: idParamSchema }), userController.getUser);
router.patch(
  "/:id",
  validate({ params: idParamSchema, body: updateUserSchema }),
  userController.updateUser,
);

export default router;