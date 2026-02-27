# 품질관리 프로세스 설계

## 1. 개요
- **목적:** ERP SO/Lot 연계 검사·불량·시정조치·SPC로 품질 이력 관리 및 수율/불량률 관리
- **범위:** 입고검사·공정검사·최종검사, 불량 등록/통계, CAR, SPC(관리도/Cpk)

## 2. 검사관리 프로세스

```
[입고검사] → [공정검사] → [최종검사] → (합격 시 출하 가능)
     │             │             │
     └─ Lot/자재   └─ 공정/Lot   └─ Lot/규격
     검사유형: INCOMING / INPROCESS / FINAL
```

### 2.1 흐름
1. **검사 등록:** Lot번호·품목·검사유형·규격(spec_cd)·측정값·합격여부·검사일시·검사자
2. **규격 기준:** quality_spec_master의 usl/lsl과 비교해 합격(Y)/불격(N) 판정 (자동 또는 수동)
3. **조회:** 검사유형·품목·LOT·기간별 필터

### 2.2 데이터
- **inspection_result:** lot_no, item_cd, **inspection_type**(INCOMING/INPROCESS/FINAL), spec_cd, result_val, uom, result_dt, pass_yn, inspector_id

## 3. 불량관리 프로세스

```
[불량 발생] → [불량 등록] → [유형/수량 입력] → [처리: 재작업/폐기/특채]
                                    │
                                    └─ 불량 통계 (유형별/공정별/기간별)
```

### 3.1 흐름
1. **불량 등록:** Lot·품목·불량유형(defect_type, 코드)·불량수량·공정·등록일·비고
2. **처리(disposition):** REWORK(재작업), SCRAP(폐기), USE_AS_IS(특채) 등
3. **불량 통계:** 유형별/공정별 합계 → 품질 KPI/리포트

### 3.2 데이터
- **defect_record:** lot_no, item_cd, defect_type, defect_qty, record_dt, process_cd, **disposition**(REWORK/SCRAP/USE_AS_IS), remark
- **불량유형:** common_code (code_group = DEFECT_TYPE)

## 4. 시정조치(CAR) 프로세스

```
[이슈 발생] → [CAR 등록] → [원인분석] → [조치 수행] → [종료 확인]
     OPEN         OPEN      PROGRESS      PROGRESS      CLOSED
```

### 4.1 흐름
1. **등록:** CAR번호·Lot·품목·발생일·내용(description)
2. **원인/조치:** root_cause, action 입력
3. **상태:** OPEN → PROGRESS → CLOSED, 종료일(close_dt) 기록

### 4.2 데이터
- **corrective_action:** car_no, lot_no, item_cd, issue_dt, description, root_cause, action, status(OPEN/PROGRESS/CLOSED), **close_dt**

## 5. SPC/분석 프로세스

```
[검사 데이터] → [규격(spec) 조인] → [필터: 품목/규격/기간] → [관리도·Cpk·트렌드]
```

### 5.1 흐름
1. **데이터 소스:** inspection_result + quality_spec_master(usl, lsl, target_val)
2. **관리도:** X-bar 또는 개별값 시계열, UCL/LCL/목표선
3. **Cpk:** (USL-LSL)/(6σ) 기반 공정능력지수 표시
4. **트렌드:** 기간별 측정값 추이

### 5.2 화면
- 필터: 품목코드, 규격코드(spec_cd), 기간(시작일~종료일)
- 테이블: LOT, 품목, 규격, 측정값, 상한/하한, 합격, 검사일시
- 차트 영역: 측정값 시계열 + USL/LSL 라인
