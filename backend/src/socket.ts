import { Server as HttpServer } from 'http';
import { Server as SocketIOServer, Socket } from 'socket.io';
import { verifyToken, JwtPayload } from './utils/jwt';
import { prisma } from './config/prisma';
import { logger } from './utils/logger';

let ioInstance: SocketIOServer | null = null;

export interface AuthenticatedSocket extends Socket {
  data: {
    user: JwtPayload;
  };
}

/**
 * Checks if a given authenticated user is authorized to track a trip room.
 */
export async function checkUserTripAuthorization(
  user: JwtPayload,
  tripId: string
): Promise<boolean> {
  if (user.role === 'PLATFORM_ADMIN') {
    return true;
  }

  const trip = await prisma.trip.findUnique({
    where: { id: tripId },
    include: {
      truck: true,
      tripShipments: {
        include: { shipment: true },
      },
      bookings: true,
    },
  });

  if (!trip) {
    return false;
  }

  // 1. Driver assigned to this trip
  if (user.role === 'DRIVER') {
    return trip.driverId === user.userId;
  }

  // 2. Carrier / Fleet Manager / Company Admin
  if (trip.creatorId === user.userId) {
    return true;
  }
  if (trip.truck && trip.truck.ownerId === user.userId) {
    return true;
  }
  if (trip.companyId && user.companyId && trip.companyId === user.companyId) {
    return true;
  }
  if (trip.truck && trip.truck.companyId && user.companyId && trip.truck.companyId === user.companyId) {
    return true;
  }

  // 3. Shipper ownership: Check if user owns any shipment or booking linked to this trip
  if (trip.tripShipments && trip.tripShipments.length > 0) {
    for (const ts of trip.tripShipments) {
      if (ts.shipment) {
        if (ts.shipment.shipperId === user.userId) {
          return true;
        }
        if (ts.shipment.companyId && user.companyId && ts.shipment.companyId === user.companyId) {
          return true;
        }
      }
    }
  }

  if (trip.bookings && trip.bookings.length > 0) {
    for (const b of trip.bookings) {
      if (b.shipperId === user.userId) {
        return true;
      }
    }
  }

  return false;
}

/**
 * Initializes the Socket.IO server attached to an HTTP server.
 */
export function initSocketServer(httpServer: HttpServer): SocketIOServer {
  const io = new SocketIOServer(httpServer, {
    cors: {
      origin: '*',
      methods: ['GET', 'POST'],
      credentials: true,
    },
    transports: ['websocket', 'polling'],
  });

  // Authentication Middleware
  io.use((socket, next) => {
    try {
      const authHeader =
        socket.handshake.auth?.token ||
        (socket.handshake.headers?.authorization &&
          socket.handshake.headers.authorization.replace(/^Bearer\s+/i, ''));

      if (!authHeader) {
        return next(new Error('Authentication error: Missing token'));
      }

      const payload = verifyToken(authHeader);
      socket.data.user = payload;
      next();
    } catch (err: any) {
      next(new Error('Authentication error: Invalid or expired token'));
    }
  });

  io.on('connection', (socket: Socket) => {
    const user = socket.data.user as JwtPayload;
    logger.info(`Socket connected: ${socket.id} (user: ${user?.userId}, role: ${user?.role})`);

    // Join personal user room
    if (user?.userId) {
      socket.join(`user:${user.userId}`);
    }

    // Join trip room with server-side authorization check
    socket.on('join_trip', async (data: { tripId: string }, callback?: (res: any) => void) => {
      try {
        const { tripId } = data || {};
        if (!tripId) {
          const errResp = { success: false, error: 'tripId is required' };
          if (callback) callback(errResp);
          socket.emit('error', errResp);
          return;
        }

        const isAuthorized = await checkUserTripAuthorization(user, tripId);
        if (!isAuthorized) {
          const errResp = { success: false, error: 'Unauthorized to join trip room' };
          if (callback) callback(errResp);
          socket.emit('error', errResp);
          return;
        }

        const roomName = `trip:${tripId}`;
        socket.join(roomName);
        logger.info(`User ${user.userId} joined socket room ${roomName}`);

        const successResp = { success: true, message: `Joined trip room ${roomName}`, tripId };
        if (callback) callback(successResp);
        socket.emit('joined_trip', successResp);
      } catch (err: any) {
        const errResp = { success: false, error: err.message || 'Failed to join trip room' };
        if (callback) callback(errResp);
        socket.emit('error', errResp);
      }
    });

    // Leave trip room
    socket.on('leave_trip', (data: { tripId: string }, callback?: (res: any) => void) => {
      const { tripId } = data || {};
      if (tripId) {
        const roomName = `trip:${tripId}`;
        socket.leave(roomName);
        logger.info(`User ${user?.userId} left socket room ${roomName}`);
        const res = { success: true, message: `Left trip room ${roomName}`, tripId };
        if (callback) callback(res);
        socket.emit('left_trip', res);
      }
    });

    socket.on('disconnect', () => {
      logger.info(`Socket disconnected: ${socket.id}`);
    });
  });

  ioInstance = io;
  return io;
}

/**
 * Returns the current Socket.IO server instance.
 */
export function getIO(): SocketIOServer | null {
  return ioInstance;
}

/**
 * Broadcasts driver location update to clients in the trip room.
 */
export function broadcastLocationUpdate(tripId: string, locationData: any) {
  if (ioInstance) {
    ioInstance.to(`trip:${tripId}`).emit('location_update', {
      tripId,
      ...locationData,
    });
  }
}

/**
 * Broadcasts trip status change to clients in the trip room.
 */
export function broadcastTripStatusChange(tripId: string, statusData: any) {
  if (ioInstance) {
    ioInstance.to(`trip:${tripId}`).emit('trip_status_change', {
      tripId,
      ...statusData,
    });
  }
}

/**
 * Broadcasts stop progress change to clients in the trip room.
 */
export function broadcastStopProgress(tripId: string, stopData: any) {
  if (ioInstance) {
    ioInstance.to(`trip:${tripId}`).emit('stop_progress', {
      tripId,
      ...stopData,
    });
  }
}
