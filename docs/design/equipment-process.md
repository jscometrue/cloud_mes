# 설비관리 프로세스 설계

## 1. 개요
- **목적:** 설비 마스터·가동 현황, 점검/보전 일정·이력, OEE(가동률·성능률·양품률) 관리
- **범위:** 설비마스터, 보전관리(점검계획·보전이력·예방보전), OEE/가동률 대시보드

## 2. 설비마스터 프로세스

```
[설비 등록] → [공정 연결·유형·위치] → [점검주기·보전담당 설정] → [설비 상태 관리]
```

### 2.1 흐름
1. **등록:** 설비코드·설비명·공정코드·설비유형·위치·사용여부
2. **보전 정보:** 점검 주기(일), 보전 담당자, 설비 상태(RUN/IDLE/STOP/MAINT)
3. **조회:** 공정별·유형별·상태별 필터

### 2.2 데이터
- **equipment_master:** equipment_cd, equipment_name_en, process_cd, equipment_type, location_cd, **status**(RUN/IDLE/STOP/MAINT), **inspection_cycle_days**, **maintenance_responsible**, use_yn

## 3. 보전관리 프로세스

```
[점검 계획 등록] → [보전 수행] → [완료일·결과 등록] → [이력 조회]
     │                  │
     └─ 예방보전(PREVENTIVE) / 수리(CORRECTIVE) / 부품교체(PARTS)
```

### 3.1 흐름
1. **계획 등록:** 설비코드·보전유형(PREVENTIVE/CORRECTIVE/PARTS)·계획일·비고
2. **완료 등록:** 완료일·결과(OK/NG/REPLACED 등)·비고
3. **이력 조회:** 설비별·유형별·기간별

### 3.2 데이터
- **equipment_maintenance:** id, equipment_cd, maintenance_type(PREVENTIVE/CORRECTIVE/PARTS), plan_dt, done_dt, result, remark

## 4. OEE/가동률 프로세스

```
[생산실적·설비마스터] → [설비별 집계] → [가동률·성능률·양품률] → [OEE = 가동률×성능률×양품률]
```

### 4.1 지표 정의(간이)
- **가동률(Availability):** (가동시간/계획시간) — 실적이 있는 설비를 가동으로 간주, 실적건수/계획건수 비율 또는 100% 근사
- **성능률(Performance):** (실제산출/표준산출) — 총실적수량 / (표준시간×가동시간) 또는 실적수량 비교
- **양품률(Quality):** (양품수량/전체수량) — 검사 합격 비율 또는 100% 근사
- **OEE:** 가동률 × 성능률 × 양품률

### 4.2 데이터 소스
- production_result(설비별 실적건수·총실적수량), equipment_master(설비목록), process_master(std_hrs_per_MT), inspection_result(양품률 산출용)
