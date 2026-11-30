import { Request, Response, NextFunction } from 'express';
import * as truckService from './truck.service';

export async function createTruckHandler(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const actor = {
      userId: req.user!.userId,
      role: req.user!.role,
      companyRole: req.user!.companyRole,
      companyId: req.user!.companyId,
    };
    const truck = await truckService.createTruck(actor, req.body);
    res.status(201).json({
      success: true,
      message: 'Truck registered successfully',
      data: truck,
    });
  } catch (err) {
    next(err);
  }
}

export async function getTruckHandler(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const actor = {
      userId: req.user!.userId,
      role: req.user!.role,
      companyRole: req.user!.companyRole,
      companyId: req.user!.companyId,
    };
    const truck = await truckService.getTruckById(actor, req.params.id);
    res.status(200).json({
      success: true,
      data: truck,
    });
  } catch (err) {
    next(err);
  }
}

export async function listTrucksHandler(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const actor = {
      userId: req.user!.userId,
      role: req.user!.role,
      companyRole: req.user!.companyRole,
      companyId: req.user!.companyId,
    };
    const result = await truckService.listTrucks(actor, req.query as any);
    res.status(200).json({
      success: true,
      data: result.items,
      pagination: result.pagination,
    });
  } catch (err) {
    next(err);
  }
}

export async function updateTruckHandler(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const actor = {
      userId: req.user!.userId,
      role: req.user!.role,
      companyRole: req.user!.companyRole,
      companyId: req.user!.companyId,
    };
    const updated = await truckService.updateTruck(actor, req.params.id, req.body);
    res.status(200).json({
      success: true,
      message: 'Truck updated successfully',
      data: updated,
    });
  } catch (err) {
    next(err);
  }
}

