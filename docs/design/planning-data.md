# 계획/스케줄 데이터 설계

## 테이블(스토어) 정의

### sales_order (영업오더)
| 컬럼 | 타입 | 설명 |
|------|------|------|
| id | INTEGER PK AI | |
| so_no | VARCHAR(32) | 영업오더번호 |
| so_line | INT | 라인 |
| item_cd | VARCHAR(32) | 품목 → item_master |
| order_qty | NUMERIC(18,4) | 수량 |
| uom | VARCHAR(16) | 단위 |
| due_date | DATE | 납기일 |
| customer_cd | VARCHAR(32) | 거래처 |
| status | VARCHAR(16) | DRAFT, CONFIRMED, CLOSED |
| remark | VARCHAR(200) | 비고 |

### production_order (생산계획/작업지시)
| 컬럼 | 타입 | 설명 |
|------|------|------|
| id | INTEGER PK AI | |
| order_no | VARCHAR(32) | 작업지시번호 |
| order_line | INT | 라인 |
| item_cd | VARCHAR(32) | 품목 → item_master |
| plan_qty | NUMERIC(18,4) | 계획수량 |
| uom | VARCHAR(16) | 단위 |
| plan_start_dt | TEXT | 계획시작일 |
| plan_end_dt | TEXT | 계획종료일 |
| so_no | VARCHAR(32) | 영업오더번호 |
| so_line | INT | SO라인 |
| status | VARCHAR(16) | DRAFT, RELEASED, COMPLETED (common_code PO_STATUS) |

## 공통코드
- **PO_STATUS:** DRAFT(편성), RELEASED(확정/지시), COMPLETED(완료)

## 연계
- production_order.so_no, so_line → sales_order
- production_order.item_cd → item_master
- production_order → production_result (order_no)
- MRP: production_order + bom_master → 자재 소요; warehouse_transaction → 재고
