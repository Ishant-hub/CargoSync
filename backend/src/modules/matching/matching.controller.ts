import { Request, Response, NextFunction } from 'express';
import * as truckMatchingService from './truckMatching.service';
import * as consolidationService from './consolidation.service';

export async function findMatchingTrucksHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const actor = {
      userId: req.user!.userId,
      role: req.user!.role,
      companyRole: req.user!.companyRole,
      companyId: req.user!.companyId,
    };
    const result = await truckMatchingService.findMatchingTrucksForShipment(
      actor,
      req.params.id,
      req.query as any
    );
    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (err) {
    next(err);
  }
}

export async function getTruckMatchDetailsHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const actor = {
      userId: req.user!.userId,
      role: req.user!.role,
      companyRole: req.user!.companyRole,
      companyId: req.user!.companyId,
    };
    const result = await truckMatchingService.getDetailedTruckMatch(
      actor,
      req.params.id,
      req.params.truckId
    );
    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (err) {
    next(err);
  }
}

export async function findConsolidationsHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const actor = {
      userId: req.user!.userId,
      role: req.user!.role,
      companyRole: req.user!.companyRole,
      companyId: req.user!.companyId,
    };
    const result = await consolidationService.findConsolidationOpportunitiesForShipment(
      actor,
      req.params.id,
      req.query as any
    );
    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (err) {
    next(err);
  }
}

export async function getConsolidationDetailsHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const actor = {
      userId: req.user!.userId,
      role: req.user!.role,
      companyRole: req.user!.companyRole,
      companyId: req.user!.companyId,
    };
    const result = await consolidationService.getConsolidationDetails(
      actor,
      req.params.id,
      req.params.candidateId
    );
    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (err) {
    next(err);
  }
}

export async function evaluateConsolidationHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const actor = {
      userId: req.user!.userId,
      role: req.user!.role,
      companyRole: req.user!.companyRole,
      companyId: req.user!.companyId,
    };
    const result = await consolidationService.evaluateConsolidationGroup(actor, req.body);
    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (err) {
    next(err);
  }
}

