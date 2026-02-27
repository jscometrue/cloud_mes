# 공정관리 데이터 설계

## 테이블(스토어) 정의

### process_master (공정/작업장마스터)
| 컬럼 | 타입 | 설명 |
|------|------|------|
| process_cd | VARCHAR(32) PK | 공정코드 |
| process_name_en | VARCHAR(100) | 공정명(영) |
| work_center_cd | VARCHAR(32) | 작업장코드 |
| sequence | INT | 순서(라우팅) |
| std_hrs_per_MT | NUMERIC(10,4) | 표준시간(hr/MT) |
| use_yn | CHAR(1) | Y/N |

### process_spec (공정스펙)
| 컬럼 | 타입 | 설명 |
|------|------|------|
| id | INTEGER PK AI | |
| process_cd | VARCHAR(32) | 공정코드 → process_master |
| spec_cd | VARCHAR(32) | 규격코드 → quality_spec_master |
| target_val | NUMERIC(18,6) | 목표값 |
| usl | NUMERIC(18,6) | 상한 |
| lsl | NUMERIC(18,6) | 하한 |
| use_yn | CHAR(1) | Y/N |

## 연계
- process_spec.process_cd → process_master.process_cd
- process_spec.spec_cd → quality_spec_master.spec_cd
- equipment_master.process_cd, production_result.process_cd, defect_record.process_cd → process_master
