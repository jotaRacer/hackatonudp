-- Formato aventura (solo agrega columnas; no borra datos)
ALTER TABLE "Plan" ADD COLUMN "adventure" JSONB;
ALTER TABLE "Game" ADD COLUMN "kind" TEXT NOT NULL DEFAULT 'practice';
