import type { Request, Response } from "express";
import * as authService from "./auth.service.js";
import { sendResponse } from "../../utils/sendResponse.utils.js";

export async function register(_req: Request, res: Response) {
  const result = await authService.register(res.locals.body);
  sendResponse(res, {
    statusCode: 201,
    message: "Registration successful",
    data: result,
  });
}

export async function login(_req: Request, res: Response) {
  const result = await authService.login(res.locals.body);
  sendResponse(res, {
    message: "Login successful",
    data: result,
  });
}

export async function getProfile(req: Request, res: Response) {
  const user = await authService.getProfile(req.user!.id);
  sendResponse(res, {
    message: "Profile fetched",
    data: user,
  });
}

export async function updateProfile(req: Request, res: Response) {
  const user = await authService.updateProfile(req.user!.id, res.locals.body);
  sendResponse(res, {
    message: "Profile updated",
    data: user,
  });
}

export async function changePassword(req: Request, res: Response) {
  await authService.changePassword(req.user!.id, res.locals.body);
  sendResponse(res, {
    message: "Password changed successfully",
    data: null,
  });
}
