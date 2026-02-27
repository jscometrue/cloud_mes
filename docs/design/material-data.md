# 자재/재고관리 데이터 설계

## 테이블(스토어) 정의

### warehouse_master (창고마스터)
| 컬럼 | 타입 | 설명 |
|------|------|------|
| warehouse_cd | VARCHAR(32) PK | 창고코드 |
| warehouse_name_en | VARCHAR(100) | 창고명(영) |
| warehouse_type | VARCHAR(16) | AUTO, MANUAL → common_code WH_TYPE |
| site_cd | VARCHAR(32) | 사이트 |
| use_yn | CHAR(1) | Y/N |

### location_master (로케이션마스터)
| 컬럼 | 타입 | 설명 |
|------|------|------|
| warehouse_cd | VARCHAR(32) PK | 창고코드 |
| location_cd | VARCHAR(32) PK | 로케이션코드 |
| location_name_en | VARCHAR(100) | 로케이션명(영) |
| capacity_m3 | NUMERIC(18,4) | 용량(m³) |
| use_yn | CHAR(1) | Y/N |

### warehouse_transaction (입출고 이력)
| 컬럼 | 타입 | 설명 |
|------|------|------|
| id | INTEGER PK AI | |
| transaction_no | VARCHAR(32) | 전표번호 |
| transaction_type | VARCHAR(8) | IN, OUT → common_code IO_TYPE |
| warehouse_cd | VARCHAR(32) | 창고코드 → warehouse_master |
| location_cd | VARCHAR(32) | 로케이션 |
| item_cd | VARCHAR(32) | 품목코드 → item_master |
| lot_no | VARCHAR(64) | LOT번호 |
| qty | NUMERIC(18,4) | 수량 |
| transaction_dt | TEXT | 일시 |
| ref_type | VARCHAR(16) | PO, SO, WO, ADJUST 등 |
| ref_no | VARCHAR(32) | 참조번호 |

### bom_master (BOM)
| 컬럼 | 타입 | 설명 |
|------|------|------|
| parent_item_cd | VARCHAR(32) PK | 부모품목 → item_master |
| child_item_cd | VARCHAR(32) PK | 자식품목 → item_master |
| qty_per | NUMERIC(18,6) | 소요량 |
| uom | VARCHAR(16) | 단위 |
| sequence | INT | 순서 |
| use_yn | CHAR(1) | Y/N |

## 공통코드
- **WH_TYPE:** AUTO(자동창고), MANUAL(수동창고)
- **IO_TYPE:** IN(입고), OUT(출고)

## 연계
- warehouse_transaction.warehouse_cd → warehouse_master
- warehouse_transaction.item_cd → item_master (재고 집계·품목명 표시)
- warehouse_transaction.transaction_type → 입고 + / 출고 -
- bom_master.parent_item_cd, child_item_cd → item_master
- item_master.safety_stock → 재고 부족 알람
