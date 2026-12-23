-- Non-destructive migration script for Dynamic RBAC (Module/Action + Role-Permission Matrix)
-- Safe to run on existing PostgreSQL database without altering or dropping any existing tables.

CREATE TABLE IF NOT EXISTS "permissions" (
    "id" TEXT NOT NULL,
    "module" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "permissions_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "permissions_code_key" ON "permissions"("code");
CREATE INDEX IF NOT EXISTS "permissions_module_idx" ON "permissions"("module");

CREATE TABLE IF NOT EXISTS "role_permissions" (
    "id" TEXT NOT NULL,
    "role" "Role" NOT NULL,
    "permissionId" TEXT NOT NULL,

    CONSTRAINT "role_permissions_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "role_permissions_role_permissionId_key" ON "role_permissions"("role", "permissionId");
CREATE INDEX IF NOT EXISTS "role_permissions_role_idx" ON "role_permissions"("role");

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'role_permissions_permissionId_fkey'
    ) THEN
        ALTER TABLE "role_permissions"
        ADD CONSTRAINT "role_permissions_permissionId_fkey"
        FOREIGN KEY ("permissionId") REFERENCES "permissions"("id")
        ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END $$;
