# 설비관리 화면 설계

## 공통
- 리스트 + [추가] / 행 클릭 시 폼, 행별 [삭제]

---

## 1. 설비마스터 (/equipment/master)

### 1.1 리스트
| 컬럼 | 설명 |
|------|------|
| 설비코드 | equipment_cd |
| 설비명(영) | equipment_name_en |
| 공정코드 | process_cd |
| 설비유형 | equipment_type (코드명 표시) |
| 위치 | location_cd |
| 상태 | RUN/IDLE/STOP/MAINT (코드명 표시) |
| 점검주기(일) | inspection_cycle_days |
| 사용 | use_yn |

### 1.2 폼(등록/수정)
- **설비코드:** 텍스트 (필수)
- **설비명(영):** 텍스트
- **공정코드:** 텍스트 또는 공정 마스터 연동
- **설비유형:** 셀렉트 (common_code EQUIPMENT_TYPE)
- **위치:** 텍스트
- **상태:** 셀렉트 (common_code EQUIPMENT_STATUS)
- **점검주기(일):** 숫자
- **보전담당:** 텍스트 (maintenance_responsible)
- **사용:** Y/N

---

## 2. 보전관리 (/equipment/maintenance)

### 2.1 리스트
| 컬럼 | 설명 |
|------|------|
| 설비코드 | equipment_cd |
| 보전유형 | PREVENTIVE/CORRECTIVE/PARTS (코드명 표시) |
| 계획일 | plan_dt |
| 완료일 | done_dt |
| 결과 | result (OK/NG 등) |
| 비고 | remark |

### 2.2 폼(등록/수정)
- **설비코드:** 셀렉트 (equipment_master 목록) 또는 텍스트
- **보전유형:** 셀렉트 (common_code MAINTENANCE_TYPE)
- **계획일:** 텍스트(date)
- **완료일:** 텍스트(date)
- **결과:** 셀렉트 또는 텍스트 (MAINT_RESULT: OK/NG/REPLACED)
- **비고:** 텍스트

---

## 3. OEE/가동률 (/equipment/oee)

### 3.1 구성
- **요약 카드:** 전체 설비수, 실적건수, 총실적수량, 가동률(간이), 성능률(간이), 양품률(간이), OEE(간이)
- **필터:** 공정코드, 기간(선택)
- **테이블:** 설비코드, 공정, 실적건수, 총실적수량, 가동률, 성능률, 양품률, OEE
- **차트(선택):** 설비별 OEE 막대
