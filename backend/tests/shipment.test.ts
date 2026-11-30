import { describe, it, expect, beforeEach, vi } from 'vitest';
import request from 'supertest';
import { mockPrisma } from './helpers/mockPrisma';
import { signToken } from '../src/utils/jwt';

// Mock Prisma config
vi.mock('../src/config/prisma', () => ({
  prisma: mockPrisma,
}));

import { createApp } from '../src/app';

describe('CargoSync Phase 6: Shipment Management Backend Suite', () => {
  let app: ReturnType<typeof createApp>;

  // Test Actors & Tokens
  const individualShipper = {
    userId: 'shipper-uuid-1',
    email: 'shipper1@cargosync.in',
    role: 'SHIPPER',
    accountType: 'INDIVIDUAL',
  };
  const tokenShipper1 = signToken(individualShipper as any);

  const individualShipper2 = {
    userId: 'shipper-uuid-2',
    email: 'shipper2@cargosync.in',
    role: 'SHIPPER',
    accountType: 'INDIVIDUAL',
  };
  const tokenShipper2 = signToken(individualShipper2 as any);

  const driverUser = {
    userId: 'driver-uuid-1',
    email: 'driver1@cargosync.in',
    role: 'DRIVER',
    accountType: 'INDIVIDUAL',
  };
  const tokenDriver = signToken(driverUser as any);

  const fleetManagerUser = {
    userId: 'fm-uuid-1',
    email: 'fm1@cargosync.in',
    role: 'FLEET_MANAGER',
    accountType: 'INDIVIDUAL',
  };
  const tokenFleetManager = signToken(fleetManagerUser as any);

  const companyAdminUser = {
    userId: 'company-admin-uuid',
    email: 'admin@logistics-co.in',
    role: 'COMPANY_ADMIN',
    accountType: 'COMPANY',
    companyId: 'c0000000-0000-4000-a000-000000000001',
    companyRole: 'ADMIN',
  };
  const tokenCompanyAdmin = signToken(companyAdminUser as any);

  const platformAdminUser = {
    userId: 'platform-admin-uuid',
    email: 'platform@cargosync.in',
    role: 'PLATFORM_ADMIN',
    accountType: 'INDIVIDUAL',
  };
  const tokenPlatformAdmin = signToken(platformAdminUser as any);

  const validShipmentPayload = {
    title: 'Precision Machine Components',
    goodsDescription: 'CNC machined aerospace aluminium brackets',
    category: 'HEAVY_MACHINERY',
    pickupAddress: 'Plot 10, Industrial Estate, Phase 1',
    pickupCity: 'Gurugram',
    pickupState: 'Haryana',
    pickupPincode: '122001',
    pickupLat: 28.4595,
    pickupLng: 77.0266,
    pickupContactName: 'Vikram Mehta',
    pickupContactPhone: '+919876543210',
    pickupWindowStart: '2026-12-01T08:00:00.000Z',
    pickupWindowEnd: '2026-12-01T12:00:00.000Z',
    deliveryAddress: 'Gate 4, Freight Terminal, Peenya',
    deliveryCity: 'Bengaluru',
    deliveryState: 'Karnataka',
    deliveryPincode: '560058',
    deliveryLat: 13.0285,
    deliveryLng: 77.5197,
    deliveryContactName: 'Suresh Gowda',
    deliveryContactPhone: '+919876543211',
    deliveryWindowStart: '2026-12-03T10:00:00.000Z',
    deliveryWindowEnd: '2026-12-03T18:00:00.000Z',
    weightKg: 3500,
    quantity: 8,
    volumeCbm: 12.5,
    requiredTruckType: 'CONTAINER',
    requiredCapacityTonnes: 5,
    specialInstructions: 'Handle with care. Straps required.',
    fragile: true,
    requiresTemperatureControl: false,
    estimatedPrice: 42000,
    currency: 'INR',
    status: 'DRAFT',
  };

  beforeEach(() => {
    // Reset mock database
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

    // Seed mock user and company data
    mockPrisma.users.push(
      {
        id: individualShipper.userId,
        name: 'Rohan Shipper',
        email: individualShipper.email,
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
        id: individualShipper2.userId,
        name: 'Anita Shipper',
        email: individualShipper2.email,
        phone: '+919876543222',
        passwordHash: 'hash',
        role: 'SHIPPER',
        accountType: 'INDIVIDUAL',
        verificationStatus: 'VERIFIED',
        rating: 5.0,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: driverUser.userId,
        name: 'Harpreet Singh',
        email: driverUser.email,
        phone: '+919876543233',
        passwordHash: 'hash',
        role: 'DRIVER',
        accountType: 'INDIVIDUAL',
        verificationStatus: 'VERIFIED',
        rating: 4.8,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: fleetManagerUser.userId,
        name: 'Karan Patel',
        email: fleetManagerUser.email,
        phone: '+919876543244',
        passwordHash: 'hash',
        role: 'FLEET_MANAGER',
        accountType: 'INDIVIDUAL',
        verificationStatus: 'VERIFIED',
        rating: 4.9,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: companyAdminUser.userId,
        name: 'Rajiv Mehra',
        email: companyAdminUser.email,
        phone: '+919876543255',
        passwordHash: 'hash',
        role: 'COMPANY_ADMIN',
        accountType: 'COMPANY',
        verificationStatus: 'VERIFIED',
        rating: 5.0,
        createdAt: new Date(),
        updatedAt: new Date(),
      }
    );

    mockPrisma.companies.push({
      id: 'c0000000-0000-4000-a000-000000000001',
      legalName: 'Mehra Logistics Pvt Ltd',
      businessType: 'Logistics',
      gstin: '07AAAAA0000A1Z5',
      registeredAddress: 'Connaught Place, New Delhi',
      adminId: companyAdminUser.userId,
      verificationStatus: 'VERIFIED',
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    mockPrisma.memberships.push({
      id: 'membership-uuid-1',
      userId: companyAdminUser.userId,
      companyId: 'c0000000-0000-4000-a000-000000000001',
      role: 'ADMIN',
      status: 'ACTIVE',
      joinedAt: new Date(),
      updatedAt: new Date(),
    });

    app = createApp();
  });

  // ─── 1. Validation & Schema Enforcement ────────────────────────────

  describe('1. Shipment Creation & Validation', () => {
    it('creates a shipment successfully for an authenticated shipper with generated shipmentNumber', async () => {
      const res = await request(app)
        .post('/api/v1/shipments')
        .set('Authorization', `Bearer ${tokenShipper1}`)
        .send(validShipmentPayload);

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.id).toBeDefined();
      expect(res.body.data.shipmentNumber).toMatch(/^SHP-\d{8}-[A-Z0-9]{6}$/);
      expect(res.body.data.status).toBe('DRAFT');
      expect(res.body.data.shipperId).toBe(individualShipper.userId);
      expect(res.body.data.companyId).toBeNull();
      expect(res.body.data.weightKg).toBe(3500);
      expect(res.body.data.pickupCity).toBe('Gurugram');
    });

    it('rejects creation when required coordinates or fields are missing', async () => {
      const invalid = { ...validShipmentPayload };
      delete (invalid as any).pickupLat;

      const res = await request(app)
        .post('/api/v1/shipments')
        .set('Authorization', `Bearer ${tokenShipper1}`)
        .send(invalid);

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.details.some((d: any) => d.field.includes('pickupLat'))).toBe(true);
    });

    it('rejects invalid latitude or longitude out of bounds', async () => {
      const invalid = { ...validShipmentPayload, pickupLat: 150 }; // Latitude max is 90

      const res = await request(app)
        .post('/api/v1/shipments')
        .set('Authorization', `Bearer ${tokenShipper1}`)
        .send(invalid);

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.details.some((d: any) => d.message.includes('Invalid latitude'))).toBe(true);
    });

    it('rejects non-positive weight (weight <= 0)', async () => {
      const invalid = { ...validShipmentPayload, weightKg: -50 };

      const res = await request(app)
        .post('/api/v1/shipments')
        .set('Authorization', `Bearer ${tokenShipper1}`)
        .send(invalid);

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.details.some((d: any) => d.message.includes('Weight must be greater than 0'))).toBe(true);
    });

    it('rejects delivery window when delivery end precedes pickup window start', async () => {
      const invalid = {
        ...validShipmentPayload,
        pickupWindowStart: '2026-12-05T10:00:00.000Z',
        deliveryWindowEnd: '2026-12-04T10:00:00.000Z', // Before pickup!
      };

      const res = await request(app)
        .post('/api/v1/shipments')
        .set('Authorization', `Bearer ${tokenShipper1}`)
        .send(invalid);

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('supports direct creation with POSTED status', async () => {
      const res = await request(app)
        .post('/api/v1/shipments')
        .set('Authorization', `Bearer ${tokenShipper1}`)
        .send({ ...validShipmentPayload, status: 'POSTED' });

      expect(res.status).toBe(201);
      expect(res.body.data.status).toBe('POSTED');
    });
  });

  // ─── 2. Access Control & Role Enforcement ─────────────────────────

  describe('2. Access Control & Permissions', () => {
    it('rejects unauthenticated requests with 401', async () => {
      const res = await request(app)
        .post('/api/v1/shipments')
        .send(validShipmentPayload);

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });

    it('Driver is strictly prohibited from creating shipments (returns 403)', async () => {
      const res = await request(app)
        .post('/api/v1/shipments')
        .set('Authorization', `Bearer ${tokenDriver}`)
        .send(validShipmentPayload);

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
    });

    it('Fleet Manager is strictly prohibited from creating shipments (returns 403)', async () => {
      const res = await request(app)
        .post('/api/v1/shipments')
        .set('Authorization', `Bearer ${tokenFleetManager}`)
        .send(validShipmentPayload);

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
    });

    it('Driver cannot modify a shipment (returns 403)', async () => {
      // First create shipment by shipper
      const created = await request(app)
        .post('/api/v1/shipments')
        .set('Authorization', `Bearer ${tokenShipper1}`)
        .send(validShipmentPayload);

      const shipmentId = created.body.data.id;

      const res = await request(app)
        .put(`/api/v1/shipments/${shipmentId}`)
        .set('Authorization', `Bearer ${tokenDriver}`)
        .send({ title: 'Hacked title' });

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
    });

    it('Fleet Manager cannot cancel a shipment (returns 403)', async () => {
      const created = await request(app)
        .post('/api/v1/shipments')
        .set('Authorization', `Bearer ${tokenShipper1}`)
        .send(validShipmentPayload);

      const shipmentId = created.body.data.id;

      const res = await request(app)
        .post(`/api/v1/shipments/${shipmentId}/cancel`)
        .set('Authorization', `Bearer ${tokenFleetManager}`)
        .send({ reason: 'Unauthorized cancellation' });

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
    });
  });

  // ─── 3. Ownership & Multi-Tenancy Segregation ──────────────────────

  describe('3. Ownership & Multi-Tenancy Segregation', () => {
    let shipper1ShipmentId: string;

    beforeEach(async () => {
      const created = await request(app)
        .post('/api/v1/shipments')
        .set('Authorization', `Bearer ${tokenShipper1}`)
        .send(validShipmentPayload);
      shipper1ShipmentId = created.body.data.id;
    });

    it('Shipper 1 can view their own shipment details', async () => {
      const res = await request(app)
        .get(`/api/v1/shipments/${shipper1ShipmentId}`)
        .set('Authorization', `Bearer ${tokenShipper1}`);

      expect(res.status).toBe(200);
      expect(res.body.data.id).toBe(shipper1ShipmentId);
    });

    it('Shipper 2 is blocked from viewing Shipper 1 shipment (returns 403 Forbidden)', async () => {
      const res = await request(app)
        .get(`/api/v1/shipments/${shipper1ShipmentId}`)
        .set('Authorization', `Bearer ${tokenShipper2}`);

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
    });

    it('Shipper 2 cannot update Shipper 1 shipment (returns 403 Forbidden)', async () => {
      const res = await request(app)
        .put(`/api/v1/shipments/${shipper1ShipmentId}`)
        .set('Authorization', `Bearer ${tokenShipper2}`)
        .send({ title: 'Tampered title' });

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
    });

    it('Shipper 2 cannot cancel Shipper 1 shipment (returns 403 Forbidden)', async () => {
      const res = await request(app)
        .post(`/api/v1/shipments/${shipper1ShipmentId}/cancel`)
        .set('Authorization', `Bearer ${tokenShipper2}`)
        .send({ reason: 'Malicious cancel' });

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
    });

    it('Company Admin can create and manage shipments for their company', async () => {
      const res = await request(app)
        .post('/api/v1/shipments')
        .set('Authorization', `Bearer ${tokenCompanyAdmin}`)
        .send({
          ...validShipmentPayload,
          companyId: 'c0000000-0000-4000-a000-000000000001',
          title: 'Company Consignment',
        });

      expect(res.status).toBe(201);
      expect(res.body.data.companyId).toBe('c0000000-0000-4000-a000-000000000001');
      expect(res.body.data.shipperId).toBe(companyAdminUser.userId);
    });

    it('Non-member is blocked from creating shipment on behalf of another company (403)', async () => {
      const res = await request(app)
        .post('/api/v1/shipments')
        .set('Authorization', `Bearer ${tokenShipper1}`)
        .send({
          ...validShipmentPayload,
          companyId: 'c0000000-0000-4000-a000-000000000001',
        });

      expect(res.status).toBe(403);
      expect(res.body.error).toContain('not authorized to create shipments for this company');
    });

    it('Platform Admin can inspect any shipment across the platform', async () => {
      const res = await request(app)
        .get(`/api/v1/shipments/${shipper1ShipmentId}`)
        .set('Authorization', `Bearer ${tokenPlatformAdmin}`);

      expect(res.status).toBe(200);
      expect(res.body.data.id).toBe(shipper1ShipmentId);
    });
  });

  // ─── 4. Lifecycle & Status Transition State Machine ───────────────

  describe('4. Lifecycle & State Machine Transitions', () => {
    let shipmentId: string;

    beforeEach(async () => {
      const res = await request(app)
        .post('/api/v1/shipments')
        .set('Authorization', `Bearer ${tokenShipper1}`)
        .send(validShipmentPayload);
      shipmentId = res.body.data.id;
    });

    it('transitions DRAFT to POSTED via /publish endpoint', async () => {
      const res = await request(app)
        .post(`/api/v1/shipments/${shipmentId}/publish`)
        .set('Authorization', `Bearer ${tokenShipper1}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.status).toBe('POSTED');
    });

    it('transitions POSTED back to DRAFT (unpublish)', async () => {
      // First publish
      await request(app)
        .post(`/api/v1/shipments/${shipmentId}/publish`)
        .set('Authorization', `Bearer ${tokenShipper1}`);

      // Unpublish back to DRAFT
      const res = await request(app)
        .patch(`/api/v1/shipments/${shipmentId}/status`)
        .set('Authorization', `Bearer ${tokenShipper1}`)
        .send({ status: 'DRAFT' });

      expect(res.status).toBe(200);
      expect(res.body.data.status).toBe('DRAFT');
    });

    it('rejects invalid jump directly from DRAFT to IN_TRANSIT (returns 400)', async () => {
      const res = await request(app)
        .patch(`/api/v1/shipments/${shipmentId}/status`)
        .set('Authorization', `Bearer ${tokenShipper1}`)
        .send({ status: 'IN_TRANSIT' });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.error).toContain("Invalid status transition from 'DRAFT' to 'IN_TRANSIT'");
    });

    it('rejects invalid jump directly from DRAFT to DELIVERED (returns 400)', async () => {
      const res = await request(app)
        .patch(`/api/v1/shipments/${shipmentId}/status`)
        .set('Authorization', `Bearer ${tokenShipper1}`)
        .send({ status: 'DELIVERED' });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.error).toContain('Invalid status transition');
    });

    it('cannot transition out of CANCELLED (terminal state returns 400)', async () => {
      // Cancel shipment
      await request(app)
        .post(`/api/v1/shipments/${shipmentId}/cancel`)
        .set('Authorization', `Bearer ${tokenShipper1}`)
        .send({ reason: 'User cancelled' });

      // Attempt to reactivate
      const res = await request(app)
        .patch(`/api/v1/shipments/${shipmentId}/status`)
        .set('Authorization', `Bearer ${tokenShipper1}`)
        .send({ status: 'POSTED' });

      expect(res.status).toBe(400);
      expect(res.body.error).toContain("Invalid status transition from 'CANCELLED' to 'POSTED'");
    });
  });

  // ─── 5. Update & Cancellation Constraints ─────────────────────────

  describe('5. Update & Cancellation Restrictions', () => {
    let shipmentId: string;

    beforeEach(async () => {
      const res = await request(app)
        .post('/api/v1/shipments')
        .set('Authorization', `Bearer ${tokenShipper1}`)
        .send(validShipmentPayload);
      shipmentId = res.body.data.id;
    });

    it('allows updating shipment details while in DRAFT status', async () => {
      const res = await request(app)
        .put(`/api/v1/shipments/${shipmentId}`)
        .set('Authorization', `Bearer ${tokenShipper1}`)
        .send({
          title: 'Updated Component Title',
          weightKg: 4000,
          estimatedPrice: 48000,
        });

      expect(res.status).toBe(200);
      expect(res.body.data.title).toBe('Updated Component Title');
      expect(res.body.data.weightKg).toBe(4000);
      expect(res.body.data.estimatedPrice).toBe(48000);
    });

    it('allows updating shipment details while in POSTED status', async () => {
      await request(app)
        .post(`/api/v1/shipments/${shipmentId}/publish`)
        .set('Authorization', `Bearer ${tokenShipper1}`);

      const res = await request(app)
        .put(`/api/v1/shipments/${shipmentId}`)
        .set('Authorization', `Bearer ${tokenShipper1}`)
        .send({
          specialInstructions: 'Updated instructions for carrier',
        });

      expect(res.status).toBe(200);
      expect(res.body.data.specialInstructions).toBe('Updated instructions for carrier');
    });

    it('rejects modification once shipment is BOOKED or IN_TRANSIT (returns 400)', async () => {
      // Transition to BOOKED
      await request(app)
        .patch(`/api/v1/shipments/${shipmentId}/status`)
        .set('Authorization', `Bearer ${tokenShipper1}`)
        .send({ status: 'POSTED' });

      await request(app)
        .patch(`/api/v1/shipments/${shipmentId}/status`)
        .set('Authorization', `Bearer ${tokenShipper1}`)
        .send({ status: 'BOOKED' });

      const res = await request(app)
        .put(`/api/v1/shipments/${shipmentId}`)
        .set('Authorization', `Bearer ${tokenShipper1}`)
        .send({ weightKg: 9999 });

      expect(res.status).toBe(400);
      expect(res.body.error).toContain("Cannot update shipment in 'BOOKED' status");
    });

    it('cancels shipment successfully in DRAFT or POSTED status and sets cancellation metadata', async () => {
      const res = await request(app)
        .post(`/api/v1/shipments/${shipmentId}/cancel`)
        .set('Authorization', `Bearer ${tokenShipper1}`)
        .send({ reason: 'Production delay at manufacturing facility' });

      expect(res.status).toBe(200);
      expect(res.body.data.status).toBe('CANCELLED');
      expect(res.body.data.cancellationReason).toBe('Production delay at manufacturing facility');
      expect(res.body.data.cancelledAt).toBeDefined();
    });

    it('rejects cancelling a shipment that is already CANCELLED (returns 400)', async () => {
      await request(app)
        .post(`/api/v1/shipments/${shipmentId}/cancel`)
        .set('Authorization', `Bearer ${tokenShipper1}`);

      const res = await request(app)
        .post(`/api/v1/shipments/${shipmentId}/cancel`)
        .set('Authorization', `Bearer ${tokenShipper1}`);

      expect(res.status).toBe(400);
      expect(res.body.error).toContain('already cancelled');
    });

    it('rejects cancelling a shipment that is already IN_TRANSIT or DELIVERED (returns 400)', async () => {
      // Simulate lifecycle forward: POSTED -> BOOKED -> IN_TRANSIT
      await request(app)
        .patch(`/api/v1/shipments/${shipmentId}/status`)
        .set('Authorization', `Bearer ${tokenShipper1}`)
        .send({ status: 'POSTED' });

      await request(app)
        .patch(`/api/v1/shipments/${shipmentId}/status`)
        .set('Authorization', `Bearer ${tokenShipper1}`)
        .send({ status: 'BOOKED' });

      await request(app)
        .patch(`/api/v1/shipments/${shipmentId}/status`)
        .set('Authorization', `Bearer ${tokenShipper1}`)
        .send({ status: 'IN_TRANSIT' });

      const res = await request(app)
        .post(`/api/v1/shipments/${shipmentId}/cancel`)
        .set('Authorization', `Bearer ${tokenShipper1}`);

      expect(res.status).toBe(400);
      expect(res.body.error).toContain("Cannot cancel shipment in 'IN_TRANSIT' status");
    });
  });

  // ─── 6. Listing, Filtering, Sorting & Pagination ──────────────────

  describe('6. Listing, Filtering, Sorting & Pagination', () => {
    beforeEach(async () => {
      // Create 5 shipments with varied attributes for Shipper 1
      const cities = [
        { pickup: 'Gurugram', delivery: 'Jaipur', cat: 'HEAVY_MACHINERY', weight: 1000, status: 'DRAFT' },
        { pickup: 'Delhi', delivery: 'Bengaluru', cat: 'ELECTRONICS', weight: 2500, status: 'POSTED' },
        { pickup: 'Mumbai', delivery: 'Pune', cat: 'PERISHABLE', weight: 500, status: 'POSTED' },
        { pickup: 'Kolkata', delivery: 'Ranchi', cat: 'TEXTILES', weight: 4200, status: 'CANCELLED' },
        { pickup: 'Gurugram', delivery: 'Chandigarh', cat: 'GENERAL_CARGO', weight: 3000, status: 'DRAFT' },
      ];

      for (const item of cities) {
        const created = await request(app)
          .post('/api/v1/shipments')
          .set('Authorization', `Bearer ${tokenShipper1}`)
          .send({
            ...validShipmentPayload,
            title: `Cargo from ${item.pickup} to ${item.delivery}`,
            pickupCity: item.pickup,
            deliveryCity: item.delivery,
            category: item.cat,
            weightKg: item.weight,
            status: item.status === 'CANCELLED' ? 'DRAFT' : item.status,
          });

        if (item.status === 'CANCELLED') {
          await request(app)
            .post(`/api/v1/shipments/${created.body.data.id}/cancel`)
            .set('Authorization', `Bearer ${tokenShipper1}`)
            .send({ reason: 'Pre-existing cancellation' });
        }
      }

      // Create 1 shipment for Shipper 2
      await request(app)
        .post('/api/v1/shipments')
        .set('Authorization', `Bearer ${tokenShipper2}`)
        .send({
          ...validShipmentPayload,
          title: 'Shipper 2 Private Cargo',
          pickupCity: 'Chennai',
          deliveryCity: 'Hyderabad',
        });
    });

    it('Shipper 1 listing only returns Shipper 1 shipments (5 shipments)', async () => {
      const res = await request(app)
        .get('/api/v1/shipments')
        .set('Authorization', `Bearer ${tokenShipper1}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.length).toBe(5);
      expect(res.body.data.every((s: any) => s.shipperId === individualShipper.userId)).toBe(true);
    });

    it('filters shipments by status', async () => {
      const res = await request(app)
        .get('/api/v1/shipments?status=POSTED')
        .set('Authorization', `Bearer ${tokenShipper1}`);

      expect(res.status).toBe(200);
      expect(res.body.data.length).toBe(2);
      expect(res.body.data.every((s: any) => s.status === 'POSTED')).toBe(true);
    });

    it('filters shipments by category', async () => {
      const res = await request(app)
        .get('/api/v1/shipments?category=PERISHABLE')
        .set('Authorization', `Bearer ${tokenShipper1}`);

      expect(res.status).toBe(200);
      expect(res.body.data.length).toBe(1);
      expect(res.body.data[0].category).toBe('PERISHABLE');
    });

    it('filters shipments by pickup city', async () => {
      const res = await request(app)
        .get('/api/v1/shipments?pickupCity=Gurugram')
        .set('Authorization', `Bearer ${tokenShipper1}`);

      expect(res.status).toBe(200);
      expect(res.body.data.length).toBe(2);
      expect(res.body.data.every((s: any) => s.pickupCity === 'Gurugram')).toBe(true);
    });

    it('searches shipments by title or description keyword', async () => {
      const res = await request(app)
        .get('/api/v1/shipments?search=Chandigarh')
        .set('Authorization', `Bearer ${tokenShipper1}`);

      expect(res.status).toBe(200);
      expect(res.body.data.length).toBe(1);
      expect(res.body.data[0].deliveryCity).toBe('Chandigarh');
    });

    it('supports pagination with page and limit', async () => {
      const res = await request(app)
        .get('/api/v1/shipments?page=1&limit=2')
        .set('Authorization', `Bearer ${tokenShipper1}`);

      expect(res.status).toBe(200);
      expect(res.body.data.length).toBe(2);
      expect(res.body.pagination.page).toBe(1);
      expect(res.body.pagination.limit).toBe(2);
      expect(res.body.pagination.total).toBe(5);
      expect(res.body.pagination.totalPages).toBe(3);
      expect(res.body.pagination.hasNextPage).toBe(true);
      expect(res.body.pagination.hasPrevPage).toBe(false);

      // Page 2
      const resPage2 = await request(app)
        .get('/api/v1/shipments?page=2&limit=2')
        .set('Authorization', `Bearer ${tokenShipper1}`);

      expect(resPage2.status).toBe(200);
      expect(resPage2.body.data.length).toBe(2);
      expect(resPage2.body.pagination.page).toBe(2);
      expect(resPage2.body.pagination.hasNextPage).toBe(true);
      expect(resPage2.body.pagination.hasPrevPage).toBe(true);
    });

    it('supports sorting by weight in ascending order', async () => {
      const res = await request(app)
        .get('/api/v1/shipments?sortBy=weightKg&sortOrder=asc')
        .set('Authorization', `Bearer ${tokenShipper1}`);

      expect(res.status).toBe(200);
      expect(res.body.data[0].weightKg).toBe(500); // Smallest
      expect(res.body.data[res.body.data.length - 1].weightKg).toBe(4200); // Largest
    });

    it('Driver is forbidden from listing shipments (returns 403)', async () => {
      const res = await request(app)
        .get('/api/v1/shipments')
        .set('Authorization', `Bearer ${tokenDriver}`);

      expect(res.status).toBe(403);
    });
  });
});
