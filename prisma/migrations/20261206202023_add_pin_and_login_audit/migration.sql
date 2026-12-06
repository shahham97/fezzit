-- AlterTable
ALTER TABLE `AdminUser` ADD COLUMN `pinHash` VARCHAR(255) NULL;

-- CreateTable
CREATE TABLE `AdminLoginAttempt` (
    `id` VARCHAR(191) NOT NULL,
    `method` VARCHAR(16) NOT NULL,
    `emailAttempted` VARCHAR(191) NULL,
    `ipHash` VARCHAR(128) NOT NULL,
    `userAgent` VARCHAR(255) NULL,
    `success` BOOLEAN NOT NULL DEFAULT false,
    `attemptNumber` INTEGER NOT NULL DEFAULT 0,
    `lockedUntil` DATETIME(3) NULL,
    `snapshotMediaId` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `AdminLoginAttempt_ipHash_createdAt_idx`(`ipHash`, `createdAt`),
    INDEX `AdminLoginAttempt_success_createdAt_idx`(`success`, `createdAt`),
    INDEX `AdminLoginAttempt_snapshotMediaId_idx`(`snapshotMediaId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `AdminLoginAttempt` ADD CONSTRAINT `AdminLoginAttempt_snapshotMediaId_fkey` FOREIGN KEY (`snapshotMediaId`) REFERENCES `MediaAsset`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
