/**
 * MES 리스트/폼 뷰 렌더링 및 CRUD 연동
 */
window.MES_Views = (function () {
  'use strict';

  /** 기준정보 -> 실적 참조 매핑 (삭제 시 참조 여부 확인용) */
  var MASTER_REFERENCES = {
    item_master: [
      { refStore: 'production_order', refField: 'item_cd', refLabel: '생산계획', displayCols: ['order_no', 'item_cd', 'plan_qty', 'status'] },
      { refStore: 'production_result', refField: 'item_cd', refLabel: '생산실적', displayCols: ['order_no', 'lot_no', 'item_cd', 'result_qty', 'result_dt'] },
      { refStore: 'sales_order', refField: 'item_cd', refLabel: '영업오더', displayCols: ['so_no', 'item_cd', 'order_qty', 'customer_cd'] },
      { refStore: 'inspection_result', refField: 'item_cd', refLabel: '검사결과', displayCols: ['lot_no', 'item_cd', 'spec_cd', 'result_val', 'pass_yn'] },
      { refStore: 'defect_record', refField: 'item_cd', refLabel: '불량이력', displayCols: ['lot_no', 'item_cd', 'defect_type', 'defect_qty'] },
      { refStore: 'corrective_action', refField: 'item_cd', refLabel: '시정조치(CAR)', displayCols: ['car_no', 'lot_no', 'item_cd', 'status'] },
      { refStore: 'warehouse_transaction', refField: 'item_cd', refLabel: '입출고', displayCols: ['transaction_no', 'warehouse_cd', 'item_cd', 'qty'] },
      { refStore: 'bom_master', refField: 'parent_item_cd', refLabel: 'BOM(부모품목)', displayCols: ['parent_item_cd', 'child_item_cd', 'qty_per'] },
      { refStore: 'bom_master', refField: 'child_item_cd', refLabel: 'BOM(자식품목)', displayCols: ['parent_item_cd', 'child_item_cd', 'qty_per'] },
      { refStore: 'quality_spec_master', refField: 'item_cd', refLabel: '품질규격', displayCols: ['spec_cd', 'item_cd', 'usl', 'lsl'] }
    ],
    process_master: [
      { refStore: 'production_result', refField: 'process_cd', refLabel: '생산실적', displayCols: ['order_no', 'lot_no', 'process_cd', 'equipment_cd'] },
      { refStore: 'defect_record', refField: 'process_cd', refLabel: '불량이력', displayCols: ['lot_no', 'item_cd', 'process_cd', 'defect_qty'] },
      { refStore: 'equipment_master', refField: 'process_cd', refLabel: '설비마스터', displayCols: ['equipment_cd', 'equipment_name_en', 'process_cd'] },
      { refStore: 'process_spec', refField: 'process_cd', refLabel: '공정스펙', displayCols: ['process_cd', 'spec_cd', 'target_val', 'usl', 'lsl'] }
    ],
    equipment_master: [
      { refStore: 'production_result', refField: 'equipment_cd', refLabel: '생산실적', displayCols: ['order_no', 'lot_no', 'equipment_cd', 'result_dt'] },
      { refStore: 'equipment_maintenance', refField: 'equipment_cd', refLabel: '설비보전', displayCols: ['equipment_cd', 'maintenance_type', 'plan_dt', 'done_dt'] }
    ],
    warehouse_master: [
      { refStore: 'warehouse_transaction', refField: 'warehouse_cd', refLabel: '입출고', displayCols: ['transaction_no', 'warehouse_cd', 'item_cd', 'qty'] },
      { refStore: 'location_master', refField: 'warehouse_cd', refLabel: '로케이션', displayCols: ['warehouse_cd', 'location_cd', 'location_name_en'] }
    ],
    partner_master: [
      { refStore: 'sales_order', refField: 'customer_cd', refLabel: '영업오더', displayCols: ['so_no', 'customer_cd', 'item_cd', 'order_qty'] },
      { refStore: 'shipment', refField: 'customer_cd', refLabel: '출하', displayCols: ['so_no', 'customer_cd', 'item_cd', 'qty'] }
    ],
    quality_spec_master: [
      { refStore: 'inspection_result', refField: 'spec_cd', refLabel: '검사결과', displayCols: ['lot_no', 'item_cd', 'spec_cd', 'result_val'] },
      { refStore: 'process_spec', refField: 'spec_cd', refLabel: '공정스펙', displayCols: ['process_cd', 'spec_cd', 'target_val'] }
    ],
    plant_master: [
      { refStore: 'warehouse_master', refField: 'site_cd', refLabel: '창고', displayCols: ['warehouse_cd', 'warehouse_name_en', 'site_cd'] }
    ],
    work_center_master: [
      { refStore: 'process_master', refField: 'work_center_cd', refLabel: '공정마스터', displayCols: ['process_cd', 'process_name_en', 'work_center_cd'] }
    ],
    location_master: [
      { refStore: 'warehouse_transaction', refFields: ['warehouse_cd', 'location_cd'], refLabel: '입출고', displayCols: ['transaction_no', 'warehouse_cd', 'location_cd', 'item_cd', 'qty'] }
    ],
    vehicle_master: [
      { refStore: 'dispatch_order', refField: 'vehicle_cd', refLabel: '배차계획', displayCols: ['dispatch_no', 'vehicle_cd', 'plan_dt', 'status'] }
    ],
    users: [
      { refStore: 'user_roles', refField: 'user_id', refLabel: '역할할당', displayCols: ['user_id', 'role_id'] },
      { refStore: 'inspection_result', refField: 'inspector_id', refLabel: '검사결과', displayCols: ['lot_no', 'inspector_id', 'spec_cd', 'result_dt'] }
    ],
    roles: [
      { refStore: 'user_roles', refField: 'role_id', refLabel: '사용자역할', displayCols: ['user_id', 'role_id'] },
      { refStore: 'role_permission', refField: 'role_id', refLabel: '메뉴권한', displayCols: ['role_id', 'menu_path'] }
    ]
  };

  /**
   * 삭제 확인 공통 팝업 (쉽게 삭제하지 못하도록 확인)
   * @param {object} options - { title?, message?, detail?, keyDisplay? }
   * @param {function()} onConfirm - 확인 시 실행할 함수
   */
  function showDeleteConfirm(options, onConfirm) {
    options = options || {};
    var title = options.title || '삭제 확인';
    var message = options.message || '정말로 삭제하시겠습니까?';
    var detail = options.detail || '삭제된 데이터는 복구할 수 없습니다.';
    var keyDisplay = options.keyDisplay != null ? String(options.keyDisplay) : '';
    var overlay = document.createElement('div');
    overlay.className = 'lookup-overlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.7);display:flex;align-items:center;justify-content:center;z-index:2000;';
    var panel = document.createElement('div');
    panel.className = 'lookup-panel';
    panel.style.cssText = 'background:var(--bg-panel);border:1px solid var(--border-color);border-radius:8px;min-width:360px;max-width:90vw;padding:20px;';
    var html = '<div style="margin-bottom:16px;"><strong style="font-size:1rem;">' + title + '</strong></div>';
    html += '<p style="margin:0 0 8px 0;">' + message + '</p>';
    html += '<p style="margin:0 0 16px 0;font-size:12px;color:var(--text-secondary);">' + detail + '</p>';
    if (keyDisplay) html += '<p style="margin:0 0 16px 0;font-size:12px;">대상: ' + keyDisplay + '</p>';
    html += '<div style="display:flex;justify-content:flex-end;gap:8px;">';
    html += '<button type="button" class="btn-cancel" id="deleteConfirmCancel">취소</button>';
    html += '<button type="button" class="btn-cancel" id="deleteConfirmOk" style="background:var(--danger, #c62828);color:#fff;">삭제</button></div>';
    panel.innerHTML = html;
    overlay.appendChild(panel);
    document.body.appendChild(overlay);
    function close() { overlay.remove(); }
    overlay.querySelector('#deleteConfirmCancel').addEventListener('click', close);
    overlay.querySelector('#deleteConfirmOk').addEventListener('click', function () {
      close();
      if (typeof onConfirm === 'function') onConfirm();
    });
    overlay.addEventListener('click', function (e) { if (e.target === overlay) close(); });
  }

  /**
   * 기준정보 삭제 시 실적 참조 확인 후 삭제 불가 안내 팝업
   * @param {string} masterLabel - 삭제 시도한 기준정보명
   * @param {string} keyDisplay - 삭제 시도한 키(코드) 표시
   * @param {array} refs - [{ refLabel, rows, displayCols }, ...]
   */
  function showDeleteBlockedModal(masterLabel, keyDisplay, refs) {
    var overlay = document.createElement('div');
    overlay.className = 'lookup-overlay';
    overlay.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.7);display:flex;align-items:center;justify-content:center;z-index:2000;';
    var panel = document.createElement('div');
    panel.className = 'lookup-panel';
    panel.style.cssText = 'background:var(--bg-panel);border:1px solid var(--border-color);border-radius:8px;min-width:420px;max-width:90vw;max-height:85vh;overflow:hidden;display:flex;flex-direction:column;';
    var msg = '해당 기준정보를 사용하는 실적 데이터가 있어 삭제할 수 없습니다.';
    var html = '<div class="lookup-header" style="padding:12px 16px;border-bottom:1px solid var(--border-color);">' +
      '<p style="margin:0 0 8px 0;color:var(--text-primary);font-weight:500;">' + msg + '</p>' +
      '<p style="margin:0;font-size:12px;color:var(--text-secondary);">기준정보: ' + masterLabel + ' (' + (keyDisplay || '') + ')</p></div>' +
      '<div class="lookup-body" style="overflow:auto;flex:1;padding:16px;max-height:400px;">';
    refs.forEach(function (r) {
      if (!r.rows || !r.rows.length) return;
      html += '<div style="margin-bottom:16px;"><div style="font-size:12px;color:var(--accent);margin-bottom:6px;">' + r.refLabel + ' (' + r.rows.length + '건)</div>';
      html += '<div style="overflow-x:auto;"><table class="data-table" style="font-size:12px;"><thead><tr>';
      (r.displayCols || []).forEach(function (c) { html += '<th>' + c + '</th>'; });
      html += '</tr></thead><tbody>';
      r.rows.slice(0, 20).forEach(function (row) {
        html += '<tr>';
        (r.displayCols || []).forEach(function (c) { html += '<td>' + (row[c] != null ? String(row[c]) : '') + '</td>'; });
        html += '</tr>';
      });
      if (r.rows.length > 20) html += '<tr><td colspan="' + (r.displayCols || []).length + '" style="color:var(--text-secondary);">... 외 ' + (r.rows.length - 20) + '건</td></tr>';
      html += '</tbody></table></div></div>';
    });
    html += '</div><div style="padding:12px 16px;border-top:1px solid var(--border-color);text-align:right;">' +
      '<button type="button" class="btn-cancel" id="deleteBlockedClose">확인</button></div>';
    panel.innerHTML = html;
    overlay.appendChild(panel);
    document.body.appendChild(overlay);
    overlay.querySelector('#deleteBlockedClose').addEventListener('click', function () { overlay.remove(); });
    overlay.addEventListener('click', function (e) { if (e.target === overlay) overlay.remove(); });
  }

  /**
   * 기준정보 삭제 전 실적 참조 확인
   * @param {string} store - 마스터 스토어명
   * @param {*} keyValue - 삭제할 키 값 (단일 또는 복합키 배열)
   * @param {object} entityConfig - entity 설정 (keyPath, compoundKey 등)
   * @returns {Promise<{ blocked: boolean, refs?: array }>}
   */
  function checkMasterReferences(store, keyValue, entityConfig) {
    var refConfig = MASTER_REFERENCES[store];
    if (!refConfig) return Promise.resolve({ blocked: false });

    var keyVal = Array.isArray(keyValue) ? keyValue : [keyValue];
    var keyFields = entityConfig.compoundKey && entityConfig.keyPath ? entityConfig.keyPath : [entityConfig.keyPath];

    function matchRow(row, ref) {
      if (ref.refFields) {
        return keyFields.every(function (kf, i) { return (row[kf] != null ? row[kf] : '') === (keyVal[i] != null ? keyVal[i] : ''); });
      }
      var f = ref.refField;
      var v = keyVal[0];
      return (row[f] != null ? row[f] : '') === (v != null ? v : '');
    }

    var promises = refConfig.map(function (ref) {
      return window.MES_DB.getAll(ref.refStore).then(function (rows) {
        var matched = (rows || []).filter(function (r) { return matchRow(r, ref); });
        return matched.length ? { refLabel: ref.refLabel, rows: matched, displayCols: ref.displayCols || [] } : null;
      }).catch(function () { return null; });
    });

    return Promise.all(promises).then(function (results) {
      var refs = results.filter(function (r) { return r && r.rows.length > 0; });
      return refs.length ? { blocked: true, refs: refs } : { blocked: false };
    });
  }

  /**
   * 기준정보 조회 팝업 표시 (조회하여 입력)
   * @param {object} opts - { store, valueKey, labelKey, displayCols?, currentValue, onSelect }
   */
  function showLookupModal(opts) {
    var storeName = opts.store;
    var valueKey = opts.valueKey || 'id';
    var labelKey = opts.labelKey || valueKey;
    var displayCols = opts.displayCols || [valueKey, labelKey];
    var currentValue = opts.currentValue || '';
    var onSelect = opts.onSelect || function () {};

    var overlay = document.createElement('div');
    overlay.className = 'lookup-overlay';
    overlay.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.7);display:flex;align-items:center;justify-content:center;z-index:2000;';
    var panel = document.createElement('div');
    panel.className = 'lookup-panel';
    panel.style.cssText = 'background:var(--bg-panel);border:1px solid var(--border-color);border-radius:8px;min-width:400px;max-width:90vw;max-height:80vh;overflow:hidden;display:flex;flex-direction:column;';
    panel.innerHTML = '<div class="lookup-header" style="padding:12px 16px;border-bottom:1px solid var(--border-color);display:flex;align-items:center;gap:8px;">' +
      '<input type="text" class="lookup-search" placeholder="검색어 입력 후 조회" style="flex:1;padding:8px 12px;background:var(--bg-primary);border:1px solid var(--border-color);border-radius:4px;color:var(--text-primary);">' +
      '<button type="button" class="btn-add lookup-btn-search">조회</button>' +
      '<button type="button" class="btn-cancel lookup-btn-close">닫기</button></div>' +
      '<div class="lookup-body" style="overflow:auto;flex:1;max-height:400px;"><table class="data-table lookup-table"><thead><tr id="lookupThead"></tr></thead><tbody id="lookupTbody"></tbody></table></div>';
    overlay.appendChild(panel);
    document.body.appendChild(overlay);

    var searchInput = panel.querySelector('.lookup-search');
    var tbody = document.getElementById('lookupTbody');
    var thead = document.getElementById('lookupThead');

    function renderRows(rows) {
      tbody.innerHTML = '';
      (rows || []).forEach(function (row) {
        var tr = document.createElement('tr');
        tr.style.cursor = 'pointer';
        var val = row[valueKey] != null ? row[valueKey] : '';
        displayCols.forEach(function (col) {
          var td = document.createElement('td');
          td.textContent = row[col] != null ? row[col] : '';
          tr.appendChild(td);
        });
        tr.dataset.value = val;
        tr.dataset.label = (row[labelKey] != null ? row[labelKey] : val).toString();
        tr.addEventListener('click', function () {
          onSelect(val, tr.dataset.label);
          overlay.remove();
        });
        tbody.appendChild(tr);
      });
    }

    function doSearch() {
      var q = (searchInput.value || '').trim().toLowerCase();
      window.MES_DB.getAll(storeName).then(function (rows) {
        var filtered = rows || [];
        if (q) {
          filtered = filtered.filter(function (r) {
            return displayCols.some(function (col) {
              var v = (r[col] != null ? String(r[col]) : '').toLowerCase();
              return v.indexOf(q) >= 0;
            });
          });
        }
        thead.innerHTML = '';
        displayCols.forEach(function (col) {
          var th = document.createElement('th');
          th.textContent = col;
          thead.appendChild(th);
        });
        renderRows(filtered);
      });
    }

    panel.querySelector('.lookup-btn-search').addEventListener('click', doSearch);
    panel.querySelector('.lookup-btn-close').addEventListener('click', function () { overlay.remove(); });
    overlay.addEventListener('click', function (e) { if (e.target === overlay) overlay.remove(); });
    searchInput.addEventListener('keypress', function (e) { if (e.key === 'Enter') { e.preventDefault(); doSearch(); } });
    doSearch();
    setTimeout(function () { searchInput.focus(); }, 100);
  }

  function getEntityKey(obj, config) {
    if (config.compoundKey && config.keyPath) {
      return config.keyPath.map(function (k) { return obj[k]; });
    }
    if (config.autoKey && obj.id != null) return obj.id;
    return obj[config.keyPath];
  }

  function renderList(container, path, entityConfig, onEdit, onAdd) {
    var store = entityConfig.store;
    var listCols = entityConfig.listCols || [];
    var title = entityConfig.title || store;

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
    btnAdd.addEventListener('click', function () { onAdd(path, entityConfig); });
    head.appendChild(btnAdd);
    if (entityConfig.store === 'code_standard') {
      var btnExport = document.createElement('button');
      btnExport.type = 'button';
      btnExport.className = 'btn-cancel';
      btnExport.textContent = '내보내기 CSV';
      btnExport.addEventListener('click', function () {
        window.MES_DB.getAll('code_standard').then(function (rows) {
          if (!rows.length) { alert('데이터가 없습니다.'); return; }
          var headers = Object.keys(rows[0]);
          var csv = headers.join(',') + '\n' + rows.map(function (r) { return headers.map(function (h) { return (r[h] == null ? '' : String(r[h])).replace(/"/g, '""'); }).join(','); }).join('\n');
          var blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' });
          var a = document.createElement('a');
          a.href = URL.createObjectURL(blob);
          a.download = 'code_standard.csv';
          a.click();
          URL.revokeObjectURL(a.href);
        });
      });
      head.appendChild(btnExport);
    }
    wrap.appendChild(head);

    var tableWrap = document.createElement('div');
    tableWrap.className = 'table-wrap';
    var table = document.createElement('table');
    table.className = 'data-table';
    var thead = document.createElement('thead');
    var trHead = document.createElement('tr');
    trHead.appendChild(document.createElement('th'));
    listCols.forEach(function (col) {
      var th = document.createElement('th');
      th.textContent = entityConfig.fields.find(function (f) { return f.name === col; })?.label || col;
      trHead.appendChild(th);
    });
    thead.appendChild(trHead);
    table.appendChild(thead);
    var tbody = document.createElement('tbody');
    table.appendChild(tbody);
    tableWrap.appendChild(table);
    wrap.appendChild(tableWrap);
    container.appendChild(wrap);

    window.MES_DB.getAll(store).then(function (rows) {
      if (entityConfig.listSort && rows && rows.length) {
        rows = rows.slice().sort(function (a, b) {
          for (var i = 0; i < entityConfig.listSort.length; i++) {
            var k = entityConfig.listSort[i];
            var va = a[k];
            var vb = b[k];
            if (k === 'priority' || (typeof va === 'number' || typeof vb === 'number')) {
              va = va != null ? Number(va) : 999;
              vb = vb != null ? Number(vb) : 999;
              if (va !== vb) return va - vb;
            } else {
              va = va != null ? String(va) : '';
              vb = vb != null ? String(vb) : '';
              var c = va.localeCompare(vb);
              if (c !== 0) return c;
            }
          }
          return 0;
        });
      }
      rows.forEach(function (row) {
        var tr = document.createElement('tr');
        var tdDel = document.createElement('td');
        var btnDel = document.createElement('button');
        btnDel.type = 'button';
        btnDel.className = 'btn-del';
        btnDel.textContent = '삭제';
        btnDel.addEventListener('click', function (e) {
          e.stopPropagation();
          var key = getEntityKey(row, entityConfig);
          var keyDisplay = entityConfig.compoundKey && Array.isArray(key) ? key.join(' / ') : (key != null ? String(key) : '');
          showDeleteConfirm({
            title: '삭제 확인',
            message: '정말로 삭제하시겠습니까?',
            detail: '삭제된 데이터는 복구할 수 없습니다.',
            keyDisplay: keyDisplay
          }, function () {
            checkMasterReferences(store, key, entityConfig).then(function (result) {
              if (result.blocked && result.refs && result.refs.length) {
                var masterLabel = entityConfig.title || store;
                showDeleteBlockedModal(masterLabel, keyDisplay, result.refs);
                return;
              }
              window.MES_DB.remove(store, key).then(function () { renderList(container, path, entityConfig, onEdit, onAdd); });
            });
          });
        });
        tdDel.appendChild(btnDel);
        tr.appendChild(tdDel);
        listCols.forEach(function (col) {
          var td = document.createElement('td');
          var val = row[col];
          td.textContent = val == null ? '' : val;
          tr.appendChild(td);
        });
        tr.addEventListener('click', function (e) {
          if (e.target.closest('button')) return;
          onEdit(path, entityConfig, getEntityKey(row, entityConfig), row);
        });
        tbody.appendChild(tr);
      });
    });
  }

  function renderForm(container, path, entityConfig, keyOrId, currentRow, onSaved) {
    var store = entityConfig.store;
    var title = entityConfig.title || store;
    var isNew = keyOrId == null;

    container.innerHTML = '';
    var wrap = document.createElement('div');
    wrap.className = 'form-view';
    var h2 = document.createElement('h2');
    h2.textContent = isNew ? title + ' - 추가' : title + ' - 수정';
    wrap.appendChild(h2);
    var form = document.createElement('form');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var obj = {};
      entityConfig.fields.forEach(function (f) {
        var el = form.querySelector('[name="' + f.name + '"]');
        if (!el) return;
        var v = el.value;
        if (f.type === 'number') v = v === '' ? null : Number(v);
        obj[f.name] = v;
      });
      if (entityConfig.autoKey && !isNew && currentRow && currentRow.id != null) obj.id = currentRow.id;
      window.MES_DB.put(store, obj).then(function () {
        if (window.MES_FormState) window.MES_FormState.clear();
        if (onSaved) onSaved(path, entityConfig);
      });
    });
    var selectsWithCode = [];
    var selectsWithStore = [];
    entityConfig.fields.forEach(function (f) {
      var div = document.createElement('div');
      div.className = 'form-field';
      var label = document.createElement('label');
      label.textContent = f.label + (f.required ? ' *' : '');
      label.setAttribute('for', 'f_' + f.name);
      div.appendChild(label);
      if (f.optionsFromStore) {
        var cfg = f.optionsFromStore;
        var storeName = cfg.store;
        var valueKey = cfg.valueKey || 'id';
        var labelKey = cfg.labelKey || valueKey;
        var displayCols = cfg.displayCols || [valueKey, labelKey];
        var wrap = document.createElement('div');
        wrap.className = 'lookup-field';
        wrap.style.display = 'flex';
        wrap.style.gap = '8px';
        wrap.style.alignItems = 'center';
        var hiddenInput = document.createElement('input');
        hiddenInput.name = f.name;
        hiddenInput.type = 'hidden';
        var displayInput = document.createElement('input');
        displayInput.id = 'f_' + f.name;
        displayInput.type = 'text';
        displayInput.readOnly = true;
        displayInput.placeholder = '조회 버튼을 눌러 선택';
        displayInput.style.flex = '1';
        var btnLookup = document.createElement('button');
        btnLookup.type = 'button';
        btnLookup.className = 'btn-add';
        btnLookup.textContent = '조회';
        btnLookup.style.flexShrink = '0';
        if (f.required && isNew) hiddenInput.required = true;
        var currentVal = !isNew && currentRow && currentRow[f.name] != null ? currentRow[f.name] : (f.default || '');
        wrap.appendChild(displayInput);
        wrap.appendChild(btnLookup);
        wrap.appendChild(hiddenInput);
        div.appendChild(wrap);
        selectsWithStore.push({
          hiddenInput: hiddenInput, displayInput: displayInput, btnLookup: btnLookup, field: f,
          store: storeName, valueKey: valueKey, labelKey: labelKey, displayCols: displayCols,
          currentVal: currentVal
        });
      } else if (f.optionsFromCode) {
        var select = document.createElement('select');
        select.id = 'f_' + f.name;
        select.name = f.name;
        select.dataset.codeGroup = f.optionsFromCode;
        select.dataset.default = f.default || '';
        if (f.required && isNew) select.required = true;
        var optEmpty = document.createElement('option');
        optEmpty.value = '';
        optEmpty.textContent = '- 선택 -';
        select.appendChild(optEmpty);
        div.appendChild(select);
        selectsWithCode.push({ select: select, field: f });
      } else {
        var input = document.createElement('input');
        input.id = 'f_' + f.name;
        input.name = f.name;
        input.type = f.type === 'number' ? 'number' : (f.type === 'password' ? 'password' : 'text');
        if (f.default != null && f.type !== 'password') input.placeholder = f.default;
        if (!isNew && currentRow && currentRow[f.name] != null) input.value = currentRow[f.name];
        else if (isNew && f.default != null) input.value = f.default;
        if (f.required && isNew) input.required = true;
        div.appendChild(input);
      }
      form.appendChild(div);
    });
    var actions = document.createElement('div');
    actions.className = 'form-actions';
    var btnSave = document.createElement('button');
    btnSave.type = 'submit';
    btnSave.className = 'btn-save';
    btnSave.textContent = '저장';
    actions.appendChild(btnSave);
    var btnCancel = document.createElement('button');
    btnCancel.type = 'button';
    btnCancel.className = 'btn-cancel';
    btnCancel.textContent = '취소';
    btnCancel.addEventListener('click', function () {
      if (window.MES_FormState) window.MES_FormState.clear();
      if (onSaved) onSaved(path, entityConfig);
    });
    actions.appendChild(btnCancel);
    form.appendChild(actions);
    wrap.appendChild(form);
    container.appendChild(wrap);
    if (window.MES_FormState) window.MES_FormState.setForm(form);

    if (selectsWithCode.length) {
      window.MES_DB.getAll('common_code').then(function (codes) {
        selectsWithCode.forEach(function (item) {
          var select = item.select;
          var f = item.field;
          var group = select.dataset.codeGroup;
          (codes || []).filter(function (c) { return c.code_group === group && (c.use_yn === 'Y' || c.use_yn == null); })
            .sort(function (a, b) { return (a.sort_order || 0) - (b.sort_order || 0); })
            .forEach(function (opt) {
              var o = document.createElement('option');
              o.value = opt.code;
              o.textContent = opt.name_ko || opt.name_en || opt.code;
              select.appendChild(o);
            });
          var val = (!isNew && currentRow && currentRow[f.name] != null) ? currentRow[f.name] : (f.default || select.dataset.default || '');
          if (val) select.value = val;
        });
      });
    }
    if (selectsWithStore.length) {
      selectsWithStore.forEach(function (item) {
        var hiddenInput = item.hiddenInput;
        var displayInput = item.displayInput;
        var btnLookup = item.btnLookup;
        var f = item.field;
        var storeName = item.store;
        var valueKey = item.valueKey;
        var labelKey = item.labelKey;
        var displayCols = item.displayCols || [valueKey, labelKey];
        var currentVal = item.currentVal;
        if (currentVal) {
          hiddenInput.value = currentVal;
          window.MES_DB.getAll(storeName).then(function (rows) {
            var row = (rows || []).find(function (r) { return (r[valueKey] != null ? r[valueKey] : '') === currentVal; });
            displayInput.value = row ? (row[labelKey] != null ? row[labelKey] : currentVal) : currentVal;
          });
        }
        btnLookup.addEventListener('click', function () {
          showLookupModal({
            store: storeName,
            valueKey: valueKey,
            labelKey: labelKey,
            displayCols: displayCols,
            currentValue: hiddenInput.value,
            onSelect: function (val, label) {
              hiddenInput.value = val;
              displayInput.value = label;
            }
          });
        });
      });
    }
  }

  return {
    renderList: renderList,
    renderForm: renderForm,
    getEntityKey: getEntityKey,
    showDeleteConfirm: showDeleteConfirm
  };
})();
