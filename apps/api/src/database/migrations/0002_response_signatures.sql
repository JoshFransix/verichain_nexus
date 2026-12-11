CREATE TYPE "public"."verification_status" AS ENUM('verified', 'invalid', 'missing', 'no_signer');--> statement-breakpoint
ALTER TYPE "public"."agent_event_type" ADD VALUE 'signer_updated';--> statement-breakpoint
ALTER TABLE "agents" ADD COLUMN "signer" text;--> statement-breakpoint
ALTER TABLE "invocations" ADD COLUMN "verification" "verification_status";