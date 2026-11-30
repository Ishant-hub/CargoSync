-- CreateEnum
CREATE TYPE "ShipmentStatus" AS ENUM ('DRAFT', 'POSTED', 'BOOKED', 'IN_TRANSIT', 'DELIVERED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "ShipmentCategory" AS ENUM ('GENERAL_CARGO', 'PERISHABLE', 'FRAGILE', 'HAZARDOUS', 'ELECTRONICS', 'HEAVY_MACHINERY', 'AGRICULTURE', 'TEXTILES', 'PHARMACEUTICAL', 'OTHER');

-- CreateEnum
CREATE TYPE "TruckType" AS ENUM ('OPEN_BODY', 'CONTAINER', 'TRAILER', 'TANKER', 'REFRIGERATED', 'FLATBED', 'ANY');

-- CreateTable
CREATE TABLE "Shipment" (
    "id" TEXT NOT NULL,
    "shipmentNumber" TEXT NOT NULL,
    "title" TEXT,
    "goodsDescription" TEXT NOT NULL,
    "category" "ShipmentCategory" NOT NULL DEFAULT 'GENERAL_CARGO',
    "status" "ShipmentStatus" NOT NULL DEFAULT 'DRAFT',
    "pickupAddress" TEXT NOT NULL,
    "pickupCity" TEXT NOT NULL,
    "pickupState" TEXT,
    "pickupPincode" TEXT,
    "pickupLat" DOUBLE PRECISION NOT NULL,
    "pickupLng" DOUBLE PRECISION NOT NULL,
    "pickupContactName" TEXT NOT NULL,
    "pickupContactPhone" TEXT NOT NULL,
    "pickupWindowStart" TIMESTAMP(3) NOT NULL,
    "pickupWindowEnd" TIMESTAMP(3) NOT NULL,
    "deliveryAddress" TEXT NOT NULL,
    "deliveryCity" TEXT NOT NULL,
    "deliveryState" TEXT,
    "deliveryPincode" TEXT,
    "deliveryLat" DOUBLE PRECISION NOT NULL,
    "deliveryLng" DOUBLE PRECISION NOT NULL,
    "deliveryContactName" TEXT NOT NULL,
    "deliveryContactPhone" TEXT NOT NULL,
    "deliveryWindowStart" TIMESTAMP(3),
    "deliveryWindowEnd" TIMESTAMP(3) NOT NULL,
    "weightKg" DOUBLE PRECISION NOT NULL,
    "quantity" INTEGER,
    "volumeCbm" DOUBLE PRECISION,
    "lengthCm" DOUBLE PRECISION,
    "widthCm" DOUBLE PRECISION,
    "heightCm" DOUBLE PRECISION,
    "requiredTruckType" "TruckType" NOT NULL DEFAULT 'ANY',
    "requiredCapacityTonnes" DOUBLE PRECISION,
    "specialInstructions" TEXT,
    "fragile" BOOLEAN NOT NULL DEFAULT false,
    "requiresTemperatureControl" BOOLEAN NOT NULL DEFAULT false,
    "temperatureMin" DOUBLE PRECISION,
    "temperatureMax" DOUBLE PRECISION,
    "estimatedPrice" DOUBLE PRECISION,
    "currency" TEXT NOT NULL DEFAULT 'INR',
    "cancelledAt" TIMESTAMP(3),
    "cancellationReason" TEXT,
    "shipperId" TEXT NOT NULL,
    "companyId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Shipment_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Shipment_shipmentNumber_key" ON "Shipment"("shipmentNumber");
CREATE INDEX "Shipment_shipperId_idx" ON "Shipment"("shipperId");
CREATE INDEX "Shipment_companyId_idx" ON "Shipment"("companyId");
CREATE INDEX "Shipment_status_idx" ON "Shipment"("status");
CREATE INDEX "Shipment_category_idx" ON "Shipment"("category");
CREATE INDEX "Shipment_pickupCity_idx" ON "Shipment"("pickupCity");
CREATE INDEX "Shipment_deliveryCity_idx" ON "Shipment"("deliveryCity");
CREATE INDEX "Shipment_createdAt_idx" ON "Shipment"("createdAt");

-- AddForeignKey
ALTER TABLE "Shipment" ADD CONSTRAINT "Shipment_shipperId_fkey" FOREIGN KEY ("shipperId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Shipment" ADD CONSTRAINT "Shipment_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE;

