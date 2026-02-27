# 수출/물류 데이터 설계

## 테이블(스토어) 정의

### shipment (출하 실적)
| 컬럼 | 타입 | 설명 |
|------|------|------|
| id | INTEGER PK AI | |
| so_no | VARCHAR(32) | 영업오더 |
| shipment_dt | TEXT | 출하일 |
| customer_cd | VARCHAR(32) | 거래처 → partner_master |
| lot_no | VARCHAR(64) | LOT |
| item_cd | VARCHAR(32) | 품목 → item_master |
| qty | NUMERIC(18,4) | 수량 |
| status | VARCHAR(16) | DRAFT, SHIPPED, CLOSED (common_code SHIPMENT_STATUS) |
| remark | VARCHAR(200) | 비고 |

### vehicle_master (차량/운송수단)
| 컬럼 | 타입 | 설명 |
|------|------|------|
| vehicle_cd | VARCHAR(32) PK | 차량코드 |
| vehicle_no | VARCHAR(32) | 차량번호 |
| vehicle_type | VARCHAR(32) | 차종 |
| tonnage | NUMERIC(10,2) | 톤수 |
| volume_m3 | NUMERIC(10,2) | 용적(m³) |
| carrier_name | VARCHAR(100) | 운송사 |
| use_yn | CHAR(1) | Y/N |

### dispatch_order (배차 계획/실적)
| 컬럼 | 타입 | 설명 |
|------|------|------|
| id | INTEGER PK AI | |
| dispatch_no | VARCHAR(32) | 배차번호 |
| so_no | VARCHAR(32) | 영업오더 |
| shipment_id | INT | 출하ID → shipment.id |
| vehicle_cd | VARCHAR(32) | 차량 → vehicle_master |
| plan_dt | TEXT | 배차일 |
| from_location | VARCHAR(100) | 출발지 |
| to_location | VARCHAR(100) | 도착지 |
| status | VARCHAR(16) | PLANNED, CONFIRMED, DEPARTED, ARRIVED, COMPLETED (common_code DISPATCH_STATUS) |
| depart_dt | TEXT | 출발일시 |
| arrive_dt | TEXT | 도착일시 |

## 공통코드
- **SHIPMENT_STATUS:** DRAFT(초안), SHIPPED(선적완료), CLOSED(종료)
- **DISPATCH_STATUS:** PLANNED(계획), CONFIRMED(확정), DEPARTED(출발), ARRIVED(도착), COMPLETED(완료)

## 연계
- shipment.so_no → sales_order; shipment.customer_cd → partner_master; shipment.item_cd → item_master
- dispatch_order.vehicle_cd → vehicle_master; dispatch_order.shipment_id → shipment
