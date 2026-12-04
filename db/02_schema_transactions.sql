-- =========================================================
-- 拾贰 · 数据库系统
-- 02_schema_transactions.sql — 交易 / 积分 / 促销 / 供应链 / 库存流水 / 审计
-- =========================================================

USE `shier_mart`;
SET NAMES utf8mb4;

-- ---------------------------------------------------------
-- 1. 销售订单与明细
-- ---------------------------------------------------------

CREATE TABLE `SalesOrder` (
  `transaction_id`  VARCHAR(40) NOT NULL COMMENT '交易号（保留原字段）',
  `store_id`        VARCHAR(20) NOT NULL COMMENT '门店（保留原字段）',
  `member_id`       VARCHAR(20) NOT NULL COMMENT '会员（保留原字段，NOT NULL）',
  `shift_id`        BIGINT UNSIGNED DEFAULT NULL,
  `cashier_id`      VARCHAR(20) DEFAULT NULL,
  `channel`         ENUM('门店POS','自助收银','小程序','外卖') NOT NULL DEFAULT '门店POS',
  `business_date`   DATE        NOT NULL COMMENT '营业日',
  `transaction_time` DATETIME   NOT NULL COMMENT '交易时间（保留原字段）',
  `item_amount`     DECIMAL(10,2) NOT NULL DEFAULT 0.00 COMMENT '明细成交额汇总 Σ subtotal',
  `discount_amount` DECIMAL(10,2) NOT NULL DEFAULT 0.00 COMMENT '整单优惠',
  `total_amount`    DECIMAL(10,2) NOT NULL COMMENT '应收总额（保留原字段）',
  `paid_amount`     DECIMAL(10,2) NOT NULL DEFAULT 0.00 COMMENT '实收/付款额',
  `change_amount`   DECIMAL(10,2) NOT NULL DEFAULT 0.00 COMMENT '找零',
  `order_status`    ENUM('已完成','已退货','部分退货','已作废') NOT NULL DEFAULT '已完成',
  `remark`          VARCHAR(255) DEFAULT NULL,
  `created_at`      DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`transaction_id`),
  KEY `idx_so_time` (`transaction_time`),
  KEY `idx_so_store_time` (`store_id`, `transaction_time`),
  KEY `idx_so_member_time` (`member_id`, `transaction_time`),
  KEY `idx_so_business_date` (`business_date`),
  KEY `idx_so_shift` (`shift_id`),
  CONSTRAINT `fk_so_store` FOREIGN KEY (`store_id`) REFERENCES `Store` (`store_id`),
  CONSTRAINT `fk_so_member` FOREIGN KEY (`member_id`) REFERENCES `Member` (`member_id`),
  CONSTRAINT `fk_so_shift` FOREIGN KEY (`shift_id`) REFERENCES `Shift` (`shift_id`) ON DELETE SET NULL,
  CONSTRAINT `fk_so_cashier` FOREIGN KEY (`cashier_id`) REFERENCES `Employee` (`employee_id`) ON DELETE SET NULL,
  CONSTRAINT `ck_so_amounts` CHECK (`item_amount` >= 0 AND `discount_amount` >= 0 AND `total_amount` >= 0
                                    AND `paid_amount` >= 0 AND `change_amount` >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='销售订单（保留原字段）';

CREATE TABLE `SalesDetail` (
  `detail_id`          VARCHAR(20) NOT NULL COMMENT '明细ID（保留原字段）',
  `transaction_id`     VARCHAR(40) NOT NULL COMMENT '交易号（保留原字段）',
  `line_no`            INT         NOT NULL,
  `product_id`         VARCHAR(20) NOT NULL COMMENT '商品（保留原字段）',
  `product_name`       VARCHAR(100) NOT NULL COMMENT '成交时商品名快照',
  `barcode`            VARCHAR(30) DEFAULT NULL,
  `quantity`           INT         NOT NULL COMMENT '数量（保留原字段）',
  `unit_price`         DECIMAL(10,2) NOT NULL DEFAULT 0.00 COMMENT '成交时标价快照',
  `deal_price`         DECIMAL(10,2) NOT NULL COMMENT '成交单价（保留原字段）',
  `discount_amount`    DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  `subtotal`           DECIMAL(10,2) NOT NULL COMMENT '小计（保留原字段）',
  `tax_amount`         DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  `is_return`          TINYINT(1)  NOT NULL DEFAULT 0,
  `original_detail_id` VARCHAR(20) DEFAULT NULL COMMENT '退货对应原明细',
  `created_at`         DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`detail_id`),
  UNIQUE KEY `uk_sd_tx_line` (`transaction_id`, `line_no`),
  KEY `idx_sd_tx` (`transaction_id`),
  KEY `idx_sd_product` (`product_id`),
  CONSTRAINT `fk_sd_order` FOREIGN KEY (`transaction_id`) REFERENCES `SalesOrder` (`transaction_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_sd_product` FOREIGN KEY (`product_id`) REFERENCES `Product` (`product_id`),
  CONSTRAINT `fk_sd_original` FOREIGN KEY (`original_detail_id`) REFERENCES `SalesDetail` (`detail_id`) ON DELETE SET NULL,
  CONSTRAINT `ck_sd_qty` CHECK (`quantity` > 0),
  CONSTRAINT `ck_sd_amounts` CHECK (`unit_price` >= 0 AND `deal_price` >= 0 AND `discount_amount` >= 0 AND `subtotal` >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='销售明细（保留原字段）';

-- ---------------------------------------------------------
-- 2. 支付与退货
-- ---------------------------------------------------------

CREATE TABLE `Payment` (
  `payment_id`      BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `transaction_id`  VARCHAR(40) NOT NULL,
  `payment_method`  ENUM('现金','微信','支付宝','银行卡','会员余额','其他') NOT NULL,
  `amount`          DECIMAL(10,2) NOT NULL,
  `status`          ENUM('成功','已退款','失败') NOT NULL DEFAULT '成功',
  `trade_no`        VARCHAR(64) DEFAULT NULL COMMENT '第三方支付流水号',
  `paid_at`         DATETIME    NOT NULL,
  `created_at`      DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`payment_id`),
  KEY `idx_payment_tx` (`transaction_id`),
  KEY `idx_payment_paid_at` (`paid_at`),
  CONSTRAINT `fk_payment_order` FOREIGN KEY (`transaction_id`) REFERENCES `SalesOrder` (`transaction_id`) ON DELETE CASCADE,
  CONSTRAINT `ck_payment_amount` CHECK (`amount` > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='支付记录（支持组合支付）';

CREATE TABLE `SalesReturn` (
  `return_id`              BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `return_no`              VARCHAR(30) NOT NULL,
  `original_transaction_id` VARCHAR(40) NOT NULL,
  `store_id`               VARCHAR(20) NOT NULL,
  `member_id`              VARCHAR(20) NOT NULL,
  `shift_id`               BIGINT UNSIGNED DEFAULT NULL,
  `return_time`            DATETIME    NOT NULL,
  `total_amount`           DECIMAL(10,2) NOT NULL,
  `refund_method`          ENUM('现金','微信','支付宝','银行卡','会员余额','其他') NOT NULL,
  `reason`                 VARCHAR(255) DEFAULT NULL,
  `operator_id`            VARCHAR(20) DEFAULT NULL,
  `status`                 ENUM('已完成','已作废') NOT NULL DEFAULT '已完成',
  `created_at`             DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`return_id`),
  UNIQUE KEY `uk_return_no` (`return_no`),
  KEY `idx_return_order` (`original_transaction_id`),
  KEY `idx_return_store_time` (`store_id`, `return_time`),
  CONSTRAINT `fk_return_order` FOREIGN KEY (`original_transaction_id`) REFERENCES `SalesOrder` (`transaction_id`),
  CONSTRAINT `fk_return_store` FOREIGN KEY (`store_id`) REFERENCES `Store` (`store_id`),
  CONSTRAINT `fk_return_member` FOREIGN KEY (`member_id`) REFERENCES `Member` (`member_id`),
  CONSTRAINT `fk_return_shift` FOREIGN KEY (`shift_id`) REFERENCES `Shift` (`shift_id`) ON DELETE SET NULL,
  CONSTRAINT `fk_return_operator` FOREIGN KEY (`operator_id`) REFERENCES `Employee` (`employee_id`) ON DELETE SET NULL,
  CONSTRAINT `ck_return_amount` CHECK (`total_amount` >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='销售退货单';

CREATE TABLE `SalesReturnDetail` (
  `return_detail_id`   BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `return_id`          BIGINT UNSIGNED NOT NULL,
  `original_detail_id` VARCHAR(20) DEFAULT NULL,
  `product_id`         VARCHAR(20) NOT NULL,
  `quantity`           INT         NOT NULL,
  `refund_price`       DECIMAL(10,2) NOT NULL,
  `subtotal`           DECIMAL(10,2) NOT NULL,
  PRIMARY KEY (`return_detail_id`),
  KEY `idx_rrd_return` (`return_id`),
  KEY `idx_rrd_product` (`product_id`),
  CONSTRAINT `fk_rrd_return` FOREIGN KEY (`return_id`) REFERENCES `SalesReturn` (`return_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_rrd_detail` FOREIGN KEY (`original_detail_id`) REFERENCES `SalesDetail` (`detail_id`) ON DELETE SET NULL,
  CONSTRAINT `fk_rrd_product` FOREIGN KEY (`product_id`) REFERENCES `Product` (`product_id`),
  CONSTRAINT `ck_rrd_qty` CHECK (`quantity` > 0),
  CONSTRAINT `ck_rrd_amount` CHECK (`refund_price` >= 0 AND `subtotal` >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='销售退货明细';

-- ---------------------------------------------------------
-- 3. 积分规则与流水
-- ---------------------------------------------------------

CREATE TABLE `PointsRule` (
  `rule_id`     VARCHAR(20) NOT NULL,
  `rule_name`   VARCHAR(50) NOT NULL,
  `rule_type`   ENUM('消费返积分','积分兑换','活动奖励','积分清零') NOT NULL,
  `points_rate` DECIMAL(6,2) NOT NULL DEFAULT 0.00 COMMENT '每消费 1 元返积分比例',
  `min_spend`   DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  `valid_from`  DATETIME    DEFAULT NULL,
  `valid_to`    DATETIME    DEFAULT NULL,
  `status`      ENUM('生效','停用') NOT NULL DEFAULT '生效',
  PRIMARY KEY (`rule_id`),
  CONSTRAINT `ck_points_rule` CHECK (`points_rate` >= 0 AND `min_spend` >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='积分规则';

CREATE TABLE `PointsChangeLog` (
  `change_id`       VARCHAR(20) NOT NULL COMMENT '流水ID（保留原字段）',
  `member_id`       VARCHAR(20) NOT NULL COMMENT '会员（保留原字段）',
  `transaction_id`  VARCHAR(40) DEFAULT NULL COMMENT '关联交易（保留原字段，可空）',
  `change_points`   INT         NOT NULL COMMENT '积分变动（保留原字段）',
  `change_type`     ENUM('消费获得','积分兑换','活动奖励','积分补偿','积分清零') NOT NULL COMMENT '变动类型（保留原字段）',
  `change_time`     DATETIME    NOT NULL COMMENT '变动时间（保留原字段）',
  `balance_after`   INT         NOT NULL COMMENT '变动后余额（保留原字段）',
  `rule_id`         VARCHAR(20) DEFAULT NULL,
  `operator_id`     VARCHAR(20) DEFAULT NULL,
  `remark`          VARCHAR(255) DEFAULT NULL,
  `created_at`      DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`change_id`),
  KEY `idx_pcl_member_time` (`member_id`, `change_time`),
  KEY `idx_pcl_tx` (`transaction_id`),
  KEY `idx_pcl_time` (`change_time`),
  CONSTRAINT `fk_pcl_member` FOREIGN KEY (`member_id`) REFERENCES `Member` (`member_id`),
  CONSTRAINT `fk_pcl_order` FOREIGN KEY (`transaction_id`) REFERENCES `SalesOrder` (`transaction_id`) ON DELETE SET NULL,
  CONSTRAINT `fk_pcl_rule` FOREIGN KEY (`rule_id`) REFERENCES `PointsRule` (`rule_id`) ON DELETE SET NULL,
  CONSTRAINT `fk_pcl_operator` FOREIGN KEY (`operator_id`) REFERENCES `Employee` (`employee_id`) ON DELETE SET NULL,
  CONSTRAINT `ck_pcl_points` CHECK (`change_points` <> 0),
  CONSTRAINT `ck_pcl_balance` CHECK (`balance_after` >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='积分流水（保留原字段）';

-- ---------------------------------------------------------
-- 4. 促销 / 优惠券
-- ---------------------------------------------------------

CREATE TABLE `Promotion` (
  `promotion_id`    VARCHAR(20) NOT NULL,
  `promotion_name`  VARCHAR(80) NOT NULL,
  `promotion_type`  ENUM('单品折扣','第二件半价','满减','临期特价','买赠') NOT NULL,
  `start_at`        DATETIME    NOT NULL,
  `end_at`          DATETIME    NOT NULL,
  `scope`           ENUM('全店','指定门店','指定商品','指定品类') NOT NULL DEFAULT '全店',
  `priority`        INT         NOT NULL DEFAULT 100 COMMENT '数值越小优先级越高',
  `status`          ENUM('草稿','生效','停用') NOT NULL DEFAULT '草稿',
  `rule_json`       JSON        DEFAULT NULL COMMENT '阶梯/门槛等规则参数',
  `description`     VARCHAR(255) DEFAULT NULL,
  `created_by`      VARCHAR(20) DEFAULT NULL,
  `created_at`      DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`      DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`promotion_id`),
  KEY `idx_promo_window` (`start_at`, `end_at`),
  KEY `idx_promo_status` (`status`),
  CONSTRAINT `fk_promo_employee` FOREIGN KEY (`created_by`) REFERENCES `Employee` (`employee_id`) ON DELETE SET NULL,
  CONSTRAINT `ck_promo_window` CHECK (`end_at` > `start_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='促销活动';

CREATE TABLE `PromotionStore` (
  `promotion_id` VARCHAR(20) NOT NULL,
  `store_id`     VARCHAR(20) NOT NULL,
  PRIMARY KEY (`promotion_id`, `store_id`),
  CONSTRAINT `fk_promostore_promo` FOREIGN KEY (`promotion_id`) REFERENCES `Promotion` (`promotion_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_promostore_store` FOREIGN KEY (`store_id`) REFERENCES `Store` (`store_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='促销适用门店';

CREATE TABLE `PromotionProduct` (
  `promotion_id`    VARCHAR(20) NOT NULL,
  `product_id`      VARCHAR(20) NOT NULL,
  `promotion_price` DECIMAL(10,2) DEFAULT NULL COMMENT '单品活动价，可空',
  PRIMARY KEY (`promotion_id`, `product_id`),
  KEY `idx_promoproduct_product` (`product_id`),
  CONSTRAINT `fk_promoproduct_promo` FOREIGN KEY (`promotion_id`) REFERENCES `Promotion` (`promotion_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_promoproduct_product` FOREIGN KEY (`product_id`) REFERENCES `Product` (`product_id`) ON DELETE CASCADE,
  CONSTRAINT `ck_promoproduct_price` CHECK (`promotion_price` IS NULL OR `promotion_price` >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='促销适用商品';

CREATE TABLE `Coupon` (
  `coupon_id`    VARCHAR(20) NOT NULL,
  `coupon_name`  VARCHAR(80) NOT NULL,
  `coupon_type`  ENUM('满减','折扣','兑换') NOT NULL,
  `face_value`   DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  `min_spend`    DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  `total_qty`    INT         NOT NULL DEFAULT 0,
  `issued_qty`   INT         NOT NULL DEFAULT 0,
  `valid_from`   DATE        NOT NULL,
  `valid_to`     DATE        NOT NULL,
  `status`       ENUM('启用','停用') NOT NULL DEFAULT '启用',
  `created_at`   DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`coupon_id`),
  CONSTRAINT `ck_coupon_qty` CHECK (`total_qty` >= 0 AND `issued_qty` >= 0 AND `issued_qty` <= `total_qty`),
  CONSTRAINT `ck_coupon_value` CHECK (`face_value` >= 0 AND `min_spend` >= 0),
  CONSTRAINT `ck_coupon_window` CHECK (`valid_to` >= `valid_from`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='优惠券模板';

CREATE TABLE `MemberCoupon` (
  `member_coupon_id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `coupon_id`        VARCHAR(20) NOT NULL,
  `member_id`        VARCHAR(20) NOT NULL,
  `issued_at`        DATETIME    NOT NULL,
  `used_at`          DATETIME    DEFAULT NULL,
  `transaction_id`   VARCHAR(40) DEFAULT NULL,
  `status`           ENUM('未使用','已使用','已过期') NOT NULL DEFAULT '未使用',
  PRIMARY KEY (`member_coupon_id`),
  KEY `idx_mc_member_status` (`member_id`, `status`),
  KEY `idx_mc_coupon` (`coupon_id`),
  CONSTRAINT `fk_mc_coupon` FOREIGN KEY (`coupon_id`) REFERENCES `Coupon` (`coupon_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_mc_member` FOREIGN KEY (`member_id`) REFERENCES `Member` (`member_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_mc_order` FOREIGN KEY (`transaction_id`) REFERENCES `SalesOrder` (`transaction_id`) ON DELETE SET NULL,
  CONSTRAINT `ck_mc_used` CHECK ((`status` = '已使用' AND `used_at` IS NOT NULL) OR `status` <> '已使用')
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='会员持券';

CREATE TABLE `OrderPromotion` (
  `order_promotion_id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `transaction_id`     VARCHAR(40) NOT NULL,
  `promotion_id`       VARCHAR(20) DEFAULT NULL,
  `coupon_id`          VARCHAR(20) DEFAULT NULL,
  `discount_amount`    DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  `description`        VARCHAR(255) DEFAULT NULL,
  `created_at`         DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`order_promotion_id`),
  KEY `idx_op_order` (`transaction_id`),
  CONSTRAINT `fk_op_order` FOREIGN KEY (`transaction_id`) REFERENCES `SalesOrder` (`transaction_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_op_promo` FOREIGN KEY (`promotion_id`) REFERENCES `Promotion` (`promotion_id`),
  CONSTRAINT `fk_op_coupon` FOREIGN KEY (`coupon_id`) REFERENCES `Coupon` (`coupon_id`),
  CONSTRAINT `ck_op_amount` CHECK (`discount_amount` >= 0),
  CONSTRAINT `ck_op_source` CHECK (`promotion_id` IS NOT NULL OR `coupon_id` IS NOT NULL)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='订单优惠明细';

-- ---------------------------------------------------------
-- 5. 采购 / 收货 / 配送
-- ---------------------------------------------------------

CREATE TABLE `PurchaseOrder` (
  `purchase_id`   BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `purchase_no`   VARCHAR(30) NOT NULL,
  `store_id`      VARCHAR(20) NOT NULL,
  `supplier_id`   VARCHAR(20) NOT NULL,
  `order_date`    DATETIME    NOT NULL,
  `expected_date` DATE        DEFAULT NULL,
  `status`        ENUM('草稿','已下单','配送中','已收货','已取消') NOT NULL DEFAULT '草稿',
  `total_amount`  DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `created_by`    VARCHAR(20) DEFAULT NULL,
  `approved_by`   VARCHAR(20) DEFAULT NULL,
  `remark`        VARCHAR(255) DEFAULT NULL,
  `created_at`    DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`    DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`purchase_id`),
  UNIQUE KEY `uk_purchase_no` (`purchase_no`),
  KEY `idx_po_store_date` (`store_id`, `order_date`),
  KEY `idx_po_supplier_status` (`supplier_id`, `status`),
  CONSTRAINT `fk_po_store` FOREIGN KEY (`store_id`) REFERENCES `Store` (`store_id`),
  CONSTRAINT `fk_po_supplier` FOREIGN KEY (`supplier_id`) REFERENCES `Supplier` (`supplier_id`),
  CONSTRAINT `fk_po_creator` FOREIGN KEY (`created_by`) REFERENCES `Employee` (`employee_id`) ON DELETE SET NULL,
  CONSTRAINT `fk_po_approver` FOREIGN KEY (`approved_by`) REFERENCES `Employee` (`employee_id`) ON DELETE SET NULL,
  CONSTRAINT `ck_po_amount` CHECK (`total_amount` >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='门店订货单';

CREATE TABLE `PurchaseOrderItem` (
  `po_item_id`   BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `purchase_id`  BIGINT UNSIGNED NOT NULL,
  `product_id`   VARCHAR(20) NOT NULL,
  `ordered_qty`  INT         NOT NULL,
  `received_qty` INT         NOT NULL DEFAULT 0,
  `unit_cost`    DECIMAL(10,2) NOT NULL,
  `amount`       DECIMAL(12,2) NOT NULL,
  PRIMARY KEY (`po_item_id`),
  UNIQUE KEY `uk_poi_purchase_product` (`purchase_id`, `product_id`),
  KEY `idx_poi_product` (`product_id`),
  CONSTRAINT `fk_poi_purchase` FOREIGN KEY (`purchase_id`) REFERENCES `PurchaseOrder` (`purchase_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_poi_product` FOREIGN KEY (`product_id`) REFERENCES `Product` (`product_id`),
  CONSTRAINT `ck_poi_qty` CHECK (`ordered_qty` > 0 AND `received_qty` >= 0),
  CONSTRAINT `ck_poi_amount` CHECK (`unit_cost` >= 0 AND `amount` >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='订货明细';

CREATE TABLE `GoodsReceipt` (
  `receipt_id`   BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `receipt_no`   VARCHAR(30) NOT NULL,
  `purchase_id`  BIGINT UNSIGNED DEFAULT NULL,
  `store_id`     VARCHAR(20) NOT NULL,
  `supplier_id`  VARCHAR(20) NOT NULL,
  `received_at`  DATETIME    NOT NULL,
  `received_by`  VARCHAR(20) DEFAULT NULL,
  `status`       ENUM('待质检','已入库','部分入库','已作废') NOT NULL DEFAULT '待质检',
  `remark`       VARCHAR(255) DEFAULT NULL,
  `created_at`   DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`receipt_id`),
  UNIQUE KEY `uk_receipt_no` (`receipt_no`),
  KEY `idx_receipt_store_time` (`store_id`, `received_at`),
  CONSTRAINT `fk_receipt_po` FOREIGN KEY (`purchase_id`) REFERENCES `PurchaseOrder` (`purchase_id`) ON DELETE SET NULL,
  CONSTRAINT `fk_receipt_store` FOREIGN KEY (`store_id`) REFERENCES `Store` (`store_id`),
  CONSTRAINT `fk_receipt_supplier` FOREIGN KEY (`supplier_id`) REFERENCES `Supplier` (`supplier_id`),
  CONSTRAINT `fk_receipt_employee` FOREIGN KEY (`received_by`) REFERENCES `Employee` (`employee_id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='收货单（入库批次来源）';

CREATE TABLE `GoodsReceiptItem` (
  `receipt_item_id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `receipt_id`      BIGINT UNSIGNED NOT NULL,
  `po_item_id`      BIGINT UNSIGNED DEFAULT NULL,
  `product_id`      VARCHAR(20) NOT NULL,
  `batch_no`        VARCHAR(50) NOT NULL,
  `production_date` DATE        DEFAULT NULL,
  `expiry_date`     DATE        DEFAULT NULL,
  `quantity`        INT         NOT NULL,
  `unit_cost`       DECIMAL(10,2) NOT NULL,
  `temperature_zone` ENUM('常温','冷藏','冷冻','热食') DEFAULT NULL,
  PRIMARY KEY (`receipt_item_id`),
  KEY `idx_gri_receipt` (`receipt_id`),
  KEY `idx_gri_product` (`product_id`),
  CONSTRAINT `fk_gri_receipt` FOREIGN KEY (`receipt_id`) REFERENCES `GoodsReceipt` (`receipt_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_gri_poi` FOREIGN KEY (`po_item_id`) REFERENCES `PurchaseOrderItem` (`po_item_id`) ON DELETE SET NULL,
  CONSTRAINT `fk_gri_product` FOREIGN KEY (`product_id`) REFERENCES `Product` (`product_id`),
  CONSTRAINT `ck_gri_qty` CHECK (`quantity` > 0),
  CONSTRAINT `ck_gri_cost` CHECK (`unit_cost` >= 0),
  CONSTRAINT `ck_gri_dates` CHECK (`expiry_date` IS NULL OR `production_date` IS NULL OR `expiry_date` >= `production_date`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='收货明细（按批次）';

CREATE TABLE `Delivery` (
  `delivery_id`      BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `delivery_no`      VARCHAR(30) NOT NULL,
  `store_id`         VARCHAR(20) NOT NULL,
  `supplier_id`      VARCHAR(20) NOT NULL,
  `delivery_date`    DATE        NOT NULL,
  `temperature_zone` ENUM('常温','冷藏','冷冻','热食') DEFAULT NULL,
  `status`           ENUM('计划','在途','已送达','异常') NOT NULL DEFAULT '计划',
  `arrived_at`       DATETIME    DEFAULT NULL,
  `created_at`       DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`delivery_id`),
  UNIQUE KEY `uk_delivery_no` (`delivery_no`),
  KEY `idx_delivery_store_date` (`store_id`, `delivery_date`),
  CONSTRAINT `fk_delivery_store` FOREIGN KEY (`store_id`) REFERENCES `Store` (`store_id`),
  CONSTRAINT `fk_delivery_supplier` FOREIGN KEY (`supplier_id`) REFERENCES `Supplier` (`supplier_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='配送计划（多温层）';

CREATE TABLE `DeliveryItem` (
  `delivery_item_id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `delivery_id`      BIGINT UNSIGNED NOT NULL,
  `purchase_id`      BIGINT UNSIGNED DEFAULT NULL,
  `product_id`       VARCHAR(20) NOT NULL,
  `quantity`         INT         NOT NULL,
  PRIMARY KEY (`delivery_item_id`),
  KEY `idx_di_delivery` (`delivery_id`),
  CONSTRAINT `fk_di_delivery` FOREIGN KEY (`delivery_id`) REFERENCES `Delivery` (`delivery_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_di_purchase` FOREIGN KEY (`purchase_id`) REFERENCES `PurchaseOrder` (`purchase_id`) ON DELETE SET NULL,
  CONSTRAINT `fk_di_product` FOREIGN KEY (`product_id`) REFERENCES `Product` (`product_id`),
  CONSTRAINT `ck_di_qty` CHECK (`quantity` > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='配送明细';

-- ---------------------------------------------------------
-- 6. 库存流水 / 盘点 / 调拨 / 报损
-- ---------------------------------------------------------

CREATE TABLE `InventoryTransaction` (
  `movement_id`     BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `store_id`        VARCHAR(20) NOT NULL,
  `product_id`      VARCHAR(20) NOT NULL,
  `batch_id`        BIGINT UNSIGNED DEFAULT NULL,
  `change_type`     ENUM('采购入库','销售出库','退货入库','调拨入库','调拨出库','盘点调整','报损','临期折价出清','期初导入') NOT NULL,
  `quantity_change` INT         NOT NULL COMMENT '带符号变动量',
  `stock_after`     INT         NOT NULL COMMENT '变动后门店库存',
  `reference_type`  VARCHAR(30) DEFAULT NULL COMMENT '关联单据类型',
  `reference_id`    VARCHAR(40) DEFAULT NULL COMMENT '关联单据ID',
  `operator_id`     VARCHAR(20) DEFAULT NULL,
  `remark`          VARCHAR(255) DEFAULT NULL,
  `created_at`      DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`movement_id`),
  KEY `idx_it_store_product_time` (`store_id`, `product_id`, `created_at`),
  KEY `idx_it_ref` (`reference_type`, `reference_id`),
  KEY `idx_it_time` (`created_at`),
  KEY `idx_it_batch` (`batch_id`),
  CONSTRAINT `fk_it_store` FOREIGN KEY (`store_id`) REFERENCES `Store` (`store_id`),
  CONSTRAINT `fk_it_product` FOREIGN KEY (`product_id`) REFERENCES `Product` (`product_id`),
  CONSTRAINT `fk_it_batch` FOREIGN KEY (`batch_id`) REFERENCES `InventoryBatch` (`batch_id`) ON DELETE SET NULL,
  CONSTRAINT `fk_it_operator` FOREIGN KEY (`operator_id`) REFERENCES `Employee` (`employee_id`) ON DELETE SET NULL,
  CONSTRAINT `ck_it_delta` CHECK (`quantity_change` <> 0),
  CONSTRAINT `ck_it_stock` CHECK (`stock_after` >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='库存流水（所有库存变动的唯一账本）';

CREATE TABLE `InventoryCount` (
  `count_id`     BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `count_no`     VARCHAR(30) NOT NULL,
  `store_id`     VARCHAR(20) NOT NULL,
  `count_date`   DATETIME    NOT NULL,
  `status`       ENUM('草稿','盘点中','已确认','已作废') NOT NULL DEFAULT '草稿',
  `created_by`   VARCHAR(20) DEFAULT NULL,
  `confirmed_by` VARCHAR(20) DEFAULT NULL,
  `confirmed_at` DATETIME    DEFAULT NULL,
  `remark`       VARCHAR(255) DEFAULT NULL,
  `created_at`   DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`count_id`),
  UNIQUE KEY `uk_count_no` (`count_no`),
  KEY `idx_count_store_date` (`store_id`, `count_date`),
  CONSTRAINT `fk_count_store` FOREIGN KEY (`store_id`) REFERENCES `Store` (`store_id`),
  CONSTRAINT `fk_count_creator` FOREIGN KEY (`created_by`) REFERENCES `Employee` (`employee_id`) ON DELETE SET NULL,
  CONSTRAINT `fk_count_confirmer` FOREIGN KEY (`confirmed_by`) REFERENCES `Employee` (`employee_id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='库存盘点单';

CREATE TABLE `InventoryCountItem` (
  `count_item_id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `count_id`      BIGINT UNSIGNED NOT NULL,
  `product_id`    VARCHAR(20) NOT NULL,
  `batch_id`      BIGINT UNSIGNED DEFAULT NULL,
  `system_qty`    INT         NOT NULL,
  `counted_qty`   INT         NOT NULL,
  `difference`    INT         NOT NULL COMMENT 'counted_qty - system_qty',
  `reason`        VARCHAR(100) DEFAULT NULL,
  PRIMARY KEY (`count_item_id`),
  KEY `idx_ci_count` (`count_id`),
  KEY `idx_ci_product` (`product_id`),
  CONSTRAINT `fk_ci_count` FOREIGN KEY (`count_id`) REFERENCES `InventoryCount` (`count_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_ci_product` FOREIGN KEY (`product_id`) REFERENCES `Product` (`product_id`),
  CONSTRAINT `fk_ci_batch` FOREIGN KEY (`batch_id`) REFERENCES `InventoryBatch` (`batch_id`) ON DELETE SET NULL,
  CONSTRAINT `ck_ci_qty` CHECK (`system_qty` >= 0 AND `counted_qty` >= 0),
  CONSTRAINT `ck_ci_diff` CHECK (`difference` = `counted_qty` - `system_qty`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='盘点明细';

CREATE TABLE `StockTransfer` (
  `transfer_id`   BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `transfer_no`   VARCHAR(30) NOT NULL,
  `from_store_id` VARCHAR(20) NOT NULL,
  `to_store_id`   VARCHAR(20) NOT NULL,
  `status`        ENUM('申请','审批','在途','已完成','已取消') NOT NULL DEFAULT '申请',
  `requested_by`  VARCHAR(20) DEFAULT NULL,
  `approved_by`   VARCHAR(20) DEFAULT NULL,
  `transfer_time` DATETIME    DEFAULT NULL,
  `remark`        VARCHAR(255) DEFAULT NULL,
  `created_at`    DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`transfer_id`),
  UNIQUE KEY `uk_transfer_no` (`transfer_no`),
  KEY `idx_transfer_from` (`from_store_id`),
  KEY `idx_transfer_to` (`to_store_id`),
  CONSTRAINT `fk_transfer_from` FOREIGN KEY (`from_store_id`) REFERENCES `Store` (`store_id`),
  CONSTRAINT `fk_transfer_to` FOREIGN KEY (`to_store_id`) REFERENCES `Store` (`store_id`),
  CONSTRAINT `fk_transfer_requester` FOREIGN KEY (`requested_by`) REFERENCES `Employee` (`employee_id`) ON DELETE SET NULL,
  CONSTRAINT `fk_transfer_approver` FOREIGN KEY (`approved_by`) REFERENCES `Employee` (`employee_id`) ON DELETE SET NULL,
  CONSTRAINT `ck_transfer_diff` CHECK (`from_store_id` <> `to_store_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='门店调拨单';

CREATE TABLE `StockTransferItem` (
  `transfer_item_id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `transfer_id`      BIGINT UNSIGNED NOT NULL,
  `product_id`       VARCHAR(20) NOT NULL,
  `batch_id`         BIGINT UNSIGNED DEFAULT NULL,
  `quantity`         INT         NOT NULL,
  PRIMARY KEY (`transfer_item_id`),
  KEY `idx_ti_transfer` (`transfer_id`),
  CONSTRAINT `fk_ti_transfer` FOREIGN KEY (`transfer_id`) REFERENCES `StockTransfer` (`transfer_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_ti_product` FOREIGN KEY (`product_id`) REFERENCES `Product` (`product_id`),
  CONSTRAINT `fk_ti_batch` FOREIGN KEY (`batch_id`) REFERENCES `InventoryBatch` (`batch_id`) ON DELETE SET NULL,
  CONSTRAINT `ck_ti_qty` CHECK (`quantity` > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='调拨明细';

CREATE TABLE `WasteRecord` (
  `waste_id`     BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `store_id`     VARCHAR(20) NOT NULL,
  `product_id`   VARCHAR(20) NOT NULL,
  `batch_id`     BIGINT UNSIGNED DEFAULT NULL,
  `quantity`     INT         NOT NULL,
  `reason`       ENUM('过期','破损','鲜食下架','其他') NOT NULL,
  `waste_amount` DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  `operator_id`  VARCHAR(20) DEFAULT NULL,
  `created_at`   DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`waste_id`),
  KEY `idx_waste_store_time` (`store_id`, `created_at`),
  KEY `idx_waste_product` (`product_id`),
  CONSTRAINT `fk_waste_store` FOREIGN KEY (`store_id`) REFERENCES `Store` (`store_id`),
  CONSTRAINT `fk_waste_product` FOREIGN KEY (`product_id`) REFERENCES `Product` (`product_id`),
  CONSTRAINT `fk_waste_batch` FOREIGN KEY (`batch_id`) REFERENCES `InventoryBatch` (`batch_id`) ON DELETE SET NULL,
  CONSTRAINT `fk_waste_operator` FOREIGN KEY (`operator_id`) REFERENCES `Employee` (`employee_id`) ON DELETE SET NULL,
  CONSTRAINT `ck_waste_qty` CHECK (`quantity` > 0),
  CONSTRAINT `ck_waste_amount` CHECK (`waste_amount` >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='报损/废弃记录';

-- ---------------------------------------------------------
-- 7. 审计日志
-- ---------------------------------------------------------

CREATE TABLE `AuditLog` (
  `audit_id`     BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `employee_id`  VARCHAR(20) DEFAULT NULL,
  `action`       VARCHAR(50) NOT NULL COMMENT 'CREATE/UPDATE/DELETE/LOGIN/ADJUST…',
  `entity_type`  VARCHAR(50) NOT NULL,
  `entity_id`    VARCHAR(50) NOT NULL,
  `before_json`  JSON        DEFAULT NULL,
  `after_json`   JSON        DEFAULT NULL,
  `ip`           VARCHAR(45) DEFAULT NULL,
  `created_at`   DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`audit_id`),
  KEY `idx_audit_entity` (`entity_type`, `entity_id`),
  KEY `idx_audit_time` (`created_at`),
  KEY `idx_audit_employee` (`employee_id`),
  CONSTRAINT `fk_audit_employee` FOREIGN KEY (`employee_id`) REFERENCES `Employee` (`employee_id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='操作审计日志';
