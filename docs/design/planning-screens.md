# 계획/스케줄 화면 설계

## 1. 생산계획 (/planning/schedule)

### 1.1 리스트
| 컬럼 | 설명 |
|------|------|
| 작업지시번호 | order_no |
| 품목코드 / 품목명 | item_cd (품목마스터 연동 표시) |
| 계획수량 | plan_qty |
| 계획시작일 | plan_start_dt |
| 계획종료일 | plan_end_dt |
| 영업오더 | so_no, so_line |
| 상태 | DRAFT/RELEASED/COMPLETED (코드명) |

### 1.2 폼(등록/수정)
- **작업지시번호:** 텍스트 (필수)
- **품목코드:** 셀렉트 (item_master)
- **계획수량, 단위:** 숫자, 텍스트
- **계획시작일/종료일:** 텍스트(date)
- **영업오더번호, SO라인:** 텍스트, 숫자 (또는 SO 셀렉트 1개로 연동)
- **상태:** 셀렉트 (PO_STATUS)

### 1.3 SO 연동
- "SO에서 가져오기" 시 SO 목록에서 선택 후 품목·수량·납기 자동 입력(선택 기능)

---

## 2. 긴급 영업오더 반영 (/planning/urgent-so)

### 2.1 구성
- **SO 목록 테이블:** so_no, so_line, item_cd, order_qty, due_date, status
- **선택 행에 대해:** [계획 반영] 버튼 → 해당 SO로 생산계획(production_order) 생성/갱신
- **변경 반영 폼(선택):** 수량·납기 수정 후 저장 → SO 업데이트 후 계획 재반영

---

## 3. 생산계획 자동화 (/planning/automation)

### 3.1 구성
- **미편성 SO 표시:** CONFIRMED SO 중 production_order에 없는 so_no+so_line 목록
- **[자동 편성] 버튼:** 위 SO에 대해 production_order 일괄 생성(작업지시번호·계획일 자동)
- **결과 테이블:** 생성된 계획 목록, [확정] 시 status=RELEASED

---

## 4. 생산계획 시뮬레이션 (/planning/simulation)

### 4.1 구성
- **현재 계획 요약:** production_order 건수, 기간, SO 연계 수
- **가정 입력:** 계획일 이동(일수), 수량 가중치 등(간이)
- **[시뮬레이션 실행]:** 가상 결과 테이블(변경 후 일정/부하)
- **[실제 반영]:** 선택 시 production_order 일괄 수정

---

## 5. 소요계획 (/planning/mrp)

### 5.1 구성
- **기준 선택:** 기간 또는 "전체 미완료 계획"
- **[소요 산출] 버튼:** production_order 품목×수량으로 BOM 폭발, 자재별 소요 합계
- **테이블:** 자재(품목), 소요량, 현재재고, 부족량, 안전재고, 발주제안
- **재고 연동:** warehouse_transaction 집계로 현재재고 표시
