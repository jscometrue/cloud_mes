/**
 * MES 엔티티 정의: path -> store 설정, 키, 필드, 리스트 컬럼
 */
window.MES_ENTITIES = {
  '/system/user': {
    store: 'users',
    keyPath: 'user_id',
    title: '사용자관리',
    customForm: 'user',
    fields: [
      { name: 'user_id', label: '사용자 ID', type: 'text', required: true },
      { name: 'name', label: '이름', type: 'text' },
      { name: 'dept', label: '부서', type: 'text' },
      { name: 'title', label: '직책', type: 'text' },
      { name: 'email', label: '이메일', type: 'text' },
      { name: 'phone', label: '연락처', type: 'text' },
      { name: 'password', label: '비밀번호', type: 'password' },
      { name: 'active_yn', label: '활성', type: 'text', optionsFromCode: 'ACTIVE_YN', default: 'Y' },
      { name: 'locked_yn', label: '잠금', type: 'text', optionsFromCode: 'LOCKED_YN', default: 'N' },
      { name: 'last_login_at', label: '최종로그인', type: 'text' }
    ],
    listCols: ['user_id', 'name', 'dept', 'title', 'email', 'active_yn', 'locked_yn']
  },
  '/system/auth': {
    store: 'roles',
    keyPath: 'role_id',
    title: '권한관리(역할)',
    customForm: 'role',
    fields: [
      { name: 'role_id', label: '역할코드', type: 'text', required: true },
      { name: 'role_name', label: '역할명', type: 'text' },
      { name: 'description', label: '설명', type: 'text' }
    ],
    listCols: ['role_id', 'role_name', 'description']
  },
  '/system/master/code-standard': {
    store: 'code_standard',
    keyPath: ['code_group', 'code'],
    compoundKey: true,
    title: '코드 표준화',
    fields: [
      { name: 'code_group', label: '코드그룹', type: 'text', required: true },
      { name: 'code', label: '코드', type: 'text', required: true },
      { name: 'name_en', label: '명칭(영)', type: 'text' },
      { name: 'name_ko', label: '명칭(한)', type: 'text' },
      { name: 'sort_order', label: '정렬', type: 'number' },
      { name: 'use_yn', label: '사용', type: 'text', optionsFromCode: 'USE_YN', default: 'Y' },
      { name: 'remark', label: '비고', type: 'text' }
    ],
    listCols: ['code_group', 'code', 'name_en', 'name_ko', 'sort_order', 'use_yn']
  },
  '/system/master/code': {
    store: 'common_code',
    keyPath: ['code_group', 'code'],
    compoundKey: true,
    title: '공통코드',
    fields: [
      { name: 'code_group', label: '코드그룹', type: 'text', required: true },
      { name: 'code', label: '코드', type: 'text', required: true },
      { name: 'name_en', label: '명칭(영)', type: 'text' },
      { name: 'name_ko', label: '명칭(한)', type: 'text' },
      { name: 'sort_order', label: '정렬', type: 'number' },
      { name: 'use_yn', label: '사용', type: 'text', optionsFromCode: 'USE_YN', default: 'Y' }
    ],
    listCols: ['code_group', 'code', 'name_en', 'name_ko', 'sort_order', 'use_yn']
  },
  '/system/master/item': {
    store: 'item_master',
    keyPath: 'item_cd',
    title: '품목마스터',
    fields: [
      { name: 'item_cd', label: '품목코드', type: 'text', required: true },
      { name: 'item_name_en', label: '품목명(영)', type: 'text' },
      { name: 'item_type', label: '품목유형', type: 'text', optionsFromCode: 'ITEM_TYPE' },
      { name: 'product_grade', label: '등급', type: 'text', optionsFromCode: 'PRODUCT_GRADE' },
      { name: 'uom', label: '단위', type: 'text', optionsFromCode: 'UOM' },
      { name: 'spec', label: '규격', type: 'text' },
      { name: 'lot_yn', label: 'LOT관리', type: 'text', optionsFromCode: 'LOT_YN', default: 'Y' },
      { name: 'safety_stock', label: '안전재고', type: 'number' },
      { name: 'max_stock', label: '최대재고', type: 'number' },
      { name: 'expiry_days', label: '유효기간(일)', type: 'number' },
      { name: 'lead_time_days', label: '리드타임(일)', type: 'number' },
      { name: 'use_yn', label: '사용', type: 'text', optionsFromCode: 'USE_YN', default: 'Y' }
    ],
    listCols: ['item_cd', 'item_name_en', 'item_type', 'uom', 'safety_stock', 'max_stock', 'use_yn']
  },
  '/system/master/work-center': {
    store: 'work_center_master',
    keyPath: 'work_center_cd',
    title: '작업장마스터',
    fields: [
      { name: 'work_center_cd', label: '작업장코드', type: 'text', required: true },
      { name: 'work_center_name_en', label: '작업장명(영)', type: 'text' },
      { name: 'site_cd', label: '사이트', type: 'text', optionsFromStore: { store: 'plant_master', valueKey: 'plant_cd', labelKey: 'plant_name_en', displayCols: ['plant_cd', 'plant_name_en', 'site_cd'] } },
      { name: 'capacity_hrs_per_day', label: '일가용시간(hr)', type: 'number' },
      { name: 'sort_order', label: '정렬', type: 'number' },
      { name: 'use_yn', label: '사용', type: 'text', optionsFromCode: 'USE_YN', default: 'Y' }
    ],
    listCols: ['work_center_cd', 'work_center_name_en', 'site_cd', 'capacity_hrs_per_day', 'sort_order', 'use_yn']
  },
  '/system/master/process': {
    store: 'process_master',
    keyPath: 'process_cd',
    title: '공정마스터',
    fields: [
      { name: 'process_cd', label: '공정코드', type: 'text', required: true },
      { name: 'process_name_en', label: '공정명(영)', type: 'text' },
      { name: 'work_center_cd', label: '작업장', type: 'text', optionsFromStore: { store: 'work_center_master', valueKey: 'work_center_cd', labelKey: 'work_center_name_en', displayCols: ['work_center_cd', 'work_center_name_en', 'capacity_hrs_per_day'] } },
      { name: 'sequence', label: '순서', type: 'number' },
      { name: 'process_type', label: '공정유형', type: 'text', optionsFromCode: 'PROCESS_TYPE', default: 'SERIAL' },
      { name: 'next_process_cd', label: '다음공정', type: 'text', optionsFromStore: { store: 'process_master', valueKey: 'process_cd', labelKey: 'process_name_en', displayCols: ['process_cd', 'process_name_en'] } },
      { name: 'inspection_point_yn', label: '검사포인트', type: 'text', optionsFromCode: 'LOT_YN', default: 'N' },
      { name: 'std_hrs_per_MT', label: '표준시간(hr/MT)', type: 'number' },
      { name: 'setup_hrs', label: 'Setup시간(hr)', type: 'number' },
      { name: 'capacity_hrs_per_day', label: '일가용시간(hr)', type: 'number' },
      { name: 'use_yn', label: '사용', type: 'text', optionsFromCode: 'USE_YN', default: 'Y' }
    ],
    listCols: ['process_cd', 'process_name_en', 'work_center_cd', 'process_type', 'sequence', 'inspection_point_yn', 'std_hrs_per_MT', 'setup_hrs', 'capacity_hrs_per_day', 'use_yn']
  },
  '/system/master/equipment': {
    store: 'equipment_master',
    keyPath: 'equipment_cd',
    title: '설비마스터',
    fields: [
      { name: 'equipment_cd', label: '설비코드', type: 'text', required: true },
      { name: 'equipment_name_en', label: '설비명(영)', type: 'text' },
      { name: 'process_cd', label: '공정코드', type: 'text', optionsFromStore: { store: 'process_master', valueKey: 'process_cd', labelKey: 'process_name_en', displayCols: ['process_cd', 'process_name_en'] } },
      { name: 'equipment_type', label: '설비유형', type: 'text', optionsFromCode: 'EQUIPMENT_TYPE' },
      { name: 'location_cd', label: '위치', type: 'text' },
      { name: 'status', label: '상태', type: 'text', optionsFromCode: 'EQUIPMENT_STATUS', default: 'IDLE' },
      { name: 'inspection_cycle_days', label: '점검주기(일)', type: 'number' },
      { name: 'maintenance_responsible', label: '보전담당', type: 'text' },
      { name: 'use_yn', label: '사용', type: 'text', optionsFromCode: 'USE_YN', default: 'Y' }
    ],
    listCols: ['equipment_cd', 'equipment_name_en', 'process_cd', 'equipment_type', 'status', 'inspection_cycle_days', 'use_yn']
  },
  '/system/master/warehouse': {
    store: 'warehouse_master',
    keyPath: 'warehouse_cd',
    title: '창고마스터',
    fields: [
      { name: 'warehouse_cd', label: '창고코드', type: 'text', required: true },
      { name: 'warehouse_name_en', label: '창고명(영)', type: 'text' },
      { name: 'warehouse_type', label: '창고유형', type: 'text', optionsFromCode: 'WH_TYPE' },
      { name: 'warehouse_purpose', label: '창고용도', type: 'text', optionsFromCode: 'WH_PURPOSE' },
      { name: 'site_cd', label: '사이트', type: 'text', optionsFromStore: { store: 'plant_master', valueKey: 'plant_cd', labelKey: 'plant_name_en', displayCols: ['plant_cd', 'plant_name_en', 'site_cd'] } },
      { name: 'use_yn', label: '사용', type: 'text', optionsFromCode: 'USE_YN', default: 'Y' }
    ],
    listCols: ['warehouse_cd', 'warehouse_name_en', 'warehouse_type', 'warehouse_purpose', 'site_cd', 'use_yn']
  },
  '/system/master/partner': {
    store: 'partner_master',
    keyPath: 'partner_cd',
    title: '거래처마스터',
    fields: [
      { name: 'partner_cd', label: '거래처코드', type: 'text', required: true },
      { name: 'partner_name_en', label: '거래처명(영)', type: 'text' },
      { name: 'partner_type', label: '유형', type: 'text', optionsFromCode: 'PARTNER_TYPE' },
      { name: 'country_code', label: '국가코드', type: 'text', optionsFromCode: 'COUNTRY_CODE' },
      { name: 'address', label: '주소', type: 'text' },
      { name: 'use_yn', label: '사용', type: 'text', optionsFromCode: 'USE_YN', default: 'Y' }
    ],
    listCols: ['partner_cd', 'partner_name_en', 'partner_type', 'country_code', 'use_yn']
  },
  '/system/master/quality': {
    store: 'quality_spec_master',
    keyPath: 'spec_cd',
    title: '품질규격마스터',
    fields: [
      { name: 'spec_cd', label: '규격코드', type: 'text', required: true },
      { name: 'spec_name_en', label: '규격명(영)', type: 'text' },
      { name: 'item_cd', label: '품목코드', type: 'text', optionsFromStore: { store: 'item_master', valueKey: 'item_cd', labelKey: 'item_name_en', displayCols: ['item_cd', 'item_name_en', 'item_type'] } },
      { name: 'uom', label: '단위', type: 'text', optionsFromCode: 'UOM' },
      { name: 'target_val', label: '목표값', type: 'number' },
      { name: 'usl', label: '상한', type: 'number' },
      { name: 'lsl', label: '하한', type: 'number' },
      { name: 'use_yn', label: '사용', type: 'text', optionsFromCode: 'USE_YN', default: 'Y' }
    ],
    listCols: ['spec_cd', 'spec_name_en', 'item_cd', 'uom', 'usl', 'lsl', 'use_yn']
  },
  '/planning/schedule': {
    store: 'production_order',
    keyPath: 'id',
    autoKey: true,
    title: '생산계획',
    customView: 'planningSchedule',
    fields: [
      { name: 'order_no', label: '작업지시번호', type: 'text', required: true },
      { name: 'order_line', label: '라인', type: 'number', default: 1 },
      { name: 'item_cd', label: '품목코드', type: 'text', optionsFromStore: { store: 'item_master', valueKey: 'item_cd', labelKey: 'item_name_en', displayCols: ['item_cd', 'item_name_en', 'item_type'] } },
      { name: 'plan_qty', label: '계획수량', type: 'number' },
      { name: 'uom', label: '단위', type: 'text' },
      { name: 'plan_start_dt', label: '계획시작일', type: 'text' },
      { name: 'plan_end_dt', label: '계획종료일', type: 'text' },
      { name: 'so_no', label: '영업오더번호', type: 'text', optionsFromStore: { store: 'sales_order', valueKey: 'so_no', labelKey: 'so_no', displayCols: ['so_no', 'so_line', 'item_cd', 'order_qty', 'customer_cd'] } },
      { name: 'so_line', label: 'SO라인', type: 'number' },
      { name: 'priority', label: '우선순위', type: 'number', default: 0 },
      { name: 'status', label: '상태', type: 'text', optionsFromCode: 'PO_STATUS', default: 'DRAFT' }
    ],
    listCols: ['order_no', 'item_cd', 'plan_qty', 'plan_start_dt', 'plan_end_dt', 'so_no', 'priority', 'status'],
    listSort: ['priority', 'plan_start_dt']
  },
  '/planning/urgent-so': { store: '_urgent', keyPath: null, title: '긴급 영업오더 반영', customView: 'urgentSo' },
  '/planning/automation': { store: '_auto', keyPath: null, title: '생산계획 자동화', customView: 'planningAutomation' },
  '/planning/simulation': { store: '_sim', keyPath: null, title: '생산계획 시뮬레이션', customView: 'planningSimulation' },
  '/planning/load-analysis': { store: '_load', keyPath: null, title: '부하·병목 분석', customView: 'planningLoadAnalysis' },
  '/planning/mrp': { store: '_mrp', keyPath: null, title: '소요계획(MRP)', customView: 'planningMrp' },
  '/planning/gantt': { store: '_gantt', keyPath: null, title: '간트 차트', customView: 'gantt' },
  '/planning/calendar': { store: 'work_calendar', keyPath: 'cal_date', title: '캘린더 관리', customView: 'workCalendar' },
  '/production/order': {
    store: 'production_order',
    keyPath: 'id',
    autoKey: true,
    title: '작업지시',
    fields: [
      { name: 'order_no', label: '작업지시번호', type: 'text', required: true },
      { name: 'order_line', label: '라인', type: 'number', default: 1 },
      { name: 'item_cd', label: '품목코드', type: 'text', optionsFromStore: { store: 'item_master', valueKey: 'item_cd', labelKey: 'item_name_en', displayCols: ['item_cd', 'item_name_en', 'item_type'] } },
      { name: 'plan_qty', label: '계획수량', type: 'number' },
      { name: 'uom', label: '단위', type: 'text' },
      { name: 'plan_start_dt', label: '계획시작일', type: 'text' },
      { name: 'plan_end_dt', label: '계획종료일', type: 'text' },
      { name: 'so_no', label: '영업오더번호', type: 'text', optionsFromStore: { store: 'sales_order', valueKey: 'so_no', labelKey: 'so_no', displayCols: ['so_no', 'so_line', 'item_cd', 'order_qty', 'customer_cd'] } },
      { name: 'so_line', label: 'SO라인', type: 'number' },
      { name: 'priority', label: '우선순위', type: 'number', default: 0 },
      { name: 'status', label: '상태', type: 'text', optionsFromCode: 'PO_STATUS', default: 'DRAFT' }
    ],
    listCols: ['order_no', 'item_cd', 'plan_qty', 'plan_start_dt', 'plan_end_dt', 'so_no', 'priority', 'status'],
    listSort: ['priority', 'plan_start_dt']
  },
  '/production/result': {
    store: 'production_result',
    keyPath: 'id',
    autoKey: true,
    title: '생산실적',
    fields: [
      { name: 'order_no', label: '작업지시번호', type: 'text', optionsFromStore: { store: 'production_order', valueKey: 'order_no', labelKey: 'order_no', displayCols: ['order_no', 'order_line', 'item_cd', 'plan_qty'] } },
      { name: 'lot_no', label: 'LOT번호', type: 'text' },
      { name: 'item_cd', label: '품목코드', type: 'text', optionsFromStore: { store: 'item_master', valueKey: 'item_cd', labelKey: 'item_name_en', displayCols: ['item_cd', 'item_name_en', 'item_type'] } },
      { name: 'result_qty', label: '실적수량', type: 'number' },
      { name: 'uom', label: '단위', type: 'text' },
      { name: 'result_dt', label: '실적일시', type: 'text' },
      { name: 'process_cd', label: '공정코드', type: 'text', optionsFromStore: { store: 'process_master', valueKey: 'process_cd', labelKey: 'process_name_en', displayCols: ['process_cd', 'process_name_en'] } },
      { name: 'equipment_cd', label: '설비코드', type: 'text', optionsFromStore: { store: 'equipment_master', valueKey: 'equipment_cd', labelKey: 'equipment_name_en', displayCols: ['equipment_cd', 'equipment_name_en', 'process_cd'] } },
      { name: 'status', label: '상태', type: 'text' }
    ],
    listCols: ['order_no', 'lot_no', 'item_cd', 'result_qty', 'result_dt', 'status']
  },
  '/production/history': {
    store: 'production_result',
    keyPath: 'id',
    autoKey: true,
    title: '생산이력',
    listCols: ['lot_no', 'order_no', 'item_cd', 'result_qty', 'result_dt', 'process_cd', 'equipment_cd', 'status'],
    fields: [
      { name: 'lot_no', label: 'LOT번호', type: 'text' },
      { name: 'order_no', label: '작업지시번호', type: 'text', optionsFromStore: { store: 'production_order', valueKey: 'order_no', labelKey: 'order_no', displayCols: ['order_no', 'order_line', 'item_cd'] } },
      { name: 'item_cd', label: '품목코드', type: 'text', optionsFromStore: { store: 'item_master', valueKey: 'item_cd', labelKey: 'item_name_en', displayCols: ['item_cd', 'item_name_en'] } },
      { name: 'result_qty', label: '실적수량', type: 'number' },
      { name: 'result_dt', label: '실적일시', type: 'text' },
      { name: 'process_cd', label: '공정코드', type: 'text', optionsFromStore: { store: 'process_master', valueKey: 'process_cd', labelKey: 'process_name_en', displayCols: ['process_cd', 'process_name_en'] } },
      { name: 'equipment_cd', label: '설비코드', type: 'text', optionsFromStore: { store: 'equipment_master', valueKey: 'equipment_cd', labelKey: 'equipment_name_en', displayCols: ['equipment_cd', 'equipment_name_en'] } },
      { name: 'status', label: '상태', type: 'text' }
    ]
  },
  '/quality/inspection': {
    store: 'inspection_result',
    keyPath: 'id',
    autoKey: true,
    title: '검사관리',
    fields: [
      { name: 'lot_no', label: 'LOT번호', type: 'text', required: true },
      { name: 'item_cd', label: '품목코드', type: 'text', optionsFromStore: { store: 'item_master', valueKey: 'item_cd', labelKey: 'item_name_en', displayCols: ['item_cd', 'item_name_en'] } },
      { name: 'inspection_type', label: '검사유형', type: 'text', optionsFromCode: 'INSPECTION_TYPE', default: 'FINAL' },
      { name: 'spec_cd', label: '규격코드', type: 'text', optionsFromStore: { store: 'quality_spec_master', valueKey: 'spec_cd', labelKey: 'spec_name_en', displayCols: ['spec_cd', 'spec_name_en', 'item_cd'] } },
      { name: 'result_val', label: '측정값', type: 'number' },
      { name: 'uom', label: '단위', type: 'text' },
      { name: 'result_dt', label: '검사일시', type: 'text' },
      { name: 'pass_yn', label: '합격', type: 'text', optionsFromCode: 'PASS_YN', default: 'Y' },
      { name: 'inspector_id', label: '검사자', type: 'text', optionsFromStore: { store: 'users', valueKey: 'user_id', labelKey: 'name', displayCols: ['user_id', 'name', 'dept'] } }
    ],
    listCols: ['inspection_type', 'lot_no', 'item_cd', 'spec_cd', 'result_val', 'pass_yn', 'result_dt']
  },
  '/quality/defect': {
    store: 'defect_record',
    keyPath: 'id',
    autoKey: true,
    title: '불량관리',
    fields: [
      { name: 'lot_no', label: 'LOT번호', type: 'text' },
      { name: 'item_cd', label: '품목코드', type: 'text', optionsFromStore: { store: 'item_master', valueKey: 'item_cd', labelKey: 'item_name_en', displayCols: ['item_cd', 'item_name_en'] } },
      { name: 'defect_type', label: '불량유형', type: 'text', optionsFromCode: 'DEFECT_TYPE' },
      { name: 'defect_qty', label: '불량수량', type: 'number' },
      { name: 'record_dt', label: '등록일', type: 'text' },
      { name: 'process_cd', label: '공정코드', type: 'text', optionsFromStore: { store: 'process_master', valueKey: 'process_cd', labelKey: 'process_name_en', displayCols: ['process_cd', 'process_name_en'] } },
      { name: 'disposition', label: '처리', type: 'text', optionsFromCode: 'DISPOSITION' },
      { name: 'remark', label: '비고', type: 'text' }
    ],
    listCols: ['lot_no', 'item_cd', 'defect_type', 'defect_qty', 'disposition', 'record_dt', 'process_cd']
  },
  '/quality/car': {
    store: 'corrective_action',
    keyPath: 'id',
    autoKey: true,
    title: '시정조치(CAR)',
    fields: [
      { name: 'car_no', label: 'CAR번호', type: 'text' },
      { name: 'lot_no', label: 'LOT번호', type: 'text' },
      { name: 'item_cd', label: '품목코드', type: 'text', optionsFromStore: { store: 'item_master', valueKey: 'item_cd', labelKey: 'item_name_en', displayCols: ['item_cd', 'item_name_en'] } },
      { name: 'issue_dt', label: '발생일', type: 'text' },
      { name: 'description', label: '내용', type: 'text' },
      { name: 'root_cause', label: '원인', type: 'text' },
      { name: 'action', label: '조치', type: 'text' },
      { name: 'status', label: '상태', type: 'text', optionsFromCode: 'CAR_STATUS', default: 'OPEN' },
      { name: 'close_dt', label: '종료일', type: 'text' }
    ],
    listCols: ['car_no', 'lot_no', 'item_cd', 'issue_dt', 'status', 'close_dt']
  },
  '/equipment/master': {
    store: 'equipment_master',
    keyPath: 'equipment_cd',
    title: '설비마스터',
    fields: [
      { name: 'equipment_cd', label: '설비코드', type: 'text', required: true },
      { name: 'equipment_name_en', label: '설비명(영)', type: 'text' },
      { name: 'process_cd', label: '공정코드', type: 'text', optionsFromStore: { store: 'process_master', valueKey: 'process_cd', labelKey: 'process_name_en', displayCols: ['process_cd', 'process_name_en'] } },
      { name: 'equipment_type', label: '설비유형', type: 'text', optionsFromCode: 'EQUIPMENT_TYPE' },
      { name: 'location_cd', label: '위치', type: 'text' },
      { name: 'status', label: '상태', type: 'text', optionsFromCode: 'EQUIPMENT_STATUS', default: 'IDLE' },
      { name: 'inspection_cycle_days', label: '점검주기(일)', type: 'number' },
      { name: 'maintenance_responsible', label: '보전담당', type: 'text' },
      { name: 'use_yn', label: '사용', type: 'text', default: 'Y' }
    ],
    listCols: ['equipment_cd', 'equipment_name_en', 'process_cd', 'equipment_type', 'status', 'inspection_cycle_days', 'use_yn']
  },
  '/equipment/maintenance': {
    store: 'equipment_maintenance',
    keyPath: 'id',
    autoKey: true,
    title: '보전관리',
    fields: [
      { name: 'equipment_cd', label: '설비코드', type: 'text', optionsFromStore: { store: 'equipment_master', valueKey: 'equipment_cd', labelKey: 'equipment_name_en' } },
      { name: 'maintenance_type', label: '보전유형', type: 'text', optionsFromCode: 'MAINTENANCE_TYPE' },
      { name: 'plan_dt', label: '계획일', type: 'text' },
      { name: 'done_dt', label: '완료일', type: 'text' },
      { name: 'result', label: '결과', type: 'text', optionsFromCode: 'MAINT_RESULT' },
      { name: 'remark', label: '비고', type: 'text' }
    ],
    listCols: ['equipment_cd', 'maintenance_type', 'plan_dt', 'done_dt', 'result']
  },
  '/material/warehouse/register': {
    store: 'warehouse_master',
    keyPath: 'warehouse_cd',
    title: '창고등록',
    fields: [
      { name: 'warehouse_cd', label: '창고코드', type: 'text', required: true },
      { name: 'warehouse_name_en', label: '창고명(영)', type: 'text' },
      { name: 'warehouse_type', label: '창고유형', type: 'text', optionsFromCode: 'WH_TYPE' },
      { name: 'warehouse_purpose', label: '창고용도', type: 'text', optionsFromCode: 'WH_PURPOSE' },
      { name: 'site_cd', label: '사이트', type: 'text' },
      { name: 'use_yn', label: '사용', type: 'text', default: 'Y' }
    ],
    listCols: ['warehouse_cd', 'warehouse_name_en', 'warehouse_type', 'warehouse_purpose', 'site_cd', 'use_yn']
  },
  '/material/stock': { store: '_stock', keyPath: null, title: '실시간 재고', customView: 'stock' },
  '/material/stock-alarm': { store: '_stock_alarm', keyPath: null, title: '재고 알람', customView: 'stockAlarm' },
  '/material/cycle-count': { store: 'cycle_count_plan', keyPath: 'id', autoKey: true, title: '실사 계획', customView: 'cycleCount' },
  '/material/picking': { store: '_picking', keyPath: null, title: '피킹 리스트', customView: 'picking' },
  '/material/serial': { store: '_serial', keyPath: null, title: '시리얼 추적', customView: 'serialTrace' },
  '/material/bom': {
    store: 'bom_master',
    keyPath: ['parent_item_cd', 'child_item_cd'],
    compoundKey: true,
    title: 'BOM관리',
    fields: [
      { name: 'parent_item_cd', label: '부모품목', type: 'text', required: true, optionsFromStore: { store: 'item_master', valueKey: 'item_cd', labelKey: 'item_name_en' } },
      { name: 'child_item_cd', label: '자식품목', type: 'text', required: true, optionsFromStore: { store: 'item_master', valueKey: 'item_cd', labelKey: 'item_name_en' } },
      { name: 'qty_per', label: '소요량', type: 'number' },
      { name: 'uom', label: '단위', type: 'text', optionsFromCode: 'UOM' },
      { name: 'sequence', label: '순서', type: 'number' },
      { name: 'use_yn', label: '사용', type: 'text', optionsFromCode: 'USE_YN', default: 'Y' }
    ],
    listCols: ['parent_item_cd', 'child_item_cd', 'qty_per', 'uom', 'sequence', 'use_yn']
  },
  '/process/work-center': {
    store: 'work_center_master',
    keyPath: 'work_center_cd',
    title: '작업장마스터',
    fields: [
      { name: 'work_center_cd', label: '작업장코드', type: 'text', required: true },
      { name: 'work_center_name_en', label: '작업장명(영)', type: 'text' },
      { name: 'site_cd', label: '사이트', type: 'text', optionsFromStore: { store: 'plant_master', valueKey: 'plant_cd', labelKey: 'plant_name_en' } },
      { name: 'capacity_hrs_per_day', label: '일가용시간(hr)', type: 'number' },
      { name: 'sort_order', label: '정렬', type: 'number' },
      { name: 'use_yn', label: '사용', type: 'text', optionsFromCode: 'USE_YN', default: 'Y' }
    ],
    listCols: ['work_center_cd', 'work_center_name_en', 'site_cd', 'capacity_hrs_per_day', 'sort_order', 'use_yn']
  },
  '/process/master': {
    store: 'process_master',
    keyPath: 'process_cd',
    title: '공정마스터',
    fields: [
      { name: 'process_cd', label: '공정코드', type: 'text', required: true },
      { name: 'process_name_en', label: '공정명(영)', type: 'text' },
      { name: 'work_center_cd', label: '작업장', type: 'text', optionsFromStore: { store: 'work_center_master', valueKey: 'work_center_cd', labelKey: 'work_center_name_en' } },
      { name: 'sequence', label: '순서', type: 'number' },
      { name: 'process_type', label: '공정유형', type: 'text', optionsFromCode: 'PROCESS_TYPE', default: 'SERIAL' },
      { name: 'next_process_cd', label: '다음공정', type: 'text', optionsFromStore: { store: 'process_master', valueKey: 'process_cd', labelKey: 'process_name_en' } },
      { name: 'inspection_point_yn', label: '검사포인트', type: 'text', optionsFromCode: 'LOT_YN', default: 'N' },
      { name: 'std_hrs_per_MT', label: '표준시간(hr/MT)', type: 'number' },
      { name: 'setup_hrs', label: 'Setup시간(hr)', type: 'number' },
      { name: 'capacity_hrs_per_day', label: '일가용시간(hr)', type: 'number' },
      { name: 'use_yn', label: '사용', type: 'text', optionsFromCode: 'USE_YN', default: 'Y' }
    ],
    listCols: ['process_cd', 'process_name_en', 'work_center_cd', 'process_type', 'sequence', 'inspection_point_yn', 'std_hrs_per_MT', 'setup_hrs', 'capacity_hrs_per_day', 'use_yn']
  },
  '/process/routing': { store: 'item_routing', keyPath: ['item_cd', 'process_cd'], compoundKey: true, title: '공정 라우팅', customView: 'itemRouting' },
  '/process/workflow': { store: '_process_workflow', keyPath: null, title: '공정 흐름도', customView: 'processWorkflow' },
  '/process/sop': { store: 'sop_master', keyPath: 'id', autoKey: true, title: '작업지시서(SOP)', customView: 'sopMaster' },
  '/process/spec': {
    store: 'process_spec',
    keyPath: 'id',
    autoKey: true,
    title: '공정스펙',
    fields: [
      { name: 'process_cd', label: '공정코드', type: 'text', optionsFromStore: { store: 'process_master', valueKey: 'process_cd', labelKey: 'process_name_en' } },
      { name: 'spec_cd', label: '규격코드', type: 'text', optionsFromStore: { store: 'quality_spec_master', valueKey: 'spec_cd', labelKey: 'spec_name_en' } },
      { name: 'target_val', label: '목표값', type: 'number' },
      { name: 'usl', label: '상한', type: 'number' },
      { name: 'lsl', label: '하한', type: 'number' },
      { name: 'use_yn', label: '사용', type: 'text', optionsFromCode: 'USE_YN', default: 'Y' }
    ],
    listCols: ['process_cd', 'spec_cd', 'target_val', 'usl', 'lsl', 'use_yn']
  },
  '/export/dispatch/master': {
    store: 'vehicle_master',
    keyPath: 'vehicle_cd',
    title: '차량/운송수단 마스터',
    fields: [
      { name: 'vehicle_cd', label: '차량코드', type: 'text', required: true },
      { name: 'vehicle_no', label: '차량번호', type: 'text' },
      { name: 'vehicle_type', label: '차종', type: 'text' },
      { name: 'tonnage', label: '톤수', type: 'number' },
      { name: 'volume_m3', label: '용적(m³)', type: 'number' },
      { name: 'carrier_name', label: '운송사', type: 'text' },
      { name: 'use_yn', label: '사용', type: 'text', optionsFromCode: 'USE_YN', default: 'Y' }
    ],
    listCols: ['vehicle_cd', 'vehicle_no', 'vehicle_type', 'tonnage', 'carrier_name', 'use_yn']
  },
  '/export/dispatch/plan': {
    store: 'dispatch_order',
    keyPath: 'id',
    autoKey: true,
    title: '배차 계획',
    fields: [
      { name: 'dispatch_no', label: '배차번호', type: 'text' },
      { name: 'so_no', label: '영업오더', type: 'text' },
      { name: 'shipment_id', label: '출하ID', type: 'number' },
      { name: 'vehicle_cd', label: '차량', type: 'text', optionsFromStore: { store: 'vehicle_master', valueKey: 'vehicle_cd', labelKey: 'vehicle_no' } },
      { name: 'plan_dt', label: '배차일', type: 'text' },
      { name: 'from_location', label: '출발지', type: 'text' },
      { name: 'to_location', label: '도착지', type: 'text' },
      { name: 'status', label: '상태', type: 'text', optionsFromCode: 'DISPATCH_STATUS', default: 'PLANNED' }
    ],
    listCols: ['dispatch_no', 'so_no', 'vehicle_cd', 'plan_dt', 'from_location', 'to_location', 'status']
  },
  '/export/dispatch/execution': { store: '_dispatch_exec', keyPath: null, title: '배차 실행·실적', customView: 'dispatchExecution' },
  '/export/dispatch/history': { store: '_dispatch_hist', keyPath: null, title: '배차 이력·리포트', customView: 'dispatchHistory' },
  '/export/document': { store: '_export_doc', keyPath: null, title: '수출서류', customView: 'exportDocument' },
  '/export/logistics': {
    store: 'shipment',
    keyPath: 'id',
    autoKey: true,
    title: '물류이력',
    fields: [
      { name: 'so_no', label: '영업오더', type: 'text' },
      { name: 'shipment_dt', label: '출하일', type: 'text' },
      { name: 'customer_cd', label: '거래처', type: 'text', optionsFromStore: { store: 'partner_master', valueKey: 'partner_cd', labelKey: 'partner_name_en' } },
      { name: 'lot_no', label: 'LOT번호', type: 'text' },
      { name: 'item_cd', label: '품목', type: 'text', optionsFromStore: { store: 'item_master', valueKey: 'item_cd', labelKey: 'item_name_en' } },
      { name: 'qty', label: '수량', type: 'number' },
      { name: 'status', label: '상태', type: 'text', optionsFromCode: 'SHIPMENT_STATUS' }
    ],
    listCols: ['so_no', 'shipment_dt', 'customer_cd', 'lot_no', 'item_cd', 'qty', 'status']
  },
  '/system/master/etc': {
    store: 'plant_master',
    keyPath: 'plant_cd',
    title: '기타 기준정보(사업장)',
    fields: [
      { name: 'plant_cd', label: '사업장코드', type: 'text', required: true },
      { name: 'plant_name_en', label: '사업장명(영)', type: 'text' },
      { name: 'site_cd', label: '사이트코드', type: 'text' },
      { name: 'use_yn', label: '사용', type: 'text', optionsFromCode: 'USE_YN', default: 'Y' }
    ],
    listCols: ['plant_cd', 'plant_name_en', 'site_cd', 'use_yn']
  },
  '/system/master/location': {
    store: 'location_master',
    keyPath: ['warehouse_cd', 'location_cd'],
    compoundKey: true,
    title: '로케이션마스터',
    fields: [
      { name: 'warehouse_cd', label: '창고코드', type: 'text', required: true, optionsFromStore: { store: 'warehouse_master', valueKey: 'warehouse_cd', labelKey: 'warehouse_name_en', displayCols: ['warehouse_cd', 'warehouse_name_en'] } },
      { name: 'location_cd', label: '로케이션코드', type: 'text', required: true },
      { name: 'location_name_en', label: '로케이션명(영)', type: 'text' },
      { name: 'zone_cd', label: '구역코드', type: 'text' },
      { name: 'capacity', label: '용량', type: 'number' },
      { name: 'use_yn', label: '사용', type: 'text', optionsFromCode: 'USE_YN', default: 'Y' }
    ],
    listCols: ['warehouse_cd', 'location_cd', 'zone_cd', 'location_name_en', 'capacity', 'use_yn']
  },
  '/material/putaway-strategy': {
    store: 'putaway_strategy',
    keyPath: 'strategy_cd',
    title: '적치전략',
    customView: 'putawayStrategy',
    fields: [
      { name: 'strategy_cd', label: '전략코드', type: 'text', required: true },
      { name: 'strategy_name', label: '전략명', type: 'text' },
      { name: 'warehouse_cd', label: '창고', type: 'text', optionsFromStore: { store: 'warehouse_master', valueKey: 'warehouse_cd', labelKey: 'warehouse_name_en' } },
      { name: 'strategy_type', label: '전략유형', type: 'text', optionsFromCode: 'PUTAWAY_STRATEGY' },
      { name: 'sort_order', label: '적용순서', type: 'number' },
      { name: 'use_yn', label: '사용', type: 'text', optionsFromCode: 'USE_YN', default: 'Y' }
    ],
    listCols: ['strategy_cd', 'strategy_name', 'warehouse_cd', 'strategy_type', 'sort_order', 'use_yn']
  },
  '/system/integration/interface': { store: 'integration_settings', keyPath: 'id', autoKey: true, title: '인터페이스 설정', customView: 'integrationInterface' },
  '/system/integration/autocollect': { store: 'integration_settings', keyPath: 'id', autoKey: true, title: '자동수집 설정', customView: 'integrationAutoCollect' },
  '/system/integration/scan': { store: 'integration_settings', keyPath: 'id', autoKey: true, title: '스캔연동 설정', customView: 'integrationScan' },
  '/traceability/lot': { store: '_lot', keyPath: null, title: 'Lot 추적', customView: 'lotTrace' },
  '/traceability/recall': { store: '_recall', keyPath: null, title: '리콜 시뮬레이션', customView: 'recallSimulation' },
  '/traceability/report': { store: '_trace_report', keyPath: null, title: '추적 리포트', customView: 'traceReport' },
  '/equipment/oee': { store: '_oee', keyPath: null, title: 'OEE/가동률', customView: 'oee' },
  '/equipment/runtime': { store: 'equipment_runtime', keyPath: 'id', autoKey: true, title: '가동/비가동 이력', customView: 'equipmentRuntime' },
  '/equipment/failure': { store: 'equipment_failure', keyPath: 'id', autoKey: true, title: '고장 관리', customView: 'equipmentFailure' },
  '/equipment/history': { store: '_equip_hist', keyPath: null, title: '설비 이력 통합', customView: 'equipmentHistory' },
  '/equipment/pm-schedule': { store: 'pm_schedule', keyPath: 'id', autoKey: true, title: 'PM 스케줄', customView: 'pmSchedule' },
  '/system/audit-log': { store: 'audit_log', keyPath: 'id', autoKey: true, title: '감사추적', customView: 'auditLog' },
  '/quality/spc': { store: '_spc', keyPath: null, title: 'SPC/분석', customView: 'spc' },
  '/quality/coa': { store: 'inspection_result', keyPath: 'id', autoKey: true, title: 'COA/성적서', customView: 'qualityCoa' },
  '/quality/inspection-plan': { store: 'inspection_plan', keyPath: 'id', autoKey: true, title: '검사 계획', customView: 'inspectionPlan' },
  '/quality/hold': { store: 'quality_hold', keyPath: 'id', autoKey: true, title: '품질 보류/해제', customView: 'qualityHold' },
  '/quality/calibration': { store: 'calibration_master', keyPath: 'id', autoKey: true, title: '교정관리', customView: 'calibration' },
  '/report/kpi': { store: '_kpi', keyPath: null, title: 'KPI', customView: 'kpi' },
  '/report/kpi-target': { store: 'kpi_target', keyPath: ['period_type', 'period_key', 'kpi_code'], compoundKey: true, title: 'KPI 목표 관리', customView: 'kpiTarget' },
  '/report/custom': { store: '_custom_report', keyPath: null, title: '사용자 리포트', customView: 'customReport' },
  '/export/shipment': {
    store: 'shipment',
    keyPath: 'id',
    autoKey: true,
    title: '출하관리',
    fields: [
      { name: 'so_no', label: 'SO번호', type: 'text', required: true },
      { name: 'shipment_dt', label: '출하일', type: 'text' },
      { name: 'customer_cd', label: '거래처', type: 'text', optionsFromStore: { store: 'partner_master', valueKey: 'partner_cd', labelKey: 'partner_name_en' } },
      { name: 'lot_no', label: 'LOT', type: 'text' },
      { name: 'item_cd', label: '품목', type: 'text', optionsFromStore: { store: 'item_master', valueKey: 'item_cd', labelKey: 'item_name_en' } },
      { name: 'qty', label: '수량', type: 'number' },
      { name: 'status', label: '상태', type: 'text', optionsFromCode: 'SHIPMENT_STATUS', default: 'DRAFT' },
      { name: 'remark', label: '비고', type: 'text' }
    ],
    listCols: ['so_no', 'shipment_dt', 'customer_cd', 'lot_no', 'item_cd', 'qty', 'status']
  },
  '/export/container': { store: 'container_master', keyPath: 'id', autoKey: true, title: '컨테이너 관리', customView: 'container' },
  '/material/warehouse': {
    store: 'warehouse_transaction',
    keyPath: 'id',
    autoKey: true,
    title: '실시간 입출고',
    customView: 'warehouseInOut',
    fields: [
      { name: 'transaction_no', label: '전표번호', type: 'text' },
      { name: 'transaction_type', label: '구분', type: 'text', optionsFromCode: 'IO_TYPE', default: 'IN' },
      { name: 'warehouse_cd', label: '창고코드', type: 'text', optionsFromStore: { store: 'warehouse_master', valueKey: 'warehouse_cd', labelKey: 'warehouse_name_en' } },
      { name: 'location_cd', label: '로케이션', type: 'text' },
      { name: 'item_cd', label: '품목코드', type: 'text', optionsFromStore: { store: 'item_master', valueKey: 'item_cd', labelKey: 'item_name_en' } },
      { name: 'lot_no', label: 'LOT번호', type: 'text' },
      { name: 'qty', label: '수량', type: 'number' },
      { name: 'transaction_dt', label: '일시', type: 'text' },
      { name: 'ref_type', label: '참조유형', type: 'text', default: '' },
      { name: 'ref_no', label: '참조번호', type: 'text' }
    ],
    listCols: ['transaction_no', 'transaction_type', 'warehouse_cd', 'item_cd', 'lot_no', 'qty', 'transaction_dt']
  }
};
