# 추적/이력 데이터 설계

## 개요
- 별도 추적 전용 테이블 없음. 기존 트랜잭션 스토어를 조회·조인하여 Lot/이력 뷰 제공.

## 사용 스토어

| 스토어 | 용도 |
|--------|------|
| production_result | Lot별 생산실적(작업지시, 품목, 수량, 일시, 공정, 설비) |
| production_order | order_no → so_no, so_line (SO 연계) |
| inspection_result | Lot별 검사이력 |
| defect_record | Lot별 불량이력 |
| corrective_action | Lot별 시정조치 |
| warehouse_transaction | Lot별 입출고 |
| shipment | Lot별 출하 |
| item_master | 품목코드 → 품목명 |

## 통합 이력 뷰 (가상)
- 유형(type): PRODUCTION | INSPECTION | DEFECT | CAR | WAREHOUSE | SHIPMENT
- 일시(dt): 각 스토어의 일시 필드
- lot_no, item_cd, 상세(요약), 참조번호
- 조회 시 각 스토어 getAll 후 필터·정렬·한 테이블로 병합
