-- AlterTable: add geolocation columns to candidate_profiles (Nominatim/OSM geocoding)
ALTER TABLE "candidate_profiles" ADD COLUMN IF NOT EXISTS "latitude" DOUBLE PRECISION;
ALTER TABLE "candidate_profiles" ADD COLUMN IF NOT EXISTS "longitude" DOUBLE PRECISION;
