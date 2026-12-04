-- =========================================================
-- 拾贰 · 数据库系统
-- 05_queries.sql — 运营查询与一致性验收
-- 基线：MySQL 8.0.24+
-- 用法：先按顺序执行 00 → 04，再执行本文件中的查询。
-- =========================================================

USE `shier_mart`;
SET NAMES utf8mb4;

-- 说明：本文件只包含 SELECT，不修改任何业务数据。
-- 每个小节末尾的“预期”注释对应 03_seed.sql 的示例快照（2026-12-03 09:40）。


-- =========================================================
-- A. 驾驶舱与经营分析
-- =========================================================

-- A1. 快照日经营概览
SELECT
  o.`business_date`,
  COUNT(DISTINCT o.`transaction_id`) AS `order_count`,
  COUNT(DISTINCT o.`member_id`)      AS `member_count`,
  ROUND(SUM(o.`total_amount`), 2)    AS `sales_amount`,
  ROUND(AVG(o.`total_amount`), 2)    AS `avg_order_value`,
  SUM(CASE WHEN o.`channel` = '门店POS' THEN 1 ELSE 0 END) AS `pos_order_count`
FROM `SalesOrder` o
WHERE o.`business_date` = '2026-12-03'
GROUP BY o.`business_date`;

-- A2. 门店库存健康
SELECT *
FROM `v_store_health`
ORDER BY `out_count` DESC, `low_count` DESC, `store_id`;

-- A3. 门店销售排行（订单、会员、客单价、毛利）
SELECT
  s.`store_id`,
  s.`store_name`,
  COALESCE(o.`order_count`, 0)     AS `order_count`,
  COALESCE(o.`member_count`, 0)    AS `member_count`,
  COALESCE(o.`sales_amount`, 0)    AS `sales_amount`,
  COALESCE(o.`avg_order_value`, 0) AS `avg_order_value`,
  COALESCE(g.`gross_margin`, 0)    AS `gross_margin`
FROM `Store` s
LEFT JOIN (
  SELECT `store_id`,
         COUNT(*) AS `order_count`,
         COUNT(DISTINCT `member_id`) AS `member_count`,
         SUM(`total_amount`) AS `sales_amount`,
         AVG(`total_amount`) AS `avg_order_value`
  FROM `SalesOrder`
  WHERE `order_status` <> '已作废'
  GROUP BY `store_id`
) o ON o.`store_id` = s.`store_id`
LEFT JOIN (
  SELECT o2.`store_id`,
         SUM(d.`quantity` * (d.`deal_price` - p.`cost_price`)) AS `gross_margin`
  FROM `SalesOrder` o2
  JOIN `SalesDetail` d ON d.`transaction_id` = o2.`transaction_id`
  JOIN `Product` p ON p.`product_id` = d.`product_id`
  WHERE o2.`order_status` <> '已作废'
  GROUP BY o2.`store_id`
) g ON g.`store_id` = s.`store_id`
ORDER BY `sales_amount` DESC;

-- A4. 商品销售 TOP 10
SELECT *
FROM `v_product_sales`
ORDER BY `sales_amount` DESC, `qty` DESC
LIMIT 10;

-- A5. 会员价值排行
SELECT
  m.`member_id`,
  m.`name`,
  COALESCE(ml.`level_name`, '未分级') AS `level_name`,
  m.`total_points`,
  COUNT(o.`transaction_id`) AS `order_count`,
  COALESCE(SUM(o.`total_amount`), 0) AS `spend_amount`,
  MAX(o.`transaction_time`) AS `last_order_at`
FROM `Member` m
LEFT JOIN `MemberLevel` ml ON ml.`level_id` = m.`level_id`
LEFT JOIN `SalesOrder` o
  ON o.`member_id` = m.`member_id` AND o.`order_status` <> '已作废'
GROUP BY m.`member_id`, m.`name`, ml.`level_name`, m.`total_points`
ORDER BY `spend_amount` DESC, `total_points` DESC;

-- A6. 分时段销售
SELECT *
FROM `v_hourly_sales`
ORDER BY `business_date`, `store_id`, `hour_of_day`;

-- A7. 品类销售占比
SELECT
  p.`category`,
  SUM(d.`quantity`) AS `qty`,
  ROUND(SUM(d.`subtotal`), 2) AS `sales_amount`,
  ROUND(SUM(d.`subtotal`) / (SELECT SUM(`subtotal`) FROM `SalesDetail`) * 100, 1) AS `share_pct`
FROM `SalesDetail` d
JOIN `Product` p ON p.`product_id` = d.`product_id`
GROUP BY p.`category`
ORDER BY `sales_amount` DESC;


-- =========================================================
-- B. 库存与供应链
-- =========================================================

-- B1. 非健康库存（断货 / 低库存）
-- 预期：断货 1 行（S01 / P05），低库存 5 行，共 6 行。
SELECT
  `store_id`, `store_name`, `product_id`, `product_name`, `category`,
  `stock_quantity`, `replenish_threshold`, `safety_stock`,
  `stock_status`, `gap_to_threshold`, `suggested_replenish`
FROM `v_inventory_status`
WHERE `stock_status` <> '健康'
ORDER BY FIELD(`stock_status`, '断货', '低库存'), `store_id`, `product_id`;

-- B2. 补货建议（含主供应商）
SELECT *
FROM `v_replenishment`
ORDER BY `store_id`, `suggested_qty` DESC, `product_id`;

-- B3. 临期 / 已过期批次（未来 7 天）
-- 预期：4 行（S03 P07 临期 1 天；其余 3 个批次 5～7 天内到期）。
SELECT *
FROM `v_expiring_batches`
ORDER BY `days_left`, `store_id`, `product_id`;

-- B4. 采购进度
-- 预期：PO20261203001 收货率 0%，PO20261201002 收货率 100%。
SELECT *
FROM `v_purchase_progress`
ORDER BY `order_date` DESC;

-- B5. 库存流水回放（以望京店鲜奶为例）
-- 预期：期初 8 → 采购入库 68 → 销售出库 28，replay_stock 与 stock_after 完全一致。
SELECT
  t.`movement_id`,
  t.`created_at`,
  t.`change_type`,
  t.`quantity_change`,
  t.`stock_after`,
  SUM(t.`quantity_change`) OVER (
    PARTITION BY t.`store_id`, t.`product_id`
    ORDER BY t.`created_at`, t.`movement_id`
  ) AS `replay_stock`,
  t.`reference_type`,
  t.`reference_id`
FROM `InventoryTransaction` t
WHERE t.`store_id` = 'S03' AND t.`product_id` = 'P07'
ORDER BY t.`created_at`, t.`movement_id`;

-- B6. 盘点差异
-- 预期：空集（示例盘点单 3 个单品账实一致）。
SELECT
  c.`count_no`,
  c.`store_id`,
  c.`count_date`,
  ci.`product_id`,
  p.`product_name`,
  ci.`system_qty`,
  ci.`counted_qty`,
  ci.`difference`,
  ci.`reason`
FROM `InventoryCountItem` ci
JOIN `InventoryCount` c ON c.`count_id` = ci.`count_id`
JOIN `Product` p ON p.`product_id` = ci.`product_id`
WHERE ci.`difference` <> 0
ORDER BY c.`count_date`, ci.`product_id`;

-- B7. 报损与调拨
SELECT
  w.`waste_id`,
  w.`created_at`,
  s.`store_name`,
  p.`product_name`,
  w.`quantity`,
  w.`reason`,
  w.`waste_amount`,
  e.`employee_name` AS `operator_name`
FROM `WasteRecord` w
JOIN `Store` s ON s.`store_id` = w.`store_id`
JOIN `Product` p ON p.`product_id` = w.`product_id`
LEFT JOIN `Employee` e ON e.`employee_id` = w.`operator_id`
ORDER BY w.`created_at` DESC;

SELECT
  t.`transfer_no`,
  fs.`store_name` AS `from_store`,
  ts.`store_name` AS `to_store`,
  t.`status`,
  p.`product_name`,
  ti.`quantity`,
  t.`remark`
FROM `StockTransfer` t
JOIN `Store` fs ON fs.`store_id` = t.`from_store_id`
JOIN `Store` ts ON ts.`store_id` = t.`to_store_id`
JOIN `StockTransferItem` ti ON ti.`transfer_id` = t.`transfer_id`
JOIN `Product` p ON p.`product_id` = ti.`product_id`
ORDER BY t.`created_at` DESC;


-- =========================================================
-- C. 交易与支付
-- =========================================================

-- C1. 订单金额一致性（total_amount vs Σ subtotal）
-- 预期：仅 T20261202001 异常，total_diff = 10.00。
SELECT
  `transaction_id`, `store_name`, `member_name`, `transaction_time`,
  `item_amount`, `total_amount`, `detail_sum`, `total_diff`, `check_status`
FROM `v_order_reconciliation`
WHERE `check_status` = '异常';

-- C2. 支付与结算校验
-- 预期：空集（每笔订单支付合计 = total_amount，且 paid_amount - change_amount = total_amount）。
SELECT
  o.`transaction_id`,
  o.`total_amount`,
  o.`paid_amount`,
  o.`change_amount`,
  COALESCE(SUM(p.`amount`), 0) AS `payment_sum`,
  ROUND(o.`total_amount` - COALESCE(SUM(p.`amount`), 0), 2) AS `total_diff`,
  ROUND(o.`paid_amount` - o.`change_amount` - o.`total_amount`, 2) AS `settle_diff`
FROM `SalesOrder` o
LEFT JOIN `Payment` p
  ON p.`transaction_id` = o.`transaction_id` AND p.`status` = '成功'
GROUP BY o.`transaction_id`, o.`total_amount`, o.`paid_amount`, o.`change_amount`
HAVING ABS(`total_diff`) >= 0.005 OR ABS(`settle_diff`) >= 0.005;

-- C3. 组合支付明细
SELECT
  o.`transaction_id`,
  o.`total_amount`,
  p.`payment_method`,
  p.`amount`,
  p.`status`,
  p.`trade_no`,
  p.`paid_at`
FROM `SalesOrder` o
JOIN `Payment` p ON p.`transaction_id` = o.`transaction_id`
ORDER BY o.`transaction_time` DESC, p.`payment_id`;

-- C4. 退货单（示例数据暂无退货，返回空集）
SELECT
  r.`return_no`,
  r.`original_transaction_id`,
  r.`return_time`,
  r.`total_amount`,
  r.`refund_method`,
  r.`status`,
  COUNT(rd.`return_detail_id`) AS `line_count`
FROM `SalesReturn` r
LEFT JOIN `SalesReturnDetail` rd ON rd.`return_id` = r.`return_id`
GROUP BY r.`return_id`, r.`return_no`, r.`original_transaction_id`,
         r.`return_time`, r.`total_amount`, r.`refund_method`, r.`status`
ORDER BY r.`return_time` DESC;

-- C5. 会员 360（示例：M001 张伟）
SET @member_id = 'M001';

SELECT
  m.`member_id`,
  m.`name`,
  m.`phone`,
  m.`register_date`,
  m.`total_points`,
  COALESCE(ml.`level_name`, '未分级') AS `level_name`,
  m.`last_visit_at`,
  (SELECT COUNT(*) FROM `SalesOrder` o
    WHERE o.`member_id` = m.`member_id` AND o.`order_status` <> '已作废') AS `order_count`,
  (SELECT COALESCE(SUM(o.`total_amount`), 0) FROM `SalesOrder` o
    WHERE o.`member_id` = m.`member_id` AND o.`order_status` <> '已作废') AS `spend_amount`,
  (SELECT MAX(o.`transaction_time`) FROM `SalesOrder` o
    WHERE o.`member_id` = m.`member_id`) AS `last_order_at`,
  (SELECT COUNT(*) FROM `MemberCoupon` mc
    WHERE mc.`member_id` = m.`member_id` AND mc.`status` = '未使用') AS `unused_coupon_count`
FROM `Member` m
LEFT JOIN `MemberLevel` ml ON ml.`level_id` = m.`level_id`
WHERE m.`member_id` = @member_id;

SELECT
  o.`transaction_id`, o.`store_id`, o.`transaction_time`,
  o.`item_amount`, o.`discount_amount`, o.`total_amount`, o.`order_status`
FROM `SalesOrder` o
WHERE o.`member_id` = @member_id
ORDER BY o.`transaction_time` DESC;

SELECT
  p.`change_id`, p.`transaction_id`, p.`change_points`, p.`change_type`,
  p.`change_time`, p.`balance_after`, p.`remark`
FROM `PointsChangeLog` p
WHERE p.`member_id` = @member_id
ORDER BY p.`change_time`, p.`change_id`;


-- =========================================================
-- D. 积分一致性
-- =========================================================

-- D1. 会员积分余额校验
-- 预期：M005 刘洋为“无流水”，其余会员均为“一致”。
SELECT *
FROM `v_member_points_check`
WHERE `check_status` <> '一致'
ORDER BY `member_id`;

-- D2. 积分时间线（示例：M001 张伟 24 → 9 → 31）
SELECT *
FROM `v_points_timeline`
WHERE `member_id` = 'M001'
ORDER BY `change_time`, `change_id`;

-- D3. 积分流水连续性（上一条 balance_after 应等于本条 balance_after - change_points）
-- 预期：所有行 continuity = '连续'。
WITH `ordered` AS (
  SELECT
    p.`member_id`,
    p.`change_id`,
    p.`change_time`,
    p.`change_points`,
    p.`balance_after`,
    LAG(p.`balance_after`) OVER (
      PARTITION BY p.`member_id` ORDER BY p.`change_time`, p.`change_id`
    ) AS `prev_balance`
  FROM `PointsChangeLog` p
)
SELECT
  `member_id`, `change_id`, `change_time`, `change_points`, `balance_after`,
  `prev_balance`,
  `balance_after` - `change_points` AS `expected_prev`,
  CASE
    WHEN `prev_balance` IS NULL OR `prev_balance` = `balance_after` - `change_points` THEN '连续'
    ELSE '断裂'
  END AS `continuity`
FROM `ordered`
ORDER BY `member_id`, `change_time`, `change_id`;

-- D4. 积分规则使用情况
SELECT
  r.`rule_id`, r.`rule_name`, r.`rule_type`, r.`status`,
  COUNT(l.`change_id`) AS `log_count`,
  COALESCE(SUM(l.`change_points`), 0) AS `net_points`
FROM `PointsRule` r
LEFT JOIN `PointsChangeLog` l ON l.`rule_id` = r.`rule_id`
GROUP BY r.`rule_id`, r.`rule_name`, r.`rule_type`, r.`status`
ORDER BY `log_count` DESC, r.`rule_id`;


-- =========================================================
-- E. 班次与现金对账
-- =========================================================

-- E1. 班次汇总
-- 预期：4 个已交班/已对账班次 cash_difference = 0；2 个进行中班次为 NULL。
SELECT *
FROM `v_shift_summary`
ORDER BY `business_date` DESC, `shift_id`;

-- E2. 收银员销售汇总
SELECT
  o.`cashier_id`,
  e.`employee_name`,
  s.`store_name`,
  COUNT(*) AS `order_count`,
  ROUND(SUM(o.`total_amount`), 2) AS `sales_amount`,
  ROUND(AVG(o.`total_amount`), 2) AS `avg_order_value`
FROM `SalesOrder` o
JOIN `Employee` e ON e.`employee_id` = o.`cashier_id`
JOIN `Store` s ON s.`store_id` = o.`store_id`
WHERE o.`order_status` <> '已作废'
GROUP BY o.`cashier_id`, e.`employee_name`, s.`store_name`
ORDER BY `sales_amount` DESC;


-- =========================================================
-- F. 促销与优惠券
-- =========================================================

-- F1. 促销活动与适用范围
SELECT
  p.`promotion_id`, p.`promotion_name`, p.`promotion_type`,
  p.`start_at`, p.`end_at`, p.`scope`, p.`priority`, p.`status`,
  GROUP_CONCAT(DISTINCT ps.`store_id` ORDER BY ps.`store_id`) AS `stores`,
  GROUP_CONCAT(DISTINCT pp.`product_id` ORDER BY pp.`product_id`) AS `products`
FROM `Promotion` p
LEFT JOIN `PromotionStore` ps ON ps.`promotion_id` = p.`promotion_id`
LEFT JOIN `PromotionProduct` pp ON pp.`promotion_id` = p.`promotion_id`
GROUP BY p.`promotion_id`, p.`promotion_name`, p.`promotion_type`,
         p.`start_at`, p.`end_at`, p.`scope`, p.`priority`, p.`status`
ORDER BY p.`priority`, p.`promotion_id`;

-- F2. 会员持券
SELECT
  mc.`member_coupon_id`,
  m.`member_id`,
  m.`name`,
  c.`coupon_name`,
  c.`coupon_type`,
  c.`face_value`,
  c.`min_spend`,
  c.`valid_from`,
  c.`valid_to`,
  mc.`status`,
  mc.`issued_at`,
  mc.`used_at`
FROM `MemberCoupon` mc
JOIN `Member` m ON m.`member_id` = mc.`member_id`
JOIN `Coupon` c ON c.`coupon_id` = mc.`coupon_id`
ORDER BY mc.`issued_at` DESC;

-- F3. 订单优惠明细（示例数据暂无核销记录，返回空集）
SELECT
  op.`order_promotion_id`,
  op.`transaction_id`,
  op.`promotion_id`,
  op.`coupon_id`,
  op.`discount_amount`,
  op.`description`,
  op.`created_at`
FROM `OrderPromotion` op
ORDER BY op.`created_at` DESC;


-- =========================================================
-- G. 审计与权限
-- =========================================================

-- G1. 最近审计日志
SELECT
  a.`audit_id`,
  a.`created_at`,
  e.`employee_name`,
  a.`action`,
  a.`entity_type`,
  a.`entity_id`,
  a.`ip`
FROM `AuditLog` a
LEFT JOIN `Employee` e ON e.`employee_id` = a.`employee_id`
ORDER BY a.`created_at` DESC, a.`audit_id` DESC;

-- G2. 角色权限矩阵
SELECT
  r.`role_name`,
  p.`module`,
  GROUP_CONCAT(p.`permission_name` ORDER BY p.`permission_id` SEPARATOR ' / ') AS `permissions`
FROM `Role` r
JOIN `RolePermission` rp ON rp.`role_id` = r.`role_id`
JOIN `Permission` p ON p.`permission_id` = rp.`permission_id`
GROUP BY r.`role_name`, p.`module`
ORDER BY r.`role_name`, p.`module`;


-- =========================================================
-- H. 验收汇总（一行一个检查项）
-- =========================================================

SELECT '订单金额异常' AS `check_item`, COUNT(*) AS `issue_count`
FROM `v_order_reconciliation` WHERE `check_status` = '异常'
UNION ALL
SELECT '积分余额不一致', COUNT(*)
FROM `v_member_points_check` WHERE `check_status` = '不一致'
UNION ALL
SELECT '会员无积分流水', COUNT(*)
FROM `v_member_points_check` WHERE `check_status` = '无流水'
UNION ALL
SELECT '断货 SKU', COUNT(*)
FROM `v_inventory_status` WHERE `stock_status` = '断货'
UNION ALL
SELECT '低库存 SKU', COUNT(*)
FROM `v_inventory_status` WHERE `stock_status` = '低库存'
UNION ALL
SELECT '库存账本不一致', COUNT(*)
FROM `v_inventory_ledger_check` WHERE `diff` <> 0 OR `ledger_stock` IS NULL
UNION ALL
SELECT '批次合计不一致', COUNT(*)
FROM `v_batch_stock_check` WHERE `diff` <> 0
UNION ALL
SELECT '支付金额不一致', COUNT(*)
FROM (
  SELECT o.`transaction_id`
  FROM `SalesOrder` o
  LEFT JOIN `Payment` p
    ON p.`transaction_id` = o.`transaction_id` AND p.`status` = '成功'
  GROUP BY o.`transaction_id`, o.`total_amount`, o.`paid_amount`, o.`change_amount`
  HAVING ABS(o.`total_amount` - COALESCE(SUM(p.`amount`), 0)) >= 0.005
      OR ABS(o.`paid_amount` - o.`change_amount` - o.`total_amount`) >= 0.005
) t
UNION ALL
SELECT '班次现金差异', COUNT(*)
FROM `v_shift_summary` WHERE `cash_difference` IS NOT NULL AND `cash_difference` <> 0
UNION ALL
SELECT '临期批次(≤7天)', COUNT(*)
FROM `v_expiring_batches`
UNION ALL
SELECT '采购未收满', COUNT(*)
FROM `v_purchase_progress` WHERE `receive_rate` < 100;

-- 预期结果（快照 2026-12-03）：
-- 订单金额异常        1  （T20261202001 偏差 10.00）
-- 积分余额不一致      0
-- 会员无积分流水      1  （M005 刘洋）
-- 断货 SKU            1  （S01 / P05）
-- 低库存 SKU          5
-- 库存账本不一致      0
-- 批次合计不一致      0
-- 支付金额不一致      0
-- 班次现金差异        0  （4 个已交班/已对账班次）
-- 临期批次(≤7天)      4
-- 采购未收满          1  （PO20261203001）
