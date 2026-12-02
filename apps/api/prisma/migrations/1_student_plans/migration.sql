-- Datos de prueba del modelo anterior (curso compartido): se descartan.
TRUNCATE "Progress", "Game", "Student", "Course";

-- CreateEnum
CREATE TYPE "PlanStatus" AS ENUM ('DRAFT', 'REVIEW', 'GENERATING', 'PUBLISHED', 'FAILED');

-- DropForeignKey
ALTER TABLE "Game" DROP CONSTRAINT "Game_courseId_fkey";

-- DropForeignKey
ALTER TABLE "Student" DROP CONSTRAINT "Student_courseId_fkey";

-- DropIndex
DROP INDEX "Game_courseId_moduleIndex_lessonIndex_key";

-- AlterTable
ALTER TABLE "Game" DROP COLUMN "courseId",
ADD COLUMN     "planId" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "Student" DROP COLUMN "courseId",
ADD COLUMN     "accessCode" TEXT NOT NULL,
ADD COLUMN     "characteristics" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "grade" INTEGER NOT NULL,
ADD COLUMN     "supports" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "updatedAt" TIMESTAMP(3) NOT NULL,
ALTER COLUMN "avatar" SET NOT NULL,
ALTER COLUMN "avatar" SET DEFAULT '🦊';

-- DropTable
DROP TABLE "Course";

-- DropEnum
DROP TYPE "CourseStatus";

-- CreateTable
CREATE TABLE "Plan" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "subject" "Subject" NOT NULL,
    "goal" TEXT NOT NULL DEFAULT '',
    "documentName" TEXT,
    "sourceKind" TEXT,
    "sourceData" TEXT,
    "roadmap" JSONB,
    "status" "PlanStatus" NOT NULL DEFAULT 'DRAFT',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Plan_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Plan_studentId_subject_key" ON "Plan"("studentId", "subject");

-- CreateIndex
CREATE UNIQUE INDEX "Game_planId_moduleIndex_lessonIndex_key" ON "Game"("planId", "moduleIndex", "lessonIndex");

-- CreateIndex
CREATE UNIQUE INDEX "Student_accessCode_key" ON "Student"("accessCode");

-- AddForeignKey
ALTER TABLE "Plan" ADD CONSTRAINT "Plan_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "Student"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Game" ADD CONSTRAINT "Game_planId_fkey" FOREIGN KEY ("planId") REFERENCES "Plan"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- Solo acceso vía Prisma: RLS sin políticas bloquea la Data API pública.
ALTER TABLE "Plan" ENABLE ROW LEVEL SECURITY;
