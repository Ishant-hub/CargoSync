-- CreateEnum
CREATE TYPE "TruckStatus" AS ENUM ('AVAILABLE', 'ON_TRIP', 'MAINTENANCE', 'INACTIVE');

-- CreateTable
CREATE TABLE "Truck" (
    "id" TEXT NOT NULL,
    "registrationNumber" TEXT NOT NULL,
    "truckType" "TruckType" NOT NULL DEFAULT 'OPEN_BODY',
    "capacityTonnes" DOUBLE PRECISION NOT NULL,
    "availableCapacityTonnes" DOUBLE PRECISION NOT NULL,
    "volumeCapacityCbm" DOUBLE PRECISION,
    "lengthMeters" DOUBLE PRECISION,
    "widthMeters" DOUBLE PRECISION,
    "heightMeters" DOUBLE PRECISION,
    "status" "TruckStatus" NOT NULL DEFAULT 'AVAILABLE',
    "currentCity" TEXT NOT NULL,
    "currentState" TEXT,
    "currentLat" DOUBLE PRECISION NOT NULL,
    "currentLng" DOUBLE PRECISION NOT NULL,
    "destinationCity" TEXT,
    "destinationLat" DOUBLE PRECISION,
    "destinationLng" DOUBLE PRECISION,
    "availableFrom" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "availableUntil" TIMESTAMP(3),
    "hasRefrigeration" BOOLEAN NOT NULL DEFAULT false,
    "hasLiftgate" BOOLEAN NOT NULL DEFAULT false,
    "hasGpsTracking" BOOLEAN NOT NULL DEFAULT false,
    "hazmatCertified" BOOLEAN NOT NULL DEFAULT false,
    "temperatureMin" DOUBLE PRECISION,
    "temperatureMax" DOUBLE PRECISION,
    "driverName" TEXT,
    "driverPhone" TEXT,
    "ownerId" TEXT,
    "companyId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Truck_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Truck_registrationNumber_key" ON "Truck"("registrationNumber");
CREATE INDEX "Truck_truckType_idx" ON "Truck"("truckType");
CREATE INDEX "Truck_status_idx" ON "Truck"("status");
CREATE INDEX "Truck_companyId_idx" ON "Truck"("companyId");
CREATE INDEX "Truck_ownerId_idx" ON "Truck"("ownerId");
CREATE INDEX "Truck_currentCity_idx" ON "Truck"("currentCity");
CREATE INDEX "Truck_availableFrom_idx" ON "Truck"("availableFrom");

-- AddForeignKey
ALTER TABLE "Truck" ADD CONSTRAINT "Truck_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Truck" ADD CONSTRAINT "Truck_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE;

