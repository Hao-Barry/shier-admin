-- =========================================================
-- 拾贰 · 数据库系统
-- 01_schema_foundation.sql — 主数据 / 组织 / 库存
-- 基线：MySQL 8.0.24+，InnoDB，utf8mb4
-- 说明：保留原 7 张表的表名与字段；仅做增量列扩展
-- =========================================================

CREATE DATABASE IF NOT EXISTS `shier_mart`
  DEFAULT CHARACTER SET utf8mb4
  COLLATE utf8mb4_0900_ai_ci;

USE `shier_mart`;
SET NAMES utf8mb4;

-- ---------------------------------------------------------
-- 1. 门店与营业时间
-- ---------------------------------------------------------

CREATE TABLE `Store` (
  `store_id`     VARCHAR(20)  NOT NULL COMMENT '门店ID（保留原字段）',
  `store_code`   VARCHAR(20)  NOT NULL COMMENT '门店编码',
  `store_name`   VARCHAR(100) NOT NULL COMMENT '门店名称（保留原字段）',
  `address`      VARCHAR(255) NOT NULL COMMENT '地址（保留原字段）',
  `phone`        VARCHAR(30)  NOT NULL COMMENT '电话（保留原字段）',
  `region`       VARCHAR(50)  DEFAULT NULL COMMENT '行政区/商圈',
  `store_type`   ENUM('直营','加盟') NOT NULL DEFAULT '直营',
  `status`       ENUM('筹备','营业','停业') NOT NULL DEFAULT '营业',
  `open_date`    DATE         DEFAULT NULL,
  `timezone`     VARCHAR(40)  NOT NULL DEFAULT 'Asia/Shanghai',
  `created_at`   DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`   DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`store_id`),
  UNIQUE KEY `uk_store_code` (`store_code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='门店主数据';

CREATE TABLE `StoreHours` (
  `hours_id`     BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `store_id`     VARCHAR(20) NOT NULL,
  `day_of_week`  TINYINT     NOT NULL COMMENT '1=周一 … 7=周日',
  `open_time`    TIME        NOT NULL,
  `close_time`   TIME        NOT NULL,
  `is_closed`    TINYINT(1)  NOT NULL DEFAULT 0,
  PRIMARY KEY (`hours_id`),
  UNIQUE KEY `uk_store_hours_day` (`store_id`, `day_of_week`),
  CONSTRAINT `fk_store_hours_store` FOREIGN KEY (`store_id`) REFERENCES `Store` (`store_id`) ON DELETE CASCADE,
  CONSTRAINT `ck_store_hours_dow` CHECK (`day_of_week` BETWEEN 1 AND 7)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='门店营业时间';

-- ---------------------------------------------------------
-- 2. 权限与员工
-- ---------------------------------------------------------

CREATE TABLE `Role` (
  `role_id`      VARCHAR(10)  NOT NULL,
  `role_name`    VARCHAR(30)  NOT NULL,
  `description`  VARCHAR(255) DEFAULT NULL,
  `is_system`    TINYINT(1)   NOT NULL DEFAULT 0,
  PRIMARY KEY (`role_id`),
  UNIQUE KEY `uk_role_name` (`role_name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='角色';

CREATE TABLE `Permission` (
  `permission_id`   VARCHAR(40) NOT NULL,
  `permission_name` VARCHAR(60) NOT NULL,
  `module`          VARCHAR(30) NOT NULL COMMENT '所属模块',
  PRIMARY KEY (`permission_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='权限点';

CREATE TABLE `RolePermission` (
  `role_id`        VARCHAR(10) NOT NULL,
  `permission_id`  VARCHAR(40) NOT NULL,
  PRIMARY KEY (`role_id`, `permission_id`),
  CONSTRAINT `fk_role_perm_role` FOREIGN KEY (`role_id`) REFERENCES `Role` (`role_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_role_perm_perm` FOREIGN KEY (`permission_id`) REFERENCES `Permission` (`permission_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='角色-权限';

CREATE TABLE `Employee` (
  `employee_id`   VARCHAR(20)  NOT NULL,
  `employee_no`   VARCHAR(30)  NOT NULL,
  `employee_name` VARCHAR(50)  NOT NULL,
  `phone`         VARCHAR(30)  DEFAULT NULL,
  `store_id`      VARCHAR(20)  DEFAULT NULL COMMENT '总部角色可为空',
  `role_id`       VARCHAR(10)  NOT NULL,
  `hire_date`     DATE         NOT NULL,
  `status`        ENUM('在职','离职') NOT NULL DEFAULT '在职',
  `created_at`    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`employee_id`),
  UNIQUE KEY `uk_employee_no` (`employee_no`),
  KEY `idx_employee_store` (`store_id`),
  KEY `idx_employee_role` (`role_id`),
  CONSTRAINT `fk_employee_store` FOREIGN KEY (`store_id`) REFERENCES `Store` (`store_id`) ON DELETE SET NULL,
  CONSTRAINT `fk_employee_role` FOREIGN KEY (`role_id`) REFERENCES `Role` (`role_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='员工';

CREATE TABLE `UserAccount` (
  `account_id`     BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `employee_id`    VARCHAR(20)  NOT NULL,
  `username`       VARCHAR(50)  NOT NULL,
  `password_hash`  VARCHAR(255) NOT NULL COMMENT 'bcrypt/argon2 哈希，禁止明文',
  `status`         ENUM('启用','停用') NOT NULL DEFAULT '启用',
  `last_login_at`  DATETIME     DEFAULT NULL,
  `created_at`     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`account_id`),
  UNIQUE KEY `uk_account_employee` (`employee_id`),
  UNIQUE KEY `uk_account_username` (`username`),
  CONSTRAINT `fk_account_employee` FOREIGN KEY (`employee_id`) REFERENCES `Employee` (`employee_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='登录账号';

-- ---------------------------------------------------------
-- 3. 会员
-- ---------------------------------------------------------

CREATE TABLE `MemberLevel` (
  `level_id`       VARCHAR(10) NOT NULL,
  `level_name`     VARCHAR(30) NOT NULL,
  `min_points`     INT         NOT NULL DEFAULT 0,
  `discount_rate`  DECIMAL(4,2) NOT NULL DEFAULT 1.00,
  `points_rate`    DECIMAL(4,2) NOT NULL DEFAULT 1.00,
  `benefits`       VARCHAR(255) DEFAULT NULL,
  PRIMARY KEY (`level_id`),
  UNIQUE KEY `uk_member_level_name` (`level_name`),
  CONSTRAINT `ck_member_level_points` CHECK (`min_points` >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='会员等级';

CREATE TABLE `Member` (
  `member_id`            VARCHAR(20) NOT NULL COMMENT '会员ID（保留原字段）',
  `member_no`            VARCHAR(30) DEFAULT NULL COMMENT '对外会员号',
  `name`                 VARCHAR(50) NOT NULL COMMENT '姓名（保留原字段）',
  `phone`                VARCHAR(30) NOT NULL COMMENT '手机号（保留原字段，界面脱敏展示）',
  `register_date`        DATE        NOT NULL COMMENT '注册日期（保留原字段）',
  `total_points`         INT         NOT NULL DEFAULT 0 COMMENT '累计可用积分（保留原字段，冗余值）',
  `level_id`             VARCHAR(10) DEFAULT NULL,
  `registered_store_id`  VARCHAR(20) DEFAULT NULL,
  `birthday`             DATE        DEFAULT NULL,
  `status`               ENUM('正常','冻结','注销') NOT NULL DEFAULT '正常',
  `last_visit_at`        DATETIME    DEFAULT NULL,
  `created_at`           DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`           DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`member_id`),
  UNIQUE KEY `uk_member_no` (`member_no`),
  UNIQUE KEY `uk_member_phone` (`phone`),
  KEY `idx_member_level` (`level_id`),
  KEY `idx_member_register_store` (`registered_store_id`),
  CONSTRAINT `fk_member_level` FOREIGN KEY (`level_id`) REFERENCES `MemberLevel` (`level_id`) ON DELETE SET NULL,
  CONSTRAINT `fk_member_store` FOREIGN KEY (`registered_store_id`) REFERENCES `Store` (`store_id`) ON DELETE SET NULL,
  CONSTRAINT `ck_member_points` CHECK (`total_points` >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='会员';

-- ---------------------------------------------------------
-- 4. 商品与价格
-- ---------------------------------------------------------

CREATE TABLE `Category` (
  `category_id`       VARCHAR(10) NOT NULL,
  `category_name`     VARCHAR(50) NOT NULL,
  `parent_id`         VARCHAR(10) DEFAULT NULL,
  `temperature_zone`  ENUM('常温','冷藏','冷冻','热食') DEFAULT NULL,
  `sort_no`           INT         NOT NULL DEFAULT 0,
  PRIMARY KEY (`category_id`),
  UNIQUE KEY `uk_category_name` (`category_name`),
  KEY `idx_category_parent` (`parent_id`),
  CONSTRAINT `fk_category_parent` FOREIGN KEY (`parent_id`) REFERENCES `Category` (`category_id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='商品品类';

CREATE TABLE `Product` (
  `product_id`        VARCHAR(20)  NOT NULL COMMENT '商品ID（保留原字段）',
  `product_name`      VARCHAR(100) NOT NULL COMMENT '商品名称（保留原字段）',
  `category`          VARCHAR(50)  NOT NULL COMMENT '品类名称（保留原字段，展示冗余）',
  `category_id`       VARCHAR(10)  DEFAULT NULL,
  `barcode`           VARCHAR(30)  DEFAULT NULL,
  `brand`             VARCHAR(50)  DEFAULT NULL,
  `spec`              VARCHAR(50)  DEFAULT NULL,
  `unit`              VARCHAR(10)  NOT NULL DEFAULT '件',
  `unit_price`        DECIMAL(10,2) NOT NULL COMMENT '当前售价（保留原字段）',
  `cost_price`        DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  `shelf_life_hours`  INT          DEFAULT NULL COMMENT '保质期（小时）',
  `storage_type`      ENUM('常温','冷藏','冷冻','热食') NOT NULL DEFAULT '常温',
  `is_fresh_food`     TINYINT(1)   NOT NULL DEFAULT 0,
  `status`            ENUM('在售','停售') NOT NULL DEFAULT '在售',
  `created_at`        DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`        DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`product_id`),
  UNIQUE KEY `uk_product_barcode` (`barcode`),
  KEY `idx_product_category` (`category_id`),
  KEY `idx_product_status` (`status`),
  CONSTRAINT `fk_product_category` FOREIGN KEY (`category_id`) REFERENCES `Category` (`category_id`) ON DELETE SET NULL,
  CONSTRAINT `ck_product_price` CHECK (`unit_price` >= 0 AND `cost_price` >= 0),
  CONSTRAINT `ck_product_shelf_life` CHECK (`shelf_life_hours` IS NULL OR `shelf_life_hours` > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='商品主数据（单品管理）';

CREATE TABLE `ProductPriceHistory` (
  `price_id`        BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `product_id`      VARCHAR(20) NOT NULL,
  `price_type`      ENUM('售价','会员价','成本价') NOT NULL DEFAULT '售价',
  `price`           DECIMAL(10,2) NOT NULL,
  `effective_from`  DATETIME    NOT NULL,
  `effective_to`    DATETIME    DEFAULT NULL,
  `created_by`      VARCHAR(20) DEFAULT NULL,
  `created_at`      DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`price_id`),
  KEY `idx_price_product_time` (`product_id`, `effective_from`),
  CONSTRAINT `fk_price_product` FOREIGN KEY (`product_id`) REFERENCES `Product` (`product_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_price_employee` FOREIGN KEY (`created_by`) REFERENCES `Employee` (`employee_id`) ON DELETE SET NULL,
  CONSTRAINT `ck_price_value` CHECK (`price` >= 0),
  CONSTRAINT `ck_price_window` CHECK (`effective_to` IS NULL OR `effective_to` > `effective_from`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='商品价格变更历史';

-- ---------------------------------------------------------
-- 5. 供应商
-- ---------------------------------------------------------

CREATE TABLE `Supplier` (
  `supplier_id`       VARCHAR(20)  NOT NULL,
  `supplier_name`     VARCHAR(100) NOT NULL,
  `contact_name`      VARCHAR(50)  DEFAULT NULL,
  `phone`             VARCHAR(30)  DEFAULT NULL,
  `address`           VARCHAR(255) DEFAULT NULL,
  `settlement_type`   ENUM('账期','现结') NOT NULL DEFAULT '账期',
  `lead_time_days`    INT          NOT NULL DEFAULT 1,
  `status`            ENUM('合作中','暂停','终止') NOT NULL DEFAULT '合作中',
  `created_at`        DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`        DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`supplier_id`),
  CONSTRAINT `ck_supplier_lead` CHECK (`lead_time_days` >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='供应商';

CREATE TABLE `ProductSupplier` (
  `product_id`      VARCHAR(20) NOT NULL,
  `supplier_id`     VARCHAR(20) NOT NULL,
  `supply_price`    DECIMAL(10,2) NOT NULL,
  `min_order_qty`   INT         NOT NULL DEFAULT 1,
  `is_primary`      TINYINT(1)  NOT NULL DEFAULT 0,
  PRIMARY KEY (`product_id`, `supplier_id`),
  KEY `idx_ps_supplier` (`supplier_id`),
  CONSTRAINT `fk_ps_product` FOREIGN KEY (`product_id`) REFERENCES `Product` (`product_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_ps_supplier` FOREIGN KEY (`supplier_id`) REFERENCES `Supplier` (`supplier_id`) ON DELETE CASCADE,
  CONSTRAINT `ck_ps_price` CHECK (`supply_price` >= 0),
  CONSTRAINT `ck_ps_min_qty` CHECK (`min_order_qty` > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='商品-供应商供货关系';

-- ---------------------------------------------------------
-- 6. 收银班次
-- ---------------------------------------------------------

CREATE TABLE `Shift` (
  `shift_id`       BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `shift_no`       VARCHAR(30) NOT NULL,
  `store_id`       VARCHAR(20) NOT NULL,
  `employee_id`    VARCHAR(20) NOT NULL COMMENT '当班收银员',
  `business_date`  DATE        NOT NULL,
  `start_at`       DATETIME    NOT NULL,
  `end_at`         DATETIME    DEFAULT NULL,
  `opening_cash`   DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `closing_cash`   DECIMAL(12,2) DEFAULT NULL,
  `deposit_amount` DECIMAL(12,2) DEFAULT NULL COMMENT '缴款金额',
  `status`         ENUM('进行中','已交班','已对账') NOT NULL DEFAULT '进行中',
  `created_at`     DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`shift_id`),
  UNIQUE KEY `uk_shift_no` (`shift_no`),
  KEY `idx_shift_store_date` (`store_id`, `business_date`),
  KEY `idx_shift_employee` (`employee_id`),
  CONSTRAINT `fk_shift_store` FOREIGN KEY (`store_id`) REFERENCES `Store` (`store_id`),
  CONSTRAINT `fk_shift_employee` FOREIGN KEY (`employee_id`) REFERENCES `Employee` (`employee_id`),
  CONSTRAINT `ck_shift_cash` CHECK (`opening_cash` >= 0 AND (`closing_cash` IS NULL OR `closing_cash` >= 0)),
  CONSTRAINT `ck_shift_window` CHECK (`end_at` IS NULL OR `end_at` > `start_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='收银班次（现金对账基础）';

-- ---------------------------------------------------------
-- 7. 库存与批次
-- ---------------------------------------------------------

CREATE TABLE `Inventory` (
  `store_id`            VARCHAR(20) NOT NULL,
  `product_id`          VARCHAR(20) NOT NULL,
  `stock_quantity`      INT         NOT NULL DEFAULT 0 COMMENT '保留原字段',
  `replenish_threshold` INT         NOT NULL DEFAULT 0 COMMENT '保留原字段',
  `safety_stock`        INT         NOT NULL DEFAULT 0,
  `version`             INT         NOT NULL DEFAULT 0 COMMENT '乐观锁版本号',
  `updated_at`          DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`store_id`, `product_id`),
  KEY `idx_inventory_product` (`product_id`),
  KEY `idx_inventory_stock` (`store_id`, `stock_quantity`),
  CONSTRAINT `fk_inventory_store` FOREIGN KEY (`store_id`) REFERENCES `Store` (`store_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_inventory_product` FOREIGN KEY (`product_id`) REFERENCES `Product` (`product_id`) ON DELETE CASCADE,
  CONSTRAINT `ck_inventory_stock` CHECK (`stock_quantity` >= 0 AND `replenish_threshold` >= 0 AND `safety_stock` >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='门店×商品库存（聚合）';

CREATE TABLE `InventoryBatch` (
  `batch_id`         BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `store_id`         VARCHAR(20) NOT NULL,
  `product_id`       VARCHAR(20) NOT NULL,
  `batch_no`         VARCHAR(50) NOT NULL,
  `production_date`  DATE        DEFAULT NULL,
  `expiry_date`      DATE        DEFAULT NULL,
  `received_at`      DATETIME    DEFAULT NULL,
  `quantity_on_hand` INT         NOT NULL DEFAULT 0,
  `unit_cost`        DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  `status`           ENUM('正常','临期','已过期','已冻结') NOT NULL DEFAULT '正常',
  `created_at`       DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`       DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`batch_id`),
  UNIQUE KEY `uk_batch_store_product_no` (`store_id`, `product_id`, `batch_no`),
  KEY `idx_batch_expiry` (`store_id`, `expiry_date`),
  KEY `idx_batch_product` (`product_id`),
  CONSTRAINT `fk_batch_store` FOREIGN KEY (`store_id`) REFERENCES `Store` (`store_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_batch_product` FOREIGN KEY (`product_id`) REFERENCES `Product` (`product_id`) ON DELETE CASCADE,
  CONSTRAINT `ck_batch_qty` CHECK (`quantity_on_hand` >= 0),
  CONSTRAINT `ck_batch_cost` CHECK (`unit_cost` >= 0),
  CONSTRAINT `ck_batch_dates` CHECK (`expiry_date` IS NULL OR `production_date` IS NULL OR `expiry_date` >= `production_date`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='批次库存（鲜食/乳品效期管理）';
