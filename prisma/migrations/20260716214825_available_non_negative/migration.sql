-- This is an empty migration.
ALTER TABLE "Event" ADD CONSTRAINT available_non_negative CHECK (available >= 0);