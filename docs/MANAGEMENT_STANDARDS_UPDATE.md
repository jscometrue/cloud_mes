# 관리 기준 반영 업데이트 요약

**적용일:** 2025-02-17  
**기준:** 3000억 규모 사용 가능하도록 기능만 보완한 관리 기준 목록

---

## 1. 반영 완료 항목

### 생산
| 항목 | 내용 |
|------|------|
| **자동 디스패칭** | 생산계획 화면에 [자동 배분(설비/라인)] 버튼 추가. 품목별 라우팅 1차 공정 → 작업장(work_center_cd) 자동 할당, 계획 테이블에 작업장 컬럼 표시 |
| **SOP** | 버전(version_no), 첨부 URL(attachment_url), 확인자(signed_by)·확인일시(signed_at) 필드 추가. [확인] 버튼 클릭 시 전자서명 스토어 기록 및 SOP 확인 처리 |
| **공정 라우팅** | 설비 제약(equipment_constraint_cd), 병렬 공정(parallel_process_cd) 필드 추가 및 목록/등록 반영 |

### 품질
| 항목 | 내용 |
|------|------|
| **SPC** | 서브그룹 크기 입력 후 **X-bar 관리도**, **R 관리도** 계산·표시. UCL/CL/LCL, Westinghouse Rule 위반(관리한계 이탈, 2 of 3 beyond 2σ) 표시 |
| **전자서명** | electronic_signature 스토어 추가. SOP 확인 시 ref_type=SOP, ref_id, user_id, action, signed_at 저장 |

### 자재·재고
| 항목 | 내용 |
|------|------|
| **피킹** | [피킹 리스트 인쇄] 버튼 추가. 새 창에서 목록 출력 후 인쇄 |

### 설비
| 항목 | 내용 |
|------|------|
| **OEE** | **가동시간 테이블(equipment_runtime)** 기반 표준 연산. 기간 필터, 설비별 가동(분)/비가동(분)·가동률·성능률·양품률·OEE 컬럼 표시 |
| **예방보전** | **PM 스케줄** 화면 추가(/equipment/pm-schedule). 설비·계획일·유형·내용 등록, **기한 초과 시 행 강조(알람)** |

### 시스템
| 항목 | 내용 |
|------|------|
| **감사추적** | audit_log 스토어 및 **감사추적** 화면(/system/audit-log) 추가. MES_DB.logAudit(스토어, 키, 작업, 이전값, 신규값) 호출 시 기록, 스토어/작업자 필터 조회 |
| **DB** | logAudit() 함수 export. pm_schedule, spare_parts_master, spare_parts_stock, audit_log, electronic_signature, container_master, customs_log, coa_template 스토어 추가(DB 버전 11) |

---

## 2. 추가·확장된 스토어 및 메뉴

- **스토어:** pm_schedule, spare_parts_master, spare_parts_stock, audit_log, electronic_signature, container_master, customs_log, coa_template  
- **메뉴:** 설비관리 → PM 스케줄, 시스템관리 → 감사추적  

---

## 3. 추후 확장 권장 (동일 기준 중 미구현)

- **COA:** 분석 성적서 양식·PDF 생성( coa_template + 인쇄/PDF 버튼)  
- **불량 분석:** 5Why/피쉬본/8D 템플릿·도형화(corrective_action 확장 또는 전용 뷰)  
- **FIFO/FEFO:** 출고 시 유효기간·입고순 정렬 제안(warehouse_transaction에 expiry_dt 반영 후 출고·피킹 로직에 연결)  
- **시리얼 추적:** warehouse_transaction에 serial_no 필드 추가 및 시리얼 조회 화면  
- **부품:** spare_parts_master·spare_parts_stock CRUD 화면  
- **MRP:** LOT sizing·발주 전개  
- **Lot BOM 양방향:** Lot 추적 화면에서 BOM 상/하위 확장  
- **수출 서류 PDF:** Invoice/Packing/B/L 인쇄용 화면  
- **컨테이너/통관:** container_master, customs_log CRUD 및 출하 연계  
- **대시보드 위젯:** 드래그앤드롭·커스터마이징  
- **KPI:** 목표 대비 실적·트렌드 차트  
- **권한:** 버튼별·데이터 범위(role_permission 확장)  
- **세션/비밀번호:** 로그인 후 타임아웃·동시 로그인 제한·비밀번호 정책(앱 로그인 흐름 수정)  

감사추적을 전역 적용하려면 중요 CUD 호출 지점에서 `MES_DB.logAudit(storeName, key, 'C'|'U'|'D', oldValue, newValue)` 를 호출하도록 추가하면 됩니다.
