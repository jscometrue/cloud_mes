# E2E 테스트 매뉴얼 (사용자 교육·기능 검증용)

전체 메뉴를 단계별로 실행해 보며 사용법을 익히고, 테스트 후 **테스트 데이터만** 삭제할 수 있는 절차를 안내합니다.

---

## 1. 테스트 데이터 준비 및 정리

### 1.1 테스트 데이터 불러오기

1. **시스템관리(공통기능)** → **테스트 데이터 삭제** 메뉴로 이동합니다.
2. **테스트 데이터 불러오기** 버튼을 클릭합니다.
3. 화면 하단에 "테스트 데이터 불러오기 완료: N건 적용" 메시지가 나오면 성공입니다.

- 적용되는 데이터: 품목(TEST-FG-01, TEST-RAW-01), 작업장(TEST-WC-01), 공정(TEST-PROC-01), 설비(TEST-EQ-01), 창고/로케이션(TEST-WH-01, TEST-LOC-01), 거래처(TEST-CUST-01), 품질규격(TEST-SPEC-01), 영업오더(TEST-SO-01), 작업지시(TEST-WO-01), 생산실적·입출고·검사·불량·CAR·보전·BOM·적치전략·코드(TEST_E2E) 등.

### 1.2 테스트 완료 후 테스트 데이터만 삭제

1. **시스템관리** → **테스트 데이터 삭제** 메뉴로 이동합니다.
2. **테스트 데이터 삭제** 버튼을 클릭합니다.
3. 확인 대화상자에서 **확인**을 누릅니다.
4. "테스트 데이터 삭제 완료: N건 삭제" 메시지로 정상 삭제 여부를 확인합니다.

- **TEST-** 접두사가 붙은 데이터 및 코드 그룹 **TEST_E2E**만 삭제됩니다. 시드/실무 데이터는 유지됩니다.

---

## 2. 메뉴별 E2E 테스트 시나리오

각 시나리오는 **테스트 데이터 불러오기**를 한 상태에서 진행합니다. 사용할 테스트 데이터 코드는 각 단계에 (괄호)로 표기합니다.

---

### 2.1 대시보드

| Step | 작업 | 확인 사항 |
|------|------|-----------|
| 1 | **대시보드** 메뉴 클릭 | 차트·요약 위젯이 표시되는지 확인 |
| 2 | 기간/필터 변경(있는 경우) | 데이터가 바뀌는지 확인 |

---

### 2.2 시스템관리 – 기준정보

| Step | 메뉴 | 작업 | 테스트 데이터 |
|------|------|------|----------------|
| 1 | 시스템관리 → MES 기준정보관리 → **품목마스터** | 목록에서 **TEST-FG-01**, **TEST-RAW-01** 조회 | item_master |
| 2 | 시스템관리 → MES 기준정보관리 → **작업장마스터** | **TEST-WC-01** 조회 | work_center_master |
| 3 | 시스템관리 → MES 기준정보관리 → **공정마스터** | **TEST-PROC-01** 조회 | process_master |
| 4 | 시스템관리 → MES 기준정보관리 → **설비마스터** | **TEST-EQ-01** 조회 | equipment_master |
| 5 | 시스템관리 → MES 기준정보관리 → **창고/로케이션마스터** | **TEST-WH-01**, **TEST-LOC-01** 조회 | warehouse_master, location_master |
| 6 | 시스템관리 → MES 기준정보관리 → **거래처마스터** | **TEST-CUST-01** 조회 | partner_master |
| 7 | 시스템관리 → MES 기준정보관리 → **품질기준마스터** | **TEST-SPEC-01** 조회 | quality_spec_master |
| 8 | 시스템관리 → **코드 표준화** | 코드 그룹 **TEST_E2E**, 코드 **TEST01** 조회 | code_standard |

---

### 2.3 생산관리

| Step | 메뉴 | 작업 | 테스트 데이터 |
|------|------|------|----------------|
| 1 | **생산관리** → **작업지시** | 목록에서 **TEST-WO-01** 조회, 필요 시 지시 추가/수정 | production_order (TEST-WO-01) |
| 2 | **생산관리** → **생산실적** | **TEST-WO-01**, Lot **TEST-LOT-01** 실적 조회 또는 신규 실적 등록 | production_result (TEST-WO-01, TEST-LOT-01) |
| 3 | **생산관리** → **생산이력** | Lot **TEST-LOT-01** 또는 작업지시 **TEST-WO-01**로 이력 조회 | production_result 기반 |

---

### 2.4 품질관리

| Step | 메뉴 | 작업 | 테스트 데이터 |
|------|------|------|----------------|
| 1 | **품질관리** → **검사관리** | Lot **TEST-LOT-01**, 품목 **TEST-FG-01**, 규격 **TEST-SPEC-01** 검사 결과 조회/등록 | inspection_result |
| 2 | **품질관리** → **불량관리** | **TEST-LOT-01** / **TEST-FG-01** 불량 조회/등록 | defect_record |
| 3 | **품질관리** → **시정조치** | CAR **TEST-CAR-01** 조회 또는 신규 CAR 등록 | corrective_action |
| 4 | **품질관리** → **COA/성적서** | 품목 **TEST-FG-01**, Lot **TEST-LOT-01**, 규격 **TEST-SPEC-01**를 선택 후 [COA 미리보기]로 COA 생성·확인, 브라우저 인쇄로 PDF 저장 | inspection_result, quality_spec_master |

---

### 2.5 설비관리

| Step | 메뉴 | 작업 | 테스트 데이터 |
|------|------|------|----------------|
| 1 | **설비관리** → **설비마스터** | **TEST-EQ-01** 조회 | equipment_master |
| 2 | **설비관리** → **보전관리** | 설비 **TEST-EQ-01** 보전 이력 조회 | equipment_maintenance |

---

### 2.6 자재/재고관리

| Step | 메뉴 | 작업 | 테스트 데이터 |
|------|------|------|----------------|
| 1 | **자재/재고관리** → **실시간 입출고** | **TEST-WH-01**, **TEST-LOC-01**, **TEST-FG-01**, **TEST-LOT-01** 입출고 조회 또는 등록. 출고(OUT) 시 LOT를 비워두면 입고일 기준 FIFO로 LOT가 자동 선택되는지 확인 | warehouse_transaction (TEST-WT-01) |
| 2 | **자재/재고관리** → **실시간 재고관리** | 창고 **TEST-WH-01**, 품목 **TEST-FG-01** 재고 조회. 동일 로직으로 집계된 재고 수량이 입출고·피킹 결과와 일치하는지 확인 | warehouse_transaction 기반 |
| 3 | **자재/재고관리** → **BOM관리** | 부모 **TEST-FG-01**, 자식 **TEST-RAW-01** BOM 조회 | bom_master |
| 4 | **자재/재고관리** → **적치전략 관리** | **TEST-STRAT-01** 조회 | putaway_strategy |
| 5 | **자재/재고관리** → **시리얼 추적** | 시리얼번호를 입력하여 warehouse_transaction.serial_no 기반 입출고 이력·현재 수량을 확인 | warehouse_transaction (serial_no 필드) |

---

### 2.7 계획/스케줄

| Step | 메뉴 | 작업 | 테스트 데이터 |
|------|------|------|----------------|
| 1 | **계획/스케줄** → **생산계획** | SO **TEST-SO-01**, 작업지시 **TEST-WO-01** 연계 계획 조회/등록 | sales_order, production_order |
| 2 | **계획/스케줄** → **소요계획(MRP)** | **TEST-FG-01** / **TEST-WO-01** 기준 소요량 조회 | BOM(TEST-FG-01, TEST-RAW-01) |
| 3 | **계획/스케줄** → **생산계획 시뮬레이션** | 테이블에서 **계획수량·시작일·종료일** 수정 후 [What-If 부하 요약]으로 용량 영향 확인. [현재 테이블 저장]으로 시나리오 저장 후 두 시나리오 [비교] | production_order (TEST-WO-01 등) |

---

### 2.8 추적이력

| Step | 메뉴 | 작업 | 테스트 데이터 |
|------|------|------|----------------|
| 1 | **추적이력** → **Lot추적** | Lot **TEST-LOT-01**, 품목 **TEST-FG-01** 조회 | production_result, inspection_result 등 |
| 2 | **추적이력** → **이력리포트** | 기간·Lot/품목 조건으로 **TEST-** 데이터 포함 리포트 조회 | - |

---

### 2.9 수출/물류

| Step | 메뉴 | 작업 | 테스트 데이터 |
|------|------|------|----------------|
| 1 | **수출/물류** → **출하관리** | SO **TEST-SO-01** 기준 출하 지시/실적 조회(화면 있는 경우) | sales_order |
| 2 | **수출/물류** → **배차관리** (하위 메뉴) | 배차 계획/실적 조회(테스트 데이터 연동 시) | - |
| 3 | **수출/물류** → **컨테이너 관리** | 컨테이너 번호를 등록·조회하고, 출하건과의 연계 사용 시 컨테이너 단위 선적 관리 흐름을 확인 | container_master |

---

### 2.10 리포트/분석

| Step | 메뉴 | 작업 | 테스트 데이터 |
|------|------|------|----------------|
| 1 | **리포트/분석** → **KPI리포트** | 기간 선택 후 KPI 조회(테스트 실적 반영 여부 확인) | production_result 등 |
| 2 | **리포트/분석** → **사용자리포트** | 사용자 정의 리포트 조회(설정된 경우) | - |

---

### 2.11 시스템관리 – 사용자·권한·업로드

| Step | 메뉴 | 작업 | 비고 |
|------|------|------|------|
| 1 | **시스템관리** → **사용자관리** | 사용자 목록 조회, 필요 시 사용자 추가/수정 | 시드 사용자(admin 등) |
| 2 | **시스템관리** → **권한관리** | 역할별 메뉴 권한 조회 | - |
| 3 | **시스템관리** → **사용자 권한 부여** | 사용자별 역할 할당 조회/편집 | - |
| 4 | **시스템관리** → **파일 데이터 일괄 업로드** | 스토어 선택·다운로드/업로드 동작 확인 | - |
| 5 | **시스템관리** → **테스트 데이터 삭제** | **테스트 데이터 삭제** 실행 후 목록에서 TEST- 데이터 사라짐 확인 | 1.2절 참고 |

---

## 3. 테스트 데이터 일람 (참조용)

| 스토어 | 테스트 식별 | 비고 |
|--------|-------------|------|
| item_master | item_cd: TEST-FG-01, TEST-RAW-01 | 완제품/원자재 |
| work_center_master | work_center_cd: TEST-WC-01 | |
| process_master | process_cd: TEST-PROC-01 | |
| equipment_master | equipment_cd: TEST-EQ-01 | |
| warehouse_master | warehouse_cd: TEST-WH-01 | |
| location_master | warehouse_cd: TEST-WH-01, location_cd: TEST-LOC-01 | |
| partner_master | partner_cd: TEST-CUST-01 | |
| quality_spec_master | spec_cd: TEST-SPEC-01 | |
| sales_order | so_no: TEST-SO-01 | |
| production_order | order_no: TEST-WO-01 | |
| production_result | order_no: TEST-WO-01, lot_no: TEST-LOT-01 | |
| warehouse_transaction | transaction_no: TEST-WT-01 | |
| inspection_result | lot_no: TEST-LOT-01 | |
| defect_record | lot_no: TEST-LOT-01 | |
| corrective_action | car_no: TEST-CAR-01 | |
| equipment_maintenance | equipment_cd: TEST-EQ-01 | |
| bom_master | parent_item_cd: TEST-FG-01, child: TEST-RAW-01 | |
| putaway_strategy | strategy_cd: TEST-STRAT-01 | |
| code_standard | code_group: TEST_E2E, code: TEST01 | |

---

## 4. 권장 진행 순서

1. **테스트 데이터 불러오기** (시스템관리 → 테스트 데이터 삭제)
2. **시스템관리** 기준정보·사용자/권한·업로드 메뉴 확인
3. **생산관리** → **품질관리** → **설비관리** → **자재/재고** → **계획** → **추적** → **수출/물류** → **리포트** 순으로 메뉴별 시나리오 진행
4. **테스트 데이터 삭제** (시스템관리 → 테스트 데이터 삭제) 로 E2E 데이터만 정리

이 순서로 진행하면 전체 기능을 E2E로 한 번씩 점검하면서 사용자 교육 및 기능 검증을 할 수 있습니다.
