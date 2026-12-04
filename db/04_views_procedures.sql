-- =========================================================
-- 拾贰 · 数据库系统
-- 04_views_procedures.sql — 面向运营与校验的视图 / 安全库存过程
-- =========================================================

USE `shier_mart`;
SET NAMES utf8mb4;

-- ---------------------------------------------------------
-- 1. 库存状态与补货
-- ---------------------------------------------------------

CREATE OR REPLACE VIEW `v_inventory_status` AS
SELECT
  i.`store_id`,
  s.`store_name`,
  i.`product_id`,
  p.`product_name`,
  p.`category`,
  i.`stock_quantity`,
  i.`replenish_threshold`,
  i.`safety_stock`,
  CASE
    WHEN i.`stock_quantity` = 0 THEN '断货'
    WHEN i.`stock_quantity` <= i.`replenish_threshold` THEN '低库存'
    ELSE '健康'
  END AS `stock_status`,
  GREATEST(i.`replenish_threshold` - i.`stock_quantity`, 0) AS `gap_to_threshold`,
  GREATEST(i.`replenish_threshold` * 2 - i.`stock_quantity`, 0) AS `suggested_replenish`
FROM `Inventory` i
JOIN `Store` s ON s.`store_id` = i.`store_id`
JOIN `Product` p ON p.`product_id` = i.`product_id`;

CREATE OR REPLACE VIEW `v_store_health` AS
SELECT
  s.`store_id`,
  s.`store_name`,
  COUNT(i.`product_id`) AS `sku_count`,
  SUM(CASE WHEN i.`stock_quantity` = 0 THEN 1 ELSE 0 END) AS `out_count`,
  SUM(CASE WHEN i.`stock_quantity` > 0 AND i.`stock_quantity` <= i.`replenish_threshold` THEN 1 ELSE 0 END) AS `low_count`,
  SUM(CASE WHEN i.`stock_quantity` > i.`replenish_threshold` THEN 1 ELSE 0 END) AS `healthy_count`
FROM `Store` s
LEFT JOIN `Inventory` i ON i.`store_id` = s.`store_id`
GROUP BY s.`store_id`, s.`store_name`;

CREATE OR REPLACE VIEW `v_replenishment` AS
SELECT
  i.`store_id`,
  s.`store_name`,
  i.`product_id`,
  p.`product_name`,
  p.`category`,
  i.`stock_quantity`,
  i.`replenish_threshold`,
  GREATEST(i.`replenish_threshold` * 2 - i.`stock_quantity`, 0) AS `suggested_qty`,
  (SELECT ps.`supplier_id`
     FROM `ProductSupplier` ps
    WHERE ps.`product_id` = i.`product_id` AND ps.`is_primary` = 1
    LIMIT 1) AS `primary_supplier_id`
FROM `Inventory` i
JOIN `Store` s ON s.`store_id` = i.`store_id`
JOIN `Product` p ON p.`product_id` = i.`product_id`
WHERE i.`stock_quantity` <= i.`replenish_threshold`;

-- ---------------------------------------------------------
-- 2. 订单 / 积分 / 会员一致性
-- ---------------------------------------------------------

CREATE OR REPLACE VIEW `v_order_reconciliation` AS
SELECT
  o.`transaction_id`,
  o.`store_id`,
  s.`store_name`,
  o.`member_id`,
  m.`name` AS `member_name`,
  o.`transaction_time`,
  o.`item_amount`,
  o.`discount_amount`,
  o.`total_amount`,
  o.`paid_amount`,
  COALESCE(SUM(d.`subtotal`), 0) AS `detail_sum`,
  COUNT(d.`detail_id`) AS `line_count`,
  ROUND(o.`total_amount` - COALESCE(SUM(d.`subtotal`), 0), 2) AS `total_diff`,
  ROUND(o.`item_amount` - COALESCE(SUM(d.`subtotal`), 0), 2) AS `item_diff`,
  CASE
    WHEN ABS(o.`total_amount` - COALESCE(SUM(d.`subtotal`), 0)) < 0.005 THEN '一致'
    ELSE '异常'
  END AS `check_status`
FROM `SalesOrder` o
JOIN `Store` s ON s.`store_id` = o.`store_id`
JOIN `Member` m ON m.`member_id` = o.`member_id`
LEFT JOIN `SalesDetail` d ON d.`transaction_id` = o.`transaction_id`
GROUP BY
  o.`transaction_id`, o.`store_id`, s.`store_name`, o.`member_id`, m.`name`,
  o.`transaction_time`, o.`item_amount`, o.`discount_amount`, o.`total_amount`, o.`paid_amount`;

CREATE OR REPLACE VIEW `v_member_points_check` AS
SELECT
  m.`member_id`,
  m.`name`,
  m.`total_points`,
  p.`balance_after` AS `latest_balance_after`,
  p.`change_time` AS `latest_change_time`,
  CASE
    WHEN p.`change_id` IS NULL THEN '无流水'
    WHEN m.`total_points` = p.`balance_after` THEN '一致'
    ELSE '不一致'
  END AS `check_status`,
  CASE WHEN p.`change_id` IS NULL THEN NULL ELSE m.`total_points` - p.`balance_after` END AS `diff`
FROM `Member` m
LEFT JOIN `PointsChangeLog` p
  ON p.`change_id` = (
    SELECT p2.`change_id`
      FROM `PointsChangeLog` p2
     WHERE p2.`member_id` = m.`member_id`
     ORDER BY p2.`change_time` DESC, p2.`change_id` DESC
     LIMIT 1
  );

CREATE OR REPLACE VIEW `v_points_timeline` AS
SELECT
  p.`change_id`,
  p.`member_id`,
  m.`name` AS `member_name`,
  p.`transaction_id`,
  p.`change_points`,
  p.`change_type`,
  p.`change_time`,
  p.`balance_after`,
  COALESCE(
    LAG(p.`balance_after`) OVER (
      PARTITION BY p.`member_id` ORDER BY p.`change_time`, p.`change_id`
    ),
    p.`balance_after` - p.`change_points`
  ) AS `previous_balance`,
  p.`balance_after` - COALESCE(
    LAG(p.`balance_after`) OVER (
      PARTITION BY p.`member_id` ORDER BY p.`change_time`, p.`change_id`
    ),
    p.`balance_after` - p.`change_points`
  ) AS `balance_delta`
FROM `PointsChangeLog` p
JOIN `Member` m ON m.`member_id` = p.`member_id`;

-- ---------------------------------------------------------
-- 3. 销售汇总
-- ---------------------------------------------------------

CREATE OR REPLACE VIEW `v_daily_sales` AS
SELECT
  o.`business_date`,
  o.`store_id`,
  s.`store_name`,
  COUNT(DISTINCT o.`transaction_id`) AS `order_count`,
  COUNT(DISTINCT o.`member_id`) AS `member_count`,
  COALESCE(SUM(o.`total_amount`), 0) AS `sales_amount`,
  COALESCE(SUM(o.`item_amount`), 0) AS `item_amount`,
  ROUND(COALESCE(SUM(o.`total_amount`), 0) / NULLIF(COUNT(DISTINCT o.`transaction_id`), 0), 2) AS `avg_order_value`
FROM `SalesOrder` o
JOIN `Store` s ON s.`store_id` = o.`store_id`
GROUP BY o.`business_date`, o.`store_id`, s.`store_name`;

CREATE OR REPLACE VIEW `v_product_sales` AS
SELECT
  d.`product_id`,
  p.`product_name`,
  p.`category`,
  SUM(d.`quantity`) AS `qty`,
  COALESCE(SUM(d.`subtotal`), 0) AS `sales_amount`,
  COUNT(DISTINCT d.`transaction_id`) AS `order_count`
FROM `SalesDetail` d
JOIN `Product` p ON p.`product_id` = d.`product_id`
GROUP BY d.`product_id`, p.`product_name`, p.`category`;

CREATE OR REPLACE VIEW `v_hourly_sales` AS
SELECT
  o.`store_id`,
  o.`business_date`,
  HOUR(o.`transaction_time`) AS `hour_of_day`,
  COUNT(*) AS `order_count`,
  COALESCE(SUM(o.`total_amount`), 0) AS `sales_amount`
FROM `SalesOrder` o
GROUP BY o.`store_id`, o.`business_date`, HOUR(o.`transaction_time`);

-- ---------------------------------------------------------
-- 4. 效期 / 采购 / 班次
-- ---------------------------------------------------------

CREATE OR REPLACE VIEW `v_expiring_batches` AS
SELECT
  b.`batch_id`,
  b.`store_id`,
  s.`store_name`,
  b.`product_id`,
  p.`product_name`,
  b.`batch_no`,
  b.`expiry_date`,
  b.`quantity_on_hand`,
  DATEDIFF(b.`expiry_date`, CURDATE()) AS `days_left`,
  CASE
    WHEN b.`expiry_date` < CURDATE() THEN '已过期'
    WHEN DATEDIFF(b.`expiry_date`, CURDATE()) <= 2 THEN '临期'
    ELSE '正常'
  END AS `expiry_status`
FROM `InventoryBatch` b
JOIN `Store` s ON s.`store_id` = b.`store_id`
JOIN `Product` p ON p.`product_id` = b.`product_id`
WHERE b.`quantity_on_hand` > 0
  AND b.`expiry_date` IS NOT NULL
  AND b.`expiry_date` <= DATE_ADD(CURDATE(), INTERVAL 7 DAY);

CREATE OR REPLACE VIEW `v_purchase_progress` AS
SELECT
  po.`purchase_id`,
  po.`purchase_no`,
  po.`store_id`,
  po.`supplier_id`,
  po.`status`,
  po.`order_date`,
  po.`expected_date`,
  COALESCE(SUM(poi.`ordered_qty`), 0) AS `ordered_qty`,
  COALESCE(SUM(poi.`received_qty`), 0) AS `received_qty`,
  CASE WHEN COALESCE(SUM(poi.`ordered_qty`), 0) = 0 THEN 0
       ELSE ROUND(SUM(poi.`received_qty`) / SUM(poi.`ordered_qty`) * 100, 1)
  END AS `receive_rate`
FROM `PurchaseOrder` po
LEFT JOIN `PurchaseOrderItem` poi ON poi.`purchase_id` = po.`purchase_id`
GROUP BY po.`purchase_id`, po.`purchase_no`, po.`store_id`, po.`supplier_id`,
         po.`status`, po.`order_date`, po.`expected_date`;

CREATE OR REPLACE VIEW `v_shift_summary` AS
SELECT
  sh.`shift_id`,
  sh.`shift_no`,
  sh.`store_id`,
  st.`store_name`,
  sh.`employee_id`,
  e.`employee_name`,
  sh.`business_date`,
  sh.`status`,
  sh.`opening_cash`,
  sh.`closing_cash`,
  COALESCE(o.`order_count`, 0) AS `order_count`,
  COALESCE(o.`sales_amount`, 0) AS `sales_amount`,
  COALESCE(c.`cash_amount`, 0) AS `cash_amount`,
  CASE
    WHEN sh.`closing_cash` IS NULL THEN NULL
    ELSE ROUND(sh.`closing_cash` - sh.`opening_cash` - COALESCE(c.`cash_amount`, 0), 2)
  END AS `cash_difference`
FROM `Shift` sh
JOIN `Store` st ON st.`store_id` = sh.`store_id`
JOIN `Employee` e ON e.`employee_id` = sh.`employee_id`
LEFT JOIN (
  SELECT `shift_id`, COUNT(*) AS `order_count`, SUM(`total_amount`) AS `sales_amount`
  FROM `SalesOrder`
  GROUP BY `shift_id`
) o ON o.`shift_id` = sh.`shift_id`
LEFT JOIN (
  SELECT o2.`shift_id`, SUM(p.`amount`) AS `cash_amount`
  FROM `SalesOrder` o2
  JOIN `Payment` p ON p.`transaction_id` = o2.`transaction_id`
  WHERE p.`payment_method` = '现金' AND p.`status` = '成功'
  GROUP BY o2.`shift_id`
) c ON c.`shift_id` = sh.`shift_id`;

-- ---------------------------------------------------------
-- 5. 账本一致性校验
-- ---------------------------------------------------------

CREATE OR REPLACE VIEW `v_inventory_ledger_check` AS
SELECT
  i.`store_id`,
  i.`product_id`,
  p.`product_name`,
  i.`stock_quantity`,
  t.`stock_after` AS `ledger_stock`,
  i.`stock_quantity` - t.`stock_after` AS `diff`
FROM `Inventory` i
JOIN `Product` p ON p.`product_id` = i.`product_id`
LEFT JOIN `InventoryTransaction` t
  ON t.`movement_id` = (
    SELECT t2.`movement_id`
      FROM `InventoryTransaction` t2
     WHERE t2.`store_id` = i.`store_id` AND t2.`product_id` = i.`product_id`
     ORDER BY t2.`created_at` DESC, t2.`movement_id` DESC
     LIMIT 1
  );

CREATE OR REPLACE VIEW `v_batch_stock_check` AS
SELECT
  i.`store_id`,
  i.`product_id`,
  p.`product_name`,
  i.`stock_quantity`,
  COALESCE(SUM(b.`quantity_on_hand`), 0) AS `batch_total`,
  i.`stock_quantity` - COALESCE(SUM(b.`quantity_on_hand`), 0) AS `diff`
FROM `Inventory` i
JOIN `Product` p ON p.`product_id` = i.`product_id`
LEFT JOIN `InventoryBatch` b
  ON b.`store_id` = i.`store_id` AND b.`product_id` = i.`product_id`
GROUP BY i.`store_id`, i.`product_id`, p.`product_name`, i.`stock_quantity`
HAVING COUNT(b.`batch_id`) > 0;

-- ---------------------------------------------------------
-- 6. 安全操作过程
-- ---------------------------------------------------------

DROP PROCEDURE IF EXISTS `sp_adjust_stock`;

DELIMITER $$
CREATE PROCEDURE `sp_adjust_stock`(
  IN  p_store_id    VARCHAR(20),
  IN  p_product_id  VARCHAR(20),
  IN  p_new_qty     INT,
  IN  p_change_type VARCHAR(20),
  IN  p_reason      VARCHAR(255),
  IN  p_operator_id VARCHAR(20),
  OUT p_movement_id BIGINT
)
BEGIN
  DECLARE v_old_qty INT DEFAULT NULL;
  DECLARE v_delta   INT DEFAULT 0;

  IF p_new_qty IS NULL OR p_new_qty < 0 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = '库存数量必须为大于等于 0 的整数';
  END IF;

  START TRANSACTION;

  SELECT `stock_quantity` INTO v_old_qty
    FROM `Inventory`
   WHERE `store_id` = p_store_id AND `product_id` = p_product_id
   FOR UPDATE;

  IF v_old_qty IS NULL THEN
    ROLLBACK;
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = '库存记录不存在';
  END IF;

  SET v_delta = p_new_qty - v_old_qty;
  IF v_delta = 0 THEN
    ROLLBACK;
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = '库存未发生变化，无需调整';
  END IF;

  UPDATE `Inventory`
     SET `stock_quantity` = p_new_qty,
         `version` = `version` + 1
   WHERE `store_id` = p_store_id AND `product_id` = p_product_id;

  INSERT INTO `InventoryTransaction`
    (`store_id`, `product_id`, `change_type`, `quantity_change`, `stock_after`,
     `reference_type`, `reference_id`, `operator_id`, `remark`, `created_at`)
  VALUES
    (p_store_id, p_product_id, p_change_type, v_delta, p_new_qty,
     'ManualAdjust', CONCAT('ADJ-', UNIX_TIMESTAMP()), p_operator_id, p_reason, NOW());

  SET p_movement_id = LAST_INSERT_ID();
  COMMIT;
END$$
DELIMITER ;

DROP PROCEDURE IF EXISTS `sp_redeem_points`;

DELIMITER $$
CREATE PROCEDURE `sp_redeem_points`(
  IN  p_member_id   VARCHAR(20),
  IN  p_points      INT,
  IN  p_rule_id     VARCHAR(20),
  IN  p_operator_id VARCHAR(20),
  OUT p_change_id   VARCHAR(20)
)
BEGIN
  DECLARE v_balance INT DEFAULT NULL;
  DECLARE v_new     INT DEFAULT 0;
  DECLARE v_rule    VARCHAR(20) DEFAULT NULL;

  IF p_points IS NULL OR p_points <= 0 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = '兑换积分必须为正整数';
  END IF;

  START TRANSACTION;

  SELECT `total_points` INTO v_balance
    FROM `Member`
   WHERE `member_id` = p_member_id
   FOR UPDATE;

  IF v_balance IS NULL THEN
    ROLLBACK;
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = '会员不存在';
  END IF;

  IF v_balance < p_points THEN
    ROLLBACK;
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = '积分不足';
  END IF;

  SET v_new = v_balance - p_points;
  SET v_rule = COALESCE(p_rule_id, 'PT002');
  SET p_change_id = CONCAT('C', DATE_FORMAT(NOW(), '%Y%m%d%H%i%s'), LPAD(FLOOR(RAND() * 1000), 3, '0'));

  UPDATE `Member` SET `total_points` = v_new WHERE `member_id` = p_member_id;

  INSERT INTO `PointsChangeLog`
    (`change_id`, `member_id`, `transaction_id`, `change_points`, `change_type`,
     `change_time`, `balance_after`, `rule_id`, `operator_id`, `remark`)
  VALUES
    (p_change_id, p_member_id, NULL, -p_points, '积分兑换',
     NOW(), v_new, v_rule, p_operator_id, '积分兑换');

  COMMIT;
END$$
DELIMITER ;
