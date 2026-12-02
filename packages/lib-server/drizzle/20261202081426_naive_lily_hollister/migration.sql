CREATE TYPE "llm_tools_enum" AS ENUM('google_search');--> statement-breakpoint
CREATE TABLE "lead_angles" (
	"name" varchar(256) PRIMARY KEY,
	"score" smallint,
	"enabled" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	"user_id" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "llm_config_tools" (
	"config" uuid,
	"tool" "llm_tools_enum",
	"options" jsonb DEFAULT '{}',
	"enabled" boolean DEFAULT true NOT NULL,
	CONSTRAINT "llm_config_tools_pkey" PRIMARY KEY("config","tool")
);
--> statement-breakpoint
CREATE TABLE "llm_tools" (
	"id" "llm_tools_enum",
	"provider" varchar(128),
	"model" varchar(128),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	CONSTRAINT "llm_tools_pkey" PRIMARY KEY("id","provider","model")
);
--> statement-breakpoint
ALTER TABLE "leads" ALTER COLUMN "last_seen_at" SET DEFAULT now();--> statement-breakpoint
ALTER TABLE "lead_angles" ADD CONSTRAINT "lead_angles_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "llm_config_tools" ADD CONSTRAINT "llm_config_tools_config_llm_configs_uuid_fkey" FOREIGN KEY ("config") REFERENCES "llm_configs"("uuid") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "llm_tools" ADD CONSTRAINT "llm_tools_provider_model_llms_provider_id_fkey" FOREIGN KEY ("provider","model") REFERENCES "llms"("provider","id") ON DELETE CASCADE;