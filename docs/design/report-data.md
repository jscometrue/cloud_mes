# 리포트/분석 데이터 설계

## 1. 집계 데이터 (저장 테이블 없음)
- KPI 및 사용자리포트는 **기존 스토어 실시간 조회·집계**
- 사용 테이블: sales_order, production_order, production_result, inspection_result, defect_record, corrective_action, equipment_maintenance, warehouse_transaction, shipment, dispatch_order

## 2. 기간 필터 공통 규칙
- **일:** result_dt / transaction_dt / shipment_dt / plan_dt 등 해당 일자 필드의 날짜(YYYY-MM-DD)가 기간 내
- **주:** 해당 일자가 속한 주(연도+주차)로 그룹핑
- **월:** 해당 일자가 속한 연월(YYYY-MM)로 그룹핑

## 3. KPI 지표 정의

| 구분 | 지표 | 산출 방법 |
|------|------|-----------|
| 생산 | 영업오더 건수 | sales_order 건수 (기간: due_date 또는 so_no 기준) |
| 생산 | 생산오더 건수 | production_order 건수 (기간: plan_start_dt) |
| 생산 | 생산실적 건수/총수량 | production_result 건수, result_qty 합 |
| 생산 | 완료율 | production_order 중 status=COMPLETED 비율 |
| 품질 | 검사 건수/합격률 | inspection_result 건수, pass_yn='Y' 비율 |
| 품질 | 불량 건수/수량 | defect_record 건수, defect_qty 합 |
| 품질 | CAR 미종료 | corrective_action 중 status != 'CLOSED' |
| 설비 | 보전 건수 | equipment_maintenance 건수 (plan_dt/done_dt 기간) |
| 출하 | 출하 건수/수량 | shipment 건수, qty 합 |
| 출하 | 배차 완료 | dispatch_order 중 status='COMPLETED' |

## 4. 사용자리포트 유형별 컬럼

| 유형 | 주요 컬럼 |
|------|-----------|
| 생산실적요약 | 일자(그룹), 품목, 공정, LOT, 실적수량, 작업지시번호 |
| 품질검사요약 | 일자, LOT, 품목, 검사유형, 규격, 측정값, 합격여부, 검사일시 |
| 출하요약 | 출하일, SO, 거래처, LOT, 품목, 수량, 상태 |
| 입출고요약 | 일시, 전표번호, 구분, 창고, 품목, LOT, 수량, 참조 |
| SO별실적 | SO번호, 라인, 품목, 주문수량, 실적수량, 출하수량, 달성률 |
| 설비보전이력 | 설비, 보전유형, 계획일, 완료일, 결과, 비고 |
| 이력통합 | 유형, 일시, LOT, 품목, 상세, 참조 |

## 5. 확장용 테이블 (추후)

### report_definition (사용자 저장 리포트)
| 컬럼 | 타입 | 설명 |
|------|------|------|
| id | INTEGER PK AI | |
| report_name | VARCHAR(100) | 저장명 |
| report_type | VARCHAR(32) | 생산실적요약 등 |
| filter_json | TEXT | 필터 조건 JSON |
| created_at | TEXT | |
| user_id | VARCHAR(32) | |

### kpi_snapshot (일/주/월 KPI 스냅샷, 추후)
| 컬럼 | 타입 | 설명 |
|------|------|------|
| id | INTEGER PK AI | |
| snapshot_type | VARCHAR(8) | DAY, WEEK, MONTH |
| period_key | VARCHAR(16) | 2024-03-06, 2024-W10, 2024-03 |
| kpi_json | TEXT | 지표값 JSON |
| created_at | TEXT | |
