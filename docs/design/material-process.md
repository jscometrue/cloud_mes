# 자재/재고관리 프로세스 설계

## 1. 개요
- **목적:** 출고 시 ERP SO·출하 지시 연동, 자동/수동 창고 등록, 실시간 입출고·재고 관리, BOM·로트 추적
- **범위:** 창고등록, 실시간 입출고, 실시간 재고관리(조회·실사·조정), BOM관리

## 2. 창고등록 프로세스

```
[창고 등록] → [유형(자동/수동)·사이트] → [로케이션 구조] → [사용 여부·정렬]
```

### 2.1 흐름
1. **등록:** 창고코드·창고명·창고유형(AUTO/MANUAL)·사이트
2. **로케이션:** 동일 창고에 대해 로케이션마스터(warehouse_cd, location_cd)로 구역 관리
3. **조회:** 창고 목록, 시스템 기준정보의 창고/로케이션 마스터와 동일 데이터

### 2.2 데이터
- **warehouse_master:** warehouse_cd, warehouse_name_en, warehouse_type(AUTO/MANUAL), site_cd, use_yn
- **location_master:** warehouse_cd, location_cd, location_name_en, capacity_m3, use_yn

## 3. 실시간 입출고 프로세스

```
[입고/출고 선택] → [창고·로케이션·품목·수량·LOT 입력] → [전표 확정] → [재고 반영]
     IN / OUT           SO·작업지시 참조(ref_type, ref_no) 선택
```

### 3.1 흐름
1. **입고 등록:** 전표번호·구분(IN)·창고·로케이션·품목·LOT·수량·일시·참조(입고지시 등)
2. **출고 등록:** 구분(OUT)·창고·품목·수량·참조(SO·출하지시 연동)
3. **재고 반영:** warehouse_transaction 집계로 실시간 재고 계산(입고 +, 출고 -)

### 3.2 데이터
- **warehouse_transaction:** transaction_no, transaction_type(IN/OUT), warehouse_cd, location_cd, item_cd, lot_no, qty, transaction_dt, ref_type, ref_no

## 4. 실시간 재고관리 프로세스

```
[창고/품목 필터] → [재고 조회] → [실사] → [조정 전표 등록] → [재고 반영]
```

### 4.1 흐름
1. **재고 조회:** 창고별·품목별·LOT별 입출고 합산 표시
2. **재고 부족/초과:** 품목마스터 safety_stock과 비교해 알람 표시(선택)
3. **실사/조정:** 실제 수량과 시스템 재고 차이 시 조정 전표(ref_type=ADJUST)로 IN/OUT 등록

### 4.2 데이터
- 집계: warehouse_transaction 기반 (창고, 품목, LOT별 합계)
- 조정: warehouse_transaction 1건 추가(transaction_type=IN 또는 OUT, ref_type=ADJUST)

## 5. BOM관리 프로세스

```
[BOM 등록] → [부모품목·자식품목·소요량] → [조회·버전/순서] → [소요량 계산·MRP 연동]
```

### 5.1 흐름
1. **등록:** 부모품목·자식품목·소요량(qty_per)·단위·순서·사용여부
2. **조회:** BOM 트리 또는 리스트, 품목 마스터와 연동
3. **소요량 계산:** 생산계획 수량 × BOM 소요량 → 자재 소요(MRP)

### 5.2 데이터
- **bom_master:** parent_item_cd, child_item_cd, qty_per, uom, sequence, use_yn
