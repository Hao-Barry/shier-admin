# 拾贰 · 便利店数据库系统

面向 7-Eleven 类便利店运营的 MySQL 8.0 数据库设计与示例数据。系统在保留原有 7 张核心表（`Store`、`Member`、`Product`、`Inventory`、`SalesOrder`、`SalesDetail`、`PointsChangeLog`）表名与字段的基础上，增量扩展为 **43 张表**，覆盖单品管理、效期批次、门店订货、收货配送、组合支付、退货、排班对账、促销券、库存流水、盘点调拨、报损、权限与审计。

- 数据库名：`shier_mart`
- 字符集：`utf8mb4` / `utf8mb4_0900_ai_ci`
- 存储引擎：`InnoDB`
- 金额：`DECIMAL(10,2)`；采购与班次金额 `DECIMAL(12,2)`
- 时区：业务时间统一按 `Asia/Shanghai` 存储
- 快照时间：`2026-12-03 09:40`

---

## 1. 目录与执行顺序

```text
db/
├── 00_reset.sql                 # 重建演示库（DROP DATABASE IF EXISTS）
├── 01_schema_foundation.sql     # 主数据 / 组织权限 / 会员 / 商品 / 供应商 / 班次 / 库存（17 表）
├── 02_schema_transactions.sql   # 交易 / 支付退货 / 积分 / 促销 / 供应链 / 库存流水 / 审计（26 表）
├── 03_seed.sql                  # 与前端原型一致的示例数据
├── 04_views_procedures.sql      # 14 个运营视图 + 2 个安全存储过程
├── 05_queries.sql               # 运营查询与一致性验收
└── README.md                    # 本文档
```

必须按 `00 → 01 → 02 → 03 → 04 → 05` 顺序执行。`03_seed.sql` 依赖前两个 Schema 文件，`04_views_procedures.sql` 依赖表和种子数据。

### 快速开始

方式一：MySQL 客户端内执行

```sql
SOURCE D:/TREA-代码编写/db/00_reset.sql;
SOURCE D:/TREA-代码编写/db/01_schema_foundation.sql;
SOURCE D:/TREA-代码编写/db/02_schema_transactions.sql;
SOURCE D:/TREA-代码编写/db/03_seed.sql;
SOURCE D:/TREA-代码编写/db/04_views_procedures.sql;
SOURCE D:/TREA-代码编写/db/05_queries.sql;
```

方式二：命令行（Windows `cmd`）

```bat
mysql -u root -p --default-character-set=utf8mb4 < 00_reset.sql
mysql -u root -p --default-character-set=utf8mb4 < 01_schema_foundation.sql
mysql -u root -p --default-character-set=utf8mb4 < 02_schema_transactions.sql
mysql -u root -p --default-character-set=utf8mb4 < 03_seed.sql
mysql -u root -p --default-character-set=utf8mb4 < 04_views_procedures.sql
```

> PowerShell 不支持 `<` 输入重定向，请使用 `cmd /c` 或 MySQL 客户端内的 `SOURCE`。
> `00_reset.sql` 会删除并重建 `shier_mart`，仅用于演示/开发环境，生产环境禁止直接执行。

---

## 2. 架构总览

### 2.1 核心交易域

```mermaid
erDiagram
  Store ||--o{ Employee : "归属"
  Store ||--o{ Shift : "班次"
  Store ||--o{ SalesOrder : "销售"
  Store ||--o{ Inventory : "库存"
  Shift ||--o{ SalesOrder : "归集"
  Employee ||--o{ Shift : "当班"
  Employee ||--o{ SalesOrder : "收银"
  Member ||--o{ SalesOrder : "消费"
  SalesOrder ||--|{ SalesDetail : "明细"
  SalesOrder ||--o{ Payment : "支付"
  SalesOrder ||--o{ SalesReturn : "退货"
  SalesReturn ||--|{ SalesReturnDetail : "退货明细"
  Product ||--o{ SalesDetail : "商品"
  Product ||--o{ Inventory : "库存"
  Product ||--o{ InventoryBatch : "批次"
```

### 2.2 会员与积分域

```mermaid
erDiagram
  MemberLevel ||--o{ Member : "等级"
  Member ||--o{ PointsChangeLog : "积分流水"
  Member ||--o{ MemberCoupon : "持券"
  PointsRule ||--o{ PointsChangeLog : "规则"
  SalesOrder ||--o{ PointsChangeLog : "关联交易"
  Coupon ||--o{ MemberCoupon : "券模板"
  Coupon ||--o{ OrderPromotion : "券核销"
  Promotion ||--o{ OrderPromotion : "活动"
  Promotion ||--o{ PromotionStore : "适用门店"
  Promotion ||--o{ PromotionProduct : "适用商品"
  SalesOrder ||--o{ OrderPromotion : "订单优惠"
```

### 2.3 供应链与库存域

```mermaid
erDiagram
  Supplier ||--o{ ProductSupplier : "供货"
  Product ||--o{ ProductSupplier : "供货关系"
  Supplier ||--o{ PurchaseOrder : "接单"
  Store ||--o{ PurchaseOrder : "订货"
  PurchaseOrder ||--|{ PurchaseOrderItem : "订货明细"
  PurchaseOrder ||--o{ GoodsReceipt : "收货"
  GoodsReceipt ||--|{ GoodsReceiptItem : "收货批次"
  Supplier ||--o{ Delivery : "配送"
  Delivery ||--|{ DeliveryItem : "配送明细"
  Store ||--o{ InventoryTransaction : "库存流水"
  Product ||--o{ InventoryTransaction : "库存流水"
  InventoryBatch ||--o{ InventoryTransaction : "批次流水"
  Store ||--o{ InventoryCount : "盘点"
  InventoryCount ||--|{ InventoryCountItem : "盘点明细"
  Store ||--o{ StockTransfer : "调出/调入"
  StockTransfer ||--|{ StockTransferItem : "调拨明细"
  Store ||--o{ WasteRecord : "报损"
```

---

## 3. 关键设计决策

1. **保留原表名与字段**：原 7 表不做重命名、不删字段，只追加可空或带默认值的列，降低存量系统迁移风险。
2. **主数据用业务编码，交易表用自增**：`Store/S01`、`Product/P01`、`Member/M001` 等便于跨系统对接；订单明细、库存流水等高频表用 `BIGINT UNSIGNED AUTO_INCREMENT`。
3. **单品管理**：`Product` 扩展条码、品牌、规格、单位、成本价、保质期小时数、温层、鲜食标识，支撑 7-Eleven 式单品维度分析。
4. **效期批次独立成表**：`InventoryBatch` 记录生产日期、到期日、收货时间、批次在库量；`Inventory` 仅保存门店×商品聚合库存。
5. **库存变动唯一账本**：所有入库、出库、报损、盘点、调拨必须写入 `InventoryTransaction`，`stock_after` 可回放校验。
6. **组合支付**：`Payment` 允许一笔订单多条支付记录（微信 + 现金等），为班次现金对账提供依据。
7. **金额冗余但可校验**：`SalesOrder.item_amount/total_amount` 是派生冗余字段，通过 `v_order_reconciliation` 与 `Σ SalesDetail.subtotal` 比对。
8. **积分双重校验**：`Member.total_points` 为冗余余额，最新 `PointsChangeLog.balance_after` 必须与之一致；流水内部用 `LAG` 校验连续性。
9. **不写触发器**：一致性通过视图暴露、通过存储过程与批处理维护，避免隐式副作用和迁移困难。
10. **权限与审计内建**：`Role/Permission/RolePermission/Employee/UserAccount` 支撑最小权限；`AuditLog` 记录关键写操作前后快照。

---

## 4. 表字典（43 张）

### 4.1 组织、门店与权限（7 张）

| 表名 | 说明 | 主键 / 关键字段 | 关键约束 |
|---|---|---|---|
| `Store` | 门店主数据（原表） | `store_id` | `store_code` 唯一；状态枚举 |
| `StoreHours` | 门店营业时间 | `hours_id`；`store_id + day_of_week` 唯一 | 星期 1–7；级联删除 |
| `Role` | 角色 | `role_id` | `role_name` 唯一 |
| `Permission` | 权限点 | `permission_id` | 按模块归类 |
| `RolePermission` | 角色-权限 | `role_id + permission_id` | 双外键级联 |
| `Employee` | 员工 | `employee_id`；`employee_no` 唯一 | 门店可空（总部）；角色必填 |
| `UserAccount` | 登录账号 | `account_id`；`employee_id`、`username` 唯一 | 密码必须为哈希 |

### 4.2 会员（3 张）

| 表名 | 说明 | 主键 / 关键字段 | 关键约束 |
|---|---|---|---|
| `MemberLevel` | 会员等级 | `level_id` | 折扣率、积分倍率；积分门槛 ≥ 0 |
| `Member` | 会员（原表） | `member_id`；`member_no`、`phone` 唯一 | `total_points >= 0` |
| `PointsRule` | 积分规则 | `rule_id` | 类型枚举；比例/门槛 ≥ 0 |

### 4.3 商品与供应商（5 张）

| 表名 | 说明 | 主键 / 关键字段 | 关键约束 |
|---|---|---|---|
| `Category` | 品类 | `category_id` | 支持父子品类；温层枚举 |
| `Product` | 商品（原表） | `product_id`；`barcode` 唯一 | 售价/成本价 ≥ 0；保质期 > 0 |
| `ProductPriceHistory` | 价格变更历史 | `price_id` | 生效区间合法 |
| `Supplier` | 供应商 | `supplier_id` | 账期/现结；提前期 ≥ 0 |
| `ProductSupplier` | 商品-供应商 | `product_id + supplier_id` | 供货价 ≥ 0；最小起订量 > 0 |

### 4.4 交易、支付与退货（5 张）

| 表名 | 说明 | 主键 / 关键字段 | 关键约束 |
|---|---|---|---|
| `SalesOrder` | 销售订单（原表） | `transaction_id` | `member_id NOT NULL`；金额 ≥ 0 |
| `SalesDetail` | 销售明细（原表） | `detail_id`；`transaction_id + line_no` 唯一 | 数量 > 0；金额 ≥ 0 |
| `Payment` | 支付记录 | `payment_id` | 金额 > 0；支持一单多付 |
| `SalesReturn` | 退货单 | `return_id`；`return_no` 唯一 | 关联原订单；退款方式枚举 |
| `SalesReturnDetail` | 退货明细 | `return_detail_id` | 数量 > 0；可关联原明细 |

### 4.5 积分流水（1 张）

| 表名 | 说明 | 主键 / 关键字段 | 关键约束 |
|---|---|---|---|
| `PointsChangeLog` | 积分流水（原表） | `change_id` | `change_points <> 0`；`balance_after >= 0` |

### 4.6 促销与优惠券（6 张）

| 表名 | 说明 | 主键 / 关键字段 | 关键约束 |
|---|---|---|---|
| `Promotion` | 促销活动 | `promotion_id` | 时间窗合法；`rule_json` 存规则参数 |
| `PromotionStore` | 活动适用门店 | `promotion_id + store_id` | 级联删除 |
| `PromotionProduct` | 活动适用商品 | `promotion_id + product_id` | 活动价 ≥ 0 |
| `Coupon` | 优惠券模板 | `coupon_id` | 发行量 ≤ 总量；有效期合法 |
| `MemberCoupon` | 会员持券 | `member_coupon_id` | 已使用必须有核销时间 |
| `OrderPromotion` | 订单优惠核销 | `order_promotion_id` | 活动/券至少一个非空 |

### 4.7 供应链与库存（10 张）

| 表名 | 说明 | 主键 / 关键字段 | 关键约束 |
|---|---|---|---|
| `Shift` | 收银班次 | `shift_id`；`shift_no` 唯一 | 期初/期末现金 ≥ 0；结束时间晚于开始 |
| `Inventory` | 门店×商品库存（原表） | `store_id + product_id` | 数量、阈值 ≥ 0；乐观锁 `version` |
| `InventoryBatch` | 效期批次 | `batch_id`；`store_id + product_id + batch_no` 唯一 | 在库量 ≥ 0；到期日 ≥ 生产日 |
| `PurchaseOrder` | 门店订货单 | `purchase_id`；`purchase_no` 唯一 | 金额 ≥ 0；状态机 |
| `PurchaseOrderItem` | 订货明细 | `po_item_id`；一单内商品唯一 | 订货量 > 0；收货量 ≥ 0 |
| `GoodsReceipt` | 收货单 | `receipt_id`；`receipt_no` 唯一 | 关联订货单可空 |
| `GoodsReceiptItem` | 收货批次明细 | `receipt_item_id` | 数量 > 0；批次日期合法 |
| `Delivery` | 配送计划 | `delivery_id`；`delivery_no` 唯一 | 多温层；状态枚举 |
| `DeliveryItem` | 配送明细 | `delivery_item_id` | 数量 > 0 |
| `InventoryTransaction` | 库存流水账本 | `movement_id` | 变动量 ≠ 0；变动后库存 ≥ 0 |

### 4.8 盘点、调拨、报损与审计（6 张）

| 表名 | 说明 | 主键 / 关键字段 | 关键约束 |
|---|---|---|---|
| `InventoryCount` | 盘点单 | `count_id`；`count_no` 唯一 | 状态机；确认人/时间 |
| `InventoryCountItem` | 盘点明细 | `count_item_id` | `difference = counted_qty - system_qty` |
| `StockTransfer` | 调拨单 | `transfer_id`；`transfer_no` 唯一 | 调出/调入门店不能相同 |
| `StockTransferItem` | 调拨明细 | `transfer_item_id` | 数量 > 0 |
| `WasteRecord` | 报损记录 | `waste_id` | 数量 > 0；报损金额 ≥ 0 |
| `AuditLog` | 操作审计 | `audit_id` | 前后 JSON 快照；按实体/时间索引 |

---

## 5. 视图与存储过程

### 5.1 视图（14 个）

| 视图 | 用途 |
|---|---|
| `v_inventory_status` | 库存健康度：断货 / 低库存 / 健康，含补货缺口 |
| `v_store_health` | 门店 SKU 健康汇总 |
| `v_replenishment` | 补货建议与主供应商 |
| `v_order_reconciliation` | 订单金额对账（total_amount vs Σ subtotal） |
| `v_member_points_check` | 会员积分余额 vs 最新流水余额 |
| `v_points_timeline` | 积分时间线（上一条余额、变动差值） |
| `v_daily_sales` | 日销售汇总 |
| `v_product_sales` | 商品销量 / 销售额 / 订单数 |
| `v_hourly_sales` | 门店分时段销售 |
| `v_expiring_batches` | 临期 / 已过期批次 |
| `v_purchase_progress` | 订货收货进度与收货率 |
| `v_shift_summary` | 班次销售、现金收款与现金差异 |
| `v_inventory_ledger_check` | 聚合库存 vs 最新库存流水 `stock_after` |
| `v_batch_stock_check` | 聚合库存 vs 批次在库量合计 |

> 视图内部使用关联子查询获取“最新一条记录”，避免早期 MySQL 8 版本对视图内 CTE 的兼容性差异；窗口函数仅用于 `v_points_timeline`。

### 5.2 存储过程（2 个）

**库存调整 `sp_adjust_stock`**

```sql
CALL `sp_adjust_stock`(
  'S01', 'P05', 20, '盘点调整', '早班盘点差异校正', 'E002', @movement_id
);
SELECT @movement_id;
```

- `SELECT ... FOR UPDATE` 锁定库存行；
- 事务内更新 `Inventory.stock_quantity` 并递增 `version`；
- 自动写入 `InventoryTransaction`，保证账本可追溯；
- 数量为负、库存不存在、数量未变化时通过 `SIGNAL` 拒绝。

**积分兑换 `sp_redeem_points`**

```sql
CALL `sp_redeem_points`('M001', 10, 'PT002', 'E001', @change_id);
SELECT @change_id;
```

- 锁定会员行，校验余额；
- 扣减 `Member.total_points`；
- 写入 `PointsChangeLog`，`balance_after` 为新余额；
- 余额不足、积分非正数、会员不存在时拒绝。

---

## 6. 一致性规则与验收

| 校验项 | 规则 | 视图 / 查询 | 示例快照预期 |
|---|---|---|---|
| 订单金额 | `ABS(total_amount - Σ subtotal) < 0.005` | `v_order_reconciliation` | 1 笔异常（T20261202001，偏差 10.00） |
| 支付结算 | `Σ Payment.amount = total_amount` 且 `paid_amount - change_amount = total_amount` | `05_queries.sql` C2 | 0 笔异常 |
| 会员积分 | `Member.total_points = 最新 balance_after` | `v_member_points_check` | 0 不一致；1 个无流水（M005） |
| 积分连续性 | 上一条 `balance_after` = 本条 `balance_after - change_points` | `05_queries.sql` D3 | 全部“连续” |
| 聚合库存 | 最新 `InventoryTransaction.stock_after = Inventory.stock_quantity` | `v_inventory_ledger_check` | 0 条差异 |
| 批次合计 | `Σ InventoryBatch.quantity_on_hand = Inventory.stock_quantity` | `v_batch_stock_check` | 0 条差异 |
| 库存健康 | 0 为断货、≤ 阈值为低库存 | `v_inventory_status` | 断货 1、低库存 5 |
| 班次现金 | `closing_cash - opening_cash = 现金支付合计` | `v_shift_summary` | 4 个已结班次差异均为 0 |
| 采购进度 | 收货率 = `received_qty / ordered_qty` | `v_purchase_progress` | 1 单未收满 |

执行 `05_queries.sql` 最后一节 `H. 验收汇总` 可一次得到全部检查项计数。

### 6.1 当前校验状态

- **已通过静态校验**：43 张表、14 个视图均可被 MySQL 方言解析；INSERT 列名、值数量、NOT NULL、ENUM、主键/唯一键重复、外键引用、查询列引用均为 0 错误。
- **已通过实际执行**：在 MySQL 8.0.46 临时实例上按 `00 → 04` 顺序建库，43 张表、14 个视图、2 个存储过程全部创建成功；`05_queries.sql` 全部查询执行成功。
- **验收汇总实测**：订单金额异常 1、积分余额不一致 0、会员无积分流水 1、断货 SKU 1、低库存 SKU 5、库存账本不一致 0、批次合计不一致 0、支付金额不一致 0、班次现金差异 0、临期批次 4、采购未收满 1。
- **存储过程实测**：`sp_adjust_stock('S01','P05',20,...)` 将库存从 0 调整为 20，并写入 `InventoryTransaction`（`stock_after=20`）；`sp_redeem_points('M001',10,...)` 将积分从 31 调整为 21，并写入流水；验证后已重建种子库恢复初始状态。
- **执行中发现并修复**：`OrderPromotion` 的 `ck_op_source` 检查列同时被 `ON DELETE SET NULL` 外键引用，MySQL 报错 3823；已将 `fk_op_promo`、`fk_op_coupon` 改为默认 `RESTRICT`，保留“活动/券至少一个非空”的检查约束。

---

## 7. 索引与性能

已按常见访问路径建立索引：

- 订单：`idx_so_store_time(store_id, transaction_time)`、`idx_so_member_time(member_id, transaction_time)`、`idx_so_business_date`。
- 明细：`uk_sd_tx_line(transaction_id, line_no)`、`idx_sd_product`。
- 库存：`idx_inventory_stock(store_id, stock_quantity)`、`idx_inventory_product`。
- 批次：`idx_batch_expiry(store_id, expiry_date)`、`idx_batch_product`。
- 库存流水：`idx_it_store_product_time(store_id, product_id, created_at)`、`idx_it_ref(reference_type, reference_id)`、`idx_it_time`。
- 积分：`idx_pcl_member_time(member_id, change_time)`、`idx_pcl_tx`。
- 审计：`idx_audit_entity(entity_type, entity_id)`、`idx_audit_time`。

建议：

1. `InventoryTransaction`、`AuditLog` 数据量增大后按 `created_at` 月分区；分区键必须进入主键或唯一键。
2. 报表查询优先使用视图或预聚合日汇总表，避免在交易高峰对 `SalesDetail` 做大范围扫描。
3. 分页使用“业务日期 + 主键”游标，而不是大偏移 `LIMIT`。
4. 上线前用 `EXPLAIN ANALYZE` 验证 `v_*` 视图在真实数据量下的执行计划。
5. 批量导入时关闭自动提交、按主键顺序写入，减少二级索引随机 I/O。

---

## 8. 并发与事务

- `sp_adjust_stock`、`sp_redeem_points` 均使用 `START TRANSACTION` + `SELECT ... FOR UPDATE`，保证同一库存行/会员行串行更新。
- `Inventory.version` 提供乐观锁字段，应用层可扩展为 `UPDATE ... WHERE version = ?`。
- 库存变动与积分变动必须在同一业务事务中写入流水，禁止只改聚合值。
- 订单、支付、退货的写入应由应用服务层统一编排事务；数据库约束负责兜底。
- 死锁重试建议：捕获 MySQL 错误码 `1213`，指数退避重试 2–3 次。

---

## 9. 从 v1（7 表）迁移到 v2（43 表）

### 9.1 迁移步骤

1. **全量备份**：`mysqldump --single-transaction --routines --triggers shier_mart > backup.sql`。
2. **暂停写入**或在只读窗口执行 DDL。
3. **扩展原表列**：先加可空列或带默认值列，避免大表长时间锁表。
4. **创建新增表**：先主数据、后交易表，最后加外键。
5. **回填数据**：批次、支付、库存流水、班次等按历史数据推导。
6. **补约束与索引**：回填完成后再加 `NOT NULL`、`CHECK`、外键和唯一键。
7. **创建视图与存储过程**。
8. **双跑校验**：对比新旧系统订单金额、库存、积分。
9. **切换应用读写**，保留旧表只读一段时间。

### 9.2 原表增量列示例

```sql
-- Store：保留原字段，新增编码、区域、类型、状态
ALTER TABLE `Store`
  ADD COLUMN `store_code` VARCHAR(20) NULL AFTER `store_id`,
  ADD COLUMN `region` VARCHAR(50) NULL,
  ADD COLUMN `store_type` ENUM('直营','加盟') NOT NULL DEFAULT '直营',
  ADD COLUMN `status` ENUM('筹备','营业','停业') NOT NULL DEFAULT '营业',
  ADD COLUMN `open_date` DATE NULL,
  ADD COLUMN `timezone` VARCHAR(40) NOT NULL DEFAULT 'Asia/Shanghai',
  ADD COLUMN `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ADD COLUMN `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP;

-- 回填唯一编码后再加唯一索引
UPDATE `Store` SET `store_code` = CONCAT('STORE-', `store_id`) WHERE `store_code` IS NULL;
ALTER TABLE `Store` MODIFY `store_code` VARCHAR(20) NOT NULL;
ALTER TABLE `Store` ADD UNIQUE KEY `uk_store_code` (`store_code`);
```

```sql
-- Product：单品属性
ALTER TABLE `Product`
  ADD COLUMN `category_id` VARCHAR(10) NULL,
  ADD COLUMN `barcode` VARCHAR(30) NULL,
  ADD COLUMN `brand` VARCHAR(50) NULL,
  ADD COLUMN `spec` VARCHAR(50) NULL,
  ADD COLUMN `unit` VARCHAR(10) NOT NULL DEFAULT '件',
  ADD COLUMN `cost_price` DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  ADD COLUMN `shelf_life_hours` INT NULL,
  ADD COLUMN `storage_type` ENUM('常温','冷藏','冷冻','热食') NOT NULL DEFAULT '常温',
  ADD COLUMN `is_fresh_food` TINYINT(1) NOT NULL DEFAULT 0,
  ADD COLUMN `status` ENUM('在售','停售') NOT NULL DEFAULT '在售';

-- 条码存在重复时先清洗，再加唯一索引
ALTER TABLE `Product` ADD UNIQUE KEY `uk_product_barcode` (`barcode`);
```

```sql
-- Inventory：安全库存与乐观锁
ALTER TABLE `Inventory`
  ADD COLUMN `safety_stock` INT NOT NULL DEFAULT 0,
  ADD COLUMN `version` INT NOT NULL DEFAULT 0,
  ADD COLUMN `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP;
```

```sql
-- SalesOrder：班次、渠道、支付与状态
ALTER TABLE `SalesOrder`
  ADD COLUMN `shift_id` BIGINT UNSIGNED NULL,
  ADD COLUMN `cashier_id` VARCHAR(20) NULL,
  ADD COLUMN `channel` ENUM('门店POS','自助收银','小程序','外卖') NOT NULL DEFAULT '门店POS',
  ADD COLUMN `business_date` DATE NULL,
  ADD COLUMN `item_amount` DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  ADD COLUMN `discount_amount` DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  ADD COLUMN `paid_amount` DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  ADD COLUMN `change_amount` DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  ADD COLUMN `order_status` ENUM('已完成','已退货','部分退货','已作废') NOT NULL DEFAULT '已完成',
  ADD COLUMN `remark` VARCHAR(255) NULL;

-- 回填营业日与明细汇总
UPDATE `SalesOrder`
SET `business_date` = DATE(`transaction_time`)
WHERE `business_date` IS NULL;

UPDATE `SalesOrder` o
JOIN (
  SELECT `transaction_id`, SUM(`subtotal`) AS `s`
  FROM `SalesDetail`
  GROUP BY `transaction_id`
) d ON d.`transaction_id` = o.`transaction_id`
SET o.`item_amount` = d.`s`,
    o.`paid_amount` = o.`total_amount`
WHERE o.`item_amount` = 0;
```

```sql
-- SalesDetail：行号、快照与退货标记
ALTER TABLE `SalesDetail`
  ADD COLUMN `line_no` INT NULL,
  ADD COLUMN `product_name` VARCHAR(100) NULL,
  ADD COLUMN `barcode` VARCHAR(30) NULL,
  ADD COLUMN `unit_price` DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  ADD COLUMN `discount_amount` DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  ADD COLUMN `tax_amount` DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  ADD COLUMN `is_return` TINYINT(1) NOT NULL DEFAULT 0,
  ADD COLUMN `original_detail_id` VARCHAR(20) NULL;

-- 按订单回填行号后再加唯一键
UPDATE `SalesDetail` d
JOIN (
  SELECT `detail_id`,
         ROW_NUMBER() OVER (PARTITION BY `transaction_id` ORDER BY `detail_id`) AS `rn`
  FROM `SalesDetail`
) x ON x.`detail_id` = d.`detail_id`
SET d.`line_no` = x.`rn`
WHERE d.`line_no` IS NULL;

ALTER TABLE `SalesDetail` MODIFY `line_no` INT NOT NULL;
ALTER TABLE `SalesDetail` ADD UNIQUE KEY `uk_sd_tx_line` (`transaction_id`, `line_no`);
```

```sql
-- PointsChangeLog：规则、操作人、备注
ALTER TABLE `PointsChangeLog`
  ADD COLUMN `rule_id` VARCHAR(20) NULL,
  ADD COLUMN `operator_id` VARCHAR(20) NULL,
  ADD COLUMN `remark` VARCHAR(255) NULL,
  ADD COLUMN `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP;
```

> 迁移时请先用 `SHOW COLUMNS` 检查目标列是否已存在；以上示例假设 v1 未包含这些列。外键应在数据回填完成后统一添加，避免历史脏数据导致失败。

---

## 10. 安全与合规

1. **最小权限**：应用账号只授予业务表的 `SELECT/INSERT/UPDATE` 与存储过程 `EXECUTE`；禁止 `DROP/ALTER`；报表账号只读。
2. **密码安全**：`UserAccount.password_hash` 必须存 bcrypt/argon2 哈希，示例中的 `$2b$12$DEMO_...` 仅为占位，禁止上线。
3. **PII 脱敏**：`Member.phone` 在界面与报表中应脱敏为 `138****2210`；生产查询视图建议新增脱敏列。
4. **审计留存**：`AuditLog` 建议保留 12–24 个月；库存、支付、退货等财务相关记录按法规与公司制度保留。
5. **备份与恢复**：每日全备 + binlog 增量；定期演练恢复；`00_reset.sql` 不得进入生产发布流程。
6. **传输与网络**：应用连接启用 TLS；数据库不暴露公网；按门店/总部划分访问来源。
7. **行级隔离**：当前通过应用层按 `store_id` 过滤实现门店隔离；如需要数据库级隔离，可引入视图 + 动态条件或独立 Schema。

---

## 11. 示例数据说明（`03_seed.sql`）

| 数据 | 数量 / 内容 |
|---|---|
| 门店 | 3 家：国贸店 S01、五道口店 S02、望京店 S03 |
| 员工 / 账号 | 7 人；总部管理员、店长、店员、财务角色 |
| 会员 | 5 人：张伟 M001、李娜 M002、王磊 M003、陈静 M004、刘洋 M005 |
| 商品 | 10 个，覆盖饮用水、饮料、方便食品、零食、乳品、糖巧、冲调 |
| 库存 | 30 行（3 店 × 10 商品） |
| 批次 | 5 个，含望京店临期鲜奶与国贸店已过期薯片 |
| 订单 / 明细 | 6 笔订单 / 12 条明细 |
| 支付 | 8 条，含组合支付（微信 + 现金、银行卡 + 现金） |
| 积分流水 | 9 条；张伟余额 24 → 9 → 31 |
| 班次 | 6 个，其中 4 个已交班/已对账 |
| 采购 / 收货 / 配送 | 2 张订货单、1 张收货单、2 条配送计划 |
| 库存流水 | 44 条：期初 30 + 销售 12 + 采购入库 1 + 报损 1 |
| 促销 / 券 | 2 个活动、2 个券模板、2 张会员券 |
| 盘点 / 调拨 / 报损 | 1 张盘点单、1 张调拨单、1 条报损 |
| 审计 | 3 条关键操作 |

**刻意保留的演示状态**

- `T20261202001`：`total_amount = 450.00`，明细合计 `440.00`，偏差 `10.00`，用于金额校验演示。
- `M005` 刘洋：有 12 积分但无流水，用于“无流水”校验演示。
- `S01 / P05`：库存为 0，用于断货演示；另有 5 个低库存点。
- `S03 / P07`：批次 3 临期（1 天内到期），用于效期预警。
- `S01 / P05`：已过期批次整批报损 10 件，用于报损与库存流水演示。

---

## 12. 已知边界与后续扩展

1. **匿名订单**：`SalesOrder.member_id` 仍为 `NOT NULL`，不支持匿名交易；如需支持，应新增匿名会员占位或允许为空并调整积分逻辑。
2. **补货算法**：当前为阈值补货（`replenish_threshold * 2 - stock_quantity`），未接入销量预测、天气、节假日因子。
3. **促销引擎**：`rule_json` 仅存参数，复杂阶梯、互斥、叠加规则需应用层规则引擎。
4. **多仓/中央仓**：当前库存以门店为单位；总部仓、DC 可通过新增 `Warehouse` 与调拨扩展。
5. **税与发票**：`SalesDetail.tax_amount` 已预留，但未接入税率主数据与发票系统。
6. **线上渠道**：`channel` 已支持小程序/外卖，但订单、骑手、履约状态需新增表。
7. **分区与归档**：库存流水、审计日志、订单可按月分区或归档到冷存储。
8. **实时看板**：可在 `v_daily_sales`、`v_hourly_sales` 之上建立物化汇总表或 CDC 同步。

---

## 13. 版本记录

| 版本 | 内容 |
|---|---|
| v1.0 | 原有 7 表：Store、Member、Product、Inventory、SalesOrder、SalesDetail、PointsChangeLog |
| v2.0 | 扩展至 43 表，新增效期批次、支付退货、排班对账、促销券、采购配送、库存流水、盘点调拨报损、权限审计；新增 14 视图、2 存储过程、运营查询与验收脚本 |
| v2.1 | MySQL 8.0.46 实机执行校验通过；修复 `OrderPromotion` 检查约束与 `ON DELETE SET NULL` 外键冲突；两个存储过程实测通过 |
