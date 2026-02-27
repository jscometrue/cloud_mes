# 수출/물류 화면 설계

## 1. 출하관리 (/export/shipment)

### 1.1 리스트
| 컬럼 | 설명 |
|------|------|
| SO번호 | so_no |
| 출하일 | shipment_dt |
| 거래처 | customer_cd (거래처명 표시) |
| LOT | lot_no |
| 품목 | item_cd (품목명 표시) |
| 수량 | qty |
| 상태 | DRAFT/SHIPPED 등 (코드명) |

### 1.2 폼
- SO번호, 출하일, 거래처(셀렉트), LOT, 품목(셀렉트), 수량, 상태(셀렉트), 비고

---

## 2. 배차관리 - 차량마스터 (/export/dispatch/master)

### 2.1 리스트
| 컬럼 | 설명 |
|------|------|
| 차량코드 | vehicle_cd |
| 차량번호 | vehicle_no |
| 차종 | vehicle_type |
| 톤수 | tonnage |
| 운송사 | carrier_name |
| 사용 | use_yn |

### 2.2 폼
- 차량코드, 차량번호, 차종, 톤수, 용적, 운송사, 사용

---

## 3. 배차관리 - 배차 계획 (/export/dispatch/plan)

### 3.1 리스트
| 컬럼 | 설명 |
|------|------|
| 배차번호 | dispatch_no |
| 영업오더 | so_no |
| 출하ID | shipment_id |
| 차량 | vehicle_cd (차량번호/명 표시) |
| 배차일 | plan_dt |
| 출발지/도착지 | from_location, to_location |
| 상태 | status |

### 3.2 폼
- 배차번호, SO번호, 출하ID, 차량(셀렉트), 배차일, 출발지, 도착지, 상태(셀렉트)

---

## 4. 배차 실행·실적 (/export/dispatch/execution)

- 배차 목록 테이블, 행별 [확정]/[출발]/[도착]/[완료] 버튼 또는 상태 변경
- 출발일시(depart_dt), 도착일시(arrive_dt) 입력

---

## 5. 배차 이력·리포트 (/export/dispatch/history)

- 필터: 기간, 차량, SO
- 배차 이력 테이블, [CSV 다운로드]

---

## 6. 수출서류 (/export/document)

- SO/출하 선택, Invoice·Packing List·B/L 요약 정보 표시, [출력] 안내

---

## 7. 물류이력 (/export/logistics)

- 출하(shipment) 리스트 + 거래처명·품목명 연동, 필터(기간·SO·거래처)
