import type { Request, Response } from "express";
import { sendResponse } from "../../utils/sendResponse.utils.js";
import * as bookingService from "./booking.service.js";

export async function createBooking(req: Request, res: Response) {
  const booking = await bookingService.createBooking(req.user!.id, res.locals.body);
  sendResponse(res, { statusCode: 201, message: "Booking created", data: booking });
}

export async function listBookings(req: Request, res: Response) {
  const { bookings, meta } = await bookingService.listBookings(req.user!, res.locals.query);
  sendResponse(res, { message: "Bookings fetched", data: bookings, meta });
}

export async function getBooking(req: Request, res: Response) {
  const booking = await bookingService.getBookingById(req.user!, res.locals.params.id);
  sendResponse(res, { message: "Booking fetched", data: booking });
}

export async function cancelBooking(req: Request, res: Response) {
  const booking = await bookingService.cancelBooking(req.user!, res.locals.params.id, res.locals.body);
  sendResponse(res, { message: "Booking cancelled", data: booking });
}