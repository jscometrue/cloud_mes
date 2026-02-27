# 추적/이력 화면 설계

## 1. Lot 추적 (/traceability/lot)

### 1.1 구성
- **검색:** LOT 번호 입력, [조회] 버튼 (Enter 키 지원)
- **결과 영역:**
  - **SO 연계:** 해당 Lot의 작업지시 → 영업오더(so_no, so_line) 표시(카드 또는 상단 요약)
  - **생산실적:** 작업지시, 품목(코드+품목명), 실적수량, 실적일시, 공정, 설비
  - **검사이력:** 규격, 측정값, 합격, 검사일시
  - **불량이력:** 불량유형, 불량수량, 등록일, 공정, 처리
  - **시정조치:** CAR번호, 발생일, 내용 요약, 상태
  - **입출고:** 전표, 구분, 창고, 수량, 일시
  - **출하:** 영업오더, 출하일, 수량, 상태

### 1.2 데이터
- 기존 테이블만 사용, SO·품목명은 production_order·item_master 조인

---

## 2. 이력리포트 (/traceability/report)

### 2.1 구성
- **필터:** 시작일, 종료일, LOT 번호(선택), 영업오더(선택), 품목코드(선택), [조회]
- **통합 이력 테이블:** 유형(생산/검사/불량/CAR/입출고/출하), 일시, LOT, 품목, 상세(요약), 참조번호
- **[CSV 다운로드]:** 현재 조회 결과를 CSV로 저장(엑셀 호환)

### 2.2 컬럼
| 유형 | 일시 | LOT | 품목 | 상세 | 참조 |
|------|------|-----|------|------|------|
| 생산실적 | result_dt | lot_no | item_cd | order_no, result_qty, process_cd | order_no |
| 검사 | result_dt | lot_no | item_cd | spec_cd, result_val, pass_yn | - |
| 불량 | record_dt | lot_no | item_cd | defect_type, defect_qty | - |
| CAR | issue_dt | lot_no | item_cd | car_no, status | car_no |
| 입출고 | transaction_dt | lot_no | item_cd | transaction_type, qty, warehouse_cd | transaction_no |
| 출하 | shipment_dt | lot_no | - | so_no, qty, status | so_no |
