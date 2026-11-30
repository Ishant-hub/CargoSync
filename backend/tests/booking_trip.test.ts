import { describe, it, expect, beforeEach, vi } from 'vitest';
import request from 'supertest';
import { mockPrisma } from './helpers/mockPrisma';
import { signToken } from '../src/utils/jwt';

vi.mock('../src/config/prisma', () => ({
  prisma: mockPrisma,
}));

import { createApp } from '../src/app';

describe('CargoSync Phase 8: Booking & Trip Management Suite', () => {
  let app: ReturnType<typeof createApp>;

  // Test User Accounts & Tokens
  const shipper1 = {
    userId: '10000000-0000-4000-a000-000000000001',
    email: 'rohan.shipper@example.com',
    role: 'SHIPPER',
    accountType: 'INDIVIDUAL',
  };
  const tokenShipper1 = signToken(shipper1 as any);

  const shipper2 = {
    userId: '10000000-0000-4000-a000-000000000002',
    email: 'anita.shipper@example.com',
    role: 'SHIPPER',
    accountType: 'INDIVIDUAL',
  };
  const tokenShipper2 = signToken(shipper2 as any);

  const fleetManager = {
    userId: '20000000-0000-4000-a000-000000000001',
    email: 'fleet@cargosync.in',
    role: 'FLEET_MANAGER',
    accountType: 'COMPANY',
    companyId: 'c0000000-0000-4000-a000-000000000001',
    companyRole: 'FLEET_MANAGER',
  };
  const tokenFleetManager = signToken(fleetManager as any);

  const driver1 = {
    userId: '30000000-0000-4000-a000-000000000001',
    email: 'rajesh.driver@cargosync.in',
    role: 'DRIVER',
    accountType: 'INDIVIDUAL',
    companyId: 'c0000000-0000-4000-a000-000000000001',
  };
  const tokenDriver1 = signToken(driver1 as any);

  const driver2 = {
    userId: '30000000-0000-4000-a000-000000000002',
    email: 'vikram.driver@cargosync.in',
    role: 'DRIVER',
    accountType: 'INDIVIDUAL',
    companyId: 'c0000000-0000-4000-a000-000000000001',
  };
  const tokenDriver2 = signToken(driver2 as any);

  const platformAdmin = {
    userId: '40000000-0000-4000-a000-000000000001',
    email: 'super@cargosync.in',
    role: 'PLATFORM_ADMIN',
  };
  const tokenPlatformAdmin = signToken(platformAdmin as any);

  // Common Test Payloads
  let testTruckId: string;
  let postedShipmentId1: string;
  let postedShipmentId2: string;

  beforeEach(async () => {
    app = createApp();
    // Reset mock collections
    mockPrisma.users.length = 0;
    mockPrisma.companies.length = 0;
    mockPrisma.memberships.length = 0;
    mockPrisma.invitations.length = 0;
    mockPrisma.verificationDocs.length = 0;
    mockPrisma.auditLogs.length = 0;
    mockPrisma.shipments.length = 0;
    mockPrisma.trucks.length = 0;
    mockPrisma.bookings.length = 0;
    mockPrisma.trips.length = 0;
    mockPrisma.tripShipments.length = 0;
    mockPrisma.tripStops.length = 0;
    mockPrisma.tripLocations.length = 0;

    // Seed mock users
    mockPrisma.users.push(
      {
        id: shipper1.userId,
        name: 'Rohan Shipper',
        email: shipper1.email,
        phone: '+919876543210',
        passwordHash: 'hash',
        role: 'SHIPPER',
        accountType: 'INDIVIDUAL',
        verificationStatus: 'VERIFIED',
        rating: 5.0,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: shipper2.userId,
        name: 'Anita Shipper',
        email: shipper2.email,
        phone: '+919876543222',
        passwordHash: 'hash',
        role: 'SHIPPER',
        accountType: 'INDIVIDUAL',
        verificationStatus: 'VERIFIED',
        rating: 4.8,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: fleetManager.userId,
        name: 'Suresh Fleet Manager',
        email: fleetManager.email,
        phone: '+919876543233',
        passwordHash: 'hash',
        role: 'FLEET_MANAGER',
        accountType: 'COMPANY',
        verificationStatus: 'VERIFIED',
        rating: 4.9,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: driver1.userId,
        name: 'Rajesh Kumar Driver',
        email: driver1.email,
        phone: '+919876543244',
        passwordHash: 'hash',
        role: 'DRIVER',
        accountType: 'INDIVIDUAL',
        verificationStatus: 'VERIFIED',
        rating: 4.9,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: driver2.userId,
        name: 'Vikram Singh Driver',
        email: driver2.email,
        phone: '+919876543255',
        passwordHash: 'hash',
        role: 'DRIVER',
        accountType: 'INDIVIDUAL',
        verificationStatus: 'VERIFIED',
        rating: 4.7,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: platformAdmin.userId,
        name: 'Admin User',
        email: platformAdmin.email,
        phone: '+919876543299',
        passwordHash: 'hash',
        role: 'PLATFORM_ADMIN',
        accountType: 'INDIVIDUAL',
        verificationStatus: 'VERIFIED',
        rating: 5.0,
        createdAt: new Date(),
        updatedAt: new Date(),
      }
    );

    // Seed Fleet Company
    mockPrisma.companies.push({
      id: 'c0000000-0000-4000-a000-000000000001',
      legalName: 'Apex Logistics Pvt Ltd',
      businessType: 'FLEET_OPERATOR',
      gstin: '07AAAAA0000A1Z5',
      registeredAddress: 'Okhla Industrial Area, New Delhi',
      adminId: fleetManager.userId,
      verificationStatus: 'VERIFIED',
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    // Seed Company Memberships
    mockPrisma.memberships.push(
      {
        id: 'mem-uuid-1',
        userId: fleetManager.userId,
        companyId: 'c0000000-0000-4000-a000-000000000001',
        role: 'FLEET_MANAGER',
        status: 'ACTIVE',
        joinedAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: 'mem-uuid-2',
        userId: driver1.userId,
        companyId: 'c0000000-0000-4000-a000-000000000001',
        role: 'DRIVER',
        status: 'ACTIVE',
        joinedAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: 'mem-uuid-3',
        userId: driver2.userId,
        companyId: 'c0000000-0000-4000-a000-000000000001',
        role: 'DRIVER',
        status: 'ACTIVE',
        joinedAt: new Date(),
        updatedAt: new Date(),
      }
    );

    // Seed Fleet Truck (10T capacity, 10T available, Delhi base)
    const truckRes = await request(app)
      .post('/api/v1/trucks')
      .set('Authorization', `Bearer ${tokenFleetManager}`)
      .send({
        registrationNumber: 'DL01AA9999',
        truckType: 'CONTAINER',
        capacityTonnes: 10,
        availableCapacityTonnes: 10,
        currentCity: 'Delhi',
        currentLat: 28.6139,
        currentLng: 77.2090,
        status: 'AVAILABLE',
        availableFrom: '2026-12-05T06:00:00.000Z',
        hasGpsTracking: true,
        companyId: 'c0000000-0000-4000-a000-000000000001',
      });
    testTruckId = truckRes.body.data.id;

    // Seed Shipment 1 (Delhi -> Jaipur, 4 Tonnes, POSTED)
    const shp1Res = await request(app)
      .post('/api/v1/shipments')
      .set('Authorization', `Bearer ${tokenShipper1}`)
      .send({
        title: 'Auto Parts Consignment A',
        goodsDescription: 'Automotive gears and accessories',
        category: 'GENERAL_CARGO',
        pickupAddress: 'Okhla Phase III',
        pickupCity: 'Delhi',
        pickupLat: 28.6139,
        pickupLng: 77.2090,
        pickupContactName: 'Rohan Sharma',
        pickupContactPhone: '+919876543210',
        pickupWindowStart: '2026-12-05T08:00:00.000Z',
        pickupWindowEnd: '2026-12-05T14:00:00.000Z',
        deliveryAddress: 'Sitapura Industrial Area',
        deliveryCity: 'Jaipur',
        deliveryLat: 26.9124,
        deliveryLng: 75.7873,
        deliveryContactName: 'Rajendra Singh',
        deliveryContactPhone: '+919876543211',
        deliveryWindowStart: '2026-12-06T10:00:00.000Z',
        deliveryWindowEnd: '2026-12-06T18:00:00.000Z',
        weightKg: 4000,
        requiredTruckType: 'CONTAINER',
        estimatedPrice: 22000,
        currency: 'INR',
        status: 'POSTED',
      });
    postedShipmentId1 = shp1Res.body.data.id;

    // Seed Shipment 2 (Gurugram -> Jaipur, 3 Tonnes, POSTED)
    const shp2Res = await request(app)
      .post('/api/v1/shipments')
      .set('Authorization', `Bearer ${tokenShipper1}`)
      .send({
        title: 'Electronics Consignment B',
        goodsDescription: 'Consumer electronics',
        category: 'ELECTRONICS',
        pickupAddress: 'Sector 18, Udyog Vihar',
        pickupCity: 'Gurugram',
        pickupLat: 28.4595,
        pickupLng: 77.0266,
        pickupContactName: 'Rohan Sharma',
        pickupContactPhone: '+919876543210',
        pickupWindowStart: '2026-12-05T09:00:00.000Z',
        pickupWindowEnd: '2026-12-05T15:00:00.000Z',
        deliveryAddress: 'Mansarovar Industrial Area',
        deliveryCity: 'Jaipur',
        deliveryLat: 26.8850,
        deliveryLng: 75.7600,
        deliveryContactName: 'Mahesh Kumar',
        deliveryContactPhone: '+919876543212',
        deliveryWindowStart: '2026-12-06T12:00:00.000Z',
        deliveryWindowEnd: '2026-12-06T19:00:00.000Z',
        weightKg: 3000,
        requiredTruckType: 'CONTAINER',
        estimatedPrice: 16000,
        currency: 'INR',
        status: 'POSTED',
      });
    postedShipmentId2 = shp2Res.body.data.id;
  });

  // ───────────────────────────────────────────────────────────────────
  // 1. Stage 1 — Booking Management & Lifecycle
  // ───────────────────────────────────────────────────────────────────

  describe('1. Booking Management & Lifecycle', () => {
    it('creates a new booking in PENDING status from an eligible POSTED shipment and matching truck', async () => {
      const res = await request(app)
        .post('/api/v1/bookings')
        .set('Authorization', `Bearer ${tokenShipper1}`)
        .send({
          shipmentId: postedShipmentId1,
          truckId: testTruckId,
          agreedPrice: 21500,
          currency: 'INR',
          notes: 'Deliver before 5 PM',
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.id).toBeDefined();
      expect(res.body.data.bookingNumber).toMatch(/^BK-\d{8}-[A-Z0-9]{6}$/);
      expect(res.body.data.status).toBe('PENDING');
      expect(res.body.data.agreedPrice).toBe(21500);
      expect(res.body.data.shipmentId).toBe(postedShipmentId1);
      expect(res.body.data.truckId).toBe(testTruckId);
    });

    it('rejects booking for non-POSTED shipments (DRAFT status returns 400)', async () => {
      // Create DRAFT shipment
      const draftRes = await request(app)
        .post('/api/v1/shipments')
        .set('Authorization', `Bearer ${tokenShipper1}`)
        .send({
          title: 'Draft Consignment',
          goodsDescription: 'Pending goods awaiting dispatch',
          category: 'GENERAL_CARGO',
          pickupAddress: 'Connaught Place, Delhi',
          pickupCity: 'Delhi',
          pickupLat: 28.6139,
          pickupLng: 77.2090,
          pickupContactName: 'Rohan Sharma',
          pickupContactPhone: '+919876543210',
          pickupWindowStart: '2026-12-05T08:00:00.000Z',
          pickupWindowEnd: '2026-12-05T14:00:00.000Z',
          deliveryAddress: 'Sitapura Industrial Area, Jaipur',
          deliveryCity: 'Jaipur',
          deliveryLat: 26.9124,
          deliveryLng: 75.7873,
          deliveryContactName: 'Rajendra Singh',
          deliveryContactPhone: '+919876543211',
          deliveryWindowEnd: '2026-12-06T18:00:00.000Z',
          weightKg: 2000,
          status: 'DRAFT',
        });

      const res = await request(app)
        .post('/api/v1/bookings')
        .set('Authorization', `Bearer ${tokenShipper1}`)
        .send({
          shipmentId: draftRes.body.data.id,
          truckId: testTruckId,
        });

      expect(res.status).toBe(400);
      expect(res.body.error).toContain("Only 'POSTED' shipments can be booked");
    });

    it('rejects booking if shipment weight exceeds truck available capacity', async () => {
      // Create a 12-tonne shipment (truck only has 10 tonnes available)
      const heavyShpRes = await request(app)
        .post('/api/v1/shipments')
        .set('Authorization', `Bearer ${tokenShipper1}`)
        .send({
          title: 'Heavy Steel Rods',
          goodsDescription: 'Industrial structural steel rods',
          category: 'HEAVY_MACHINERY',
          pickupAddress: 'Okhla Industrial Area, Delhi',
          pickupCity: 'Delhi',
          pickupLat: 28.6139,
          pickupLng: 77.2090,
          pickupContactName: 'Rohan Sharma',
          pickupContactPhone: '+919876543210',
          pickupWindowStart: '2026-12-05T08:00:00.000Z',
          pickupWindowEnd: '2026-12-05T14:00:00.000Z',
          deliveryAddress: 'Sitapura Industrial Area, Jaipur',
          deliveryCity: 'Jaipur',
          deliveryLat: 26.9124,
          deliveryLng: 75.7873,
          deliveryContactName: 'Rajendra Singh',
          deliveryContactPhone: '+919876543211',
          deliveryWindowEnd: '2026-12-06T18:00:00.000Z',
          weightKg: 12000, // 12 tonnes > 10 tonnes
          status: 'POSTED',
        });

      const res = await request(app)
        .post('/api/v1/bookings')
        .set('Authorization', `Bearer ${tokenShipper1}`)
        .send({
          shipmentId: heavyShpRes.body.data.id,
          truckId: testTruckId,
        });

      expect(res.status).toBe(400);
      expect(res.body.error).toContain('Insufficient truck capacity');
    });

    it('prevents duplicate active bookings on the same shipment (returns 409)', async () => {
      // First booking
      await request(app)
        .post('/api/v1/bookings')
        .set('Authorization', `Bearer ${tokenShipper1}`)
        .send({
          shipmentId: postedShipmentId1,
          truckId: testTruckId,
        });

      // Second booking on same shipment
      const res = await request(app)
        .post('/api/v1/bookings')
        .set('Authorization', `Bearer ${tokenShipper1}`)
        .send({
          shipmentId: postedShipmentId1,
          truckId: testTruckId,
        });

      expect(res.status).toBe(409);
      expect(res.body.error).toContain('An active booking');
    });

    it('blocks unauthorized shipper from creating bookings for another user shipment (returns 403)', async () => {
      const res = await request(app)
        .post('/api/v1/bookings')
        .set('Authorization', `Bearer ${tokenShipper2}`) // Shipper 2 attempting to book Shipper 1's shipment
        .send({
          shipmentId: postedShipmentId1,
          truckId: testTruckId,
        });

      expect(res.status).toBe(403);
      expect(res.body.error).toContain('You can only create bookings for your own shipments');
    });

    it('fleet manager accepts booking (PENDING -> ACCEPTED)', async () => {
      const bookRes = await request(app)
        .post('/api/v1/bookings')
        .set('Authorization', `Bearer ${tokenShipper1}`)
        .send({
          shipmentId: postedShipmentId1,
          truckId: testTruckId,
        });
      const bookingId = bookRes.body.data.id;

      const res = await request(app)
        .post(`/api/v1/bookings/${bookingId}/accept`)
        .set('Authorization', `Bearer ${tokenFleetManager}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.status).toBe('ACCEPTED');
      expect(res.body.data.acceptedAt).toBeDefined();
    });

    it('rejects unauthorized user from accepting booking (returns 403)', async () => {
      const bookRes = await request(app)
        .post('/api/v1/bookings')
        .set('Authorization', `Bearer ${tokenShipper1}`)
        .send({
          shipmentId: postedShipmentId1,
          truckId: testTruckId,
        });
      const bookingId = bookRes.body.data.id;

      const res = await request(app)
        .post(`/api/v1/bookings/${bookingId}/accept`)
        .set('Authorization', `Bearer ${tokenShipper2}`); // Non-carrier user

      expect(res.status).toBe(403);
    });

    it('fleet manager rejects booking with reason (PENDING -> REJECTED)', async () => {
      const bookRes = await request(app)
        .post('/api/v1/bookings')
        .set('Authorization', `Bearer ${tokenShipper1}`)
        .send({
          shipmentId: postedShipmentId1,
          truckId: testTruckId,
        });
      const bookingId = bookRes.body.data.id;

      const res = await request(app)
        .post(`/api/v1/bookings/${bookingId}/reject`)
        .set('Authorization', `Bearer ${tokenFleetManager}`)
        .send({
          rejectionReason: 'Truck undergoing urgent mechanical inspection',
        });

      expect(res.status).toBe(200);
      expect(res.body.data.status).toBe('REJECTED');
      expect(res.body.data.rejectionReason).toBe('Truck undergoing urgent mechanical inspection');
      expect(res.body.data.rejectedAt).toBeDefined();
    });

    it('confirms accepted booking: updates shipment to BOOKED and deducts truck capacity', async () => {
      // 1. Create booking (4 Tonnes)
      const bookRes = await request(app)
        .post('/api/v1/bookings')
        .set('Authorization', `Bearer ${tokenShipper1}`)
        .send({
          shipmentId: postedShipmentId1,
          truckId: testTruckId,
        });
      const bookingId = bookRes.body.data.id;

      // 2. Accept booking
      await request(app)
        .post(`/api/v1/bookings/${bookingId}/accept`)
        .set('Authorization', `Bearer ${tokenFleetManager}`);

      // 3. Confirm booking
      const confirmRes = await request(app)
        .post(`/api/v1/bookings/${bookingId}/confirm`)
        .set('Authorization', `Bearer ${tokenShipper1}`);

      expect(confirmRes.status).toBe(200);
      expect(confirmRes.body.data.status).toBe('CONFIRMED');
      expect(confirmRes.body.data.confirmedAt).toBeDefined();

      // Check shipment is now BOOKED
      const shpRes = await request(app)
        .get(`/api/v1/shipments/${postedShipmentId1}`)
        .set('Authorization', `Bearer ${tokenShipper1}`);
      expect(shpRes.body.data.status).toBe('BOOKED');

      // Check truck available capacity reduced: 10T - 4T = 6T
      const truckCheck = await request(app)
        .get(`/api/v1/trucks/${testTruckId}`)
        .set('Authorization', `Bearer ${tokenFleetManager}`);
      expect(truckCheck.body.data.availableCapacityTonnes).toBe(6);
    });

    it('cancels confirmed booking: restores truck capacity and reverts shipment to POSTED', async () => {
      // Create -> Accept -> Confirm
      const bookRes = await request(app)
        .post('/api/v1/bookings')
        .set('Authorization', `Bearer ${tokenShipper1}`)
        .send({ shipmentId: postedShipmentId1, truckId: testTruckId });
      const bookingId = bookRes.body.data.id;

      await request(app)
        .post(`/api/v1/bookings/${bookingId}/accept`)
        .set('Authorization', `Bearer ${tokenFleetManager}`);

      await request(app)
        .post(`/api/v1/bookings/${bookingId}/confirm`)
        .set('Authorization', `Bearer ${tokenShipper1}`);

      // Cancel booking
      const cancelRes = await request(app)
        .post(`/api/v1/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${tokenShipper1}`)
        .send({
          cancellationReason: 'Consignee warehouse closed for maintenance',
        });

      expect(cancelRes.status).toBe(200);
      expect(cancelRes.body.data.status).toBe('CANCELLED');
      expect(cancelRes.body.data.cancellationReason).toBe('Consignee warehouse closed for maintenance');

      // Shipment reverted back to POSTED
      const shpRes = await request(app)
        .get(`/api/v1/shipments/${postedShipmentId1}`)
        .set('Authorization', `Bearer ${tokenShipper1}`);
      expect(shpRes.body.data.status).toBe('POSTED');

      // Truck capacity restored back to 10T
      const truckCheck = await request(app)
        .get(`/api/v1/trucks/${testTruckId}`)
        .set('Authorization', `Bearer ${tokenFleetManager}`);
      expect(truckCheck.body.data.availableCapacityTonnes).toBe(10);
    });

    it('lists and filters bookings by status and truck', async () => {
      await request(app)
        .post('/api/v1/bookings')
        .set('Authorization', `Bearer ${tokenShipper1}`)
        .send({ shipmentId: postedShipmentId1, truckId: testTruckId });

      const res = await request(app)
        .get('/api/v1/bookings?status=PENDING')
        .set('Authorization', `Bearer ${tokenShipper1}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.length).toBeGreaterThanOrEqual(1);
      expect(res.body.data[0].status).toBe('PENDING');
    });
  });

  // ───────────────────────────────────────────────────────────────────
  // 2. Stage 2 — Trip Management & Stops Execution
  // ───────────────────────────────────────────────────────────────────

  describe('2. Trip Management & Multi-Stop Execution', () => {
    it('creates a trip from confirmed booking, generates pickup and delivery stops, and calculates distance', async () => {
      // 1. Create and confirm booking
      const bRes = await request(app)
        .post('/api/v1/bookings')
        .set('Authorization', `Bearer ${tokenShipper1}`)
        .send({ shipmentId: postedShipmentId1, truckId: testTruckId });
      const bookingId = bRes.body.data.id;

      await request(app)
        .post(`/api/v1/bookings/${bookingId}/accept`)
        .set('Authorization', `Bearer ${tokenFleetManager}`);

      await request(app)
        .post(`/api/v1/bookings/${bookingId}/confirm`)
        .set('Authorization', `Bearer ${tokenShipper1}`);

      // 2. Create Trip
      const res = await request(app)
        .post('/api/v1/trips')
        .set('Authorization', `Bearer ${tokenFleetManager}`)
        .send({
          bookingIds: [bookingId],
          plannedDeparture: '2026-12-05T08:00:00.000Z',
          plannedArrival: '2026-12-06T18:00:00.000Z',
          notes: 'Standard highway corridor run',
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.id).toBeDefined();
      expect(res.body.data.tripNumber).toMatch(/^TRP-\d{8}-[A-Z0-9]{6}$/);
      expect(res.body.data.status).toBe('PLANNED');
      expect(res.body.data.totalDistanceKm).toBeGreaterThan(200); // Delhi to Jaipur ~235-245 km

      // Check auto-generated stops: Stop 1 = Pickup (Delhi), Stop 2 = Delivery (Jaipur)
      const stops = res.body.data.stops;
      expect(stops.length).toBe(2);
      expect(stops[0].stopType).toBe('PICKUP');
      expect(stops[0].city).toBe('Delhi');
      expect(stops[0].stopNumber).toBe(1);
      expect(stops[1].stopType).toBe('DELIVERY');
      expect(stops[1].city).toBe('Jaipur');
      expect(stops[1].stopNumber).toBe(2);
    });

    it('creates a consolidated trip from two shipments with ordered multi-stop corridor', async () => {
      // Confirm Booking 1 (4T)
      const b1 = await request(app)
        .post('/api/v1/bookings')
        .set('Authorization', `Bearer ${tokenShipper1}`)
        .send({ shipmentId: postedShipmentId1, truckId: testTruckId });
      await request(app).post(`/api/v1/bookings/${b1.body.data.id}/accept`).set('Authorization', `Bearer ${tokenFleetManager}`);
      await request(app).post(`/api/v1/bookings/${b1.body.data.id}/confirm`).set('Authorization', `Bearer ${tokenShipper1}`);

      // Confirm Booking 2 (3T)
      const b2 = await request(app)
        .post('/api/v1/bookings')
        .set('Authorization', `Bearer ${tokenShipper1}`)
        .send({ shipmentId: postedShipmentId2, truckId: testTruckId });
      await request(app).post(`/api/v1/bookings/${b2.body.data.id}/accept`).set('Authorization', `Bearer ${tokenFleetManager}`);
      await request(app).post(`/api/v1/bookings/${b2.body.data.id}/confirm`).set('Authorization', `Bearer ${tokenShipper1}`);

      // Create consolidated Trip with both bookings (Total 7T <= 10T capacity)
      const res = await request(app)
        .post('/api/v1/trips')
        .set('Authorization', `Bearer ${tokenFleetManager}`)
        .send({
          bookingIds: [b1.body.data.id, b2.body.data.id],
        });

      expect(res.status).toBe(201);
      expect(res.body.data.stops.length).toBe(4); // 2 Pickups + 2 Deliveries
      expect(res.body.data.stops[0].stopType).toBe('PICKUP');
      expect(res.body.data.stops[1].stopType).toBe('PICKUP');
      expect(res.body.data.stops[2].stopType).toBe('DELIVERY');
      expect(res.body.data.stops[3].stopType).toBe('DELIVERY');
    });

    it('rejects trip creation if combined shipments exceed truck maximum capacity', async () => {
      // Seed bookings directly into mock to bypass per-booking capacity checks
      // This tests the trip service's own capacity guard (combined load vs truck MAX capacity)
      const heavyBookingId1 = 'aaaabbbb-0000-4000-a000-000000000001';
      const heavyBookingId2 = 'aaaabbbb-0000-4000-a000-000000000002';
      const heavyShipId1 = 'ccccdddd-0000-4000-a000-000000000001';
      const heavyShipId2 = 'ccccdddd-0000-4000-a000-000000000002';

      // Add two heavy shipments (6T + 7T = 13T > 10T max truck capacity) to mock store
      mockPrisma.shipments.push(
        {
          id: heavyShipId1,
          shipmentNumber: 'SH-HEAVY-001',
          shipperId: shipper1.userId,
          companyId: null,
          title: 'Heavy Load A',
          goodsDescription: 'Steel beams',
          category: 'HEAVY_MACHINERY',
          pickupAddress: 'Delhi Industrial Zone',
          pickupCity: 'Delhi',
          pickupState: null,
          pickupPincode: null,
          pickupLat: 28.6139,
          pickupLng: 77.209,
          pickupContactName: 'Contact A',
          pickupContactPhone: '+919876543210',
          pickupWindowStart: new Date('2026-12-05T08:00:00.000Z'),
          pickupWindowEnd: new Date('2026-12-05T14:00:00.000Z'),
          deliveryAddress: 'Jaipur Factory Zone',
          deliveryCity: 'Jaipur',
          deliveryState: null,
          deliveryPincode: null,
          deliveryLat: 26.9124,
          deliveryLng: 75.7873,
          deliveryContactName: 'Contact B',
          deliveryContactPhone: '+919876543211',
          deliveryWindowStart: null,
          deliveryWindowEnd: new Date('2026-12-06T18:00:00.000Z'),
          weightKg: 6000,
          quantity: null,
          volumeCbm: null,
          lengthCm: null,
          widthCm: null,
          heightCm: null,
          requiredTruckType: 'CONTAINER',
          requiredCapacityTonnes: null,
          specialInstructions: null,
          fragile: false,
          requiresTemperatureControl: false,
          temperatureMin: null,
          temperatureMax: null,
          estimatedPrice: null,
          currency: 'INR',
          status: 'BOOKED',
          createdAt: new Date(),
          updatedAt: new Date(),
        } as any,
        {
          id: heavyShipId2,
          shipmentNumber: 'SH-HEAVY-002',
          shipperId: shipper1.userId,
          companyId: null,
          title: 'Heavy Load B',
          goodsDescription: 'Industrial generator',
          category: 'HEAVY_MACHINERY',
          pickupAddress: 'Gurugram Industrial Zone',
          pickupCity: 'Gurugram',
          pickupState: null,
          pickupPincode: null,
          pickupLat: 28.4595,
          pickupLng: 77.0266,
          pickupContactName: 'Contact C',
          pickupContactPhone: '+919876543212',
          pickupWindowStart: new Date('2026-12-05T09:00:00.000Z'),
          pickupWindowEnd: new Date('2026-12-05T15:00:00.000Z'),
          deliveryAddress: 'Jaipur Factory Zone South',
          deliveryCity: 'Jaipur',
          deliveryState: null,
          deliveryPincode: null,
          deliveryLat: 26.885,
          deliveryLng: 75.76,
          deliveryContactName: 'Contact D',
          deliveryContactPhone: '+919876543213',
          deliveryWindowStart: null,
          deliveryWindowEnd: new Date('2026-12-06T19:00:00.000Z'),
          weightKg: 7000,
          quantity: null,
          volumeCbm: null,
          lengthCm: null,
          widthCm: null,
          heightCm: null,
          requiredTruckType: 'CONTAINER',
          requiredCapacityTonnes: null,
          specialInstructions: null,
          fragile: false,
          requiresTemperatureControl: false,
          temperatureMin: null,
          temperatureMax: null,
          estimatedPrice: null,
          currency: 'INR',
          status: 'BOOKED',
          createdAt: new Date(),
          updatedAt: new Date(),
        } as any
      );

      // Seed confirmed bookings directly (bypassing per-booking capacity check)
      mockPrisma.bookings.push(
        {
          id: heavyBookingId1,
          bookingNumber: 'BK-HEAVY-001',
          shipmentId: heavyShipId1,
          truckId: testTruckId,
          shipperId: shipper1.userId,
          carrierId: fleetManager.userId,
          status: 'CONFIRMED',
          agreedPrice: null,
          currency: 'INR',
          notes: null,
          rejectionReason: null,
          cancellationReason: null,
          acceptedAt: new Date(),
          rejectedAt: null,
          confirmedAt: new Date(),
          cancelledAt: null,
          tripId: null,
          createdAt: new Date(),
          updatedAt: new Date(),
        } as any,
        {
          id: heavyBookingId2,
          bookingNumber: 'BK-HEAVY-002',
          shipmentId: heavyShipId2,
          truckId: testTruckId,
          shipperId: shipper1.userId,
          carrierId: fleetManager.userId,
          status: 'CONFIRMED',
          agreedPrice: null,
          currency: 'INR',
          notes: null,
          rejectionReason: null,
          cancellationReason: null,
          acceptedAt: new Date(),
          rejectedAt: null,
          confirmedAt: new Date(),
          cancelledAt: null,
          tripId: null,
          createdAt: new Date(),
          updatedAt: new Date(),
        } as any
      );

      // Combined 13T (6T + 7T) exceeds 10T truck MAX capacity
      const res = await request(app)
        .post('/api/v1/trips')
        .set('Authorization', `Bearer ${tokenFleetManager}`)
        .send({
          bookingIds: [heavyBookingId1, heavyBookingId2],
        });

      expect(res.status).toBe(400);
      expect(res.body.error).toContain('exceeds maximum truck capacity');
    });

    it('drivers and shippers are prohibited from creating trips (returns 403)', async () => {
      const bRes = await request(app)
        .post('/api/v1/bookings')
        .set('Authorization', `Bearer ${tokenShipper1}`)
        .send({ shipmentId: postedShipmentId1, truckId: testTruckId });

      const driverAttempt = await request(app)
        .post('/api/v1/trips')
        .set('Authorization', `Bearer ${tokenDriver1}`)
        .send({ bookingIds: [bRes.body.data.id] });
      expect(driverAttempt.status).toBe(403);

      const shipperAttempt = await request(app)
        .post('/api/v1/trips')
        .set('Authorization', `Bearer ${tokenShipper1}`)
        .send({ bookingIds: [bRes.body.data.id] });
      expect(shipperAttempt.status).toBe(403);
    });

    it('executes full trip lifecycle: ASSIGNED -> STARTED (IN_TRANSIT) -> COMPLETED (DELIVERED)', async () => {
      // 1. Setup Trip
      const bRes = await request(app)
        .post('/api/v1/bookings')
        .set('Authorization', `Bearer ${tokenShipper1}`)
        .send({ shipmentId: postedShipmentId1, truckId: testTruckId });
      const bookingId = bRes.body.data.id;
      await request(app).post(`/api/v1/bookings/${bookingId}/accept`).set('Authorization', `Bearer ${tokenFleetManager}`);
      await request(app).post(`/api/v1/bookings/${bookingId}/confirm`).set('Authorization', `Bearer ${tokenShipper1}`);

      const tripRes = await request(app)
        .post('/api/v1/trips')
        .set('Authorization', `Bearer ${tokenFleetManager}`)
        .send({
          bookingIds: [bookingId],
          driverId: driver1.userId, // Directly assigned
        });
      const tripId = tripRes.body.data.id;
      expect(tripRes.body.data.status).toBe('ASSIGNED');

      // 2. Start Trip (ASSIGNED -> STARTED)
      const startRes = await request(app)
        .patch(`/api/v1/trips/${tripId}/status`)
        .set('Authorization', `Bearer ${tokenDriver1}`)
        .send({ status: 'STARTED' });

      expect(startRes.status).toBe(200);
      expect(startRes.body.data.status).toBe('STARTED');
      expect(startRes.body.data.actualDeparture).toBeDefined();

      // Shipment is now IN_TRANSIT
      const shpTransit = await request(app)
        .get(`/api/v1/shipments/${postedShipmentId1}`)
        .set('Authorization', `Bearer ${tokenShipper1}`);
      expect(shpTransit.body.data.status).toBe('IN_TRANSIT');

      // Truck status is ON_TRIP
      const trkTransit = await request(app)
        .get(`/api/v1/trucks/${testTruckId}`)
        .set('Authorization', `Bearer ${tokenFleetManager}`);
      expect(trkTransit.body.data.status).toBe('ON_TRIP');

      // 3. Complete Stop
      const stopId = tripRes.body.data.stops[0].id;
      const stopRes = await request(app)
        .patch(`/api/v1/trips/${tripId}/stops/${stopId}`)
        .set('Authorization', `Bearer ${tokenDriver1}`)
        .send({ status: 'COMPLETED' });
      expect(stopRes.status).toBe(200);
      expect(stopRes.body.data.status).toBe('COMPLETED');
      expect(stopRes.body.data.actualTime).toBeDefined();

      // 4. Complete Trip (STARTED -> COMPLETED)
      const compRes = await request(app)
        .patch(`/api/v1/trips/${tripId}/status`)
        .set('Authorization', `Bearer ${tokenDriver1}`)
        .send({ status: 'COMPLETED' });

      expect(compRes.status).toBe(200);
      expect(compRes.body.data.status).toBe('COMPLETED');
      expect(compRes.body.data.actualArrival).toBeDefined();

      // Shipment is now DELIVERED
      const shpDelivered = await request(app)
        .get(`/api/v1/shipments/${postedShipmentId1}`)
        .set('Authorization', `Bearer ${tokenShipper1}`);
      expect(shpDelivered.body.data.status).toBe('DELIVERED');

      // Truck is restored to AVAILABLE with full capacity restored (10T)
      const trkAvailable = await request(app)
        .get(`/api/v1/trucks/${testTruckId}`)
        .set('Authorization', `Bearer ${tokenFleetManager}`);
      expect(trkAvailable.body.data.status).toBe('AVAILABLE');
      expect(trkAvailable.body.data.availableCapacityTonnes).toBe(10);
    });

    it('rejects invalid lifecycle jump directly from PLANNED to COMPLETED (returns 400)', async () => {
      const bRes = await request(app)
        .post('/api/v1/bookings')
        .set('Authorization', `Bearer ${tokenShipper1}`)
        .send({ shipmentId: postedShipmentId1, truckId: testTruckId });
      const bookingId = bRes.body.data.id;
      await request(app).post(`/api/v1/bookings/${bookingId}/accept`).set('Authorization', `Bearer ${tokenFleetManager}`);
      await request(app).post(`/api/v1/bookings/${bookingId}/confirm`).set('Authorization', `Bearer ${tokenShipper1}`);
      const tripRes = await request(app)
        .post('/api/v1/trips')
        .set('Authorization', `Bearer ${tokenFleetManager}`)
        .send({ bookingIds: [bookingId] });

      const res = await request(app)
        .patch(`/api/v1/trips/${tripRes.body.data.id}/status`)
        .set('Authorization', `Bearer ${tokenFleetManager}`)
        .send({ status: 'COMPLETED' });

      expect(res.status).toBe(400);
      expect(res.body.error).toContain("Invalid trip status transition from 'PLANNED' to 'COMPLETED'");
    });
  });

  // ───────────────────────────────────────────────────────────────────
  // 3. Stage 3 — Driver Assignment & Access Isolation
  // ───────────────────────────────────────────────────────────────────

  describe('3. Driver Assignment & Access Isolation', () => {
    it('assigns driver to PLANNED trip and transitions to ASSIGNED', async () => {
      const bRes = await request(app)
        .post('/api/v1/bookings')
        .set('Authorization', `Bearer ${tokenShipper1}`)
        .send({ shipmentId: postedShipmentId1, truckId: testTruckId });
      const bookingId = bRes.body.data.id;
      await request(app).post(`/api/v1/bookings/${bookingId}/accept`).set('Authorization', `Bearer ${tokenFleetManager}`);
      await request(app).post(`/api/v1/bookings/${bookingId}/confirm`).set('Authorization', `Bearer ${tokenShipper1}`);
      const tripRes = await request(app)
        .post('/api/v1/trips')
        .set('Authorization', `Bearer ${tokenFleetManager}`)
        .send({ bookingIds: [bookingId] });

      const assignRes = await request(app)
        .post(`/api/v1/trips/${tripRes.body.data.id}/assign-driver`)
        .set('Authorization', `Bearer ${tokenFleetManager}`)
        .send({ driverId: driver1.userId });

      expect(assignRes.status).toBe(200);
      expect(assignRes.body.data.status).toBe('ASSIGNED');
      expect(assignRes.body.data.driverId).toBe(driver1.userId);
      expect(assignRes.body.data.driver.name).toBe('Rajesh Kumar Driver');
    });

    it('rejects assigning user without DRIVER role (returns 400)', async () => {
      const bRes = await request(app)
        .post('/api/v1/bookings')
        .set('Authorization', `Bearer ${tokenShipper1}`)
        .send({ shipmentId: postedShipmentId1, truckId: testTruckId });
      const bookingId = bRes.body.data.id;
      await request(app).post(`/api/v1/bookings/${bookingId}/accept`).set('Authorization', `Bearer ${tokenFleetManager}`);
      await request(app).post(`/api/v1/bookings/${bookingId}/confirm`).set('Authorization', `Bearer ${tokenShipper1}`);
      const tripRes = await request(app)
        .post('/api/v1/trips')
        .set('Authorization', `Bearer ${tokenFleetManager}`)
        .send({ bookingIds: [bookingId] });

      const res = await request(app)
        .post(`/api/v1/trips/${tripRes.body.data.id}/assign-driver`)
        .set('Authorization', `Bearer ${tokenFleetManager}`)
        .send({ driverId: shipper1.userId }); // Shipper is not a driver!

      expect(res.status).toBe(400);
      expect(res.body.error).toContain('does not have the DRIVER role');
    });

    it('prevents assigning driver who is already on another active trip (returns 409)', async () => {
      // Trip 1 with Driver 1 — must accept+confirm booking first
      const b1 = await request(app)
        .post('/api/v1/bookings')
        .set('Authorization', `Bearer ${tokenShipper1}`)
        .send({ shipmentId: postedShipmentId1, truckId: testTruckId });
      const b1Id = b1.body.data.id;
      await request(app).post(`/api/v1/bookings/${b1Id}/accept`).set('Authorization', `Bearer ${tokenFleetManager}`);
      await request(app).post(`/api/v1/bookings/${b1Id}/confirm`).set('Authorization', `Bearer ${tokenShipper1}`);
      await request(app)
        .post('/api/v1/trips')
        .set('Authorization', `Bearer ${tokenFleetManager}`)
        .send({
          bookingIds: [b1Id],
          driverId: driver1.userId,
        });

      // Trip 2 — must accept+confirm booking first
      const b2 = await request(app)
        .post('/api/v1/bookings')
        .set('Authorization', `Bearer ${tokenShipper1}`)
        .send({ shipmentId: postedShipmentId2, truckId: testTruckId });
      const b2Id = b2.body.data.id;
      await request(app).post(`/api/v1/bookings/${b2Id}/accept`).set('Authorization', `Bearer ${tokenFleetManager}`);
      await request(app).post(`/api/v1/bookings/${b2Id}/confirm`).set('Authorization', `Bearer ${tokenShipper1}`);
      const trip2 = await request(app)
        .post('/api/v1/trips')
        .set('Authorization', `Bearer ${tokenFleetManager}`)
        .send({ bookingIds: [b2Id] });

      // Attempt to assign Driver 1 to Trip 2 as well
      const res = await request(app)
        .post(`/api/v1/trips/${trip2.body.data.id}/assign-driver`)
        .set('Authorization', `Bearer ${tokenFleetManager}`)
        .send({ driverId: driver1.userId });

      expect(res.status).toBe(409);
      expect(res.body.error).toContain('already assigned to active trip');
    });

    it('unassigns driver from ASSIGNED trip and reverts status to PLANNED', async () => {
      const bRes = await request(app)
        .post('/api/v1/bookings')
        .set('Authorization', `Bearer ${tokenShipper1}`)
        .send({ shipmentId: postedShipmentId1, truckId: testTruckId });
      const bookingId = bRes.body.data.id;
      await request(app).post(`/api/v1/bookings/${bookingId}/accept`).set('Authorization', `Bearer ${tokenFleetManager}`);
      await request(app).post(`/api/v1/bookings/${bookingId}/confirm`).set('Authorization', `Bearer ${tokenShipper1}`);
      const tripRes = await request(app)
        .post('/api/v1/trips')
        .set('Authorization', `Bearer ${tokenFleetManager}`)
        .send({
          bookingIds: [bookingId],
          driverId: driver1.userId,
        });

      const unassignRes = await request(app)
        .post(`/api/v1/trips/${tripRes.body.data.id}/unassign-driver`)
        .set('Authorization', `Bearer ${tokenFleetManager}`);

      expect(unassignRes.status).toBe(200);
      expect(unassignRes.body.data.status).toBe('PLANNED');
      expect(unassignRes.body.data.driverId).toBeNull();
    });

    it('driver can only view trips assigned to them and is blocked from other trips (returns 403)', async () => {
      // Create trip assigned to Driver 1 — accept+confirm booking first
      const bRes = await request(app)
        .post('/api/v1/bookings')
        .set('Authorization', `Bearer ${tokenShipper1}`)
        .send({ shipmentId: postedShipmentId1, truckId: testTruckId });
      const bookingId = bRes.body.data.id;
      await request(app).post(`/api/v1/bookings/${bookingId}/accept`).set('Authorization', `Bearer ${tokenFleetManager}`);
      await request(app).post(`/api/v1/bookings/${bookingId}/confirm`).set('Authorization', `Bearer ${tokenShipper1}`);
      const tripRes = await request(app)
        .post('/api/v1/trips')
        .set('Authorization', `Bearer ${tokenFleetManager}`)
        .send({
          bookingIds: [bookingId],
          driverId: driver1.userId,
        });
      const tripId = tripRes.body.data.id;

      // Driver 1 views their own trip -> 200 OK
      const driver1View = await request(app)
        .get(`/api/v1/trips/${tripId}`)
        .set('Authorization', `Bearer ${tokenDriver1}`);
      expect(driver1View.status).toBe(200);
      expect(driver1View.body.data.id).toBe(tripId);

      // Driver 2 views Driver 1's trip -> 403 Forbidden
      const driver2View = await request(app)
        .get(`/api/v1/trips/${tripId}`)
        .set('Authorization', `Bearer ${tokenDriver2}`);
      expect(driver2View.status).toBe(403);
      expect(driver2View.body.error).toContain('Drivers can only access trips assigned to them');
    });

    it('driver trip listing only returns trips assigned to that driver', async () => {
      const bRes = await request(app)
        .post('/api/v1/bookings')
        .set('Authorization', `Bearer ${tokenShipper1}`)
        .send({ shipmentId: postedShipmentId1, truckId: testTruckId });
      const bookingId = bRes.body.data.id;
      await request(app).post(`/api/v1/bookings/${bookingId}/accept`).set('Authorization', `Bearer ${tokenFleetManager}`);
      await request(app).post(`/api/v1/bookings/${bookingId}/confirm`).set('Authorization', `Bearer ${tokenShipper1}`);
      await request(app)
        .post('/api/v1/trips')
        .set('Authorization', `Bearer ${tokenFleetManager}`)
        .send({
          bookingIds: [bookingId],
          driverId: driver1.userId,
        });

      // Driver 1 lists trips -> returns 1 trip
      const listD1 = await request(app)
        .get('/api/v1/trips')
        .set('Authorization', `Bearer ${tokenDriver1}`);
      expect(listD1.status).toBe(200);
      expect(listD1.body.data.length).toBe(1);

      // Driver 2 lists trips -> returns 0 trips
      const listD2 = await request(app)
        .get('/api/v1/trips')
        .set('Authorization', `Bearer ${tokenDriver2}`);
      expect(listD2.status).toBe(200);
      expect(listD2.body.data.length).toBe(0);
    });
  });
});
