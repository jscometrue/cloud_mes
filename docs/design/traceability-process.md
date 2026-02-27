# 추적/이력 프로세스 설계

## 1. 개요
- **목적:** ERP SO별 Lot·이력 추적, Lot/시리얼 기반 전 구간 이력, 원료→완제품 양방향 추적, 이력 리포트·엑셀 출력
- **범위:** Lot 추적, 이력리포트

## 2. Lot 추적 프로세스

```
[LOT 번호 입력] → [생산·검사·불량·입출고·출하 통합 조회] → [SO 연계 표시]
```

### 2.1 흐름
1. **Lot 조회:** LOT 번호로 production_result, inspection_result, defect_record, corrective_action, warehouse_transaction, shipment 조회
2. **상위/하위 Lot:** 동일 작업지시(order_no) 내 다른 Lot, 또는 BOM·자재 투입 관계(추후 확장)
3. **공정 이력:** 생산실적의 process_cd·equipment_cd·실적일시 순
4. **자재 이력:** 입출고 전표(창고·수량·일시)
5. **SO 연계:** 생산실적 order_no → production_order → so_no, so_line 표시

### 2.2 데이터 소스
- production_result (order_no, lot_no, item_cd, result_qty, result_dt, process_cd, equipment_cd)
- production_order (order_no, so_no, so_line) → SO 연계
- inspection_result, defect_record, corrective_action, warehouse_transaction, shipment
- item_master (품목명 표시)

## 3. 이력리포트 프로세스

```
[필터: 기간·LOT·SO·품목] → [통합 이력 조회] → [테이블·CSV 다운로드]
```

### 3.1 흐름
1. **조건 입력:** 시작일·종료일, LOT(선택), 영업오더(선택), 품목(선택)
2. **통합 이력:** 생산실적·검사·불량·시정조치·입출고·출하를 유형·일시 기준으로 한 테이블에 표시
3. **출력:** 동일 데이터 CSV 다운로드(엑셀 호환)

### 3.2 데이터
- 동일 스토어 조회 후 필터·정렬·통합 컬럼(유형, 일시, lot_no, item_cd, 상세, 참조)으로 정규화
