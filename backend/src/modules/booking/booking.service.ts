import { randomUUID } from 'crypto';
import { prisma } from '../../config/prisma';
import { AppError } from '../../middlewares/error.middleware';
import {
  CreateBookingInput,
  RejectBookingInput,
  CancelBookingInput,
  ListBookingsQuery,
  BookingStatus,
} from './booking.schema';

export interface ActorContext {
  userId: string;
  role: string;
  companyRole?: string | null;
  companyId?: string | null;
}

export function generateBookingNumber(): string {
  const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const rand = randomUUID().replace(/-/g, '').slice(0, 6).toUpperCase();
  return `BK-${dateStr}-${rand}`;
}

const VALID_BOOKING_TRANSITIONS: Record<BookingStatus, BookingStatus[]> = {
  PENDING: ['ACCEPTED', 'REJECTED', 'CANCELLED'],
  ACCEPTED: ['CONFIRMED', 'CANCELLED'],
  CONFIRMED: ['CANCELLED'],
  REJECTED: [],
  CANCELLED: [],
};

export function isValidBookingTransition(current: BookingStatus, target: BookingStatus): boolean {
  if (current === target) return true;
  return VALID_BOOKING_TRANSITIONS[current]?.includes(target) ?? false;
}

// ─── Verify Carrier Authorization ────────────────────────────────────

async function verifyCarrierAccess(truck: any, actor: ActorContext): Promise<boolean> {
  if (actor.role === 'PLATFORM_ADMIN') return true;
  if (truck.ownerId && truck.ownerId === actor.userId) return true;
  if (truck.companyId) {
    if (actor.companyId === truck.companyId) return true;
    const membership = await prisma.companyMembership.findFirst({
      where: { userId: actor.userId, companyId: truck.companyId, status: 'ACTIVE' },
    });
    if (membership && ['ADMIN', 'MANAGER', 'FLEET_MANAGER', 'DISPATCHER'].includes(membership.role)) {
      return true;
    }
  }
  return false;
}

// ─── 1. Create Booking ───────────────────────────────────────────────

export async function createBooking(actor: ActorContext, input: CreateBookingInput) {
  const { shipmentId, truckId, agreedPrice, currency = 'INR', notes } = input;

  // 1. Retrieve Shipment & Validate Status
  const shipment = await prisma.shipment.findUnique({
    where: { id: shipmentId },
  });

  if (!shipment) {
    throw new AppError('Shipment not found', 404);
  }

  // Access check: Only the shipper (or authorized company member) can create a booking for the shipment
  if (actor.role !== 'PLATFORM_ADMIN') {
    if (shipment.companyId) {
      const membership = await prisma.companyMembership.findFirst({
        where: { userId: actor.userId, companyId: shipment.companyId, status: 'ACTIVE' },
      });
      if (!membership) {
        throw new AppError('You are not authorized to book for this company shipment', 403);
      }
    } else if (shipment.shipperId !== actor.userId) {
      throw new AppError('You can only create bookings for your own shipments', 403);
    }
  }

  if (shipment.status !== 'POSTED') {
    throw new AppError(
      `Shipment cannot be booked because it is in '${shipment.status}' status. Only 'POSTED' shipments can be booked.`,
      400
    );
  }

  // 2. Prevent Duplicate Active Bookings
  const existingActiveBooking = await prisma.booking.findFirst({
    where: {
      shipmentId,
      status: { in: ['PENDING', 'ACCEPTED', 'CONFIRMED'] },
    },
  });

  if (existingActiveBooking) {
    throw new AppError(
      `An active booking (${existingActiveBooking.bookingNumber}) already exists for this shipment with status '${existingActiveBooking.status}'`,
      409
    );
  }

  // 3. Retrieve Truck & Revalidate Suitability
  const truck = await prisma.truck.findUnique({
    where: { id: truckId },
  });

  if (!truck) {
    throw new AppError('Truck not found', 404);
  }

  if (!['AVAILABLE', 'ON_TRIP'].includes(truck.status)) {
    throw new AppError(
      `Truck '${truck.registrationNumber}' is not available for booking. Current status: '${truck.status}'`,
      400
    );
  }

  const shipmentWeightTonnes = shipment.weightKg / 1000;
  if (truck.availableCapacityTonnes < shipmentWeightTonnes) {
    throw new AppError(
      `Insufficient truck capacity: Shipment requires ${shipmentWeightTonnes}T, but truck only has ${truck.availableCapacityTonnes}T available`,
      400
    );
  }

  if (shipment.requiredTruckType !== 'ANY' && truck.truckType !== shipment.requiredTruckType) {
    const isReeferFallback =
      truck.truckType === 'REFRIGERATED' && ['CONTAINER', 'OPEN_BODY'].includes(shipment.requiredTruckType);
    if (!isReeferFallback) {
      throw new AppError(
        `Truck type '${truck.truckType}' does not match required type '${shipment.requiredTruckType}'`,
        400
      );
    }
  }

  if (shipment.requiresTemperatureControl && !truck.hasRefrigeration) {
    throw new AppError('Shipment requires temperature control, but selected truck lacks refrigeration equipment', 400);
  }

  if (shipment.category === 'HAZARDOUS' && !truck.hazmatCertified) {
    throw new AppError('Shipment contains hazardous cargo, but selected truck is not hazmat certified', 400);
  }

  // 4. Create the Booking in PENDING state
  const bookingNumber = generateBookingNumber();
  const booking = await prisma.booking.create({
    data: {
      bookingNumber,
      shipmentId,
      truckId,
      shipperId: shipment.shipperId,
      carrierCompanyId: truck.companyId || null,
      carrierUserId: truck.ownerId || null,
      status: 'PENDING',
      agreedPrice: agreedPrice !== undefined ? agreedPrice : shipment.estimatedPrice,
      currency,
      notes,
    },
    include: {
      shipment: {
        select: {
          id: true,
          shipmentNumber: true,
          pickupCity: true,
          deliveryCity: true,
          weightKg: true,
          category: true,
          status: true,
        },
      },
      truck: {
        select: {
          id: true,
          registrationNumber: true,
          truckType: true,
          capacityTonnes: true,
          availableCapacityTonnes: true,
          currentCity: true,
          status: true,
        },
      },
    },
  });

  return booking;
}

// ─── 2. Accept Booking (By Carrier / Fleet Manager) ───────────────────

export async function acceptBooking(actor: ActorContext, bookingId: string) {
  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: { truck: true, shipment: true },
  });

  if (!booking) {
    throw new AppError('Booking not found', 404);
  }

  // Carrier authorization check
  const isCarrier = await verifyCarrierAccess(booking.truck, actor);
  if (!isCarrier) {
    throw new AppError('You do not have permission to accept bookings for this truck', 403);
  }

  if (booking.status !== 'PENDING') {
    throw new AppError(
      `Cannot accept booking in '${booking.status}' status. Only PENDING bookings can be accepted.`,
      400
    );
  }

  const updatedBooking = await prisma.booking.update({
    where: { id: bookingId },
    data: {
      status: 'ACCEPTED',
      acceptedAt: new Date(),
    },
    include: {
      shipment: true,
      truck: true,
    },
  });

  return updatedBooking;
}

// ─── 3. Reject Booking (By Carrier / Fleet Manager) ───────────────────

export async function rejectBooking(actor: ActorContext, bookingId: string, input: RejectBookingInput) {
  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: { truck: true },
  });

  if (!booking) {
    throw new AppError('Booking not found', 404);
  }

  const isCarrier = await verifyCarrierAccess(booking.truck, actor);
  if (!isCarrier) {
    throw new AppError('You do not have permission to reject bookings for this truck', 403);
  }

  if (booking.status !== 'PENDING') {
    throw new AppError(
      `Cannot reject booking in '${booking.status}' status. Only PENDING bookings can be rejected.`,
      400
    );
  }

  const updatedBooking = await prisma.booking.update({
    where: { id: bookingId },
    data: {
      status: 'REJECTED',
      rejectedAt: new Date(),
      rejectionReason: input.rejectionReason,
    },
  });

  return updatedBooking;
}

// ─── 4. Confirm Booking (Finalizes Booking & Allocates Capacity) ──────

export async function confirmBooking(actor: ActorContext, bookingId: string) {
  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: { shipment: true, truck: true },
  });

  if (!booking) {
    throw new AppError('Booking not found', 404);
  }

  // Allowed by Shipper (who booked) or Carrier or Platform Admin
  let isAuthorized = actor.role === 'PLATFORM_ADMIN' || booking.shipperId === actor.userId;
  if (!isAuthorized && booking.shipment.companyId) {
    const membership = await prisma.companyMembership.findFirst({
      where: { userId: actor.userId, companyId: booking.shipment.companyId, status: 'ACTIVE' },
    });
    if (membership) isAuthorized = true;
  }
  if (!isAuthorized) {
    isAuthorized = await verifyCarrierAccess(booking.truck, actor);
  }

  if (!isAuthorized) {
    throw new AppError('You do not have permission to confirm this booking', 403);
  }

  if (booking.status !== 'ACCEPTED') {
    throw new AppError(
      `Cannot confirm booking in '${booking.status}' status. Only ACCEPTED bookings can be confirmed.`,
      400
    );
  }

  // Revalidate shipment status
  if (booking.shipment.status !== 'POSTED') {
    throw new AppError(
      `Shipment is in '${booking.shipment.status}' status and cannot be confirmed.`,
      400
    );
  }

  // Revalidate truck capacity
  const shipmentWeightTonnes = booking.shipment.weightKg / 1000;
  if (booking.truck.availableCapacityTonnes < shipmentWeightTonnes) {
    throw new AppError(
      `Truck capacity no longer sufficient: requires ${shipmentWeightTonnes}T, available ${booking.truck.availableCapacityTonnes}T`,
      400
    );
  }

  // 1. Update Booking status to CONFIRMED
  const updatedBooking = await prisma.booking.update({
    where: { id: bookingId },
    data: {
      status: 'CONFIRMED',
      confirmedAt: new Date(),
    },
    include: {
      shipment: true,
      truck: true,
    },
  });

  // 2. Transition Shipment to BOOKED
  await prisma.shipment.update({
    where: { id: booking.shipmentId },
    data: {
      status: 'BOOKED',
    },
  });

  // 3. Deduct truck available capacity
  const remainingCapacity = Math.max(0, Math.round((booking.truck.availableCapacityTonnes - shipmentWeightTonnes) * 100) / 100);
  await prisma.truck.update({
    where: { id: booking.truckId },
    data: {
      availableCapacityTonnes: remainingCapacity,
    },
  });

  return updatedBooking;
}

// ─── 5. Cancel Booking ───────────────────────────────────────────────

export async function cancelBooking(actor: ActorContext, bookingId: string, input: CancelBookingInput) {
  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: { shipment: true, truck: true, trip: true },
  });

  if (!booking) {
    throw new AppError('Booking not found', 404);
  }

  // Check authorization (Shipper or Carrier or Platform Admin)
  let isAuthorized = actor.role === 'PLATFORM_ADMIN' || booking.shipperId === actor.userId;
  if (!isAuthorized && booking.shipment.companyId) {
    const membership = await prisma.companyMembership.findFirst({
      where: { userId: actor.userId, companyId: booking.shipment.companyId, status: 'ACTIVE' },
    });
    if (membership) isAuthorized = true;
  }
  if (!isAuthorized) {
    isAuthorized = await verifyCarrierAccess(booking.truck, actor);
  }

  if (!isAuthorized) {
    throw new AppError('You do not have permission to cancel this booking', 403);
  }

  if (!isValidBookingTransition(booking.status, 'CANCELLED')) {
    throw new AppError(
      `Cannot cancel booking in terminal '${booking.status}' status`,
      400
    );
  }

  // If already linked to a trip that has STARTED or COMPLETED, cannot cancel
  if (booking.trip && ['STARTED', 'COMPLETED'].includes(booking.trip.status)) {
    throw new AppError(
      `Cannot cancel booking because the associated trip is already '${booking.trip.status}'`,
      400
    );
  }

  // If booking was CONFIRMED, revert shipment status and restore capacity
  if (booking.status === 'CONFIRMED') {
    await prisma.shipment.update({
      where: { id: booking.shipmentId },
      data: {
        status: 'POSTED',
      },
    });

    const shipmentWeightTonnes = booking.shipment.weightKg / 1000;
    const restoredCapacity = Math.min(
      booking.truck.capacityTonnes,
      Math.round((booking.truck.availableCapacityTonnes + shipmentWeightTonnes) * 100) / 100
    );

    await prisma.truck.update({
      where: { id: booking.truckId },
      data: {
        availableCapacityTonnes: restoredCapacity,
      },
    });
  }

  const updatedBooking = await prisma.booking.update({
    where: { id: bookingId },
    data: {
      status: 'CANCELLED',
      cancelledAt: new Date(),
      cancelledById: actor.userId,
      cancellationReason: input.cancellationReason,
    },
  });

  return updatedBooking;
}

// ─── 6. View Booking Details ─────────────────────────────────────────

export async function getBookingById(actor: ActorContext, bookingId: string) {
  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: {
      shipment: true,
      truck: true,
      trip: true,
    },
  });

  if (!booking) {
    throw new AppError('Booking not found', 404);
  }

  // Access check: Shipper, Carrier, or Platform Admin
  let isAuthorized = actor.role === 'PLATFORM_ADMIN' || booking.shipperId === actor.userId;
  if (!isAuthorized && booking.shipment.companyId) {
    const membership = await prisma.companyMembership.findFirst({
      where: { userId: actor.userId, companyId: booking.shipment.companyId, status: 'ACTIVE' },
    });
    if (membership) isAuthorized = true;
  }
  if (!isAuthorized) {
    isAuthorized = await verifyCarrierAccess(booking.truck, actor);
  }

  if (!isAuthorized) {
    throw new AppError('You do not have permission to view this booking', 403);
  }

  return booking;
}

// ─── 7. List Bookings ────────────────────────────────────────────────

export async function listBookings(actor: ActorContext, query: ListBookingsQuery) {
  const { status, shipmentId, truckId, page = 1, limit = 20 } = query;
  const skip = (page - 1) * limit;

  const where: any = {};
  if (status) where.status = status;
  if (shipmentId) where.shipmentId = shipmentId;
  if (truckId) where.truckId = truckId;

  // Scope listing according to actor role
  if (actor.role !== 'PLATFORM_ADMIN') {
    if (actor.role === 'SHIPPER') {
      where.shipperId = actor.userId;
    } else if (actor.role === 'FLEET_MANAGER') {
      // Find fleet trucks
      const fleetTrucks = await prisma.truck.findMany({
        where: {
          OR: [
            { ownerId: actor.userId },
            ...(actor.companyId ? [{ companyId: actor.companyId }] : []),
          ],
        },
        select: { id: true },
      });
      const truckIds = fleetTrucks.map((t) => t.id);
      where.truckId = { in: truckIds };
    } else if (actor.role === 'COMPANY_ADMIN') {
      where.OR = [
        { shipperId: actor.userId },
        ...(actor.companyId ? [{ carrierCompanyId: actor.companyId }] : []),
      ];
    } else if (actor.role === 'DRIVER') {
      // Drivers cannot list general bookings
      throw new AppError('Drivers are not permitted to list bookings', 403);
    }
  }

  const [total, bookings] = await Promise.all([
    prisma.booking.count({ where }),
    prisma.booking.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        shipment: {
          select: {
            id: true,
            shipmentNumber: true,
            pickupCity: true,
            deliveryCity: true,
            weightKg: true,
            status: true,
          },
        },
        truck: {
          select: {
            id: true,
            registrationNumber: true,
            truckType: true,
            capacityTonnes: true,
            status: true,
          },
        },
      },
    }),
  ]);

  return {
    bookings,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
}
