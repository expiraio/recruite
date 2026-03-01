-- AlterTable
ALTER TABLE "users" ADD COLUMN     "preferences" JSONB;

-- CreateTable
CREATE TABLE "account_reactivation_tokens" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "account_reactivation_tokens_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "account_reactivation_tokens_token_key" ON "account_reactivation_tokens"("token");

-- CreateIndex
CREATE INDEX "account_reactivation_tokens_token_idx" ON "account_reactivation_tokens"("token");

-- CreateIndex
CREATE INDEX "account_reactivation_tokens_user_id_idx" ON "account_reactivation_tokens"("user_id");

-- AddForeignKey
ALTER TABLE "account_reactivation_tokens" ADD CONSTRAINT "account_reactivation_tokens_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
