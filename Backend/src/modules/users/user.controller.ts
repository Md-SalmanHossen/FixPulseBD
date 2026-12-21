import type { Request, Response } from "express";
import { sendResponse } from "../../utils/sendResponse.utils.js";
import * as userService from "./user.service.js";

export async function listUsers(_req: Request, res: Response) {
  const { users, meta } = await userService.listUsers(res.locals.query);
  sendResponse(res, {
    message: "Users fetched", 
    data: users,
    meta 
  });
}

export async function getUser(_req: Request, res: Response) {
  const user = await userService.getUserById(res.locals.params.id);
  sendResponse(res, { 
    message: "User fetched", 
    data: user 
  });
}

export async function createUser(_req: Request, res: Response) {
  const user = await userService.createUser(res.locals.body);
  sendResponse(res, { 
    statusCode: 201, 
    message: "User created", 
    data: user 
  });
}

export async function updateUser(req: Request, res: Response) {
  const user = await userService.updateUser(
    res.locals.params.id, 
    res.locals.body, 
    req.user!.id
  );
  sendResponse(res, { 
    message: "User updated", 
    data: user 
  });
}