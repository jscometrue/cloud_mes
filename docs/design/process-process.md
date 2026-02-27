# 공정관리 프로세스 설계

## 1. 개요
- **목적:** 공정·작업장 마스터, 공정별 스펙·작업표준, 검사기준 연결, 라우팅(순서) 관리
- **범위:** 공정마스터(등록·순서·연결), 공정스펙(스펙 등록·작업표준·검사기준 연결)

## 2. 공정마스터 프로세스

```
[공정 등록] → [작업장·순서·표준시간] → [설비·품질·생산과 연결]
```

### 2.1 흐름
1. **등록:** 공정코드·공정명·작업장코드(work_center_cd)·순서(sequence)·표준시간(hr/MT)·사용여부
2. **순서/연결:** sequence로 공정 흐름(라우팅) 정의, 설비마스터의 process_cd로 설비 연결
3. **조회:** 공정별·작업장별 필터, 생산실적·품질·설비에서 공정코드 참조

### 2.2 데이터
- **process_master:** process_cd, process_name_en, work_center_cd, sequence, std_hrs_per_MT, use_yn

## 3. 공정스펙 프로세스

```
[공정 선택] → [규격(품질스펙) 연결] → [목표값·상한·하한 설정] → [작업표준·검사기준 반영]
```

### 3.1 흐름
1. **스펙 등록:** 공정코드·규격코드(spec_cd, 품질규격마스터 참조)·목표값·상한(usl)·하한(lsl)·사용여부
2. **작업표준:** 공정별 관리 항목과 허용 범위로 작업표준 문서화
3. **검사기준 연결:** 동일 규격을 검사관리(inspection_result)에서 공정검사 시 참조

### 3.2 데이터
- **process_spec:** id, process_cd → process_master, spec_cd → quality_spec_master, target_val, usl, lsl, use_yn

## 4. 연계
- production_result.process_cd, defect_record.process_cd, equipment_master.process_cd → process_master
- process_spec.spec_cd → quality_spec_master (검사기준)
- process_master.std_hrs_per_MT → 생산계획·OEE 성능률 계산
