// src/modules/pickups/pickup.controller.ts
import type { Request, Response } from "express";
import { sendResponse } from "../../utils/sendResponse.utils.js";
import * as pickupService from "./pickup.service.js";

export async function assignPickup(req: Request, res: Response) {
  const pickup = await pickupService.assignPickup(req.user!.id, res.locals.body);
  sendResponse(res, { statusCode: 201, message: "Pickup staff assigned", data: pickup });
}

export async function listPickups(req: Request, res: Response) {
  const { pickups, meta } = await pickupService.listPickups(req.user!, res.locals.query);
  sendResponse(res, { message: "Pickups fetched", data: pickups, meta });
}

export async function updatePickupStatus(req: Request, res: Response) {
  const pickup = await pickupService.updatePickupStatus(req.user!, res.locals.params.id, res.locals.body);
  sendResponse(res, { message: "Pickup status updated", data: pickup });
}

export async function collectDevice(req: Request, res: Response) {
  const pickup = await pickupService.collectDevice(req.user!, res.locals.params.id, res.locals.body);
  sendResponse(res, { message: "Device collection confirmed", data: pickup });
}