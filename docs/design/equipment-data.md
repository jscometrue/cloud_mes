# 설비관리 데이터 설계

## 테이블(스토어) 정의

### equipment_master (설비마스터) — 보강
| 컬럼 | 타입 | 설명 |
|------|------|------|
| equipment_cd | VARCHAR(32) PK | 설비코드 |
| equipment_name_en | VARCHAR(100) | 설비명(영) |
| process_cd | VARCHAR(32) | 공정코드 → process_master |
| equipment_type | VARCHAR(32) | 설비유형 → common_code EQUIPMENT_TYPE |
| location_cd | VARCHAR(32) | 위치 |
| status | VARCHAR(16) | RUN/IDLE/STOP/MAINT → common_code EQUIPMENT_STATUS |
| inspection_cycle_days | INT | 점검 주기(일) |
| maintenance_responsible | VARCHAR(32) | 보전 담당자 |
| use_yn | CHAR(1) | 사용 Y/N |

### equipment_maintenance (보전이력)
| 컬럼 | 타입 | 설명 |
|------|------|------|
| id | INTEGER PK AI | |
| equipment_cd | VARCHAR(32) | 설비코드 → equipment_master |
| maintenance_type | VARCHAR(16) | PREVENTIVE/CORRECTIVE/PARTS → common_code MAINTENANCE_TYPE |
| plan_dt | TEXT | 계획일 |
| done_dt | TEXT | 완료일 |
| result | VARCHAR(16) | OK/NG/REPLACED → common_code MAINT_RESULT |
| remark | VARCHAR(200) | 비고 |

## 공통코드(common_code)

| code_group | code | 용도 |
|------------|------|------|
| EQUIPMENT_TYPE | COLUMN | 컬럼 |
| EQUIPMENT_TYPE | PUMP | 펌프 |
| EQUIPMENT_TYPE | REACTOR | 반응기 |
| EQUIPMENT_TYPE | HEATER | 히터 |
| EQUIPMENT_TYPE | OTHER | 기타 |
| EQUIPMENT_STATUS | RUN | 가동 |
| EQUIPMENT_STATUS | IDLE | 유휴 |
| EQUIPMENT_STATUS | STOP | 정지 |
| EQUIPMENT_STATUS | MAINT | 보전중 |
| MAINTENANCE_TYPE | PREVENTIVE | 예방보전 |
| MAINTENANCE_TYPE | CORRECTIVE | 수리 |
| MAINTENANCE_TYPE | PARTS | 부품교체 |
| MAINT_RESULT | OK | 정상 |
| MAINT_RESULT | NG | 이상 |
| MAINT_RESULT | REPLACED | 교체완료 |

## 연계
- equipment_master.process_cd → process_master.process_cd
- equipment_maintenance.equipment_cd → equipment_master.equipment_cd
- production_result.equipment_cd → OEE 집계 시 설비별 실적
