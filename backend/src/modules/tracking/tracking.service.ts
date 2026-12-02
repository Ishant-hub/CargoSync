import { prisma } from '../../config/prisma';
import { env } from '../../config/env';
import { AppError } from '../../middlewares/error.middleware';
import { CreateLocationUpdateInput, UpdateStopProgressInput } from './tracking.schema';
import { broadcastLocationUpdate, broadcastStopProgress } from '../../socket';
import { calculateHaversineDistanceKm } from '../../utils/distance';

export interface ActorContext {
  userId: string;
  role: string;
  companyRole?: string | null;
  companyId?: string | null;
}

// In-memory rate limiting map for location updates: tripId -> lastUpdateEpochMs
const lastLocationUpdateEpochByTrip = new Map<string, number>();

/**
 * Resets the in-memory rate limiting state (useful for tests)
 */
export function resetLocationRateLimits() {
  lastLocationUpdateEpochByTrip.clear();
}

/**
 * 1. Submit Driver Location Update
 */
export async function submitLocationUpdate(
  actor: ActorContext,
  tripId: string,
  input: CreateLocationUpdateInput
) {
  const trip = await prisma.trip.findUnique({
    where: { id: tripId },
    include: { truck: true },
  });

  if (!trip) {
    throw new AppError('Trip not found', 404);
  }

  // 1. Inactive trip rejection: Only active trips (ASSIGNED or STARTED) can receive location updates
  if (trip.status === 'COMPLETED' || trip.status === 'CANCELLED') {
    throw new AppError(
      `Cannot submit location updates for trip with status '${trip.status}'`,
      400
    );
  }
  if (trip.status === 'PLANNED') {
    throw new AppError(
      "Cannot submit location updates for 'PLANNED' trips. The trip must be ASSIGNED or STARTED.",
      400
    );
  }

  // 2. Driver ownership check: Only the authenticated assigned driver (or platform admin) can submit
  if (trip.driverId !== actor.userId && actor.role !== 'PLATFORM_ADMIN') {
    throw new AppError(
      'Only the assigned driver can submit location updates for this trip',
      403
    );
  }

  // 3. Stale location update rejection
  const updateTimestamp = input.timestamp ? new Date(input.timestamp) : new Date();
  if (trip.lastLocationAt) {
    const lastTime = new Date(trip.lastLocationAt).getTime();
    if (updateTimestamp.getTime() <= lastTime) {
      throw new AppError(
        'Stale location update: timestamp is older than or equal to last recorded location',
        400
      );
    }
  }

  // 4. Rate limiting: avoid excessive update frequency using configurable interval
  const minIntervalMs = env.LOCATION_UPDATE_MIN_INTERVAL_MS;
  const now = Date.now();
  const lastUpdateMs = lastLocationUpdateEpochByTrip.get(tripId);
  if (lastUpdateMs && now - lastUpdateMs < minIntervalMs) {
    throw new AppError(
      `Location update rate limit exceeded: minimum interval is ${minIntervalMs}ms`,
      429
    );
  }
  lastLocationUpdateEpochByTrip.set(tripId, now);

  // 5. Persist Location History (bounded by LOCATION_HISTORY_MAX_POINTS)
  const locationRecord = await prisma.tripLocation.create({
    data: {
      tripId,
      latitude: input.latitude,
      longitude: input.longitude,
      heading: input.heading !== undefined ? input.heading : null,
      speed: input.speed !== undefined ? input.speed : null,
      accuracy: input.accuracy !== undefined ? input.accuracy : null,
      timestamp: updateTimestamp,
    },
  });

  // Prune older location history beyond configured retention limit
  const maxPoints = env.LOCATION_HISTORY_MAX_POINTS;
  if (maxPoints > 0) {
    const staleLocations = await prisma.tripLocation.findMany({
      where: { tripId },
      orderBy: { timestamp: 'desc' },
      skip: maxPoints,
      take: 100,
    });
    if (staleLocations.length > 0) {
      await prisma.tripLocation.deleteMany({
        where: {
          tripId,
          id: { in: staleLocations.map((l) => l.id) },
        },
      });
    }
  }

  // 6. Update current trip location
  await prisma.trip.update({
    where: { id: tripId },
    data: {
      currentLat: input.latitude,
      currentLng: input.longitude,
      currentHeading: input.heading !== undefined ? input.heading : null,
      currentSpeed: input.speed !== undefined ? input.speed : null,
      currentAccuracy: input.accuracy !== undefined ? input.accuracy : null,
      lastLocationAt: updateTimestamp,
    },
  });

  // 7. Update current truck position
  if (trip.truckId) {
    await prisma.truck.update({
      where: { id: trip.truckId },
      data: {
        currentLat: input.latitude,
        currentLng: input.longitude,
      },
    });
  }

  // 8. Broadcast via Socket.IO
  broadcastLocationUpdate(tripId, {
    id: locationRecord.id,
    latitude: input.latitude,
    longitude: input.longitude,
    heading: input.heading,
    speed: input.speed,
    accuracy: input.accuracy,
    timestamp: updateTimestamp.toISOString(),
  });

  return locationRecord;
}

/**
 * 2. Get Live Trip Tracking Details with Strict Ownership Checks
 */
export async function getTripTracking(actor: ActorContext, tripId: string) {
  const trip = await prisma.trip.findUnique({
    where: { id: tripId },
    include: {
      truck: true,
      driver: {
        select: {
          id: true,
          name: true,
          rating: true,
          phone: true,
        },
      },
      stops: {
        orderBy: { stopNumber: 'asc' },
      },
      tripShipments: {
        include: {
          shipment: true,
        },
      },
      bookings: true,
    },
  });

  if (!trip) {
    throw new AppError('Trip not found', 404);
  }

  // Authorization Check
  let isAuthorized = false;

  if (actor.role === 'PLATFORM_ADMIN') {
    isAuthorized = true;
  } else if (actor.role === 'DRIVER') {
    // Drivers can only track trips assigned to them
    isAuthorized = trip.driverId === actor.userId;
  } else if (
    trip.creatorId === actor.userId ||
    (trip.truck && trip.truck.ownerId === actor.userId) ||
    (trip.companyId && actor.companyId && trip.companyId === actor.companyId) ||
    (trip.truck && trip.truck.companyId && actor.companyId && trip.truck.companyId === actor.companyId)
  ) {
    isAuthorized = true;
  } else {
    // Check if shipper owns a shipment on this trip
    if (trip.tripShipments && trip.tripShipments.length > 0) {
      for (const ts of trip.tripShipments) {
        if (ts.shipment) {
          if (ts.shipment.shipperId === actor.userId) {
            isAuthorized = true;
            break;
          }
          if (ts.shipment.companyId && actor.companyId && ts.shipment.companyId === actor.companyId) {
            isAuthorized = true;
            break;
          }
        }
      }
    }
    if (!isAuthorized && trip.bookings && trip.bookings.length > 0) {
      for (const b of trip.bookings) {
        if (b.shipperId === actor.userId) {
          isAuthorized = true;
          break;
        }
      }
    }
  }

  if (!isAuthorized) {
    throw new AppError('You do not have permission to track this trip', 403);
  }

  // Fetch recent breadcrumbs
  const recentLocations = await prisma.tripLocation.findMany({
    where: { tripId },
    orderBy: { timestamp: 'desc' },
    take: 20,
  });

  // Stops and Progress
  const totalStops = trip.stops.length;
  const completedStops = trip.stops.filter((s) => s.status === 'COMPLETED' || s.status === 'SKIPPED').length;
  const nextStop = trip.stops.find((s) => s.status !== 'COMPLETED' && s.status !== 'SKIPPED') || null;

  // Estimated Arrival calculation
  let remainingDistanceKm: number | null = null;
  let estimatedArrival: string | null = null;

  const hasValidPosition =
    typeof trip.currentLat === 'number' &&
    !isNaN(trip.currentLat) &&
    typeof trip.currentLng === 'number' &&
    !isNaN(trip.currentLng);

  if (hasValidPosition && nextStop) {
    // Distance from current position to next stop
    remainingDistanceKm = calculateHaversineDistanceKm(
      trip.currentLat!,
      trip.currentLng!,
      nextStop.latitude,
      nextStop.longitude
    );

    // Add distances between remaining stops
    let prevLat = nextStop.latitude;
    let prevLng = nextStop.longitude;
    const remainingStops = trip.stops.filter((s) => s.stopNumber > nextStop.stopNumber);
    for (const st of remainingStops) {
      remainingDistanceKm += calculateHaversineDistanceKm(prevLat, prevLng, st.latitude, st.longitude);
      prevLat = st.latitude;
      prevLng = st.longitude;
    }
    remainingDistanceKm = Math.round(remainingDistanceKm * 100) / 100;

    // Estimate travel time: assume average speed of 50 km/h or reported currentSpeed (min 20 km/h)
    const effectiveSpeed = Math.max(20, trip.currentSpeed || 50);
    const estimatedHours = remainingDistanceKm / effectiveSpeed;
    const arrivalDate = new Date(Date.now() + estimatedHours * 3600 * 1000);
    estimatedArrival = !isNaN(arrivalDate.getTime()) ? arrivalDate.toISOString() : null;
  } else if (trip.plannedArrival && trip.plannedArrival instanceof Date && !isNaN(trip.plannedArrival.getTime())) {
    estimatedArrival = trip.plannedArrival.toISOString();
  }

  // Privacy Sanitization: Mask driver phone if caller is a shipper
  let driverInfo = null;
  if (trip.driver) {
    if (actor.role === 'SHIPPER') {
      driverInfo = {
        id: trip.driver.id,
        name: trip.driver.name,
        rating: trip.driver.rating,
      };
    } else {
      driverInfo = trip.driver;
    }
  }

  return {
    tripId: trip.id,
    tripNumber: trip.tripNumber,
    status: trip.status,
    currentLocation: hasValidPosition
      ? {
          latitude: trip.currentLat,
          longitude: trip.currentLng,
          heading: trip.currentHeading,
          speed: trip.currentSpeed,
          accuracy: trip.currentAccuracy,
          recordedAt: trip.lastLocationAt,
        }
      : null,
    truck: trip.truck
      ? {
          id: trip.truck.id,
          registrationNumber: trip.truck.registrationNumber,
          truckType: trip.truck.truckType,
          capacityTonnes: trip.truck.capacityTonnes,
        }
      : null,
    driver: driverInfo,
    progress: {
      totalStops,
      completedStops,
      isCompleted: completedStops === totalStops && totalStops > 0,
      nextStop: nextStop
        ? {
            id: nextStop.id,
            stopNumber: nextStop.stopNumber,
            stopType: nextStop.stopType,
            city: nextStop.city,
            address: nextStop.address,
            status: nextStop.status,
          }
        : null,
    },
    stops: trip.stops.map((s) => ({
      id: s.id,
      stopNumber: s.stopNumber,
      stopType: s.stopType,
      city: s.city,
      address: s.address,
      latitude: s.latitude,
      longitude: s.longitude,
      status: s.status,
      plannedTime: s.plannedTime,
      actualTime: s.actualTime,
      shipmentId: s.shipmentId,
    })),
    remainingDistanceKm,
    estimatedArrival,
    recentLocations: recentLocations.map((loc) => ({
      id: loc.id,
      latitude: loc.latitude,
      longitude: loc.longitude,
      heading: loc.heading,
      speed: loc.speed,
      accuracy: loc.accuracy,
      timestamp: loc.timestamp,
    })),
  };
}

/**
 * 3. Update Stop Progress with Strict Sequence Validation
 */
export async function updateStopProgress(
  actor: ActorContext,
  tripId: string,
  stopId: string,
  input: UpdateStopProgressInput
) {
  const trip = await prisma.trip.findUnique({
    where: { id: tripId },
    include: {
      truck: true,
      stops: {
        orderBy: { stopNumber: 'asc' },
      },
    },
  });

  if (!trip) {
    throw new AppError('Trip not found', 404);
  }

  // Permission check
  const isDriver = trip.driverId === actor.userId;
  const isCarrier =
    trip.creatorId === actor.userId ||
    (trip.truck && trip.truck.ownerId === actor.userId) ||
    (trip.companyId && actor.companyId && trip.companyId === actor.companyId) ||
    (trip.truck && trip.truck.companyId && actor.companyId && trip.truck.companyId === actor.companyId);
  const isPlatformAdmin = actor.role === 'PLATFORM_ADMIN';

  if (!isDriver && !isCarrier && !isPlatformAdmin) {
    throw new AppError('You do not have permission to update stops on this trip', 403);
  }

  const currentStop = trip.stops.find((s) => s.id === stopId);
  if (!currentStop) {
    throw new AppError('Trip stop not found', 404);
  }

  if (trip.status === 'COMPLETED' || trip.status === 'CANCELLED') {
    throw new AppError(`Cannot update stops for a trip in '${trip.status}' status`, 400);
  }

  // Sequential Validation: all stops before this one (stopNumber < currentStop.stopNumber)
  // must be COMPLETED or SKIPPED
  if (input.status === 'ARRIVED' || input.status === 'COMPLETED') {
    const precedingStops = trip.stops.filter((s) => s.stopNumber < currentStop.stopNumber);
    const incompletePreceding = precedingStops.find(
      (s) => s.status !== 'COMPLETED' && s.status !== 'SKIPPED'
    );

    if (incompletePreceding) {
      throw new AppError(
        `Cannot update stop ${currentStop.stopNumber} to '${input.status}': Preceding stop ${incompletePreceding.stopNumber} (${incompletePreceding.city}) is still in '${incompletePreceding.status}' status. Stops must be completed in order.`,
        400
      );
    }
  }

  // Valid status transitions: PENDING -> ARRIVED -> COMPLETED (or PENDING/ARRIVED -> SKIPPED)
  if ((currentStop.status === 'COMPLETED' || currentStop.status === 'SKIPPED') && input.status !== currentStop.status) {
    throw new AppError(`Cannot change status of a '${currentStop.status}' stop`, 400);
  }
  if (currentStop.status === 'ARRIVED' && input.status === 'PENDING') {
    throw new AppError("Cannot revert an 'ARRIVED' stop back to 'PENDING'", 400);
  }

  const updateData: any = {
    status: input.status,
    notes: input.notes !== undefined ? input.notes : currentStop.notes,
  };

  if (input.status === 'ARRIVED' || input.status === 'COMPLETED') {
    updateData.actualTime = new Date();
  }

  const updatedStop = await prisma.tripStop.update({
    where: { id: stopId },
    data: updateData,
  });

  // Broadcast stop progress
  broadcastStopProgress(tripId, {
    stopId,
    stopNumber: currentStop.stopNumber,
    status: input.status,
    actualTime: updateData.actualTime ? updateData.actualTime.toISOString() : null,
  });

  return updatedStop;
}
