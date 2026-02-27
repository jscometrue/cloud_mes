# 수출/물류 프로세스 설계

## 1. 개요
- **목적:** ERP SO 기준 출하·배차·서류·물류 연계, 출하 지시·실적, 배차 계획·실적·이력
- **범위:** 출하관리, 배차관리(차량마스터·배차계획·실행·이력), 수출서류, 물류이력

## 2. 출하관리 프로세스

```
[ERP SO 반영] → [출하 지시] → [Lot 연결·출하 실적 등록] → [출하 실적 ERP 전송]
```

### 2.1 흐름
1. **출하 실적 등록:** SO번호·출하일·거래처·LOT·품목·수량·상태(DRAFT/SHIPPED 등)
2. **Lot 연결:** 생산실적 Lot와 출하 건 연결
3. **조회:** SO별·기간별 출하 목록

### 2.2 데이터
- **shipment:** so_no, shipment_dt, customer_cd, lot_no, item_cd, qty, status, remark

## 3. 배차관리 프로세스

```
[차량/운송수단 마스터] → [배차 계획 수립] → [출하·선적과 연결] → [배차 실행·실적] → [이력 조회]
```

### 3.1 흐름
1. **차량 마스터:** 차량코드·차량번호·차종·톤수·용적·운송사
2. **배차 계획:** 배차번호·SO·출하ID·차량·배차일·출발지·도착지·상태
3. **배차 실행:** 확정·출발/도착 일시·완료 처리
4. **배차 이력:** 기간·차량·화물별 조회·리포트·CSV

### 3.2 데이터
- **vehicle_master:** vehicle_cd, vehicle_no, vehicle_type, tonnage, carrier_name, use_yn
- **dispatch_order:** dispatch_no, so_no, shipment_id, vehicle_cd, plan_dt, from_location, to_location, status, depart_dt, arrive_dt

## 4. 수출서류 프로세스

```
[SO/출하 선택] → [Invoice·Packing List·B/L 정보 구성] → [출력/다운로드]
```

### 4.1 데이터
- sales_order, shipment, partner_master 조인으로 서류 데이터 구성 (실제 PDF 생성은 추후)

## 5. 물류이력 프로세스

```
[출하(shipment) 조회] → [SO별 선적 이력] → [통관·배송 추적] → [물류 실적 ERP 반영]
```

### 5.1 데이터
- **shipment** 목록을 SO·기간·거래처별 필터, 상태·수량·LOT 표시
