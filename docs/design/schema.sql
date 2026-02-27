-- JSCORP MES Table Design (Reference DDL)
-- SQLite / PostgreSQL compatible. For browser app, IndexedDB object stores follow this structure.

-- ========== 기준정보 (Master) ==========

-- 공통코드
CREATE TABLE common_code (
  code_group VARCHAR(32) NOT NULL,
  code       VARCHAR(32) NOT NULL,
  name_en    VARCHAR(100),
  name_ko    VARCHAR(100),
  sort_order INT DEFAULT 0,
  use_yn     CHAR(1) DEFAULT 'Y',
  PRIMARY KEY (code_group, code)
);

-- 품목마스터
CREATE TABLE item_master (
  item_cd        VARCHAR(32) PRIMARY KEY,
  item_name_en   VARCHAR(100),
  item_type      VARCHAR(16),  -- RAW, SFG, FG
  product_grade  VARCHAR(32),
  uom            VARCHAR(16),
  spec           VARCHAR(200),
  lot_yn         CHAR(1) DEFAULT 'Y',
  safety_stock   NUMERIC(18,4) DEFAULT 0,
  lead_time_days INT DEFAULT 0,
  use_yn         CHAR(1) DEFAULT 'Y',
  created_at     TEXT,
  updated_at     TEXT
);

-- 공정/작업장
CREATE TABLE process_master (
  process_cd     VARCHAR(32) PRIMARY KEY,
  process_name_en VARCHAR(100),
  work_center_cd VARCHAR(32),
  sequence       INT DEFAULT 0,
  std_hrs_per_MT NUMERIC(10,4),
  use_yn         CHAR(1) DEFAULT 'Y'
);

-- 공정스펙 (공정별 작업표준·검사기준 연결)
CREATE TABLE process_spec (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  process_cd  VARCHAR(32),
  spec_cd     VARCHAR(32),
  target_val  NUMERIC(18,6),
  usl         NUMERIC(18,6),
  lsl         NUMERIC(18,6),
  use_yn      CHAR(1) DEFAULT 'Y'
);

-- 설비
CREATE TABLE equipment_master (
  equipment_cd           VARCHAR(32) PRIMARY KEY,
  equipment_name_en      VARCHAR(100),
  process_cd            VARCHAR(32),
  equipment_type         VARCHAR(32),   -- common_code EQUIPMENT_TYPE
  location_cd           VARCHAR(32),
  status                 VARCHAR(16) DEFAULT 'IDLE',  -- RUN, IDLE, STOP, MAINT
  inspection_cycle_days  INT,
  maintenance_responsible VARCHAR(32),
  use_yn                 CHAR(1) DEFAULT 'Y'
);

-- 설비 보전이력
CREATE TABLE equipment_maintenance (
  id               INTEGER PRIMARY KEY AUTOINCREMENT,
  equipment_cd     VARCHAR(32),
  maintenance_type VARCHAR(16),   -- PREVENTIVE, CORRECTIVE, PARTS
  plan_dt          TEXT,
  done_dt          TEXT,
  result           VARCHAR(16),  -- OK, NG, REPLACED
  remark           VARCHAR(200)
);

-- 창고
CREATE TABLE warehouse_master (
  warehouse_cd     VARCHAR(32) PRIMARY KEY,
  warehouse_name_en VARCHAR(100),
  warehouse_type  VARCHAR(16),  -- AUTO, MANUAL (운영방식)
  warehouse_purpose VARCHAR(16),  -- PRODUCTION(생산창고), LOGISTICS(물류창고)
  site_cd         VARCHAR(32),
  use_yn          CHAR(1) DEFAULT 'Y'
);

-- 로케이션
CREATE TABLE location_master (
  warehouse_cd   VARCHAR(32) NOT NULL,
  location_cd    VARCHAR(32) NOT NULL,
  location_name_en VARCHAR(100),
  capacity_m3    NUMERIC(18,4),
  use_yn         CHAR(1) DEFAULT 'Y',
  PRIMARY KEY (warehouse_cd, location_cd)
);

-- 거래처
CREATE TABLE partner_master (
  partner_cd     VARCHAR(32) PRIMARY KEY,
  partner_name_en VARCHAR(100),
  partner_type   VARCHAR(16),  -- SUPPLIER, CUSTOMER, CARRIER
  country_code   VARCHAR(8),
  address        VARCHAR(200),
  use_yn         CHAR(1) DEFAULT 'Y'
);

-- 품질규격
CREATE TABLE quality_spec_master (
  spec_cd      VARCHAR(32) PRIMARY KEY,
  spec_name_en VARCHAR(100),
  item_cd      VARCHAR(32),
  uom          VARCHAR(16),
  target_val   NUMERIC(18,6),
  usl          NUMERIC(18,6),
  lsl          NUMERIC(18,6),
  use_yn       CHAR(1) DEFAULT 'Y'
);

-- 사업장
CREATE TABLE plant_master (
  plant_cd      VARCHAR(32) PRIMARY KEY,
  plant_name_en VARCHAR(100),
  site_cd       VARCHAR(32),
  use_yn        CHAR(1) DEFAULT 'Y'
);

-- BOM
CREATE TABLE bom_master (
  parent_item_cd VARCHAR(32) NOT NULL,
  child_item_cd  VARCHAR(32) NOT NULL,
  qty_per        NUMERIC(18,6) DEFAULT 1,
  uom            VARCHAR(16),
  sequence       INT DEFAULT 0,
  use_yn         CHAR(1) DEFAULT 'Y',
  PRIMARY KEY (parent_item_cd, child_item_cd)
);

-- ========== 트랜잭션 ==========

-- 영업오더
CREATE TABLE sales_order (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  so_no       VARCHAR(32) NOT NULL,
  so_line     INT NOT NULL DEFAULT 1,
  item_cd     VARCHAR(32),
  order_qty   NUMERIC(18,4),
  uom         VARCHAR(16),
  due_date    DATE,
  customer_cd VARCHAR(32),
  status      VARCHAR(16) DEFAULT 'DRAFT',  -- DRAFT, CONFIRMED, CLOSED
  remark      VARCHAR(200),
  UNIQUE(so_no, so_line)
);

-- 생산오더 (생산계획/작업지시)
CREATE TABLE production_order (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  order_no      VARCHAR(32) NOT NULL,
  order_line    INT DEFAULT 1,
  item_cd       VARCHAR(32),
  plan_qty      NUMERIC(18,4),
  uom           VARCHAR(16),
  plan_start_dt TEXT,
  plan_end_dt   TEXT,
  so_no         VARCHAR(32),
  so_line       INT,
  status        VARCHAR(16) DEFAULT 'DRAFT'  -- DRAFT, RELEASED, COMPLETED (common_code PO_STATUS)
);

-- 생산실적
CREATE TABLE production_result (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  order_no     VARCHAR(32),
  lot_no       VARCHAR(64),
  item_cd      VARCHAR(32),
  result_qty   NUMERIC(18,4),
  uom          VARCHAR(16),
  result_dt    TEXT,
  process_cd   VARCHAR(32),
  equipment_cd VARCHAR(32),
  status       VARCHAR(16)
);

-- 입출고
CREATE TABLE warehouse_transaction (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  transaction_no  VARCHAR(32),
  transaction_type VARCHAR(8),  -- IN, OUT (common_code IO_TYPE)
  warehouse_cd    VARCHAR(32),
  location_cd     VARCHAR(32),
  item_cd         VARCHAR(32),
  lot_no          VARCHAR(64),
  qty             NUMERIC(18,4),
  transaction_dt  TEXT,
  ref_type        VARCHAR(16),  -- PO, SO, WO, ADJUST(실사조정) 등
  ref_no          VARCHAR(32)
);

-- 검사결과
CREATE TABLE inspection_result (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  lot_no          VARCHAR(64),
  item_cd         VARCHAR(32),
  inspection_type VARCHAR(16),  -- INCOMING, INPROCESS, FINAL
  spec_cd         VARCHAR(32),
  result_val      NUMERIC(18,6),
  uom             VARCHAR(16),
  result_dt       TEXT,
  pass_yn         CHAR(1),
  inspector_id    VARCHAR(32)
);

-- 불량이력
CREATE TABLE defect_record (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  lot_no       VARCHAR(64),
  item_cd      VARCHAR(32),
  defect_type  VARCHAR(32),   -- common_code DEFECT_TYPE
  defect_qty   NUMERIC(18,4),
  record_dt    TEXT,
  process_cd   VARCHAR(32),
  disposition  VARCHAR(16),   -- REWORK, SCRAP, USE_AS_IS
  remark       VARCHAR(200)
);

-- 시정조치(CAR)
CREATE TABLE corrective_action (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  car_no      VARCHAR(32),
  lot_no      VARCHAR(64),
  item_cd     VARCHAR(32),
  issue_dt    TEXT,
  description TEXT,
  root_cause  TEXT,
  action      TEXT,
  status      VARCHAR(16) DEFAULT 'OPEN',  -- OPEN, PROGRESS, CLOSED
  close_dt    TEXT
);

-- ========== 시스템관리 ==========

-- 사용자
CREATE TABLE users (
  user_id       VARCHAR(32) PRIMARY KEY,
  name          VARCHAR(100),
  dept          VARCHAR(32),
  title         VARCHAR(32),
  email         VARCHAR(100),
  phone         VARCHAR(32),
  password      VARCHAR(128),
  active_yn     CHAR(1) DEFAULT 'Y',
  locked_yn     CHAR(1) DEFAULT 'N',
  last_login_at TEXT
);

-- 역할
CREATE TABLE roles (
  role_id     VARCHAR(32) PRIMARY KEY,
  role_name   VARCHAR(100),
  description VARCHAR(200)
);

-- 사용자-역할 매핑
CREATE TABLE user_roles (
  id       INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id  VARCHAR(32),
  role_id  VARCHAR(32)
);

-- 역할별 메뉴 권한
CREATE TABLE role_permission (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  role_id     VARCHAR(32),
  menu_path   VARCHAR(128),
  can_view    CHAR(1) DEFAULT 'N',
  can_add     CHAR(1) DEFAULT 'N',
  can_edit    CHAR(1) DEFAULT 'N',
  can_delete  CHAR(1) DEFAULT 'N'
);

-- 트랜잭션 로그
CREATE TABLE transaction_log (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  log_type   VARCHAR(16),  -- LOGIN, SCREEN, TXN
  user_id    VARCHAR(32),
  dt         TEXT,
  menu_path  VARCHAR(128),
  action     VARCHAR(32),
  detail     TEXT,
  ip         VARCHAR(64)
);

-- ========== 수출/물류 ==========

-- 차량/운송수단 마스터
CREATE TABLE vehicle_master (
  vehicle_cd   VARCHAR(32) PRIMARY KEY,
  vehicle_no   VARCHAR(32),
  vehicle_type VARCHAR(32),
  tonnage      NUMERIC(10,2),
  volume_m3    NUMERIC(10,2),
  carrier_name VARCHAR(100),
  use_yn       CHAR(1) DEFAULT 'Y'
);

-- 출하 실적
CREATE TABLE shipment (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  so_no        VARCHAR(32),
  shipment_dt  TEXT,
  customer_cd  VARCHAR(32),
  lot_no       VARCHAR(64),
  item_cd      VARCHAR(32),
  qty          NUMERIC(18,4),
  status       VARCHAR(16) DEFAULT 'DRAFT',
  remark       VARCHAR(200)
);

-- 배차 계획/실적
CREATE TABLE dispatch_order (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  dispatch_no    VARCHAR(32),
  so_no          VARCHAR(32),
  shipment_id    INTEGER,
  vehicle_cd     VARCHAR(32),
  plan_dt        TEXT,
  from_location  VARCHAR(100),
  to_location    VARCHAR(100),
  status         VARCHAR(16) DEFAULT 'PLANNED',
  depart_dt      TEXT,
  arrive_dt      TEXT
);

-- 코드 표준 (석유화학 MDP 기준)
CREATE TABLE code_standard (
  code_group VARCHAR(32) NOT NULL,
  code       VARCHAR(32) NOT NULL,
  name_en    VARCHAR(100),
  name_ko    VARCHAR(100),
  sort_order INT DEFAULT 0,
  use_yn     CHAR(1) DEFAULT 'Y',
  remark     VARCHAR(200),
  PRIMARY KEY (code_group, code)
);
