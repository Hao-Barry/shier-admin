/* =========================================================
   拾贰 · 数据后台 — 示例数据 / 公共状态 / 基础工具
   严格使用现有表与字段，不新增业务字段。
   ========================================================= */

const DB = {
  stores: [
    { store_id: 'S01', store_name: '拾贰·国贸店', address: '朝阳区建国门外大街1号 1F-08', phone: '010-6500 1201' },
    { store_id: 'S02', store_name: '拾贰·五道口店', address: '海淀区成府路28号 1F-12', phone: '010-6270 8830' },
    { store_id: 'S03', store_name: '拾贰·望京店', address: '朝阳区望京街9号 B1-03', phone: '010-6475 2219' }
  ],

  products: [
    { product_id: 'P01', product_name: '农夫山泉天然水 550ml', category: '饮用水', category_id: 'C01', barcode: '6901234500011', brand: '农夫山泉', spec: '550ml', unit: '瓶', unit_price: 2.00, cost_price: 1.20, shelf_life_hours: 8760, storage_type: '常温', is_fresh_food: 0, status: '在售' },
    { product_id: 'P02', product_name: '三得利乌龙茶 500ml', category: '饮料', category_id: 'C02', barcode: '6901234500028', brand: '三得利', spec: '500ml', unit: '瓶', unit_price: 5.00, cost_price: 3.20, shelf_life_hours: 8760, storage_type: '常温', is_fresh_food: 0, status: '在售' },
    { product_id: 'P03', product_name: '元气森林白桃气泡水 480ml', category: '饮料', category_id: 'C02', barcode: '6901234500035', brand: '元气森林', spec: '480ml', unit: '瓶', unit_price: 5.50, cost_price: 3.60, shelf_life_hours: 8760, storage_type: '常温', is_fresh_food: 0, status: '在售' },
    { product_id: 'P04', product_name: '康师傅红烧牛肉面', category: '方便食品', category_id: 'C03', barcode: '6901234500042', brand: '康师傅', spec: '104g', unit: '桶', unit_price: 4.50, cost_price: 3.00, shelf_life_hours: 4320, storage_type: '常温', is_fresh_food: 0, status: '在售' },
    { product_id: 'P05', product_name: '乐事原味薯片 70g', category: '休闲零食', category_id: 'C04', barcode: '6901234500059', brand: '乐事', spec: '70g', unit: '袋', unit_price: 6.50, cost_price: 4.30, shelf_life_hours: 2880, storage_type: '常温', is_fresh_food: 0, status: '在售' },
    { product_id: 'P06', product_name: '奥利奥夹心饼干 97g', category: '休闲零食', category_id: 'C04', barcode: '6901234500066', brand: '奥利奥', spec: '97g', unit: '盒', unit_price: 7.00, cost_price: 4.60, shelf_life_hours: 4320, storage_type: '常温', is_fresh_food: 0, status: '在售' },
    { product_id: 'P07', product_name: '蒙牛纯牛奶 250ml', category: '乳品', category_id: 'C05', barcode: '6901234500073', brand: '蒙牛', spec: '250ml', unit: '盒', unit_price: 3.50, cost_price: 2.60, shelf_life_hours: 504, storage_type: '冷藏', is_fresh_food: 0, status: '在售' },
    { product_id: 'P08', product_name: '士力架花生夹心巧克力 51g', category: '糖巧', category_id: 'C06', barcode: '6901234500080', brand: '士力架', spec: '51g', unit: '条', unit_price: 4.50, cost_price: 3.00, shelf_life_hours: 8760, storage_type: '常温', is_fresh_food: 0, status: '在售' },
    { product_id: 'P09', product_name: '瑞幸挂耳咖啡 10g×5', category: '冲调', category_id: 'C07', barcode: '6901234500097', brand: '瑞幸', spec: '10g×5', unit: '盒', unit_price: 29.90, cost_price: 18.00, shelf_life_hours: 4320, storage_type: '常温', is_fresh_food: 0, status: '在售' },
    { product_id: 'P10', product_name: '绿箭无糖薄荷糖 34g', category: '糖巧', category_id: 'C06', barcode: '6901234500103', brand: '绿箭', spec: '34g', unit: '瓶', unit_price: 9.90, cost_price: 6.20, shelf_life_hours: 8760, storage_type: '常温', is_fresh_food: 0, status: '在售' }
  ],

  inventory: [
    { store_id: 'S01', product_id: 'P01', stock_quantity: 8, replenish_threshold: 12 },
    { store_id: 'S01', product_id: 'P02', stock_quantity: 46, replenish_threshold: 15 },
    { store_id: 'S01', product_id: 'P03', stock_quantity: 6, replenish_threshold: 10 },
    { store_id: 'S01', product_id: 'P04', stock_quantity: 32, replenish_threshold: 12 },
    { store_id: 'S01', product_id: 'P05', stock_quantity: 0, replenish_threshold: 10 },
    { store_id: 'S01', product_id: 'P06', stock_quantity: 24, replenish_threshold: 8 },
    { store_id: 'S01', product_id: 'P07', stock_quantity: 40, replenish_threshold: 15 },
    { store_id: 'S01', product_id: 'P08', stock_quantity: 18, replenish_threshold: 10 },
    { store_id: 'S01', product_id: 'P09', stock_quantity: 9, replenish_threshold: 6 },
    { store_id: 'S01', product_id: 'P10', stock_quantity: 14, replenish_threshold: 8 },

    { store_id: 'S02', product_id: 'P01', stock_quantity: 30, replenish_threshold: 12 },
    { store_id: 'S02', product_id: 'P02', stock_quantity: 9, replenish_threshold: 14 },
    { store_id: 'S02', product_id: 'P03', stock_quantity: 22, replenish_threshold: 12 },
    { store_id: 'S02', product_id: 'P04', stock_quantity: 18, replenish_threshold: 12 },
    { store_id: 'S02', product_id: 'P05', stock_quantity: 26, replenish_threshold: 10 },
    { store_id: 'S02', product_id: 'P06', stock_quantity: 12, replenish_threshold: 8 },
    { store_id: 'S02', product_id: 'P07', stock_quantity: 36, replenish_threshold: 15 },
    { store_id: 'S02', product_id: 'P08', stock_quantity: 15, replenish_threshold: 10 },
    { store_id: 'S02', product_id: 'P09', stock_quantity: 8, replenish_threshold: 6 },
    { store_id: 'S02', product_id: 'P10', stock_quantity: 4, replenish_threshold: 10 },

    { store_id: 'S03', product_id: 'P01', stock_quantity: 42, replenish_threshold: 12 },
    { store_id: 'S03', product_id: 'P02', stock_quantity: 38, replenish_threshold: 14 },
    { store_id: 'S03', product_id: 'P03', stock_quantity: 30, replenish_threshold: 12 },
    { store_id: 'S03', product_id: 'P04', stock_quantity: 25, replenish_threshold: 12 },
    { store_id: 'S03', product_id: 'P05', stock_quantity: 20, replenish_threshold: 10 },
    { store_id: 'S03', product_id: 'P06', stock_quantity: 16, replenish_threshold: 8 },
    { store_id: 'S03', product_id: 'P07', stock_quantity: 28, replenish_threshold: 15 },
    { store_id: 'S03', product_id: 'P08', stock_quantity: 3, replenish_threshold: 10 },
    { store_id: 'S03', product_id: 'P09', stock_quantity: 7, replenish_threshold: 6 },
    { store_id: 'S03', product_id: 'P10', stock_quantity: 21, replenish_threshold: 8 }
  ],

  memberLevels: [
    { level_id: 'L1', level_name: '普通会员', min_points: 0, discount_rate: 1.00, points_rate: 1.00, benefits: '消费积分' },
    { level_id: 'L2', level_name: '银卡会员', min_points: 200, discount_rate: 0.98, points_rate: 1.20, benefits: '消费 98 折，积分 1.2 倍' },
    { level_id: 'L3', level_name: '金卡会员', min_points: 1000, discount_rate: 0.95, points_rate: 1.50, benefits: '消费 95 折，积分 1.5 倍' }
  ],

  members: [
    { member_id: 'M001', member_no: 'M20250312001', name: '张伟', phone: '138****2210', register_date: '2025-03-12', total_points: 31, level_id: 'L1', registered_store_id: 'S01', status: '正常' },
    { member_id: 'M002', member_no: 'M20250608002', name: '李娜', phone: '139****8821', register_date: '2025-06-08', total_points: 268, level_id: 'L2', registered_store_id: 'S02', status: '正常' },
    { member_id: 'M003', member_no: 'M20250821003', name: '王磊', phone: '137****5533', register_date: '2025-08-21', total_points: 145, level_id: 'L1', registered_store_id: 'S03', status: '正常' },
    { member_id: 'M004', member_no: 'M20250915004', name: '陈静', phone: '136****9902', register_date: '2025-09-15', total_points: 96, level_id: 'L1', registered_store_id: 'S01', status: '正常' },
    { member_id: 'M005', member_no: 'M20251102005', name: '刘洋', phone: '135****4477', register_date: '2025-11-02', total_points: 12, level_id: 'L1', registered_store_id: 'S03', status: '正常' }
  ],

  orders: [
    { transaction_id: 'T20261203001', store_id: 'S01', member_id: 'M001', shift_id: 1, cashier_id: 'E003', channel: '门店POS', business_date: '2026-12-03', transaction_time: '2026-12-03 09:12:34', item_amount: 220.00, discount_amount: 0.00, total_amount: 220.00, paid_amount: 220.00, change_amount: 0.00, order_status: '已完成' },
    { transaction_id: 'T20261203002', store_id: 'S02', member_id: 'M002', shift_id: 2, cashier_id: 'E004', channel: '门店POS', business_date: '2026-12-03', transaction_time: '2026-12-03 08:45:10', item_amount: 120.00, discount_amount: 0.00, total_amount: 120.00, paid_amount: 120.00, change_amount: 0.00, order_status: '已完成' },
    { transaction_id: 'T20261202001', store_id: 'S03', member_id: 'M003', shift_id: 3, cashier_id: 'E006', channel: '门店POS', business_date: '2026-12-02', transaction_time: '2026-12-02 21:03:55', item_amount: 440.00, discount_amount: 0.00, total_amount: 450.00, paid_amount: 500.00, change_amount: 50.00, order_status: '已完成' },
    { transaction_id: 'T20261202002', store_id: 'S01', member_id: 'M004', shift_id: 4, cashier_id: 'E002', channel: '门店POS', business_date: '2026-12-02', transaction_time: '2026-12-02 19:22:08', item_amount: 500.00, discount_amount: 0.00, total_amount: 500.00, paid_amount: 500.00, change_amount: 0.00, order_status: '已完成' },
    { transaction_id: 'T20261128001', store_id: 'S03', member_id: 'M001', shift_id: 5, cashier_id: 'E005', channel: '门店POS', business_date: '2026-11-28', transaction_time: '2026-11-28 12:30:41', item_amount: 120.00, discount_amount: 0.00, total_amount: 120.00, paid_amount: 120.00, change_amount: 0.00, order_status: '已完成' },
    { transaction_id: 'T20261201001', store_id: 'S02', member_id: 'M002', shift_id: 6, cashier_id: 'E007', channel: '门店POS', business_date: '2026-12-01', transaction_time: '2026-12-01 17:08:19', item_amount: 180.00, discount_amount: 0.00, total_amount: 180.00, paid_amount: 180.00, change_amount: 0.00, order_status: '已完成' }
  ],

  details: [
    { detail_id: 'D001', transaction_id: 'T20261203001', product_id: 'P09', quantity: 6, deal_price: 30.00, subtotal: 180.00 },
    { detail_id: 'D002', transaction_id: 'T20261203001', product_id: 'P02', quantity: 8, deal_price: 5.00, subtotal: 40.00 },
    { detail_id: 'D003', transaction_id: 'T20261203002', product_id: 'P05', quantity: 8, deal_price: 6.50, subtotal: 52.00 },
    { detail_id: 'D004', transaction_id: 'T20261203002', product_id: 'P01', quantity: 34, deal_price: 2.00, subtotal: 68.00 },
    { detail_id: 'D005', transaction_id: 'T20261202001', product_id: 'P09', quantity: 10, deal_price: 30.00, subtotal: 300.00 },
    { detail_id: 'D006', transaction_id: 'T20261202001', product_id: 'P07', quantity: 40, deal_price: 3.50, subtotal: 140.00 },
    { detail_id: 'D007', transaction_id: 'T20261202002', product_id: 'P09', quantity: 10, deal_price: 30.00, subtotal: 300.00 },
    { detail_id: 'D008', transaction_id: 'T20261202002', product_id: 'P02', quantity: 40, deal_price: 5.00, subtotal: 200.00 },
    { detail_id: 'D009', transaction_id: 'T20261128001', product_id: 'P02', quantity: 12, deal_price: 5.00, subtotal: 60.00 },
    { detail_id: 'D010', transaction_id: 'T20261128001', product_id: 'P01', quantity: 30, deal_price: 2.00, subtotal: 60.00 },
    { detail_id: 'D011', transaction_id: 'T20261201001', product_id: 'P03', quantity: 20, deal_price: 5.50, subtotal: 110.00 },
    { detail_id: 'D012', transaction_id: 'T20261201001', product_id: 'P06', quantity: 10, deal_price: 7.00, subtotal: 70.00 }
  ],

  points: [
    { change_id: 'C001', member_id: 'M003', transaction_id: 'T20261202001', change_points: 45, change_type: '消费获得', change_time: '2026-12-02 21:04:10', balance_after: 145 },
    { change_id: 'C002', member_id: 'M002', transaction_id: 'T20261201001', change_points: 18, change_type: '消费获得', change_time: '2026-12-01 17:09:02', balance_after: 286 },
    { change_id: 'C003', member_id: 'M002', transaction_id: null, change_points: -30, change_type: '积分兑换', change_time: '2026-12-02 09:00:00', balance_after: 256 },
    { change_id: 'C004', member_id: 'M002', transaction_id: 'T20261203002', change_points: 12, change_type: '消费获得', change_time: '2026-12-03 08:46:22', balance_after: 268 },
    { change_id: 'C005', member_id: 'M001', transaction_id: 'T20261128001', change_points: 12, change_type: '消费获得', change_time: '2026-11-28 12:31:05', balance_after: 24 },
    { change_id: 'C006', member_id: 'M001', transaction_id: null, change_points: -15, change_type: '积分兑换', change_time: '2026-12-01 10:15:44', balance_after: 9 },
    { change_id: 'C007', member_id: 'M001', transaction_id: 'T20261203001', change_points: 22, change_type: '消费获得', change_time: '2026-12-03 09:13:40', balance_after: 31 },
    { change_id: 'C008', member_id: 'M004', transaction_id: null, change_points: 46, change_type: '活动奖励', change_time: '2026-11-15 14:20:11', balance_after: 46 },
    { change_id: 'C009', member_id: 'M004', transaction_id: 'T20261202002', change_points: 50, change_type: '消费获得', change_time: '2026-12-02 19:23:00', balance_after: 96 }
  ],

  suppliers: [
    { supplier_id: 'SUP001', supplier_name: '北京鲜达供应链有限公司', contact_name: '刘畅', phone: '010-88001100', address: '北京市朝阳区物流园 3 号库', settlement_type: '账期', lead_time_days: 1, status: '合作中' },
    { supplier_id: 'SUP002', supplier_name: '华北乳品配送中心', contact_name: '王敏', phone: '010-66002200', address: '北京市顺义区冷链园 A2', settlement_type: '账期', lead_time_days: 1, status: '合作中' },
    { supplier_id: 'SUP003', supplier_name: '统一食品华北经销', contact_name: '陈松', phone: '010-77003300', address: '北京市通州区食品城 12 号', settlement_type: '现结', lead_time_days: 2, status: '合作中' }
  ],

  productSuppliers: [
    { product_id: 'P01', supplier_id: 'SUP001', supply_price: 1.20, min_order_qty: 24, is_primary: 1 },
    { product_id: 'P05', supplier_id: 'SUP001', supply_price: 4.30, min_order_qty: 12, is_primary: 1 },
    { product_id: 'P10', supplier_id: 'SUP001', supply_price: 6.20, min_order_qty: 12, is_primary: 1 },
    { product_id: 'P07', supplier_id: 'SUP002', supply_price: 2.60, min_order_qty: 24, is_primary: 1 },
    { product_id: 'P02', supplier_id: 'SUP003', supply_price: 3.20, min_order_qty: 12, is_primary: 1 },
    { product_id: 'P03', supplier_id: 'SUP003', supply_price: 3.60, min_order_qty: 12, is_primary: 1 },
    { product_id: 'P04', supplier_id: 'SUP003', supply_price: 3.00, min_order_qty: 12, is_primary: 1 },
    { product_id: 'P06', supplier_id: 'SUP003', supply_price: 4.60, min_order_qty: 12, is_primary: 1 },
    { product_id: 'P08', supplier_id: 'SUP003', supply_price: 3.00, min_order_qty: 12, is_primary: 1 },
    { product_id: 'P09', supplier_id: 'SUP003', supply_price: 18.00, min_order_qty: 6, is_primary: 1 }
  ],

  shifts: [
    { shift_id: 1, shift_no: 'SH-S01-20261203-AM', store_id: 'S01', employee_id: 'E003', business_date: '2026-12-03', start_at: '2026-12-03 08:00:00', end_at: null, opening_cash: 500.00, closing_cash: null, deposit_amount: null, status: '进行中' },
    { shift_id: 2, shift_no: 'SH-S02-20261203-AM', store_id: 'S02', employee_id: 'E004', business_date: '2026-12-03', start_at: '2026-12-03 08:00:00', end_at: null, opening_cash: 500.00, closing_cash: null, deposit_amount: null, status: '进行中' },
    { shift_id: 3, shift_no: 'SH-S03-20261202-PM', store_id: 'S03', employee_id: 'E006', business_date: '2026-12-02', start_at: '2026-12-02 16:00:00', end_at: '2026-12-02 22:00:00', opening_cash: 800.00, closing_cash: 1250.00, deposit_amount: 450.00, status: '已交班' },
    { shift_id: 4, shift_no: 'SH-S01-20261202-PM', store_id: 'S01', employee_id: 'E002', business_date: '2026-12-02', start_at: '2026-12-02 16:00:00', end_at: '2026-12-02 22:00:00', opening_cash: 600.00, closing_cash: 650.00, deposit_amount: 50.00, status: '已对账' },
    { shift_id: 5, shift_no: 'SH-S03-20261128-AM', store_id: 'S03', employee_id: 'E005', business_date: '2026-11-28', start_at: '2026-11-28 08:00:00', end_at: '2026-11-28 16:00:00', opening_cash: 500.00, closing_cash: 620.00, deposit_amount: 120.00, status: '已对账' },
    { shift_id: 6, shift_no: 'SH-S02-20261201-PM', store_id: 'S02', employee_id: 'E007', business_date: '2026-12-01', start_at: '2026-12-01 14:00:00', end_at: '2026-12-01 22:00:00', opening_cash: 600.00, closing_cash: 630.00, deposit_amount: 30.00, status: '已对账' }
  ],

  batches: [
    { batch_id: 1, store_id: 'S01', product_id: 'P07', batch_no: 'B-P07-S01-20261124', production_date: '2026-11-24', expiry_date: '2026-12-10', received_at: '2026-11-25 07:00:00', quantity_on_hand: 40, unit_cost: 2.60, status: '正常' },
    { batch_id: 2, store_id: 'S02', product_id: 'P07', batch_no: 'B-P07-S02-20261124', production_date: '2026-11-24', expiry_date: '2026-12-11', received_at: '2026-11-25 06:40:00', quantity_on_hand: 36, unit_cost: 2.60, status: '正常' },
    { batch_id: 3, store_id: 'S03', product_id: 'P07', batch_no: 'B-P07-S03-20261126', production_date: '2026-11-26', expiry_date: '2026-12-05', received_at: '2026-11-26 20:30:00', quantity_on_hand: 8, unit_cost: 2.60, status: '临期' },
    { batch_id: 4, store_id: 'S03', product_id: 'P07', batch_no: 'B-P07-S03-20261202', production_date: '2026-12-01', expiry_date: '2026-12-09', received_at: '2026-12-02 06:10:00', quantity_on_hand: 20, unit_cost: 2.60, status: '正常' },
    { batch_id: 5, store_id: 'S01', product_id: 'P05', batch_no: 'B-P05-S01-20261101', production_date: '2026-11-01', expiry_date: '2026-12-02', received_at: '2026-11-02 07:00:00', quantity_on_hand: 0, unit_cost: 4.30, status: '已过期' }
  ],

  payments: [
    { payment_id: 1, transaction_id: 'T20261203001', payment_method: '微信', amount: 220.00, status: '成功', trade_no: 'WX202612030001', paid_at: '2026-12-03 09:12:40' },
    { payment_id: 2, transaction_id: 'T20261203002', payment_method: '支付宝', amount: 120.00, status: '成功', trade_no: 'ALI202612030002', paid_at: '2026-12-03 08:45:15' },
    { payment_id: 3, transaction_id: 'T20261202001', payment_method: '现金', amount: 450.00, status: '成功', trade_no: null, paid_at: '2026-12-02 21:04:02' },
    { payment_id: 4, transaction_id: 'T20261202002', payment_method: '微信', amount: 450.00, status: '成功', trade_no: 'WX202612020003', paid_at: '2026-12-02 19:22:14' },
    { payment_id: 5, transaction_id: 'T20261202002', payment_method: '现金', amount: 50.00, status: '成功', trade_no: null, paid_at: '2026-12-02 19:22:14' },
    { payment_id: 6, transaction_id: 'T20261128001', payment_method: '现金', amount: 120.00, status: '成功', trade_no: null, paid_at: '2026-11-28 12:30:50' },
    { payment_id: 7, transaction_id: 'T20261201001', payment_method: '银行卡', amount: 150.00, status: '成功', trade_no: 'POS202612010004', paid_at: '2026-12-01 17:08:25' },
    { payment_id: 8, transaction_id: 'T20261201001', payment_method: '现金', amount: 30.00, status: '成功', trade_no: null, paid_at: '2026-12-01 17:08:25' }
  ],

  promotions: [
    { promotion_id: 'PR01', promotion_name: '临期鲜奶 7 折', promotion_type: '临期特价', start_at: '2026-12-03 00:00:00', end_at: '2026-12-05 23:59:59', scope: '指定门店', priority: 10, status: '生效', rule_json: '{"discount_rate":0.7,"expiry_within_days":3}', description: '望京店临期蒙牛纯牛奶折扣出清', created_by: 'E001' },
    { promotion_id: 'PR02', promotion_name: '挂耳咖啡第二件半价', promotion_type: '第二件半价', start_at: '2026-12-01 00:00:00', end_at: '2026-12-31 23:59:59', scope: '指定商品', priority: 50, status: '生效', rule_json: '{"second_half":true}', description: '同笔订单第 2 件按 5 折', created_by: 'E001' }
  ],

  promotionStores: [
    { promotion_id: 'PR01', store_id: 'S03' }
  ],

  promotionProducts: [
    { promotion_id: 'PR01', product_id: 'P07', promotion_price: 2.45 },
    { promotion_id: 'PR02', product_id: 'P09', promotion_price: null }
  ],

  coupons: [
    { coupon_id: 'CUP001', coupon_name: '满 50 减 5 元券', coupon_type: '满减', face_value: 5.00, min_spend: 50.00, total_qty: 100, issued_qty: 1, valid_from: '2026-12-01', valid_to: '2026-12-31', status: '启用' },
    { coupon_id: 'CUP002', coupon_name: '挂耳咖啡兑换券', coupon_type: '兑换', face_value: 29.90, min_spend: 0.00, total_qty: 50, issued_qty: 1, valid_from: '2026-12-01', valid_to: '2027-01-31', status: '启用' }
  ],

  memberCoupons: [
    { member_coupon_id: 1, coupon_id: 'CUP001', member_id: 'M001', issued_at: '2026-12-01 10:00:00', used_at: null, status: '未使用' },
    { member_coupon_id: 2, coupon_id: 'CUP002', member_id: 'M002', issued_at: '2026-12-02 11:00:00', used_at: null, status: '未使用' }
  ],

  orderPromotions: [],

  purchaseOrders: [
    { purchase_id: 1, purchase_no: 'PO20261203001', store_id: 'S01', supplier_id: 'SUP001', order_date: '2026-12-03 07:00:00', expected_date: '2026-12-04', status: '已下单', total_amount: 252.00, created_by: 'E002', approved_by: 'E001', remark: '矿泉水与薯片补货' },
    { purchase_id: 2, purchase_no: 'PO20261201002', store_id: 'S03', supplier_id: 'SUP002', order_date: '2026-12-01 18:00:00', expected_date: '2026-12-02', status: '已收货', total_amount: 156.00, created_by: 'E005', approved_by: 'E001', remark: '鲜奶日配' }
  ],

  purchaseOrderItems: [
    { po_item_id: 1, purchase_id: 1, product_id: 'P01', ordered_qty: 60, received_qty: 0, unit_cost: 1.20, amount: 72.00 },
    { po_item_id: 2, purchase_id: 1, product_id: 'P05', ordered_qty: 40, received_qty: 0, unit_cost: 4.50, amount: 180.00 },
    { po_item_id: 3, purchase_id: 2, product_id: 'P07', ordered_qty: 60, received_qty: 60, unit_cost: 2.60, amount: 156.00 }
  ],

  goodsReceipts: [
    { receipt_id: 1, receipt_no: 'GR20261202001', purchase_id: 2, store_id: 'S03', supplier_id: 'SUP002', received_at: '2026-12-02 06:10:00', received_by: 'E005', status: '已入库', remark: '冷藏车到货，温度 4℃' }
  ],

  goodsReceiptItems: [
    { receipt_item_id: 1, receipt_id: 1, po_item_id: 3, product_id: 'P07', batch_no: 'B-P07-S03-20261202', production_date: '2026-12-01', expiry_date: '2026-12-09', quantity: 60, unit_cost: 2.60, temperature_zone: '冷藏' }
  ],

  deliveries: [
    { delivery_id: 1, delivery_no: 'DL20261204001', store_id: 'S01', supplier_id: 'SUP001', delivery_date: '2026-12-04', temperature_zone: '常温', status: '计划', arrived_at: null },
    { delivery_id: 2, delivery_no: 'DL20261202001', store_id: 'S03', supplier_id: 'SUP002', delivery_date: '2026-12-02', temperature_zone: '冷藏', status: '已送达', arrived_at: '2026-12-02 06:05:00' }
  ],

  deliveryItems: [
    { delivery_item_id: 1, delivery_id: 1, purchase_id: 1, product_id: 'P01', quantity: 60 },
    { delivery_item_id: 2, delivery_id: 1, purchase_id: 1, product_id: 'P05', quantity: 40 },
    { delivery_item_id: 3, delivery_id: 2, purchase_id: 2, product_id: 'P07', quantity: 60 }
  ],

  inventoryTransactions: [
    { movement_id: 1, store_id: 'S01', product_id: 'P01', batch_id: null, change_type: '期初导入', quantity_change: 8, stock_after: 8, reference_type: 'Opening', reference_id: 'OPEN-20261127', operator_id: 'E001', remark: '期初库存导入', created_at: '2026-11-27 00:00:00' },
    { movement_id: 2, store_id: 'S01', product_id: 'P02', batch_id: null, change_type: '期初导入', quantity_change: 94, stock_after: 94, reference_type: 'Opening', reference_id: 'OPEN-20261127', operator_id: 'E001', remark: '期初库存导入', created_at: '2026-11-27 00:00:00' },
    { movement_id: 3, store_id: 'S01', product_id: 'P03', batch_id: null, change_type: '期初导入', quantity_change: 6, stock_after: 6, reference_type: 'Opening', reference_id: 'OPEN-20261127', operator_id: 'E001', remark: '期初库存导入', created_at: '2026-11-27 00:00:00' },
    { movement_id: 4, store_id: 'S01', product_id: 'P04', batch_id: null, change_type: '期初导入', quantity_change: 32, stock_after: 32, reference_type: 'Opening', reference_id: 'OPEN-20261127', operator_id: 'E001', remark: '期初库存导入', created_at: '2026-11-27 00:00:00' },
    { movement_id: 5, store_id: 'S01', product_id: 'P05', batch_id: 5, change_type: '期初导入', quantity_change: 10, stock_after: 10, reference_type: 'Opening', reference_id: 'OPEN-20261127', operator_id: 'E001', remark: '期初库存导入', created_at: '2026-11-27 00:00:00' },
    { movement_id: 6, store_id: 'S01', product_id: 'P06', batch_id: null, change_type: '期初导入', quantity_change: 24, stock_after: 24, reference_type: 'Opening', reference_id: 'OPEN-20261127', operator_id: 'E001', remark: '期初库存导入', created_at: '2026-11-27 00:00:00' },
    { movement_id: 7, store_id: 'S01', product_id: 'P07', batch_id: null, change_type: '期初导入', quantity_change: 40, stock_after: 40, reference_type: 'Opening', reference_id: 'OPEN-20261127', operator_id: 'E001', remark: '期初库存导入', created_at: '2026-11-27 00:00:00' },
    { movement_id: 8, store_id: 'S01', product_id: 'P08', batch_id: null, change_type: '期初导入', quantity_change: 18, stock_after: 18, reference_type: 'Opening', reference_id: 'OPEN-20261127', operator_id: 'E001', remark: '期初库存导入', created_at: '2026-11-27 00:00:00' },
    { movement_id: 9, store_id: 'S01', product_id: 'P09', batch_id: null, change_type: '期初导入', quantity_change: 25, stock_after: 25, reference_type: 'Opening', reference_id: 'OPEN-20261127', operator_id: 'E001', remark: '期初库存导入', created_at: '2026-11-27 00:00:00' },
    { movement_id: 10, store_id: 'S01', product_id: 'P10', batch_id: null, change_type: '期初导入', quantity_change: 14, stock_after: 14, reference_type: 'Opening', reference_id: 'OPEN-20261127', operator_id: 'E001', remark: '期初库存导入', created_at: '2026-11-27 00:00:00' },
    { movement_id: 11, store_id: 'S02', product_id: 'P01', batch_id: null, change_type: '期初导入', quantity_change: 64, stock_after: 64, reference_type: 'Opening', reference_id: 'OPEN-20261127', operator_id: 'E001', remark: '期初库存导入', created_at: '2026-11-27 00:00:00' },
    { movement_id: 12, store_id: 'S02', product_id: 'P02', batch_id: null, change_type: '期初导入', quantity_change: 9, stock_after: 9, reference_type: 'Opening', reference_id: 'OPEN-20261127', operator_id: 'E001', remark: '期初库存导入', created_at: '2026-11-27 00:00:00' },
    { movement_id: 13, store_id: 'S02', product_id: 'P03', batch_id: null, change_type: '期初导入', quantity_change: 42, stock_after: 42, reference_type: 'Opening', reference_id: 'OPEN-20261127', operator_id: 'E001', remark: '期初库存导入', created_at: '2026-11-27 00:00:00' },
    { movement_id: 14, store_id: 'S02', product_id: 'P04', batch_id: null, change_type: '期初导入', quantity_change: 18, stock_after: 18, reference_type: 'Opening', reference_id: 'OPEN-20261127', operator_id: 'E001', remark: '期初库存导入', created_at: '2026-11-27 00:00:00' },
    { movement_id: 15, store_id: 'S02', product_id: 'P05', batch_id: null, change_type: '期初导入', quantity_change: 34, stock_after: 34, reference_type: 'Opening', reference_id: 'OPEN-20261127', operator_id: 'E001', remark: '期初库存导入', created_at: '2026-11-27 00:00:00' },
    { movement_id: 16, store_id: 'S02', product_id: 'P06', batch_id: null, change_type: '期初导入', quantity_change: 22, stock_after: 22, reference_type: 'Opening', reference_id: 'OPEN-20261127', operator_id: 'E001', remark: '期初库存导入', created_at: '2026-11-27 00:00:00' },
    { movement_id: 17, store_id: 'S02', product_id: 'P07', batch_id: 2, change_type: '期初导入', quantity_change: 36, stock_after: 36, reference_type: 'Opening', reference_id: 'OPEN-20261127', operator_id: 'E001', remark: '期初库存导入', created_at: '2026-11-27 00:00:00' },
    { movement_id: 18, store_id: 'S02', product_id: 'P08', batch_id: null, change_type: '期初导入', quantity_change: 15, stock_after: 15, reference_type: 'Opening', reference_id: 'OPEN-20261127', operator_id: 'E001', remark: '期初库存导入', created_at: '2026-11-27 00:00:00' },
    { movement_id: 19, store_id: 'S02', product_id: 'P09', batch_id: null, change_type: '期初导入', quantity_change: 8, stock_after: 8, reference_type: 'Opening', reference_id: 'OPEN-20261127', operator_id: 'E001', remark: '期初库存导入', created_at: '2026-11-27 00:00:00' },
    { movement_id: 20, store_id: 'S02', product_id: 'P10', batch_id: null, change_type: '期初导入', quantity_change: 4, stock_after: 4, reference_type: 'Opening', reference_id: 'OPEN-20261127', operator_id: 'E001', remark: '期初库存导入', created_at: '2026-11-27 00:00:00' },
    { movement_id: 21, store_id: 'S03', product_id: 'P01', batch_id: null, change_type: '期初导入', quantity_change: 72, stock_after: 72, reference_type: 'Opening', reference_id: 'OPEN-20261127', operator_id: 'E001', remark: '期初库存导入', created_at: '2026-11-27 00:00:00' },
    { movement_id: 22, store_id: 'S03', product_id: 'P02', batch_id: null, change_type: '期初导入', quantity_change: 50, stock_after: 50, reference_type: 'Opening', reference_id: 'OPEN-20261127', operator_id: 'E001', remark: '期初库存导入', created_at: '2026-11-27 00:00:00' },
    { movement_id: 23, store_id: 'S03', product_id: 'P03', batch_id: null, change_type: '期初导入', quantity_change: 30, stock_after: 30, reference_type: 'Opening', reference_id: 'OPEN-20261127', operator_id: 'E001', remark: '期初库存导入', created_at: '2026-11-27 00:00:00' },
    { movement_id: 24, store_id: 'S03', product_id: 'P04', batch_id: null, change_type: '期初导入', quantity_change: 25, stock_after: 25, reference_type: 'Opening', reference_id: 'OPEN-20261127', operator_id: 'E001', remark: '期初库存导入', created_at: '2026-11-27 00:00:00' },
    { movement_id: 25, store_id: 'S03', product_id: 'P05', batch_id: null, change_type: '期初导入', quantity_change: 20, stock_after: 20, reference_type: 'Opening', reference_id: 'OPEN-20261127', operator_id: 'E001', remark: '期初库存导入', created_at: '2026-11-27 00:00:00' },
    { movement_id: 26, store_id: 'S03', product_id: 'P06', batch_id: null, change_type: '期初导入', quantity_change: 16, stock_after: 16, reference_type: 'Opening', reference_id: 'OPEN-20261127', operator_id: 'E001', remark: '期初库存导入', created_at: '2026-11-27 00:00:00' },
    { movement_id: 27, store_id: 'S03', product_id: 'P07', batch_id: 3, change_type: '期初导入', quantity_change: 8, stock_after: 8, reference_type: 'Opening', reference_id: 'OPEN-20261127', operator_id: 'E001', remark: '期初库存导入', created_at: '2026-11-27 00:00:00' },
    { movement_id: 28, store_id: 'S03', product_id: 'P08', batch_id: null, change_type: '期初导入', quantity_change: 3, stock_after: 3, reference_type: 'Opening', reference_id: 'OPEN-20261127', operator_id: 'E001', remark: '期初库存导入', created_at: '2026-11-27 00:00:00' },
    { movement_id: 29, store_id: 'S03', product_id: 'P09', batch_id: null, change_type: '期初导入', quantity_change: 17, stock_after: 17, reference_type: 'Opening', reference_id: 'OPEN-20261127', operator_id: 'E001', remark: '期初库存导入', created_at: '2026-11-27 00:00:00' },
    { movement_id: 30, store_id: 'S03', product_id: 'P10', batch_id: null, change_type: '期初导入', quantity_change: 21, stock_after: 21, reference_type: 'Opening', reference_id: 'OPEN-20261127', operator_id: 'E001', remark: '期初库存导入', created_at: '2026-11-27 00:00:00' },
    { movement_id: 31, store_id: 'S03', product_id: 'P02', batch_id: null, change_type: '销售出库', quantity_change: -12, stock_after: 38, reference_type: 'SalesDetail', reference_id: 'D009', operator_id: 'E005', remark: 'T20261128001', created_at: '2026-11-28 12:30:41' },
    { movement_id: 32, store_id: 'S03', product_id: 'P01', batch_id: null, change_type: '销售出库', quantity_change: -30, stock_after: 42, reference_type: 'SalesDetail', reference_id: 'D010', operator_id: 'E005', remark: 'T20261128001', created_at: '2026-11-28 12:30:41' },
    { movement_id: 33, store_id: 'S02', product_id: 'P03', batch_id: null, change_type: '销售出库', quantity_change: -20, stock_after: 22, reference_type: 'SalesDetail', reference_id: 'D011', operator_id: 'E007', remark: 'T20261201001', created_at: '2026-12-01 17:08:19' },
    { movement_id: 34, store_id: 'S02', product_id: 'P06', batch_id: null, change_type: '销售出库', quantity_change: -10, stock_after: 12, reference_type: 'SalesDetail', reference_id: 'D012', operator_id: 'E007', remark: 'T20261201001', created_at: '2026-12-01 17:08:19' },
    { movement_id: 35, store_id: 'S01', product_id: 'P09', batch_id: null, change_type: '销售出库', quantity_change: -10, stock_after: 15, reference_type: 'SalesDetail', reference_id: 'D007', operator_id: 'E002', remark: 'T20261202002', created_at: '2026-12-02 19:22:08' },
    { movement_id: 36, store_id: 'S01', product_id: 'P02', batch_id: null, change_type: '销售出库', quantity_change: -40, stock_after: 54, reference_type: 'SalesDetail', reference_id: 'D008', operator_id: 'E002', remark: 'T20261202002', created_at: '2026-12-02 19:22:08' },
    { movement_id: 37, store_id: 'S03', product_id: 'P09', batch_id: null, change_type: '销售出库', quantity_change: -10, stock_after: 7, reference_type: 'SalesDetail', reference_id: 'D005', operator_id: 'E006', remark: 'T20261202001', created_at: '2026-12-02 21:03:55' },
    { movement_id: 38, store_id: 'S03', product_id: 'P07', batch_id: 4, change_type: '销售出库', quantity_change: -40, stock_after: 28, reference_type: 'SalesDetail', reference_id: 'D006', operator_id: 'E006', remark: 'T20261202001', created_at: '2026-12-02 21:03:55' },
    { movement_id: 39, store_id: 'S02', product_id: 'P05', batch_id: null, change_type: '销售出库', quantity_change: -8, stock_after: 26, reference_type: 'SalesDetail', reference_id: 'D003', operator_id: 'E004', remark: 'T20261203002', created_at: '2026-12-03 08:45:10' },
    { movement_id: 40, store_id: 'S02', product_id: 'P01', batch_id: null, change_type: '销售出库', quantity_change: -34, stock_after: 30, reference_type: 'SalesDetail', reference_id: 'D004', operator_id: 'E004', remark: 'T20261203002', created_at: '2026-12-03 08:45:10' },
    { movement_id: 41, store_id: 'S01', product_id: 'P09', batch_id: null, change_type: '销售出库', quantity_change: -6, stock_after: 9, reference_type: 'SalesDetail', reference_id: 'D001', operator_id: 'E003', remark: 'T20261203001', created_at: '2026-12-03 09:12:34' },
    { movement_id: 42, store_id: 'S01', product_id: 'P02', batch_id: null, change_type: '销售出库', quantity_change: -8, stock_after: 46, reference_type: 'SalesDetail', reference_id: 'D002', operator_id: 'E003', remark: 'T20261203001', created_at: '2026-12-03 09:12:34' },
    { movement_id: 43, store_id: 'S03', product_id: 'P07', batch_id: 4, change_type: '采购入库', quantity_change: 60, stock_after: 68, reference_type: 'GoodsReceipt', reference_id: 'GR20261202001', operator_id: 'E005', remark: '鲜奶日配 60 盒', created_at: '2026-12-02 06:10:00' },
    { movement_id: 44, store_id: 'S01', product_id: 'P05', batch_id: 5, change_type: '报损', quantity_change: -10, stock_after: 0, reference_type: 'WasteRecord', reference_id: '1', operator_id: 'E003', remark: '过期整批报损', created_at: '2026-12-03 08:10:00' }
  ],

  inventoryCounts: [
    { count_id: 1, count_no: 'IC-S01-20261203', store_id: 'S01', count_date: '2026-12-03 07:30:00', status: '已确认', created_by: 'E002', confirmed_by: 'E002', confirmed_at: '2026-12-03 08:05:00', remark: '早班重点单品盘点' }
  ],

  inventoryCountItems: [
    { count_item_id: 1, count_id: 1, product_id: 'P01', system_qty: 8, counted_qty: 8, difference: 0, reason: null },
    { count_item_id: 2, count_id: 1, product_id: 'P05', system_qty: 10, counted_qty: 10, difference: 0, reason: '盘点时为 10，随后整批过期报损' },
    { count_item_id: 3, count_id: 1, product_id: 'P09', system_qty: 9, counted_qty: 9, difference: 0, reason: null }
  ],

  stockTransfers: [
    { transfer_id: 1, transfer_no: 'TR20261203001', from_store_id: 'S02', to_store_id: 'S03', status: '申请', requested_by: 'E004', approved_by: null, transfer_time: null, remark: '五道口店饼干库存偏高，申请调拨 5 盒至望京店' }
  ],

  stockTransferItems: [
    { transfer_item_id: 1, transfer_id: 1, product_id: 'P06', quantity: 5 }
  ],

  wasteRecords: [
    { waste_id: 1, store_id: 'S01', product_id: 'P05', batch_id: 5, quantity: 10, reason: '过期', waste_amount: 65.00, operator_id: 'E003', created_at: '2026-12-03 08:10:00' }
  ],

  roles: [
    { role_id: 'R01', role_name: 'HQ_ADMIN', description: '总部管理员：全部门店、全部数据与配置权限', is_system: 1 },
    { role_id: 'R02', role_name: 'STORE_MANAGER', description: '店长：本店经营、库存调整、退货与订货', is_system: 1 },
    { role_id: 'R03', role_name: 'CASHIER', description: '店员：本店收银与只读查询', is_system: 1 },
    { role_id: 'R04', role_name: 'FINANCE', description: '财务 / 数据查看者：全部门店只读与对账', is_system: 1 }
  ],

  permissions: [
    { permission_id: 'P_DASHBOARD_VIEW', permission_name: '查看总览驾驶舱', module: 'dashboard' },
    { permission_id: 'P_STORE_VIEW', permission_name: '查看门店', module: 'store' },
    { permission_id: 'P_PRODUCT_MANAGE', permission_name: '维护商品与价格', module: 'product' },
    { permission_id: 'P_INVENTORY_VIEW', permission_name: '查看库存', module: 'inventory' },
    { permission_id: 'P_INVENTORY_ADJUST', permission_name: '调整库存 / 盘点 / 报损', module: 'inventory' },
    { permission_id: 'P_ORDER_VIEW', permission_name: '查看销售订单', module: 'order' },
    { permission_id: 'P_ORDER_REFUND', permission_name: '处理退货退款', module: 'order' },
    { permission_id: 'P_MEMBER_VIEW', permission_name: '查看会员与积分', module: 'member' },
    { permission_id: 'P_MEMBER_POINTS_ADJUST', permission_name: '人工调整积分', module: 'member' },
    { permission_id: 'P_ANALYTICS_VIEW', permission_name: '查看数据分析', module: 'analytics' },
    { permission_id: 'P_PURCHASE_MANAGE', permission_name: '订货与收货', module: 'purchase' },
    { permission_id: 'P_PROMOTION_MANAGE', permission_name: '维护促销与优惠券', module: 'promotion' },
    { permission_id: 'P_EMPLOYEE_MANAGE', permission_name: '维护员工与角色', module: 'system' },
    { permission_id: 'P_AUDIT_VIEW', permission_name: '查看审计日志', module: 'system' }
  ],

  rolePermissions: [
    { role_id: 'R01', permission_id: 'P_DASHBOARD_VIEW' }, { role_id: 'R01', permission_id: 'P_STORE_VIEW' },
    { role_id: 'R01', permission_id: 'P_PRODUCT_MANAGE' }, { role_id: 'R01', permission_id: 'P_INVENTORY_VIEW' },
    { role_id: 'R01', permission_id: 'P_INVENTORY_ADJUST' }, { role_id: 'R01', permission_id: 'P_ORDER_VIEW' },
    { role_id: 'R01', permission_id: 'P_ORDER_REFUND' }, { role_id: 'R01', permission_id: 'P_MEMBER_VIEW' },
    { role_id: 'R01', permission_id: 'P_MEMBER_POINTS_ADJUST' }, { role_id: 'R01', permission_id: 'P_ANALYTICS_VIEW' },
    { role_id: 'R01', permission_id: 'P_PURCHASE_MANAGE' }, { role_id: 'R01', permission_id: 'P_PROMOTION_MANAGE' },
    { role_id: 'R01', permission_id: 'P_EMPLOYEE_MANAGE' }, { role_id: 'R01', permission_id: 'P_AUDIT_VIEW' },
    { role_id: 'R02', permission_id: 'P_DASHBOARD_VIEW' }, { role_id: 'R02', permission_id: 'P_STORE_VIEW' },
    { role_id: 'R02', permission_id: 'P_INVENTORY_VIEW' }, { role_id: 'R02', permission_id: 'P_INVENTORY_ADJUST' },
    { role_id: 'R02', permission_id: 'P_ORDER_VIEW' }, { role_id: 'R02', permission_id: 'P_ORDER_REFUND' },
    { role_id: 'R02', permission_id: 'P_MEMBER_VIEW' }, { role_id: 'R02', permission_id: 'P_ANALYTICS_VIEW' },
    { role_id: 'R02', permission_id: 'P_PURCHASE_MANAGE' },
    { role_id: 'R03', permission_id: 'P_DASHBOARD_VIEW' }, { role_id: 'R03', permission_id: 'P_INVENTORY_VIEW' },
    { role_id: 'R03', permission_id: 'P_ORDER_VIEW' }, { role_id: 'R03', permission_id: 'P_MEMBER_VIEW' },
    { role_id: 'R04', permission_id: 'P_DASHBOARD_VIEW' }, { role_id: 'R04', permission_id: 'P_STORE_VIEW' },
    { role_id: 'R04', permission_id: 'P_INVENTORY_VIEW' }, { role_id: 'R04', permission_id: 'P_ORDER_VIEW' },
    { role_id: 'R04', permission_id: 'P_MEMBER_VIEW' }, { role_id: 'R04', permission_id: 'P_ANALYTICS_VIEW' },
    { role_id: 'R04', permission_id: 'P_AUDIT_VIEW' }
  ],

  employees: [
    { employee_id: 'E001', employee_no: 'HQ0001', employee_name: '林一', phone: '13800000001', store_id: null, role_id: 'R01', hire_date: '2024-01-05', status: '在职' },
    { employee_id: 'E002', employee_no: 'GM0001', employee_name: '赵敏', phone: '13800000002', store_id: 'S01', role_id: 'R02', hire_date: '2024-05-18', status: '在职' },
    { employee_id: 'E003', employee_no: 'GM0002', employee_name: '周凯', phone: '13800000003', store_id: 'S01', role_id: 'R03', hire_date: '2024-06-01', status: '在职' },
    { employee_id: 'E004', employee_no: 'WDK001', employee_name: '孙悦', phone: '13800000004', store_id: 'S02', role_id: 'R02', hire_date: '2024-07-10', status: '在职' },
    { employee_id: 'E005', employee_no: 'WJ0001', employee_name: '郑昊', phone: '13800000005', store_id: 'S03', role_id: 'R02', hire_date: '2024-08-15', status: '在职' },
    { employee_id: 'E006', employee_no: 'WJ0002', employee_name: '何雨', phone: '13800000006', store_id: 'S03', role_id: 'R03', hire_date: '2024-09-01', status: '在职' },
    { employee_id: 'E007', employee_no: 'WDK002', employee_name: '吴桐', phone: '13800000007', store_id: 'S02', role_id: 'R03', hire_date: '2024-10-12', status: '在职' }
  ],

  userAccounts: [
    { account_id: 1, employee_id: 'E001', username: 'linyi', status: '启用' },
    { account_id: 2, employee_id: 'E002', username: 'zhaomin', status: '启用' },
    { account_id: 3, employee_id: 'E003', username: 'zhoukai', status: '启用' },
    { account_id: 4, employee_id: 'E004', username: 'sunyue', status: '启用' },
    { account_id: 5, employee_id: 'E005', username: 'zhenghao', status: '启用' },
    { account_id: 6, employee_id: 'E006', username: 'heyu', status: '启用' },
    { account_id: 7, employee_id: 'E007', username: 'wutong', status: '启用' }
  ],

  auditLogs: [
    { audit_id: 1, employee_id: 'E003', action: 'WASTE', entity_type: 'Inventory', entity_id: 'S01-P05', before_json: '{"stock_quantity":10}', after_json: '{"stock_quantity":0}', ip: '10.0.1.21', created_at: '2026-12-03 08:10:00' },
    { audit_id: 2, employee_id: 'E001', action: 'PRICE_UPDATE', entity_type: 'Product', entity_id: 'P09', before_json: '{"unit_price":30.00}', after_json: '{"unit_price":29.90}', ip: '10.0.0.8', created_at: '2026-12-03 00:00:00' },
    { audit_id: 3, employee_id: 'E001', action: 'PURCHASE_APPROVE', entity_type: 'PurchaseOrder', entity_id: '1', before_json: '{"status":"草稿"}', after_json: '{"status":"已下单"}', ip: '10.0.0.8', created_at: '2026-12-03 07:02:00' }
  ],

  pointsRules: [
    { rule_id: 'PT001', rule_name: '消费返积分（每 10 元 1 分）', rule_type: '消费返积分', points_rate: 0.10, min_spend: 0.00, valid_from: '2026-01-01 00:00:00', valid_to: null, status: '生效' },
    { rule_id: 'PT002', rule_name: '积分兑换标准', rule_type: '积分兑换', points_rate: 0.00, min_spend: 0.00, valid_from: '2026-01-01 00:00:00', valid_to: null, status: '生效' },
    { rule_id: 'PT003', rule_name: '会员活动奖励', rule_type: '活动奖励', points_rate: 0.00, min_spend: 0.00, valid_from: '2026-01-01 00:00:00', valid_to: null, status: '生效' }
  ],

  salesReturns: [],
  salesReturnDetails: []
};

const TODAY = '2026-12-03';
const LAST7_FROM = '2026-11-27';
const PAGE_GROUPS = [
  { label: '经营', ids: ['dashboard', 'stores'] },
  { label: '商品与库存', ids: ['products', 'inventory', 'batches', 'stockops'] },
  { label: '供应链', ids: ['purchase'] },
  { label: '交易', ids: ['orders', 'settlement'] },
  { label: '会员', ids: ['members', 'points'] },
  { label: '营销', ids: ['promotions'] },
  { label: '数据与风控', ids: ['analytics', 'anomalies'] },
  { label: '系统', ids: ['system'] }
];

const PAGES = {
  dashboard: { id: 'dashboard', group: '经营', label: '总览驾驶舱', icon: 'grid', render: () => renderDashboard() },
  stores: { id: 'stores', group: '经营', label: '门店管理', icon: 'store', render: () => renderStores() },
  products: { id: 'products', group: '商品与库存', label: '商品管理', icon: 'box', render: () => renderProducts() },
  inventory: { id: 'inventory', group: '商品与库存', label: '库存中心', icon: 'layers', render: () => renderInventory() },
  batches: { id: 'batches', group: '商品与库存', label: '效期与批次', icon: 'calendar', render: () => renderBatches() },
  stockops: { id: 'stockops', group: '商品与库存', label: '库存作业', icon: 'swap', render: () => renderStockOps() },
  purchase: { id: 'purchase', group: '供应链', label: '采购与收货', icon: 'truck', render: () => renderPurchase() },
  orders: { id: 'orders', group: '交易', label: '销售订单', icon: 'receipt', render: () => renderOrders() },
  settlement: { id: 'settlement', group: '交易', label: '收银对账', icon: 'wallet', render: () => renderSettlement() },
  members: { id: 'members', group: '会员', label: '会员与积分', icon: 'users', render: () => renderMembers() },
  points: { id: 'points', group: '会员', label: '积分流水', icon: 'spark', render: () => renderPoints() },
  promotions: { id: 'promotions', group: '营销', label: '促销与优惠券', icon: 'tag', render: () => renderPromotions() },
  analytics: { id: 'analytics', group: '数据与风控', label: '数据分析', icon: 'chart', render: () => renderAnalytics() },
  anomalies: { id: 'anomalies', group: '数据与风控', label: '异常中心', icon: 'alert', render: () => renderAnomalies() },
  system: { id: 'system', group: '系统', label: '权限与审计', icon: 'shield', render: () => renderSystem() }
};

const state = {
  view: 'dashboard',
  theme: 'light',
  demo: 'normal',
  refreshing: false,
  pulse: false,
  orders: { q: '', store: 'ALL', member: 'ALL', range: 'ALL', sortKey: 'transaction_time', sortDir: -1, page: 1, pageSize: 5 },
  members: { q: '', sort: 'points' },
  products: { q: '', cat: 'ALL' },
  inv: { store: 'ALL', cat: 'ALL', status: 'ALL' },
  points: { member: 'ALL', type: 'ALL', range: 'ALL', mode: 'timeline' },
  analytics: { store: 'ALL' },
  batches: { store: 'ALL', status: 'ALL' },
  stockops: { tab: 'ledger', store: 'ALL', type: 'ALL' },
  purchase: { status: 'ALL' },
  settlement: { tab: 'shift', store: 'ALL' },
  system: { tab: 'employees' },
  anom: { out: true, low: false, mismatch: true, points: true, expiry: true, ledger: false, payment: false, shift: false, purchase: true }
};

/* ---------- 基础工具 ---------- */

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

const money = n => Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const zero = n => (Math.abs(Number(n)) < 0.005 ? 0 : Number(n));
const attr = s => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;');
const dateOf = t => t.slice(0, 10);
const clockOf = t => t.slice(11, 16);

const storeOf = id => DB.stores.find(s => s.store_id === id);
const productOf = id => DB.products.find(p => p.product_id === id);
const memberOf = id => DB.members.find(m => m.member_id === id);
const orderOf = id => DB.orders.find(o => o.transaction_id === id);
const invOf = (s, p) => DB.inventory.find(r => r.store_id === s && r.product_id === p);
const detailsOf = tx => DB.details.filter(d => d.transaction_id === tx);
const detailSumOf = tx => detailsOf(tx).reduce((a, d) => a + d.subtotal, 0);
const ordersOfMember = id => DB.orders.filter(o => o.member_id === id).sort((a, b) => b.transaction_time.localeCompare(a.transaction_time));
const logsOfMember = id => DB.points.filter(p => p.member_id === id).sort((a, b) => a.change_time.localeCompare(b.change_time));
const memberSpend = id => ordersOfMember(id).reduce((a, o) => a + o.total_amount, 0);

const supplierOf = id => DB.suppliers.find(s => s.supplier_id === id);
const employeeOf = id => DB.employees.find(e => e.employee_id === id);
const shiftOf = id => DB.shifts.find(s => s.shift_id === Number(id));
const batchOf = id => DB.batches.find(b => b.batch_id === Number(id));
const roleOf = id => DB.roles.find(r => r.role_id === id);
const memberLevelOf = id => DB.memberLevels.find(l => l.level_id === id);
const purchaseOf = id => DB.purchaseOrders.find(p => p.purchase_id === Number(id));
const purchaseItemsOf = id => DB.purchaseOrderItems.filter(i => i.purchase_id === Number(id));
const receiptOfPurchase = id => DB.goodsReceipts.filter(r => r.purchase_id === Number(id));
const paymentsOf = tx => DB.payments.filter(p => p.transaction_id === tx);
const paymentSumOf = tx => paymentsOf(tx).reduce((a, p) => a + p.amount, 0);

function paymentCheck(o) {
  const sum = paymentSumOf(o.transaction_id);
  const diff = Number((sum - o.total_amount).toFixed(2));
  return { sum, diff, ok: Math.abs(diff) < 0.005 };
}

function daysFromToday(dateStr) {
  const [y, m, d] = dateStr.slice(0, 10).split('-').map(Number);
  const [ty, tm, td] = TODAY.split('-').map(Number);
  return Math.round((Date.UTC(y, m - 1, d) - Date.UTC(ty, tm - 1, td)) / 86400000);
}

function batchStatusOf(b) {
  const days = daysFromToday(b.expiry_date);
  if (days < 0) return 'expired';
  if (days <= 2) return 'expiring';
  return 'normal';
}

function batchStatusText(st) {
  return st === 'expired' ? '已过期' : st === 'expiring' ? '临期' : '正常';
}

function batchTag(b) {
  const st = batchStatusOf(b);
  return tag(batchStatusText(st), st === 'expired' ? 'bad' : st === 'expiring' ? 'warn' : 'ok', true);
}

function batchesOf(store, product) {
  return DB.batches.filter(b => b.store_id === store && b.product_id === product);
}

function batchSumOf(store, product) {
  return batchesOf(store, product).reduce((a, b) => a + b.quantity_on_hand, 0);
}

function latestLedgerOf(store, product) {
  return DB.inventoryTransactions
    .filter(t => t.store_id === store && t.product_id === product)
    .sort((a, b) => (a.created_at.localeCompare(b.created_at)) || (a.movement_id - b.movement_id))
    .slice(-1)[0] || null;
}

function ledgerCheckRows() {
  return DB.inventory.map(row => {
    const latest = latestLedgerOf(row.store_id, row.product_id);
    const ledger = latest ? latest.stock_after : null;
    return { ...row, latest, ledger, diff: ledger === null ? null : row.stock_quantity - ledger };
  });
}

function ledgerIssues() {
  return ledgerCheckRows().filter(r => r.diff === null ? false : Math.abs(r.diff) > 0.005);
}

function batchCheckRows() {
  return DB.inventory.map(row => {
    const batchTotal = batchSumOf(row.store_id, row.product_id);
    const hasBatch = batchesOf(row.store_id, row.product_id).length > 0;
    return { ...row, batchTotal, hasBatch, diff: hasBatch ? row.stock_quantity - batchTotal : 0 };
  });
}

function batchIssues() {
  return batchCheckRows().filter(r => Math.abs(r.diff) > 0.005);
}

function expiringBatchRows() {
  return DB.batches
    .filter(b => b.quantity_on_hand > 0 && daysFromToday(b.expiry_date) <= 7)
    .sort((a, b) => a.expiry_date.localeCompare(b.expiry_date));
}

function expiredBatchRows() {
  return DB.batches.filter(b => batchStatusOf(b) === 'expired');
}

function pendingPurchaseRows() {
  return DB.purchaseOrders.filter(po => purchaseItemsOf(po.purchase_id).some(i => i.received_qty < i.ordered_qty));
}

function purchaseProgressOf(po) {
  const items = purchaseItemsOf(po.purchase_id);
  const ordered = items.reduce((a, i) => a + i.ordered_qty, 0);
  const received = items.reduce((a, i) => a + i.received_qty, 0);
  return { items, ordered, received, rate: ordered ? received / ordered * 100 : 0 };
}

function ordersOfShift(id) {
  return DB.orders.filter(o => o.shift_id === Number(id));
}

function shiftSummaryOf(sh) {
  const orders = ordersOfShift(sh.shift_id);
  const sales = orders.reduce((a, o) => a + o.total_amount, 0);
  const cash = orders.reduce((a, o) => a + paymentsOf(o.transaction_id).filter(p => p.payment_method === '现金').reduce((x, p) => x + p.amount, 0), 0);
  const expected = sh.closing_cash === null ? null : Number((sh.opening_cash + cash).toFixed(2));
  const diff = sh.closing_cash === null ? null : Number((sh.closing_cash - expected).toFixed(2));
  return { orders, sales, cash, expected, diff };
}

function paymentIssues() {
  return DB.orders.filter(o => !paymentCheck(o).ok);
}

function shiftIssues() {
  return DB.shifts.filter(sh => {
    const s = shiftSummaryOf(sh);
    return s.diff !== null && Math.abs(s.diff) > 0.005;
  });
}

function couponOf(id) {
  return DB.coupons.find(c => c.coupon_id === id);
}

function invStatus(row) {
  if (!row) return 'healthy';
  if (row.stock_quantity === 0) return 'out';
  if (row.stock_quantity <= row.replenish_threshold) return 'low';
  return 'healthy';
}

function invStatusText(status) {
  return status === 'out' ? '断货' : status === 'low' ? '低库存' : '健康';
}

function orderCheck(o) {
  const sum = detailSumOf(o.transaction_id);
  const diff = Number((o.total_amount - sum).toFixed(2));
  return { sum, diff, ok: Math.abs(diff) < 0.005 };
}

function memberCheck(m) {
  const logs = logsOfMember(m.member_id);
  if (!logs.length) return { state: 'none', logs };
  const last = logs[logs.length - 1];
  const diff = m.total_points - last.balance_after;
  return { state: Math.abs(diff) < 0.005 ? 'ok' : 'bad', logs, last, diff };
}

function lowStockRows() {
  return DB.inventory.filter(r => invStatus(r) === 'low');
}

function outStockRows() {
  return DB.inventory.filter(r => invStatus(r) === 'out');
}

function mismatchOrders() {
  return DB.orders.filter(o => !orderCheck(o).ok);
}

function pointsIssues() {
  return DB.members.filter(m => memberCheck(m).state !== 'ok');
}

function anomalyTotal() {
  return lowStockRows().length + outStockRows().length + mismatchOrders().length + pointsIssues().length
    + expiringBatchRows().length + ledgerIssues().length + batchIssues().length
    + paymentIssues().length + shiftIssues().length + pendingPurchaseRows().length;
}

function todayOrders() {
  return DB.orders.filter(o => dateOf(o.transaction_time) === TODAY);
}

function sumAmount(list) {
  return list.reduce((a, o) => a + o.total_amount, 0);
}

/* ---------- DB 快照持久化 ----------
   版本号变更时旧自动失效（避免字段结构演进冲突）。
   saveDB —— 数据写操作后调用
   loadDB —— init 里调用，恢复上次快照（若无则保持种子）
   resetDB —— 清理 localStorage，让下次 reload 回到种子
   ========================================================= */
const DB_SNAPSHOT_VERSION = 'v1';
const DB_SNAPSHOT_KEY = 'shier-db-snapshot-' + DB_SNAPSHOT_VERSION;

function saveDB() {
  try { localStorage.setItem(DB_SNAPSHOT_KEY, JSON.stringify(DB)); } catch (e) { /* quota / 隐私模式 */ }
}

function loadDB() {
  try {
    const raw = localStorage.getItem(DB_SNAPSHOT_KEY);
    if (!raw) return false;
    const snap = JSON.parse(raw);
    // 仅覆盖 DB 中已有且为数组的键，避免版本演进时覆盖掉新增的种子字段
    let applied = false;
    for (const key of Object.keys(snap)) {
      if (Array.isArray(snap[key]) && Array.isArray(DB[key])) {
        DB[key].splice(0, DB[key].length, ...snap[key]);
        applied = true;
      }
    }
    return applied;
  } catch (e) { return false; }
}

function resetDB() {
  try { localStorage.removeItem(DB_SNAPSHOT_KEY); } catch (e) {}
}

/* ---------- 图标 ---------- */

const ICONS = {
  grid: '<rect x="3.5" y="3.5" width="7" height="7" rx="1.6"></rect><rect x="13.5" y="3.5" width="7" height="7" rx="1.6"></rect><rect x="3.5" y="13.5" width="7" height="7" rx="1.6"></rect><rect x="13.5" y="13.5" width="7" height="7" rx="1.6"></rect>',
  store: '<path d="M4 10v9.5h16V10"></path><path d="M3 10l2-5.5h14L21 10"></path><path d="M3 10a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0"></path><path d="M9.5 19.5v-5h5v5"></path>',
  box: '<path d="M12 3.5l8 4.2v8.6l-8 4.2-8-4.2V7.7z"></path><path d="M4 7.7l8 4.2 8-4.2"></path><path d="M12 11.9v8.6"></path>',
  layers: '<path d="M12 3.5l8.5 4.3L12 12.1 3.5 7.8z"></path><path d="M3.5 12.2l8.5 4.3 8.5-4.3"></path><path d="M3.5 16.5l8.5 4.3 8.5-4.3"></path>',
  receipt: '<path d="M6 3.5h12v17l-3-1.8-3 1.8-3-1.8-3 1.8z"></path><path d="M9 8h6M9 11.5h6M9 15h4"></path>',
  users: '<circle cx="9" cy="8" r="3.2"></circle><path d="M3.5 20a5.5 5.5 0 0 1 11 0"></path><path d="M16 5.2a3 3 0 0 1 0 5.6"></path><path d="M17.5 14.4A5.2 5.2 0 0 1 20.5 19"></path>',
  spark: '<path d="M12 3.5l1.9 5.1 5.1 1.9-5.1 1.9L12 17.5l-1.9-5.1L5 10.5l5.1-1.9z"></path><path d="M18.5 15.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z"></path>',
  chart: '<path d="M4 20V10"></path><path d="M10 20V5"></path><path d="M16 20v-7"></path><path d="M21 20H3"></path>',
  alert: '<path d="M12 3.5l9 16H3z"></path><path d="M12 9.5v4.5"></path><path d="M12 17.2v.1"></path>',
  search: '<circle cx="11" cy="11" r="7"></circle><path d="M20 20l-3.6-3.6"></path>',
  clock: '<circle cx="12" cy="12" r="8.5"></circle><path d="M12 7.5V12l3 2"></path>',
  pin: '<path d="M12 21s7-6.1 7-11a7 7 0 1 0-14 0c0 4.9 7 11 7 11z"></path><circle cx="12" cy="10" r="2.5"></circle>',
  phone: '<path d="M7 3.5h3l1.5 4-2 1.5a12 12 0 0 0 5.5 5.5l1.5-2 4 1.5v3a2 2 0 0 1-2.2 2A17.5 17.5 0 0 1 5 5.7 2 2 0 0 1 7 3.5z"></path>',
  chevron: '<path d="M6 9l6 6 6-6"></path>',
  arrow: '<path d="M5 12h14"></path><path d="M13 6l6 6-6 6"></path>',
  lock: '<rect x="4.5" y="10" width="15" height="10" rx="2"></rect><path d="M8 10V7.5a4 4 0 0 1 8 0V10"></path>',
  refresh: '<path d="M20 11a8 8 0 1 0-2.3 6.3"></path><path d="M20 4v7h-7"></path>',
  calendar: '<rect x="3.5" y="5" width="17" height="16" rx="2.5"></rect><path d="M3.5 10h17"></path><path d="M8 3v4M16 3v4"></path><path d="M8 14h2M14 14h2M8 17.5h2M14 17.5h2"></path>',
  truck: '<path d="M3 6.5h10.5v10H3z"></path><path d="M13.5 10h4l3 3v3.5h-7z"></path><circle cx="7" cy="18.5" r="1.8"></circle><circle cx="17" cy="18.5" r="1.8"></circle>',
  swap: '<path d="M4 8h13l-3-3"></path><path d="M20 16H7l3 3"></path>',
  wallet: '<rect x="3" y="6" width="18" height="13" rx="2.5"></rect><path d="M3 10h18"></path><circle cx="17" cy="14.5" r="1.2"></circle>',
  tag: '<path d="M3.5 12.2V5a1.5 1.5 0 0 1 1.5-1.5h7.2L21 12.3 12.3 21z"></path><circle cx="8" cy="8" r="1.4"></circle>',
  shield: '<path d="M12 3l7.5 3v6c0 4.4-3.1 7.6-7.5 9-4.4-1.4-7.5-4.6-7.5-9V6z"></path><path d="M9 12l2 2 4-4"></path>',
  list: '<path d="M8 6h12M8 12h12M8 18h12"></path><circle cx="4" cy="6" r="1"></circle><circle cx="4" cy="12" r="1"></circle><circle cx="4" cy="18" r="1"></circle>'
};

function icon(name, cls = '') {
  return `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name] || ''}</svg>`;
}

/* ---------- 通用 UI 片段 ---------- */

function head(eyebrow, title, sub, actions = '') {
  return `
    <header class="page-head">
      <div>
        <div class="eyebrow">${eyebrow}</div>
        <h1 class="page-title">${title}</h1>
        <p class="page-sub">${sub}</p>
      </div>
      ${actions ? `<div class="head-actions">${actions}</div>` : ''}
    </header>`;
}

function card({ title, sub, body, cls = '', head: headExtra = '' }) {
  return `
    <section class="card ${cls}">
      ${title ? `<header class="card-head"><div><h2 class="card-title">${title}</h2>${sub ? `<p class="card-sub">${sub}</p>` : ''}</div>${headExtra}</header>` : ''}
      ${body}
    </section>`;
}

function tag(text, kind = 'mute', dot = false) {
  return `<span class="tag ${kind}">${dot ? '<i class="dot"></i>' : ''}${text}</span>`;
}

function invTag(row) {
  const st = invStatus(row);
  return tag(invStatusText(st), st === 'out' ? 'bad' : st === 'low' ? 'warn' : 'ok', true);
}

function pageBody(inner) {
  return `<div class="page-body">${inner}</div>`;
}

function emptyState({ title = '暂无数据', desc = '当前条件下没有可展示的记录。', mini = false } = {}) {
  return `
    <div class="empty ${mini ? 'mini' : ''}">
      <svg viewBox="0 0 120 96" fill="none">
        <path d="M18 66l42 22 42-22-42-22-42 22z" stroke="var(--line)" stroke-width="1.4"/>
        <path d="M18 52l42 22 42-22" stroke="var(--line)" stroke-width="1.4"/>
        <path d="M60 30v44" stroke="var(--line)" stroke-width="1.4" stroke-dasharray="3 4"/>
        <path d="M43 38l17-9 17 9" stroke="var(--brand-2)" stroke-width="1.3" stroke-linecap="round" opacity=".65"/>
        <circle cx="60" cy="30" r="4" fill="var(--brand-soft)" stroke="var(--brand-2)" stroke-width="1.2"/>
        <path d="M88 18l1.4 3.6L93 23l-3.6 1.4L88 28l-1.4-3.6L83 23l3.6-1.4z" fill="var(--brand-soft)" stroke="var(--brand-2)" stroke-width="1"/>
        <path d="M28 20l1 2.6 2.6 1-2.6 1-1 2.6-1-2.6-2.6-1 2.6-1z" fill="var(--warn-soft)" stroke="var(--warn)" stroke-width="1"/>
      </svg>
      <h3>${title}</h3>
      <p>${desc}</p>
    </div>`;
}

/* ---------- 导航 / 渲染 ---------- */

function renderNav() {
  const html = PAGE_GROUPS.map(group => {
    const items = group.ids.map(id => {
      const p = PAGES[id];
      const badgeNum = id === 'anomalies' ? anomalyTotal()
        : id === 'batches' ? expiringBatchRows().length
          : id === 'purchase' ? pendingPurchaseRows().length
            : 0;
      const badge = badgeNum ? `<span class="nav-badge">${badgeNum}</span>` : '';
      return `
        <a class="nav-item ${state.view === id ? 'active' : ''}" href="#/${id}" data-page="${id}" ${state.view === id ? 'aria-current="page"' : ''}>
          ${icon(p.icon)}<span>${p.label}</span>${badge}
        </a>`;
    }).join('');
    return `<div class="nav-group"><div class="nav-group-label">${group.label}</div>${items}</div>`;
  }).join('');
  $('#navGroups').innerHTML = html;
}

function currentPage() {
  return PAGES[state.view] || PAGES.dashboard;
}

function render() {
  const page = currentPage();
  document.title = `${page.label} · 拾贰数据后台`;
  renderNav();
  $('#crumb').textContent = page.label;
  $('#crumbGroup').textContent = page.group;
  $('#view').innerHTML = page.render();

  if (state.demo !== 'normal' || state.refreshing) {
    const body = $('#view .page-body');
    if (body) {
      body.innerHTML = state.refreshing ? skeletonHtml() : demoStateHtml(state.demo);
    }
  } else if (state.pulse) {
    $$('.kpi-num').forEach(el => el.classList.add('pulse'));
  }
}

function skeletonHtml() {
  return `
    <div class="sk-grid">
      ${Array.from({ length: 4 }).map(() => '<div class="sk sk-card"></div>').join('')}
    </div>
    <div class="sk sk-block"></div>
    <div class="sk sk-row"></div>
    <div class="sk sk-row"></div>
    <div class="sk sk-row"></div>`;
}

function demoStateHtml(kind) {
  if (kind === 'loading') {
    return `<div class="demo-flag">演示状态 · LOADING</div>${skeletonHtml()}`;
  }
  if (kind === 'empty') {
    return `
      <div class="demo-flag">演示状态 · EMPTY</div>
      <div class="state-box">
        <div class="state-ic warn">${icon('search')}</div>
        <h3>当前筛选下暂无数据</h3>
        <p>调整门店、时间或关键字后重试。空状态会保留筛选条件，并提供一键清除入口。</p>
        <button class="btn" data-action="clear-filters">清除筛选条件</button>
      </div>`;
  }
  if (kind === 'error') {
    return `
      <div class="demo-flag">演示状态 · ERROR</div>
      <div class="state-box">
        <div class="state-ic danger">${icon('alert')}</div>
        <h3>数据加载失败</h3>
        <p>查询超时（QUERY_TIMEOUT · 8s），已保留上次成功快照。请稍后重试，或在异常中心查看受影响的数据范围。</p>
        <div class="state-actions">
          <button class="btn primary" data-action="refresh">重新加载</button>
          <button class="btn" data-action="demo" data-state="normal">恢复正常</button>
        </div>
      </div>`;
  }
  if (kind === 'denied') {
    return `
      <div class="demo-flag">演示状态 · 403</div>
      <div class="state-box">
        <div class="state-ic danger">${icon('lock')}</div>
        <h3>当前角色无访问权限</h3>
        <p>你正在以「店员」视角预览。该角色仅可查看本门店数据；库存调整、会员积分调整需要店长或总部管理员权限。权限由 Role / Permission / RolePermission 控制，可在「权限与审计」查看矩阵。</p>
        <div class="state-actions">
          <button class="btn primary" data-action="demo" data-state="normal">切换为总部管理员（演示）</button>
        </div>
      </div>`;
  }
  return '';
}
