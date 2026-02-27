/**
 * MES 커스텀 뷰: 재고 집계, Lot 추적, OEE, SPC, KPI, 추적리포트, 사용자리포트
 */
window.MES_MesViews = (function () {
  'use strict';

  function renderStockView(container) {
    container.innerHTML = '';
    var wrap = document.createElement('div');
    wrap.className = 'list-view';
    var head = document.createElement('div');
    head.className = 'list-view-header';
    var h2 = document.createElement('h2');
    h2.textContent = '실시간 재고';
    head.appendChild(h2);
    var btnAdjust = document.createElement('button');
    btnAdjust.type = 'button';
    btnAdjust.className = 'btn-add';
    btnAdjust.textContent = '조정 등록';
    head.appendChild(btnAdjust);
    wrap.appendChild(head);
    var filterDiv = document.createElement('div');
    filterDiv.className = 'form-field';
    filterDiv.style.marginBottom = '12px';
    filterDiv.innerHTML = '<label>창고용도</label><select id="stockPurpose"><option value="">전체</option><option value="PRODUCTION">생산창고</option><option value="LOGISTICS">물류창고</option></select> ' +
      '<label>창고</label><select id="stockWhCd"><option value="">전체</option></select> ' +
      '<label>로케이션</label><input type="text" id="stockLocCd" placeholder="로케이션" style="width:90px" /> ' +
      '<label>품목</label><input type="text" id="stockItemCd" placeholder="품목코드" /> ' +
      '<label><input type="checkbox" id="stockShowLoc" checked /> 로케이션별 표시</label> ' +
      '<button type="button" class="btn-save" id="stockFilterBtn">조회</button>';
    wrap.appendChild(filterDiv);
    var tableWrap = document.createElement('div');
    tableWrap.className = 'table-wrap';
    var table = document.createElement('table');
    table.className = 'data-table';
    table.innerHTML = '<thead><tr><th>창고</th><th>로케이션</th><th>품목코드</th><th>품목명</th><th>LOT</th><th>재고수량</th><th>단위</th><th>안전재고</th><th>알람</th></tr></thead><tbody id="stockTbody">로딩 중...</tbody>';
    tableWrap.appendChild(table);
    wrap.appendChild(tableWrap);
    container.appendChild(wrap);

    var stockAgg = [];
    var itemMap = {};
    var whList = [];

    function runStock() {
      var purposeVal = (document.getElementById('stockPurpose') && document.getElementById('stockPurpose').value) || '';
      var whCd = (document.getElementById('stockWhCd') && document.getElementById('stockWhCd').value) || '';
      var locCd = (document.getElementById('stockLocCd') && document.getElementById('stockLocCd').value) || '';
      var itemCd = (document.getElementById('stockItemCd') && document.getElementById('stockItemCd').value) || '';
      var arr = stockAgg.filter(function (r) {
        if (purposeVal) {
          var wh = whList.find(function (w) { return w.warehouse_cd === r.warehouse_cd; });
          if (!wh || (wh.warehouse_purpose || '') !== purposeVal) return false;
        }
        if (whCd && r.warehouse_cd !== whCd) return false;
        if (locCd && (r.location_cd || '').indexOf(locCd) < 0) return false;
        if (itemCd && (r.item_cd || '').indexOf(itemCd) !== 0) return false;
        return true;
      });
      var tbody = document.getElementById('stockTbody');
      if (!tbody) return;
      tbody.innerHTML = '';
      arr.forEach(function (r) {
        var item = itemMap[r.item_cd] || {};
        var safety = item.safety_stock != null ? Number(item.safety_stock) : null;
        var alarm = '';
        if (safety != null && r.qty < safety && r.qty > 0) alarm = '부족';
        else if (safety != null && r.qty < 0) alarm = '마이너스';
        var tr = document.createElement('tr');
        tr.dataset.wh = r.warehouse_cd || '';
        tr.dataset.item = r.item_cd || '';
        tr.dataset.lot = r.lot_no || '';
        tr.dataset.loc = r.location_cd || '';
        tr.dataset.qty = r.qty;
        tr.innerHTML = '<td>' + (r.warehouse_cd || '') + '</td><td>' + (r.location_cd || '-') + '</td><td>' + (r.item_cd || '') + '</td><td>' + (item.item_name_en || '') + '</td><td>' + (r.lot_no || '-') + '</td><td>' + r.qty + '</td><td>' + (r.uom || '') + '</td><td>' + (safety != null ? safety : '-') + '</td><td>' + alarm + '</td>';
        if (alarm) tr.style.backgroundColor = 'rgba(200,80,80,0.15)';
        tbody.appendChild(tr);
      });
      if (arr.length === 0) tbody.innerHTML = '<tr><td colspan="9">재고 데이터가 없습니다.</td></tr>';
    }

    function openAdjustForm(warehouseCd, itemCd, lotNo, currentQty) {
      var overlay = document.createElement('div');
      overlay.className = 'stock-adjust-overlay';
      overlay.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.6);display:flex;align-items:center;justify-content:center;z-index:1000;';
      var panel = document.createElement('div');
      panel.className = 'form-view';
      panel.style.cssText = 'background:#111;padding:20px;border:1px solid #333;min-width:320px;';
      panel.innerHTML = '<h3>재고 조정</h3>' +
        '<div class="form-field"><label>창고</label><select id="adjWhCd"></select></div>' +
        '<div class="form-field"><label>품목</label><select id="adjItemCd"></select></div>' +
        '<div class="form-field"><label>LOT</label><input type="text" id="adjLotNo" placeholder="LOT (선택)" /></div>' +
        '<div class="form-field"><label>현재 재고</label><input type="text" id="adjCurrentQty" readonly /></div>' +
        '<div class="form-field"><label>구분</label><select id="adjType"><option value="IN">입고(증가)</option><option value="OUT">출고(감소)</option></select></div>' +
        '<div class="form-field"><label>조정 수량</label><input type="number" id="adjQty" min="0.0001" step="any" /></div>' +
        '<div class="form-actions"><button type="button" class="btn-save" id="adjSave">저장</button><button type="button" class="btn-cancel" id="adjCancel">취소</button></div>';
      overlay.appendChild(panel);
      document.body.appendChild(overlay);

      function fillSelect(id, list, valueKey, labelKey, selected) {
        var sel = document.getElementById(id);
        if (!sel) return;
        sel.innerHTML = '';
        list.forEach(function (row) {
          var o = document.createElement('option');
          o.value = row[valueKey] != null ? row[valueKey] : '';
          o.textContent = (row[labelKey] || o.value);
          if (selected != null && o.value === selected) o.selected = true;
          sel.appendChild(o);
        });
      }
      fillSelect('adjWhCd', whList, 'warehouse_cd', 'warehouse_name_en', warehouseCd);
      var itemList = Object.keys(itemMap).map(function (k) { return itemMap[k]; });
      fillSelect('adjItemCd', itemList, 'item_cd', 'item_name_en', itemCd);
      document.getElementById('adjLotNo').value = lotNo || '';
      document.getElementById('adjCurrentQty').value = currentQty != null ? currentQty : '';

      document.getElementById('adjCancel').onclick = function () { overlay.remove(); };
      document.getElementById('adjSave').onclick = function () {
        var wh = document.getElementById('adjWhCd').value;
        var item = document.getElementById('adjItemCd').value;
        var lot = document.getElementById('adjLotNo').value || '';
        var type = document.getElementById('adjType').value;
        var qty = parseFloat(document.getElementById('adjQty').value, 10);
        if (!wh || !item || !qty || qty <= 0) { alert('창고, 품목, 수량을 입력하세요.'); return; }
        var txNo = 'ADJ-' + new Date().toISOString().slice(0, 10).replace(/-/g, '') + '-' + Date.now().toString(36).slice(-4);
        var rec = {
          transaction_no: txNo,
          transaction_type: type,
          warehouse_cd: wh,
          location_cd: '',
          item_cd: item,
          lot_no: lot,
          qty: qty,
          transaction_dt: new Date().toISOString().slice(0, 19).replace('T', ' '),
          ref_type: 'ADJUST',
          ref_no: 'STOCK'
        };
        window.MES_DB.put('warehouse_transaction', rec).then(function () {
          overlay.remove();
          loadStock();
        });
      };
    }

    function loadStock() {
      Promise.all([
        window.MES_DB.getAll('warehouse_transaction'),
        window.MES_DB.getAll('item_master'),
        window.MES_DB.getAll('warehouse_master')
      ]).then(function (res) {
        var rows = res[0] || [], items = res[1] || [], whs = res[2] || [];
        whList = whs;
        itemMap = (items || []).reduce(function (acc, i) { acc[i.item_cd] = i; return acc; }, {});
        var showLoc = document.getElementById('stockShowLoc') && document.getElementById('stockShowLoc').checked;
        var aggRows = (window.MES_WMS && window.MES_WMS.aggregateStock ? window.MES_WMS.aggregateStock(rows) : []).map(function (r) {
          return {
            warehouse_cd: r.warehouse_cd,
            location_cd: showLoc ? (r.location_cd || '') : '',
            item_cd: r.item_cd,
            lot_no: r.lot_no || '-',
            qty: r.qty,
            uom: (itemMap[r.item_cd] && itemMap[r.item_cd].uom) || ''
          };
        });
        // showLoc=false 인 경우 로케이션별 집계를 다시 합산
        if (!showLoc) {
          var agg2 = {};
          aggRows.forEach(function (r) {
            var k = (r.warehouse_cd || '') + '|' + (r.item_cd || '') + '|' + (r.lot_no || '');
            if (!agg2[k]) agg2[k] = { warehouse_cd: r.warehouse_cd, location_cd: '', item_cd: r.item_cd, lot_no: r.lot_no || '-', qty: 0, uom: r.uom };
            agg2[k].qty += r.qty;
          });
          stockAgg = Object.keys(agg2).map(function (k) { return agg2[k]; });
        } else {
          stockAgg = aggRows;
        }
        var whSel = document.getElementById('stockWhCd');
        var purposeVal = (document.getElementById('stockPurpose') && document.getElementById('stockPurpose').value) || '';
        if (whSel) {
          whSel.innerHTML = '<option value="">전체</option>';
          whs.filter(function (w) { return !purposeVal || (w.warehouse_purpose || '') === purposeVal; }).forEach(function (w) {
            var o = document.createElement('option');
            o.value = w.warehouse_cd;
            o.textContent = (w.warehouse_name_en || w.warehouse_cd) + (w.warehouse_purpose ? ' [' + (w.warehouse_purpose === 'PRODUCTION' ? '생산' : '물류') + ']' : '');
            whSel.appendChild(o);
          });
        }
        runStock();
      }).catch(function () {
        var tbody = document.getElementById('stockTbody');
        if (tbody) tbody.innerHTML = '<tr><td colspan="8">조회 실패</td></tr>';
      });
    }

    document.getElementById('stockFilterBtn').addEventListener('click', runStock);
    document.getElementById('stockShowLoc').addEventListener('change', loadStock);
    document.getElementById('stockPurpose').addEventListener('change', loadStock);
    btnAdjust.addEventListener('click', function () { openAdjustForm(null, null, null, null); });
    loadStock();
  }

  /** 적치 규칙에 따른 입고 로케이션 제안 (WMS 논문: 고정/구역/무작위) */
  function suggestPutawayLocation(warehouse_cd, item_cd, qty) {
    return Promise.all([
      window.MES_DB.getAll('putaway_strategy'),
      window.MES_DB.getAll('putaway_rule'),
      window.MES_DB.getAll('item_master'),
      window.MES_DB.getAll('location_master'),
      window.MES_DB.getAll('warehouse_transaction')
    ]).then(function (res) {
      var strategies = (res[0] || []).filter(function (s) { return (s.warehouse_cd || '') === warehouse_cd && (s.use_yn || 'Y') === 'Y'; }).sort(function (a, b) { return (a.sort_order || 0) - (b.sort_order || 0); });
      var rules = (res[1] || []).filter(function (r) { return (r.use_yn || 'Y') === 'Y'; }).sort(function (a, b) { return (a.rule_sequence || 0) - (b.rule_sequence || 0); });
      var itemMap = (res[2] || []).reduce(function (acc, i) { acc[i.item_cd] = i; return acc; }, {});
      var locations = (res[3] || []).filter(function (loc) { return (loc.warehouse_cd || '') === warehouse_cd && (loc.use_yn || 'Y') === 'Y'; });
      var txs = res[4] || [];
      var item = itemMap[item_cd];
      var item_type = item && item.item_type ? item.item_type : '';
      var stockByLoc = {};
      txs.forEach(function (r) {
        if ((r.warehouse_cd || '') !== warehouse_cd) return;
        var loc = r.location_cd || '_';
        if (!stockByLoc[loc]) stockByLoc[loc] = 0;
        var sign = (r.transaction_type === 'IN' || r.transaction_type === 'INBOUND') ? 1 : -1;
        stockByLoc[loc] += (Number(r.qty) || 0) * sign;
      });
      for (var s = 0; s < strategies.length; s++) {
        var strat = strategies[s];
        var ruleList = rules.filter(function (r) { return (r.strategy_cd || '') === (strat.strategy_cd || ''); });
        for (var rr = 0; rr < ruleList.length; rr++) {
          var rule = ruleList[rr];
          var match = false;
          if ((rule.match_type || '') === 'ITEM' && (rule.match_item_cd || '') === item_cd) match = true;
          else if ((rule.match_type || '') === 'ITEM_TYPE' && (rule.match_item_type || '') === item_type) match = true;
          else if ((rule.match_type || '') === 'ALL') match = true;
          if (!match) continue;
          if ((rule.target_type || '') === 'LOCATION' && rule.target_location_cd) {
            var locExists = locations.some(function (l) { return (l.location_cd || '') === (rule.target_location_cd || ''); });
            if (locExists) return Promise.resolve({ location_cd: rule.target_location_cd, message: '고정적치: ' + rule.target_location_cd });
          }
          if ((rule.target_type || '') === 'ZONE' && rule.target_zone_cd) {
            var zoneLocs = locations.filter(function (l) { return (l.zone_cd || '') === (rule.target_zone_cd || ''); });
            if (zoneLocs.length) {
              zoneLocs.sort(function (a, b) { return (stockByLoc[b.location_cd] || 0) - (stockByLoc[a.location_cd] || 0); });
              return Promise.resolve({ location_cd: zoneLocs[0].location_cd, message: '구역 ' + rule.target_zone_cd + ': ' + zoneLocs[0].location_cd });
            }
          }
          if ((rule.target_type || '') === 'RANDOM' && locations.length) {
            var emptyFirst = locations.slice().sort(function (a, b) { return (stockByLoc[a.location_cd] || 0) - (stockByLoc[b.location_cd] || 0); });
            return Promise.resolve({ location_cd: emptyFirst[0].location_cd, message: '가용공간: ' + emptyFirst[0].location_cd });
          }
        }
      }
      if (locations.length) return Promise.resolve({ location_cd: locations[0].location_cd, message: '기본: ' + locations[0].location_cd });
      return Promise.resolve({ location_cd: '', message: '적치 규칙 또는 로케이션이 없습니다.' });
    });
  }

  function renderWarehouseInOutView(container) {
    container.innerHTML = '';
    var wrap = document.createElement('div');
    wrap.className = 'list-view';
    var h2 = document.createElement('h2');
    h2.textContent = '실시간 입출고';
    wrap.appendChild(h2);
    var p = document.createElement('p');
    p.className = 'text-secondary';
    p.textContent = '입고/출고 등록·조회, SO·작업지시 연동, 로케이션·엑셀 다운로드';
    wrap.appendChild(p);
    var filterDiv = document.createElement('div');
    filterDiv.className = 'form-field';
    filterDiv.style.cssText = 'margin-bottom:12px;display:flex;flex-wrap:wrap;gap:12px;align-items:center;';
    filterDiv.innerHTML = '<label>시작일</label><input type="date" id="wioFrom" /> <label>종료일</label><input type="date" id="wioTo" /> ' +
      '<label>창고용도</label><select id="wioPurpose"><option value="">전체</option><option value="PRODUCTION">생산창고</option><option value="LOGISTICS">물류창고</option></select> ' +
      '<label>구분</label><select id="wioType"><option value="">전체</option><option value="IN">입고</option><option value="OUT">출고</option><option value="INBOUND">입고</option><option value="OUTBOUND">출고</option></select> ' +
      '<label>창고</label><select id="wioWh"><option value="">전체</option></select> ' +
      '<label>품목</label><input type="text" id="wioItem" placeholder="품목" style="width:90px" /> ' +
      '<label>참조</label><input type="text" id="wioRef" placeholder="SO/ref_no" style="width:100px" /> ' +
      '<button type="button" class="btn-save" id="wioFilter">조회</button> ' +
      '<button type="button" class="btn-add" id="wioAdd">추가</button> ' +
      '<button type="button" class="btn-save" id="wioExcel">엑셀 다운로드</button>';
    wrap.appendChild(filterDiv);
    var tableWrap = document.createElement('div');
    tableWrap.className = 'table-wrap';
    tableWrap.innerHTML = '<table class="data-table"><thead><tr><th>전표</th><th>구분</th><th>창고</th><th>로케이션</th><th>품목</th><th>LOT</th><th>수량</th><th>일시</th><th>참조유형</th><th>참조번호</th></tr></thead><tbody id="wioTbody"></tbody></table>';
    wrap.appendChild(tableWrap);
    var formPanel = document.createElement('div');
    formPanel.id = 'wioFormPanel';
    formPanel.style.cssText = 'display:none;margin-top:16px;border:1px solid var(--border-color);padding:16px;';
    formPanel.innerHTML = '<h4>입출고 등록</h4>' +
      '<div class="form-field"><label>구분</label><select id="wioFType"><option value="IN">입고</option><option value="OUT">출고</option></select></div>' +
      '<div class="form-field"><label>창고</label><select id="wioFWh"></select></div>' +
      '<div class="form-field"><label>로케이션</label><input type="text" id="wioFLoc" placeholder="로케이션코드" /><button type="button" class="btn-save" id="wioFSuggest" style="margin-left:6px">적치 제안</button></div>' +
      '<div class="form-field"><label>품목</label><select id="wioFItem"></select></div>' +
      '<div class="form-field"><label>LOT</label><input type="text" id="wioFLot" placeholder="LOT (선택)" /></div>' +
      '<div class="form-field"><label>수량</label><input type="number" id="wioFQty" min="0.0001" step="any" /></div>' +
      '<div class="form-field"><label>참조유형</label><select id="wioFRefType"><option value="">-</option><option value="SO">SO</option><option value="PO">PO</option><option value="WO">작업지시</option><option value="ADJUST">실사조정</option></select></div>' +
      '<div class="form-field"><label>참조번호</label><input type="text" id="wioFRefNo" placeholder="SO번호 등" /></div>' +
      '<div class="form-actions"><button type="button" class="btn-save" id="wioFSave">저장</button><button type="button" class="btn-cancel" id="wioFCancel">취소</button></div>';
    wrap.appendChild(formPanel);
    container.appendChild(wrap);

    var today = new Date().toISOString().slice(0, 10);
    document.getElementById('wioFrom').value = today;
    document.getElementById('wioTo').value = today;
    var txList = [];

    function load() {
      Promise.all([window.MES_DB.getAll('warehouse_transaction'), window.MES_DB.getAll('warehouse_master'), window.MES_DB.getAll('item_master')]).then(function (res) {
        var list = res[0] || [], whs = res[1] || [], items = res[2] || [];
        var from = document.getElementById('wioFrom').value || '';
        var to = document.getElementById('wioTo').value || '';
        var purposeVal = document.getElementById('wioPurpose').value || '';
        var typeVal = document.getElementById('wioType').value || '';
        var whVal = document.getElementById('wioWh').value || '';
        var itemVal = document.getElementById('wioItem').value || '';
        var refVal = document.getElementById('wioRef').value || '';
        txList = list.filter(function (r) {
          var dt = (r.transaction_dt || '').toString().substring(0, 10);
          if (from && dt < from) return false;
          if (to && dt > to) return false;
          if (typeVal && (r.transaction_type || '') !== typeVal) return false;
          if (purposeVal) { var wh = whs.find(function (w) { return w.warehouse_cd === r.warehouse_cd; }); if (!wh || (wh.warehouse_purpose || '') !== purposeVal) return false; }
          if (whVal && (r.warehouse_cd || '') !== whVal) return false;
          if (itemVal && (r.item_cd || '').indexOf(itemVal) < 0) return false;
          if (refVal && ((r.ref_no || '') + (r.ref_type || '')).indexOf(refVal) < 0) return false;
          return true;
        });
        txList.sort(function (a, b) { return (b.transaction_dt || '').localeCompare(a.transaction_dt || ''); });

        var whSel = document.getElementById('wioWh');
        var purposeVal = document.getElementById('wioPurpose').value || '';
        whSel.innerHTML = '<option value="">전체</option>';
        whs.filter(function (w) { return !purposeVal || (w.warehouse_purpose || '') === purposeVal; }).forEach(function (w) { var o = document.createElement('option'); o.value = w.warehouse_cd; o.textContent = (w.warehouse_name_en || w.warehouse_cd) + (w.warehouse_purpose ? ' [' + (w.warehouse_purpose === 'PRODUCTION' ? '생산' : '물류') + ']' : ''); whSel.appendChild(o); });

        var tbody = document.getElementById('wioTbody');
        tbody.innerHTML = '';
        txList.slice(0, 200).forEach(function (r) {
          var tr = document.createElement('tr');
          tr.innerHTML = '<td>' + (r.transaction_no || '') + '</td><td>' + (r.transaction_type || '') + '</td><td>' + (r.warehouse_cd || '') + '</td><td>' + (r.location_cd || '-') + '</td><td>' + (r.item_cd || '') + '</td><td>' + (r.lot_no || '-') + '</td><td>' + (r.qty != null ? r.qty : '') + '</td><td>' + ((r.transaction_dt || '').toString().substring(0, 16)) + '</td><td>' + (r.ref_type || '-') + '</td><td>' + (r.ref_no || '-') + '</td>';
          tbody.appendChild(tr);
        });
        if (txList.length === 0) tbody.innerHTML = '<tr><td colspan="10">데이터가 없습니다.</td></tr>';
      });
    }

    function openForm() {
      document.getElementById('wioFormPanel').style.display = 'block';
      var whSel = document.getElementById('wioFWh'), itemSel = document.getElementById('wioFItem');
      window.MES_DB.getAll('warehouse_master').then(function (whs) {
        whSel.innerHTML = '<option value="">선택</option>';
        whs.forEach(function (w) { var o = document.createElement('option'); o.value = w.warehouse_cd; o.textContent = w.warehouse_name_en || w.warehouse_cd; whSel.appendChild(o); });
      });
      window.MES_DB.getAll('item_master').then(function (items) {
        itemSel.innerHTML = '<option value="">선택</option>';
        items.forEach(function (i) { var o = document.createElement('option'); o.value = i.item_cd; o.textContent = (i.item_name_en || i.item_cd) + ' (' + (i.item_cd || '') + ')'; itemSel.appendChild(o); });
      });
      document.getElementById('wioFLoc').value = '';
      document.getElementById('wioFLot').value = '';
      document.getElementById('wioFQty').value = '';
      document.getElementById('wioFRefType').value = '';
      document.getElementById('wioFRefNo').value = '';
    }

    document.getElementById('wioAdd').addEventListener('click', openForm);
    document.getElementById('wioFilter').addEventListener('click', load);
    document.getElementById('wioFSave').addEventListener('click', function () {
      var type = document.getElementById('wioFType').value;
      var wh = document.getElementById('wioFWh').value;
      var item = document.getElementById('wioFItem').value;
      var qty = parseFloat(document.getElementById('wioFQty').value, 10);
      var lot = (document.getElementById('wioFLot') && document.getElementById('wioFLot').value) || '';
      if (!wh || !item || !qty || qty <= 0) { alert('창고, 품목, 수량을 입력하세요.'); return; }
      var refType = document.getElementById('wioFRefType').value || '';
      var refNo = document.getElementById('wioFRefNo').value || '';
      var loc = document.getElementById('wioFLoc').value || '';
      var baseTxNo = (type === 'IN' ? 'IN' : 'OUT') + '-' + new Date().toISOString().slice(0, 10).replace(/-/g, '') + '-' + Date.now().toString(36).slice(-4);
      var now = new Date().toISOString().slice(0, 19).replace('T', ' ');

      if (type === 'IN') {
        var recIn = {
          transaction_no: baseTxNo,
          transaction_type: type,
          warehouse_cd: wh,
          location_cd: loc,
          item_cd: item,
          lot_no: lot,
          qty: qty,
          transaction_dt: now,
          ref_type: refType,
          ref_no: refNo
        };
        window.MES_DB.put('warehouse_transaction', recIn).then(function () {
          document.getElementById('wioFormPanel').style.display = 'none';
          load();
        });
      } else {
        // OUT: LOT 미입력 시 FIFO로 LOT 자동 선택
        var promise = Promise.resolve(lot);
        if (!lot && window.MES_WMS && window.MES_WMS.pickSingleLotByFifo) {
          promise = window.MES_WMS.pickSingleLotByFifo(wh, item).then(function (info) {
            if (!info) {
              alert('해당 창고/품목의 재고가 없어 출고할 수 없습니다.');
              return null;
            }
            return info.lot_no || '';
          });
        }
        promise.then(function (finalLot) {
          if (finalLot === null) return;
          var recOut = {
            transaction_no: baseTxNo,
            transaction_type: type,
            warehouse_cd: wh,
            location_cd: loc,
            item_cd: item,
            lot_no: finalLot,
            qty: qty,
            transaction_dt: now,
            ref_type: refType,
            ref_no: refNo
          };
          window.MES_DB.put('warehouse_transaction', recOut).then(function () {
            document.getElementById('wioFormPanel').style.display = 'none';
            load();
          });
        });
      }
    });
    document.getElementById('wioFCancel').addEventListener('click', function () { document.getElementById('wioFormPanel').style.display = 'none'; });
    document.getElementById('wioFSuggest').addEventListener('click', function () {
      var type = document.getElementById('wioFType').value;
      var wh = document.getElementById('wioFWh').value;
      var item = document.getElementById('wioFItem').value;
      var qty = parseFloat(document.getElementById('wioFQty').value, 10) || 0;
      if (type !== 'IN') { alert('입고(IN)일 때만 적치 제안을 사용할 수 있습니다.'); return; }
      if (!wh || !item) { alert('창고와 품목을 선택한 후 적치 제안을 눌러주세요.'); return; }
      suggestPutawayLocation(wh, item, qty).then(function (r) {
        document.getElementById('wioFLoc').value = r.location_cd || '';
        if (r.message) alert(r.message);
      });
    });

    document.getElementById('wioExcel').addEventListener('click', function () {
      var header = ['transaction_no', 'transaction_type', 'warehouse_cd', 'location_cd', 'item_cd', 'lot_no', 'qty', 'transaction_dt', 'ref_type', 'ref_no'];
      var rows = txList.slice(0, 1000).map(function (r) { return [r.transaction_no, r.transaction_type, r.warehouse_cd, r.location_cd, r.item_cd, r.lot_no, r.qty, r.transaction_dt, r.ref_type, r.ref_no]; });
      var csv = [header.join(','), rows.map(function (row) { return row.map(function (x) { return '"' + (x == null ? '' : String(x)) + '"'; }).join(','); }).join('\n')].join('\n');
      var blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'warehouse_transaction_' + today + '.csv';
      a.click();
      URL.revokeObjectURL(a.href);
    });

    load();
  }

  function renderSerialTraceView(container) {
    container.innerHTML = '';
    var wrap = document.createElement('div');
    wrap.className = 'list-view';
    var h2 = document.createElement('h2');
    h2.textContent = '시리얼 추적';
    wrap.appendChild(h2);
    var p = document.createElement('p');
    p.className = 'text-secondary';
    p.textContent = 'warehouse_transaction.serial_no 기준으로 시리얼 입출고 이력을 조회합니다.';
    wrap.appendChild(p);
    var filterDiv = document.createElement('div');
    filterDiv.className = 'form-field';
    filterDiv.style.marginBottom = '12px';
    filterDiv.innerHTML = '<label>시리얼번호</label><input type="text" id="serialNoInput" placeholder="시리얼번호" style="width:180px" /> ' +
      '<label>품목</label><input type="text" id="serialItemInput" placeholder="품목코드(선택)" style="width:120px" /> ' +
      '<button type="button" class="btn-save" id="serialSearchBtn">조회</button>';
    wrap.appendChild(filterDiv);
    var resultDiv = document.createElement('div');
    resultDiv.id = 'serialResult';
    resultDiv.className = 'table-wrap';
    wrap.appendChild(resultDiv);
    container.appendChild(wrap);

    function runSearch() {
      var sn = (document.getElementById('serialNoInput') && document.getElementById('serialNoInput').value) || '';
      var item = (document.getElementById('serialItemInput') && document.getElementById('serialItemInput').value) || '';
      if (!sn.trim()) { alert('시리얼번호를 입력하세요.'); return; }
      resultDiv.innerHTML = '조회 중...';
      Promise.all([
        window.MES_DB.getAll('warehouse_transaction'),
        window.MES_DB.getAll('item_master')
      ]).then(function (res) {
        var wts = res[0] || [];
        var items = (res[1] || []).reduce(function (a, i) { a[i.item_cd] = i; return a; }, {});
        var rows = wts.filter(function (r) {
          if ((r.serial_no || '') !== sn) return false;
          if (item && (r.item_cd || '') !== item) return false;
          return true;
        }).sort(function (a, b) {
          return (a.transaction_dt || '').localeCompare(b.transaction_dt || '');
        });
        if (!rows.length) {
          resultDiv.innerHTML = '<p>해당 시리얼 이력이 없습니다.</p>';
          return;
        }
        var currentQty = rows.reduce(function (s, r) {
          var sign = (r.transaction_type === 'IN' || r.transaction_type === 'INBOUND' || r.transaction_type === '입고') ? 1 : -1;
          return s + (Number(r.qty) || 0) * sign;
        }, 0);
        var html = '<p class="text-secondary">현재 수량: ' + currentQty + '</p>';
        html += '<table class="data-table"><thead><tr><th>일시</th><th>전표</th><th>구분</th><th>창고</th><th>로케이션</th><th>품목</th><th>수량</th><th>LOT</th><th>참조</th></tr></thead><tbody>';
        rows.forEach(function (r) {
          var it = items[r.item_cd] || {};
          html += '<tr><td>' + (r.transaction_dt || '') + '</td><td>' + (r.transaction_no || '') + '</td><td>' + (r.transaction_type || '') + '</td><td>' + (r.warehouse_cd || '') + '</td><td>' + (r.location_cd || '') + '</td><td>' + (r.item_cd || '') + ' ' + (it.item_name_en || '') + '</td><td>' + (r.qty != null ? r.qty : '') + '</td><td>' + (r.lot_no || '') + '</td><td>' + (r.ref_type || '') + ' ' + (r.ref_no || '') + '</td></tr>';
        });
        html += '</tbody></table>';
        resultDiv.innerHTML = html;
      }).catch(function () {
        resultDiv.innerHTML = '<p>조회 실패</p>';
      });
    }

    document.getElementById('serialSearchBtn').addEventListener('click', runSearch);
  }

  function renderContainerView(container) {
    renderSimpleListFormView(container, 'container_master', '컨테이너 마스터', [
      { key: 'container_no', label: '컨테이너번호' },
      { key: 'size_type', label: '규격(20/40/40HC)' },
      { key: 'status', label: '상태' },
      { key: 'vessel', label: '선명' },
      { key: 'voyage', label: '항차' },
      { key: 'etd', label: 'ETD' },
      { key: 'eta', label: 'ETA' }
    ], [
      { key: 'container_no' },
      { key: 'size_type' },
      { key: 'status' },
      { key: 'vessel' },
      { key: 'voyage' },
      { key: 'etd' },
      { key: 'eta' }
    ]);
  }

  function renderPutawayStrategyView(container) {
    container.innerHTML = '';
    var wrap = document.createElement('div');
    wrap.className = 'list-view';
    var h2 = document.createElement('h2');
    h2.textContent = '적치전략 관리';
    wrap.appendChild(h2);
    var p = document.createElement('p');
    p.className = 'text-secondary';
    p.textContent = 'WMS 논문 기반: 고정적치(FIXED), 구역적치(ZONE), 무작위적치(RANDOM). 전략별 규칙으로 품목/품목유형 매칭 후 목표 로케이션·구역·가용공간 지정. 입고 시 [적치 제안]으로 적용.';
    wrap.appendChild(p);
    var layout = document.createElement('div');
    layout.style.cssText = 'display:grid;grid-template-columns:360px 1fr;gap:16px;align-items:start;';
    var left = document.createElement('div');
    left.innerHTML = '<div class="form-field" style="margin-bottom:8px"><button type="button" class="btn-add" id="putawayStrategyAdd">전략 추가</button></div>' +
      '<div class="table-wrap"><table class="data-table"><thead><tr><th>전략코드</th><th>전략명</th><th>창고</th><th>유형</th><th>순서</th><th></th></tr></thead><tbody id="putawayStrategyTbody"></tbody></table></div>';
    var right = document.createElement('div');
    right.innerHTML = '<div class="form-field" style="margin-bottom:8px"><strong id="putawayRuleStrategyTitle">전략을 선택하세요</strong> <button type="button" class="btn-add" id="putawayRuleAdd" disabled>규칙 추가</button></div>' +
      '<div class="table-wrap"><table class="data-table"><thead><tr><th>순번</th><th>매칭</th><th>품목/유형</th><th>목표</th><th>로케이션/구역</th><th>우선순위</th><th>사용</th><th></th></tr></thead><tbody id="putawayRuleTbody"></tbody></table></div>';
    layout.appendChild(left);
    layout.appendChild(right);
    wrap.appendChild(layout);
    container.appendChild(wrap);

    var selectedStrategyCd = '';
    var strategyList = [];
    var ruleList = [];

    function loadStrategies() {
      return window.MES_DB.getAll('putaway_strategy').then(function (list) {
        strategyList = (list || []).sort(function (a, b) { return (a.sort_order || 0) - (b.sort_order || 0); });
        var tbody = document.getElementById('putawayStrategyTbody');
        if (!tbody) return;
        tbody.innerHTML = '';
        strategyList.forEach(function (s) {
          var tr = document.createElement('tr');
          tr.dataset.cd = s.strategy_cd || '';
          tr.style.cursor = 'pointer';
          if (s.strategy_cd === selectedStrategyCd) tr.style.background = '#e8f4fc';
          tr.innerHTML = '<td>' + (s.strategy_cd || '') + '</td><td>' + (s.strategy_name || '') + '</td><td>' + (s.warehouse_cd || '') + '</td><td>' + (s.strategy_type || '') + '</td><td>' + (s.sort_order != null ? s.sort_order : '') + '</td><td><button type="button" class="btn-cancel putaway-strategy-del" data-cd="' + (s.strategy_cd || '') + '">삭제</button></td>';
          tr.addEventListener('click', function (e) {
            if (e.target.classList.contains('putaway-strategy-del')) return;
            selectedStrategyCd = s.strategy_cd || '';
            document.getElementById('putawayRuleAdd').disabled = !selectedStrategyCd;
            document.getElementById('putawayRuleStrategyTitle').textContent = '규칙: ' + (s.strategy_name || s.strategy_cd || '');
            loadStrategies();
            loadRules();
          });
          tbody.appendChild(tr);
        });
        if (strategyList.length === 0) tbody.innerHTML = '<tr><td colspan="6">전략이 없습니다. [전략 추가]로 등록하세요.</td></tr>';
      });
    }

    function loadRules() {
      if (!selectedStrategyCd) {
        var tbody = document.getElementById('putawayRuleTbody');
        if (tbody) tbody.innerHTML = '<tr><td colspan="8">전략을 선택하면 규칙 목록이 표시됩니다.</td></tr>';
        return Promise.resolve();
      }
      return window.MES_DB.getAll('putaway_rule').then(function (list) {
        ruleList = (list || []).filter(function (r) { return (r.strategy_cd || '') === selectedStrategyCd; }).sort(function (a, b) { return (a.rule_sequence || 0) - (b.rule_sequence || 0); });
        var tbody = document.getElementById('putawayRuleTbody');
        if (!tbody) return;
        tbody.innerHTML = '';
        ruleList.forEach(function (r) {
          var tr = document.createElement('tr');
          tr.dataset.id = r.id;
          var matchVal = (r.match_type === 'ITEM' ? (r.match_item_cd || '') : (r.match_type === 'ITEM_TYPE' ? (r.match_item_type || '') : 'ALL'));
          var targetVal = (r.target_type === 'LOCATION' ? (r.target_location_cd || '') : (r.target_type === 'ZONE' ? (r.target_zone_cd || '') : 'RANDOM'));
          tr.innerHTML = '<td>' + (r.rule_sequence != null ? r.rule_sequence : '') + '</td><td>' + (r.match_type || '') + '</td><td>' + matchVal + '</td><td>' + (r.target_type || '') + '</td><td>' + targetVal + '</td><td>' + (r.priority != null ? r.priority : '') + '</td><td>' + (r.use_yn || 'Y') + '</td><td><button type="button" class="btn-cancel putaway-rule-del" data-id="' + (r.id || '') + '">삭제</button></td>';
          tr.querySelector('.putaway-rule-del').addEventListener('click', function () {
            var doDelete = function () { window.MES_DB.delete('putaway_rule', r.id).then(function () { loadRules(); }); };
            if (window.MES_Views && window.MES_Views.showDeleteConfirm) {
              window.MES_Views.showDeleteConfirm({ message: '이 규칙을 삭제할까요?', keyDisplay: '규칙 ID ' + (r.id || '') }, doDelete);
            } else { if (confirm('이 규칙을 삭제할까요?')) doDelete(); }
          });
          tbody.appendChild(tr);
        });
        if (ruleList.length === 0) tbody.innerHTML = '<tr><td colspan="8">규칙이 없습니다. [규칙 추가]로 등록하세요.</td></tr>';
      });
    }

    document.getElementById('putawayStrategyAdd').addEventListener('click', function () {
      var strategy_cd = window.prompt('전략코드', 'WH-STRATEGY-01');
      if (!strategy_cd || !strategy_cd.trim()) return;
      var strategy_name = window.prompt('전략명', '');
      var warehouse_cd = window.prompt('창고코드', 'WH-RAW');
      var strategy_type = window.prompt('전략유형 (FIXED / ZONE / RANDOM)', 'FIXED');
      var sort_order = parseInt(window.prompt('적용순서(숫자)', '10'), 10) || 10;
      window.MES_DB.put('putaway_strategy', {
        strategy_cd: strategy_cd.trim(),
        strategy_name: (strategy_name || '').trim(),
        warehouse_cd: (warehouse_cd || '').trim(),
        strategy_type: (strategy_type || 'FIXED').toUpperCase(),
        sort_order: sort_order,
        use_yn: 'Y'
      }).then(function () { loadStrategies(); });
    });

    document.getElementById('putawayRuleAdd').addEventListener('click', function () {
      if (!selectedStrategyCd) return;
      var rule_sequence = parseInt(window.prompt('규칙 순번', '10'), 10) || 10;
      var match_type = window.prompt('매칭유형 (ITEM / ITEM_TYPE / ALL)', 'ITEM_TYPE');
      match_type = (match_type || 'ALL').toUpperCase();
      var match_item_cd = '';
      var match_item_type = '';
      if (match_type === 'ITEM') match_item_cd = window.prompt('품목코드', '') || '';
      if (match_type === 'ITEM_TYPE') match_item_type = window.prompt('품목유형 (RAW/FG/SFG 등)', 'RAW') || '';
      var target_type = window.prompt('목표유형 (LOCATION / ZONE / RANDOM)', 'ZONE');
      target_type = (target_type || 'RANDOM').toUpperCase();
      var target_location_cd = '';
      var target_zone_cd = '';
      if (target_type === 'LOCATION') target_location_cd = window.prompt('로케이션코드', '') || '';
      if (target_type === 'ZONE') target_zone_cd = window.prompt('구역코드', 'Z-RAW') || '';
      var priority = parseInt(window.prompt('우선순위(숫자)', '10'), 10) || 10;
      window.MES_DB.put('putaway_rule', {
        strategy_cd: selectedStrategyCd,
        rule_sequence: rule_sequence,
        match_type: match_type,
        match_item_cd: match_item_cd,
        match_item_type: match_item_type,
        target_type: target_type,
        target_location_cd: target_location_cd,
        target_zone_cd: target_zone_cd,
        priority: priority,
        use_yn: 'Y'
      }).then(function () { loadRules(); });
    });

    wrap.addEventListener('click', function (e) {
      var del = e.target.classList && e.target.classList.contains('putaway-strategy-del');
      if (!del) return;
      var cd = e.target.dataset && e.target.dataset.cd;
      if (!cd) return;
      var doDelete = function () {
        window.MES_DB.getAll('putaway_rule').then(function (rules) {
          var toDel = (rules || []).filter(function (r) { return (r.strategy_cd || '') === cd; });
          var promises = toDel.map(function (r) { return window.MES_DB.delete('putaway_rule', r.id); });
          return Promise.all(promises).then(function () { return window.MES_DB.delete('putaway_strategy', cd); });
        }).then(function () {
          if (selectedStrategyCd === cd) selectedStrategyCd = '';
          document.getElementById('putawayRuleAdd').disabled = true;
          document.getElementById('putawayRuleStrategyTitle').textContent = '전략을 선택하세요';
          loadStrategies();
          loadRules();
        });
      };
      if (window.MES_Views && window.MES_Views.showDeleteConfirm) {
        window.MES_Views.showDeleteConfirm({ message: '전략 "' + cd + '" 및 해당 규칙을 모두 삭제할까요?', keyDisplay: cd }, doDelete);
      } else { if (confirm('전략 "' + cd + '" 및 해당 규칙을 모두 삭제할까요?')) doDelete(); }
    });

    loadStrategies();
    loadRules();
  }

  function renderPickingView(container) {
    container.innerHTML = '';
    var wrap = document.createElement('div');
    wrap.className = 'list-view';
    var h2 = document.createElement('h2');
    h2.textContent = '피킹 리스트';
    wrap.appendChild(h2);
    var p = document.createElement('p');
    p.className = 'text-secondary';
    p.textContent = 'SO 기반 출고 피킹 목록 생성, 로케이션 조회, 출고 확정 시 재고 차감';
    wrap.appendChild(p);
    var actionDiv = document.createElement('div');
    actionDiv.className = 'form-field';
    actionDiv.style.cssText = 'margin-bottom:12px;display:flex;flex-wrap:wrap;gap:8px;align-items:center;';
    actionDiv.innerHTML = '<label>SO번호</label><input type="text" id="pickSoNo" placeholder="SO번호" style="width:100px" /> ' +
      '<button type="button" class="btn-add" id="pickCreate">SO → 피킹 생성</button> ' +
      '<button type="button" class="btn-save" id="pickConfirm">선택 출고 확정</button> ' +
      '<button type="button" class="btn-save" id="pickPrint">피킹 리스트 인쇄</button>';
    wrap.appendChild(actionDiv);
    var tableWrap = document.createElement('div');
    tableWrap.className = 'table-wrap';
    tableWrap.id = 'pickTableWrap';
    tableWrap.innerHTML = '<table class="data-table"><thead><tr><th><input type="checkbox" id="pickCheckAll" title="전체" /></th><th>피킹번호</th><th>SO</th><th>품목</th><th>수량</th><th>창고</th><th>로케이션</th><th>상태</th></tr></thead><tbody id="pickTbody"></tbody></table>';
    wrap.appendChild(tableWrap);
    container.appendChild(wrap);

    var pickList = [];
    function load() {
      window.MES_DB.getAll('picking_list').then(function (list) {
        pickList = (list || []).sort(function (a, b) { return (b.id || 0) - (a.id || 0); });
        var tbody = document.getElementById('pickTbody');
        if (!tbody) return;
        tbody.innerHTML = '';
        pickList.forEach(function (r) {
          var tr = document.createElement('tr');
          tr.dataset.id = r.id;
          var chk = r.status !== 'PICKED' ? '<input type="checkbox" class="pick-check" data-id="' + r.id + '" />' : '';
          tr.innerHTML = '<td>' + chk + '</td><td>' + (r.picking_no || r.id) + '</td><td>' + (r.so_no || '') + '</td><td>' + (r.item_cd || '') + '</td><td>' + (r.qty != null ? r.qty : '') + '</td><td>' + (r.warehouse_cd || '') + '</td><td>' + (r.location_cd || '-') + '</td><td>' + (r.status || 'PENDING') + '</td>';
          tbody.appendChild(tr);
        });
        if (pickList.length === 0) tbody.innerHTML = '<tr><td colspan="8">피킹 데이터가 없습니다. SO번호 입력 후 [SO → 피킹 생성]을 실행하세요.</td></tr>';
      });
    }

    document.getElementById('pickCreate').addEventListener('click', function () {
      var soNo = (document.getElementById('pickSoNo') && document.getElementById('pickSoNo').value) || '';
      if (!soNo.trim()) { alert('SO번호를 입력하세요.'); return; }
      Promise.all([window.MES_DB.getAll('sales_order'), window.MES_DB.getAll('warehouse_master')]).then(function (res) {
        var soList = (res[0] || []).filter(function (r) { return (r.so_no || '').indexOf(soNo) >= 0 && (r.status === 'CONFIRMED'); });
        var whs = res[1] || [];
        var logWh = whs.find(function (w) { return (w.warehouse_purpose || '') === 'LOGISTICS'; });
        var wh = (logWh && logWh.warehouse_cd) || (whs[0] && whs[0].warehouse_cd) || '';
        if (soList.length === 0) { alert('해당 SO가 없거나 미확정입니다.'); return; }
        var pickNo = 'PK-' + new Date().toISOString().slice(0, 10).replace(/-/g, '') + '-' + Date.now().toString(36).slice(-4);
        var promises = soList.map(function (so) {
          return window.MES_DB.put('picking_list', {
            picking_no: pickNo, so_no: so.so_no, so_line: so.so_line || 1,
            item_cd: so.item_cd, qty: Number(so.order_qty) || 0,
            warehouse_cd: wh, location_cd: '', status: 'PENDING'
          });
        });
        Promise.all(promises).then(function () { load(); alert(soList.length + '건 피킹 생성되었습니다.'); });
      });
    });

    document.getElementById('pickCheckAll').addEventListener('change', function () {
      wrap.querySelectorAll('.pick-check').forEach(function (c) { c.checked = document.getElementById('pickCheckAll').checked; });
    });

    document.getElementById('pickPrint').addEventListener('click', function () {
      var el = document.getElementById('pickTableWrap');
      if (!el) return;
      var win = window.open('', '_blank');
      win.document.write('<html><head><title>피킹 리스트</title><style>table{border-collapse:collapse;width:100%} th,td{border:1px solid #333;padding:6px;text-align:left}</style></head><body><h2>피킹 리스트</h2><p>출력일시: ' + new Date().toLocaleString() + '</p>' + (el ? el.innerHTML : '') + '</body></html>');
      win.document.close();
      win.focus();
      setTimeout(function () { win.print(); win.close(); }, 300);
    });

    document.getElementById('pickConfirm').addEventListener('click', function () {
      var checked = [];
      wrap.querySelectorAll('.pick-check:checked').forEach(function (c) {
        var id = c.dataset.id;
        if (id) { var r = pickList.find(function (x) { return String(x.id) === String(id); }); if (r) checked.push(r); }
      });
      if (checked.length === 0) { alert('출고 확정할 항목을 선택하세요.'); return; }
      var txNo = 'OUT-PK-' + Date.now().toString(36);
      var promises = checked.map(function (r, idx) {
        var wh = r.warehouse_cd || '';
        var item = r.item_cd;
        return (window.MES_WMS && window.MES_WMS.pickSingleLotByFifo ? window.MES_WMS.pickSingleLotByFifo(wh, item) : Promise.resolve(null)).then(function (lotInfo) {
          var lotNo = lotInfo && lotInfo.lot_no || '';
          var rec = {
            transaction_no: txNo + '-' + idx,
            transaction_type: 'OUT',
            warehouse_cd: wh,
            location_cd: r.location_cd || (lotInfo && lotInfo.location_cd) || '',
            item_cd: item,
            lot_no: lotNo,
            qty: r.qty || 0,
            transaction_dt: new Date().toISOString().slice(0, 19).replace('T', ' '),
            ref_type: 'SO',
            ref_no: r.so_no || ''
          };
          return window.MES_DB.put('warehouse_transaction', rec).then(function () {
            r.status = 'PICKED';
            return window.MES_DB.put('picking_list', r);
          });
        });
      });
      Promise.all(promises).then(function () { load(); alert(checked.length + '건 출고 확정되었습니다. (입고일 기준 FIFO)'); });
    });

    load();
  }

  function renderLotTraceView(container) {
    container.innerHTML = '';
    var wrap = document.createElement('div');
    wrap.className = 'form-view';
    var h2 = document.createElement('h2');
    h2.textContent = 'Lot 추적';
    wrap.appendChild(h2);
    var divSearch = document.createElement('div');
    divSearch.className = 'form-field';
    divSearch.innerHTML = '<label>LOT 번호</label><input type="text" id="lotTraceInput" placeholder="LOT 번호 입력" /><button type="button" class="btn-save" id="lotTraceBtn">조회</button>';
    wrap.appendChild(divSearch);
    var resultDiv = document.createElement('div');
    resultDiv.id = 'lotTraceResult';
    resultDiv.className = 'lot-trace-result';
    wrap.appendChild(resultDiv);
    container.appendChild(wrap);

    function doSearch() {
      var lotNo = (document.getElementById('lotTraceInput') && document.getElementById('lotTraceInput').value) || '';
      var resultEl = document.getElementById('lotTraceResult');
      if (!resultEl) return;
      if (!lotNo.trim()) { resultEl.innerHTML = '<p>LOT 번호를 입력하세요.</p>'; return; }
      resultEl.innerHTML = '조회 중...';
      Promise.all([
        window.MES_DB.getAll('production_result'),
        window.MES_DB.getAll('production_order'),
        window.MES_DB.getAll('inspection_result'),
        window.MES_DB.getAll('defect_record'),
        window.MES_DB.getAll('corrective_action'),
        window.MES_DB.getAll('warehouse_transaction'),
        window.MES_DB.getAll('shipment'),
        window.MES_DB.getAll('item_master')
      ]).then(function (res) {
        var pr = (res[0] || []).filter(function (r) { return r.lot_no === lotNo; });
        var poList = res[1] || [];
        var poByOrder = (poList || []).reduce(function (acc, p) { acc[p.order_no || ''] = p; return acc; }, {});
        var ir = (res[2] || []).filter(function (r) { return r.lot_no === lotNo; });
        var dr = (res[3] || []).filter(function (r) { return r.lot_no === lotNo; });
        var car = (res[4] || []).filter(function (r) { return r.lot_no === lotNo; });
        var wt = (res[5] || []).filter(function (r) { return r.lot_no === lotNo; });
        var sh = (res[6] || []).filter(function (r) { return r.lot_no === lotNo; });
        var itemMap = (res[7] || []).reduce(function (acc, i) { acc[i.item_cd] = i; return acc; }, {});
        function itemName(cd) { return (itemMap[cd] && itemMap[cd].item_name_en) ? itemMap[cd].item_name_en : (cd || ''); }
        var soInfo = '';
        if (pr.length && pr[0].order_no) {
          var po = poByOrder[pr[0].order_no];
          if (po) soInfo = '<div class="trace-so-summary"><strong>SO 연계:</strong> ' + (po.so_no || '') + ' (라인 ' + (po.so_line || '') + ')</div>';
        }
        var html = soInfo;
        html += '<h3>생산실적</h3><div class="table-wrap"><table class="data-table"><thead><tr><th>작업지시</th><th>품목</th><th>품목명</th><th>실적수량</th><th>실적일시</th><th>공정</th><th>설비</th></tr></thead><tbody>';
        pr.forEach(function (r) { html += '<tr><td>' + (r.order_no || '') + '</td><td>' + (r.item_cd || '') + '</td><td>' + itemName(r.item_cd) + '</td><td>' + (r.result_qty != null ? r.result_qty : '') + '</td><td>' + (r.result_dt || '') + '</td><td>' + (r.process_cd || '') + '</td><td>' + (r.equipment_cd || '') + '</td></tr>'; });
        html += '</tbody></table></div>';
        html += '<h3>검사이력</h3><div class="table-wrap"><table class="data-table"><thead><tr><th>품목</th><th>규격</th><th>측정값</th><th>합격</th><th>검사일시</th></tr></thead><tbody>';
        ir.forEach(function (r) { html += '<tr><td>' + (r.item_cd || '') + '</td><td>' + (r.spec_cd || '') + '</td><td>' + (r.result_val != null ? r.result_val : '') + '</td><td>' + (r.pass_yn || '') + '</td><td>' + (r.result_dt || '') + '</td></tr>'; });
        html += '</tbody></table></div>';
        html += '<h3>불량이력</h3><div class="table-wrap"><table class="data-table"><thead><tr><th>품목</th><th>불량유형</th><th>불량수량</th><th>등록일</th><th>공정</th><th>처리</th></tr></thead><tbody>';
        dr.forEach(function (r) { html += '<tr><td>' + (r.item_cd || '') + '</td><td>' + (r.defect_type || '') + '</td><td>' + (r.defect_qty != null ? r.defect_qty : '') + '</td><td>' + (r.record_dt || '') + '</td><td>' + (r.process_cd || '') + '</td><td>' + (r.disposition || '') + '</td></tr>'; });
        html += '</tbody></table></div>';
        html += '<h3>시정조치(CAR)</h3><div class="table-wrap"><table class="data-table"><thead><tr><th>CAR번호</th><th>품목</th><th>발생일</th><th>내용</th><th>상태</th><th>종료일</th></tr></thead><tbody>';
        car.forEach(function (r) { html += '<tr><td>' + (r.car_no || '') + '</td><td>' + (r.item_cd || '') + '</td><td>' + (r.issue_dt || '') + '</td><td>' + (r.description || '').substring(0, 40) + '</td><td>' + (r.status || '') + '</td><td>' + (r.close_dt || '') + '</td></tr>'; });
        html += '</tbody></table></div>';
        html += '<h3>입출고</h3><div class="table-wrap"><table class="data-table"><thead><tr><th>전표</th><th>구분</th><th>창고</th><th>품목</th><th>수량</th><th>일시</th></tr></thead><tbody>';
        wt.forEach(function (r) { html += '<tr><td>' + (r.transaction_no || '') + '</td><td>' + (r.transaction_type || '') + '</td><td>' + (r.warehouse_cd || '') + '</td><td>' + (r.item_cd || '') + '</td><td>' + (r.qty != null ? r.qty : '') + '</td><td>' + (r.transaction_dt || '') + '</td></tr>'; });
        html += '</tbody></table></div>';
        html += '<h3>출하</h3><div class="table-wrap"><table class="data-table"><thead><tr><th>영업오더</th><th>출하일</th><th>수량</th><th>상태</th></tr></thead><tbody>';
        sh.forEach(function (r) { html += '<tr><td>' + (r.so_no || '') + '</td><td>' + (r.shipment_dt || '') + '</td><td>' + (r.qty != null ? r.qty : '') + '</td><td>' + (r.status || '') + '</td></tr>'; });
        html += '</tbody></table></div>';
        resultEl.innerHTML = html;
      }).catch(function () { resultEl.innerHTML = '<p>조회 실패</p>'; });
    }
    var btn = document.getElementById('lotTraceBtn');
    if (btn) btn.addEventListener('click', doSearch);
    var input = document.getElementById('lotTraceInput');
    if (input) input.addEventListener('keypress', function (e) { if (e.key === 'Enter') doSearch(); });
  }

  function renderOeeView(container) {
    container.innerHTML = '';
    var wrap = document.createElement('div');
    wrap.className = 'list-view';
    var h2 = document.createElement('h2');
    h2.textContent = 'OEE / 가동률';
    wrap.appendChild(h2);
    var filterDiv = document.createElement('div');
    filterDiv.className = 'form-field';
    filterDiv.style.marginBottom = '12px';
    var today = new Date().toISOString().slice(0, 10);
    var weekAgo = new Date(Date.now() - 7 * 86400000).toISOString().slice(0, 10);
    filterDiv.innerHTML = '<label>기간</label><input type="date" id="oeeFrom" value="' + weekAgo + '" /> ~ <input type="date" id="oeeTo" value="' + today + '" /> <button type="button" class="btn-save" id="oeeRefresh">조회</button>';
    wrap.appendChild(filterDiv);
    var cards = document.createElement('div');
    cards.id = 'oeeCards';
    cards.className = 'dashboard-cards';
    cards.innerHTML = '로딩 중...';
    wrap.appendChild(cards);
    var tableWrap = document.createElement('div');
    tableWrap.className = 'table-wrap';
    var table = document.createElement('table');
    table.className = 'data-table';
    table.innerHTML = '<thead><tr><th>설비코드</th><th>설비명</th><th>공정</th><th>가동(분)</th><th>비가동(분)</th><th>가동률</th><th>실적수량</th><th>성능률</th><th>양품률</th><th>OEE</th></tr></thead><tbody id="oeeTbody"></tbody>';
    tableWrap.appendChild(table);
    wrap.appendChild(tableWrap);
    container.appendChild(wrap);

    function loadOee() {
      var from = (document.getElementById('oeeFrom') && document.getElementById('oeeFrom').value) || weekAgo;
      var to = (document.getElementById('oeeTo') && document.getElementById('oeeTo').value) || today;
      Promise.all([
        window.MES_DB.getAll('production_result'),
        window.MES_DB.getAll('equipment_master'),
        window.MES_DB.getAll('inspection_result'),
        window.MES_DB.getAll('equipment_runtime')
      ]).then(function (res) {
        var results = res[0] || [], equip = res[1] || [], insp = res[2] || [], runtime = res[3] || [];
        var fromTs = from ? new Date(from + ' 00:00:00').getTime() : 0;
        var toTs = to ? new Date(to + ' 23:59:59').getTime() : Date.now();
        var runByEquip = {}, downByEquip = {};
        equip.forEach(function (e) { runByEquip[e.equipment_cd] = 0; downByEquip[e.equipment_cd] = 0; });
        runtime.forEach(function (r) {
          var ec = r.equipment_cd || '';
          if (!ec) return;
          var start = (r.start_dt && new Date(r.start_dt).getTime()) || 0;
          var end = (r.end_dt && new Date(r.end_dt).getTime()) || start;
          if (!end) end = toTs;
          var type = (r.type_cd || r.type || '').toUpperCase();
          var minutes = Math.max(0, (Math.min(end, toTs) - Math.max(start, fromTs)) / 60000);
          if (type === 'RUN') runByEquip[ec] = (runByEquip[ec] || 0) + minutes;
          else downByEquip[ec] = (downByEquip[ec] || 0) + minutes;
        });
        var byEquip = {};
        results.forEach(function (r) {
          var ec = r.equipment_cd || '_none_';
          if (!byEquip[ec]) byEquip[ec] = { qty: 0, process_cd: r.process_cd };
          byEquip[ec].qty += Number(r.result_qty) || 0;
        });
        var totalQty = results.reduce(function (sum, r) { return sum + (Number(r.result_qty) || 0); }, 0);
        var passCount = insp.filter(function (r) { return r.pass_yn === 'Y' || r.pass_yn === '1'; }).length;
        var qualityRate = insp.length ? (passCount / insp.length) : 1;
        var cardsEl = document.getElementById('oeeCards');
        if (cardsEl) cardsEl.innerHTML =
          '<div class="card"><span class="card-value">' + equip.length + '</span><span class="card-label">설비수</span></div>' +
          '<div class="card"><span class="card-value">' + totalQty + '</span><span class="card-label">총실적수량</span></div>' +
          '<div class="card"><span class="card-value">' + (qualityRate * 100).toFixed(1) + '%</span><span class="card-label">양품률</span></div>';
        var tbody = document.getElementById('oeeTbody');
        if (tbody) {
          tbody.innerHTML = '';
          equip.forEach(function (e) {
            var runMin = runByEquip[e.equipment_cd] || 0, downMin = downByEquip[e.equipment_cd] || 0;
            var totalMin = runMin + downMin;
            var availability = totalMin > 0 ? (runMin / totalMin) : (byEquip[e.equipment_cd] ? 0.5 : 0);
            var row = byEquip[e.equipment_cd] || { qty: 0, process_cd: '' };
            var perf = runMin > 0 && row.qty > 0 ? Math.min(1, row.qty / (runMin / 60)) : (row.qty > 0 ? 0.5 : 0);
            if (perf > 1) perf = 1;
            var oee = (availability * perf * qualityRate * 100).toFixed(1);
            var tr = document.createElement('tr');
            tr.innerHTML = '<td>' + (e.equipment_cd || '') + '</td><td>' + (e.equipment_name_en || '') + '</td><td>' + (e.process_cd || '') + '</td><td>' + Math.round(runMin) + '</td><td>' + Math.round(downMin) + '</td><td>' + (availability * 100).toFixed(1) + '%</td><td>' + row.qty + '</td><td>' + (perf * 100).toFixed(1) + '%</td><td>' + (qualityRate * 100).toFixed(1) + '%</td><td>' + oee + '%</td>';
            tbody.appendChild(tr);
          });
          if (equip.length === 0) tbody.innerHTML = '<tr><td colspan="10">설비가 없습니다.</td></tr>';
        }
      }).catch(function () {
        var c = document.getElementById('oeeCards');
        if (c) c.innerHTML = '<p>데이터 조회 실패</p>';
      });
    }
    document.getElementById('oeeRefresh').addEventListener('click', loadOee);
    loadOee();
  }

  function renderSpcView(container) {
    container.innerHTML = '';
    var wrap = document.createElement('div');
    wrap.className = 'list-view';
    var h2 = document.createElement('h2');
    h2.textContent = 'SPC / 검사 분석';
    wrap.appendChild(h2);
    var filterDiv = document.createElement('div');
    filterDiv.className = 'form-field';
    filterDiv.style.marginBottom = '12px';
    filterDiv.innerHTML = '<label>품목</label><input type="text" id="spcItemCd" placeholder="품목코드" /> ' +
      '<label>규격</label><input type="text" id="spcSpecCd" placeholder="규격코드" /> ' +
      '<label>시작일</label><input type="text" id="spcFromDt" placeholder="YYYY-MM-DD" /> ' +
      '<label>종료일</label><input type="text" id="spcToDt" placeholder="YYYY-MM-DD" /> ' +
      '<label>서브그룹 크기</label><input type="number" id="spcSubgroupSize" value="5" min="2" max="20" style="width:50px" title="X-bar/R 관리도용" /> ' +
      '<button type="button" class="btn-save" id="spcFilterBtn">조회</button>';
    wrap.appendChild(filterDiv);
    var cardsDiv = document.createElement('div');
    cardsDiv.id = 'spcCards';
    cardsDiv.className = 'dashboard-cards';
    wrap.appendChild(cardsDiv);
    var ruleDiv = document.createElement('div');
    ruleDiv.id = 'spcRuleViolations';
    ruleDiv.style.cssText = 'margin:8px 0;padding:8px;background:rgba(200,80,80,0.1);border-radius:6px;font-size:13px;';
    wrap.appendChild(ruleDiv);
    var tableWrap = document.createElement('div');
    tableWrap.className = 'table-wrap';
    var table = document.createElement('table');
    table.className = 'data-table';
    table.innerHTML = '<thead><tr><th>검사유형</th><th>LOT</th><th>품목</th><th>규격</th><th>측정값</th><th>목표/상한/하한</th><th>합격</th><th>검사일시</th></tr></thead><tbody id="spcTbody">로딩 중...</tbody>';
    tableWrap.appendChild(table);
    wrap.appendChild(tableWrap);
    var chartDiv = document.createElement('div');
    chartDiv.id = 'spcXbarR';
    chartDiv.style.cssText = 'margin-top:12px;padding:12px;background:var(--bg-panel);border:1px solid var(--border-color);border-radius:8px;';
    chartDiv.innerHTML = '<h4>X-bar / R 관리도</h4><div id="spcXbarChart" style="height:120px;margin-bottom:12px;"></div><div id="spcRChart" style="height:100px;"></div>';
    wrap.appendChild(chartDiv);
    var trendDiv = document.createElement('div');
    trendDiv.id = 'spcTrend';
    trendDiv.className = 'spc-trend';
    trendDiv.style.marginTop = '12px';
    wrap.appendChild(trendDiv);
    container.appendChild(wrap);

    function runSpc() {
      var itemCd = (document.getElementById('spcItemCd') && document.getElementById('spcItemCd').value) || '';
      var specCd = (document.getElementById('spcSpecCd') && document.getElementById('spcSpecCd').value) || '';
      var fromDt = (document.getElementById('spcFromDt') && document.getElementById('spcFromDt').value) || '';
      var toDt = (document.getElementById('spcToDt') && document.getElementById('spcToDt').value) || '';
      Promise.all([
        window.MES_DB.getAll('inspection_result'),
        window.MES_DB.getAll('quality_spec_master')
      ]).then(function (res) {
        var rows = res[0] || [];
        var specs = (res[1] || []).reduce(function (acc, s) { acc[s.spec_cd] = s; return acc; }, {});
        if (itemCd) rows = rows.filter(function (r) { return r.item_cd === itemCd; });
        if (specCd) rows = rows.filter(function (r) { return r.spec_cd === specCd; });
        if (fromDt) rows = rows.filter(function (r) { return (r.result_dt || '').substring(0, 10) >= fromDt; });
        if (toDt) rows = rows.filter(function (r) { return (r.result_dt || '').substring(0, 10) <= toDt; });
        var withSpec = rows.map(function (r) {
          var spec = specs[r.spec_cd] || {};
          return { inspection_type: r.inspection_type, lot_no: r.lot_no, item_cd: r.item_cd, spec_cd: r.spec_cd, result_val: r.result_val, uom: spec.uom, target_val: spec.target_val, usl: spec.usl, lsl: spec.lsl, pass_yn: r.pass_yn, result_dt: r.result_dt };
        });
        var tbody = document.getElementById('spcTbody');
        if (tbody) {
          tbody.innerHTML = '';
          withSpec.forEach(function (r) {
            var tr = document.createElement('tr');
            var targetUslLsl = [r.target_val, r.usl, r.lsl].filter(function (x) { return x != null; }).join(' / ');
            if (!targetUslLsl) targetUslLsl = '-';
            var val = r.result_val != null ? r.result_val : '';
            var inRange = (r.lsl == null || val >= r.lsl) && (r.usl == null || val <= r.usl);
            tr.innerHTML = '<td>' + (r.inspection_type || '') + '</td><td>' + (r.lot_no || '') + '</td><td>' + (r.item_cd || '') + '</td><td>' + (r.spec_cd || '') + '</td><td>' + val + '</td><td>' + targetUslLsl + '</td><td>' + (r.pass_yn || '') + '</td><td>' + (r.result_dt || '') + '</td>';
            if (!inRange && val !== '') tr.style.backgroundColor = 'rgba(200,80,80,0.2)';
            tbody.appendChild(tr);
          });
          if (withSpec.length === 0) tbody.innerHTML = '<tr><td colspan="8">검사 데이터가 없습니다.</td></tr>';
        }
        var passCount = withSpec.filter(function (r) { return r.pass_yn === 'Y' || r.pass_yn === '1'; }).length;
        var vals = withSpec.map(function (r) { return Number(r.result_val); }).filter(function (n) { return !isNaN(n); });
        var n = vals.length;
        var sum = vals.reduce(function (a, b) { return a + b; }, 0);
        var mean = n ? sum / n : 0;
        var variance = n > 1 ? vals.reduce(function (acc, v) { return acc + (v - mean) * (v - mean); }, 0) / (n - 1) : 0;
        var sigma = Math.sqrt(variance) || 0;
        var cpk = '-';
        if (n > 0 && sigma > 0) {
          var last = withSpec[withSpec.length - 1];
          var usl = last.usl, lsl = last.lsl;
          if (usl != null && lsl != null) {
            var cp = (usl - lsl) / (6 * sigma);
            var cpu = (usl - mean) / (3 * sigma);
            var cpl = (mean - lsl) / (3 * sigma);
            cpk = (cpu < cpl ? cpu : cpl).toFixed(2);
          }
        }
        var cardsEl = document.getElementById('spcCards');
        if (cardsEl) cardsEl.innerHTML = '<div class="card"><span class="card-value">' + n + '</span><span class="card-label">건수</span></div>' +
          '<div class="card"><span class="card-value">' + (n ? ((passCount / n) * 100).toFixed(1) + '%' : '-') + '</span><span class="card-label">합격률</span></div>' +
          '<div class="card"><span class="card-value">' + (n ? mean.toFixed(4) : '-') + '</span><span class="card-label">평균</span></div>' +
          '<div class="card"><span class="card-value">' + (sigma ? sigma.toFixed(4) : '-') + '</span><span class="card-label">σ</span></div>' +
          '<div class="card"><span class="card-value">' + cpk + '</span><span class="card-label">Cpk</span></div>';
        var subgroupSize = Math.max(2, parseInt(document.getElementById('spcSubgroupSize') && document.getElementById('spcSubgroupSize').value, 10) || 5);
        var subgroups = [];
        for (var i = 0; i < vals.length; i += subgroupSize) {
          var slice = vals.slice(i, i + subgroupSize);
          if (slice.length < 2) continue;
          var subMean = slice.reduce(function (a, b) { return a + b; }, 0) / slice.length;
          var subR = Math.max.apply(null, slice) - Math.min.apply(null, slice);
          subgroups.push({ mean: subMean, r: subR, idx: subgroups.length });
        }
        var xbarBar = subgroups.length ? subgroups.reduce(function (a, s) { return a + s.mean; }, 0) / subgroups.length : 0;
        var rBar = subgroups.length ? subgroups.reduce(function (a, s) { return a + s.r; }, 0) / subgroups.length : 0;
        var a2 = { 2: 1.88, 3: 1.02, 4: 0.73, 5: 0.58, 6: 0.48, 7: 0.42, 8: 0.37, 9: 0.34, 10: 0.31 }[subgroupSize] || 0.31;
        var d3 = { 2: 0, 3: 0, 4: 0, 5: 0, 6: 0.08, 7: 0.14, 8: 0.18, 9: 0.22, 10: 0.25 }[subgroupSize] || 0.25;
        var d4 = { 2: 3.27, 3: 2.57, 4: 2.28, 5: 2.11, 6: 2.00, 7: 1.92, 8: 1.86, 9: 1.82, 10: 1.78 }[subgroupSize] || 1.78;
        var uclX = xbarBar + a2 * rBar; var lclX = xbarBar - a2 * rBar;
        var uclR = d4 * rBar; var lclR = d3 * rBar;
        var violations = [];
        subgroups.forEach(function (s, i) {
          if (s.mean > uclX || s.mean < lclX) violations.push('서브그룹 ' + (i + 1) + ': X-bar 관리한계 이탈');
          if (s.r > uclR || (lclR > 0 && s.r < lclR)) violations.push('서브그룹 ' + (i + 1) + ': R 관리한계 이탈');
        });
        for (var i = 2; i < subgroups.length; i++) {
          var twoOfThree = [subgroups[i - 2].mean, subgroups[i - 1].mean, subgroups[i].mean];
          var beyond2 = twoOfThree.filter(function (m) { return m >= xbarBar + 2 * (a2 * rBar) / 1.5 || m <= xbarBar - 2 * (a2 * rBar) / 1.5; }).length;
          if (beyond2 >= 2) violations.push('서브그룹 ' + (i + 1) + ' 근처: Westinghouse 2 of 3 beyond 2σ');
        }
        var ruleEl = document.getElementById('spcRuleViolations');
        if (ruleEl) ruleEl.innerHTML = violations.length ? '<strong>Rule 위반:</strong> ' + violations.slice(0, 10).join('; ') + (violations.length > 10 ? ' …' : '') : '<strong>Rule 위반 없음</strong>';
        var xbarChart = document.getElementById('spcXbarChart');
        var rChart = document.getElementById('spcRChart');
        if (xbarChart && subgroups.length) {
          var xbarH = 100; var xbarW = Math.max(300, subgroups.length * 12);
          xbarChart.innerHTML = '<div style="font-size:11px;color:var(--text-secondary);">UCL=' + uclX.toFixed(3) + ' CL=' + xbarBar.toFixed(3) + ' LCL=' + lclX.toFixed(3) + '</div><div style="display:flex;align-items:flex-end;height:80px;gap:2px;">' + subgroups.map(function (s) {
            var pct = (s.mean - lclX) / (uclX - lclX || 1); pct = Math.max(0, Math.min(1, pct));
            var color = (s.mean > uclX || s.mean < lclX) ? '#c62828' : '#2e7d32';
            return '<span style="flex:1;min-width:8px;height:' + (pct * 70 + 5) + 'px;background:' + color + ';border-radius:2px;" title="' + s.mean.toFixed(3) + '"></span>';
          }).join('') + '</div>';
        }
        if (rChart && subgroups.length) {
          rChart.innerHTML = '<div style="font-size:11px;color:var(--text-secondary);">UCL=' + uclR.toFixed(3) + ' R̄=' + rBar.toFixed(3) + '</div><div style="display:flex;align-items:flex-end;height:60px;gap:2px;">' + subgroups.map(function (s) {
            var pct = rBar ? Math.min(1, s.r / uclR) : 0;
            var color = s.r > uclR ? '#c62828' : '#1565c0';
            return '<span style="flex:1;min-width:8px;height:' + (pct * 50 + 5) + 'px;background:' + color + ';border-radius:2px;" title="R=' + s.r.toFixed(3) + '"></span>';
          }).join('') + '</div>';
        }
        var trendEl = document.getElementById('spcTrend');
        if (trendEl && withSpec.length) {
          trendEl.innerHTML = '<h4>측정값 트렌드</h4><div class="spc-trend-bars">' + withSpec.map(function (r) {
            var v = r.result_val;
            var inRange = v != null && (r.lsl == null || v >= r.lsl) && (r.usl == null || v <= r.usl);
            var color = inRange ? '#2e7d32' : '#c62828';
            var range = (r.usl != null && r.lsl != null) ? (r.usl - r.lsl) : 1;
            var pct = (v != null && range) ? (Number(v) - r.lsl) / range : 0.5;
            var h = Math.max(8, Math.min(48, (pct * 40) + 8));
            return '<span class="spc-bar" style="height:' + h + 'px;background:' + color + '" title="' + (r.result_dt || '') + ' ' + (v != null ? v : '') + '"></span>';
          }).join('') + '</div>';
        } else if (trendEl) trendEl.innerHTML = '';
      }).catch(function () {
        var tbody = document.getElementById('spcTbody');
        if (tbody) tbody.innerHTML = '<tr><td colspan="8">조회 실패</td></tr>';
      });
    }
    var btn = document.getElementById('spcFilterBtn');
    if (btn) btn.addEventListener('click', runSpc);
    runSpc();
  }

  function renderQualityCoaView(container) {
    container.innerHTML = '';
    var wrap = document.createElement('div');
    wrap.className = 'list-view';
    var h2 = document.createElement('h2');
    h2.textContent = 'COA / 성적서';
    wrap.appendChild(h2);
    var filterDiv = document.createElement('div');
    filterDiv.className = 'form-field';
    filterDiv.style.marginBottom = '12px';
    filterDiv.innerHTML = '<label>품목</label><input type="text" id="coaItem" placeholder="품목코드" style="width:110px" /> ' +
      '<label>LOT</label><input type="text" id="coaLot" placeholder="LOT번호" style="width:140px" /> ' +
      '<label>규격</label><input type="text" id="coaSpec" placeholder="규격코드(선택)" style="width:110px" /> ' +
      '<button type="button" class="btn-save" id="coaPreviewBtn">COA 미리보기</button> ' +
      '<button type="button" class="btn-save" id="coaPrintBtn">인쇄(PDF 저장)</button>';
    wrap.appendChild(filterDiv);
    var msg = document.createElement('p');
    msg.className = 'text-secondary';
    msg.textContent = '품목·LOT 기준으로 검사 결과와 규격을 모아 COA(성적서)를 생성합니다. 브라우저 인쇄 기능으로 PDF로 저장할 수 있습니다.';
    wrap.appendChild(msg);
    var preview = document.createElement('div');
    preview.id = 'coaPreview';
    preview.style.cssText = 'margin-top:12px;background:var(--bg-panel);border:1px solid var(--border-color);border-radius:8px;padding:16px;';
    preview.innerHTML = '<p class="text-secondary">상단에서 품목·LOT를 입력한 후 [COA 미리보기]를 눌러주세요.</p>';
    wrap.appendChild(preview);
    container.appendChild(wrap);

    function buildCoa() {
      var itemCd = (document.getElementById('coaItem') && document.getElementById('coaItem').value) || '';
      var lotNo = (document.getElementById('coaLot') && document.getElementById('coaLot').value) || '';
      var specCd = (document.getElementById('coaSpec') && document.getElementById('coaSpec').value) || '';
      if (!itemCd || !lotNo) { alert('품목과 LOT를 입력하세요.'); return; }
      var previewEl = document.getElementById('coaPreview');
      previewEl.innerHTML = '조회 중...';
      Promise.all([
        window.MES_DB.getAll('inspection_result'),
        window.MES_DB.getAll('quality_spec_master'),
        window.MES_DB.getAll('production_result'),
        window.MES_DB.getAll('production_order'),
        window.MES_DB.getAll('sales_order'),
        window.MES_DB.getAll('item_master'),
        window.MES_DB.getAll('partner_master'),
        window.MES_DB.getAll('shipment')
      ]).then(function (res) {
        var insp = (res[0] || []).filter(function (r) { return r.item_cd === itemCd && r.lot_no === lotNo && (!specCd || r.spec_cd === specCd); });
        var specs = (res[1] || []).reduce(function (a, s) { a[s.spec_cd] = s; return a; }, {});
        var pr = (res[2] || []).find(function (r) { return r.item_cd === itemCd && r.lot_no === lotNo; }) || {};
        var po = (res[3] || []).find(function (p) { return p.order_no === pr.order_no; }) || {};
        var so = (res[4] || []).find(function (s) { return s.so_no === (po.so_no || pr.so_no); }) || {};
        var items = (res[5] || []).reduce(function (a, i) { a[i.item_cd] = i; return a; }, {});
        var partners = (res[6] || []).reduce(function (a, p) { a[p.partner_cd] = p; return a; }, {});
        var ship = (res[7] || []).find(function (s) { return s.lot_no === lotNo && s.item_cd === itemCd; }) || {};
        if (!insp.length) {
          previewEl.innerHTML = '<p>해당 품목/LOT의 검사 이력이 없습니다.</p>';
          return;
        }
        var item = items[itemCd] || {};
        var cust = partners[so.customer_cd || ship.customer_cd] || {};
        var today = new Date().toISOString().slice(0, 10);
        var rows = insp.map(function (r) {
          var sp = specs[r.spec_cd] || {};
          return {
            spec_cd: r.spec_cd,
            spec_name: sp.spec_name_en || r.spec_cd || '',
            uom: sp.uom || r.uom || '',
            target: sp.target_val,
            usl: sp.usl,
            lsl: sp.lsl,
            value: r.result_val,
            pass: r.pass_yn
          };
        });
        var html = '';
        html += '<div style="text-align:center;margin-bottom:16px;"><h2 style="margin:0;">JSCORP COA (Certificate of Analysis)</h2><div style="font-size:12px;color:var(--text-secondary);">발행일: ' + today + '</div></div>';
        html += '<table style="width:100%;font-size:12px;margin-bottom:12px;"><tr><td><strong>고객사</strong>: ' + (cust.partner_name_en || so.customer_cd || ship.customer_cd || '-') + '</td><td><strong>SO번호</strong>: ' + ((so.so_no || pr.so_no || ship.so_no) || '-') + '</td></tr>' +
          '<tr><td><strong>품목</strong>: ' + (item.item_cd || itemCd) + ' / ' + (item.item_name_en || '') + '</td><td><strong>LOT</strong>: ' + lotNo + '</td></tr>' +
          '<tr><td><strong>출하일</strong>: ' + (ship.shipment_dt || '-') + '</td><td><strong>수량</strong>: ' + (ship.qty != null ? ship.qty : (pr.result_qty != null ? pr.result_qty : '-')) + '</td></tr></table>';
        html += '<div class="table-wrap"><table class="data-table"><thead><tr><th>규격코드</th><th>항목명</th><th>단위</th><th>LSL</th><th>TARGET</th><th>USL</th><th>측정값</th><th>합격</th></tr></thead><tbody>';
        rows.forEach(function (r) {
          html += '<tr><td>' + (r.spec_cd || '') + '</td><td>' + (r.spec_name || '') + '</td><td>' + (r.uom || '') + '</td><td>' + (r.lsl != null ? r.lsl : '') + '</td><td>' + (r.target != null ? r.target : '') + '</td><td>' + (r.usl != null ? r.usl : '') + '</td><td>' + (r.value != null ? r.value : '') + '</td><td>' + (r.pass || '') + '</td></tr>';
        });
        html += '</tbody></table></div>';
        html += '<div style="margin-top:16px;font-size:12px;"><strong>비고</strong>: 본 성적서는 JSCORP 내부 검사 데이터 기준으로 자동 생성되었습니다.</div>';
        previewEl.innerHTML = html;
      }).catch(function (e) {
        document.getElementById('coaPreview').innerHTML = '<p>COA 생성 중 오류가 발생했습니다.</p>';
      });
    }

    var btnPrev = document.getElementById('coaPreviewBtn');
    if (btnPrev) btnPrev.addEventListener('click', buildCoa);
    var btnPrint = document.getElementById('coaPrintBtn');
    if (btnPrint) btnPrint.addEventListener('click', function () {
      var el = document.getElementById('coaPreview');
      if (!el) return;
      var win = window.open('', '_blank');
      win.document.write('<html><head><title>COA</title><style>body{font-family:Arial,Helvetica,sans-serif;font-size:12px;} table{border-collapse:collapse;width:100%;} th,td{border:1px solid #333;padding:4px;text-align:left;} h2{margin:0 0 8px 0;}</style></head><body>' + el.innerHTML + '</body></html>');
      win.document.close();
      win.focus();
      setTimeout(function () { win.print(); win.close(); }, 300);
    });
  }

  function renderKpiView(container) {
    container.innerHTML = '';
    var wrap = document.createElement('div');
    wrap.className = 'list-view';
    var h2 = document.createElement('h2');
    h2.textContent = 'KPI 리포트';
    wrap.appendChild(h2);
    var filterDiv = document.createElement('div');
    filterDiv.className = 'form-field';
    filterDiv.style.marginBottom = '12px';
    var today = new Date().toISOString().slice(0, 10);
    var firstDay = today.slice(0, 8) + '01';
    filterDiv.innerHTML = '<label>시작일</label><input type="date" id="kpiFromDt" value="' + firstDay + '" /> ' +
      '<label>종료일</label><input type="date" id="kpiToDt" value="' + today + '" /> ' +
      '<label>집계단위</label><select id="kpiUnit"><option value="">전체</option><option value="DAY">일</option><option value="WEEK">주</option><option value="MONTH">월</option></select> ' +
      '<button type="button" class="btn-save" id="kpiRefreshBtn">조회</button> <button type="button" class="btn-save" id="kpiCsvBtn">CSV 다운로드</button>';
    wrap.appendChild(filterDiv);
    var sectionProd = document.createElement('div');
    sectionProd.className = 'kpi-section';
    sectionProd.innerHTML = '<h3>생산 KPI</h3><div id="kpiCardsProd" class="dashboard-cards">로딩 중...</div>';
    wrap.appendChild(sectionProd);
    var sectionQual = document.createElement('div');
    sectionQual.className = 'kpi-section';
    sectionQual.innerHTML = '<h3>품질 KPI</h3><div id="kpiCardsQual" class="dashboard-cards">로딩 중...</div>';
    wrap.appendChild(sectionQual);
    var sectionEquip = document.createElement('div');
    sectionEquip.className = 'kpi-section';
    sectionEquip.innerHTML = '<h3>설비 KPI</h3><div id="kpiCardsEquip" class="dashboard-cards">로딩 중...</div>';
    wrap.appendChild(sectionEquip);
    var sectionShip = document.createElement('div');
    sectionShip.className = 'kpi-section';
    sectionShip.innerHTML = '<h3>출하·물류 KPI</h3><div id="kpiCardsShip" class="dashboard-cards">로딩 중...</div>';
    wrap.appendChild(sectionShip);
    container.appendChild(wrap);

    var lastKpiData = null;

    function dateInRange(dtStr, fromDt, toDt) {
      if (!dtStr) return false;
      var d = (dtStr + '').substring(0, 10);
      if (fromDt && d < fromDt) return false;
      if (toDt && d > toDt) return false;
      return true;
    }

    function getDt(r, field) {
      var v = r[field] || r.result_dt || r.plan_dt || r.transaction_dt || r.shipment_dt || r.plan_dt || r.done_dt || r.issue_dt || r.record_dt;
      return v ? (v + '').substring(0, 10) : '';
    }

    function runKpi() {
      var fromDt = (document.getElementById('kpiFromDt') && document.getElementById('kpiFromDt').value) || '';
      var toDt = (document.getElementById('kpiToDt') && document.getElementById('kpiToDt').value) || '';
      Promise.all([
        window.MES_DB.getAll('sales_order'),
        window.MES_DB.getAll('production_order'),
        window.MES_DB.getAll('production_result'),
        window.MES_DB.getAll('warehouse_transaction'),
        window.MES_DB.getAll('inspection_result'),
        window.MES_DB.getAll('defect_record'),
        window.MES_DB.getAll('corrective_action'),
        window.MES_DB.getAll('equipment_maintenance'),
        window.MES_DB.getAll('shipment'),
        window.MES_DB.getAll('dispatch_order')
      ]).then(function (res) {
        var so = (res[0] || []).filter(function (r) { return dateInRange(r.due_date, fromDt, toDt); });
        var po = (res[1] || []).filter(function (r) { return dateInRange(getDt(r, 'plan_start_dt'), fromDt, toDt); });
        var pr = (res[2] || []).filter(function (r) { return dateInRange(r.result_dt, fromDt, toDt); });
        var wt = (res[3] || []).filter(function (r) { return dateInRange(r.transaction_dt, fromDt, toDt); });
        var ir = (res[4] || []).filter(function (r) { return dateInRange(r.result_dt, fromDt, toDt); });
        var dr = (res[5] || []).filter(function (r) { return dateInRange(r.record_dt, fromDt, toDt); });
        var car = (res[6] || []).filter(function (r) { return dateInRange(r.issue_dt, fromDt, toDt); });
        var em = (res[7] || []).filter(function (r) { return dateInRange(r.plan_dt, fromDt, toDt) || dateInRange(r.done_dt, fromDt, toDt); });
        var sh = (res[8] || []).filter(function (r) { return dateInRange(r.shipment_dt, fromDt, toDt); });
        var disp = (res[9] || []).filter(function (r) { return dateInRange(r.plan_dt, fromDt, toDt); });

        var totalProduced = pr.reduce(function (s, r) { return s + (Number(r.result_qty) || 0); }, 0);
        var defectQty = dr.reduce(function (s, r) { return s + (Number(r.defect_qty) || 0); }, 0);
        var passCount = ir.filter(function (r) { return r.pass_yn === 'Y' || r.pass_yn === '1'; }).length;
        var yieldRate = ir.length ? ((passCount / ir.length) * 100).toFixed(1) + '%' : '-';
        var poCompleted = po.filter(function (r) { return r.status === 'COMPLETED'; }).length;
        var poCompleteRate = po.length ? ((poCompleted / po.length) * 100).toFixed(1) + '%' : '-';
        var carOpen = car.filter(function (r) { return r.status !== 'CLOSED'; }).length;
        var emDone = em.filter(function (r) { return r.done_dt; }).length;
        var shipQty = sh.reduce(function (s, r) { return s + (Number(r.qty) || 0); }, 0);
        var dispCompleted = disp.filter(function (r) { return r.status === 'COMPLETED'; }).length;

        lastKpiData = { fromDt: fromDt, toDt: toDt, so: so.length, po: po.length, pr: pr.length, totalProduced: totalProduced, poCompleteRate: poCompleteRate, ir: ir.length, yieldRate: yieldRate, dr: dr.length, defectQty: defectQty, carOpen: carOpen, em: em.length, emDone: emDone, sh: sh.length, shipQty: shipQty, dispCompleted: dispCompleted, wt: wt.length };

        var cardsProd = document.getElementById('kpiCardsProd');
        if (cardsProd) cardsProd.innerHTML =
          '<div class="card"><span class="card-value">' + so.length + '</span><span class="card-label">영업오더</span></div>' +
          '<div class="card"><span class="card-value">' + po.length + '</span><span class="card-label">생산오더</span></div>' +
          '<div class="card"><span class="card-value">' + pr.length + '</span><span class="card-label">생산실적건수</span></div>' +
          '<div class="card"><span class="card-value">' + totalProduced + '</span><span class="card-label">총생산수량</span></div>' +
          '<div class="card"><span class="card-value">' + poCompleteRate + '</span><span class="card-label">완료율</span></div>';
        var cardsQual = document.getElementById('kpiCardsQual');
        if (cardsQual) cardsQual.innerHTML =
          '<div class="card"><span class="card-value">' + ir.length + '</span><span class="card-label">검사건수</span></div>' +
          '<div class="card"><span class="card-value">' + yieldRate + '</span><span class="card-label">검사수율</span></div>' +
          '<div class="card"><span class="card-value">' + dr.length + '</span><span class="card-label">불량건수</span></div>' +
          '<div class="card"><span class="card-value">' + defectQty + '</span><span class="card-label">불량수량</span></div>' +
          '<div class="card"><span class="card-value">' + carOpen + '</span><span class="card-label">CAR 미종료</span></div>';
        var cardsEquip = document.getElementById('kpiCardsEquip');
        if (cardsEquip) cardsEquip.innerHTML =
          '<div class="card"><span class="card-value">' + em.length + '</span><span class="card-label">보전건수</span></div>' +
          '<div class="card"><span class="card-value">' + emDone + '</span><span class="card-label">보전완료</span></div>';
        var cardsShip = document.getElementById('kpiCardsShip');
        if (cardsShip) cardsShip.innerHTML =
          '<div class="card"><span class="card-value">' + sh.length + '</span><span class="card-label">출하건수</span></div>' +
          '<div class="card"><span class="card-value">' + shipQty + '</span><span class="card-label">출하수량</span></div>' +
          '<div class="card"><span class="card-value">' + dispCompleted + '</span><span class="card-label">배차완료</span></div>' +
          '<div class="card"><span class="card-value">' + wt.length + '</span><span class="card-label">입출고건수</span></div>';
      }).catch(function () {
        ['kpiCardsProd', 'kpiCardsQual', 'kpiCardsEquip', 'kpiCardsShip'].forEach(function (id) {
          var el = document.getElementById(id);
          if (el) el.innerHTML = '<p>조회 실패</p>';
        });
      });
    }

    var refreshBtn = document.getElementById('kpiRefreshBtn');
    if (refreshBtn) refreshBtn.addEventListener('click', runKpi);
    var csvBtn = document.getElementById('kpiCsvBtn');
    if (csvBtn) csvBtn.addEventListener('click', function () {
      if (!lastKpiData) { alert('먼저 조회를 실행하세요.'); return; }
      var d = lastKpiData;
      var rows = [
        ['구분', '지표', '값'],
        ['생산', '영업오더', d.so],
        ['생산', '생산오더', d.po],
        ['생산', '생산실적건수', d.pr],
        ['생산', '총생산수량', d.totalProduced],
        ['생산', '완료율', d.poCompleteRate],
        ['품질', '검사건수', d.ir],
        ['품질', '검사수율', d.yieldRate],
        ['품질', '불량건수', d.dr],
        ['품질', '불량수량', d.defectQty],
        ['품질', 'CAR 미종료', d.carOpen],
        ['설비', '보전건수', d.em],
        ['설비', '보전완료', d.emDone],
        ['출하', '출하건수', d.sh],
        ['출하', '출하수량', d.shipQty],
        ['출하', '배차완료', d.dispCompleted],
        ['자재', '입출고건수', d.wt]
      ];
      var csv = '\uFEFF' + rows.map(function (r) { return r.map(function (x) { return '"' + (x == null ? '' : String(x)) + '"'; }).join(','); }).join('\n');
      var blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'kpi_report_' + (d.fromDt || '') + '_' + (d.toDt || '') + '.csv';
      a.click();
      URL.revokeObjectURL(a.href);
    });
    runKpi();
  }

  function renderTraceReportView(container) {
    container.innerHTML = '';
    var wrap = document.createElement('div');
    wrap.className = 'list-view';
    var h2 = document.createElement('h2');
    h2.textContent = '이력리포트';
    wrap.appendChild(h2);
    var filterDiv = document.createElement('div');
    filterDiv.className = 'form-field';
    filterDiv.style.marginBottom = '12px';
    filterDiv.innerHTML = '<label>시작일</label><input type="text" id="traceFromDt" placeholder="YYYY-MM-DD" /> ' +
      '<label>종료일</label><input type="text" id="traceToDt" placeholder="YYYY-MM-DD" /> ' +
      '<label>LOT</label><input type="text" id="traceLot" placeholder="LOT (선택)" /> ' +
      '<label>영업오더</label><input type="text" id="traceSo" placeholder="SO (선택)" /> ' +
      '<label>품목</label><input type="text" id="traceItem" placeholder="품목 (선택)" /> ' +
      '<button type="button" class="btn-save" id="traceReportBtn">조회</button> ' +
      '<button type="button" class="btn-cancel" id="traceReportCsv">CSV 다운로드</button>';
    wrap.appendChild(filterDiv);
    var tableWrap = document.createElement('div');
    tableWrap.className = 'table-wrap';
    tableWrap.innerHTML = '<table class="data-table"><thead><tr><th>유형</th><th>일시</th><th>LOT</th><th>품목</th><th>상세</th><th>참조</th></tr></thead><tbody id="traceReportTbody"></tbody></table>';
    wrap.appendChild(tableWrap);
    container.appendChild(wrap);

    var lastRows = [];

    function runReport() {
      var fromDt = (document.getElementById('traceFromDt') && document.getElementById('traceFromDt').value) || '';
      var toDt = (document.getElementById('traceToDt') && document.getElementById('traceToDt').value) || '';
      var lot = (document.getElementById('traceLot') && document.getElementById('traceLot').value) || '';
      var so = (document.getElementById('traceSo') && document.getElementById('traceSo').value) || '';
      var item = (document.getElementById('traceItem') && document.getElementById('traceItem').value) || '';
      Promise.all([
        window.MES_DB.getAll('production_result'),
        window.MES_DB.getAll('inspection_result'),
        window.MES_DB.getAll('defect_record'),
        window.MES_DB.getAll('corrective_action'),
        window.MES_DB.getAll('warehouse_transaction'),
        window.MES_DB.getAll('shipment')
      ]).then(function (res) {
        var pr = res[0] || [], ir = res[1] || [], dr = res[2] || [], car = res[3] || [], wt = res[4] || [], sh = res[5] || [];
        function inRange(dt) {
          if (!dt) return true;
          var d = (dt || '').toString().substring(0, 10);
          if (fromDt && d < fromDt) return false;
          if (toDt && d > toDt) return false;
          return true;
        }
        function matchLot(l) { return !lot || (l || '').indexOf(lot) >= 0; }
        function matchItem(i) { return !item || (i || '').indexOf(item) >= 0; }
        var rows = [];
        pr.filter(function (r) { return inRange(r.result_dt) && matchLot(r.lot_no) && matchItem(r.item_cd); }).forEach(function (r) {
          rows.push({ type: '생산실적', dt: r.result_dt, lot: r.lot_no, item: r.item_cd, detail: (r.order_no || '') + ' ' + (r.result_qty != null ? r.result_qty : '') + ' ' + (r.process_cd || ''), ref: r.order_no || '' });
        });
        ir.filter(function (r) { return inRange(r.result_dt) && matchLot(r.lot_no) && matchItem(r.item_cd); }).forEach(function (r) {
          rows.push({ type: '검사', dt: r.result_dt, lot: r.lot_no, item: r.item_cd, detail: (r.spec_cd || '') + ' ' + (r.result_val != null ? r.result_val : '') + ' ' + (r.pass_yn || ''), ref: '' });
        });
        dr.filter(function (r) { return inRange(r.record_dt) && matchLot(r.lot_no) && matchItem(r.item_cd); }).forEach(function (r) {
          rows.push({ type: '불량', dt: r.record_dt, lot: r.lot_no, item: r.item_cd, detail: (r.defect_type || '') + ' ' + (r.defect_qty != null ? r.defect_qty : ''), ref: '' });
        });
        car.filter(function (r) { return inRange(r.issue_dt) && matchLot(r.lot_no) && matchItem(r.item_cd); }).forEach(function (r) {
          rows.push({ type: 'CAR', dt: r.issue_dt, lot: r.lot_no, item: r.item_cd, detail: (r.car_no || '') + ' ' + (r.status || ''), ref: r.car_no || '' });
        });
        wt.filter(function (r) { return inRange(r.transaction_dt) && matchLot(r.lot_no) && matchItem(r.item_cd); }).forEach(function (r) {
          rows.push({ type: '입출고', dt: r.transaction_dt, lot: r.lot_no, item: r.item_cd, detail: (r.transaction_type || '') + ' ' + (r.qty != null ? r.qty : '') + ' ' + (r.warehouse_cd || ''), ref: r.transaction_no || '' });
        });
        sh.filter(function (r) { return inRange(r.shipment_dt) && matchLot(r.lot_no); }).forEach(function (r) {
          rows.push({ type: '출하', dt: r.shipment_dt, lot: r.lot_no, item: '', detail: (r.so_no || '') + ' ' + (r.qty != null ? r.qty : '') + ' ' + (r.status || ''), ref: r.so_no || '' });
        });
        if (so) rows = rows.filter(function (r) { return (r.ref || '').indexOf(so) >= 0 || (r.detail || '').indexOf(so) >= 0; });
        rows.sort(function (a, b) { return (a.dt || '').localeCompare(b.dt || ''); });
        lastRows = rows;
        var tbody = document.getElementById('traceReportTbody');
        if (!tbody) return;
        tbody.innerHTML = '';
        rows.forEach(function (r) {
          var tr = document.createElement('tr');
          tr.innerHTML = '<td>' + (r.type || '') + '</td><td>' + (r.dt || '') + '</td><td>' + (r.lot || '') + '</td><td>' + (r.item || '') + '</td><td>' + (r.detail || '') + '</td><td>' + (r.ref || '') + '</td>';
          tbody.appendChild(tr);
        });
        if (rows.length === 0) tbody.innerHTML = '<tr><td colspan="6">조건에 맞는 이력이 없습니다.</td></tr>';
      });
    }

    document.getElementById('traceReportBtn').addEventListener('click', runReport);
    document.getElementById('traceReportCsv').addEventListener('click', function () {
      if (!lastRows.length) { alert('먼저 조회를 실행하세요.'); return; }
      var headers = ['유형', '일시', 'LOT', '품목', '상세', '참조'];
      var csv = '\uFEFF' + headers.join(',') + '\n' + lastRows.map(function (r) {
        return [r.type, r.dt, r.lot, r.item, (r.detail || '').replace(/"/g, '""'), r.ref].map(function (x) { return '"' + (x == null ? '' : String(x)) + '"'; }).join(',');
      }).join('\n');
      var blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'trace_report_' + new Date().toISOString().slice(0, 10) + '.csv';
      a.click();
      URL.revokeObjectURL(a.href);
    });
    runReport();
  }

  function renderDispatchExecutionView(container) {
    container.innerHTML = '';
    var wrap = document.createElement('div');
    wrap.className = 'list-view';
    var h2 = document.createElement('h2');
    h2.textContent = '배차 실행·실적';
    wrap.appendChild(h2);
    var p = document.createElement('p');
    p.className = 'text-secondary';
    p.textContent = '배차 건별로 확정/출발/도착/완료 처리 및 출발·도착 일시를 입력합니다.';
    wrap.appendChild(p);
    var tableWrap = document.createElement('div');
    tableWrap.className = 'table-wrap';
    tableWrap.innerHTML = '<table class="data-table"><thead><tr><th>배차번호</th><th>SO</th><th>차량</th><th>배차일</th><th>출발지</th><th>도착지</th><th>상태</th><th>출발일시</th><th>도착일시</th><th>처리</th></tr></thead><tbody id="dispatchExecTbody"></tbody></table>';
    wrap.appendChild(tableWrap);
    container.appendChild(wrap);

    function statusNext(s) {
      if (s === 'PLANNED') return 'CONFIRMED';
      if (s === 'CONFIRMED') return 'DEPARTED';
      if (s === 'DEPARTED') return 'ARRIVED';
      if (s === 'ARRIVED') return 'COMPLETED';
      return s;
    }

    function load() {
      Promise.all([window.MES_DB.getAll('dispatch_order'), window.MES_DB.getAll('vehicle_master')]).then(function (res) {
        var list = res[0] || [];
        var vm = (res[1] || []).reduce(function (acc, v) { acc[v.vehicle_cd] = v.vehicle_no || v.vehicle_cd; return acc; }, {});
        var tbody = document.getElementById('dispatchExecTbody');
        if (!tbody) return;
        tbody.innerHTML = '';
        list.forEach(function (r) {
          var tr = document.createElement('tr');
          tr.dataset.id = r.id;
          var nextSt = statusNext(r.status || 'PLANNED');
          var now = new Date().toISOString().slice(0, 19).replace('T', ' ');
          var btn = nextSt !== (r.status || '') ? '<button type="button" class="btn-save dispatch-status-btn" data-id="' + r.id + '" data-next="' + nextSt + '">' + (nextSt === 'CONFIRMED' ? '확정' : nextSt === 'DEPARTED' ? '출발' : nextSt === 'ARRIVED' ? '도착' : nextSt === 'COMPLETED' ? '완료' : nextSt) + '</button>' : '';
          var departVal = r.depart_dt ? (r.depart_dt + '').replace(' ', 'T').slice(0, 16) : '';
          var arriveVal = r.arrive_dt ? (r.arrive_dt + '').replace(' ', 'T').slice(0, 16) : '';
          tr.innerHTML = '<td>' + (r.dispatch_no || '') + '</td><td>' + (r.so_no || '') + '</td><td>' + (vm[r.vehicle_cd] || r.vehicle_cd || '') + '</td><td>' + (r.plan_dt || '') + '</td><td>' + (r.from_location || '') + '</td><td>' + (r.to_location || '') + '</td><td>' + (r.status || '') + '</td><td><input type="datetime-local" id="depart_' + r.id + '" value="' + departVal + '" step="1" /></td><td><input type="datetime-local" id="arrive_' + r.id + '" value="' + arriveVal + '" step="1" /></td><td>' + btn + '</td>';
          tbody.appendChild(tr);
        });
        if (list.length === 0) tbody.innerHTML = '<tr><td colspan="10">배차 계획이 없습니다.</td></tr>';
        wrap.querySelectorAll('.dispatch-status-btn').forEach(function (btn) {
          btn.addEventListener('click', function () {
            var id = parseInt(btn.dataset.id, 10);
            var next = btn.dataset.next;
            var departEl = document.getElementById('depart_' + id);
            var arriveEl = document.getElementById('arrive_' + id);
            var departDt = departEl && departEl.value ? departEl.value.replace('T', ' ') + ':00' : '';
            var arriveDt = arriveEl && arriveEl.value ? arriveEl.value.replace('T', ' ') + ':00' : '';
            window.MES_DB.get('dispatch_order', id).then(function (row) {
              if (!row) return;
              row.status = next;
              if (next === 'DEPARTED' && departDt) row.depart_dt = departDt;
              if (next === 'ARRIVED' || next === 'COMPLETED') { if (arriveDt) row.arrive_dt = arriveDt; }
              return window.MES_DB.put('dispatch_order', row);
            }).then(function () { load(); });
          });
        });
      });
    }
    load();
  }

  function renderDispatchHistoryView(container) {
    container.innerHTML = '';
    var wrap = document.createElement('div');
    wrap.className = 'list-view';
    var h2 = document.createElement('h2');
    h2.textContent = '배차 이력·리포트';
    wrap.appendChild(h2);
    var filterDiv = document.createElement('div');
    filterDiv.className = 'form-field';
    filterDiv.style.marginBottom = '12px';
    filterDiv.innerHTML = '<label>기간</label><input type="date" id="dispHistFrom" /> ~ <input type="date" id="dispHistTo" /> ' +
      '<label>차량</label><input type="text" id="dispHistVehicle" placeholder="차량코드" /> ' +
      '<label>SO</label><input type="text" id="dispHistSo" placeholder="SO번호" /> ' +
      '<button type="button" class="btn-save" id="dispHistBtn">조회</button> <button type="button" class="btn-save" id="dispHistCsv">CSV 다운로드</button>';
    wrap.appendChild(filterDiv);
    var tableWrap = document.createElement('div');
    tableWrap.className = 'table-wrap';
    tableWrap.innerHTML = '<table class="data-table"><thead><tr><th>배차번호</th><th>SO</th><th>출하ID</th><th>차량</th><th>배차일</th><th>출발지</th><th>도착지</th><th>상태</th><th>출발일시</th><th>도착일시</th></tr></thead><tbody id="dispHistTbody"></tbody></table>';
    wrap.appendChild(tableWrap);
    container.appendChild(wrap);

    var lastRows = [];
    function runHistory() {
      var fromDt = (document.getElementById('dispHistFrom') && document.getElementById('dispHistFrom').value) || '';
      var toDt = (document.getElementById('dispHistTo') && document.getElementById('dispHistTo').value) || '';
      var vehicle = (document.getElementById('dispHistVehicle') && document.getElementById('dispHistVehicle').value) || '';
      var so = (document.getElementById('dispHistSo') && document.getElementById('dispHistSo').value) || '';
      window.MES_DB.getAll('dispatch_order').then(function (list) {
        function inRange(d) {
          if (!d) return true;
          var dStr = (d || '').toString().substring(0, 10);
          if (fromDt && dStr < fromDt) return false;
          if (toDt && dStr > toDt) return false;
          return true;
        }
        lastRows = list.filter(function (r) {
          if (!inRange(r.plan_dt)) return false;
          if (vehicle && (r.vehicle_cd || '').indexOf(vehicle) < 0) return false;
          if (so && (r.so_no || '').indexOf(so) < 0) return false;
          return true;
        });
        var tbody = document.getElementById('dispHistTbody');
        if (!tbody) return;
        tbody.innerHTML = '';
        lastRows.forEach(function (r) {
          var tr = document.createElement('tr');
          tr.innerHTML = '<td>' + (r.dispatch_no || '') + '</td><td>' + (r.so_no || '') + '</td><td>' + (r.shipment_id != null ? r.shipment_id : '') + '</td><td>' + (r.vehicle_cd || '') + '</td><td>' + (r.plan_dt || '') + '</td><td>' + (r.from_location || '') + '</td><td>' + (r.to_location || '') + '</td><td>' + (r.status || '') + '</td><td>' + (r.depart_dt || '') + '</td><td>' + (r.arrive_dt || '') + '</td>';
          tbody.appendChild(tr);
        });
        if (lastRows.length === 0) tbody.innerHTML = '<tr><td colspan="10">조건에 맞는 이력이 없습니다.</td></tr>';
      });
    }
    document.getElementById('dispHistBtn').addEventListener('click', runHistory);
    document.getElementById('dispHistCsv').addEventListener('click', function () {
      if (!lastRows.length) { alert('먼저 조회를 실행하세요.'); return; }
      var headers = ['배차번호', 'SO', '출하ID', '차량', '배차일', '출발지', '도착지', '상태', '출발일시', '도착일시'];
      var csv = '\uFEFF' + headers.join(',') + '\n' + lastRows.map(function (r) {
        return [r.dispatch_no, r.so_no, r.shipment_id, r.vehicle_cd, r.plan_dt, r.from_location, r.to_location, r.status, r.depart_dt, r.arrive_dt].map(function (x) { return '"' + (x == null ? '' : String(x)) + '"'; }).join(',');
      }).join('\n');
      var blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'dispatch_history_' + new Date().toISOString().slice(0, 10) + '.csv';
      a.click();
      URL.revokeObjectURL(a.href);
    });
    runHistory();
  }

  function renderExportDocumentView(container) {
    container.innerHTML = '';
    var wrap = document.createElement('div');
    wrap.className = 'list-view';
    var h2 = document.createElement('h2');
    h2.textContent = '수출서류';
    wrap.appendChild(h2);
    var p = document.createElement('p');
    p.className = 'text-secondary';
    p.textContent = 'SO/출하를 선택하면 Invoice·Packing List·B/L 요약 정보를 확인할 수 있습니다. (PDF 출력은 추후 연동)';
    wrap.appendChild(p);
    var filterDiv = document.createElement('div');
    filterDiv.className = 'form-field';
    filterDiv.style.marginBottom = '12px';
    filterDiv.innerHTML = '<label>SO번호</label><select id="exportDocSo"><option value="">선택</option></select> <label>출하ID</label><select id="exportDocShip"><option value="">선택</option></select> <button type="button" class="btn-save" id="exportDocBtn">조회</button>';
    wrap.appendChild(filterDiv);
    var docPanel = document.createElement('div');
    docPanel.id = 'exportDocPanel';
    docPanel.className = 'form-view';
    docPanel.style.cssText = 'margin-top:16px;padding:16px;border:1px solid #333;';
    docPanel.innerHTML = '<p class="text-secondary">SO 또는 출하를 선택 후 조회하세요.</p>';
    wrap.appendChild(docPanel);
    container.appendChild(wrap);

    Promise.all([window.MES_DB.getAll('sales_order'), window.MES_DB.getAll('shipment'), window.MES_DB.getAll('partner_master'), window.MES_DB.getAll('item_master')]).then(function (res) {
      var soList = res[0] || [], shList = res[1] || [], partners = (res[2] || []).reduce(function (acc, p) { acc[p.partner_cd] = p.partner_name_en; return acc; }, {}), items = (res[3] || []).reduce(function (acc, i) { acc[i.item_cd] = i.item_name_en; return acc; }, {});
      var soSel = document.getElementById('exportDocSo');
      var shipSel = document.getElementById('exportDocShip');
      var soNos = [];
      soList.forEach(function (r) { if (soNos.indexOf(r.so_no) < 0) soNos.push(r.so_no); });
      soNos.forEach(function (no) { var o = document.createElement('option'); o.value = no; o.textContent = no; soSel.appendChild(o); });
      shList.forEach(function (r) { var o = document.createElement('option'); o.value = r.id; o.textContent = (r.so_no || '') + ' (ID:' + r.id + ') ' + (r.shipment_dt || ''); shipSel.appendChild(o); });

      document.getElementById('exportDocBtn').addEventListener('click', function () {
        var soNo = soSel.value;
        var shipId = shipSel.value ? parseInt(shipSel.value, 10) : null;
        var ship = shipId ? shList.filter(function (r) { return r.id === shipId; })[0] : null;
        var soRows = soNo ? soList.filter(function (r) { return r.so_no === soNo; }) : [];
        var html = '<h4>요약</h4><ul>';
        if (ship) {
          html += '<li>출하ID: ' + ship.id + ', SO: ' + (ship.so_no || '') + ', 출하일: ' + (ship.shipment_dt || '') + '</li>';
          html += '<li>거래처: ' + (partners[ship.customer_cd] || ship.customer_cd) + ', LOT: ' + (ship.lot_no || '') + ', 품목: ' + (items[ship.item_cd] || ship.item_cd) + ', 수량: ' + (ship.qty != null ? ship.qty : '') + '</li>';
          html += '<li>Invoice / Packing List / B/L: 동일 출하 기준으로 출력 가능 (PDF 연동 예정)</li>';
        } else if (soRows.length) {
          html += '<li>SO: ' + soNo + ', 라인 수: ' + soRows.length + '</li>';
          soRows.forEach(function (r) { html += '<li>품목: ' + (items[r.item_cd] || r.item_cd) + ', 수량: ' + (r.order_qty != null ? r.order_qty : '') + ', 납기: ' + (r.due_date || '') + ', 거래처: ' + (partners[r.customer_cd] || r.customer_cd) + '</li>'; });
          html += '<li>Invoice / Packing List: SO 기준 출력 (PDF 연동 예정)</li>';
        } else {
          html += '<li>선택된 SO 또는 출하가 없습니다.</li>';
        }
        html += '</ul>';
        document.getElementById('exportDocPanel').innerHTML = html;
      });
    });
  }

  function renderCustomReportView(container) {
    container.innerHTML = '';
    var wrap = document.createElement('div');
    wrap.className = 'list-view';
    var h2 = document.createElement('h2');
    h2.textContent = '사용자 리포트';
    wrap.appendChild(h2);
    var filterDiv = document.createElement('div');
    filterDiv.className = 'form-field';
    filterDiv.style.marginBottom = '12px';
    filterDiv.innerHTML = '<label>리포트 유형</label><select id="customReportType">' +
      '<option value="production">생산실적요약</option>' +
      '<option value="inspection">품질검사요약</option>' +
      '<option value="shipment">출하요약</option>' +
      '<option value="warehouse">입출고요약</option>' +
      '<option value="so_perf">SO별실적</option>' +
      '<option value="maintenance">설비보전이력</option>' +
      '<option value="trace">이력통합</option>' +
      '</select> ' +
      '<label>시작일</label><input type="date" id="customReportFrom" /> ' +
      '<label>종료일</label><input type="date" id="customReportTo" /> ' +
      '<span id="customReportExtraFilter"></span> ' +
      '<button type="button" class="btn-save" id="customReportBtn">조회</button> <button type="button" class="btn-save" id="customReportCsv">CSV 다운로드</button>';
    wrap.appendChild(filterDiv);
    var tableWrap = document.createElement('div');
    tableWrap.className = 'table-wrap';
    tableWrap.innerHTML = '<table class="data-table"><thead id="customReportThead"><tr><th>데이터</th></tr></thead><tbody id="customReportTbody"></tbody></table>';
    wrap.appendChild(tableWrap);
    container.appendChild(wrap);

    var today = new Date().toISOString().slice(0, 10);
    var firstDay = today.slice(0, 8) + '01';
    var fromEl = document.getElementById('customReportFrom');
    var toEl = document.getElementById('customReportTo');
    if (fromEl) fromEl.value = firstDay;
    if (toEl) toEl.value = today;

    var lastRows = [];
    var lastHeaders = [];

    function setExtraFilter(type) {
      var extra = document.getElementById('customReportExtraFilter');
      if (!extra) return;
      if (type === 'production') extra.innerHTML = '<label>품목</label><input type="text" id="customItem" placeholder="품목코드" /> <label>공정</label><input type="text" id="customProcess" placeholder="공정" />';
      else if (type === 'inspection') extra.innerHTML = '<label>품목</label><input type="text" id="customItem" placeholder="품목" /> <label>검사유형</label><input type="text" id="customInspType" placeholder="FINAL 등" />';
      else if (type === 'shipment') extra.innerHTML = '<label>SO</label><input type="text" id="customSo" placeholder="SO번호" /> <label>거래처</label><input type="text" id="customPartner" placeholder="거래처" />';
      else if (type === 'warehouse') extra.innerHTML = '<label>창고</label><input type="text" id="customWh" placeholder="창고코드" /> <label>품목</label><input type="text" id="customItem" placeholder="품목" /> <select id="customIoType"><option value="">전체</option><option value="IN">입고</option><option value="OUT">출고</option></select>';
      else if (type === 'so_perf') extra.innerHTML = '<label>SO</label><input type="text" id="customSo" placeholder="SO번호" />';
      else if (type === 'maintenance') extra.innerHTML = '<label>설비</label><input type="text" id="customEquip" placeholder="설비코드" /> <label>보전유형</label><input type="text" id="customMaintType" placeholder="PREVENTIVE 등" />';
      else if (type === 'trace') extra.innerHTML = '<label>LOT</label><input type="text" id="customLot" placeholder="LOT" /> <label>SO</label><input type="text" id="customSo" placeholder="SO" /> <label>품목</label><input type="text" id="customItem" placeholder="품목" />';
      else extra.innerHTML = '';
    }

    document.getElementById('customReportType').addEventListener('change', function () { setExtraFilter(this.value); });
    setExtraFilter('production');

    function runCustomReport() {
      var type = (document.getElementById('customReportType') && document.getElementById('customReportType').value) || 'production';
      var fromDt = (document.getElementById('customReportFrom') && document.getElementById('customReportFrom').value) || '';
      var toDt = (document.getElementById('customReportTo') && document.getElementById('customReportTo').value) || '';
      function inRange(dt) {
        if (!dt) return true;
        var d = (dt + '').substring(0, 10);
        if (fromDt && d < fromDt) return false;
        if (toDt && d > toDt) return false;
        return true;
      }

      Promise.all([
        window.MES_DB.getAll('production_result'),
        window.MES_DB.getAll('inspection_result'),
        window.MES_DB.getAll('shipment'),
        window.MES_DB.getAll('warehouse_transaction'),
        window.MES_DB.getAll('sales_order'),
        window.MES_DB.getAll('production_order'),
        window.MES_DB.getAll('equipment_maintenance'),
        window.MES_DB.getAll('defect_record'),
        window.MES_DB.getAll('corrective_action')
      ]).then(function (res) {
        var pr = res[0] || [], ir = res[1] || [], sh = res[2] || [], wt = res[3] || [], so = res[4] || [], poList = res[5] || [], em = res[6] || [], dr = res[7] || [], car = res[8] || [];
        var item = (document.getElementById('customItem') && document.getElementById('customItem').value) || '';
        var soVal = (document.getElementById('customSo') && document.getElementById('customSo').value) || '';
        var partner = (document.getElementById('customPartner') && document.getElementById('customPartner').value) || '';
        var wh = (document.getElementById('customWh') && document.getElementById('customWh').value) || '';
        var ioType = (document.getElementById('customIoType') && document.getElementById('customIoType').value) || '';
        var process = (document.getElementById('customProcess') && document.getElementById('customProcess').value) || '';
        var inspType = (document.getElementById('customInspType') && document.getElementById('customInspType').value) || '';
        var equip = (document.getElementById('customEquip') && document.getElementById('customEquip').value) || '';
        var maintType = (document.getElementById('customMaintType') && document.getElementById('customMaintType').value) || '';
        var lot = (document.getElementById('customLot') && document.getElementById('customLot').value) || '';

        var rows = [];
        var headers = [];

        if (type === 'production') {
          headers = ['일자', '품목', '공정', 'LOT', '실적수량', '작업지시번호', '실적일시'];
          pr = pr.filter(function (r) { return inRange(r.result_dt) && (!item || (r.item_cd || '').indexOf(item) >= 0) && (!process || (r.process_cd || '').indexOf(process) >= 0); });
          rows = pr.map(function (r) { return [ (r.result_dt || '').substring(0, 10), r.item_cd || '', r.process_cd || '', r.lot_no || '', r.result_qty != null ? r.result_qty : '', r.order_no || '', r.result_dt || '' ]; });
        } else if (type === 'inspection') {
          headers = ['일자', 'LOT', '품목', '검사유형', '규격', '측정값', '합격', '검사일시'];
          ir = ir.filter(function (r) { return inRange(r.result_dt) && (!item || (r.item_cd || '').indexOf(item) >= 0) && (!inspType || (r.inspection_type || '').indexOf(inspType) >= 0); });
          rows = ir.map(function (r) { return [ (r.result_dt || '').substring(0, 10), r.lot_no || '', r.item_cd || '', r.inspection_type || '', r.spec_cd || '', r.result_val != null ? r.result_val : '', r.pass_yn || '', r.result_dt || '' ]; });
        } else if (type === 'shipment') {
          headers = ['출하일', 'SO', '거래처', 'LOT', '품목', '수량', '상태'];
          sh = sh.filter(function (r) { return inRange(r.shipment_dt) && (!soVal || (r.so_no || '').indexOf(soVal) >= 0) && (!partner || (r.customer_cd || '').indexOf(partner) >= 0); });
          rows = sh.map(function (r) { return [ r.shipment_dt || '', r.so_no || '', r.customer_cd || '', r.lot_no || '', r.item_cd || '', r.qty != null ? r.qty : '', r.status || '' ]; });
        } else if (type === 'warehouse') {
          headers = ['일시', '전표번호', '구분', '창고', '품목', 'LOT', '수량', '참조'];
          wt = wt.filter(function (r) { return inRange(r.transaction_dt) && (!wh || (r.warehouse_cd || '').indexOf(wh) >= 0) && (!item || (r.item_cd || '').indexOf(item) >= 0) && (!ioType || r.transaction_type === ioType); });
          rows = wt.map(function (r) { return [ r.transaction_dt || '', r.transaction_no || '', r.transaction_type || '', r.warehouse_cd || '', r.item_cd || '', r.lot_no || '', r.qty != null ? r.qty : '', r.ref_no || '' ]; });
        } else if (type === 'so_perf') {
          headers = ['SO번호', '라인', '품목', '주문수량', '실적수량', '출하수량', '달성률'];
          so = so.filter(function (r) { return inRange(r.due_date) && (!soVal || (r.so_no || '').indexOf(soVal) >= 0); });
          var orderNoToSo = {};
          poList.forEach(function (po) {
            if (po.so_no != null && po.order_no) orderNoToSo[po.order_no] = po.so_no + '-' + (po.so_line != null ? po.so_line : 1);
          });
          var soResultQty = {};
          pr.filter(function (r) { return inRange(r.result_dt) && r.order_no; }).forEach(function (r) {
            var key = orderNoToSo[r.order_no];
            if (key) { soResultQty[key] = (soResultQty[key] || 0) + (Number(r.result_qty) || 0); }
          });
          var soShipQty = {};
          sh.filter(function (r) { return inRange(r.shipment_dt); }).forEach(function (r) {
            var key = (r.so_no || '') + '-1';
            soShipQty[key] = (soShipQty[key] || 0) + (Number(r.qty) || 0);
          });
          so.forEach(function (r) { var k = (r.so_no || '') + '-' + (r.so_line != null ? r.so_line : 1); r._resultQty = soResultQty[k] || 0; r._shipQty = soShipQty[(r.so_no || '') + '-1'] || soShipQty[k] || 0; });
          rows = so.map(function (r) {
            var orderQty = Number(r.order_qty) || 0;
            var resultQty = r._resultQty || 0;
            var shipQty = r._shipQty || 0;
            var rate = orderQty ? ((shipQty || resultQty) / orderQty * 100).toFixed(1) + '%' : '-';
            return [ r.so_no || '', r.so_line != null ? r.so_line : '', r.item_cd || '', orderQty, resultQty, shipQty, rate ];
          });
        } else if (type === 'maintenance') {
          headers = ['설비', '보전유형', '계획일', '완료일', '결과', '비고'];
          em = em.filter(function (r) { return (inRange(r.plan_dt) || inRange(r.done_dt)) && (!equip || (r.equipment_cd || '').indexOf(equip) >= 0) && (!maintType || (r.maintenance_type || '').indexOf(maintType) >= 0); });
          rows = em.map(function (r) { return [ r.equipment_cd || '', r.maintenance_type || '', r.plan_dt || '', r.done_dt || '', r.result || '', r.remark || '' ]; });
        } else if (type === 'trace') {
          headers = ['유형', '일시', 'LOT', '품목', '상세', '참조'];
          function matchLot(l) { return !lot || (l || '').indexOf(lot) >= 0; }
          function matchItem(i) { return !item || (i || '').indexOf(item) >= 0; }
          pr.filter(function (r) { return inRange(r.result_dt) && matchLot(r.lot_no) && matchItem(r.item_cd); }).forEach(function (r) { rows.push(['생산실적', r.result_dt, r.lot_no, r.item_cd, (r.order_no || '') + ' ' + (r.result_qty != null ? r.result_qty : ''), r.order_no || '']); });
          ir.filter(function (r) { return inRange(r.result_dt) && matchLot(r.lot_no) && matchItem(r.item_cd); }).forEach(function (r) { rows.push(['검사', r.result_dt, r.lot_no, r.item_cd, (r.spec_cd || '') + ' ' + (r.result_val != null ? r.result_val : ''), '']); });
          dr.filter(function (r) { return inRange(r.record_dt) && matchLot(r.lot_no) && matchItem(r.item_cd); }).forEach(function (r) { rows.push(['불량', r.record_dt, r.lot_no, r.item_cd, (r.defect_type || '') + ' ' + (r.defect_qty != null ? r.defect_qty : ''), '']); });
          car.filter(function (r) { return inRange(r.issue_dt) && matchLot(r.lot_no) && matchItem(r.item_cd); }).forEach(function (r) { rows.push(['CAR', r.issue_dt, r.lot_no, r.item_cd, (r.car_no || '') + ' ' + (r.status || ''), r.car_no || '']); });
          wt.filter(function (r) { return inRange(r.transaction_dt) && matchLot(r.lot_no) && matchItem(r.item_cd); }).forEach(function (r) { rows.push(['입출고', r.transaction_dt, r.lot_no, r.item_cd, (r.transaction_type || '') + ' ' + (r.qty != null ? r.qty : ''), r.transaction_no || '']); });
          sh.filter(function (r) { return inRange(r.shipment_dt) && matchLot(r.lot_no); }).forEach(function (r) { rows.push(['출하', r.shipment_dt, r.lot_no, r.item_cd || '', (r.so_no || '') + ' ' + (r.qty != null ? r.qty : ''), r.so_no || '']); });
          if (soVal) rows = rows.filter(function (r) { return (r[5] || '').indexOf(soVal) >= 0 || (r[4] || '').indexOf(soVal) >= 0; });
          rows.sort(function (a, b) { return (a[1] || '').localeCompare(b[1] || ''); });
        }

        lastRows = rows;
        lastHeaders = headers;
        var thead = document.getElementById('customReportThead');
        var tbody = document.getElementById('customReportTbody');
        if (thead) thead.innerHTML = '<tr>' + headers.map(function (h) { return '<th>' + h + '</th>'; }).join('') + '</tr>';
        if (tbody) {
          tbody.innerHTML = '';
          rows.forEach(function (row) {
            var tr = document.createElement('tr');
            tr.innerHTML = row.map(function (c) { return '<td>' + (c != null && c !== undefined ? String(c) : '') + '</td>'; }).join('');
            tbody.appendChild(tr);
          });
          if (rows.length === 0) tbody.innerHTML = '<tr><td colspan="' + headers.length + '">조건에 맞는 데이터가 없습니다.</td></tr>';
        }
      }).catch(function () {
        var tbody = document.getElementById('customReportTbody');
        if (tbody) tbody.innerHTML = '<tr><td colspan="8">조회 실패</td></tr>';
      });
    }

    document.getElementById('customReportBtn').addEventListener('click', runCustomReport);
    document.getElementById('customReportCsv').addEventListener('click', function () {
      if (!lastRows.length) { alert('먼저 조회를 실행하세요.'); return; }
      var csv = '\uFEFF' + lastHeaders.join(',') + '\n' + lastRows.map(function (r) {
        return r.map(function (x) { return '"' + (x == null ? '' : String(x)).replace(/"/g, '""') + '"'; }).join(',');
      }).join('\n');
      var blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'custom_report_' + document.getElementById('customReportType').value + '_' + new Date().toISOString().slice(0, 10) + '.csv';
      a.click();
      URL.revokeObjectURL(a.href);
    });
    runCustomReport();
  }

  function renderUrgentSoView(container) {
    container.innerHTML = '';
    var wrap = document.createElement('div');
    wrap.className = 'list-view';
    var h2 = document.createElement('h2');
    h2.textContent = '긴급 영업오더 반영';
    wrap.appendChild(h2);
    var p = document.createElement('p');
    p.className = 'text-secondary';
    p.textContent = '영업오더 목록에서 선택 후 [계획 반영]을 누르면 해당 SO로 생산계획이 생성/갱신됩니다.';
    wrap.appendChild(p);
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn-save';
    btn.textContent = 'SO 목록 조회';
    wrap.appendChild(btn);
    var tableWrap = document.createElement('div');
    tableWrap.className = 'table-wrap';
    tableWrap.innerHTML = '<table class="data-table"><thead><tr><th></th><th>SO번호</th><th>라인</th><th>품목</th><th>수량</th><th>납기일</th><th>상태</th></tr></thead><tbody id="urgentSoTbody"></tbody></table>';
    wrap.appendChild(tableWrap);
    container.appendChild(wrap);
    function load() {
      Promise.all([window.MES_DB.getAll('sales_order'), window.MES_DB.getAll('production_order')]).then(function (res) {
        var soList = (res[0] || []).filter(function (r) { return r.status === 'CONFIRMED' || r.status === 'DRAFT'; });
        var poList = res[1] || [];
        var poKeys = poList.reduce(function (acc, p) { acc[(p.so_no || '') + '-' + (p.so_line || '')] = true; return acc; }, {});
        var tbody = document.getElementById('urgentSoTbody');
        if (!tbody) return;
        tbody.innerHTML = '';
        soList.forEach(function (so) {
          var key = (so.so_no || '') + '-' + (so.so_line || '');
          var hasPlan = !!poKeys[key];
          var tr = document.createElement('tr');
          tr.innerHTML = '<td><button type="button" class="btn-save btn-reflect" data-so-no="' + (so.so_no || '') + '" data-so-line="' + (so.so_line || '') + '" data-item="' + (so.item_cd || '') + '" data-qty="' + (so.order_qty || '') + '" data-due="' + (so.due_date || '') + '">계획 반영</button></td><td>' + (so.so_no || '') + '</td><td>' + (so.so_line || '') + '</td><td>' + (so.item_cd || '') + '</td><td>' + (so.order_qty || '') + '</td><td>' + (so.due_date || '') + '</td><td>' + (hasPlan ? '계획있음' : '-') + '</td>';
          tbody.appendChild(tr);
        });
        if (soList.length === 0) tbody.innerHTML = '<tr><td colspan="7">영업오더가 없습니다.</td></tr>';
        wrap.querySelectorAll('.btn-reflect').forEach(function (b) {
          b.addEventListener('click', function () {
            var soNo = this.dataset.soNo, soLine = this.dataset.soLine, itemCd = this.dataset.item, qty = this.dataset.qty, due = this.dataset.due;
            var orderNo = 'WO-' + soNo + '-' + soLine;
            window.MES_DB.getAll('production_order').then(function (pos) {
              var existing = pos.find(function (p) { return (p.so_no === soNo && Number(p.so_line) === Number(soLine)); });
              var rec = {
                order_no: orderNo,
                order_line: 1,
                item_cd: itemCd,
                plan_qty: Number(qty) || 0,
                uom: 'MT',
                plan_start_dt: due ? due + ' 00:00:00' : '',
                plan_end_dt: due ? due + ' 23:59:59' : '',
                so_no: soNo,
                so_line: Number(soLine) || 1,
                status: 'DRAFT'
              };
              if (existing && existing.id) rec.id = existing.id;
              return window.MES_DB.put('production_order', rec);
            }).then(function () { load(); alert('계획 반영되었습니다.'); });
          });
        });
      });
    }
    btn.addEventListener('click', load);
    load();
  }

  function renderPlanningScheduleView(container) {
    container.innerHTML = '';
    var wrap = document.createElement('div');
    wrap.className = 'list-view';
    var h2 = document.createElement('h2');
    h2.textContent = '생산계획 (수작업)';
    wrap.appendChild(h2);
    var p = document.createElement('p');
    p.className = 'text-secondary';
    p.textContent = 'SO 미착 건에서 일괄 선택 후 계획 생성, 계획 목록 관리, 엑셀 입출력, 계획 확정';
    wrap.appendChild(p);

    var filterDiv = document.createElement('div');
    filterDiv.className = 'form-field';
    filterDiv.style.cssText = 'margin-bottom:12px;display:flex;flex-wrap:wrap;gap:12px;align-items:center;';
    filterDiv.innerHTML = '<label>시작일</label><input type="date" id="psFrom" /> <label>종료일</label><input type="date" id="psTo" /> ' +
      '<label>품목</label><input type="text" id="psItem" placeholder="품목코드" style="width:100px" /> ' +
      '<label>SO</label><input type="text" id="psSo" placeholder="SO번호" style="width:100px" /> ' +
      '<label>상태</label><select id="psStatus"><option value="">전체</option><option value="DRAFT">DRAFT</option><option value="RELEASED">RELEASED</option><option value="COMPLETED">COMPLETED</option></select> ' +
      '<button type="button" class="btn-save" id="psFilterBtn">조회</button>';
    wrap.appendChild(filterDiv);

    var cardDiv = document.createElement('div');
    cardDiv.id = 'psLoadCards';
    cardDiv.className = 'form-field';
    cardDiv.style.cssText = 'margin-bottom:12px;display:flex;gap:16px;flex-wrap:wrap;';
    wrap.appendChild(cardDiv);

    var actionDiv = document.createElement('div');
    actionDiv.className = 'form-field';
    actionDiv.style.cssText = 'margin-bottom:12px;display:flex;gap:8px;flex-wrap:wrap;';
    actionDiv.innerHTML = '<button type="button" class="btn-save" id="psSoExpand">▼ SO 미착 건</button> ' +
      '<button type="button" class="btn-add" id="psSoToPlan">선택 SO → 계획 생성</button> ' +
      '<button type="button" class="btn-save" id="psAutoDispatch">자동 배분(설비/라인)</button> ' +
      '<button type="button" class="btn-save" id="psExcelDown">엑셀 다운로드</button> ' +
      '<button type="button" class="btn-save" id="psExcelUp">엑셀 업로드</button><input type="file" id="psExcelFile" accept=".csv" style="display:none" /> ' +
      '<button type="button" class="btn-save" id="psConfirmBtn">선택 계획 확정</button>';
    wrap.appendChild(actionDiv);

    var soPanel = document.createElement('div');
    soPanel.id = 'psSoPanel';
    soPanel.style.cssText = 'display:none;margin-bottom:12px;border:1px solid var(--border-color);border-radius:6px;padding:12px;';
    soPanel.innerHTML = '<table class="data-table"><thead><tr><th><input type="checkbox" id="psSoCheckAll" title="전체선택" /></th><th>SO</th><th>라인</th><th>품목</th><th>주문</th><th>잔량</th><th>납기</th></tr></thead><tbody id="psSoTbody"></tbody></table>';
    wrap.appendChild(soPanel);

    var tableWrap = document.createElement('div');
    tableWrap.className = 'table-wrap';
    tableWrap.innerHTML = '<table class="data-table"><thead><tr><th><input type="checkbox" id="psPlanCheckAll" title="전체선택" /></th><th>작업지시</th><th>품목</th><th>수량</th><th>작업장</th><th>시작일</th><th>종료일</th><th>납기</th><th>SO</th><th>우선순위</th><th>상태</th><th>납기준수</th><th></th></tr></thead><tbody id="psPlanTbody"></tbody></table>';
    wrap.appendChild(tableWrap);

    var formPanel = document.createElement('div');
    formPanel.id = 'psFormPanel';
    formPanel.className = 'form-view';
    formPanel.style.cssText = 'margin-top:16px;display:none;border:1px solid #333;padding:16px;';
    formPanel.innerHTML = '<h4 id="psFormTitle">계획 수정</h4>' +
      '<div class="form-field"><label>작업지시번호</label><input type="text" id="psOrderNo" /></div>' +
      '<div class="form-field"><label>품목</label><input type="text" id="psItemCd" /></div>' +
      '<div class="form-field"><label>계획수량</label><input type="number" id="psPlanQty" /></div>' +
      '<div class="form-field"><label>시작일</label><input type="date" id="psStartDt" /></div>' +
      '<div class="form-field"><label>종료일</label><input type="date" id="psEndDt" /></div>' +
      '<div class="form-field"><label>SO</label><input type="text" id="psSoNo" /></div>' +
      '<div class="form-field"><label>우선순위</label><input type="number" id="psPriority" value="0" /></div>' +
      '<div class="form-field"><label>상태</label><select id="psStatusSel"><option value="DRAFT">DRAFT</option><option value="RELEASED">RELEASED</option><option value="COMPLETED">COMPLETED</option></select></div>' +
      '<div class="form-actions"><button type="button" class="btn-save" id="psFormSave">저장</button><button type="button" class="btn-cancel" id="psFormCancel">취소</button></div>';
    wrap.appendChild(formPanel);
    container.appendChild(wrap);

    var today = new Date().toISOString().slice(0, 10);
    var toDate = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);
    var fromEl = document.getElementById('psFrom');
    var toEl = document.getElementById('psTo');
    if (fromEl) fromEl.value = today;
    if (toEl) toEl.value = toDate;

    var editingId = null;
    var soRemainingList = [];
    var planList = [];

    function loadSoRemaining() {
      Promise.all([
        window.MES_DB.getAll('sales_order'),
        window.MES_DB.getAll('production_order'),
        window.MES_DB.getAll('production_result'),
        window.MES_DB.getAll('shipment')
      ]).then(function (res) {
        var soList = (res[0] || []).filter(function (r) { return r.status === 'CONFIRMED'; });
        var poList = res[1] || [];
        var prList = res[2] || [];
        var shList = res[3] || [];
        var poBySo = {};
        poList.forEach(function (p) { poBySo[(p.so_no || '') + '-' + (p.so_line || '')] = p; });
        var prByOrder = {};
        prList.forEach(function (r) {
          var ono = r.order_no || '';
          if (!prByOrder[ono]) prByOrder[ono] = 0;
          prByOrder[ono] += Number(r.result_qty) || 0;
        });
        var producedBySo = {};
        poList.forEach(function (po) {
          var key = (po.so_no || '') + '-' + (po.so_line || '');
          var qty = prByOrder[po.order_no || ''] || 0;
          producedBySo[key] = (producedBySo[key] || 0) + qty;
        });
        var shBySo = {};
        shList.forEach(function (s) {
          var key = (s.so_no || '') + '-1';
          if (!shBySo[key]) shBySo[key] = 0;
          shBySo[key] += Number(s.qty) || 0;
        });
        var shippedBySo = {};
        Object.keys(shBySo).forEach(function (k) {
          var so = k.replace(/-1$/, '');
          shippedBySo[so + '-1'] = shBySo[k];
        });

        soRemainingList = [];
        soList.forEach(function (so) {
          var key = (so.so_no || '') + '-' + (so.so_line || '');
          var orderQty = Number(so.order_qty) || 0;
          var produced = producedBySo[key] || 0;
          var shipped = shippedBySo[key] || 0;
          var remaining = Math.max(0, orderQty - Math.max(produced, shipped));
          if (remaining <= 0) return;
          soRemainingList.push({
            so_no: so.so_no, so_line: so.so_line || 1, item_cd: so.item_cd,
            order_qty: orderQty, remaining: remaining, due_date: (so.due_date || '').toString().substring(0, 10)
          });
        });

        var tbody = document.getElementById('psSoTbody');
        if (!tbody) return;
        tbody.innerHTML = '';
        soRemainingList.forEach(function (r, idx) {
          var tr = document.createElement('tr');
          tr.innerHTML = '<td><input type="checkbox" class="ps-so-check" data-idx="' + idx + '" /></td>' +
            '<td>' + (r.so_no || '') + '</td><td>' + (r.so_line || '') + '</td><td>' + (r.item_cd || '') + '</td>' +
            '<td>' + r.order_qty + '</td><td>' + r.remaining + '</td><td>' + (r.due_date || '') + '</td>';
          tbody.appendChild(tr);
        });
        if (soRemainingList.length === 0) tbody.innerHTML = '<tr><td colspan="7">미착 건이 없습니다.</td></tr>';

        var checkAll = document.getElementById('psSoCheckAll');
        if (checkAll) checkAll.checked = false;
      });
    }

    function loadPlan() {
      var from = (document.getElementById('psFrom') && document.getElementById('psFrom').value) || '';
      var to = (document.getElementById('psTo') && document.getElementById('psTo').value) || '';
      var itemVal = (document.getElementById('psItem') && document.getElementById('psItem').value) || '';
      var soVal = (document.getElementById('psSo') && document.getElementById('psSo').value) || '';
      var statusVal = (document.getElementById('psStatus') && document.getElementById('psStatus').value) || '';

      Promise.all([
        window.MES_DB.getAll('production_order'),
        window.MES_DB.getAll('sales_order'),
        window.MES_DB.getAll('process_master'),
        window.MES_DB.getAll('item_routing')
      ]).then(function (res) {
        var poList = res[0] || [];
        var soList = (res[1] || []).reduce(function (a, s) { a[(s.so_no || '') + '-' + (s.so_line || '')] = s; return a; }, {});
        var processes = res[2] || [];
        var routingList = res[3] || [];
        var procCapacity = {};
        processes.forEach(function (p) { procCapacity[p.process_cd || ''] = Number(p.capacity_hrs_per_day) || 8; });

        planList = poList.filter(function (r) {
          var sd = (r.plan_start_dt || '').toString().substring(0, 10);
          if (from && sd < from) return false;
          if (to && sd > to) return false;
          if (itemVal && (r.item_cd || '').indexOf(itemVal) < 0) return false;
          if (soVal && (r.so_no || '').indexOf(soVal) < 0) return false;
          if (statusVal && (r.status || '') !== statusVal) return false;
          return true;
        });
        planList.sort(function (a, b) { return (a.priority || 0) - (b.priority || 0) || (a.plan_start_dt || '').localeCompare(b.plan_start_dt || ''); });

        var loadByDayProcess = {};
        planList.forEach(function (po) {
          var sd = (po.plan_start_dt || '').toString().substring(0, 10);
          var ed = (po.plan_end_dt || '').toString().substring(0, 10);
          var qty = Number(po.plan_qty) || 0;
          var routes = routingList.filter(function (r) { return r.item_cd === po.item_cd; }).sort(function (a, b) { return (a.sequence || 0) - (b.sequence || 0); });
          var hrs = 0;
          if (routes.length) {
            routes.forEach(function (r) {
              var proc = processes.find(function (p) { return p.process_cd === r.process_cd; });
              if (proc && proc.std_hrs_per_MT) hrs += Number(proc.std_hrs_per_MT) * (qty / 1000);
            });
          } else {
            var avg = processes.reduce(function (s, p) { return s + (Number(p.std_hrs_per_MT) || 0); }, 0) / Math.max(1, processes.length);
            hrs = avg * (qty / 1000);
          }
          var days = 1;
          if (sd && ed) days = Math.max(1, Math.ceil((new Date(ed) - new Date(sd)) / 86400000) + 1);
          for (var d = 0; d < days; d++) {
            var dd = new Date(sd);
            dd.setDate(dd.getDate() + d);
            var key = dd.toISOString().slice(0, 10);
            var procCd = routes[0] && routes[0].process_cd || (processes[0] && processes[0].process_cd) || '_';
            var pk = key + '|' + procCd;
            loadByDayProcess[pk] = (loadByDayProcess[pk] || 0) + (hrs / days);
          }
        });
        var overCount = 0;
        Object.keys(loadByDayProcess).forEach(function (pk) {
          var parts = pk.split('|');
          var cap = procCapacity[parts[1]] || 8;
          if (loadByDayProcess[pk] > cap) overCount++;
        });

        var cardsEl = document.getElementById('psLoadCards');
        if (cardsEl) cardsEl.innerHTML = '<div class="card"><span class="card-value">' + planList.length + '</span><span class="card-label">계획건수</span></div>' +
          '<div class="card"><span class="card-value">' + overCount + '</span><span class="card-label">용량초과일</span></div>';

        var tbody = document.getElementById('psPlanTbody');
        if (!tbody) return;
        tbody.innerHTML = '';
        planList.forEach(function (r) {
          var dueDate = '';
          if (r.so_no != null && r.so_line != null) {
            var soRec = soList[(r.so_no || '') + '-' + (r.so_line || '')];
            if (soRec) dueDate = (soRec.due_date || '').toString().substring(0, 10);
          }
          var endDt = (r.plan_end_dt || '').toString().substring(0, 10);
          var dueOk = dueDate && endDt ? (endDt <= dueDate ? '준수' : '초과') : '-';
          var dueStyle = dueOk === '초과' ? ' style="background:rgba(200,80,80,0.2);color:#f44336;"' : '';
          var tr = document.createElement('tr');
          tr.dataset.id = r.id;
          tr.innerHTML = '<td><input type="checkbox" class="ps-plan-check" data-id="' + (r.id || '') + '" /></td>' +
            '<td>' + (r.order_no || '') + '</td><td>' + (r.item_cd || '') + '</td><td>' + (r.plan_qty != null ? r.plan_qty : '') + '</td>' +
            '<td>' + (r.work_center_cd || '-') + '</td>' +
            '<td>' + (r.plan_start_dt || '').toString().substring(0, 10) + '</td><td>' + (r.plan_end_dt || '').toString().substring(0, 10) + '</td>' +
            '<td>' + dueDate + '</td><td>' + (r.so_no || '') + '-' + (r.so_line || '') + '</td><td>' + (r.priority != null ? r.priority : '') + '</td>' +
            '<td>' + (r.status || '') + '</td><td' + dueStyle + '>' + dueOk + '</td>' +
            '<td><button type="button" class="btn-save ps-edit" data-id="' + (r.id || '') + '" style="padding:2px 8px;">수정</button></td>';
          tbody.appendChild(tr);
        });
        if (planList.length === 0) tbody.innerHTML = '<tr><td colspan="13">계획이 없습니다.</td></tr>';

        document.querySelectorAll('.ps-edit').forEach(function (btn) {
          btn.addEventListener('click', function () {
            var id = this.dataset.id;
            var rec = planList.find(function (r) { return String(r.id) === String(id); });
            if (!rec) return;
            editingId = rec.id;
            document.getElementById('psFormPanel').style.display = 'block';
            document.getElementById('psFormTitle').textContent = '계획 수정';
            document.getElementById('psOrderNo').value = rec.order_no || '';
            document.getElementById('psItemCd').value = rec.item_cd || '';
            document.getElementById('psPlanQty').value = rec.plan_qty != null ? rec.plan_qty : '';
            document.getElementById('psStartDt').value = (rec.plan_start_dt || '').toString().substring(0, 10);
            document.getElementById('psEndDt').value = (rec.plan_end_dt || '').toString().substring(0, 10);
            document.getElementById('psSoNo').value = (rec.so_no || '') + (rec.so_line != null ? '-' + rec.so_line : '');
            document.getElementById('psPriority').value = rec.priority != null ? rec.priority : 0;
            document.getElementById('psStatusSel').value = rec.status || 'DRAFT';
          });
        });

        var checkAll = document.getElementById('psPlanCheckAll');
        if (checkAll) checkAll.checked = false;
      });
    }

    document.getElementById('psSoExpand').addEventListener('click', function () {
      var panel = document.getElementById('psSoPanel');
      panel.style.display = panel.style.display === 'none' ? 'block' : 'none';
      if (panel.style.display === 'block') loadSoRemaining();
    });

    document.getElementById('psSoCheckAll').addEventListener('change', function () {
      wrap.querySelectorAll('.ps-so-check').forEach(function (c) { c.checked = document.getElementById('psSoCheckAll').checked; });
    });
    document.getElementById('psPlanCheckAll').addEventListener('change', function () {
      wrap.querySelectorAll('.ps-plan-check').forEach(function (c) { c.checked = document.getElementById('psPlanCheckAll').checked; });
    });

    document.getElementById('psSoToPlan').addEventListener('click', function () {
      var selected = [];
      wrap.querySelectorAll('.ps-so-check:checked').forEach(function (c) {
        var idx = parseInt(c.dataset.idx, 10);
        if (!isNaN(idx) && soRemainingList[idx]) selected.push(soRemainingList[idx]);
      });
      if (selected.length === 0) { alert('SO 미착 건을 선택하세요.'); return; }
      window.MES_DB.getAll('production_order').then(function (pos) {
        var promises = selected.map(function (so) {
          var orderNo = 'WO-' + (so.so_no || '') + '-' + (so.so_line || '');
          var rec = {
            order_no: orderNo, order_line: 1, item_cd: so.item_cd, plan_qty: so.remaining,
            uom: 'MT', plan_start_dt: (so.due_date || '') ? so.due_date + ' 00:00:00' : '', plan_end_dt: (so.due_date || '') ? so.due_date + ' 23:59:59' : '',
            so_no: so.so_no, so_line: so.so_line, status: 'DRAFT', priority: 0
          };
          var existing = pos.find(function (p) { return p.so_no === so.so_no && Number(p.so_line) === Number(so.so_line); });
          if (existing && existing.id) rec.id = existing.id;
          return window.MES_DB.put('production_order', rec);
        });
        return Promise.all(promises);
      }).then(function () { loadPlan(); loadSoRemaining(); alert(selected.length + '건 계획 반영되었습니다.'); });
    });

    document.getElementById('psAutoDispatch').addEventListener('click', function () {
      var ordersToAssign = planList.length ? planList : [];
      if (ordersToAssign.length === 0) { alert('배분할 계획이 없습니다. 조회 후 자동 배분하세요.'); return; }
      Promise.all([window.MES_DB.getAll('item_routing'), window.MES_DB.getAll('process_master')]).then(function (res) {
        var routing = res[0] || [], processes = (res[1] || []).reduce(function (a, p) { a[p.process_cd] = p; return a; }, {});
        var firstProcessByItem = {};
        routing.forEach(function (r) {
          var item = r.item_cd || '';
          if (!firstProcessByItem[item] || (r.sequence || 0) < (firstProcessByItem[item].sequence || 9999)) firstProcessByItem[item] = r;
        });
        var promises = ordersToAssign.map(function (po) {
          var fp = firstProcessByItem[po.item_cd || ''];
          var wc = fp && processes[fp.process_cd] ? (processes[fp.process_cd].work_center_cd || '') : '';
          if (wc) po.work_center_cd = wc;
          return window.MES_DB.put('production_order', po);
        });
        Promise.all(promises).then(function () { loadPlan(); alert(ordersToAssign.length + '건 작업장 배분 반영되었습니다.'); });
      });
    });

    document.getElementById('psExcelDown').addEventListener('click', function () {
      var header = ['order_no', 'item_cd', 'plan_qty', 'plan_start_dt', 'plan_end_dt', 'so_no', 'so_line', 'priority', 'status'];
      var rows = planList.map(function (r) {
        return [r.order_no || '', r.item_cd || '', r.plan_qty != null ? r.plan_qty : '', (r.plan_start_dt || '').toString().substring(0, 10), (r.plan_end_dt || '').toString().substring(0, 10), r.so_no || '', r.so_line != null ? r.so_line : '', r.priority != null ? r.priority : 0, r.status || ''];
      });
      var csv = [header.join(','), rows.map(function (row) { return row.map(function (x) { return '"' + (x == null ? '' : String(x)) + '"'; }).join(','); }).join('\n')].join('\n');
      var blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'production_plan_' + new Date().toISOString().slice(0, 10) + '.csv';
      a.click();
      URL.revokeObjectURL(a.href);
    });

    document.getElementById('psExcelFile').addEventListener('change', function () {
      var f = this.files && this.files[0];
      if (!f) return;
      var r = new FileReader();
      r.onload = function () {
        var txt = (r.result || '').toString().replace(/\ufeff/g, '');
        var lines = txt.split(/\r?\n/).filter(function (l) { return l.trim(); });
        if (lines.length < 2) { alert('데이터가 없습니다.'); document.getElementById('psExcelFile').value = ''; return; }
        var headers = lines[0].split(',').map(function (h) { return h.replace(/^"|"$/g, '').trim(); });
        var orderIdx = headers.indexOf('order_no'); var itemIdx = headers.indexOf('item_cd'); var qtyIdx = headers.indexOf('plan_qty');
        var startIdx = headers.indexOf('plan_start_dt'); var endIdx = headers.indexOf('plan_end_dt');
        var soIdx = headers.indexOf('so_no'); var soLineIdx = headers.indexOf('so_line'); var priIdx = headers.indexOf('priority'); var statusIdx = headers.indexOf('status');
        if (orderIdx < 0 || itemIdx < 0) { alert('order_no, item_cd 컬럼이 필요합니다.'); document.getElementById('psExcelFile').value = ''; return; }
        var toPut = [];
        for (var i = 1; i < lines.length; i++) {
          var raw = lines[i];
          var cols = [];
          var m;
          var regex = /"([^"]*)"|([^,]+)/g;
          while ((m = regex.exec(raw)) !== null) { cols.push((m[1] != null ? m[1] : m[2] || '').trim()); }
          var get = function (idx) { return idx >= 0 && cols[idx] != null ? cols[idx] : ''; };
          var orderNo = get(orderIdx); var itemCd = get(itemIdx);
          if (!orderNo || !itemCd) continue;
          var rec = { order_no: orderNo, order_line: 1, item_cd: itemCd, plan_qty: parseFloat(get(qtyIdx), 10) || 0, uom: 'MT',
            plan_start_dt: get(startIdx) ? get(startIdx).substring(0, 10) + ' 00:00:00' : '', plan_end_dt: get(endIdx) ? get(endIdx).substring(0, 10) + ' 23:59:59' : '',
            so_no: get(soIdx), so_line: parseInt(get(soLineIdx), 10) || 1, priority: parseInt(get(priIdx), 10) || 0, status: get(statusIdx) || 'DRAFT' };
          toPut.push(rec);
        }
        window.MES_DB.getAll('production_order').then(function (existingList) {
          var byOrderNo = {};
          existingList.forEach(function (e) { byOrderNo[e.order_no || ''] = e; });
          toPut.forEach(function (rec) {
            var ex = byOrderNo[rec.order_no];
            if (ex && ex.id) rec.id = ex.id;
          });
          return Promise.all(toPut.map(function (rec) { return window.MES_DB.put('production_order', rec); }));
        }).then(function () {
          loadPlan();
          alert(toPut.length + '건 업로드되었습니다.');
          document.getElementById('psExcelFile').value = '';
        });
      };
      r.readAsText(f, 'UTF-8');
    });
    document.getElementById('psExcelUp').addEventListener('click', function () { document.getElementById('psExcelFile').click(); });

    document.getElementById('psConfirmBtn').addEventListener('click', function () {
      var checked = [];
      wrap.querySelectorAll('.ps-plan-check:checked').forEach(function (c) {
        var id = c.dataset.id;
        if (id) { var r = planList.find(function (x) { return String(x.id) === String(id); }); if (r) checked.push(r); }
      });
      var toConfirm = checked.length ? checked : planList.filter(function (r) { return r.status === 'DRAFT'; });
      if (toConfirm.length === 0) { alert('확정할 계획이 없습니다.'); return; }
      toConfirm.forEach(function (r) { r.status = 'RELEASED'; });
      Promise.all(toConfirm.map(function (r) { return window.MES_DB.put('production_order', r); })).then(function () {
        loadPlan();
        alert(toConfirm.length + '건 확정되었습니다.');
      });
    });

    document.getElementById('psFormSave').addEventListener('click', function () {
      var rec = planList.find(function (r) { return r.id === editingId; });
      if (!rec) { document.getElementById('psFormPanel').style.display = 'none'; return; }
      rec.order_no = document.getElementById('psOrderNo').value || rec.order_no;
      rec.item_cd = document.getElementById('psItemCd').value || rec.item_cd;
      rec.plan_qty = parseFloat(document.getElementById('psPlanQty').value, 10) || 0;
      var sd = document.getElementById('psStartDt').value;
      var ed = document.getElementById('psEndDt').value;
      rec.plan_start_dt = sd ? sd + ' 00:00:00' : rec.plan_start_dt;
      rec.plan_end_dt = ed ? ed + ' 23:59:59' : rec.plan_end_dt;
      var soVal = document.getElementById('psSoNo').value;
      if (soVal) {
        var parts = soVal.split('-');
        rec.so_no = parts[0] || '';
        rec.so_line = parseInt(parts[1], 10) || 1;
      }
      rec.priority = parseInt(document.getElementById('psPriority').value, 10) || 0;
      rec.status = document.getElementById('psStatusSel').value || 'DRAFT';
      window.MES_DB.put('production_order', rec).then(function () { loadPlan(); document.getElementById('psFormPanel').style.display = 'none'; editingId = null; });
    });
    document.getElementById('psFormCancel').addEventListener('click', function () {
      document.getElementById('psFormPanel').style.display = 'none';
      editingId = null;
    });

    document.getElementById('psFilterBtn').addEventListener('click', loadPlan);
    loadPlan();
  }

  function renderPlanningAutomationView(container) {
    container.innerHTML = '';
    var wrap = document.createElement('div');
    wrap.className = 'list-view';
    var h2 = document.createElement('h2');
    h2.textContent = '생산계획 자동화';
    wrap.appendChild(h2);
    var optDiv = document.createElement('div');
    optDiv.className = 'form-field';
    optDiv.style.cssText = 'margin-bottom:12px;display:flex;flex-wrap:wrap;gap:12px;align-items:center;';
    optDiv.innerHTML = '<label>우선순위 규칙</label><select id="paPriorityRule"><option value="DUE_ASC">납기 빠른순</option><option value="DUE_DESC">납기 늦은순</option><option value="SO_ASC">SO번호순</option><option value="CRITICAL_RATIO">Critical Ratio</option></select> ' +
      '<label>스케줄 방향</label><select id="paScheduleDir"><option value="BACKWARD">후방(납기기준 역산)</option><option value="FORWARD">전방(오늘기준)</option></select> ' +
      '<label><input type="checkbox" id="paUseCalendar" checked /> 캘린더(휴무일 제외)</label> ' +
      '<label><input type="checkbox" id="paUseYield" /> 수율 반영</label> ' +
      '<label>수율(%)</label><input type="number" id="paYieldPct" value="100" min="1" max="100" style="width:60px" /> ' +
      '<label><input type="checkbox" id="paUseRemaining" checked /> 미착수량만 편성</label> ' +
      '<label><input type="checkbox" id="paUseSetup" checked /> Setup 시간 반영</label> ' +
      '<label><input type="checkbox" id="paCheckCapacity" checked /> 용량 검증</label> ' +
      '<label><input type="checkbox" id="paCheckMaterial" /> 자재 검증</label> ' +
      '<button type="button" class="btn-save" id="paSimulateBtn">편성 시뮬레이션</button> ' +
      '<button type="button" class="btn-add" id="paConfirmBtn" style="display:none">확정 반영</button>';
    wrap.appendChild(optDiv);
    var resultDiv = document.createElement('div');
    resultDiv.id = 'autoResult';
    resultDiv.className = 'table-wrap';
    wrap.appendChild(resultDiv);
    container.appendChild(wrap);

    var lastSimulation = null;

    function addWorkDays(startDate, days, calendarMap) {
      var d = new Date(startDate);
      var added = 0;
      while (added < days) {
        var key = d.toISOString().slice(0, 10);
        if (!calendarMap[key] || calendarMap[key] === 'WORK') { added++; }
        d.setDate(d.getDate() + 1);
      }
      return d;
    }

    function subWorkDays(startDate, days, calendarMap) {
      var d = new Date(startDate);
      var subbed = 0;
      while (subbed < days) {
        var key = d.toISOString().slice(0, 10);
        if (!calendarMap[key] || calendarMap[key] === 'WORK') { subbed++; }
        d.setDate(d.getDate() - 1);
      }
      return d;
    }

    function runSimulation() {
      var priorityRule = (document.getElementById('paPriorityRule') && document.getElementById('paPriorityRule').value) || 'DUE_ASC';
      var scheduleDir = (document.getElementById('paScheduleDir') && document.getElementById('paScheduleDir').value) || 'BACKWARD';
      var useCalendar = document.getElementById('paUseCalendar') && document.getElementById('paUseCalendar').checked;
      var useYield = document.getElementById('paUseYield') && document.getElementById('paUseYield').checked;
      var yieldPct = Math.max(1, Math.min(100, parseFloat((document.getElementById('paYieldPct') && document.getElementById('paYieldPct').value) || 100, 10))) / 100;
      var useRemaining = document.getElementById('paUseRemaining') && document.getElementById('paUseRemaining').checked;
      var useSetup = document.getElementById('paUseSetup') && document.getElementById('paUseSetup').checked;
      var checkCapacity = document.getElementById('paCheckCapacity') && document.getElementById('paCheckCapacity').checked;
      var checkMaterial = document.getElementById('paCheckMaterial') && document.getElementById('paCheckMaterial').checked;

      Promise.all([
        window.MES_DB.getAll('sales_order'),
        window.MES_DB.getAll('production_order'),
        window.MES_DB.getAll('production_result'),
        window.MES_DB.getAll('shipment'),
        window.MES_DB.getAll('item_master'),
        window.MES_DB.getAll('process_master'),
        window.MES_DB.getAll('work_calendar'),
        window.MES_DB.getAll('item_routing'),
        window.MES_DB.getAll('bom_master'),
        window.MES_DB.getAll('warehouse_transaction')
      ]).then(function (res) {
        var soList = (res[0] || []).filter(function (r) { return r.status === 'CONFIRMED'; });
        var poList = res[1] || [];
        var prList = res[2] || [];
        var shList = res[3] || [];
        var items = (res[4] || []).reduce(function (a, i) { a[i.item_cd] = i; return a; }, {});
        var processes = (res[5] || []);
        var calList = (res[6] || []);
        var routingList = res[7] || [];
        var boms = res[8] || [];
        var wts = res[9] || [];

        var poBySo = {};
        poList.forEach(function (p) { poBySo[(p.so_no || '') + '-' + (p.so_line || '')] = p; });
        var prByOrder = {};
        prList.forEach(function (r) {
          var ono = r.order_no || '';
          if (!prByOrder[ono]) prByOrder[ono] = 0;
          prByOrder[ono] += Number(r.result_qty) || 0;
        });
        var shBySo = {};
        shList.forEach(function (s) {
          var key = (s.so_no || '') + '-1';
          if (!shBySo[key]) shBySo[key] = 0;
          shBySo[key] += Number(s.qty) || 0;
        });
        var calendarMap = {};
        calList.forEach(function (c) { calendarMap[c.cal_date || ''] = c.day_type || 'WORK'; });

        var producedBySo = {};
        poList.forEach(function (po) {
          var key = (po.so_no || '') + '-' + (po.so_line || '');
          var qty = prByOrder[po.order_no || ''] || 0;
          producedBySo[key] = (producedBySo[key] || 0) + qty;
        });
        var shippedBySo = {};
        Object.keys(shBySo).forEach(function (k) {
          var so = k.replace(/-1$/, '');
          shippedBySo[so + '-1'] = shBySo[k];
        });

        var toCreate = [];
        soList.forEach(function (so) {
          var key = (so.so_no || '') + '-' + (so.so_line || '');
          if (poBySo[key] && (poBySo[key].status === 'COMPLETED' || (useRemaining && (producedBySo[key] || 0) >= (Number(so.order_qty) || 0)))) return;
          var orderQty = Number(so.order_qty) || 0;
          var produced = producedBySo[key] || 0;
          var shipped = shippedBySo[key] || 0;
          var remaining = Math.max(0, orderQty - Math.max(produced, shipped));
          if (useRemaining && remaining <= 0) return;
          var planQty = useYield ? Math.ceil(remaining / yieldPct) : remaining;
          if (planQty <= 0) return;
          var item = items[so.item_cd] || {};
          var leadDays = Number(item.lead_time_days) || 0;
          var routing = routingList.filter(function (r) { return r.item_cd === so.item_cd; }).sort(function (a, b) { return (a.sequence || 0) - (b.sequence || 0); });
          var totalStdHrs = 0;
          var setupHrs = 0;
          if (routing.length) {
            routing.forEach(function (r, idx) {
              var proc = processes.find(function (p) { return p.process_cd === r.process_cd; });
              if (proc && proc.std_hrs_per_MT) totalStdHrs += Number(proc.std_hrs_per_MT) * (planQty / 1000);
              if (useSetup && proc && (proc.setup_hrs || proc.capacity_hrs_per_day)) setupHrs += Number(proc.setup_hrs) || 0;
            });
          } else {
            var avgHrs = processes.reduce(function (s, p) { return s + (Number(p.std_hrs_per_MT) || 0); }, 0) / Math.max(1, processes.length);
            totalStdHrs = avgHrs * (planQty / 1000);
            if (useSetup) setupHrs = processes.reduce(function (s, p) { return s + (Number(p.setup_hrs) || 0); }, 0) / Math.max(1, processes.length);
          }
          totalStdHrs += setupHrs;
          var capacityHrsPerDay = 8;
          var firstProc = processes.find(function (p) { return routing.length && p.process_cd === routing[0].process_cd; }) || processes[0];
          if (firstProc && firstProc.capacity_hrs_per_day) capacityHrsPerDay = Number(firstProc.capacity_hrs_per_day) || 8;
          var processDays = Math.max(1, Math.ceil(totalStdHrs / capacityHrsPerDay));

          var dueStr = (so.due_date || '').toString().substring(0, 10);
          var dueDate = dueStr ? new Date(dueStr) : new Date();
          var today = new Date();
          today.setHours(0, 0, 0, 0);

          var planStartDt, planEndDt;
          if (scheduleDir === 'BACKWARD') {
            planEndDt = dueStr + ' 23:59:59';
            var startD = useCalendar ? subWorkDays(dueDate, processDays + leadDays, calendarMap) : new Date(dueDate.getTime() - (processDays + leadDays) * 86400000);
            planStartDt = startD.toISOString().slice(0, 10) + ' 00:00:00';
          } else {
            var startD = useCalendar ? addWorkDays(today, leadDays, calendarMap) : new Date(today.getTime() + leadDays * 86400000);
            planStartDt = startD.toISOString().slice(0, 10) + ' 00:00:00';
            var endD = useCalendar ? addWorkDays(startD, processDays, calendarMap) : new Date(startD.getTime() + processDays * 86400000);
            planEndDt = endD.toISOString().slice(0, 10) + ' 23:59:59';
          }

          var priority = 0;
          if (priorityRule === 'CRITICAL_RATIO') {
            var now = Date.now();
            var dueT = dueDate.getTime();
            var remainingWork = processDays + leadDays;
            var cr = remainingWork > 0 ? (dueT - now) / (remainingWork * 86400000) : 0;
            priority = -cr;
          } else if (priorityRule === 'DUE_ASC') priority = dueDate.getTime();
          else if (priorityRule === 'DUE_DESC') priority = 9999999999999 - dueDate.getTime();
          else priority = parseInt((so.so_no || '0').replace(/\D/g, ''), 10) || 0;

          var alarm = '';
          if (scheduleDir === 'BACKWARD' && new Date(planStartDt) < today) alarm = '시작일 과거';
          var loadHrs = totalStdHrs;
          var matAlarm = '';
          if (checkMaterial && boms.length) {
            var childNeed = {};
            boms.filter(function (b) { return b.parent_item_cd === so.item_cd && (b.use_yn !== 'N'); }).forEach(function (b) {
              var need = (Number(b.qty_per) || 1) * planQty;
              childNeed[b.child_item_cd] = (childNeed[b.child_item_cd] || 0) + need;
            });
            var stockByItem = {};
            wts.forEach(function (r) {
              var k = r.item_cd || '';
              if (!stockByItem[k]) stockByItem[k] = 0;
              var sign = (r.transaction_type === 'IN' || r.transaction_type === 'INBOUND') ? 1 : -1;
              stockByItem[k] += (Number(r.qty) || 0) * sign;
            });
            var shortages = [];
            Object.keys(childNeed).forEach(function (ic) {
              var need = childNeed[ic], stock = stockByItem[ic] || 0;
              if (need > stock) shortages.push(ic + ':' + (need - stock));
            });
            if (shortages.length) matAlarm = '자재부족:' + shortages.join(',');
          }
          if (matAlarm) alarm = alarm ? alarm + ';' + matAlarm : matAlarm;

          toCreate.push({
            so_no: so.so_no,
            so_line: so.so_line,
            item_cd: so.item_cd,
            order_qty: orderQty,
            remaining: remaining,
            plan_qty: planQty,
            plan_start_dt: planStartDt,
            plan_end_dt: planEndDt,
            due_date: dueStr,
            priority: priority,
            alarm: alarm,
            load_hrs: loadHrs,
            process_days: processDays
          });
        });

        toCreate.sort(function (a, b) { return a.priority - b.priority; });

        if (checkCapacity && toCreate.length) {
          var loadByDay = {};
          toCreate.forEach(function (r) {
            var startStr = (r.plan_start_dt || '').substring(0, 10);
            for (var d = 0; d < (r.process_days || 1); d++) {
              var dd = new Date(startStr);
              dd.setDate(dd.getDate() + d);
              var key = dd.toISOString().slice(0, 10);
              loadByDay[key] = (loadByDay[key] || 0) + ((r.load_hrs || 0) / (r.process_days || 1));
            }
          });
          var dailyCap = 8;
          processes.forEach(function (p) { if (p.capacity_hrs_per_day) dailyCap = Math.max(dailyCap, Number(p.capacity_hrs_per_day)); });
          toCreate.forEach(function (r) {
            var startStr = (r.plan_start_dt || '').substring(0, 10);
            var dayLoad = loadByDay[startStr] || 0;
            if (dayLoad > dailyCap && !r.alarm) r.alarm = '용량초과';
            else if (dayLoad > dailyCap) r.alarm = (r.alarm || '') + ';용량초과';
          });
        }

        lastSimulation = toCreate;
        var confirmBtn = document.getElementById('paConfirmBtn');
        if (confirmBtn) confirmBtn.style.display = toCreate.length ? 'inline-block' : 'none';

        var html = '<p class="text-secondary">편성 대상 ' + toCreate.length + '건 (우선순위: ' + priorityRule + ', 방향: ' + scheduleDir + ')</p>';
        if (toCreate.length) {
          html += '<table class="data-table"><thead><tr><th>SO</th><th>품목</th><th>주문</th><th>미착</th><th>계획수량</th><th>시작일</th><th>종료일</th><th>납기</th><th>알람</th></tr></thead><tbody>';
          toCreate.forEach(function (r) {
            html += '<tr' + (r.alarm ? ' style="background:rgba(200,80,80,0.15)"' : '') + '><td>' + (r.so_no || '') + '-' + (r.so_line || '') + '</td><td>' + (r.item_cd || '') + '</td><td>' + r.order_qty + '</td><td>' + r.remaining + '</td><td>' + r.plan_qty + '</td><td>' + (r.plan_start_dt || '').substring(0, 10) + '</td><td>' + (r.plan_end_dt || '').substring(0, 10) + '</td><td>' + (r.due_date || '') + '</td><td>' + (r.alarm || '-') + '</td></tr>';
          });
          html += '</tbody></table><p class="text-secondary">위 결과를 검토 후 [확정 반영] 버튼을 누르면 생산계획에 저장됩니다.</p>';
        } else {
          html += '<p>편성할 미편성 SO가 없거나, 모든 SO가 이미 계획 반영되었습니다.</p>';
        }
        resultDiv.innerHTML = html;
      }).catch(function (e) {
        resultDiv.innerHTML = '<p style="color:#c62828">편성 시뮬레이션 실패: ' + (e && e.message) + '</p>';
      });
    }

    function runConfirm() {
      if (!lastSimulation || !lastSimulation.length) { alert('먼저 [편성 시뮬레이션]을 실행하세요.'); return; }
      var chain = Promise.resolve();
      lastSimulation.forEach(function (r) {
        var rec = {
          order_no: 'WO-' + (r.so_no || '') + '-' + (r.so_line || ''),
          order_line: 1,
          item_cd: r.item_cd,
          plan_qty: r.plan_qty,
          uom: 'MT',
          plan_start_dt: r.plan_start_dt,
          plan_end_dt: r.plan_end_dt,
          so_no: r.so_no,
          so_line: Number(r.so_line) || 1,
          priority: r.priority,
          status: 'DRAFT'
        };
        chain = chain.then(function () { return window.MES_DB.put('production_order', rec); });
      });
      chain.then(function () {
        resultDiv.innerHTML = '<p class="text-secondary">자동 편성 완료: ' + lastSimulation.length + '건 생성. 생산계획 메뉴에서 확인하세요.</p>';
        document.getElementById('paConfirmBtn').style.display = 'none';
        lastSimulation = null;
      }).catch(function (e) {
        alert('확정 실패: ' + (e && e.message));
      });
    }

    document.getElementById('paSimulateBtn').addEventListener('click', runSimulation);
    document.getElementById('paConfirmBtn').addEventListener('click', runConfirm);
  }

  function renderPlanningSimulationView(container) {
    container.innerHTML = '';
    var wrap = document.createElement('div');
    wrap.className = 'list-view';
    var h2 = document.createElement('h2');
    h2.textContent = '생산계획 시뮬레이션';
    wrap.appendChild(h2);
    var optDiv = document.createElement('div');
    optDiv.className = 'form-field';
    optDiv.style.cssText = 'margin-bottom:12px;display:flex;flex-wrap:wrap;gap:12px;align-items:center;';
    optDiv.innerHTML = '<button type="button" class="btn-add" id="simReloadBtn">DB 다시 불러오기</button> ' +
      '<button type="button" class="btn-save" id="simWhatIfBtn">What-If 부하 요약</button> ' +
      '<label>시나리오 저장</label><input type="text" id="simScenarioName" placeholder="시나리오명" /> <button type="button" class="btn-save" id="simSaveBtn">현재 테이블 저장</button> ' +
      '<label>비교</label><select id="simCompareA"><option value="">선택</option></select> vs <select id="simCompareB"><option value="">선택</option></select> <button type="button" class="btn-save" id="simCompareBtn">비교</button>';
    wrap.appendChild(optDiv);
    var p = document.createElement('p');
    p.className = 'text-secondary';
    p.textContent = '테이블에서 계획수량·시작일·종료일을 수정한 뒤 [What-If 부하 요약]으로 용량 영향을 보거나, [현재 테이블 저장]으로 시나리오를 저장해 비교할 수 있습니다.';
    wrap.appendChild(p);
    var cards = document.createElement('div');
    cards.id = 'simCards';
    cards.className = 'dashboard-cards';
    wrap.appendChild(cards);
    var tableWrap = document.createElement('div');
    tableWrap.className = 'table-wrap';
    tableWrap.innerHTML = '<table class="data-table"><thead><tr><th>작업지시번호</th><th>품목</th><th>계획수량</th><th>시작일</th><th>종료일</th><th>SO</th><th>상태</th></tr></thead><tbody id="simTbody"></tbody></table>';
    wrap.appendChild(tableWrap);
    var whatIfDiv = document.createElement('div');
    whatIfDiv.id = 'simWhatIfResult';
    whatIfDiv.style.marginTop = '12px';
    wrap.appendChild(whatIfDiv);
    var compareDiv = document.createElement('div');
    compareDiv.id = 'simCompareResult';
    compareDiv.style.marginTop = '12px';
    wrap.appendChild(compareDiv);
    container.appendChild(wrap);

    var simPoList = [];

    function getCurrentTableData() {
      var tbody = document.getElementById('simTbody');
      if (!tbody) return [];
      var rows = tbody.querySelectorAll('tr');
      var out = [];
      for (var i = 0; i < rows.length; i++) {
        var tr = rows[i];
        var base = simPoList[i] || {};
        var qtyInput = tr.querySelector('.sim-plan-qty');
        var startInput = tr.querySelector('.sim-plan-start');
        var endInput = tr.querySelector('.sim-plan-end');
        var qty = qtyInput ? (parseFloat(qtyInput.value, 10) || 0) : (Number(base.plan_qty) || 0);
        var start = startInput ? (startInput.value || '').trim() : (base.plan_start_dt || '');
        var end = endInput ? (endInput.value || '').trim() : (base.plan_end_dt || '');
        out.push({
          id: base.id,
          order_no: base.order_no,
          order_line: base.order_line,
          item_cd: base.item_cd,
          plan_qty: qty,
          plan_start_dt: start,
          plan_end_dt: end,
          so_no: base.so_no,
          so_line: base.so_line,
          status: base.status,
          priority: base.priority,
          uom: base.uom
        });
      }
      return out;
    }

    function computeLoadFromPlanOrders(pos, processes, routing) {
      var loadByDayProcess = {};
      var procCapacity = {};
      (processes || []).forEach(function (p) { procCapacity[p.process_cd] = Number(p.capacity_hrs_per_day) || 8; });
      (pos || []).forEach(function (po) {
        var startStr = (po.plan_start_dt || '').toString().substring(0, 10);
        if (!startStr) return;
        var qty = Number(po.plan_qty) || 0;
        var routes = (routing || []).filter(function (r) { return r.item_cd === po.item_cd; });
        var hrs = 0;
        routes.forEach(function (r) {
          var proc = (processes || []).find(function (p) { return p.process_cd === r.process_cd; });
          if (proc && proc.std_hrs_per_MT) hrs += Number(proc.std_hrs_per_MT) * (qty / 1000) + (Number(proc.setup_hrs) || 0);
        });
        if (!routes.length) { var avg = (processes || []).reduce(function (s, p) { return s + (Number(p.std_hrs_per_MT) || 0); }, 0) / Math.max(1, (processes || []).length); hrs = avg * (qty / 1000); }
        var days = Math.max(1, Math.ceil(hrs / 8));
        for (var d = 0; d < days; d++) {
          var dd = new Date(startStr);
          dd.setDate(dd.getDate() + d);
          var key = dd.toISOString().slice(0, 10);
          var procCd = routes[0] && routes[0].process_cd || (processes && processes[0] && processes[0].process_cd) || '_';
          var pk = key + '|' + procCd;
          loadByDayProcess[pk] = (loadByDayProcess[pk] || 0) + (hrs / days);
        }
      });
      var rows = [];
      Object.keys(loadByDayProcess).forEach(function (pk) {
        var parts = pk.split('|');
        var dt = parts[0], proc = parts[1];
        var load = loadByDayProcess[pk];
        var cap = procCapacity[proc] || 8;
        var util = cap > 0 ? (load / cap * 100).toFixed(0) + '%' : '-';
        var status = load > cap ? '초과' : (load > cap * 0.9 ? '주의' : '정상');
        rows.push({ dt: dt, process_cd: proc, load: load.toFixed(1), cap: cap, util: util, status: status });
      });
      rows.sort(function (a, b) { return (a.dt || '').localeCompare(b.dt || '') || (a.process_cd || '').localeCompare(b.process_cd || ''); });
      return rows;
    }

    function runWhatIfLoad() {
      var pos = getCurrentTableData();
      if (!pos.length) { document.getElementById('simWhatIfResult').innerHTML = '<p class="text-secondary">테이블에 계획이 없습니다. DB 다시 불러오기를 하거나 계획을 입력하세요.</p>'; return; }
      Promise.all([window.MES_DB.getAll('process_master'), window.MES_DB.getAll('item_routing')]).then(function (res) {
        var processes = res[0] || [], routing = res[1] || [];
        var rows = computeLoadFromPlanOrders(pos, processes, routing);
        var totalQty = pos.reduce(function (s, r) { return s + (Number(r.plan_qty) || 0); }, 0);
        var overCount = rows.filter(function (r) { return r.status === '초과'; }).length;
        var warnCount = rows.filter(function (r) { return r.status === '주의'; }).length;
        var html = '<div class="dashboard-cards" style="margin-bottom:12px">' +
          '<div class="card"><span class="card-value">' + pos.length + '</span><span class="card-label">계획 건수</span></div>' +
          '<div class="card"><span class="card-value">' + totalQty + '</span><span class="card-label">총 계획수량</span></div>' +
          '<div class="card"><span class="card-value">' + overCount + '</span><span class="card-label">용량 초과</span></div>' +
          '<div class="card"><span class="card-value">' + warnCount + '</span><span class="card-label">주의</span></div></div>';
        html += '<p class="text-secondary">현재 테이블 기준 부하(DB 반영 없음)</p>';
        html += '<table class="data-table"><thead><tr><th>일자</th><th>공정</th><th>부하(hr)</th><th>가용(hr)</th><th>가동률</th><th>상태</th></tr></thead><tbody>';
        rows.forEach(function (r) {
          var bg = r.status === '초과' ? 'rgba(200,80,80,0.15)' : (r.status === '주의' ? 'rgba(200,150,0,0.15)' : '');
          html += '<tr style="background:' + bg + '"><td>' + r.dt + '</td><td>' + r.process_cd + '</td><td>' + r.load + '</td><td>' + r.cap + '</td><td>' + r.util + '</td><td>' + r.status + '</td></tr>';
        });
        html += '</tbody></table>';
        if (rows.length === 0) html += '<p class="text-secondary">공정/라우팅이 없어 부하를 산출할 수 없습니다.</p>';
        document.getElementById('simWhatIfResult').innerHTML = html;
      });
    }

    function loadSim() {
      Promise.all([window.MES_DB.getAll('production_order'), window.MES_DB.getAll('sales_order'), window.MES_DB.getAll('planning_scenario')]).then(function (res) {
        var pos = res[0] || [], so = res[1] || [], scenarios = res[2] || [];
        pos.sort(function (a, b) { return (a.priority || 0) - (b.priority || 0) || (a.plan_start_dt || '').localeCompare(b.plan_start_dt || ''); });
        simPoList = pos.slice(0, 100);

        var cardsEl = document.getElementById('simCards');
        if (cardsEl) cardsEl.innerHTML = '<div class="card"><span class="card-value">' + so.length + '</span><span class="card-label">영업오더</span></div><div class="card"><span class="card-value">' + simPoList.length + '</span><span class="card-label">생산계획(편집가능)</span></div>';

        var tbody = document.getElementById('simTbody');
        if (tbody) {
          tbody.innerHTML = '';
          simPoList.forEach(function (r) {
            var tr = document.createElement('tr');
            var startVal = (r.plan_start_dt || '').toString().substring(0, 10);
            var endVal = (r.plan_end_dt || '').toString().substring(0, 10);
            tr.innerHTML = '<td>' + (r.order_no || '') + '</td><td>' + (r.item_cd || '') + '</td>' +
              '<td><input type="number" class="sim-plan-qty" value="' + (r.plan_qty != null ? r.plan_qty : '') + '" min="0" step="1" style="width:80px" /></td>' +
              '<td><input type="date" class="sim-plan-start" value="' + startVal + '" /></td>' +
              '<td><input type="date" class="sim-plan-end" value="' + endVal + '" /></td>' +
              '<td>' + (r.so_no || '') + '-' + (r.so_line || '') + '</td><td>' + (r.status || '') + '</td>';
            tbody.appendChild(tr);
          });
          if (simPoList.length === 0) tbody.innerHTML = '<tr><td colspan="7">계획이 없습니다. 생산계획 자동화에서 편성하거나 작업지시를 등록하세요.</td></tr>';
        }

        var selA = document.getElementById('simCompareA'), selB = document.getElementById('simCompareB');
        if (selA && selB) {
          var opts = '<option value="">선택</option>';
          scenarios.forEach(function (s) { opts += '<option value="' + s.id + '">' + (s.scenario_name || '시나리오' + s.id) + ' (' + (s.created_dt || '') + ')</option>'; });
          selA.innerHTML = opts;
          selB.innerHTML = opts;
        }

        document.getElementById('simWhatIfResult').innerHTML = '';
      });
    }

    document.getElementById('simReloadBtn').addEventListener('click', function () { loadSim(); });
    document.getElementById('simWhatIfBtn').addEventListener('click', runWhatIfLoad);

    document.getElementById('simSaveBtn').addEventListener('click', function () {
      var name = (document.getElementById('simScenarioName') && document.getElementById('simScenarioName').value) || '시나리오_' + new Date().toISOString().slice(0, 16);
      var pos = getCurrentTableData();
      if (!pos.length) { alert('저장할 계획이 없습니다.'); return; }
      window.MES_DB.put('planning_scenario', { scenario_name: name, created_dt: new Date().toISOString().slice(0, 19).replace('T', ' '), scenario_data: JSON.stringify(pos) }).then(function () {
        loadSim();
        alert('현재 테이블 상태가 시나리오로 저장되었습니다.');
      });
    });

    document.getElementById('simCompareBtn').addEventListener('click', function () {
      var idA = (document.getElementById('simCompareA') && document.getElementById('simCompareA').value) || '';
      var idB = (document.getElementById('simCompareB') && document.getElementById('simCompareB').value) || '';
      if (!idA || !idB || idA === idB) { alert('비교할 시나리오 2개를 선택하세요.'); return; }
      Promise.all([window.MES_DB.get('planning_scenario', parseInt(idA, 10)), window.MES_DB.get('planning_scenario', parseInt(idB, 10))]).then(function (res) {
        var sa = res[0], sb = res[1];
        var dataA = []; try { dataA = sa && sa.scenario_data ? JSON.parse(sa.scenario_data) : []; } catch (e) {}
        var dataB = []; try { dataB = sb && sb.scenario_data ? JSON.parse(sb.scenario_data) : []; } catch (e) {}
        var cntA = dataA.length, cntB = dataB.length;
        var qtyA = dataA.reduce(function (s, r) { return s + (Number(r.plan_qty) || 0); }, 0);
        var qtyB = dataB.reduce(function (s, r) { return s + (Number(r.plan_qty) || 0); }, 0);
        document.getElementById('simCompareResult').innerHTML = '<div class="dashboard-cards"><div class="card"><span class="card-value">' + (sa && sa.scenario_name || 'A') + '</span><span class="card-label">건수:' + cntA + ' 수량:' + qtyA + '</span></div><div class="card"><span class="card-value">' + (sb && sb.scenario_name || 'B') + '</span><span class="card-label">건수:' + cntB + ' 수량:' + qtyB + '</span></div></div>';
      });
    });

    loadSim();
  }

  function renderPlanningLoadAnalysisView(container) {
    container.innerHTML = '';
    var wrap = document.createElement('div');
    wrap.className = 'list-view';
    var h2 = document.createElement('h2');
    h2.textContent = '부하·병목 분석';
    wrap.appendChild(h2);
    var filterDiv = document.createElement('div');
    filterDiv.className = 'form-field';
    filterDiv.style.marginBottom = '12px';
    filterDiv.innerHTML = '<label>시작일</label><input type="date" id="loadFrom" /> <label>종료일</label><input type="date" id="loadTo" /> <button type="button" class="btn-save" id="loadBtn">조회</button>';
    wrap.appendChild(filterDiv);
    var cardsDiv = document.createElement('div');
    cardsDiv.id = 'loadCards';
    cardsDiv.className = 'dashboard-cards';
    wrap.appendChild(cardsDiv);
    var tableWrap = document.createElement('div');
    tableWrap.className = 'table-wrap';
    tableWrap.innerHTML = '<table class="data-table"><thead><tr><th>일자</th><th>공정</th><th>부하(hr)</th><th>가용(hr)</th><th>가동률</th><th>상태</th></tr></thead><tbody id="loadTbody"></tbody></table>';
    wrap.appendChild(tableWrap);
    container.appendChild(wrap);

    var today = new Date().toISOString().slice(0, 10);
    document.getElementById('loadFrom').value = today;
    document.getElementById('loadTo').value = new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10);

    function runLoad() {
      var from = (document.getElementById('loadFrom') && document.getElementById('loadFrom').value) || '';
      var to = (document.getElementById('loadTo') && document.getElementById('loadTo').value) || '';
      Promise.all([window.MES_DB.getAll('production_order'), window.MES_DB.getAll('process_master'), window.MES_DB.getAll('item_routing')]).then(function (res) {
        var pos = (res[0] || []).filter(function (p) { return p.status !== 'COMPLETED'; });
        var processes = res[1] || [];
        var routing = res[2] || [];
        var loadByDayProcess = {};
        var procCapacity = {};
        processes.forEach(function (p) { procCapacity[p.process_cd] = Number(p.capacity_hrs_per_day) || 8; });
        pos.forEach(function (po) {
          var startStr = (po.plan_start_dt || '').toString().substring(0, 10);
          var endStr = (po.plan_end_dt || '').toString().substring(0, 10);
          if (!startStr || (from && startStr < from) || (to && startStr > to)) return;
          var qty = Number(po.plan_qty) || 0;
          var routes = routing.filter(function (r) { return r.item_cd === po.item_cd; });
          var hrs = 0;
          routes.forEach(function (r) {
            var proc = processes.find(function (p) { return p.process_cd === r.process_cd; });
            if (proc && proc.std_hrs_per_MT) hrs += Number(proc.std_hrs_per_MT) * (qty / 1000) + (Number(proc.setup_hrs) || 0);
          });
          if (!routes.length) { var avg = processes.reduce(function (s, p) { return s + (Number(p.std_hrs_per_MT) || 0); }, 0) / Math.max(1, processes.length); hrs = avg * (qty / 1000); }
          var days = Math.max(1, Math.ceil(hrs / 8));
          for (var d = 0; d < days; d++) {
            var dd = new Date(startStr);
            dd.setDate(dd.getDate() + d);
            var key = dd.toISOString().slice(0, 10);
            var procCd = routes[0] && routes[0].process_cd || (processes[0] && processes[0].process_cd) || '_';
            var pk = key + '|' + procCd;
            loadByDayProcess[pk] = (loadByDayProcess[pk] || 0) + (hrs / days);
          }
        });
        var rows = [];
        Object.keys(loadByDayProcess).forEach(function (pk) {
          var parts = pk.split('|');
          var dt = parts[0], proc = parts[1];
          var load = loadByDayProcess[pk];
          var cap = procCapacity[proc] || 8;
          var util = cap > 0 ? (load / cap * 100).toFixed(0) + '%' : '-';
          var status = load > cap ? '초과' : (load > cap * 0.9 ? '주의' : '정상');
          rows.push({ dt: dt, process_cd: proc, load: load.toFixed(1), cap: cap, util: util, status: status });
        });
        rows.sort(function (a, b) { return (a.dt || '').localeCompare(b.dt || '') || (a.process_cd || '').localeCompare(b.process_cd || ''); });

        var overCount = rows.filter(function (r) { return r.status === '초과'; }).length;
        var cardsEl = document.getElementById('loadCards');
        if (cardsEl) cardsEl.innerHTML = '<div class="card"><span class="card-value">' + rows.length + '</span><span class="card-label">분석행</span></div><div class="card"><span class="card-value">' + overCount + '</span><span class="card-label">용량초과</span></div>';

        var tbody = document.getElementById('loadTbody');
        if (tbody) {
          tbody.innerHTML = '';
          rows.forEach(function (r) {
            var tr = document.createElement('tr');
            tr.style.backgroundColor = r.status === '초과' ? 'rgba(200,80,80,0.15)' : (r.status === '주의' ? 'rgba(200,150,0,0.15)' : '');
            tr.innerHTML = '<td>' + r.dt + '</td><td>' + r.process_cd + '</td><td>' + r.load + '</td><td>' + r.cap + '</td><td>' + r.util + '</td><td>' + r.status + '</td>';
            tbody.appendChild(tr);
          });
          if (rows.length === 0) tbody.innerHTML = '<tr><td colspan="6">분석할 계획이 없습니다.</td></tr>';
        }
      });
    }

    document.getElementById('loadBtn').addEventListener('click', runLoad);
    runLoad();
  }

  function renderIntegrationView(container, type, title, configLabels) {
    container.innerHTML = '';
    var wrap = document.createElement('div');
    wrap.className = 'list-view';
    var head = document.createElement('div');
    head.className = 'list-view-header';
    var h2 = document.createElement('h2');
    h2.textContent = title;
    head.appendChild(h2);
    var btnAdd = document.createElement('button');
    btnAdd.type = 'button';
    btnAdd.className = 'btn-add';
    btnAdd.textContent = '추가';
    head.appendChild(btnAdd);
    wrap.appendChild(head);
    var tableWrap = document.createElement('div');
    tableWrap.className = 'table-wrap';
    tableWrap.innerHTML = '<table class="data-table"><thead><tr><th>이름</th><th>설명</th><th>사용</th><th>비고</th><th>수정</th><th>삭제</th></tr></thead><tbody id="intTbody"></tbody></table>';
    wrap.appendChild(tableWrap);
    var formPanel = document.createElement('div');
    formPanel.id = 'intFormPanel';
    formPanel.className = 'form-view';
    formPanel.style.cssText = 'margin-top:16px;display:none;border:1px solid #333;padding:16px;';
    formPanel.innerHTML = '<h4 id="intFormTitle">추가</h4>' +
      '<div class="form-field"><label>이름</label><input type="text" id="intName" placeholder="연동 설정 이름" /></div>' +
      '<div class="form-field"><label>설명</label><input type="text" id="intDesc" placeholder="설명" /></div>' +
      '<div class="form-field"><label>사용여부</label><select id="intUseYn"><option value="Y">사용</option><option value="N">미사용</option></select></div>' +
      '<div id="intConfigFields" class="form-field"></div>' +
      '<div class="form-field"><label>비고</label><input type="text" id="intRemark" placeholder="비고" /></div>' +
      '<div class="form-actions"><button type="button" class="btn-save" id="intSave">저장</button><button type="button" class="btn-cancel" id="intCancel">취소</button></div>';
    wrap.appendChild(formPanel);
    container.appendChild(wrap);

    var editingId = null;

    function buildConfigFields() {
      var div = document.getElementById('intConfigFields');
      if (!div) return;
      div.innerHTML = '';
      (configLabels || []).forEach(function (f) {
        var row = document.createElement('div');
        row.className = 'form-field';
        row.style.marginBottom = '8px';
        row.innerHTML = '<label>' + (f.label || f.key) + '</label><input type="' + (f.type || 'text') + '" id="cfg_' + f.key + '" placeholder="' + (f.placeholder || '') + '" />';
        div.appendChild(row);
      });
    }

    function loadList() {
      window.MES_DB.getAll('integration_settings').then(function (list) {
        var filtered = (list || []).filter(function (r) { return (r.type || '') === type; });
        var tbody = document.getElementById('intTbody');
        if (!tbody) return;
        tbody.innerHTML = '';
        filtered.forEach(function (r) {
          var tr = document.createElement('tr');
          tr.dataset.id = r.id;
          tr.innerHTML = '<td>' + (r.name || '') + '</td><td>' + (r.description || '') + '</td><td>' + (r.use_yn || 'N') + '</td><td>' + (r.remark || '') + '</td><td><button type="button" class="btn-save btn-edit" data-id="' + r.id + '">수정</button></td><td><button type="button" class="btn-cancel btn-del" data-id="' + r.id + '">삭제</button></td>';
          tbody.appendChild(tr);
        });
        if (filtered.length === 0) tbody.innerHTML = '<tr><td colspan="6">설정이 없습니다. [추가] 버튼으로 등록하세요.</td></tr>';
        wrap.querySelectorAll('.btn-edit').forEach(function (b) {
          b.addEventListener('click', function () { openForm(parseInt(b.dataset.id, 10)); });
        });
        wrap.querySelectorAll('.btn-del').forEach(function (b) {
          b.addEventListener('click', function () {
            var id = parseInt(b.dataset.id, 10);
            var doDelete = function () { window.MES_DB.delete('integration_settings', id).then(loadList); };
            if (window.MES_Views && window.MES_Views.showDeleteConfirm) {
              window.MES_Views.showDeleteConfirm({ message: '삭제하시겠습니까?', keyDisplay: 'ID ' + id }, doDelete);
            } else { if (confirm('삭제하시겠습니까?')) doDelete(); }
          });
        });
      });
    }

    function openForm(id) {
      var panel = document.getElementById('intFormPanel');
      var titleEl = document.getElementById('intFormTitle');
      document.getElementById('intName').value = '';
      document.getElementById('intDesc').value = '';
      document.getElementById('intUseYn').value = 'Y';
      document.getElementById('intRemark').value = '';
      (configLabels || []).forEach(function (f) {
        var el = document.getElementById('cfg_' + f.key);
        if (el) el.value = '';
      });
      editingId = id;
      if (id) {
        titleEl.textContent = '수정';
        window.MES_DB.get('integration_settings', id).then(function (r) {
          if (!r) return;
          document.getElementById('intName').value = r.name || '';
          document.getElementById('intDesc').value = r.description || '';
          document.getElementById('intUseYn').value = r.use_yn || 'Y';
          document.getElementById('intRemark').value = r.remark || '';
          var cfg = {};
          try { cfg = (r.config_json && JSON.parse(r.config_json)) || {}; } catch (e) {}
          (configLabels || []).forEach(function (f) {
            var el = document.getElementById('cfg_' + f.key);
            if (el && cfg[f.key] != null) el.value = cfg[f.key];
          });
        });
      } else {
        titleEl.textContent = '추가';
      }
      if (panel) panel.style.display = 'block';
    }

    function closeForm() {
      var panel = document.getElementById('intFormPanel');
      if (panel) panel.style.display = 'none';
      editingId = null;
      loadList();
    }

    function saveForm() {
      var name = (document.getElementById('intName') && document.getElementById('intName').value) || '';
      if (!name.trim()) { alert('이름을 입력하세요.'); return; }
      var cfg = {};
      (configLabels || []).forEach(function (f) {
        var el = document.getElementById('cfg_' + f.key);
        if (el) cfg[f.key] = el.value || '';
      });
      var rec = {
        type: type,
        name: name.trim(),
        description: (document.getElementById('intDesc') && document.getElementById('intDesc').value) || '',
        use_yn: (document.getElementById('intUseYn') && document.getElementById('intUseYn').value) || 'Y',
        config_json: JSON.stringify(cfg),
        remark: (document.getElementById('intRemark') && document.getElementById('intRemark').value) || ''
      };
      if (editingId) rec.id = editingId;
      window.MES_DB.put('integration_settings', rec).then(closeForm).catch(function (e) { alert('저장 실패: ' + (e && e.message)); });
    }

    buildConfigFields();
    btnAdd.addEventListener('click', function () { openForm(null); });
    var saveBtn = document.getElementById('intSave');
    var cancelBtn = document.getElementById('intCancel');
    if (saveBtn) saveBtn.addEventListener('click', saveForm);
    if (cancelBtn) cancelBtn.addEventListener('click', closeForm);
    loadList();
  }

  function renderIntegrationInterfaceView(container) {
    renderIntegrationView(container, 'INTERFACE', '인터페이스 설정', [
      { key: 'endpoint_url', label: 'ERP/연동 URL', placeholder: 'http://...' },
      { key: 'protocol', label: '프로토콜', placeholder: 'REST/SOAP/OPC 등' },
      { key: 'auth_type', label: '인증방식', placeholder: 'Basic/OAuth 등' },
      { key: 'mapping', label: '매핑 규칙(JSON)', placeholder: '{"field":"value"} 선택' }
    ]);
  }

  function renderIntegrationAutoCollectView(container) {
    renderIntegrationView(container, 'AUTO_COLLECT', '자동수집 설정', [
      { key: 'equipment_cd', label: '설비코드', placeholder: '설비 코드' },
      { key: 'collect_interval_sec', label: '수집주기(초)', placeholder: '60' },
      { key: 'protocol', label: '프로토콜', placeholder: 'OPC-UA/MQTT/Modbus 등' },
      { key: 'opc_server', label: 'OPC 서버 주소', placeholder: 'opc.tcp://...' },
      { key: 'items', label: '수집항목(쉼표)', placeholder: 'temp,pressure,rpm' }
    ]);
  }

  function renderIntegrationScanView(container) {
    renderIntegrationView(container, 'SCAN', '스캔연동 설정', [
      { key: 'device_type', label: '단말 유형', placeholder: '바코드/RF/스마트폰' },
      { key: 'scan_format', label: '스캔 포맷', placeholder: 'LOT|품목|수량 등 구분자' },
      { key: 'link_type', label: '연동 유형', placeholder: '입고/출고/실적' },
      { key: 'mapping', label: '필드 매핑(JSON)', placeholder: '{"field":"scanPosition"}' }
    ]);
  }

  function renderPmScheduleView(container) {
    container.innerHTML = '<div class="list-view"><h2>PM 스케줄</h2><p class="text-secondary">예방보전 스케줄·알람(기한 초과 강조)</p>' +
      '<div class="form-field"><label>설비</label><select id="pmEquip"></select> <label>계획일</label><input type="date" id="pmPlanDt" /> <label>유형</label><select id="pmType"><option value="PREVENTIVE">예방보전</option><option value="CORRECTIVE">수리</option><option value="INSPECTION">점검</option></select> <label>내용</label><input type="text" id="pmDesc" placeholder="내용" /> <button type="button" class="btn-save" id="pmSave">등록</button></div>' +
      '<div class="table-wrap"><table class="data-table"><thead><tr><th>설비</th><th>계획일</th><th>유형</th><th>내용</th><th>완료</th><th>알람</th></tr></thead><tbody id="pmTbody"></tbody></table></div></div>';
    function load() {
      Promise.all([window.MES_DB.getAll('pm_schedule'), window.MES_DB.getAll('equipment_master')]).then(function (res) {
        var list = (res[0] || []).sort(function (a, b) { return (a.plan_dt || '').localeCompare(b.plan_dt || ''); });
        var equip = res[1] || [];
        var sel = document.getElementById('pmEquip');
        if (sel) { sel.innerHTML = '<option value="">선택</option>'; equip.forEach(function (e) { var o = document.createElement('option'); o.value = e.equipment_cd; o.textContent = e.equipment_name_en || e.equipment_cd; sel.appendChild(o); }); }
        var tbody = document.getElementById('pmTbody');
        var today = new Date().toISOString().slice(0, 10);
        if (tbody) {
          tbody.innerHTML = '';
          list.forEach(function (r) {
            var tr = document.createElement('tr');
            var overdue = (r.plan_dt || '').toString().substring(0, 10) < today && (r.done_yn !== 'Y' && r.done_yn !== '1');
            if (overdue) tr.style.backgroundColor = 'rgba(200,80,80,0.2)';
            tr.innerHTML = '<td>' + (r.equipment_cd || '') + '</td><td>' + (r.plan_dt || '').toString().substring(0, 10) + '</td><td>' + (r.type_cd || r.pm_type || '') + '</td><td>' + (r.description || r.content || '') + '</td><td>' + (r.done_yn === 'Y' || r.done_yn === '1' ? '완료' : '미완료') + '</td><td>' + (overdue ? '기한초과' : '-') + '</td>';
            tbody.appendChild(tr);
          });
          if (list.length === 0) tbody.innerHTML = '<tr><td colspan="6">PM 스케줄이 없습니다.</td></tr>';
        }
      });
    }
    document.getElementById('pmSave').addEventListener('click', function () {
      var eq = document.getElementById('pmEquip').value, planDt = document.getElementById('pmPlanDt').value, type = document.getElementById('pmType').value, desc = document.getElementById('pmDesc').value;
      if (!eq || !planDt) { alert('설비와 계획일을 입력하세요.'); return; }
      window.MES_DB.put('pm_schedule', { equipment_cd: eq, plan_dt: planDt, type_cd: type, description: desc || type, done_yn: 'N' }).then(load);
    });
    load();
  }

  function renderAuditLogView(container) {
    container.innerHTML = '<div class="list-view"><h2>감사추적</h2><p class="text-secondary">CUD 전후값·작업자·일시 (MES_DB.logAudit 호출 시 기록)</p>' +
      '<div class="form-field"><label>스토어</label><input type="text" id="auditStore" placeholder="스토어명" /> <label>작업자</label><input type="text" id="auditUser" placeholder="user_id" /> <button type="button" class="btn-save" id="auditBtn">조회</button></div>' +
      '<div class="table-wrap"><table class="data-table"><thead><tr><th>일시</th><th>스토어</th><th>키</th><th>작업</th><th>작업자</th><th>변경요약</th></tr></thead><tbody id="auditTbody"></tbody></table></div></div>';
    function load() {
      var storeFilter = (document.getElementById('auditStore') && document.getElementById('auditStore').value) || '';
      var userFilter = (document.getElementById('auditUser') && document.getElementById('auditUser').value) || '';
      window.MES_DB.getAll('audit_log').then(function (list) {
        var rows = (list || []).sort(function (a, b) { return (b.dt || '').localeCompare(a.dt || ''); });
        if (storeFilter) rows = rows.filter(function (r) { return (r.store_name || '').indexOf(storeFilter) >= 0; });
        if (userFilter) rows = rows.filter(function (r) { return (r.user_id || '').indexOf(userFilter) >= 0; });
        var tbody = document.getElementById('auditTbody');
        if (tbody) {
          tbody.innerHTML = '';
          rows.slice(0, 200).forEach(function (r) {
            var tr = document.createElement('tr');
            var newShort = (r.new_value || '').length > 80 ? (r.new_value || '').substring(0, 80) + '…' : (r.new_value || '');
            tr.innerHTML = '<td>' + (r.dt || '').toString().substring(0, 19) + '</td><td>' + (r.store_name || '') + '</td><td>' + (r.record_key || '').toString().substring(0, 30) + '</td><td>' + (r.action || '') + '</td><td>' + (r.user_id || '') + '</td><td title="' + (r.old_value || '') + ' → ' + (r.new_value || '') + '">' + newShort + '</td>';
            tbody.appendChild(tr);
          });
          if (rows.length === 0) tbody.innerHTML = '<tr><td colspan="6">감사 이력이 없습니다.</td></tr>';
        }
      });
    }
    document.getElementById('auditBtn').addEventListener('click', load);
    load();
  }

  function renderEquipmentRuntimeView(container) {
    container.innerHTML = '<div class="list-view"><h2>가동/비가동 이력</h2><p class="text-secondary">설비별 가동/비가동 시간·사유를 등록합니다.</p><div class="form-field"><label>설비</label><select id="rtEquip"></select> <label>구분</label><select id="rtType"><option value="RUN">가동</option><option value="DOWN">비가동</option></select> <label>시작</label><input type="datetime-local" id="rtStart" /> <label>종료</label><input type="datetime-local" id="rtEnd" /> <label>사유</label><input type="text" id="rtReason" placeholder="사유코드/설명" /> <button type="button" class="btn-save" id="rtSave">등록</button></div><div class="table-wrap"><table class="data-table"><thead><tr><th>설비</th><th>구분</th><th>시작</th><th>종료</th><th>사유</th></tr></thead><tbody id="rtTbody"></tbody></table></div></div>';
    function load() {
      Promise.all([window.MES_DB.getAll('equipment_runtime'), window.MES_DB.getAll('equipment_master')]).then(function (res) {
        var list = res[0] || [], equip = res[1] || [];
        var eqMap = (equip || []).reduce(function (a, e) { a[e.equipment_cd] = e.equipment_name_en || e.equipment_cd; return a; }, {});
        var sel = document.getElementById('rtEquip');
        if (sel) { sel.innerHTML = '<option value="">선택</option>'; equip.forEach(function (e) { var o = document.createElement('option'); o.value = e.equipment_cd; o.textContent = (e.equipment_name_en || e.equipment_cd); sel.appendChild(o); }); }
        var tbody = document.getElementById('rtTbody');
        if (tbody) { tbody.innerHTML = ''; list.slice(-50).reverse().forEach(function (r) { var tr = document.createElement('tr'); tr.innerHTML = '<td>' + (eqMap[r.equipment_cd] || r.equipment_cd || '') + '</td><td>' + (r.type_cd || r.type || '') + '</td><td>' + (r.start_dt || '') + '</td><td>' + (r.end_dt || '') + '</td><td>' + (r.reason_cd || r.reason || '') + '</td>'; tbody.appendChild(tr); }); if (list.length === 0) tbody.innerHTML = '<tr><td colspan="5">이력이 없습니다.</td></tr>'; }
      });
    }
    document.getElementById('rtSave').addEventListener('click', function () {
      var eq = document.getElementById('rtEquip').value, type = document.getElementById('rtType').value, start = document.getElementById('rtStart').value, end = document.getElementById('rtEnd').value, reason = document.getElementById('rtReason').value;
      if (!eq || !start) { alert('설비와 시작일시를 입력하세요.'); return; }
      window.MES_DB.put('equipment_runtime', { equipment_cd: eq, type_cd: type, start_dt: start.replace('T', ' ') + ':00', end_dt: end ? end.replace('T', ' ') + ':00' : '', reason_cd: reason }).then(load);
    });
    load();
  }

  function renderEquipmentFailureView(container) {
    container.innerHTML = '<div class="list-view"><h2>고장 관리</h2><p class="text-secondary">설비 고장 등록 및 MTTR/MTBF 분석</p><div class="form-field"><label>설비</label><select id="failEquip"></select> <label>고장일시</label><input type="datetime-local" id="failStart" /> <label>복구일시</label><input type="datetime-local" id="failEnd" /> <label>고장유형</label><input type="text" id="failType" placeholder="고장유형" /> <label>내용</label><input type="text" id="failDesc" /> <button type="button" class="btn-save" id="failSave">등록</button></div><div class="table-wrap"><table class="data-table"><thead><tr><th>설비</th><th>고장일시</th><th>복구일시</th><th>MTTR(분)</th><th>유형</th><th>내용</th></tr></thead><tbody id="failTbody"></tbody></table></div><div id="failStats" class="dashboard-cards" style="margin-top:12px;"></div></div>';
    function load() {
      Promise.all([window.MES_DB.getAll('equipment_failure'), window.MES_DB.getAll('equipment_master')]).then(function (res) {
        var list = res[0] || [], equip = res[1] || [];
        var sel = document.getElementById('failEquip');
        if (sel) { sel.innerHTML = '<option value="">선택</option>'; equip.forEach(function (e) { var o = document.createElement('option'); o.value = e.equipment_cd; o.textContent = (e.equipment_name_en || e.equipment_cd); sel.appendChild(o); }); }
        var tbody = document.getElementById('failTbody');
        if (tbody) { tbody.innerHTML = ''; list.slice(-30).reverse().forEach(function (r) { var s = r.failure_dt || '', e = r.restore_dt || ''; var mttr = ''; if (s && e) { var diff = (new Date(e) - new Date(s)) / 60000; mttr = Math.round(diff); } var tr = document.createElement('tr'); tr.innerHTML = '<td>' + (r.equipment_cd || '') + '</td><td>' + s + '</td><td>' + e + '</td><td>' + mttr + '</td><td>' + (r.failure_type || '') + '</td><td>' + (r.description || '').substring(0, 30) + '</td>'; tbody.appendChild(tr); }); }
        var stats = document.getElementById('failStats');
        if (stats && list.length) { var mttrs = list.filter(function (r) { return r.failure_dt && r.restore_dt; }).map(function (r) { return (new Date(r.restore_dt) - new Date(r.failure_dt)) / 60000; }); var avgMttr = mttrs.length ? (mttrs.reduce(function (a, b) { return a + b; }, 0) / mttrs.length).toFixed(0) : 0; var byEquip = {}; list.forEach(function (r) { byEquip[r.equipment_cd] = (byEquip[r.equipment_cd] || 0) + 1; }); var mtbf = list.length && Object.keys(byEquip).length ? 'N/A' : '-'; stats.innerHTML = '<div class="card"><span class="card-value">' + list.length + '</span><span class="card-label">고장건수</span></div><div class="card"><span class="card-value">' + avgMttr + '</span><span class="card-label">평균 MTTR(분)</span></div>'; }
      });
    }
    document.getElementById('failSave').addEventListener('click', function () {
      var eq = document.getElementById('failEquip').value, start = document.getElementById('failStart').value, end = document.getElementById('failEnd').value, type = document.getElementById('failType').value, desc = document.getElementById('failDesc').value;
      if (!eq || !start) { alert('설비와 고장일시를 입력하세요.'); return; }
      window.MES_DB.put('equipment_failure', { equipment_cd: eq, failure_dt: start.replace('T', ' ') + ':00', restore_dt: end ? end.replace('T', ' ') + ':00' : '', failure_type: type, description: desc }).then(load);
    });
    load();
  }

  function renderEquipmentHistoryView(container) {
    container.innerHTML = '<div class="list-view"><h2>설비 이력 통합</h2><div class="form-field"><label>설비</label><select id="ehEquip"></select> <button type="button" class="btn-save" id="ehBtn">조회</button></div><div class="table-wrap"><table class="data-table"><thead><tr><th>유형</th><th>일시</th><th>내용/결과</th></tr></thead><tbody id="ehTbody"></tbody></table></div></div>';
    function load() {
      var ec = (document.getElementById('ehEquip') && document.getElementById('ehEquip').value) || '';
      Promise.all([window.MES_DB.getAll('equipment_maintenance'), window.MES_DB.getAll('equipment_failure'), window.MES_DB.getAll('equipment_master')]).then(function (res) {
        var maint = res[0] || [], fail = res[1] || [], equip = res[2] || [];
        var sel = document.getElementById('ehEquip');
        if (sel) { sel.innerHTML = '<option value="">전체</option>'; equip.forEach(function (e) { var o = document.createElement('option'); o.value = e.equipment_cd; o.textContent = (e.equipment_name_en || e.equipment_cd); sel.appendChild(o); }); }
        var rows = [];
        maint.forEach(function (r) { if (!ec || r.equipment_cd === ec) rows.push({ type: '보전', dt: r.plan_dt || r.done_dt, detail: (r.maintenance_type || '') + ' ' + (r.result || '') + ' ' + (r.remark || '') }); });
        fail.forEach(function (r) { if (!ec || r.equipment_cd === ec) rows.push({ type: '고장', dt: r.failure_dt, detail: (r.failure_type || '') + ' ' + (r.description || '') }); });
        rows.sort(function (a, b) { return (b.dt || '').localeCompare(a.dt || ''); });
        var tbody = document.getElementById('ehTbody');
        if (tbody) { tbody.innerHTML = ''; rows.slice(0, 50).forEach(function (r) { var tr = document.createElement('tr'); tr.innerHTML = '<td>' + (r.type || '') + '</td><td>' + (r.dt || '') + '</td><td>' + (r.detail || '') + '</td>'; tbody.appendChild(tr); }); if (rows.length === 0) tbody.innerHTML = '<tr><td colspan="3">이력이 없습니다.</td></tr>'; }
      });
    }
    document.getElementById('ehBtn').addEventListener('click', load);
    load();
  }

  function renderSimpleListFormView(container, store, title, columns, fields) {
    container.innerHTML = '';
    var wrap = document.createElement('div');
    wrap.className = 'list-view';
    wrap.innerHTML = '<h2>' + title + '</h2><div class="form-field"><button type="button" class="btn-add" id="addBtn">추가</button></div><div class="table-wrap"><table class="data-table"><thead><tr>' + columns.map(function (c) { return '<th>' + c.label + '</th>'; }).join('') + '</tr></thead><tbody id="slTbody"></tbody></table></div>';
    container.appendChild(wrap);
    function load() { window.MES_DB.getAll(store).then(function (list) { var tbody = document.getElementById('slTbody'); if (!tbody) return; tbody.innerHTML = ''; (list || []).forEach(function (r) { var tr = document.createElement('tr'); tr.innerHTML = columns.map(function (c) { return '<td>' + (r[c.key] != null ? r[c.key] : '') + '</td>'; }).join(''); tbody.appendChild(tr); }); if (!list || list.length === 0) tbody.innerHTML = '<tr><td colspan="' + columns.length + '">데이터가 없습니다.</td></tr>'; }); }
    document.getElementById('addBtn').addEventListener('click', function () { var vals = {}; fields.forEach(function (f) { var el = document.getElementById('sl_' + f.key); if (el) vals[f.key] = el.value; }); if (!vals[columns[0].key]) { alert(columns[0].label + '을(를) 입력하세요.'); return; } window.MES_DB.put(store, vals).then(load); });
    load();
  }

  function renderInspectionPlanView(container) {
    container.innerHTML = '<div class="list-view"><h2>검사 계획</h2><p class="text-secondary">품목별·공정별 검사 항목 및 샘플링 규칙</p><div class="form-field"><label>품목</label><select id="ipItem"></select> <label>공정</label><select id="ipProcess"></select> <label>규격</label><select id="ipSpec"></select> <label>샘플링</label><input type="text" id="ipSample" placeholder="예: 1/10" /> <button type="button" class="btn-save" id="ipSave">등록</button></div><div class="table-wrap"><table class="data-table"><thead><tr><th>품목</th><th>공정</th><th>규격</th><th>샘플링</th></tr></thead><tbody id="ipTbody"></tbody></table></div></div>';
    function load() {
      Promise.all([window.MES_DB.getAll('inspection_plan'), window.MES_DB.getAll('item_master'), window.MES_DB.getAll('process_master'), window.MES_DB.getAll('quality_spec_master')]).then(function (res) {
        var list = res[0] || [], items = res[1] || [], procs = res[2] || [], specs = res[3] || [];
        ['ipItem', 'ipProcess', 'ipSpec'].forEach(function (id, i) { var arr = [items, procs, specs][i]; var sel = document.getElementById(id); if (sel) { sel.innerHTML = '<option value="">선택</option>'; arr.forEach(function (r) { var o = document.createElement('option'); o.value = (r.item_cd || r.process_cd || r.spec_cd) || ''; o.textContent = (r.item_name_en || r.process_name_en || r.spec_name_en) || o.value; sel.appendChild(o); }); } });
        var tbody = document.getElementById('ipTbody');
        if (tbody) { tbody.innerHTML = ''; list.forEach(function (r) { var tr = document.createElement('tr'); tr.innerHTML = '<td>' + (r.item_cd || '') + '</td><td>' + (r.process_cd || '') + '</td><td>' + (r.spec_cd || '') + '</td><td>' + (r.sampling_rule || '') + '</td>'; tbody.appendChild(tr); }); if (list.length === 0) tbody.innerHTML = '<tr><td colspan="4">계획이 없습니다.</td></tr>'; }
      });
    }
    document.getElementById('ipSave').addEventListener('click', function () {
      var item = document.getElementById('ipItem').value, proc = document.getElementById('ipProcess').value, spec = document.getElementById('ipSpec').value, sample = document.getElementById('ipSample').value;
      if (!item || !spec) { alert('품목과 규격을 선택하세요.'); return; }
      window.MES_DB.put('inspection_plan', { item_cd: item, process_cd: proc || '', spec_cd: spec, sampling_rule: sample }).then(load);
    });
    load();
  }

  function renderQualityHoldView(container) {
    container.innerHTML = '<div class="list-view"><h2>품질 보류/해제</h2><div class="form-field"><label>LOT</label><input type="text" id="qhLot" /> <label>품목</label><input type="text" id="qhItem" /> <label>사유</label><input type="text" id="qhReason" /> <button type="button" class="btn-save" id="qhHold">Hold</button> <button type="button" class="btn-save" id="qhRelease">Release</button></div><div class="table-wrap"><table class="data-table"><thead><tr><th>LOT</th><th>품목</th><th>상태</th><th>보류사유</th><th>해제일시</th></tr></thead><tbody id="qhTbody"></tbody></table></div></div>';
    function load() { window.MES_DB.getAll('quality_hold').then(function (list) { var tbody = document.getElementById('qhTbody'); if (!tbody) return; tbody.innerHTML = ''; (list || []).slice(-30).reverse().forEach(function (r) { var tr = document.createElement('tr'); tr.innerHTML = '<td>' + (r.lot_no || '') + '</td><td>' + (r.item_cd || '') + '</td><td>' + (r.status || '') + '</td><td>' + (r.hold_reason || '') + '</td><td>' + (r.released_dt || '') + '</td>'; tbody.appendChild(tr); }); if (!list || list.length === 0) tbody.innerHTML = '<tr><td colspan="5">데이터가 없습니다.</td></tr>'; }); }
    document.getElementById('qhHold').addEventListener('click', function () { var lot = document.getElementById('qhLot').value, item = document.getElementById('qhItem').value, reason = document.getElementById('qhReason').value; if (!lot) { alert('LOT를 입력하세요.'); return; } window.MES_DB.put('quality_hold', { lot_no: lot, item_cd: item, status: 'HOLD', hold_reason: reason, hold_dt: new Date().toISOString().slice(0, 19).replace('T', ' ') }).then(load); });
    document.getElementById('qhRelease').addEventListener('click', function () { var lot = document.getElementById('qhLot').value; if (!lot) { alert('LOT를 입력하세요.'); return; } window.MES_DB.getAll('quality_hold').then(function (list) { var r = (list || []).find(function (x) { return x.lot_no === lot && x.status === 'HOLD'; }); if (!r) { alert('해당 LOT의 Hold 이력을 찾을 수 없습니다.'); return; } r.status = 'RELEASED'; r.released_dt = new Date().toISOString().slice(0, 19).replace('T', ' '); window.MES_DB.put('quality_hold', r).then(load); }); });
    load();
  }

  function renderCalibrationView(container) {
    container.innerHTML = '<div class="list-view"><h2>교정관리</h2><div class="form-field"><label>계측기코드</label><input type="text" id="calCode" /> <label>최근교정일</label><input type="date" id="calLast" /> <label>다음교정일</label><input type="date" id="calNext" /> <label>결과</label><select id="calResult"><option value="OK">합격</option><option value="NG">불합격</option></select> <button type="button" class="btn-save" id="calSave">등록</button></div><div class="table-wrap"><table class="data-table"><thead><tr><th>계측기</th><th>최근교정</th><th>다음교정</th><th>결과</th></tr></thead><tbody id="calTbody"></tbody></table></div></div>';
    function load() { window.MES_DB.getAll('calibration_master').then(function (list) { var tbody = document.getElementById('calTbody'); if (!tbody) return; tbody.innerHTML = ''; (list || []).forEach(function (r) { var tr = document.createElement('tr'); tr.innerHTML = '<td>' + (r.gauge_cd || r.equipment_cd || '') + '</td><td>' + (r.last_cal_dt || '') + '</td><td>' + (r.next_cal_dt || '') + '</td><td>' + (r.result || '') + '</td>'; tbody.appendChild(tr); }); if (!list || list.length === 0) tbody.innerHTML = '<tr><td colspan="4">데이터가 없습니다.</td></tr>'; }); }
    document.getElementById('calSave').addEventListener('click', function () { var code = document.getElementById('calCode').value, last = document.getElementById('calLast').value, next = document.getElementById('calNext').value, result = document.getElementById('calResult').value; if (!code) { alert('계측기코드를 입력하세요.'); return; } window.MES_DB.put('calibration_master', { gauge_cd: code, last_cal_dt: last, next_cal_dt: next, result: result }).then(load); });
    load();
  }

  function renderStockAlarmView(container) {
    container.innerHTML = '<div class="list-view"><h2>재고 알람</h2><p class="text-secondary">안전재고 미달·최대재고 초과 품목</p><div class="table-wrap"><table class="data-table"><thead><tr><th>창고</th><th>품목</th><th>재고</th><th>안전재고</th><th>최대재고</th><th>알람</th></tr></thead><tbody id="saTbody"></tbody></table></div></div>';
    function load() {
      Promise.all([window.MES_DB.getAll('warehouse_transaction'), window.MES_DB.getAll('item_master')]).then(function (res) {
        var wts = res[0] || [], items = (res[1] || []).reduce(function (a, i) { a[i.item_cd] = i; return a; }, {});
        var agg = {};
        wts.forEach(function (r) { var k = (r.warehouse_cd || '') + '|' + (r.item_cd || ''); if (!agg[k]) agg[k] = { wh: r.warehouse_cd, item: r.item_cd, qty: 0 }; agg[k].qty += (r.transaction_type === 'IN' || r.transaction_type === 'INBOUND') ? (Number(r.qty) || 0) : -(Number(r.qty) || 0); });
        var rows = []; Object.keys(agg).forEach(function (k) { var r = agg[k], it = items[r.item] || {}; var safety = it.safety_stock != null ? Number(it.safety_stock) : null, max = it.max_stock != null ? Number(it.max_stock) : null; var alarm = ''; if (safety != null && r.qty < safety) alarm = '부족'; else if (max != null && r.qty > max) alarm = '초과'; if (alarm) rows.push({ wh: r.wh, item: r.item, qty: r.qty, safety: safety, max: max, alarm: alarm }); });
        var tbody = document.getElementById('saTbody'); if (!tbody) return; tbody.innerHTML = ''; rows.forEach(function (r) { var tr = document.createElement('tr'); tr.style.backgroundColor = r.alarm === '부족' ? 'rgba(200,80,80,0.15)' : 'rgba(200,150,0,0.15)'; tr.innerHTML = '<td>' + r.wh + '</td><td>' + r.item + '</td><td>' + r.qty + '</td><td>' + (r.safety != null ? r.safety : '-') + '</td><td>' + (r.max != null ? r.max : '-') + '</td><td>' + r.alarm + '</td>'; tbody.appendChild(tr); }); if (rows.length === 0) tbody.innerHTML = '<tr><td colspan="6">알람 대상이 없습니다.</td></tr>';
      });
    }
    load();
  }

  function renderCycleCountView(container) {
    container.innerHTML = '<div class="list-view"><h2>실사 계획·실행</h2><p class="text-secondary">실사 계획 등록 후 [실사 실행]에서 장부재고 대비 실사수량 입력 → 차이 조정</p><div class="form-field"><label>창고용도</label><select id="ccPurpose"><option value="">전체</option><option value="PRODUCTION">생산창고</option><option value="LOGISTICS">물류창고</option></select> <label>창고</label><select id="ccWh"></select> <label>계획일</label><input type="date" id="ccDt" /> <button type="button" class="btn-save" id="ccSave">계획 등록</button> <button type="button" class="btn-add" id="ccExec">실사 실행</button></div><div class="table-wrap"><table class="data-table"><thead><tr><th>창고</th><th>용도</th><th>계획일</th><th>상태</th><th>실행</th></tr></thead><tbody id="ccTbody"></tbody></table></div><div id="ccExecPanel" style="display:none;margin-top:16px;border:1px solid var(--border-color);padding:16px;"><h4>실사 입력</h4><p id="ccExecDesc" class="text-secondary"></p><div class="table-wrap"><table class="data-table"><thead><tr><th>품목</th><th>LOT</th><th>로케이션</th><th>장부재고</th><th>실사수량</th></tr></thead><tbody id="ccExecTbody"></tbody></table></div><button type="button" class="btn-save" id="ccExecSave">차이 조정 반영</button></div></div>';
    function load() {
      Promise.all([window.MES_DB.getAll('cycle_count_plan'), window.MES_DB.getAll('warehouse_master')]).then(function (res) {
        var list = res[0] || [], whs = res[1] || [];
        var purposeVal = document.getElementById('ccPurpose').value || '';
        var sel = document.getElementById('ccWh'); if (sel) { sel.innerHTML = '<option value="">선택</option>'; whs.filter(function (w) { return !purposeVal || (w.warehouse_purpose || '') === purposeVal; }).forEach(function (w) { var o = document.createElement('option'); o.value = w.warehouse_cd; o.textContent = (w.warehouse_name_en || w.warehouse_cd) + (w.warehouse_purpose ? ' [' + (w.warehouse_purpose === 'PRODUCTION' ? '생산' : '물류') + ']' : ''); sel.appendChild(o); }); }
        var whMap = {}; whs.forEach(function (w) { whMap[w.warehouse_cd] = w; });
        var tbody = document.getElementById('ccTbody'); if (!tbody) return; tbody.innerHTML = ''; list.slice(-20).reverse().forEach(function (r) { var wh = whMap[r.warehouse_cd]; var pur = wh && wh.warehouse_purpose ? (wh.warehouse_purpose === 'PRODUCTION' ? '생산' : '물류') : '-'; var tr = document.createElement('tr'); tr.innerHTML = '<td>' + (r.warehouse_cd || '') + '</td><td>' + pur + '</td><td>' + (r.plan_dt || '') + '</td><td>' + (r.status || 'PLANNED') + '</td><td><button type="button" class="btn-save cc-exec-btn" data-wh="' + (r.warehouse_cd || '') + '" data-dt="' + (r.plan_dt || '') + '" style="padding:2px 8px;">실행</button></td>'; tbody.appendChild(tr); }); if (!list || list.length === 0) tbody.innerHTML = '<tr><td colspan="5">계획이 없습니다.</td></tr>';
        var wrap = container.querySelector('.list-view'); if (wrap) wrap.querySelectorAll('.cc-exec-btn').forEach(function (b) { b.onclick = function () { openExec(b.dataset.wh, b.dataset.dt); }; });
      });
    }
    function openExec(whCd, planDt) {
      document.getElementById('ccExecPanel').style.display = 'block';
      document.getElementById('ccExecDesc').textContent = '창고: ' + whCd + ', 계획일: ' + planDt;
      var loader = window.MES_WMS && window.MES_WMS.getStockForWarehouse ? window.MES_WMS.getStockForWarehouse(whCd) : Promise.resolve([]);
      loader.then(function (rows) {
        var tbody = document.getElementById('ccExecTbody'); tbody.innerHTML = '';
        rows.forEach(function (r) { var tr = document.createElement('tr'); tr.dataset.item = r.item_cd; tr.dataset.lot = r.lot_no || ''; tr.dataset.loc = r.location_cd || ''; tr.dataset.book = r.qty; tr.innerHTML = '<td>' + (r.item_cd || '') + '</td><td>' + (r.lot_no || '-') + '</td><td>' + (r.location_cd || '-') + '</td><td>' + r.qty + '</td><td><input type="number" class="cc-actual" value="' + r.qty + '" step="any" style="width:80px" /></td>'; tbody.appendChild(tr); });
        if (rows.length === 0) tbody.innerHTML = '<tr><td colspan="5">해당 창고 재고가 없습니다.</td></tr>';
      });
    }
    document.getElementById('ccExec').addEventListener('click', function () { var wh = document.getElementById('ccWh').value, dt = document.getElementById('ccDt').value; if (!wh || !dt) { alert('창고와 계획일을 선택한 후 [실사 실행]을 누르거나, 아래 계획 행의 [실행] 버튼을 클릭하세요.'); return; } openExec(wh, dt); });
    document.getElementById('ccExecSave').addEventListener('click', function () {
      var tbody = document.getElementById('ccExecTbody'), rows = tbody ? tbody.querySelectorAll('tr[data-book]') : [];
      var toAdjust = []; rows.forEach(function (tr) { var book = parseFloat(tr.dataset.book, 10) || 0; var inp = tr.querySelector('.cc-actual'); var actual = inp ? parseFloat(inp.value, 10) : 0; var diff = actual - book; if (diff !== 0) toAdjust.push({ item_cd: tr.dataset.item, lot_no: tr.dataset.lot || '', location_cd: tr.dataset.loc || '', diff: diff }); });
      if (toAdjust.length === 0) { alert('조정할 차이가 없습니다.'); return; }
      var m = document.getElementById('ccExecDesc').textContent.match(/창고:\s*(\S+)/); var whCd = m ? m[1] : '';
      var txNo = 'ADJ-CC-' + Date.now().toString(36);
      Promise.all(toAdjust.map(function (r, i) { var type = r.diff > 0 ? 'IN' : 'OUT'; return window.MES_DB.put('warehouse_transaction', { transaction_no: txNo + '-' + i, transaction_type: type, warehouse_cd: whCd, location_cd: r.location_cd, item_cd: r.item_cd, lot_no: r.lot_no, qty: Math.abs(r.diff), transaction_dt: new Date().toISOString().slice(0, 19).replace('T', ' '), ref_type: 'ADJUST', ref_no: 'CYCLE' }); })).then(function () { document.getElementById('ccExecPanel').style.display = 'none'; alert(toAdjust.length + '건 차이 조정 반영되었습니다.'); });
    });
    document.getElementById('ccPurpose').addEventListener('change', load);
    document.getElementById('ccSave').addEventListener('click', function () { var wh = document.getElementById('ccWh').value, dt = document.getElementById('ccDt').value; if (!wh || !dt) { alert('창고와 계획일을 입력하세요.'); return; } window.MES_DB.put('cycle_count_plan', { warehouse_cd: wh, plan_dt: dt, status: 'PLANNED' }).then(load); });
    load();
  }

  function renderItemRoutingView(container) {
    container.innerHTML = '<div class="list-view"><h2>공정 라우팅</h2><p class="text-secondary">품목별 공정 경로 정의 (대체라우팅·병렬공정·Setup/Run 시간 지원)</p>' +
      '<div class="form-field"><label>품목필터</label><select id="irFilterItem"><option value="">전체</option></select> <label>대체라우팅</label><input type="number" id="irAltNo" value="1" min="1" title="1=1차경로" style="width:60px;" /> ' +
      '<label>품목</label><select id="irItem"></select> <label>공정</label><select id="irProcess"></select> <label>순서</label><input type="number" id="irSeq" value="10" style="width:60px;" /> ' +
      '<label>Setup(hr)</label><input type="number" id="irSetup" step="0.1" placeholder="공정기준" style="width:60px;" /> <label>Run(hr/MT)</label><input type="number" id="irRun" step="0.01" placeholder="공정기준" style="width:70px;" /> ' +
      '<label>병렬그룹</label><input type="number" id="irParallel" placeholder="동일시작" style="width:50px;" /> <label>설비제약</label><input type="text" id="irEquipConstraint" placeholder="설비코드" style="width:80px;" /> <label>병렬공정</label><input type="text" id="irParallelProc" placeholder="공정코드" style="width:80px;" /> <button type="button" class="btn-save" id="irSave">등록</button></div>' +
      '<div class="table-wrap"><table class="data-table"><thead><tr><th>품목</th><th>품목명</th><th>공정</th><th>순서</th><th>대체</th><th>Setup(hr)</th><th>Run(hr/MT)</th><th>병렬그룹</th><th>설비제약</th><th>병렬공정</th><th></th></tr></thead><tbody id="irTbody"></tbody></table></div></div>';
    function load() {
      Promise.all([window.MES_DB.getAll('item_routing'), window.MES_DB.getAll('item_master'), window.MES_DB.getAll('process_master')]).then(function (res) {
        var list = res[0] || [], items = res[1] || [], procs = res[2] || [];
        var itemMap = {}; items.forEach(function (i) { itemMap[i.item_cd] = i.item_name_en || ''; });
        var procMap = {}; procs.forEach(function (p) { procMap[p.process_cd] = p.process_name_en || ''; });
        var curFilter = (document.getElementById('irFilterItem') || {}).value || '';
        ['irItem', 'irProcess', 'irFilterItem'].forEach(function (id) {
          var arr = id === 'irFilterItem' ? items : (id === 'irItem' ? items : procs);
          var sel = document.getElementById(id); if (!sel) return;
          sel.innerHTML = id === 'irFilterItem' ? '<option value="">전체</option>' : '<option value="">선택</option>';
          arr.forEach(function (r) { var o = document.createElement('option'); o.value = (r.item_cd || r.process_cd) || ''; o.textContent = (r.item_name_en || r.process_name_en) || o.value; sel.appendChild(o); });
          if (id === 'irFilterItem' && curFilter) sel.value = curFilter;
        });
        var filterItem = curFilter;
        var filtered = filterItem ? list.filter(function (r) { return r.item_cd === filterItem; }) : list;
        filtered.sort(function (a, b) { return (a.item_cd || '').localeCompare(b.item_cd || '') || ((a.alt_routing_no || 1) - (b.alt_routing_no || 1)) || ((a.sequence || 0) - (b.sequence || 0)); });
        var tbody = document.getElementById('irTbody'); if (!tbody) return; tbody.innerHTML = '';
        filtered.forEach(function (r) {
          var tr = document.createElement('tr');
          tr.innerHTML = '<td>' + (r.item_cd || '') + '</td><td>' + (itemMap[r.item_cd] || '') + '</td><td>' + (r.process_cd || '') + ' ' + (procMap[r.process_cd] || '') + '</td><td>' + (r.sequence != null ? r.sequence : '') + '</td><td>' + (r.alt_routing_no || 1) + '</td><td>' + (r.setup_hrs != null ? r.setup_hrs : '-') + '</td><td>' + (r.run_hrs_per_MT != null ? r.run_hrs_per_MT : '-') + '</td><td>' + (r.parallel_group != null ? r.parallel_group : '-') + '</td><td>' + (r.equipment_constraint_cd || '-') + '</td><td>' + (r.parallel_process_cd || '-') + '</td><td><button type="button" class="btn-cancel irDel" data-item="' + (r.item_cd || '') + '" data-proc="' + (r.process_cd || '') + '">삭제</button></td>';
          tbody.appendChild(tr);
        });
        if (filtered.length === 0) tbody.innerHTML = '<tr><td colspan="11">라우팅이 없습니다. 품목·공정을 선택 후 등록하세요.</td></tr>';
        tbody.querySelectorAll('.irDel').forEach(function (btn) {
          btn.addEventListener('click', function () {
            var key = [btn.dataset.item, btn.dataset.proc];
            var doDelete = function () { window.MES_DB.remove('item_routing', key).then(load); };
            if (window.MES_Views && window.MES_Views.showDeleteConfirm) {
              window.MES_Views.showDeleteConfirm({ message: '이 라우팅을 삭제하시겠습니까?', keyDisplay: (btn.dataset.item || '') + ' / ' + (btn.dataset.proc || '') }, doDelete);
            } else { if (confirm('이 라우팅을 삭제하시겠습니까?')) doDelete(); }
          });
        });
      });
    }
    document.getElementById('irFilterItem').addEventListener('change', load);
    document.getElementById('irSave').addEventListener('click', function () {
      var item = document.getElementById('irItem').value, proc = document.getElementById('irProcess').value;
      if (!item || !proc) { alert('품목과 공정을 선택하세요.'); return; }
      var rec = { item_cd: item, process_cd: proc, sequence: parseInt(document.getElementById('irSeq').value, 10) || 0 };
      var alt = parseInt(document.getElementById('irAltNo').value, 10); if (alt >= 1) rec.alt_routing_no = alt;
      var setup = document.getElementById('irSetup').value; if (setup !== '') rec.setup_hrs = parseFloat(setup);
      var run = document.getElementById('irRun').value; if (run !== '') rec.run_hrs_per_MT = parseFloat(run);
      var parallel = document.getElementById('irParallel').value; if (parallel !== '') rec.parallel_group = parseInt(parallel, 10);
      var eqConstraint = document.getElementById('irEquipConstraint').value; if (eqConstraint) rec.equipment_constraint_cd = eqConstraint;
      var parallelProc = document.getElementById('irParallelProc').value; if (parallelProc) rec.parallel_process_cd = parallelProc;
      window.MES_DB.put('item_routing', rec).then(load);
    });
    load();
  }

  function renderProcessWorkflowView(container) {
    container.innerHTML = '<div class="list-view"><h2>공정 흐름도</h2><p class="text-secondary">품목별 또는 공정 전체 흐름 시각화</p>' +
      '<div class="form-field"><label>품목</label><select id="wfItem"><option value="">공정 전체</option></select> <button type="button" class="btn-save" id="wfRefresh">조회</button></div>' +
      '<div id="wfDiagram" class="workflow-diagram" style="padding:16px;min-height:200px;background:var(--bg-panel);border:1px solid var(--border-color);border-radius:8px;overflow:auto;"></div></div>';
    function load() {
      Promise.all([window.MES_DB.getAll('item_routing'), window.MES_DB.getAll('item_master'), window.MES_DB.getAll('process_master')]).then(function (res) {
        var routing = res[0] || [], items = res[1] || [], procs = res[2] || [];
        var sel = document.getElementById('wfItem'); if (sel) { sel.innerHTML = '<option value="">공정 전체</option>'; items.forEach(function (i) { var o = document.createElement('option'); o.value = i.item_cd || ''; o.textContent = (i.item_cd || '') + ' ' + (i.item_name_en || ''); sel.appendChild(o); }); }
        var itemCd = (document.getElementById('wfItem') || {}).value || '';
        var area = document.getElementById('wfDiagram'); if (!area) return;
        var procMap = {}; procs.forEach(function (p) { procMap[p.process_cd] = p; });
        var nodes = [], arrows = [];
        if (itemCd) {
          var routes = routing.filter(function (r) { return r.item_cd === itemCd; }).sort(function (a, b) { return ((a.alt_routing_no || 1) - (b.alt_routing_no || 1)) || ((a.sequence || 0) - (b.sequence || 0)); });
          routes.forEach(function (r, idx) {
            nodes.push({ id: r.process_cd, label: (r.process_cd || '') + ' ' + (procMap[r.process_cd] && procMap[r.process_cd].process_name_en ? procMap[r.process_cd].process_name_en : ''), seq: r.sequence });
            if (idx > 0 && routes[idx - 1].process_cd !== r.process_cd) arrows.push({ from: routes[idx - 1].process_cd, to: r.process_cd });
          });
          if (nodes.length === 0) { area.innerHTML = '<p>해당 품목에 등록된 라우팅이 없습니다.</p>'; return; }
        } else {
          procs.forEach(function (p) { nodes.push({ id: p.process_cd, label: (p.process_cd || '') + ' ' + (p.process_name_en || ''), seq: p.sequence || 0 }); });
          procs.forEach(function (p) { if (p.next_process_cd) arrows.push({ from: p.process_cd, to: p.next_process_cd }); });
        }
        var html = '<div class="workflow-flow" style="display:flex;flex-wrap:wrap;gap:12px;align-items:center;">';
        nodes.sort(function (a, b) { return a.seq - b.seq; });
        nodes.forEach(function (n, i) {
          html += '<div class="workflow-node" style="padding:8px 12px;background:var(--accent);color:white;border-radius:6px;font-size:13px;">' + n.label + '</div>';
          if (i < nodes.length - 1) html += '<span style="color:var(--text-secondary);">→</span>';
        });
        html += '</div><p style="margin-top:12px;font-size:12px;color:var(--text-secondary);">' + (itemCd ? '품목 ' + itemCd + ' 경로 (' + nodes.length + '공정)' : '공정마스터 다음공정 기준 (' + nodes.length + '공정)') + '</p>';
        area.innerHTML = html;
      });
    }
    document.getElementById('wfRefresh').addEventListener('click', load);
    document.getElementById('wfItem').addEventListener('change', load);
    load();
  }

  function renderSopMasterView(container) {
    container.innerHTML = '<div class="list-view"><h2>작업지시서(SOP)</h2><p class="text-secondary">버전 관리·이미지/동영상 경로·확인 시그니처</p>' +
      '<div class="form-field"><label>공정</label><select id="sopProc"></select> <label>품목</label><select id="sopItem"></select> <label>SOP번호</label><input type="text" id="sopNo" /> <label>버전</label><input type="number" id="sopVersion" value="1" min="1" style="width:60px" /> <label>내용/경로</label><input type="text" id="sopContent" placeholder="설명 또는 파일경로" /> <label>첨부(이미지/동영상 URL)</label><input type="text" id="sopAttachment" placeholder="URL" style="width:120px" /> <button type="button" class="btn-save" id="sopSave">등록</button></div>' +
      '<div class="table-wrap"><table class="data-table"><thead><tr><th>공정</th><th>품목</th><th>SOP번호</th><th>버전</th><th>내용/경로</th><th>첨부</th><th>확인자</th><th>확인일시</th><th>확인</th></tr></thead><tbody id="sopTbody"></tbody></table></div></div>';
    function load() {
      Promise.all([window.MES_DB.getAll('sop_master'), window.MES_DB.getAll('process_master'), window.MES_DB.getAll('item_master')]).then(function (res) {
        var list = res[0] || [], procs = res[1] || [], items = res[2] || [];
        ['sopProc', 'sopItem'].forEach(function (id, i) { var arr = [procs, items][i]; var sel = document.getElementById(id); if (sel) { sel.innerHTML = '<option value="">선택</option>'; arr.forEach(function (r) { var o = document.createElement('option'); o.value = (r.process_cd || r.item_cd) || ''; o.textContent = (r.process_name_en || r.item_name_en) || o.value; sel.appendChild(o); }); } });
        var tbody = document.getElementById('sopTbody'); if (!tbody) return; tbody.innerHTML = '';
        list.forEach(function (r) {
          var tr = document.createElement('tr');
          tr.innerHTML = '<td>' + (r.process_cd || '') + '</td><td>' + (r.item_cd || '') + '</td><td>' + (r.sop_no || '') + '</td><td>' + (r.version_no != null ? r.version_no : '1') + '</td><td>' + (r.content_path || r.content || '').substring(0, 30) + '</td><td>' + (r.attachment_url ? 'Y' : '-') + '</td><td>' + (r.signed_by || '-') + '</td><td>' + (r.signed_at || '-') + '</td><td>' + (r.signed_by ? '-' : '<button type="button" class="btn-save sopSign" data-id="' + (r.id || '') + '">확인</button>') + '</td>';
          tbody.appendChild(tr);
        });
        if (list.length === 0) tbody.innerHTML = '<tr><td colspan="9">SOP가 없습니다.</td></tr>';
        tbody.querySelectorAll('.sopSign').forEach(function (btn) {
          btn.addEventListener('click', function () {
            var id = parseInt(btn.dataset.id, 10); if (!id) return;
            var userId = (typeof localStorage !== 'undefined' && localStorage.getItem('mes_user_id')) || 'user';
            var now = new Date().toISOString().slice(0, 19).replace('T', ' ');
            window.MES_DB.get('sop_master', id).then(function (rec) {
              if (!rec) return;
              rec.signed_by = userId; rec.signed_at = now;
              window.MES_DB.put('electronic_signature', { ref_type: 'SOP', ref_id: id, user_id: userId, action: 'CONFIRM', signed_at: now }).then(function () {});
              window.MES_DB.put('sop_master', rec).then(load);
            });
          });
        });
      });
    }
    document.getElementById('sopSave').addEventListener('click', function () {
      var proc = document.getElementById('sopProc').value, item = document.getElementById('sopItem').value, no = document.getElementById('sopNo').value, content = document.getElementById('sopContent').value;
      var ver = parseInt(document.getElementById('sopVersion').value, 10) || 1, att = (document.getElementById('sopAttachment') && document.getElementById('sopAttachment').value) || '';
      if (!no) { alert('SOP번호를 입력하세요.'); return; }
      window.MES_DB.put('sop_master', { process_cd: proc, item_cd: item, sop_no: no, version_no: ver, content_path: content, attachment_url: att || undefined }).then(load);
    });
    load();
  }

  function renderGanttView(container) {
    container.innerHTML = '<div class="list-view"><h2>간트 차트</h2><p class="text-secondary">시작/종료일 입력 후 저장 버튼으로 계획 수정</p><div class="form-field"><label>시작일</label><input type="date" id="ganttFrom" /> <label>종료일</label><input type="date" id="ganttTo" /> <button type="button" class="btn-save" id="ganttBtn">조회</button></div><div id="ganttArea" class="gantt-area" style="overflow-x:auto;margin-top:12px;"></div></div>';
    var today = new Date().toISOString().slice(0, 10);
    document.getElementById('ganttFrom').value = today;
    document.getElementById('ganttTo').value = new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10);
    function load() {
      var from = document.getElementById('ganttFrom').value, to = document.getElementById('ganttTo').value;
      window.MES_DB.getAll('production_order').then(function (list) {
        var orders = (list || []).filter(function (r) { var sd = (r.plan_start_dt || '').toString().substring(0, 10); return (!from || sd >= from) && (!to || sd <= to); }).sort(function (a, b) { return (a.priority || 0) - (b.priority || 0) || (a.plan_start_dt || '').localeCompare(b.plan_start_dt || ''); });
        var area = document.getElementById('ganttArea');
        if (!area) return;
        var base = from ? new Date(from) : new Date();
        var end = to ? new Date(to) : new Date(base.getTime() + 14 * 86400000);
        var totalDays = Math.max(1, Math.ceil((end - base) / 86400000));
        var html = '<table class="data-table"><thead><tr><th>작업지시</th><th>품목</th><th>수량</th><th>시작일</th><th>종료일</th><th></th>';
        for (var d = 0; d < totalDays; d++) { var dd = new Date(base); dd.setDate(dd.getDate() + d); html += '<th>' + dd.toISOString().slice(5, 10) + '</th>'; }
        html += '</tr></thead><tbody>';
        orders.forEach(function (r) {
          var startDt = (r.plan_start_dt || '').toString().substring(0, 10);
          var endDt = (r.plan_end_dt || '').toString().substring(0, 10);
          var sOff = startDt ? Math.max(0, (new Date(startDt) - base) / 86400000) : 0;
          var len = endDt && startDt ? Math.max(1, (new Date(endDt) - new Date(startDt)) / 86400000 + 1) : 1;
          var rowId = 'ganttRow_' + (r.id != null ? r.id : r.order_no || Math.random());
          html += '<tr id="' + rowId + '"><td>' + (r.order_no || '') + '</td><td>' + (r.item_cd || '') + '</td><td>' + (r.plan_qty != null ? r.plan_qty : '') + '</td>';
          html += '<td><input type="date" class="gantt-start" data-id="' + (r.id != null ? r.id : '') + '" data-onum="' + (r.order_no || '') + '" value="' + (startDt || '') + '" style="width:110px;padding:2px 4px;" /></td>';
          html += '<td><input type="date" class="gantt-end" data-id="' + (r.id != null ? r.id : '') + '" data-onum="' + (r.order_no || '') + '" value="' + (endDt || '') + '" style="width:110px;padding:2px 4px;" /></td>';
          html += '<td><button type="button" class="btn-save gantt-save" data-id="' + (r.id != null ? r.id : '') + '" data-onum="' + (r.order_no || '') + '" style="padding:2px 8px;">저장</button></td>';
          for (var d = 0; d < totalDays; d++) { var bar = d >= sOff && d < sOff + len ? '<span style="display:inline-block;width:100%;min-width:20px;height:16px;background:#4caf50;border-radius:2px;"></span>' : ''; html += '<td>' + bar + '</td>'; }
          html += '</tr>';
        });
        html += '</tbody></table>';
        area.innerHTML = html;

        function findOrder(id, onum) {
          var ord = orders.find(function (o) { return (id && o.id === id) || (onum && o.order_no === onum); });
          return ord || orders.find(function (o) { return o.order_no === onum; });
        }
        function saveOrder(ord, newStart, newEnd) {
          if (!ord) return;
          ord.plan_start_dt = (newStart || ord.plan_start_dt || '').toString().substring(0, 10) + ' 00:00:00';
          ord.plan_end_dt = (newEnd || ord.plan_end_dt || '').toString().substring(0, 10) + ' 23:59:59';
          window.MES_DB.put('production_order', ord).then(function () { load(); });
        }
        area.querySelectorAll('.gantt-save').forEach(function (btn) {
          btn.addEventListener('click', function () {
            var id = btn.getAttribute('data-id'), onum = btn.getAttribute('data-onum');
            var tr = btn.closest('tr');
            var startInp = tr && tr.querySelector('.gantt-start'), endInp = tr && tr.querySelector('.gantt-end');
            var newStart = startInp ? startInp.value : '', newEnd = endInp ? endInp.value : '';
            var ord = findOrder(id ? parseInt(id, 10) : null, onum);
            saveOrder(ord, newStart, newEnd);
          });
        });
        area.querySelectorAll('.gantt-start, .gantt-end').forEach(function (inp) {
          inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') inp.closest('tr').querySelector('.gantt-save') && inp.closest('tr').querySelector('.gantt-save').click(); });
        });
      });
    }
    document.getElementById('ganttBtn').addEventListener('click', load);
    load();
  }

  function renderWorkCalendarView(container) {
    container.innerHTML = '<div class="list-view"><h2>캘린더 관리</h2><div class="form-field"><label>일자</label><input type="date" id="wcDt" /> <label>유형</label><select id="wcType"><option value="WORK">가동일</option><option value="HOLIDAY">휴무일</option><option value="SHUTDOWN">가동중지</option></select> <button type="button" class="btn-save" id="wcSave">등록</button></div><div class="table-wrap"><table class="data-table"><thead><tr><th>일자</th><th>유형</th></tr></thead><tbody id="wcTbody"></tbody></table></div></div>';
    function load() { window.MES_DB.getAll('work_calendar').then(function (list) { var tbody = document.getElementById('wcTbody'); if (!tbody) return; tbody.innerHTML = ''; (list || []).sort(function (a, b) { return (a.cal_date || '').localeCompare(b.cal_date || ''); }).slice(-30).reverse().forEach(function (r) { var tr = document.createElement('tr'); tr.innerHTML = '<td>' + (r.cal_date || '') + '</td><td>' + (r.day_type || '') + '</td>'; tbody.appendChild(tr); }); if (!list || list.length === 0) tbody.innerHTML = '<tr><td colspan="2">등록된 일정이 없습니다.</td></tr>'; }); }
    document.getElementById('wcSave').addEventListener('click', function () { var dt = document.getElementById('wcDt').value, type = document.getElementById('wcType').value; if (!dt) { alert('일자를 입력하세요.'); return; } window.MES_DB.put('work_calendar', { cal_date: dt, day_type: type }).then(load); });
    load();
  }

  function renderRecallSimulationView(container) {
    container.innerHTML = '<div class="list-view"><h2>리콜 시뮬레이션</h2><p class="text-secondary">LOT 또는 품목 입력 시 영향 받는 Lot/하위 Lot 범위 분석</p><div class="form-field"><label>LOT/품목</label><input type="text" id="recallInput" placeholder="LOT번호 또는 품목코드" /> <button type="button" class="btn-save" id="recallBtn">분석</button></div><div id="recallResult" style="margin-top:12px;"></div></div>';
    document.getElementById('recallBtn').addEventListener('click', function () {
      var val = (document.getElementById('recallInput') && document.getElementById('recallInput').value) || '';
      var result = document.getElementById('recallResult');
      if (!val.trim()) { result.innerHTML = '<p>LOT 또는 품목을 입력하세요.</p>'; return; }
      result.innerHTML = '분석 중...';
      Promise.all([window.MES_DB.getAll('production_result'), window.MES_DB.getAll('bom_master'), window.MES_DB.getAll('warehouse_transaction'), window.MES_DB.getAll('shipment')]).then(function (res) {
        var pr = res[0] || [], boms = res[1] || [], wts = res[2] || [], sh = res[3] || [];
        var isLot = val.length > 8 || val.indexOf('LOT') >= 0;
        var affectedLots = [], affectedItems = [];
        if (isLot) {
          pr.filter(function (r) { return (r.lot_no || '').indexOf(val) >= 0 || (r.item_cd || '').indexOf(val) >= 0; }).forEach(function (r) { affectedLots.push(r.lot_no); affectedItems.push(r.item_cd); });
          var parents = boms.filter(function (b) { return affectedItems.indexOf(b.child_item_cd) >= 0; }).map(function (b) { return b.parent_item_cd; });
          boms.filter(function (b) { return parents.indexOf(b.parent_item_cd) >= 0; }).forEach(function (b) { affectedItems.push(b.child_item_cd); });
        } else {
          pr.filter(function (r) { return (r.item_cd || '').indexOf(val) >= 0; }).forEach(function (r) { affectedLots.push(r.lot_no); affectedItems.push(r.item_cd); });
        }
        var uLots = affectedLots.filter(function (v, i, a) { return a.indexOf(v) === i && v; });
        var uItems = affectedItems.filter(function (v, i, a) { return a.indexOf(v) === i && v; });
        result.innerHTML = '<h4>영향 범위</h4><p>영향 Lot: ' + uLots.length + '건 — ' + uLots.slice(0, 20).join(', ') + (uLots.length > 20 ? ' ...' : '') + '</p><p>영향 품목: ' + uItems.length + '건 — ' + uItems.slice(0, 15).join(', ') + (uItems.length > 15 ? ' ...' : '') + '</p>';
      });
    });
  }

  function renderKpiTargetView(container) {
    container.innerHTML = '<div class="list-view"><h2>KPI 목표 관리</h2><div class="form-field"><label>기간유형</label><select id="ktType"><option value="MONTH">월</option><option value="WEEK">주</option><option value="DAY">일</option></select> <label>기간키</label><input type="text" id="ktKey" placeholder="예: 2024-01" /> <label>KPI코드</label><input type="text" id="ktCode" placeholder="예: PROD_QTY" /> <label>목표값</label><input type="number" id="ktVal" /> <button type="button" class="btn-save" id="ktSave">등록</button></div><div class="table-wrap"><table class="data-table"><thead><tr><th>기간유형</th><th>기간키</th><th>KPI코드</th><th>목표값</th></tr></thead><tbody id="ktTbody"></tbody></table></div></div>';
    function load() { window.MES_DB.getAll('kpi_target').then(function (list) { var tbody = document.getElementById('ktTbody'); if (!tbody) return; tbody.innerHTML = ''; (list || []).forEach(function (r) { var tr = document.createElement('tr'); tr.innerHTML = '<td>' + (r.period_type || '') + '</td><td>' + (r.period_key || '') + '</td><td>' + (r.kpi_code || '') + '</td><td>' + (r.target_val != null ? r.target_val : '') + '</td>'; tbody.appendChild(tr); }); if (!list || list.length === 0) tbody.innerHTML = '<tr><td colspan="4">목표가 없습니다.</td></tr>'; }); }
    document.getElementById('ktSave').addEventListener('click', function () { var type = document.getElementById('ktType').value, key = document.getElementById('ktKey').value, code = document.getElementById('ktCode').value, val = document.getElementById('ktVal').value; if (!key || !code) { alert('기간키와 KPI코드를 입력하세요.'); return; } window.MES_DB.put('kpi_target', { period_type: type, period_key: key, kpi_code: code, target_val: val ? parseFloat(val) : null }).then(load); });
    load();
  }

  function renderPlanningMrpView(container) {
    container.innerHTML = '';
    var wrap = document.createElement('div');
    wrap.className = 'list-view';
    var h2 = document.createElement('h2');
    h2.textContent = '소요계획(MRP)';
    wrap.appendChild(h2);
    var p = document.createElement('p');
    p.className = 'text-secondary';
    p.textContent = '생산계획(미완료) 품목 기준 BOM 폭발 후 자재 소요량·재고 대비 부족량을 산출합니다.';
    wrap.appendChild(p);
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn-save';
    btn.textContent = '소요 산출';
    wrap.appendChild(btn);
    var tableWrap = document.createElement('div');
    tableWrap.className = 'table-wrap';
    tableWrap.innerHTML = '<table class="data-table"><thead><tr><th>자재(품목)</th><th>소요량</th><th>현재재고</th><th>부족량</th><th>안전재고</th><th>발주제안</th></tr></thead><tbody id="mrpTbody"></tbody></table>';
    wrap.appendChild(tableWrap);
    container.appendChild(wrap);
    btn.addEventListener('click', function () {
      Promise.all([
        window.MES_DB.getAll('production_order'),
        window.MES_DB.getAll('bom_master'),
        window.MES_DB.getAll('warehouse_transaction'),
        window.MES_DB.getAll('item_master')
      ]).then(function (res) {
        var pos = (res[0] || []).filter(function (p) { return p.status !== 'COMPLETED'; });
        var boms = res[1] || [];
        var wts = res[2] || [];
        var items = (res[3] || []).reduce(function (acc, i) { acc[i.item_cd] = i; return acc; }, {});
        var demand = {};
        pos.forEach(function (p) {
          var parent = p.item_cd;
          var qty = Number(p.plan_qty) || 0;
          if (!demand[parent]) demand[parent] = 0;
          demand[parent] += qty;
        });
        var childDemand = {};
        function explode(parentCd, needQty) {
          boms.filter(function (b) { return b.parent_item_cd === parentCd && (b.use_yn === 'Y' || !b.use_yn); }).forEach(function (b) {
            var child = b.child_item_cd;
            var per = Number(b.qty_per) || 1;
            var need = needQty * per;
            if (!childDemand[child]) childDemand[child] = 0;
            childDemand[child] += need;
          });
        }
        Object.keys(demand).forEach(function (pc) { explode(pc, demand[pc]); });
        var stockByItem = {};
        wts.forEach(function (r) {
          var k = r.item_cd || '';
          if (!stockByItem[k]) stockByItem[k] = 0;
          var sign = (r.transaction_type === 'IN' || r.transaction_type === 'INBOUND') ? 1 : -1;
          stockByItem[k] += (Number(r.qty) || 0) * sign;
        });
        var rows = [];
        Object.keys(childDemand).forEach(function (itemCd) {
          var need = childDemand[itemCd];
          var stock = stockByItem[itemCd] || 0;
          var short = Math.max(0, need - stock);
          var safety = (items[itemCd] && items[itemCd].safety_stock != null) ? Number(items[itemCd].safety_stock) : null;
          var suggest = short;
          if (safety != null && stock < safety) suggest = Math.max(short, safety - stock);
          rows.push({ item_cd: itemCd, need: need, stock: stock, short: short, safety: safety, suggest: suggest });
        });
        var tbody = document.getElementById('mrpTbody');
        if (!tbody) return;
        tbody.innerHTML = '';
        rows.forEach(function (r) {
          var tr = document.createElement('tr');
          tr.innerHTML = '<td>' + (r.item_cd || '') + '</td><td>' + r.need + '</td><td>' + r.stock + '</td><td>' + r.short + '</td><td>' + (r.safety != null ? r.safety : '-') + '</td><td>' + r.suggest + '</td>';
          tbody.appendChild(tr);
        });
        if (rows.length === 0) tbody.innerHTML = '<tr><td colspan="6">자재 소요가 없거나 BOM 미등록입니다.</td></tr>';
      });
    });
  }

  function render(container, viewName) {
    switch (viewName) {
      case 'stock': renderStockView(container); break;
      case 'warehouseInOut': renderWarehouseInOutView(container); break;
      case 'putawayStrategy': renderPutawayStrategyView(container); break;
      case 'picking': renderPickingView(container); break;
      case 'lotTrace': renderLotTraceView(container); break;
      case 'oee': renderOeeView(container); break;
      case 'spc': renderSpcView(container); break;
      case 'qualityCoa': renderQualityCoaView(container); break;
      case 'kpi': renderKpiView(container); break;
      case 'traceReport': renderTraceReportView(container); break;
      case 'customReport': renderCustomReportView(container); break;
      case 'urgentSo': renderUrgentSoView(container); break;
      case 'planningSchedule': renderPlanningScheduleView(container); break;
      case 'planningAutomation': renderPlanningAutomationView(container); break;
      case 'planningSimulation': renderPlanningSimulationView(container); break;
      case 'planningLoadAnalysis': renderPlanningLoadAnalysisView(container); break;
      case 'planningMrp': renderPlanningMrpView(container); break;
      case 'dispatchExecution': renderDispatchExecutionView(container); break;
      case 'dispatchHistory': renderDispatchHistoryView(container); break;
      case 'exportDocument': renderExportDocumentView(container); break;
      case 'integrationInterface': renderIntegrationInterfaceView(container); break;
      case 'integrationAutoCollect': renderIntegrationAutoCollectView(container); break;
      case 'integrationScan': renderIntegrationScanView(container); break;
      case 'equipmentRuntime': renderEquipmentRuntimeView(container); break;
      case 'equipmentFailure': renderEquipmentFailureView(container); break;
      case 'equipmentHistory': renderEquipmentHistoryView(container); break;
      case 'pmSchedule': renderPmScheduleView(container); break;
      case 'auditLog': renderAuditLogView(container); break;
      case 'inspectionPlan': renderInspectionPlanView(container); break;
      case 'qualityHold': renderQualityHoldView(container); break;
      case 'calibration': renderCalibrationView(container); break;
      case 'stockAlarm': renderStockAlarmView(container); break;
      case 'cycleCount': renderCycleCountView(container); break;
      case 'itemRouting': renderItemRoutingView(container); break;
      case 'processWorkflow': renderProcessWorkflowView(container); break;
      case 'sopMaster': renderSopMasterView(container); break;
      case 'serialTrace': renderSerialTraceView(container); break;
      case 'container': renderContainerView(container); break;
      case 'gantt': renderGanttView(container); break;
      case 'workCalendar': renderWorkCalendarView(container); break;
      case 'recallSimulation': renderRecallSimulationView(container); break;
      case 'kpiTarget': renderKpiTargetView(container); break;
      default: container.innerHTML = '<p>알 수 없는 뷰: ' + viewName + '</p>';
    }
  }

  return {
    renderStockView: renderStockView,
    renderWarehouseInOutView: renderWarehouseInOutView,
    renderPutawayStrategyView: renderPutawayStrategyView,
    renderPickingView: renderPickingView,
    renderLotTraceView: renderLotTraceView,
    renderOeeView: renderOeeView,
    renderSpcView: renderSpcView,
    renderKpiView: renderKpiView,
    renderTraceReportView: renderTraceReportView,
    renderCustomReportView: renderCustomReportView,
    renderUrgentSoView: renderUrgentSoView,
    renderPlanningScheduleView: renderPlanningScheduleView,
    renderPlanningAutomationView: renderPlanningAutomationView,
    renderPlanningSimulationView: renderPlanningSimulationView,
    renderPlanningMrpView: renderPlanningMrpView,
    renderDispatchExecutionView: renderDispatchExecutionView,
    renderDispatchHistoryView: renderDispatchHistoryView,
    renderExportDocumentView: renderExportDocumentView,
    renderIntegrationInterfaceView: renderIntegrationInterfaceView,
    renderIntegrationAutoCollectView: renderIntegrationAutoCollectView,
    renderIntegrationScanView: renderIntegrationScanView,
    renderEquipmentRuntimeView: renderEquipmentRuntimeView,
    renderEquipmentFailureView: renderEquipmentFailureView,
    renderEquipmentHistoryView: renderEquipmentHistoryView,
    renderPmScheduleView: renderPmScheduleView,
    renderAuditLogView: renderAuditLogView,
    renderInspectionPlanView: renderInspectionPlanView,
    renderQualityHoldView: renderQualityHoldView,
    renderCalibrationView: renderCalibrationView,
    renderStockAlarmView: renderStockAlarmView,
    renderCycleCountView: renderCycleCountView,
    renderItemRoutingView: renderItemRoutingView,
    renderProcessWorkflowView: renderProcessWorkflowView,
    renderSopMasterView: renderSopMasterView,
    renderGanttView: renderGanttView,
    renderWorkCalendarView: renderWorkCalendarView,
    renderRecallSimulationView: renderRecallSimulationView,
    renderKpiTargetView: renderKpiTargetView,
    render: render
  };
})();
