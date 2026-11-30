import { prisma } from '../../config/prisma';
import { AppError } from '../../middlewares/error.middleware';
import { calculateHaversineDistanceKm } from '../../utils/distance';
import { ConsolidationQuery, EvaluateConsolidationInput } from './matching.schema';

export interface ActorContext {
  userId: string;
  role: string;
  companyRole?: string | null;
  companyId?: string | null;
}

export interface CargoCompatibilityCheck {
  compatible: boolean;
  reason?: string;
}

/**
 * Checks if two cargo categories can be safely consolidated into a shared vehicle.
 */
export function checkCargoCompatibility(categoryA: string, categoryB: string): CargoCompatibilityCheck {
  if (categoryA === categoryB) {
    return { compatible: true };
  }

  // Hazardous cargo separation
  if (categoryA === 'HAZARDOUS' || categoryB === 'HAZARDOUS') {
    return {
      compatible: false,
      reason: 'Hazardous cargo cannot be consolidated with general, consumable, or fragile freight due to regulatory compliance and safety protocols.',
    };
  }

  // Sanitary / Food / Pharma separation from industrial heavy goods
  const sensitiveFoodPharma = ['PERISHABLE', 'PHARMACEUTICAL', 'AGRICULTURE'];
  const industrialCoarse = ['HEAVY_MACHINERY'];

  if (
    (sensitiveFoodPharma.includes(categoryA) && industrialCoarse.includes(categoryB)) ||
    (sensitiveFoodPharma.includes(categoryB) && industrialCoarse.includes(categoryA))
  ) {
    return {
      compatible: false,
      reason: 'Consumables, agriculture, and pharmaceutical freight cannot be co-loaded with heavy industrial machinery.',
    };
  }

  // Fragile goods with Heavy Machinery
  if (
    (categoryA === 'FRAGILE' && categoryB === 'HEAVY_MACHINERY') ||
    (categoryB === 'FRAGILE' && categoryA === 'HEAVY_MACHINERY')
  ) {
    return {
      compatible: false,
      reason: 'Fragile cargo cannot be co-loaded with heavy machinery due to vibration and shifting damage risks.',
    };
  }

  return { compatible: true };
}

/**
 * Evaluates optimal sequence and detour distance for 2 shipments:
 * Target: P1 -> D1
 * Candidate: P2 -> D2
 */
export function calculateConsolidationRoute(
  p1: { lat: number; lng: number },
  d1: { lat: number; lng: number },
  p2: { lat: number; lng: number },
  d2: { lat: number; lng: number }
) {
  const directDist1 = calculateHaversineDistanceKm(p1.lat, p1.lng, d1.lat, d1.lng);
  const directDist2 = calculateHaversineDistanceKm(p2.lat, p2.lng, d2.lat, d2.lng);

  const originSeparationKm = calculateHaversineDistanceKm(p1.lat, p1.lng, p2.lat, p2.lng);
  const destinationSeparationKm = calculateHaversineDistanceKm(d1.lat, d1.lng, d2.lat, d2.lng);

  // Sequence A: P1 -> P2 -> D2 -> D1
  const tourA =
    calculateHaversineDistanceKm(p1.lat, p1.lng, p2.lat, p2.lng) +
    calculateHaversineDistanceKm(p2.lat, p2.lng, d2.lat, d2.lng) +
    calculateHaversineDistanceKm(d2.lat, d2.lng, d1.lat, d1.lng);

  // Sequence B: P1 -> P2 -> D1 -> D2
  const tourB =
    calculateHaversineDistanceKm(p1.lat, p1.lng, p2.lat, p2.lng) +
    calculateHaversineDistanceKm(p2.lat, p2.lng, d1.lat, d1.lng) +
    calculateHaversineDistanceKm(d1.lat, d1.lng, d2.lat, d2.lng);

  const optimalConsolidatedDist = Math.min(tourA, tourB);
  const optimalSequence =
    tourA <= tourB
      ? ['Pickup 1', 'Pickup 2', 'Delivery 2', 'Delivery 1']
      : ['Pickup 1', 'Pickup 2', 'Delivery 1', 'Delivery 2'];

  const combinedSeparateDist = directDist1 + directDist2;
  const detourKm = Math.max(0, Math.round((optimalConsolidatedDist - directDist1) * 100) / 100);
  const distanceSavedKm = Math.max(0, Math.round((combinedSeparateDist - optimalConsolidatedDist) * 100) / 100);
  const efficiencyGainPercent =
    combinedSeparateDist > 0
      ? Math.round((distanceSavedKm / combinedSeparateDist) * 100)
      : 0;

  return {
    directDist1,
    directDist2,
    originSeparationKm,
    destinationSeparationKm,
    optimalConsolidatedDist: Math.round(optimalConsolidatedDist * 100) / 100,
    optimalSequence,
    detourKm,
    distanceSavedKm,
    efficiencyGainPercent,
  };
}

export async function findConsolidationOpportunitiesForShipment(
  actor: ActorContext,
  shipmentId: string,
  query: ConsolidationQuery
) {
  const targetShipment = await prisma.shipment.findUnique({
    where: { id: shipmentId },
  });

  if (!targetShipment) {
    throw new AppError('Shipment not found', 404);
  }

  // Access control
  if (actor.role !== 'PLATFORM_ADMIN') {
    if (targetShipment.companyId) {
      const membership = await prisma.companyMembership.findFirst({
        where: { userId: actor.userId, companyId: targetShipment.companyId, status: 'ACTIVE' },
      });
      if (!membership && actor.role !== 'FLEET_MANAGER') {
        throw new AppError('You do not have access to this company shipment', 403);
      }
    } else if (targetShipment.shipperId !== actor.userId && actor.role !== 'FLEET_MANAGER') {
      throw new AppError('You do not have permission to view consolidation for this shipment', 403);
    }
  }

  // Must be in POSTED status
  if (targetShipment.status !== 'POSTED') {
    throw new AppError(
      `Consolidation is only available for 'POSTED' shipments. Current status: '${targetShipment.status}'`,
      400
    );
  }

  const {
    maxDetourKm = 200,
    maxOriginRadiusKm = 100,
    maxDestinationRadiusKm = 150,
    limit = 10,
  } = query;

  // Retrieve all other POSTED shipments
  const candidateShipments = await prisma.shipment.findMany({
    where: {
      status: 'POSTED',
      id: { not: targetShipment.id },
    },
  });

  const p1 = { lat: targetShipment.pickupLat, lng: targetShipment.pickupLng };
  const d1 = { lat: targetShipment.deliveryLat, lng: targetShipment.deliveryLng };

  const opportunities: any[] = [];

  for (const candidate of candidateShipments) {
    const reasons: string[] = [];

    // 1. Cargo Compatibility Check
    const cargoCheck = checkCargoCompatibility(targetShipment.category, candidate.category);
    if (!cargoCheck.compatible) {
      continue;
    }

    // 2. Temperature requirement compatibility
    if (targetShipment.requiresTemperatureControl !== candidate.requiresTemperatureControl) {
      continue;
    }
    if (
      targetShipment.requiresTemperatureControl &&
      candidate.requiresTemperatureControl
    ) {
      if (
        targetShipment.temperatureMax !== null &&
        candidate.temperatureMin !== null &&
        targetShipment.temperatureMax < candidate.temperatureMin
      ) {
        continue;
      }
    }

    const p2 = { lat: candidate.pickupLat, lng: candidate.pickupLng };
    const d2 = { lat: candidate.deliveryLat, lng: candidate.deliveryLng };

    // 3. Route Geometry & Detour
    const route = calculateConsolidationRoute(p1, d1, p2, d2);

    if (route.originSeparationKm > maxOriginRadiusKm) {
      continue;
    }
    if (route.destinationSeparationKm > maxDestinationRadiusKm) {
      continue;
    }
    if (route.detourKm > maxDetourKm) {
      continue;
    }

    // 4. Timing Compatibility Check
    const pickupStart1 = new Date(targetShipment.pickupWindowStart).getTime();
    const pickupEnd1 = new Date(targetShipment.pickupWindowEnd).getTime();
    const pickupStart2 = new Date(candidate.pickupWindowStart).getTime();
    const pickupEnd2 = new Date(candidate.pickupWindowEnd).getTime();

    // Max allowed pickup start difference: 24 hours
    const pickupOffsetHours = Math.abs(pickupStart1 - pickupStart2) / (1000 * 3600);
    if (pickupOffsetHours > 24) {
      continue;
    }

    // Scoring Engine for Consolidation (0 - 100)
    // A. Route Alignment Score: 40%
    const routeScore = Math.max(0, Math.round(100 - (route.detourKm / Math.max(50, route.directDist1)) * 100));

    // B. Timing Alignment Score: 30%
    const timingScore = Math.max(20, Math.round(100 - pickupOffsetHours * 3));

    // C. Capacity Utilization Benefit: 30%
    const combinedWeightKg = targetShipment.weightKg + candidate.weightKg;
    const combinedWeightTonnes = combinedWeightKg / 1000;
    const capacityScore = Math.min(100, Math.round((route.efficiencyGainPercent / 40) * 100));

    const totalConsolidationScore = Math.round(routeScore * 0.4 + timingScore * 0.3 + capacityScore * 0.3);

    let matchGrade: 'EXCELLENT' | 'GOOD' | 'FAIR' = 'FAIR';
    if (totalConsolidationScore >= 80) matchGrade = 'EXCELLENT';
    else if (totalConsolidationScore >= 60) matchGrade = 'GOOD';

    // Financial Shared-Load Savings Estimation (~20% proportional sharing)
    const combinedPrice = (targetShipment.estimatedPrice || 0) + (candidate.estimatedPrice || 0);
    const estimatedSavingsInr = combinedPrice > 0 ? Math.round(combinedPrice * (route.efficiencyGainPercent / 100) * 0.7) : 0;

    reasons.push(`Corridor efficiency gain: ${route.efficiencyGainPercent}%`);
    reasons.push(`Origin cluster: ${route.originSeparationKm} km apart`);
    reasons.push(`Destination cluster: ${route.destinationSeparationKm} km apart`);

    // Sanitize candidate info: mask private contact details
    opportunities.push({
      candidateShipmentId: candidate.id,
      candidateShipmentNumber: candidate.shipmentNumber,
      candidateTitle: candidate.title,
      candidateCategory: candidate.category,
      candidateWeightKg: candidate.weightKg,
      candidateVolumeCbm: candidate.volumeCbm,
      pickupCity: candidate.pickupCity,
      deliveryCity: candidate.deliveryCity,
      pickupWindowStart: candidate.pickupWindowStart,
      deliveryWindowEnd: candidate.deliveryWindowEnd,

      combinedMetrics: {
        combinedWeightKg,
        combinedWeightTonnes,
        combinedVolumeCbm: (targetShipment.volumeCbm || 0) + (candidate.volumeCbm || 0) || null,
        estimatedSavingsInr,
        suggestedTruckCapacityTonnes: Math.ceil(combinedWeightTonnes * 1.15),
      },
      routeAnalysis: {
        detourKm: route.detourKm,
        originSeparationKm: route.originSeparationKm,
        destinationSeparationKm: route.destinationSeparationKm,
        distanceSavedKm: route.distanceSavedKm,
        efficiencyGainPercent: route.efficiencyGainPercent,
        suggestedSequence: route.optimalSequence,
      },
      consolidationScore: totalConsolidationScore,
      matchGrade,
      reasons,
    });
  }

  // Sort by consolidation score descending
  opportunities.sort((a, b) => b.consolidationScore - a.consolidationScore);

  return {
    targetShipment: {
      id: targetShipment.id,
      shipmentNumber: targetShipment.shipmentNumber,
      pickupCity: targetShipment.pickupCity,
      deliveryCity: targetShipment.deliveryCity,
      weightKg: targetShipment.weightKg,
      category: targetShipment.category,
    },
    totalOpportunities: opportunities.length,
    opportunities: opportunities.slice(0, limit),
  };
}

export async function getConsolidationDetails(
  actor: ActorContext,
  shipmentId: string,
  candidateId: string
) {
  const target = await prisma.shipment.findUnique({ where: { id: shipmentId } });
  if (!target) throw new AppError('Target shipment not found', 404);

  const candidate = await prisma.shipment.findUnique({ where: { id: candidateId } });
  if (!candidate) throw new AppError('Candidate shipment not found', 404);

  const cargoCheck = checkCargoCompatibility(target.category, candidate.category);

  const p1 = { lat: target.pickupLat, lng: target.pickupLng };
  const d1 = { lat: target.deliveryLat, lng: target.deliveryLng };
  const p2 = { lat: candidate.pickupLat, lng: candidate.pickupLng };
  const d2 = { lat: candidate.deliveryLat, lng: candidate.deliveryLng };

  const route = calculateConsolidationRoute(p1, d1, p2, d2);
  const combinedWeightKg = target.weightKg + candidate.weightKg;

  return {
    targetShipment: {
      id: target.id,
      shipmentNumber: target.shipmentNumber,
      pickupCity: target.pickupCity,
      deliveryCity: target.deliveryCity,
      weightKg: target.weightKg,
      category: target.category,
    },
    candidateShipment: {
      id: candidate.id,
      shipmentNumber: candidate.shipmentNumber,
      pickupCity: candidate.pickupCity,
      deliveryCity: candidate.deliveryCity,
      weightKg: candidate.weightKg,
      category: candidate.category,
    },
    cargoCompatibility: cargoCheck,
    combinedWeightKg,
    combinedWeightTonnes: combinedWeightKg / 1000,
    routeAnalysis: route,
  };
}

export async function evaluateConsolidationGroup(
  actor: ActorContext,
  input: EvaluateConsolidationInput
) {
  const { shipmentIds, truckId } = input;

  const shipments = await prisma.shipment.findMany({
    where: { id: { in: shipmentIds } },
  });

  if (shipments.length !== shipmentIds.length) {
    throw new AppError('One or more specified shipments could not be found', 404);
  }

  // Verify all shipments are POSTED
  const invalidStatuses = shipments.filter((s) => s.status !== 'POSTED');
  if (invalidStatuses.length > 0) {
    throw new AppError(
      `Cannot consolidate shipments not in POSTED status. Found statuses: ${invalidStatuses.map((s) => s.status).join(', ')}`,
      400
    );
  }

  // Check pairwise cargo compatibility
  const incompatiblePairs: Array<{ pair: string[]; reason: string }> = [];
  for (let i = 0; i < shipments.length; i++) {
    for (let j = i + 1; j < shipments.length; j++) {
      const check = checkCargoCompatibility(shipments[i].category, shipments[j].category);
      if (!check.compatible) {
        incompatiblePairs.push({
          pair: [shipments[i].shipmentNumber, shipments[j].shipmentNumber],
          reason: check.reason || 'Incompatible cargo categories',
        });
      }
    }
  }

  const combinedWeightKg = shipments.reduce((sum, s) => sum + s.weightKg, 0);
  const combinedWeightTonnes = combinedWeightKg / 1000;
  const combinedVolumeCbm = shipments.reduce((sum, s) => sum + (s.volumeCbm || 0), 0);

  let truckEvaluation: any = null;
  let fitsTruck = true;
  const warnings: string[] = [];

  if (truckId) {
    const truck = await prisma.truck.findUnique({ where: { id: truckId } });
    if (!truck) throw new AppError('Specified truck not found', 404);

    if (truck.availableCapacityTonnes < combinedWeightTonnes) {
      fitsTruck = false;
      warnings.push(
        `Combined weight (${combinedWeightTonnes.toFixed(2)}T) exceeds truck available capacity (${truck.availableCapacityTonnes.toFixed(2)}T)`
      );
    }

    if (truck.volumeCapacityCbm && combinedVolumeCbm > truck.volumeCapacityCbm) {
      fitsTruck = false;
      warnings.push(
        `Combined volume (${combinedVolumeCbm.toFixed(1)} cbm) exceeds truck volume capacity (${truck.volumeCapacityCbm.toFixed(1)} cbm)`
      );
    }

    truckEvaluation = {
      truckId: truck.id,
      registrationNumber: truck.registrationNumber,
      capacityTonnes: truck.capacityTonnes,
      availableCapacityTonnes: truck.availableCapacityTonnes,
      usedCapacityTonnes: combinedWeightTonnes,
      remainingCapacityTonnes: Math.max(0, truck.availableCapacityTonnes - combinedWeightTonnes),
      utilizationPercent: Math.min(100, Math.round((combinedWeightTonnes / truck.capacityTonnes) * 100)),
      fitsTruck,
    };
  }

  return {
    shipmentsCount: shipments.length,
    shipments: shipments.map((s) => ({
      id: s.id,
      shipmentNumber: s.shipmentNumber,
      category: s.category,
      weightKg: s.weightKg,
      pickupCity: s.pickupCity,
      deliveryCity: s.deliveryCity,
    })),
    combinedMetrics: {
      totalWeightKg: combinedWeightKg,
      totalWeightTonnes: combinedWeightTonnes,
      totalVolumeCbm: combinedVolumeCbm || null,
    },
    cargoFeasibility: {
      compatible: incompatiblePairs.length === 0,
      incompatiblePairs,
    },
    truckEvaluation,
    warnings,
  };
}

