import { describe, it, expect, beforeEach, vi } from 'vitest';
import request from 'supertest';
import { mockPrisma } from './helpers/mockPrisma';
import { signToken } from '../src/utils/jwt';

// Mock Prisma config
vi.mock('../src/config/prisma', () => ({
  prisma: mockPrisma,
}));

import { createApp } from '../src/app';

describe('CargoSync Phase 7: Truck Matching & Shipment Consolidation Suite', () => {
  let app: ReturnType<typeof createApp>;

  // Test Actors & Tokens
  const shipper1 = {
    userId: 'shipper-uuid-1',
    email: 'shipper1@cargosync.in',
    role: 'SHIPPER',
    accountType: 'INDIVIDUAL',
  };
  const tokenShipper1 = signToken(shipper1 as any);

  const shipper2 = {
    userId: 'shipper-uuid-2',
    email: 'shipper2@cargosync.in',
    role: 'SHIPPER',
    accountType: 'INDIVIDUAL',
  };
  const tokenShipper2 = signToken(shipper2 as any);

  const fleetManager = {
    userId: 'fleet-mgr-uuid-1',
    email: 'fleet@cargosync.in',
    role: 'FLEET_MANAGER',
    accountType: 'COMPANY',
    companyId: 'c0000000-0000-4000-a000-000000000001',
    companyRole: 'FLEET_MANAGER',
  };
  const tokenFleetManager = signToken(fleetManager as any);

  const companyAdmin = {
    userId: 'company-admin-uuid-1',
    email: 'admin@cargosync.in',
    role: 'COMPANY_ADMIN',
    accountType: 'COMPANY',
    companyId: 'c0000000-0000-4000-a000-000000000001',
    companyRole: 'ADMIN',
  };
  const tokenCompanyAdmin = signToken(companyAdmin as any);

  const platformAdmin = {
    userId: 'platform-admin-uuid-1',
    email: 'super@cargosync.in',
    role: 'PLATFORM_ADMIN',
  };
  const tokenPlatformAdmin = signToken(platformAdmin as any);

  // Delhi coordinates: 28.6139, 77.2090
  // Jaipur coordinates: 26.9124, 75.7873 (approx 240 km from Delhi)
  // Bengaluru coordinates: 12.9716, 77.5946
  // Mumbai coordinates: 19.0760, 72.8777
  const baseShipmentPayload = {
    title: 'Delhi to Jaipur Retail Goods',
    goodsDescription: 'Boxed packaged consumer electronics',
    category: 'ELECTRONICS',
    pickupAddress: 'Okhla Phase 3 Industrial Area',
    pickupCity: 'Delhi',
    pickupLat: 28.6139,
    pickupLng: 77.2090,
    pickupContactName: 'Manish Kumar',
    pickupContactPhone: '+919876543210',
    pickupWindowStart: '2026-12-05T08:00:00.000Z',
    pickupWindowEnd: '2026-12-05T14:00:00.000Z',
    deliveryAddress: 'Sitapura Industrial Area',
    deliveryCity: 'Jaipur',
    deliveryLat: 26.9124,
    deliveryLng: 75.7873,
    deliveryContactName: 'Vikas Sharma',
    deliveryContactPhone: '+919876543211',
    deliveryWindowStart: '2026-12-06T10:00:00.000Z',
    deliveryWindowEnd: '2026-12-06T18:00:00.000Z',
    weightKg: 4000, // 4 Tonnes
    volumeCbm: 15,
    requiredTruckType: 'CONTAINER',
    status: 'POSTED',
  };

  beforeEach(() => {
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
        rating: 5.0,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: fleetManager.userId,
        name: 'Karan Fleet Manager',
        email: fleetManager.email,
        phone: '+919876543233',
        passwordHash: 'hash',
        role: 'FLEET_MANAGER',
        accountType: 'COMPANY',
        verificationStatus: 'VERIFIED',
        rating: 5.0,
        createdAt: new Date(),
        updatedAt: new Date(),
      }
    );

    mockPrisma.companies.push({
      id: 'c0000000-0000-4000-a000-000000000001',
      legalName: 'Apex Fleet Express',
      businessType: 'Transport',
      gstin: '07AAAAA9999A1Z5',
      registeredAddress: 'Transport Nagar, Delhi',
      adminId: companyAdmin.userId,
      verificationStatus: 'VERIFIED',
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    mockPrisma.memberships.push({
      id: 'm-1',
      userId: fleetManager.userId,
      companyId: 'c0000000-0000-4000-a000-000000000001',
      role: 'FLEET_MANAGER',
      status: 'ACTIVE',
      joinedAt: new Date(),
      updatedAt: new Date(),
    });

    app = createApp();
  });

  // ─── 1. Truck Matching Engine Tests ─────────────────────────────────

  describe('1. Stage 1 — Truck Matching Engine', () => {
    let postedShipmentId: string;

    beforeEach(async () => {
      // Create primary test shipment (4T, CONTAINER, Delhi -> Jaipur)
      const res = await request(app)
        .post('/api/v1/shipments')
        .set('Authorization', `Bearer ${tokenShipper1}`)
        .send(baseShipmentPayload);
      postedShipmentId = res.body.data.id;

      // Seed fleet of test trucks
      // Truck 1: Perfect match (Container, 8T available, in Delhi, available immediately)
      await request(app)
        .post('/api/v1/trucks')
        .set('Authorization', `Bearer ${tokenFleetManager}`)
        .send({
          registrationNumber: 'DL01AA1001',
          truckType: 'CONTAINER',
          capacityTonnes: 10,
          availableCapacityTonnes: 8,
          currentCity: 'Delhi',
          currentLat: 28.6139,
          currentLng: 77.2090,
          status: 'AVAILABLE',
          availableFrom: '2026-12-05T06:00:00.000Z',
          hasGpsTracking: true,
          companyId: 'c0000000-0000-4000-a000-000000000001',
        });

      // Truck 2: Good match in nearby Gurugram (~30km away, 5T available)
      await request(app)
        .post('/api/v1/trucks')
        .set('Authorization', `Bearer ${tokenFleetManager}`)
        .send({
          registrationNumber: 'HR55BB2002',
          truckType: 'CONTAINER',
          capacityTonnes: 6,
          availableCapacityTonnes: 5,
          currentCity: 'Gurugram',
          currentLat: 28.4595,
          currentLng: 77.0266,
          status: 'AVAILABLE',
          availableFrom: '2026-12-05T07:00:00.000Z',
          hasGpsTracking: true,
          companyId: 'c0000000-0000-4000-a000-000000000001',
        });

      // Truck 3: Incompatible Type (OPEN_BODY when CONTAINER is required)
      await request(app)
        .post('/api/v1/trucks')
        .set('Authorization', `Bearer ${tokenFleetManager}`)
        .send({
          registrationNumber: 'UP14CC3003',
          truckType: 'OPEN_BODY',
          capacityTonnes: 12,
          availableCapacityTonnes: 10,
          currentCity: 'Delhi',
          currentLat: 28.6139,
          currentLng: 77.2090,
          status: 'AVAILABLE',
          availableFrom: '2026-12-05T06:00:00.000Z',
          companyId: 'c0000000-0000-4000-a000-000000000001',
        });

      // Truck 4: Insufficient Capacity (only 2T available for a 4T shipment)
      await request(app)
        .post('/api/v1/trucks')
        .set('Authorization', `Bearer ${tokenFleetManager}`)
        .send({
          registrationNumber: 'DL01DD4004',
          truckType: 'CONTAINER',
          capacityTonnes: 5,
          availableCapacityTonnes: 2, // Insufficient!
          currentCity: 'Delhi',
          currentLat: 28.6139,
          currentLng: 77.2090,
          status: 'AVAILABLE',
          availableFrom: '2026-12-05T06:00:00.000Z',
          companyId: 'c0000000-0000-4000-a000-000000000001',
        });

      // Truck 5: Inactive/Maintenance (unavailable status)
      await request(app)
        .post('/api/v1/trucks')
        .set('Authorization', `Bearer ${tokenFleetManager}`)
        .send({
          registrationNumber: 'DL01EE5005',
          truckType: 'CONTAINER',
          capacityTonnes: 10,
          availableCapacityTonnes: 10,
          currentCity: 'Delhi',
          currentLat: 28.6139,
          currentLng: 77.2090,
          status: 'MAINTENANCE', // Not available!
          availableFrom: '2026-12-05T06:00:00.000Z',
          companyId: 'c0000000-0000-4000-a000-000000000001',
        });

      // Truck 6: Too far away (Mumbai, > 1000km away from Delhi pickup)
      await request(app)
        .post('/api/v1/trucks')
        .set('Authorization', `Bearer ${tokenFleetManager}`)
        .send({
          registrationNumber: 'MH01FF6006',
          truckType: 'CONTAINER',
          capacityTonnes: 10,
          availableCapacityTonnes: 10,
          currentCity: 'Mumbai',
          currentLat: 19.0760,
          currentLng: 72.8777,
          status: 'AVAILABLE',
          availableFrom: '2026-12-05T06:00:00.000Z',
          companyId: 'c0000000-0000-4000-a000-000000000001',
        });

      // Truck 7: Available too late (becomes available after pickup deadline)
      await request(app)
        .post('/api/v1/trucks')
        .set('Authorization', `Bearer ${tokenFleetManager}`)
        .send({
          registrationNumber: 'DL01GG7007',
          truckType: 'CONTAINER',
          capacityTonnes: 10,
          availableCapacityTonnes: 10,
          currentCity: 'Delhi',
          currentLat: 28.6139,
          currentLng: 77.2090,
          status: 'AVAILABLE',
          availableFrom: '2026-12-05T20:00:00.000Z', // 6 hours after 14:00 deadline
          companyId: 'c0000000-0000-4000-a000-000000000001',
        });
    });

    it('matches only eligible trucks and filters out incompatible, overweight, distant, and unavailable trucks', async () => {
      const res = await request(app)
        .get(`/api/v1/matching/shipments/${postedShipmentId}/trucks`)
        .set('Authorization', `Bearer ${tokenShipper1}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.totalMatches).toBe(2); // Only Truck 1 and Truck 2 qualify

      const regNumbers = res.body.data.matches.map((m: any) => m.registrationNumber);
      expect(regNumbers).toContain('DL01AA1001');
      expect(regNumbers).toContain('HR55BB2002');
      expect(regNumbers).not.toContain('UP14CC3003'); // Wrong type
      expect(regNumbers).not.toContain('DL01DD4004'); // Insufficient capacity
      expect(regNumbers).not.toContain('DL01EE5005'); // Maintenance
      expect(regNumbers).not.toContain('MH01FF6006'); // Distant deadhead
      expect(regNumbers).not.toContain('DL01GG7007'); // Late availability
    });

    it('ranks matching trucks in descending order of compatibility score', async () => {
      const res = await request(app)
        .get(`/api/v1/matching/shipments/${postedShipmentId}/trucks`)
        .set('Authorization', `Bearer ${tokenShipper1}`);

      expect(res.status).toBe(200);
      const matches = res.body.data.matches;
      expect(matches.length).toBe(2);

      // Truck in Delhi (0 km deadhead) should rank higher than truck in Gurugram (30 km deadhead)
      expect(matches[0].registrationNumber).toBe('DL01AA1001');
      expect(matches[0].matchScore).toBeGreaterThanOrEqual(matches[1].matchScore);
      expect(matches[0].scoreBreakdown).toBeDefined();
      expect(matches[0].reasons.length).toBeGreaterThan(0);
    });

    it('returns detailed match inspection between shipment and truck showing exact criteria breakdown', async () => {
      const trucks = await request(app)
        .get(`/api/v1/matching/shipments/${postedShipmentId}/trucks`)
        .set('Authorization', `Bearer ${tokenShipper1}`);
      const truckId = trucks.body.data.matches[0].truckId;

      const res = await request(app)
        .get(`/api/v1/matching/shipments/${postedShipmentId}/trucks/${truckId}`)
        .set('Authorization', `Bearer ${tokenShipper1}`);

      expect(res.status).toBe(200);
      expect(res.body.data.compatible).toBe(true);
      expect(res.body.data.deadheadDistanceKm).toBeLessThanOrEqual(5);
      expect(res.body.data.capacityMetrics.shipmentWeightTonnes).toBe(4);
      expect(res.body.data.capacityMetrics.truckAvailableCapacityTonnes).toBe(8);
      expect(res.body.data.capacityMetrics.utilizationAfterPickupPercent).toBe(40);
    });

    it('rejects truck matching queries for non-POSTED shipments (returns 400)', async () => {
      // Create DRAFT shipment
      const draftRes = await request(app)
        .post('/api/v1/shipments')
        .set('Authorization', `Bearer ${tokenShipper1}`)
        .send({ ...baseShipmentPayload, status: 'DRAFT' });

      const res = await request(app)
        .get(`/api/v1/matching/shipments/${draftRes.body.data.id}/trucks`)
        .set('Authorization', `Bearer ${tokenShipper1}`);

      expect(res.status).toBe(400);
      expect(res.body.error).toContain("Only shipments in 'POSTED' status can be matched");
    });

    it('enforces hazmat certification requirement for hazardous shipments', async () => {
      // Create HAZARDOUS shipment
      const hazmatRes = await request(app)
        .post('/api/v1/shipments')
        .set('Authorization', `Bearer ${tokenShipper1}`)
        .send({
          ...baseShipmentPayload,
          title: 'Industrial Solvent Drums',
          category: 'HAZARDOUS',
          requiredTruckType: 'ANY',
        });

      const res = await request(app)
        .get(`/api/v1/matching/shipments/${hazmatRes.body.data.id}/trucks`)
        .set('Authorization', `Bearer ${tokenShipper1}`);

      expect(res.status).toBe(200);
      // Neither Truck 1 nor Truck 2 have hazmatCertified: true
      expect(res.body.data.totalMatches).toBe(0);
    });

    it('enforces refrigeration requirement for temperature-controlled cargo', async () => {
      const reeferRes = await request(app)
        .post('/api/v1/shipments')
        .set('Authorization', `Bearer ${tokenShipper1}`)
        .send({
          ...baseShipmentPayload,
          title: 'Frozen Vaccines',
          category: 'PHARMACEUTICAL',
          requiresTemperatureControl: true,
          temperatureMin: 2,
          temperatureMax: 8,
          requiredTruckType: 'ANY',
        });

      const res = await request(app)
        .get(`/api/v1/matching/shipments/${reeferRes.body.data.id}/trucks`)
        .set('Authorization', `Bearer ${tokenShipper1}`);

      expect(res.status).toBe(200);
      expect(res.body.data.totalMatches).toBe(0);
    });

    it('sanitizes driver phone and private contacts from public match results', async () => {
      const res = await request(app)
        .get(`/api/v1/matching/shipments/${postedShipmentId}/trucks`)
        .set('Authorization', `Bearer ${tokenShipper1}`);

      expect(res.status).toBe(200);
      for (const m of res.body.data.matches) {
        expect(m.driverPhone).toBeUndefined();
      }
    });

    it('returns empty array cleanly when no trucks match criteria', async () => {
      // Giant 80 Tonne shipment
      const hugeRes = await request(app)
        .post('/api/v1/shipments')
        .set('Authorization', `Bearer ${tokenShipper1}`)
        .send({
          ...baseShipmentPayload,
          weightKg: 80000,
        });

      const res = await request(app)
        .get(`/api/v1/matching/shipments/${hugeRes.body.data.id}/trucks`)
        .set('Authorization', `Bearer ${tokenShipper1}`);

      expect(res.status).toBe(200);
      expect(res.body.data.totalMatches).toBe(0);
      expect(res.body.data.matches).toEqual([]);
    });
  });

  // ─── 2. Shipment Consolidation Engine Tests ─────────────────────────

  describe('2. Stage 2 — Shipment Consolidation Engine', () => {
    let targetShipmentId: string;
    let compatibleShipmentId: string;
    let distantShipmentId: string;
    let hazmatShipmentId: string;

    beforeEach(async () => {
      // 1. Target Shipment: Delhi to Jaipur (4T, Electronics)
      const s1 = await request(app)
        .post('/api/v1/shipments')
        .set('Authorization', `Bearer ${tokenShipper1}`)
        .send(baseShipmentPayload);
      targetShipmentId = s1.body.data.id;

      // 2. Compatible Candidate: Gurugram to Jaipur (3T, General Cargo, same corridor, nearby pickup & delivery)
      const s2 = await request(app)
        .post('/api/v1/shipments')
        .set('Authorization', `Bearer ${tokenShipper2}`)
        .send({
          ...baseShipmentPayload,
          title: 'Gurugram to Jaipur Auto Spares',
          goodsDescription: 'Automotive replacement filters',
          category: 'GENERAL_CARGO',
          pickupCity: 'Gurugram',
          pickupLat: 28.4595,
          pickupLng: 77.0266, // ~30km from Delhi
          deliveryCity: 'Jaipur',
          deliveryLat: 26.9124,
          deliveryLng: 75.7873,
          weightKg: 3000, // 3T
        });
      compatibleShipmentId = s2.body.data.id;

      // 3. Incompatible Route Candidate: Kolkata to Ranchi (> 1000km away)
      const s3 = await request(app)
        .post('/api/v1/shipments')
        .set('Authorization', `Bearer ${tokenShipper2}`)
        .send({
          ...baseShipmentPayload,
          title: 'Kolkata to Ranchi Steel',
          pickupCity: 'Kolkata',
          pickupLat: 22.5726,
          pickupLng: 88.3639,
          deliveryCity: 'Ranchi',
          deliveryLat: 23.3441,
          deliveryLng: 85.3096,
          weightKg: 2000,
        });
      distantShipmentId = s3.body.data.id;

      // 4. Incompatible Cargo Candidate: Delhi to Jaipur but HAZARDOUS
      const s4 = await request(app)
        .post('/api/v1/shipments')
        .set('Authorization', `Bearer ${tokenShipper2}`)
        .send({
          ...baseShipmentPayload,
          title: 'Delhi to Jaipur Industrial Flammables',
          goodsDescription: 'Industrial flammable chemical compounds',
          category: 'HAZARDOUS',
          weightKg: 2000,
        });
      hazmatShipmentId = s4.body.data.id;
    });

    it('identifies compatible shipments on the same corridor for shared-load consolidation', async () => {
      const res = await request(app)
        .get(`/api/v1/matching/shipments/${targetShipmentId}/consolidations`)
        .set('Authorization', `Bearer ${tokenShipper1}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.totalOpportunities).toBe(1);

      const match = res.body.data.opportunities[0];
      expect(match.candidateShipmentId).toBe(compatibleShipmentId);
      expect(match.combinedMetrics.combinedWeightKg).toBe(7000); // 4T + 3T = 7T
      expect(match.combinedMetrics.combinedWeightTonnes).toBe(7);
      expect(match.routeAnalysis.detourKm).toBeLessThan(100);
      expect(match.routeAnalysis.efficiencyGainPercent).toBeGreaterThan(0);
      expect(match.consolidationScore).toBeGreaterThan(50);
    });

    it('excludes incompatible cargo (hazardous goods) from consolidation', async () => {
      const res = await request(app)
        .get(`/api/v1/matching/shipments/${targetShipmentId}/consolidations`)
        .set('Authorization', `Bearer ${tokenShipper1}`);

      expect(res.status).toBe(200);
      const candidateIds = res.body.data.opportunities.map((o: any) => o.candidateShipmentId);
      expect(candidateIds).not.toContain(hazmatShipmentId);
    });

    it('excludes geographically divergent shipments with excessive detours', async () => {
      const res = await request(app)
        .get(`/api/v1/matching/shipments/${targetShipmentId}/consolidations`)
        .set('Authorization', `Bearer ${tokenShipper1}`);

      expect(res.status).toBe(200);
      const candidateIds = res.body.data.opportunities.map((o: any) => o.candidateShipmentId);
      expect(candidateIds).not.toContain(distantShipmentId);
    });

    it('sanitizes private contact information of other shippers in consolidation list', async () => {
      const res = await request(app)
        .get(`/api/v1/matching/shipments/${targetShipmentId}/consolidations`)
        .set('Authorization', `Bearer ${tokenShipper1}`);

      expect(res.status).toBe(200);
      for (const opp of res.body.data.opportunities) {
        expect(opp.pickupContactPhone).toBeUndefined();
        expect(opp.deliveryContactPhone).toBeUndefined();
        expect(opp.pickupContactName).toBeUndefined();
        expect(opp.deliveryContactName).toBeUndefined();
      }
    });

    it('evaluates multi-shipment consolidation group and checks capacity fit against candidate truck', async () => {
      // Create a 10T truck in Delhi
      const truckRes = await request(app)
        .post('/api/v1/trucks')
        .set('Authorization', `Bearer ${tokenFleetManager}`)
        .send({
          registrationNumber: 'DL01HH8888',
          truckType: 'CONTAINER',
          capacityTonnes: 10,
          availableCapacityTonnes: 10,
          currentCity: 'Delhi',
          currentLat: 28.6139,
          currentLng: 77.2090,
          status: 'AVAILABLE',
          companyId: 'c0000000-0000-4000-a000-000000000001',
        });
      const truckId = truckRes.body.data.id;

      // Group: Shipment 1 (4T) + Shipment 2 (3T) = 7T total in a 10T truck
      const res = await request(app)
        .post('/api/v1/matching/consolidations/evaluate')
        .set('Authorization', `Bearer ${tokenShipper1}`)
        .send({
          shipmentIds: [targetShipmentId, compatibleShipmentId],
          truckId,
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.shipmentsCount).toBe(2);
      expect(res.body.data.combinedMetrics.totalWeightKg).toBe(7000);
      expect(res.body.data.combinedMetrics.totalWeightTonnes).toBe(7);
      expect(res.body.data.cargoFeasibility.compatible).toBe(true);
      expect(res.body.data.truckEvaluation.fitsTruck).toBe(true);
      expect(res.body.data.truckEvaluation.usedCapacityTonnes).toBe(7);
      expect(res.body.data.truckEvaluation.remainingCapacityTonnes).toBe(3);
      expect(res.body.data.truckEvaluation.utilizationPercent).toBe(70);
      expect(res.body.data.warnings).toEqual([]);
    });

    it('flags warning when combined consolidation group exceeds truck capacity', async () => {
      // Create a small 5T truck
      const truckRes = await request(app)
        .post('/api/v1/trucks')
        .set('Authorization', `Bearer ${tokenFleetManager}`)
        .send({
          registrationNumber: 'DL01II9999',
          truckType: 'CONTAINER',
          capacityTonnes: 5,
          availableCapacityTonnes: 5, // 5T capacity < 7T combined
          currentCity: 'Delhi',
          currentLat: 28.6139,
          currentLng: 77.2090,
          status: 'AVAILABLE',
          companyId: 'c0000000-0000-4000-a000-000000000001',
        });
      const truckId = truckRes.body.data.id;

      const res = await request(app)
        .post('/api/v1/matching/consolidations/evaluate')
        .set('Authorization', `Bearer ${tokenShipper1}`)
        .send({
          shipmentIds: [targetShipmentId, compatibleShipmentId],
          truckId,
        });

      expect(res.status).toBe(200);
      expect(res.body.data.truckEvaluation.fitsTruck).toBe(false);
      expect(res.body.data.warnings.length).toBeGreaterThan(0);
      expect(res.body.data.warnings[0]).toContain('exceeds truck available capacity');
    });

    it('flags incompatibility when group combines hazardous cargo with non-hazardous commodities', async () => {
      const res = await request(app)
        .post('/api/v1/matching/consolidations/evaluate')
        .set('Authorization', `Bearer ${tokenShipper1}`)
        .send({
          shipmentIds: [targetShipmentId, hazmatShipmentId],
        });

      expect(res.status).toBe(200);
      expect(res.body.data.cargoFeasibility.compatible).toBe(false);
      expect(res.body.data.cargoFeasibility.incompatiblePairs.length).toBe(1);
      expect(res.body.data.cargoFeasibility.incompatiblePairs[0].reason).toContain('Hazardous cargo');
    });

    it('rejects consolidation evaluation on non-existent or unposted shipments', async () => {
      const res = await request(app)
        .post('/api/v1/matching/consolidations/evaluate')
        .set('Authorization', `Bearer ${tokenShipper1}`)
        .send({
          shipmentIds: [targetShipmentId, '00000000-0000-0000-0000-000000000000'],
        });

      expect(res.status).toBe(404);
    });

    it('blocks unauthorized shippers from requesting consolidation for other users shipments', async () => {
      const res = await request(app)
        .get(`/api/v1/matching/shipments/${targetShipmentId}/consolidations`)
        .set('Authorization', `Bearer ${tokenShipper2}`); // Shipper 2 cannot inspect Shipper 1's shipment

      expect(res.status).toBe(403);
    });
  });
});
