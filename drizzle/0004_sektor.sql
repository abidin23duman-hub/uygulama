ALTER TABLE "tenants" ADD COLUMN "sector" text DEFAULT 'gida' NOT NULL;--> statement-breakpoint
ALTER TABLE "tenants" ADD COLUMN "demo_data" boolean DEFAULT false NOT NULL;