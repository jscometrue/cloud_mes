/**
 * MES 도움말: 메뉴/화면별 업무 흐름·선행 확인·입력 데이터·이후 업무 (F1 팝업용)
 */
window.MES_Help = (function () {
  'use strict';
  var menuData = { menus: [] };
  var entities = {};

  function setMenuData(data) {
    menuData = data || { menus: [] };
  }

  function setEntities(ent) {
    entities = ent || {};
  }

  function findMenuItem(path) {
    function search(list) {
      for (var i = 0; i < list.length; i++) {
        if (list[i].path === path) return list[i];
        if (list[i].children) {
          var found = search(list[i].children);
          if (found) return found;
        }
      }
      return null;
    }
    return search(menuData.menus || []);
  }

  /**
   * 화면별 상세 도움말: 업무 흐름, 선행 확인, 입력 데이터 요약, 이후 업무
   * path -> { businessFlow: string[], prerequisites: string[], inputDataNote: string, nextTasks: string[] }
   */
  var HELP_DETAIL = {
    '/dashboard': {
      businessFlow: [
        '로그인 후 대시보드에서 영업오더(SO)·생산오더(WO)·생산실적 건수를 확인합니다.',
        '영업오더/생산오더/생산실적 카드를 클릭하면 해당 목록과 공정별 진행 현황을 볼 수 있습니다.',
        '목록에서 행을 선택하면 SO→WO→공정별 완료 여부가 흐름도로 표시됩니다.'
      ],
      prerequisites: [
        '영업오더(SO)·생산오더(WO)·생산실적·공정마스터 데이터가 등록되어 있어야 합니다.',
        '계획/스케줄·작업지시·생산실적 화면에서 선행 데이터를 등록한 후 확인합니다.'
      ],
      inputDataNote: '대시보드는 조회 전용입니다. 데이터 입력은 계획·작업지시·생산실적·입출고 등 해당 화면에서 진행합니다.',
      nextTasks: [
        '미착 SO가 있으면 [계획/스케줄]에서 생산계획을 수립하고 작업지시로 확정합니다.',
        '작업지시가 있으면 [생산실적]에서 실적을 등록합니다.',
        '재고·품질·설비 현황이 이상이면 각 메뉴(자재·품질·설비)에서 조치합니다.'
      ]
    },
    '/production/order': {
      businessFlow: [
        'ERP 또는 계획에서 확정된 영업오더(SO)를 기준으로 작업지시(WO)를 등록합니다.',
        '작업지시 목록에서 [추가]로 신규 지시를 넣거나 기존 행을 클릭해 수정합니다.',
        '품목·계획수량·계획기간·SO연결·상태를 입력하고 저장합니다.',
        '우선순위가 필요한 경우 순서를 조정한 뒤 [저장]합니다.',
        '상태를 DRAFT→RELEASED로 변경하면 현장에서 작업을 시작할 수 있습니다.'
      ],
      prerequisites: [
        '품목마스터에 해당 품목이 등록되어 있어야 합니다.',
        '연결할 영업오더(SO)가 영업오더 마스터에 존재하고, SO번호·라인이 정확한지 확인합니다.',
        '계획/스케줄에서 계획을 생성한 경우 해당 계획의 품목·수량·기간을 확인합니다.',
        '공정마스터·작업장이 등록되어 있으면 공정별 일정 연동에 활용됩니다.'
      ],
      inputDataNote: '작업지시번호·라인·품목·계획수량·단위·계획시작/종료일·SO번호·SO라인·상태(DRAFT/RELEASED/COMPLETED)를 입력합니다. SO연결은 선택이나 연결 시 추적에 필요합니다.',
      nextTasks: [
        '[생산실적] 화면에서 해당 작업지시에 대해 실적(수량·공정·설비·실적일시)을 등록합니다.',
        '실적 등록 시 재고(완제품)가 자동 반영되며, SO 잔량이 차감됩니다.',
        '모든 공정 실적이 반영되면 작업지시 상태를 COMPLETED로 변경할 수 있습니다.'
      ]
    },
    '/production/result': {
      businessFlow: [
        '작업지시(WO)가 RELEASED 상태인 건에 대해 생산실적을 등록합니다.',
        '실적 등록 시 작업지시번호·LOT번호·품목·실적수량·공정·설비·실적일시·상태를 입력합니다.',
        'LOT 관리 품목은 LOT번호를 부여하여 이력 추적이 가능하도록 합니다.',
        '저장하면 재고(창고)와 SO 잔량에 자동 반영됩니다.'
      ],
      prerequisites: [
        '해당 작업지시(WO)가 작업지시 마스터에 존재하고 상태가 RELEASED여야 합니다.',
        '품목마스터에 품목이 등록되어 있고, 공정·설비는 공정마스터·설비마스터에 등록되어 있어야 합니다.',
        '완제품 입고 시 창고·로케이션이 있으면 입고 트랜잭션과 연동할 수 있습니다.'
      ],
      inputDataNote: '작업지시번호·LOT번호·품목·실적수량·단위·실적일시·공정·설비·상태를 입력합니다. LOT는 품목의 lot_yn이 Y인 경우 필수로 부여합니다.',
      nextTasks: [
        '[실시간 재고] 또는 [입출고]에서 완제품 입고/재고가 반영되었는지 확인합니다.',
        '품질 검사가 필요한 공정/품목은 [검사관리]에서 검사 결과를 등록합니다.',
        '[생산이력]에서 LOT별 이력을 조회하고, 출하 시 [입출고]에서 출고 처리합니다.'
      ]
    },
    '/production/history': {
      businessFlow: [
        'LOT번호·품목·기간 등 조건으로 생산실적·이동 이력을 조회합니다.',
        '바코드/LOT로 추적하여 상위·하위 Lot 및 공정 이력을 확인합니다.',
        '필요 시 이력 데이터를 엑셀 등으로 출력합니다.'
      ],
      prerequisites: [
        '생산실적이 등록되어 있어야 이력이 조회됩니다.',
        'LOT 추적을 위해 작업지시·생산실적에 LOT가 입력되어 있어야 합니다.'
      ],
      inputDataNote: '조회 전용 화면입니다. 조건(작업지시번호·LOT·품목·기간 등)으로 필터하여 조회합니다.',
      nextTasks: [
        '이력 이상 시 [작업지시]·[생산실적]에서 원본 데이터를 수정하거나 [감사추적]에서 변경 이력을 확인합니다.',
        '리콜이 필요한 경우 [추적이력 > 리콜 시뮬레이션]에서 영향 범위를 분석합니다.'
      ]
    },
    '/planning/schedule': {
      businessFlow: [
        'ERP에서 수신한 영업오더(SO) 또는 미착 SO 목록을 조회합니다.',
        'SO 미착 건을 펼친 뒤 생산할 SO를 선택하여 계획을 생성합니다.',
        '자동 배분 기능으로 작업장/공정별 부하를 고려해 계획을 할당합니다.',
        '편성 결과를 검토한 뒤 확정하면 작업지시로 반영합니다.',
        '필요 시 일정·우선순위를 수동 조정 후 저장합니다.'
      ],
      prerequisites: [
        '영업오더(SO) 데이터가 등록되어 있어야 합니다.',
        '품목마스터·공정마스터·작업장마스터가 등록되어 있어 부하 계산이 가능해야 합니다.',
        '캘린더(가동일/휴무일)가 설정되어 있으면 일정 계산이 정확해집니다.'
      ],
      inputDataNote: '계획 생성 시 SO번호·품목·수량·계획기간·작업장/공정 할당 등을 입력합니다. 자동 배분 시 기존 실적·표준시간이 반영됩니다.',
      nextTasks: [
        '[생산관리 > 작업지시]에서 확정된 계획을 작업지시로 조회하고, 필요 시 수정 후 RELEASED 처리합니다.',
        '자재 소요가 있으면 [소요계획(MRP)]에서 소요량을 확인하고 발주·입고를 진행합니다.'
      ]
    },
    '/material/warehouse': {
      businessFlow: [
        '입고: 거래유형(IN)·창고·로케이션·품목·LOT·수량·일시·참조(PO/SO 등)를 입력하여 입고 트랜잭션을 등록합니다.',
        '입고 시 [적치 제안]을 사용하면 적치전략에 따라 로케이션이 자동 제안됩니다(구분 IN일 때만 가능).',
        '출고: 거래유형(OUT)·창고·로케이션·품목·LOT·수량·참조(SO/출하지시 등)를 입력하여 출고를 등록합니다. LOT를 비워두면 입고일 기준 FIFO 규칙으로 LOT가 자동 선택됩니다.',
        '입출고 이력을 실시간으로 조회·확인합니다.'
      ],
      prerequisites: [
        '창고마스터·로케이션마스터에 사용할 창고·로케이션이 등록되어 있어야 합니다.',
        '품목마스터에 품목이 등록되어 있어야 합니다.',
        '적치 제안을 쓰려면 [적치전략 관리]에서 전략·규칙이 설정되어 있어야 합니다.',
        '출고 시 참조할 SO·출하지시가 있으면 참조번호를 입력합니다.'
      ],
      inputDataNote: '입출고 시 트랜잭션번호·거래유형(IN/OUT)·창고·로케이션·품목·LOT·수량·일시·ref_type·ref_no를 입력합니다. LOT관리 품목은 LOT를 필수 입력합니다.',
      nextTasks: [
        '[실시간 재고]에서 재고가 정상 반영되었는지 확인합니다.',
        '출고가 생산 투입이면 해당 작업지시/공정 실적과 연계해 관리합니다.',
        '실사·조정이 필요하면 [실시간 재고] 또는 [실사 계획]에서 조정 등록합니다.'
      ]
    },
    '/material/stock': {
      businessFlow: [
        '창고·로케이션·품목·LOT 등 조건으로 실시간 재고를 조회합니다.',
        '안전재고·최대재고 대비 부족/초과 여부를 확인하고 알람을 봅니다.',
        '실사 결과가 있으면 조정 등록으로 장부재고를 실사수량에 맞춥니다.'
      ],
      prerequisites: [
        '창고·로케이션·품목마스터가 등록되어 있어야 합니다.',
        '입출고 트랜잭션이 있으면 재고가 집계됩니다. 품목마스터의 안전재고·최대재고가 설정되어 있으면 알람이 표시됩니다.'
      ],
      inputDataNote: '조회 시 창고·로케이션·품목 등 필터를 선택합니다. 조정 등록 시 창고·로케이션·품목·LOT·조정수량·사유를 입력합니다.',
      nextTasks: [
        '재고 부족 시 [입출고]에서 입고를 진행하거나 [소요계획]에서 발주를 검토합니다.',
        '재고 초과·실사 차이는 조정 등록 후 [입출고 이력]에서 변동을 확인합니다.'
      ]
    },
    '/material/putaway-strategy': {
      businessFlow: [
        '창고별로 적치 전략(고정/구역/무작위)을 등록합니다.',
        '전략에 맞춰 규칙을 추가합니다(품목·품목유형·전체 매칭 → 목표 로케이션/구역/가용공간).',
        '입고 시 [실시간 입출고] 화면에서 적치 제안을 요청하면 이 규칙에 따라 로케이션이 제안됩니다.'
      ],
      prerequisites: [
        '창고마스터·로케이션마스터에 창고·로케이션이 등록되어 있어야 합니다.',
        '품목유형·구역 등 공통코드가 있으면 규칙 설정이 쉽습니다.'
      ],
      inputDataNote: '전략: 전략코드·전략명·창고·전략유형(FIXED/ZONE/RANDOM)·순서. 규칙: 매칭유형(ITEM/ITEM_TYPE/ALL)·대상(로케이션/구역/가용공간)·우선순위를 입력합니다.',
      nextTasks: [
        '[실시간 입출고]에서 입고 등록 시 [적치 제안]으로 제안된 로케이션을 확인하고 반영합니다.'
      ]
    },
    '/material/bom': {
      businessFlow: [
        '완제품(부모품목)별로 자재(자식품목)와 소요량(BOM)을 등록합니다.',
        'BOM 목록에서 추가/수정/삭제로 부모-자식 관계와 qty_per·단위·순서를 관리합니다.',
        '소요계획(MRP)·피킹 등에서 BOM을 참조하여 소요량·피킹 리스트가 산출됩니다.'
      ],
      prerequisites: [
        '부모·자식 품목이 모두 품목마스터에 등록되어 있어야 합니다.',
        '동일 부모-자식 조합은 중복 등록되지 않도록 합니다.'
      ],
      inputDataNote: '부모품목코드·자식품목코드·소요량(qty_per)·단위·순서·사용여부를 입력합니다.',
      nextTasks: [
        '[소요계획(MRP)]에서 BOM을 반영한 소요량을 확인합니다.',
        '[피킹 리스트]에서 출고 시 BOM 기반 피킹 목록을 활용합니다.'
      ]
    },
    '/quality/inspection': {
      businessFlow: [
        '입고검사·공정검사·최종검사 구분에 따라 검사 결과를 등록합니다.',
        'LOT·품목·검사유형·규격·측정값·합격여부·검사일시·검사자를 입력합니다.',
        '검사 결과를 조회하고, 규격(USL/LSL) 대비 이탈 여부를 확인합니다.'
      ],
      prerequisites: [
        '품목마스터·품질규격(quality_spec_master)에 품목·규격(spec_cd)·USL/LSL이 등록되어 있어야 합니다.',
        '검사할 LOT가 생산실적 등에 존재해야 합니다.',
        '검사유형(INCOMING/INPROCESS/FINAL)은 공통코드에 정의되어 있으면 선택이 쉽습니다.'
      ],
      inputDataNote: 'LOT·품목·검사유형·규격코드·측정값·단위·검사일시·합격여부(Y/N)·검사자ID를 입력합니다.',
      nextTasks: [
        '불합격 시 [불량관리]에서 불량 유형·수량을 등록하고, 필요 시 [시정조치(CAR)]를 등록합니다.',
        '품질 보류가 필요하면 [품질 보류/해제]에서 해당 LOT를 Hold 처리합니다.',
        '[SPC/분석]에서 관리도·트렌드를 확인합니다.'
      ]
    },
    '/quality/defect': {
      businessFlow: [
        '불량 발생 시 LOT·품목·불량유형·불량수량·발생일시·공정·처리(재작업/폐기/특채)·비고를 등록합니다.',
        '불량 이력을 조회하고 통계(유형별·공정별)를 확인합니다.',
        '재작업/폐기/특채 처리에 따라 재고·실적에 반영합니다.'
      ],
      prerequisites: [
        '해당 LOT·품목이 생산실적 또는 입출고 등에 존재해야 합니다.',
        '불량유형(DEFECT_TYPE)·처리(DISPOSITION) 공통코드가 등록되어 있으면 선택이 쉽습니다.',
        '공정별 불량 집계를 하려면 공정마스터가 등록되어 있어야 합니다.'
      ],
      inputDataNote: 'LOT·품목·불량유형·불량수량·발생일시·공정·처리(REWORK/SCRAP/USE_AS_IS)·비고를 입력합니다.',
      nextTasks: [
        '원인 분석·재발 방지가 필요하면 [시정조치(CAR)]를 등록하고 조치 이력을 관리합니다.',
        '[SPC/분석]에서 불량률·트렌드를 확인합니다.'
      ]
    },
    '/quality/spc': {
      businessFlow: [
        '품목·규격·기간을 선택하여 검사 데이터를 조회합니다.',
        'X-bar/R 관리도로 관리한계(USL/LSL)·평균·범위를 확인합니다.',
        '서브그룹 크기를 변경하면 관리한계가 재계산됩니다. Rule 위반(1점 이탈 등)을 확인합니다.'
      ],
      prerequisites: [
        '검사 결과(inspection_result)가 일정 기간 이상 등록되어 있어야 합니다.',
        '품질규격에 해당 품목·규격·USL/LSL이 정의되어 있어야 합니다.'
      ],
      inputDataNote: '조회 조건: 품목·규격·시작일·종료일·서브그룹 크기. 데이터 입력은 [검사관리]에서 합니다.',
      nextTasks: [
        'Rule 위반·이탈이 있으면 [시정조치(CAR)]를 검토하고, [검사관리]에서 재검 또는 공정 조치를 진행합니다.'
      ]
    },
    '/quality/car': {
      businessFlow: [
        '불량·이상 등에 대해 CAR 번호·LOT·품목·발생일·내용·원인·조치·상태를 등록합니다.',
        '상태를 OPEN→PROGRESS→CLOSED로 변경하며 조치 이력을 관리합니다.',
        '종료 시 종료일을 입력하고, 재발 방지 조치를 확인합니다.'
      ],
      prerequisites: [
        '관련 LOT·품목이 존재하고, 불량/검사 이력이 있으면 원인 분석 시 참고할 수 있습니다.'
      ],
      inputDataNote: 'CAR번호·LOT·품목·발생일·설명·근본원인·조치내용·상태(OPEN/PROGRESS/CLOSED)·종료일을 입력합니다.',
      nextTasks: [
        '조치 완료 후 [검사관리]·[불량관리]에서 동일 유형 재발 여부를 모니터링합니다.',
        '[SPC/분석]에서 품질 트렌드를 확인합니다.'
      ]
    },
    '/equipment/master': {
      businessFlow: [
        '설비코드·설비명·공정·설비유형·위치·상태·점검주기·보전담당·사용여부를 등록합니다.',
        '공정마스터와 연결하면 공정별 설비 현황·OEE 집계에 활용됩니다.',
        '가동/비가동 이력·보전 이력은 설비코드로 연결됩니다.'
      ],
      prerequisites: [
        '공정마스터에 해당 공정이 등록되어 있으면 공정 연결이 가능합니다.',
        '설비유형·상태 등은 공통코드에 정의되어 있으면 선택이 쉽습니다.'
      ],
      inputDataNote: '설비코드·설비명·공정코드·설비유형·위치·상태·점검주기(일)·보전담당·사용여부를 입력합니다.',
      nextTasks: [
        '[보전관리]에서 점검·보전 계획 및 이력을 등록합니다.',
        '[가동/비가동 이력]에서 설비별 가동/비가동 시간을 등록하고 [OEE/가동률]에서 집계를 확인합니다.',
        '[PM 스케줄]에서 예방보전 일정을 등록합니다.'
      ]
    },
    '/equipment/maintenance': {
      businessFlow: [
        '설비별로 보전유형(예방/수리/부품교체)·계획일·완료일·결과·비고를 등록합니다.',
        '이력을 조회하여 보전 주기·결과를 확인합니다.',
        '예방보전은 PM 스케줄과 연계하여 관리합니다.'
      ],
      prerequisites: [
        '설비마스터에 해당 설비가 등록되어 있어야 합니다.',
        '보전유형·결과는 공통코드(MAINTENANCE_TYPE, MAINT_RESULT)에 정의되어 있으면 좋습니다.'
      ],
      inputDataNote: '설비코드·보전유형(PREVENTIVE/CORRECTIVE/PARTS)·계획일·완료일·결과(OK/NG/REPLACED)·비고를 입력합니다.',
      nextTasks: [
        '[설비 이력 통합]에서 운전·고장·보전을 통합 조회합니다.',
        'OEE 분석 시 비가동 원인으로 보전 이력을 참고합니다.'
      ]
    },
    '/equipment/oee': {
      businessFlow: [
        '기간을 선택하면 설비별 가동률·성능률·양품률·OEE가 표시됩니다.',
        '가동/비가동 이력(equipment_runtime) 데이터를 기반으로 집계됩니다.',
        '이탈이 큰 설비는 보전·공정 개선 대상으로 검토합니다.'
      ],
      prerequisites: [
        '설비마스터가 등록되어 있고, [가동/비가동 이력]에 RUN/DOWN 시간이 등록되어 있어야 합니다.',
        '생산실적과 연계하면 양품률 계산에 반영할 수 있습니다.'
      ],
      inputDataNote: '조회 전용. 기간 선택으로 집계합니다. 가동/비가동 데이터는 [가동/비가동 이력]에서 등록합니다.',
      nextTasks: [
        'OEE가 낮은 설비는 [보전관리]·[고장 관리]에서 원인을 파악하고 [PM 스케줄]로 예방보전을 강화합니다.'
      ]
    },
    '/equipment/pm-schedule': {
      businessFlow: [
        '설비·계획일·보전유형을 입력하여 예방보전(PM) 스케줄을 등록합니다.',
        '기한이 지난 PM은 화면에서 강조되어 알람으로 확인할 수 있습니다.',
        '실제 보전 완료 시 [보전관리]에서 완료일·결과를 등록합니다.'
      ],
      prerequisites: [
        '설비마스터에 설비가 등록되어 있어야 합니다.',
        '보전유형은 공통코드에 정의되어 있으면 선택이 쉽습니다.'
      ],
      inputDataNote: '설비·계획일·보전유형·비고를 입력합니다. 완료 반영은 [보전관리]에서 합니다.',
      nextTasks: [
        '[보전관리]에서 해당 설비·일자로 보전 이력을 등록하고 결과를 입력합니다.'
      ]
    },
    '/system/user': {
      businessFlow: [
        '사용자 ID·이름·부서·직책·이메일·연락처·비밀번호·활성/잠금 여부를 등록·수정합니다.',
        '역할 할당 영역에서 해당 사용자에게 부여할 역할(권한)을 체크하고 저장합니다.',
        '지문 인식이 필요한 경우 지문 등록 후 로그인 시 지문으로 인증할 수 있습니다.'
      ],
      prerequisites: [
        '[권한관리]에서 역할(role)이 등록되어 있어야 역할 할당이 가능합니다.',
        '역할별 메뉴 권한(조회/등록/수정/삭제)이 설정되어 있으면 사용자별 접근 범위가 적용됩니다.'
      ],
      inputDataNote: '사용자ID(필수)·이름·부서·직책·이메일·연락처·비밀번호·활성(Y/N)·잠금(Y/N). 역할은 체크박스로 다중 선택합니다.',
      nextTasks: [
        '저장 후 해당 사용자로 로그인하여 권한이 의도대로 적용되는지 확인합니다.',
        '[사용자 권한 부여] 화면에서 사용자별 역할을 일괄 조회·편집할 수 있습니다.'
      ]
    },
    '/system/auth': {
      businessFlow: [
        '역할(role)을 추가할 때 역할코드·역할명·설명을 입력하고, 코드 표준(ROLE)에서 역할 코드를 선택할 수 있습니다.',
        '메뉴 권한 테이블에서 각 메뉴 경로별로 조회·등록·수정·삭제 권한을 체크합니다.',
        '저장하면 해당 역할을 가진 사용자에게만 선택한 메뉴/기능이 허용됩니다.'
      ],
      prerequisites: [
        '시스템관리 메뉴는 관리자(ADMIN 등)만 접근하도록 설정하는 것이 좋습니다.',
        '코드 표준화에서 code_group=ROLE로 역할 코드를 관리하면 역할 추가 시 선택할 수 있습니다.'
      ],
      inputDataNote: '역할코드(필수)·역할명·설명. 메뉴별 can_view/can_add/can_edit/can_delete를 체크합니다.',
      nextTasks: [
        '[사용자관리] 또는 [사용자 권한 부여]에서 사용자에게 해당 역할을 할당합니다.'
      ]
    },
    '/system/user-role': {
      businessFlow: [
        '사용자 목록과 각 사용자에게 부여된 역할(권한)을 조회합니다.',
        '역할 편집 버튼을 누르면 해당 사용자의 편집 화면으로 이동하여 역할 체크박스를 수정할 수 있습니다.',
        '역할을 변경한 뒤 저장하면 다음 로그인부터 적용됩니다.'
      ],
      prerequisites: [
        '사용자·역할이 [사용자관리]·[권한관리]에서 등록되어 있어야 합니다.'
      ],
      inputDataNote: '조회 및 역할 편집만 가능합니다. 사용자 기본 정보·비밀번호는 [사용자관리]에서 수정합니다.',
      nextTasks: [
        '역할 변경 후 해당 사용자로 로그인하여 메뉴·버튼 접근이 의도대로인지 확인합니다.'
      ]
    },
    '/system/txn-log': {
      businessFlow: [
        '유형(LOGIN/SCREEN/TXN)·사용자·기간 등으로 트랜잭션 로그를 조회합니다.',
        '로그인 성공/실패·화면 접근·데이터 변경 등 이력을 확인합니다.',
        '필요 시 엑셀 등으로 출력하여 보관합니다.'
      ],
      prerequisites: [
        '로그인·화면 이동·일부 트랜잭션에서 MES_DB.addLog가 호출되어야 로그가 쌓입니다.'
      ],
      inputDataNote: '조회 전용. 유형·사용자 필터로 검색합니다.',
      nextTasks: [
        '이상 접근·실패 로그인이 많으면 [사용자관리]에서 잠금·비밀번호 정책을 검토합니다.'
      ]
    },
    '/system/data-upload': {
      businessFlow: [
        '대상 스토어(테이블)를 선택하고, CSV 또는 JSON 파일을 선택한 뒤 [업로드 적용]을 실행합니다.',
        '파일명이 매핑된 스토어명(예: item_master.csv → item_master)과 일치하면 해당 스토어에 데이터가 반영됩니다.',
        '선택 다운로드/전체 다운로드로 기준정보·트랜잭션 데이터를 CSV로 내려받을 수 있습니다.'
      ],
      prerequisites: [
        'CSV는 헤더 행과 데이터 행이 있어야 하며, 컬럼명은 스토어 필드명과 맞춥니다.',
        '기존 데이터와 키가 겹치면 덮어쓰므로, 백업이 필요하면 먼저 다운로드해 두세요.'
      ],
      inputDataNote: '파일: CSV(UTF-8) 또는 JSON. 스토어별 필드명·키 규칙(단일키/복합키)에 맞게 작성합니다.',
      nextTasks: [
        '업로드 후 해당 메뉴(품목마스터·공정마스터 등)에서 데이터가 정상 반영되었는지 확인합니다.'
      ]
    },
    '/system/test-data': {
      businessFlow: [
        '[테스트 데이터 불러오기]로 E2E/교육용 데이터(TEST- 접두사)를 한 번에 적재합니다.',
        '테스트·교육 완료 후 [테스트 데이터 삭제]를 실행하면 TEST- 데이터와 코드 그룹 TEST_E2E만 삭제되고, 시드/실무 데이터는 유지됩니다.'
      ],
      prerequisites: [
        '관리자(ADMIN) 권한이 필요합니다.',
        '삭제는 참조 관계(자식→부모) 순서로 수행되며, 트랜잭션·오더·마스터 순으로 삭제됩니다.'
      ],
      inputDataNote: 'test-data.json에 정의된 스토어별 데이터가 적용됩니다. 매뉴얼은 docs/E2E_TEST_MANUAL.md를 참고하세요.',
      nextTasks: [
        '불러오기 후 docs/E2E_TEST_MANUAL.md의 메뉴별 시나리오대로 각 화면을 점검합니다.',
        '테스트 완료 후 반드시 [테스트 데이터 삭제]로 정리합니다.'
      ]
    },
    '/system/audit-log': {
      businessFlow: [
        '스토어(테이블)·작업자·기간 등으로 CUD(생성/수정/삭제) 이력을 조회합니다.',
        '변경 전(old_value)·변경 후(new_value)·작업자·일시를 확인합니다.',
        'MES_DB.logAudit()이 호출된 구간만 기록됩니다.'
      ],
      prerequisites: [
        '감사 추적이 필요한 화면에서 CUD 시 logAudit을 호출하도록 구현되어 있어야 합니다.'
      ],
      inputDataNote: '조회 전용. 스토어명·작업자 필터로 검색합니다.',
      nextTasks: [
        '오입력·삭제 복구가 필요하면 원본 스토어에서 수동 수정하거나, 백업/업로드로 복원합니다.'
      ]
    },
    '/system/master/item': {
      businessFlow: [
        '품목코드·품목명·품목유형(원자재/반제품/완제품)·등급·단위·규격·LOT관리여부·안전재고·최대재고·리드타임·사용여부를 등록·수정합니다.',
        '다른 화면(작업지시·BOM·검사·입출고 등)에서 품목을 참조하므로, 선행하여 등록합니다.'
      ],
      prerequisites: [
        '품목유형·등급·단위 등은 공통코드 또는 코드 표준에 정의되어 있으면 선택이 쉽습니다.',
        '이미 실적·BOM·입출고 등에서 사용 중인 품목은 삭제하지 않고 사용여부만 N으로 변경하는 것이 안전합니다.'
      ],
      inputDataNote: '품목코드(필수)·품목명·품목유형·등급·단위·규격·LOT관리·안전재고·최대재고·유효기간·리드타임·사용여부.',
      nextTasks: [
        'BOM·품질규격·작업지시·입출고 등에서 해당 품목을 사용할 수 있습니다.'
      ]
    },
    '/system/master/code-standard': {
      businessFlow: [
        '코드그룹(예: ROLE, ITEM_TYPE)·코드·명칭(영/한)·정렬·사용여부·비고를 등록합니다.',
        '석유화학(MDP) 등 산업 기준 코드 체계를 유지하고, 다른 화면에서 옵션으로 참조합니다.',
        '역할(ROLE) 코드는 [권한관리]에서 역할 추가 시 선택 목록으로 사용됩니다.'
      ],
      prerequisites: [
        '코드그룹은 대분류(예: ROLE, ITEM_TYPE)로 통일하여 사용합니다.'
      ],
      inputDataNote: '코드그룹(필수)·코드(필수)·명칭(영/한)·정렬·사용여부·비고.',
      nextTasks: [
        '해당 코드그룹을 참조하는 마스터·화면에서 선택 목록으로 표시됩니다.'
      ]
    },
    '/traceability/lot': {
      businessFlow: [
        'LOT번호·품목·기간 등으로 Lot 이력을 조회합니다.',
        '상위/하위 Lot·공정 이력·자재 이력을 확인하고, 추적 리포트를 출력할 수 있습니다.'
      ],
      prerequisites: [
        '생산실적·입출고 등에서 LOT가 입력되어 있어야 이력이 조회됩니다.'
      ],
      inputDataNote: '조회 전용. LOT·품목·기간 등 조건으로 검색합니다.',
      nextTasks: [
        '리콜 시 [리콜 시뮬레이션]에서 영향 범위를 분석합니다.'
      ]
    },
    '/help': {
      businessFlow: [
        '상단 메뉴에서 [도움말]을 클릭하면 메뉴별 도움말 목록을 볼 수 있습니다.',
        '각 업무 화면(생산관리, 자재, 품질, 설비 등)으로 이동한 뒤 F1 키를 누르면, 해당 화면의 업무 흐름·선행 확인·입력 데이터·이후 업무가 팝업으로 표시됩니다.'
      ],
      prerequisites: ['로그인 후 메인 화면이 보인 상태에서 사용합니다.'],
      inputDataNote: '도움말은 조회 전용입니다. 화면별로 F1을 누르면 입력 항목 설명이 도움말 팝업에 포함됩니다.',
      nextTasks: ['업무 화면을 선택한 뒤 F1을 눌러 상세 도움말을 확인하세요.']
    },
    '/material/cycle-count': {
      businessFlow: [
        '실사 계획을 등록(창고·용도·계획일)한 뒤 [실사 실행]에서 장부재고 대비 실사수량을 입력합니다.',
        '차이가 나는 항목은 조정 등록으로 장부재고를 실사수량에 맞춥니다.',
        '실사 완료 후 재고 조회에서 반영 여부를 확인합니다.'
      ],
      prerequisites: [
        '창고·로케이션·품목이 등록되어 있고, 입출고로 장부재고가 쌓여 있어야 합니다.'
      ],
      inputDataNote: '계획: 창고·용도·계획일. 실행 시 품목·LOT·로케이션·장부재고·실사수량을 입력하고 차이를 조정합니다.',
      nextTasks: [
        '[실시간 재고]에서 조정 반영을 확인하고, 차이 원인 분석이 필요하면 입출고 이력을 검토합니다.'
      ]
    },
    '/material/picking': {
      businessFlow: [
        'SO 또는 출고 지시 건을 기준으로 피킹 리스트를 생성합니다.',
        '피킹 목록에서 품목·수량·창고·로케이션·LOT를 확인하고, [피킹 리스트 인쇄]로 작업자용 리스트를 출력합니다.',
        '피킹 완료 후 [출고 확정] 시 warehouse_transaction OUT 트랜잭션이 생성되고, 출고 수량이 실시간 재고에 반영됩니다.'
      ],
      prerequisites: [
        'sales_order(또는 출하 지시)와 BOM이 등록되어 있어야 피킹 대상이 산출됩니다.',
        '창고·로케이션·품목·LOT별 재고가 warehouse_transaction에 존재해야 합니다.'
      ],
      inputDataNote: 'SO번호·출고지시번호를 기준으로 피킹 리스트를 생성합니다. 필요 시 수량·로케이션·LOT를 조정 후 확정합니다.',
      nextTasks: [
        '피킹·출고 확정 후 [실시간 재고]에서 재고 차감이 정상 반영되었는지 확인합니다.',
        '출하 완료 후 [출하관리] 또는 ERP에서 출하·매출 처리를 진행합니다.'
      ]
    },
    '/material/serial': {
      businessFlow: [
        '시리얼번호(또는 바코드)를 입력하여 해당 시리얼의 입고·이동·출고 이력을 시간순으로 조회합니다.',
        '필요 시 품목코드 조건을 함께 입력하여 특정 품목의 시리얼만 필터링합니다.',
        '마지막 행 기준 현재 수량을 확인하여 재고 상태(보유/출고완료)를 파악합니다.'
      ],
      prerequisites: [
        'warehouse_transaction에 serial_no 필드가 저장되도록 입출고·피킹·생산실적 단계에서 시리얼이 등록되어 있어야 합니다.'
      ],
      inputDataNote: '시리얼번호(필수)와 선택적으로 품목코드를 입력합니다. 조회 결과에서 입고/출고/이동 유형, 창고·로케이션·LOT·수량 변화를 확인합니다.',
      nextTasks: [
        '리콜·클레임 대응 시 해당 시리얼의 출고처·입고·사용 이력을 기반으로 영향 범위를 분석합니다.',
        '시리얼 재고 정리가 필요하면 [실시간 입출고] 또는 조정 기능으로 실제 재고와 맞춥니다.'
      ]
    },
    '/quality/coa': {
      businessFlow: [
        '품목·LOT·규격을 선택하여 검사 결과와 규격 정보를 기반으로 COA(성적서)를 생성합니다.',
        'COA 미리보기 영역에서 고객사 제출용 양식을 확인합니다.',
        '브라우저 인쇄 기능으로 PDF로 저장하거나 직접 인쇄합니다.'
      ],
      prerequisites: [
        'inspection_result에 해당 LOT·품목·규격의 검사 결과가 등록되어 있어야 합니다.',
        'quality_spec_master에 품목·규격별 허용범위(USL/LSL)·단위 등이 정의되어 있어야 합니다.'
      ],
      inputDataNote: '필터에서 품목·LOT·규격을 선택합니다. COA 생성은 화면에서 선택한 조건에 해당하는 검사 결과만 포함합니다.',
      nextTasks: [
        '생성된 COA를 PDF로 저장하여 고객사·규제기관 제출 자료로 활용합니다.',
        '규격 이탈이나 특이점이 있으면 [불량관리]·[시정조치(CAR)]에서 조치를 등록합니다.'
      ]
    },
    '/export/container': {
      businessFlow: [
        '수출·물류에 사용하는 컨테이너 번호·유형·상태 등을 등록·수정합니다.',
        '출하건과 컨테이너를 매핑하여 컨테이너 단위 선적 관리를 준비합니다(연계 로직 확장 시 사용).'
      ],
      prerequisites: [
        '수출·출하 프로세스에서 컨테이너 단위 관리가 필요할 때 컨테이너 마스터를 선행 등록하는 것이 좋습니다.'
      ],
      inputDataNote: 'container_no(컨테이너번호), 유형, 용도, 상태, 비고 등을 등록합니다.',
      nextTasks: [
        '[출하관리]와 연계하면 출하건을 컨테이너에 배정하고, 컨테이너 단위 선적·통관 이력을 관리할 수 있습니다.'
      ]
    }
  };

  /** 위 상세 도움말에 없는 경로는 부모 또는 기본 메시지 사용 */
  function getDetail(path) {
    if (HELP_DETAIL[path]) return HELP_DETAIL[path];
    var parent = path.replace(/\/[^/]+$/, '') || '/';
    if (parent && parent !== path && HELP_DETAIL[parent]) return HELP_DETAIL[parent];
    return {
      businessFlow: ['해당 화면에서 메뉴를 선택한 뒤, 목록 조회·추가·수정·삭제로 데이터를 관리합니다.'],
      prerequisites: ['관련 기준정보(마스터)가 시스템관리 또는 해당 메뉴에서 등록되어 있어야 합니다.'],
      inputDataNote: '화면에 표시된 입력 항목을 필수부터 순서대로 입력합니다. 코드 항목은 공통코드/코드표준에서 선택할 수 있습니다.',
      nextTasks: ['저장 후 연관 화면(다음 업무)에서 반영 여부를 확인하고, 필요 시 다음 단계 업무를 진행합니다.']
    };
  }

  /** 현재 경로에 대한 도움말(업무 흐름·선행·입력·이후 업무 포함) */
  function getHelpForPath(path) {
    var item = findMenuItem(path);
    var entity = entities[path];
    var title = (entity && entity.title) ? entity.title : (item && item.name) ? item.name : path;
    var screenDescription = (entity && entity.title) ? (item && item.name ? item.name + ' 화면입니다. ' : '') : '';
    var detail = getDetail(path);
    if (detail.screenDescription) screenDescription += detail.screenDescription;
    var functions = (item && item.functions && item.functions.length) ? item.functions : [];
    var fields = [];
    if (entity && entity.fields && entity.fields.length) {
      entity.fields.forEach(function (f) {
        fields.push({
          name: f.name,
          label: f.label || f.name,
          description: (f.label || f.name) + (f.required ? ' (필수)' : '') + (f.optionsFromCode ? ' · 공통코드: ' + f.optionsFromCode : '') + (f.optionsFromStore ? ' · 마스터: ' + (f.optionsFromStore.store || '') : '')
        });
      });
    }
    return {
      path: path,
      title: title,
      screenDescription: screenDescription || ('이 화면에서 ' + (functions.length ? '아래 기능을 사용할 수 있습니다.' : '데이터를 조회·등록·수정할 수 있습니다.')),
      businessFlow: detail.businessFlow || [],
      prerequisites: detail.prerequisites || [],
      inputDataNote: detail.inputDataNote || '',
      nextTasks: detail.nextTasks || [],
      functions: functions,
      fields: fields
    };
  }

  /** 도움말 메뉴 페이지용: 모든 메뉴·하위 메뉴 목록(계층) */
  function getAllHelpItems() {
    var out = [];
    function walk(list, parentName) {
      (list || []).forEach(function (m) {
        if (m.path && m.path !== '/help') {
          out.push({
            path: m.path,
            name: m.name,
            parentName: parentName,
            functions: m.functions || []
          });
        }
        if (m.children && m.children.length) walk(m.children, m.name || parentName);
      });
    }
    walk(menuData.menus || [], null);
    return out;
  }

  return {
    setMenuData: setMenuData,
    setEntities: setEntities,
    getHelpForPath: getHelpForPath,
    getAllHelpItems: getAllHelpItems
  };
})();
