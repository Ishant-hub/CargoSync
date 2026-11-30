import { Request, Response, NextFunction } from 'express';
import {
  submitLocationUpdate,
  getTripTracking,
  updateStopProgress,
} from './tracking.service';

function getActor(req: Request) {
  return {
    userId: req.user!.userId,
    role: req.user!.role,
    companyRole: req.user!.companyRole,
    companyId: req.user!.companyId,
  };
}

export async function submitLocationUpdateHandler(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const data = await submitLocationUpdate(getActor(req), req.params.id, req.body);
    res.status(201).json({
      success: true,
      data,
    });
  } catch (err) {
    next(err);
  }
}

export async function getTripTrackingHandler(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const data = await getTripTracking(getActor(req), req.params.id);
    res.status(200).json({
      success: true,
      data,
    });
  } catch (err) {
    next(err);
  }
}

export async function updateStopProgressHandler(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const data = await updateStopProgress(
      getActor(req),
      req.params.id,
      req.params.stopId,
      req.body
    );
    res.status(200).json({
      success: true,
      data,
    });
  } catch (err) {
    next(err);
  }
}
