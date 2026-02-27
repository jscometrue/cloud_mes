# 계획/스케줄 프로세스 설계

## 1. 개요
- **목적:** ERP 영업오더(SO) 수신·반영, SO 기준 생산계획 수립·편성, 자동화·시뮬레이션·MRP
- **범위:** 생산계획, 긴급SO반영, 생산계획 자동화, 시뮬레이션, 소요계획(MRP)

## 2. 생산계획 프로세스

```
[ERP SO 수신/반영] → [SO별 계획 등록] → [일정 편성·부하 조회] → [계획 확정 → 작업지시]
```

### 2.1 흐름
1. **SO 연동:** 영업오더(so_no, so_line)별 품목·수량·납기(due_date) 반영
2. **계획 등록:** 작업지시번호·품목·계획수량·계획시작/종료일·SO번호·SO라인·상태(DRAFT/RELEASED/COMPLETED)
3. **일정 편성:** plan_start_dt, plan_end_dt로 일정 배치, 공정별 표준시간으로 부하 산출
4. **계획→작업지시:** 상태를 RELEASED로 변경 시 생산관리 작업지시에서 사용

### 2.2 데이터
- **sales_order:** so_no, so_line, item_cd, order_qty, due_date, customer_cd, status
- **production_order:** order_no, order_line, item_cd, plan_qty, plan_start_dt, plan_end_dt, so_no, so_line, status(DRAFT/RELEASED/COMPLETED)

## 3. 긴급 영업오더 반영 프로세스

```
[긴급 SO 변경 수신] → [변경 유형(수량·납기·추가·취소) 반영] → [생산계획 재편성] → [작업지시 반영]
```

### 3.1 흐름
1. SO 목록에서 긴급 반영 대상 선택(또는 수동 입력)
2. 수량·납기·품목 변경 또는 추가/취소 반영
3. 해당 SO에 연결된 production_order 갱신 또는 신규 생성
4. 진행 중 작업지시 영향 알람(표시)

### 3.2 데이터
- sales_order 수정 후, 연관 production_order 갱신 또는 생성

## 4. 생산계획 자동화 프로세스

```
[SO·재고·실적 데이터 조회] → [우선순위 규칙(납기·SO순) 적용] → [자동 편성] → [결과 검토·확정]
```

### 4.1 흐름
1. CONFIRMED 상태 SO 목록 수집
2. 미편성 SO(production_order 없는 SO 라인)에 대해 작업지시번호·계획수량·계획일 자동 생성
3. 납기·SO순 정렬, 표준시간 기반 plan_start/end 간격 부여
4. 자동 편성 결과를 production_order에 저장(또는 임시 후 확정)

### 4.2 데이터
- production_order 일괄 생성(so_no, so_line, item_cd, plan_qty, plan_start_dt, plan_end_dt, status=DRAFT)

## 5. 생산계획 시뮬레이션 프로세스

```
[기존 계획·실적 로드] → [What-If 가정 입력] → [시뮬레이션 실행] → [시나리오 비교·반영]
```

### 5.1 흐름
1. 현재 production_order, sales_order, production_result 조회
2. 가정 변경(수요 증감·공정/설비 가용일 등) 입력
3. 가상 부하·납기 준수율·병목 구간 계산(간이)
4. 선택 시나리오를 실제 계획으로 반영(production_order 업데이트)

### 5.2 데이터
- 읽기: production_order, sales_order, production_result; 쓰기(선택): production_order

## 6. 소요계획(MRP) 프로세스

```
[SO·생산계획 수량] → [BOM 폭발] → [자재 소요량 산출] → [재고 반영·발주 제안]
```

### 6.1 흐름
1. production_order(또는 sales_order)의 품목·계획수량 수집
2. BOM으로 부모→자식 소요량(qty_per) 폭발
3. 자재별 소요 총량 - 현재 재고 = 부족량(발주 제안)
4. 재고·안전재고와 비교해 알람

### 6.2 데이터
- bom_master, production_order, warehouse_transaction(재고 집계), item_master.safety_stock
