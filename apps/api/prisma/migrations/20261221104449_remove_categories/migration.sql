-- DropIndex
DROP INDEX "Post_category_createdAt_id_idx";

-- AlterTable
ALTER TABLE "Post" DROP COLUMN "category";

-- DropEnum
DROP TYPE "Category";

