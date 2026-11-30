import { prisma } from '../../config/prisma';
import { AppError } from '../../middlewares/error.middleware';
import { calculateHaversineDistanceKm } from '../../utils/distance';
import { MatchingTrucksQuery } from './matching.schema';

export interface ActorContext {
  userId: string;
  role: string;
  companyRole?: string | null;
  companyId?: string | null;
}

export interface MatchScoreBreakdown {
  capacityFitScore: number;
  proximityScore: number;
  timingScore: number;
  equipmentScore: number;
}

export interface TruckMatchResult {
  truckId: string;
  registrationNumber: string;
  truckType: string;
  capacityTonnes: number;
  availableCapacityTonnes: number;
  currentCity: string;
  deadheadDistanceKm: number;
  compatible: boolean;
  matchScore: number;
  matchGrade: 'EXCELLENT' | 'GOOD' | 'FAIR' | 'POOR';
  scoreBreakdown: MatchScoreBreakdown;
  reasons: string[];
  equipment: {
    hasRefrigeration: boolean;
    hasLiftgate: boolean;
    hasGpsTracking: boolean;
    hazmatCertified: boolean;
  };
}

export async function findMatchingTrucksForShipment(
  actor: ActorContext,
  shipmentId: string,
  query: MatchingTrucksQuery
) {
  const shipment = await prisma.shipment.findUnique({
    where: { id: shipmentId },
  });

  if (!shipment) {
    throw new AppError('Shipment not found', 404);
  }

  // Access control check
  if (actor.role !== 'PLATFORM_ADMIN') {
    if (shipment.companyId) {
      const membership = await prisma.companyMembership.findFirst({
        where: {
          userId: actor.userId,
          companyId: shipment.companyId,
          status: 'ACTIVE',
        },
      });
      // Allow company members or fleet managers
      if (!membership && actor.role !== 'FLEET_MANAGER') {
        throw new AppError('You do not have access to this company shipment', 403);
      }
    } else if (shipment.shipperId !== actor.userId && actor.role !== 'FLEET_MANAGER') {
      throw new AppError('You do not have permission to view matches for this shipment', 403);
    }
  }

  // Lifecycle check: Only POSTED shipments can be matched with trucks
  if (shipment.status !== 'POSTED') {
    throw new AppError(
      `Only shipments in 'POSTED' status can be matched with trucks. Current status: '${shipment.status}'`,
      400
    );
  }

  // Normalize weights
  const {
    maxDeadheadKm = 300,
    capacityWeight = 0.35,
    distanceWeight = 0.35,
    timingWeight = 0.20,
    featureWeight = 0.10,
    limit = 10,
  } = query;

  const totalWeight = capacityWeight + distanceWeight + timingWeight + featureWeight || 1;
  const wCap = capacityWeight / totalWeight;
  const wDist = distanceWeight / totalWeight;
  const wTime = timingWeight / totalWeight;
  const wFeat = featureWeight / totalWeight;

  // Retrieve eligible trucks (AVAILABLE or ON_TRIP with remaining capacity)
  const candidateTrucks = await prisma.truck.findMany({
    where: {
      status: { in: ['AVAILABLE', 'ON_TRIP'] },
    },
  });

  const shipmentWeightTonnes = shipment.weightKg / 1000;
  const matches: TruckMatchResult[] = [];

  for (const truck of candidateTrucks) {
    const reasons: string[] = [];
    let isHardCompatible = true;

    // 1. Capacity boundary
    if (truck.availableCapacityTonnes < shipmentWeightTonnes) {
      isHardCompatible = false;
      reasons.push(
        `Insufficient capacity: requires ${shipmentWeightTonnes.toFixed(2)}T, truck has ${truck.availableCapacityTonnes.toFixed(2)}T available`
      );
    }

    // 2. Truck Type compatibility
    if (shipment.requiredTruckType !== 'ANY' && truck.truckType !== shipment.requiredTruckType) {
      // Refrigerated can carry general cargo in enclosed body
      const isReeferFallback =
        truck.truckType === 'REFRIGERATED' && ['CONTAINER', 'OPEN_BODY'].includes(shipment.requiredTruckType);
      if (!isReeferFallback) {
        isHardCompatible = false;
        reasons.push(
          `Truck type '${truck.truckType}' is incompatible with required '${shipment.requiredTruckType}'`
        );
      }
    }

    // 3. Refrigeration requirement
    if (shipment.requiresTemperatureControl && !truck.hasRefrigeration) {
      isHardCompatible = false;
      reasons.push('Shipment requires temperature control, but truck lacks refrigeration equipment');
    }

    // 4. Hazmat certification
    if (shipment.category === 'HAZARDOUS' && !truck.hazmatCertified) {
      isHardCompatible = false;
      reasons.push('Shipment contains hazardous cargo, but truck is not hazmat certified');
    }

    // 5. Geographic proximity / Deadhead
    const deadheadKm = calculateHaversineDistanceKm(
      truck.currentLat,
      truck.currentLng,
      shipment.pickupLat,
      shipment.pickupLng
    );

    if (deadheadKm > maxDeadheadKm) {
      isHardCompatible = false;
      reasons.push(
        `Deadhead distance of ${deadheadKm} km exceeds maximum search threshold of ${maxDeadheadKm} km`
      );
    }

    // 6. Timing compatibility
    const truckAvailableFrom = new Date(truck.availableFrom);
    const pickupWindowStart = new Date(shipment.pickupWindowStart);
    const pickupWindowEnd = new Date(shipment.pickupWindowEnd);

    if (truckAvailableFrom > pickupWindowEnd) {
      isHardCompatible = false;
      reasons.push(
        `Truck becomes available after pickup window closes (${truckAvailableFrom.toISOString()} > ${pickupWindowEnd.toISOString()})`
      );
    }

    if (truck.availableUntil && new Date(truck.availableUntil) < pickupWindowStart) {
      isHardCompatible = false;
      reasons.push('Truck availability window terminates before shipment pickup starts');
    }

    if (!isHardCompatible) {
      continue;
    }

    // ─── Soft Scoring Engine (0 - 100) ───────────────────────────────

    // A. Capacity Fit Score (Optimal is 45% - 95% utilization of available capacity)
    const utilizationRatio = shipmentWeightTonnes / truck.availableCapacityTonnes;
    let capacityFitScore = 100;
    if (utilizationRatio >= 0.45 && utilizationRatio <= 0.95) {
      capacityFitScore = 100;
      reasons.push('Optimal capacity utilization fit');
    } else if (utilizationRatio < 0.45) {
      capacityFitScore = Math.max(40, Math.round(50 + utilizationRatio * 50));
      reasons.push(`Partial capacity fill (${Math.round(utilizationRatio * 100)}%)`);
    } else {
      capacityFitScore = 95;
      reasons.push('Near maximum capacity utilization');
    }

    // B. Proximity Score (Closer = Higher)
    const proximityScore = Math.max(0, Math.round(100 - (deadheadKm / maxDeadheadKm) * 100));
    reasons.push(`Deadhead: ${deadheadKm} km from pickup (${truck.currentCity})`);

    // C. Schedule Alignment Score
    const hoursDifference = Math.abs(pickupWindowStart.getTime() - truckAvailableFrom.getTime()) / (1000 * 3600);
    const timingScore = Math.max(30, Math.round(100 - hoursDifference * 1.5));
    if (hoursDifference <= 6) {
      reasons.push('Immediate schedule readiness');
    }

    // D. Equipment & Capability Score
    let equipmentScore = 50;
    if (shipment.requiredTruckType !== 'ANY' && truck.truckType === shipment.requiredTruckType) {
      equipmentScore += 25;
    }
    if (truck.hasGpsTracking) equipmentScore += 15;
    if (truck.hasLiftgate) equipmentScore += 10;
    equipmentScore = Math.min(100, equipmentScore);

    // Composite Weighted Score
    const totalScore = Math.round(
      capacityFitScore * wCap +
        proximityScore * wDist +
        timingScore * wTime +
        equipmentScore * wFeat
    );

    let matchGrade: 'EXCELLENT' | 'GOOD' | 'FAIR' | 'POOR' = 'POOR';
    if (totalScore >= 85) matchGrade = 'EXCELLENT';
    else if (totalScore >= 70) matchGrade = 'GOOD';
    else if (totalScore >= 50) matchGrade = 'FAIR';

    matches.push({
      truckId: truck.id,
      registrationNumber: truck.registrationNumber,
      truckType: truck.truckType,
      capacityTonnes: truck.capacityTonnes,
      availableCapacityTonnes: truck.availableCapacityTonnes,
      currentCity: truck.currentCity,
      deadheadDistanceKm: deadheadKm,
      compatible: true,
      matchScore: totalScore,
      matchGrade,
      scoreBreakdown: {
        capacityFitScore,
        proximityScore,
        timingScore,
        equipmentScore,
      },
      reasons,
      equipment: {
        hasRefrigeration: truck.hasRefrigeration,
        hasLiftgate: truck.hasLiftgate,
        hasGpsTracking: truck.hasGpsTracking,
        hazmatCertified: truck.hazmatCertified,
      },
    });
  }

  // Sort descending by score, tie-break by deadhead proximity (closer truck first)
  matches.sort((a, b) => {
    if (b.matchScore !== a.matchScore) {
      return b.matchScore - a.matchScore;
    }
    return a.deadheadDistanceKm - b.deadheadDistanceKm;
  });
  const paginatedMatches = matches.slice(0, limit);

  return {
    shipment: {
      id: shipment.id,
      shipmentNumber: shipment.shipmentNumber,
      status: shipment.status,
      pickupCity: shipment.pickupCity,
      deliveryCity: shipment.deliveryCity,
      weightKg: shipment.weightKg,
      requiredTruckType: shipment.requiredTruckType,
    },
    scoringWeights: {
      capacityWeight: wCap,
      distanceWeight: wDist,
      timingWeight: wTime,
      featureWeight: wFeat,
    },
    totalMatches: matches.length,
    matches: paginatedMatches,
  };
}

export async function getDetailedTruckMatch(
  actor: ActorContext,
  shipmentId: string,
  truckId: string
) {
  const shipment = await prisma.shipment.findUnique({ where: { id: shipmentId } });
  if (!shipment) throw new AppError('Shipment not found', 404);

  const truck = await prisma.truck.findUnique({ where: { id: truckId } });
  if (!truck) throw new AppError('Truck not found', 404);

  // Evaluate compatibility
  const reasons: string[] = [];
  let compatible = true;

  const shipmentWeightTonnes = shipment.weightKg / 1000;
  if (truck.availableCapacityTonnes < shipmentWeightTonnes) {
    compatible = false;
    reasons.push(
      `Insufficient capacity: requires ${shipmentWeightTonnes.toFixed(2)}T, truck has ${truck.availableCapacityTonnes.toFixed(2)}T available`
    );
  }

  if (shipment.requiredTruckType !== 'ANY' && truck.truckType !== shipment.requiredTruckType) {
    compatible = false;
    reasons.push(`Truck type '${truck.truckType}' does not match required '${shipment.requiredTruckType}'`);
  }

  if (shipment.requiresTemperatureControl && !truck.hasRefrigeration) {
    compatible = false;
    reasons.push('Shipment requires temperature control, but truck lacks refrigeration');
  }

  if (shipment.category === 'HAZARDOUS' && !truck.hazmatCertified) {
    compatible = false;
    reasons.push('Shipment requires hazmat certification');
  }

  const deadheadKm = calculateHaversineDistanceKm(
    truck.currentLat,
    truck.currentLng,
    shipment.pickupLat,
    shipment.pickupLng
  );

  const directTripKm = calculateHaversineDistanceKm(
    shipment.pickupLat,
    shipment.pickupLng,
    shipment.deliveryLat,
    shipment.deliveryLng
  );

  return {
    shipmentId: shipment.id,
    shipmentNumber: shipment.shipmentNumber,
    shipmentStatus: shipment.status,
    truckId: truck.id,
    registrationNumber: truck.registrationNumber,
    truckType: truck.truckType,
    compatible,
    deadheadDistanceKm: deadheadKm,
    directTripDistanceKm: directTripKm,
    estimatedTotalTripKm: Math.round((deadheadKm + directTripKm) * 100) / 100,
    reasons: reasons.length > 0 ? reasons : ['All hard physical and timing constraints satisfied'],
    truckLocation: {
      city: truck.currentCity,
      state: truck.currentState,
      latitude: truck.currentLat,
      longitude: truck.currentLng,
    },
    capacityMetrics: {
      truckMaxCapacityTonnes: truck.capacityTonnes,
      truckAvailableCapacityTonnes: truck.availableCapacityTonnes,
      shipmentWeightTonnes,
      utilizationAfterPickupPercent: Math.min(
        100,
        Math.round((shipmentWeightTonnes / truck.capacityTonnes) * 100)
      ),
    },
  };
}

