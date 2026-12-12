CREATE TABLE "demo_requests" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"company" text NOT NULL,
	"email" text NOT NULL,
	"phone" text NOT NULL,
	"sector" text,
	"erp" text,
	"city" text,
	"message" text,
	"ip" text,
	"status" text DEFAULT 'yeni' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "demo_requests_created" ON "demo_requests" USING btree ("created_at");