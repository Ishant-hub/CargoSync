import { Request, Response, NextFunction } from 'express';
import {
  CreateBookingSchema,
  RejectBookingSchema,
  CancelBookingSchema,
  ListBookingsQuerySchema,
} from './booking.schema';
import * as bookingService from './booking.service';

function getActorContext(req: Request): bookingService.ActorContext {
  const user = req.user!;
  return {
    userId: user.userId,
    role: user.role,
    companyRole: user.companyRole || null,
    companyId: user.companyId || null,
  };
}

export async function createBookingHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const actor = getActorContext(req);
    const validated = CreateBookingSchema.parse(req.body);
    const booking = await bookingService.createBooking(actor, validated);
    res.status(201).json({
      success: true,
      data: booking,
    });
  } catch (err) {
    next(err);
  }
}

export async function acceptBookingHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const actor = getActorContext(req);
    const booking = await bookingService.acceptBooking(actor, req.params.id);
    res.status(200).json({
      success: true,
      data: booking,
    });
  } catch (err) {
    next(err);
  }
}

export async function rejectBookingHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const actor = getActorContext(req);
    const validated = RejectBookingSchema.parse(req.body);
    const booking = await bookingService.rejectBooking(actor, req.params.id, validated);
    res.status(200).json({
      success: true,
      data: booking,
    });
  } catch (err) {
    next(err);
  }
}

export async function confirmBookingHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const actor = getActorContext(req);
    const booking = await bookingService.confirmBooking(actor, req.params.id);
    res.status(200).json({
      success: true,
      data: booking,
    });
  } catch (err) {
    next(err);
  }
}

export async function cancelBookingHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const actor = getActorContext(req);
    const validated = CancelBookingSchema.parse(req.body);
    const booking = await bookingService.cancelBooking(actor, req.params.id, validated);
    res.status(200).json({
      success: true,
      data: booking,
    });
  } catch (err) {
    next(err);
  }
}

export async function getBookingByIdHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const actor = getActorContext(req);
    const booking = await bookingService.getBookingById(actor, req.params.id);
    res.status(200).json({
      success: true,
      data: booking,
    });
  } catch (err) {
    next(err);
  }
}

export async function listBookingsHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const actor = getActorContext(req);
    const query = ListBookingsQuerySchema.parse(req.query);
    const result = await bookingService.listBookings(actor, query);
    res.status(200).json({
      success: true,
      data: result.bookings,
      pagination: result.pagination,
    });
  } catch (err) {
    next(err);
  }
}
