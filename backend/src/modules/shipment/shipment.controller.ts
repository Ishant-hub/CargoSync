import { Request, Response, NextFunction } from 'express';
import * as shipmentService from './shipment.service';

export async function createShipmentHandler(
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
    const shipment = await shipmentService.createShipment(actor, req.body);
    res.status(201).json({
      success: true,
      message: 'Shipment created successfully',
      data: shipment,
    });
  } catch (err) {
    next(err);
  }
}

export async function getShipmentHandler(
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
    const shipment = await shipmentService.getShipmentById(actor, req.params.id);
    res.status(200).json({
      success: true,
      data: shipment,
    });
  } catch (err) {
    next(err);
  }
}

export async function listShipmentsHandler(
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
    const result = await shipmentService.listShipments(actor, req.query as any);
    res.status(200).json({
      success: true,
      data: result.items,
      pagination: result.pagination,
    });
  } catch (err) {
    next(err);
  }
}

export async function updateShipmentHandler(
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
    const updated = await shipmentService.updateShipment(actor, req.params.id, req.body);
    res.status(200).json({
      success: true,
      message: 'Shipment updated successfully',
      data: updated,
    });
  } catch (err) {
    next(err);
  }
}

export async function cancelShipmentHandler(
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
    const reason = req.body?.reason;
    const cancelled = await shipmentService.cancelShipment(actor, req.params.id, reason);
    res.status(200).json({
      success: true,
      message: 'Shipment cancelled successfully',
      data: cancelled,
    });
  } catch (err) {
    next(err);
  }
}

export async function publishShipmentHandler(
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
    const published = await shipmentService.transitionStatus(actor, req.params.id, 'POSTED');
    res.status(200).json({
      success: true,
      message: 'Shipment published successfully',
      data: published,
    });
  } catch (err) {
    next(err);
  }
}

export async function transitionStatusHandler(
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
    const { status, reason } = req.body;
    const transitioned = await shipmentService.transitionStatus(actor, req.params.id, status, reason);
    res.status(200).json({
      success: true,
      message: `Shipment status updated to ${status}`,
      data: transitioned,
    });
  } catch (err) {
    next(err);
  }
}

