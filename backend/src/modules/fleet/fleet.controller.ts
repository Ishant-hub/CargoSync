import { Request, Response, NextFunction } from 'express';
import {
  getFleetOverview,
  listFleetTrucks,
  getFleetTruckDetails,
  listFleetDrivers,
  listFleetActiveTrips,
} from './fleet.service';

function getActor(req: Request) {
  return {
    userId: req.user!.userId,
    role: req.user!.role,
    companyRole: req.user!.companyRole,
    companyId: req.user!.companyId,
  };
}

export async function getFleetOverviewHandler(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const data = await getFleetOverview(getActor(req));
    res.status(200).json({
      success: true,
      data,
    });
  } catch (err) {
    next(err);
  }
}

export async function listFleetTrucksHandler(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const data = await listFleetTrucks(getActor(req), req.query as any);
    res.status(200).json({
      success: true,
      data: data.trucks,
      pagination: data.pagination,
    });
  } catch (err) {
    next(err);
  }
}

export async function getFleetTruckDetailsHandler(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const data = await getFleetTruckDetails(getActor(req), req.params.id);
    res.status(200).json({
      success: true,
      data,
    });
  } catch (err) {
    next(err);
  }
}

export async function listFleetDriversHandler(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const data = await listFleetDrivers(getActor(req), req.query as any);
    res.status(200).json({
      success: true,
      data,
    });
  } catch (err) {
    next(err);
  }
}

export async function listFleetActiveTripsHandler(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const data = await listFleetActiveTrips(getActor(req), req.query as any);
    res.status(200).json({
      success: true,
      data: data.trips,
      pagination: data.pagination,
    });
  } catch (err) {
    next(err);
  }
}
