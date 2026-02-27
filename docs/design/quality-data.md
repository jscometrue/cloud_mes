# 품질관리 데이터 설계

## 테이블(스토어) 정의

### quality_spec_master (기존)
- 품질 규격: spec_cd, spec_name_en, item_cd, uom, target_val, usl, lsl, use_yn

### inspection_result (검사결과)
| 컬럼 | 타입 | 설명 |
|------|------|------|
| id | INTEGER PK AI | |
| lot_no | VARCHAR(64) | LOT번호 |
| item_cd | VARCHAR(32) | 품목코드 |
| inspection_type | VARCHAR(16) | INCOMING(입고)/INPROCESS(공정)/FINAL(최종) |
| spec_cd | VARCHAR(32) | 규격코드 → quality_spec_master |
| result_val | NUMERIC(18,6) | 측정값 |
| uom | VARCHAR(16) | 단위 |
| result_dt | TEXT | 검사일시 |
| pass_yn | CHAR(1) | Y/N |
| inspector_id | VARCHAR(32) | 검사자 |

### defect_record (불량이력)
| 컬럼 | 타입 | 설명 |
|------|------|------|
| id | INTEGER PK AI | |
| lot_no | VARCHAR(64) | LOT번호 |
| item_cd | VARCHAR(32) | 품목코드 |
| defect_type | VARCHAR(32) | 불량유형 → common_code DEFECT_TYPE |
| defect_qty | NUMERIC(18,4) | 불량수량 |
| record_dt | TEXT | 등록일 |
| process_cd | VARCHAR(32) | 공정코드 |
| disposition | VARCHAR(16) | REWORK/SCRAP/USE_AS_IS |
| remark | VARCHAR(200) | 비고 |

### corrective_action (시정조치)
| 컬럼 | 타입 | 설명 |
|------|------|------|
| id | INTEGER PK AI | |
| car_no | VARCHAR(32) | CAR번호 |
| lot_no | VARCHAR(64) | LOT번호 |
| item_cd | VARCHAR(32) | 품목코드 |
| issue_dt | TEXT | 발생일 |
| description | TEXT | 내용 |
| root_cause | TEXT | 원인 |
| action | TEXT | 조치 |
| status | VARCHAR(16) | OPEN/PROGRESS/CLOSED |
| close_dt | TEXT | 종료일 |

## 공통코드(common_code) 품질 관련

| code_group | code | 용도 |
|------------|------|------|
| INSPECTION_TYPE | INCOMING | 입고검사 |
| INSPECTION_TYPE | INPROCESS | 공정검사 |
| INSPECTION_TYPE | FINAL | 최종검사 |
| DEFECT_TYPE | Sulfur | 황 함량 불량 |
| DEFECT_TYPE | Color | 색도 불량 |
| DEFECT_TYPE | Density | 밀도 이탈 |
| DEFECT_TYPE | Other | 기타 |
| DISPOSITION | REWORK | 재작업 |
| DISPOSITION | SCRAP | 폐기 |
| DISPOSITION | USE_AS_IS | 특채 |
| CAR_STATUS | OPEN | 미조치 |
| CAR_STATUS | PROGRESS | 조치중 |
| CAR_STATUS | CLOSED | 종료 |

## 연계
- inspection_result.spec_cd → quality_spec_master.spec_cd (usl/lsl로 합격 판정)
- inspection_result.item_cd → item_master.item_cd
- defect_record.defect_type → common_code(DEFECT_TYPE)
- defect_record.process_cd → process_master.process_cd
- corrective_action.status → common_code(CAR_STATUS) 참고
