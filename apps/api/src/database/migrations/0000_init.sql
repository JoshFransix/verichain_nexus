CREATE TYPE "public"."agent_event_type" AS ENUM('registered', 'updated', 'deactivated');--> statement-breakpoint
CREATE TABLE "agent_events" (
	"transaction_hash" text NOT NULL,
	"log_index" integer NOT NULL,
	"block_number" bigint NOT NULL,
	"block_hash" text NOT NULL,
	"agent_id" bigint NOT NULL,
	"type" "agent_event_type" NOT NULL,
	CONSTRAINT "agent_events_transaction_hash_log_index_pk" PRIMARY KEY("transaction_hash","log_index")
);
--> statement-breakpoint
CREATE TABLE "agents" (
	"id" bigint PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"description" text NOT NULL,
	"endpoint" text NOT NULL,
	"capabilities" text[] NOT NULL,
	"owner" text NOT NULL,
	"is_active" boolean NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"synced_at_block" bigint NOT NULL
);
--> statement-breakpoint
CREATE TABLE "indexer_cursors" (
	"contract_address" text PRIMARY KEY NOT NULL,
	"block_number" bigint NOT NULL,
	"block_hash" text,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "agent_events_agent_idx" ON "agent_events" USING btree ("agent_id","block_number");--> statement-breakpoint
CREATE INDEX "agent_events_block_idx" ON "agent_events" USING btree ("block_number");--> statement-breakpoint
CREATE INDEX "agents_owner_idx" ON "agents" USING btree ("owner");--> statement-breakpoint
CREATE INDEX "agents_active_id_idx" ON "agents" USING btree ("is_active","id");--> statement-breakpoint
CREATE INDEX "agents_capabilities_idx" ON "agents" USING gin ("capabilities");