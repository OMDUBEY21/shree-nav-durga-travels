-- Manual rollback for this migration (Prisma does not run this file).
-- Removes only the flight tables; train reservation data is not touched.
DROP TABLE IF EXISTS "FlightPaxMember";
DROP TABLE IF EXISTS "FlightPaxRecord";
DROP TABLE IF EXISTS "FlightPassenger";
DROP TABLE IF EXISTS "FlightOrder";
DROP TABLE IF EXISTS "FlightLookup";
DROP TYPE IF EXISTS "FlightDrCr";
DELETE FROM "_prisma_migrations" WHERE "migration_name" = '20261213090000_add_flight_module';
