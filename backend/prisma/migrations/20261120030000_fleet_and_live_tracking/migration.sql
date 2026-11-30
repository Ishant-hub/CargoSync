-- AlterTable
ALTER TABLE "Trip" ADD COLUMN "currentLat" DOUBLE PRECISION,
ADD COLUMN "currentLng" DOUBLE PRECISION,
ADD COLUMN "currentHeading" DOUBLE PRECISION,
ADD COLUMN "currentSpeed" DOUBLE PRECISION,
ADD COLUMN "currentAccuracy" DOUBLE PRECISION,
ADD COLUMN "lastLocationAt" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "TripLocation" (
    "id" TEXT NOT NULL,
    "tripId" TEXT NOT NULL,
    "latitude" DOUBLE PRECISION NOT NULL,
    "longitude" DOUBLE PRECISION NOT NULL,
    "heading" DOUBLE PRECISION,
    "speed" DOUBLE PRECISION,
    "accuracy" DOUBLE PRECISION,
    "timestamp" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TripLocation_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "TripLocation_tripId_timestamp_idx" ON "TripLocation"("tripId", "timestamp" DESC);

-- CreateIndex
CREATE INDEX "TripLocation_tripId_idx" ON "TripLocation"("tripId");

-- AddForeignKey
ALTER TABLE "TripLocation" ADD CONSTRAINT "TripLocation_tripId_fkey" FOREIGN KEY ("tripId") REFERENCES "Trip"("id") ON DELETE CASCADE ON UPDATE CASCADE;
