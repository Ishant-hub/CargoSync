import { Request, Response, NextFunction } from 'express';
import {
  CreateTripSchema,
  AssignDriverSchema,
  UpdateTripStatusSchema,
  UpdateStopStatusSchema,
  ListTripsQuerySchema,
} from './trip.schema';
import * as tripService from './trip.service';

function getActorContext(req: Request): tripService.ActorContext {
  const user = req.user!;
  return {
    userId: user.userId,
    role: user.role,
    companyRole: user.companyRole || null,
    companyId: user.companyId || null,
  };
}

export async function createTripHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const actor = getActorContext(req);
    const validated = CreateTripSchema.parse(req.body);
    const trip = await tripService.createTrip(actor, validated);
    res.status(201).json({
      success: true,
      data: trip,
    });
  } catch (err) {
    next(err);
  }
}

export async function listTripsHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const actor = getActorContext(req);
    const query = ListTripsQuerySchema.parse(req.query);
    const result = await tripService.listTrips(actor, query);
    res.status(200).json({
      success: true,
      data: result.trips,
      pagination: result.pagination,
    });
  } catch (err) {
    next(err);
  }
}

export async function getTripByIdHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const actor = getActorContext(req);
    const trip = await tripService.getTripById(actor, req.params.id);
    res.status(200).json({
      success: true,
      data: trip,
    });
  } catch (err) {
    next(err);
  }
}

export async function assignDriverHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const actor = getActorContext(req);
    const validated = AssignDriverSchema.parse(req.body);
    const trip = await tripService.assignDriver(actor, req.params.id, validated);
    res.status(200).json({
      success: true,
      data: trip,
    });
  } catch (err) {
    next(err);
  }
}

export async function unassignDriverHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const actor = getActorContext(req);
    const trip = await tripService.unassignDriver(actor, req.params.id);
    res.status(200).json({
      success: true,
      data: trip,
    });
  } catch (err) {
    next(err);
  }
}

export async function updateTripStatusHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const actor = getActorContext(req);
    const validated = UpdateTripStatusSchema.parse(req.body);
    const trip = await tripService.updateTripStatus(actor, req.params.id, validated);
    res.status(200).json({
      success: true,
      data: trip,
    });
  } catch (err) {
    next(err);
  }
}

export async function updateStopStatusHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const actor = getActorContext(req);
    const validated = UpdateStopStatusSchema.parse(req.body);
    const stop = await tripService.updateStopStatus(actor, req.params.id, req.params.stopId, validated);
    res.status(200).json({
      success: true,
      data: stop,
    });
  } catch (err) {
    next(err);
  }
}
