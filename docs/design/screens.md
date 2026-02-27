# MES 화면 설계

## 공통 레이아웃
- **상단:** JSCORP, 메뉴, 개인화
- **좌측:** 서브메뉴(해당 대분류 시)
- **본문:** 메뉴별 리스트 + 폼(추가/수정)

## 화면 유형

### 1. 리스트 화면 (목록)
- **구성:** 제목, [추가] 버튼, 테이블(컬럼 = 엔티티 필드), 행 클릭 시 수정
- **동작:** DB(IndexedDB) 조회 → 테이블 렌더, [삭제] 버튼(행별 선택 시)

### 2. 폼 화면 (등록/수정)
- **구성:** 제목, 입력 필드(엔티티별), [저장] [취소]
- **동작:** 취소 → 리스트로 복귀. 저장 → put DB → 리스트로 복귀

## 메뉴별 화면 매핑

| 메뉴 경로 | 엔티티(스토어) | 리스트 컬럼 | 비고 |
|-----------|----------------|-------------|------|
| /system/master/code | common_code | code_group, code, name_en, name_ko, sort_order, use_yn | 복합키 |
| /system/master/item | item_master | item_cd, item_name_en, item_type, uom, safety_stock, use_yn | |
| /system/master/process | process_master | process_cd, process_name_en, work_center_cd, sequence, use_yn | |
| /system/master/equipment | equipment_master | equipment_cd, equipment_name_en, process_cd, use_yn | |
| /system/master/warehouse | warehouse_master | warehouse_cd, warehouse_name_en, warehouse_type, use_yn | |
| /system/master/partner | partner_master | partner_cd, partner_name_en, partner_type, country_code, use_yn | |
| /system/master/quality | quality_spec_master | spec_cd, spec_name_en, item_cd, uom, usl, lsl, use_yn | |
| /planning/schedule | production_order | order_no, item_cd, plan_qty, plan_start_dt, plan_end_dt, so_no, status | |
| /production/order | production_order | (동일) | |
| /production/result | production_result | order_no, lot_no, item_cd, result_qty, result_dt, status | |
| /export/shipment | shipment | so_no, shipment_dt, customer_cd, lot_no, item_cd, qty, status | 출하 실적, 거래처/품목/상태 셀렉트 |
| /export/dispatch/master | vehicle_master | vehicle_cd, vehicle_no, vehicle_type, tonnage, carrier_name, use_yn | 차량/운송수단 마스터 |
| /export/dispatch/plan | dispatch_order | dispatch_no, so_no, vehicle_cd, plan_dt, from_location, to_location, status | 차량·상태 셀렉트 |
| /export/dispatch/execution | (커스텀 뷰) | 배차 목록, 출발/도착 일시, 확정·출발·도착·완료 버튼 | 배차 실행·실적 |
| /export/dispatch/history | (커스텀 뷰) | 필터(기간·차량·SO), 배차 이력 테이블, CSV 다운로드 | 배차 이력·리포트 |
| /export/document | (커스텀 뷰) | SO/출하 선택, Invoice·Packing List·B/L 요약, 출력 안내 | 수출서류 |
| /export/logistics | shipment | so_no, shipment_dt, customer_cd, lot_no, item_cd, qty, status | 물류이력, 거래처/품목/상태 셀렉트 |
| /material/warehouse | warehouse_transaction | transaction_no, transaction_type, warehouse_cd, item_cd, qty, transaction_dt | |
| /quality/inspection | inspection_result | 검사유형, lot_no, item_cd, spec_cd, result_val, pass_yn, result_dt | 검사유형/합격 코드 셀렉트 |
| /quality/defect | defect_record | lot_no, item_cd, defect_type, defect_qty, disposition, record_dt, process_cd | 불량유형/처리 코드 셀렉트 |
| /quality/car | corrective_action | car_no, lot_no, item_cd, issue_dt, status, close_dt | 상태 코드 셀렉트 |
| /quality/spc | (커스텀 뷰) | 필터(품목/규격/기간), 건수/합격률/평균/σ/Cpk, 테이블, 트렌드 바 | SPC/분석 |
| /equipment/master | equipment_master | 설비코드, 설비명, 공정, 설비유형, 상태, 점검주기, 사용 | 설비유형/상태 코드 셀렉트 |
| /equipment/maintenance | equipment_maintenance | 설비코드, 보전유형, 계획일, 완료일, 결과 | 보전유형/결과 코드, 설비 셀렉트 |
| /equipment/oee | (커스텀 뷰) | 설비수·실적건수·총실적·가동률·성능률·양품률·OEE 카드, 설비별 OEE 테이블 | OEE/가동률 |
| /material/warehouse/register | warehouse_master | 창고코드, 창고명, 창고유형, 사이트, 사용 | 창고유형 코드 셀렉트 |
| /material/warehouse | warehouse_transaction | 전표번호, 구분, 창고, 품목, LOT, 수량, 일시 | 구분(입고/출고)·창고·품목 셀렉트 |
| /material/stock | (커스텀 뷰) | 필터(창고/품목), 재고 테이블(품목명·안전재고·알람), 조정 등록 | 실사/조정 |
| /material/bom | bom_master | 부모품목, 자식품목, 소요량, 단위, 순서, 사용 | 부모/자식 품목 셀렉트 |
| /process/master | process_master | 공정코드, 공정명, 작업장, 순서, 표준시간(hr/MT), 사용 | 공정 등록·순서/연결 |
| /process/spec | process_spec | 공정코드, 규격코드, 목표값, 상한, 하한, 사용 | 공정·규격 셀렉트, 작업표준·검사기준 연결 |
| /planning/schedule | production_order | 작업지시번호, 품목, 계획수량, 계획시작/종료, SO, 상태 | 품목·상태 셀렉트, SO 연동 |
| /planning/urgent-so | (커스텀 뷰) | SO 목록, [계획 반영] 버튼 | 긴급 SO → 생산계획 생성/갱신 |
| /planning/automation | (커스텀 뷰) | [자동 편성 실행], 미편성 SO → production_order 일괄 생성 | 생산계획 자동화 |
| /planning/simulation | (커스텀 뷰) | 영업오더·생산계획 요약 카드, 계획 테이블 | 시뮬레이션(추후 What-If 확장) |
| /planning/mrp | (커스텀 뷰) | [소요 산출], 자재별 소요량·재고·부족량·발주제안 테이블 | BOM 폭발·MRP |
| /traceability/lot | (커스텀 뷰) | LOT 번호 조회, SO 연계·생산/검사/불량/CAR/입출고/출하 통합 표시 | Lot 추적 |
| /traceability/report | (커스텀 뷰) | 필터(기간·LOT·SO·품목), 통합 이력 테이블, CSV 다운로드 | 이력리포트 |
| /report/kpi | (커스텀 뷰) | 기간·집계단위, 생산/품질/설비/출하 KPI 카드, CSV 다운로드 | KPI 리포트 |
| /report/custom | (커스텀 뷰) | 유형(생산실적·품질·출하·입출고·SO별실적·보전·이력통합), 필터/기간, 결과 테이블, CSV | 사용자리포트 |

## 대시보드
- 고정: "ERP SO 대비 생산·출하 현황", 요약 카드(생산오더 건수, 출하 건수 등) — DB 집계 표시

## 기능 없는 메뉴
- 하위만 있는 메뉴(예: 배차관리) 또는 엔티티 미매핑 메뉴: 기존처럼 기능 목록만 표시
