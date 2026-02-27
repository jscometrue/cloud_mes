# MES 데이터 플로우

## 개요
- **저장소:** 브라우저 IndexedDB (Object Store = 테이블)
- **UI:** 단일 페이지(SPA), 메뉴 선택 → 리스트/폼 또는 커스텀 뷰(재고, Lot추적, OEE, SPC, KPI 등)

## 데이터 흐름

```
[메뉴 클릭]
    → path로 엔티티 매핑 조회 (MES_ENTITIES)
    → customView 있음: MES_MesViews.render(컨테이너, customView) → 재고/Lot추적/OEE/SPC/KPI 등
    → 엔티티 있음: IndexedDB getAll(storeName) → 리스트 화면 렌더
    → [추가] 클릭: 폼 화면(빈 값) 렌더
    → 행 클릭: get(storeName, key) → 폼 화면(편집) 렌더 (key는 단일값 또는 복합키 배열)
    → [저장]: put(storeName, formData) → 리스트로 전환, getAll 재조회
    → [삭제]: delete(storeName, key) → 리스트 갱신
    → 엔티티 없음: 기능 목록만 표시
```

## 초기 로드
1. 앱 로드 → IndexedDB open (DB명: kmchemical_mes, version 관리)
2. 스키마 버전 올리면 createObjectStore (common_code, item_master, …, location_master, plant_master, bom_master, inspection_result, defect_record, corrective_action, equipment_maintenance, process_spec, dispatch_order, shipment, …)
3. 각 스토어 count === 0 이면 seed 데이터 삽입 (data/seed.json)
4. 메뉴 JSON 로드, 상단 메뉴 렌더

## 엔티티별 키
- **common_code, code_standard:** 복합키 (code_group, code)
- **location_master:** 복합키 (warehouse_cd, location_cd)
- **bom_master:** 복합키 (parent_item_cd, child_item_cd)
- **item_master:** item_cd
- **process_master:** process_cd
- **equipment_master:** equipment_cd
- **warehouse_master:** warehouse_cd
- **partner_master:** partner_cd
- **quality_spec_master:** spec_cd
- **plant_master:** plant_cd
- **sales_order, production_order, production_result, inspection_result, defect_record, corrective_action, warehouse_transaction, equipment_maintenance, process_spec, dispatch_order, shipment, users, roles, user_roles, role_permission, transaction_log:** id (autoIncrement) 또는 해당 keyPath

---

## MES 전 데이터 연결 (ERP SO 연계)

### 1. 영업오더 → 계획·생산·출하·물류
- **sales_order** (so_no, so_line)
  - → **production_order** (so_no, so_line) : 작업지시 시 SO 연계
  - → **shipment** (so_no) : 출하/물류이력
  - → **dispatch_order** (so_no, shipment_id) : 배차 계획

### 2. 생산
- **production_order** (order_no, id)
  - → **production_result** (order_no) : 실적 등록
  - → **warehouse_transaction** (ref_type='PO', ref_no=order_no) : 자재 투입/완제품 입고 참조

### 3. 생산실적 → 품질·재고·출하
- **production_result** (lot_no, item_cd, order_no)
  - → **inspection_result** (lot_no, item_cd) : 검사
  - → **defect_record** (lot_no, item_cd) : 불량
  - → **corrective_action** (lot_no, item_cd) : 시정조치(CAR)
  - → **warehouse_transaction** (lot_no, ref_type, ref_no) : 입고/이동
  - → **shipment** (lot_no, so_no) : 출하

### 4. 기준정보 → 트랜잭션 참조
- **item_master** (item_cd) ← production_order, production_result, bom_master, quality_spec_master, warehouse_transaction, inspection_result, defect_record, shipment
- **warehouse_master** (warehouse_cd) ← warehouse_transaction, location_master
- **location_master** (warehouse_cd, location_cd) ← warehouse_transaction( location_cd )
- **partner_master** (partner_cd) ← sales_order( customer_cd ), shipment( customer_cd )
- **process_master** (process_cd) ← production_result, process_spec, equipment_master
- **equipment_master** (equipment_cd) ← production_result, equipment_maintenance
- **quality_spec_master** (spec_cd) ← inspection_result, process_spec
- **plant_master** (plant_cd) ← warehouse_master( site_cd ) 등
- **bom_master** (parent_item_cd, child_item_cd) ← 자재 소요량·MRP·출고 연동

### 5. 커스텀 뷰 데이터 소스
- **실시간 재고:** warehouse_transaction 집계 (item_cd, warehouse_cd, lot_no 별 입출고 합산)
- **Lot 추적:** production_result, inspection_result, warehouse_transaction, shipment 에서 lot_no 조회
- **OEE/가동률:** production_result, equipment_master (설비별 실적 건수/수량)
- **SPC:** inspection_result (규격·측정값·합격·일시)
- **KPI:** sales_order, production_order, production_result, warehouse_transaction, inspection_result, defect_record 집계

---

## 구현 (Web)
- **저장소:** IndexedDB (DB명: kmchemical_mes), 스토어 = 테이블 (제품명: JSCORP MES)
- **초기 데이터:** `web/data/seed.json` 로 최초 1회 seed
- **경로→엔티티/커스텀뷰:** `web/js/entities.js` (path → store, keyPath, fields, listCols, customView)
- **CRUD:** `web/js/db.js` (getAll, get, put, remove), `web/js/views.js` (renderList, renderForm, getEntityKey)
- **커스텀 뷰:** `web/js/mes-views.js` (재고, Lot추적, OEE, SPC, KPI, 추적리포트, 사용자리포트)
- **메뉴 클릭** → path에 해당 엔티티 있으면 customView 우선 렌더, 없으면 리스트 → 추가/행클릭 시 폼 → 저장/취소 시 리스트
- **대시보드:** 영업오더/생산오더/생산실적 건수 카드
