/**
 * 시스템관리 전용 뷰: 사용자(역할할당), 역할(메뉴권한), 트랜잭션 로그, 일괄 업로드
 */
window.MES_SystemViews = (function () {
  'use strict';

  function collectMenuPaths(menus, out) {
    if (!menus) return;
    menus.forEach(function (m) {
      if (m.path) out.push(m.path);
      if (m.children && m.children.length) collectMenuPaths(m.children, out);
    });
  }

  function renderUserForm(container, path, entityConfig, keyOrId, currentRow, onSaved) {
    var isNew = keyOrId == null;
    container.innerHTML = '';
    var wrap = document.createElement('div');
    wrap.className = 'form-view';
    var h2 = document.createElement('h2');
    h2.textContent = (isNew ? '사용자 추가' : '사용자 수정');
    wrap.appendChild(h2);
    var form = document.createElement('form');
    var fields = entityConfig.fields.filter(function (f) { return f.name !== 'password' || !isNew; });
    if (!isNew && currentRow) fields = entityConfig.fields;
    fields.forEach(function (f) {
      var div = document.createElement('div');
      div.className = 'form-field';
      var label = document.createElement('label');
      label.textContent = f.label + (f.required ? ' *' : '');
      div.appendChild(label);
      var input = document.createElement('input');
      input.name = f.name;
      input.type = f.name === 'password' ? 'password' : 'text';
      input.value = (currentRow && currentRow[f.name] != null) ? currentRow[f.name] : (f.default || '');
      if (f.required && isNew && f.name === 'user_id') input.required = true;
      div.appendChild(input);
      form.appendChild(div);
    });
    var roleSection = document.createElement('div');
    roleSection.className = 'form-field';
    roleSection.innerHTML = '<label>역할 할당</label><div id="userRoleCheckboxes"></div>';
    form.appendChild(roleSection);

    if (!isNew && currentRow) {
      var fingerprintSection = document.createElement('div');
      fingerprintSection.className = 'form-field';
      fingerprintSection.innerHTML = '<label>지문 인식</label><div class="fingerprint-buttons" id="userFingerprintButtons"></div>';
      form.appendChild(fingerprintSection);
      var fpBtns = document.getElementById('userFingerprintButtons');
      var userId = currentRow.user_id;
      var displayName = (currentRow.name || userId) + '';
      var btnRegister = document.createElement('button');
      btnRegister.type = 'button';
      btnRegister.className = 'btn-add';
      btnRegister.textContent = '지문 등록';
      var btnTest = document.createElement('button');
      btnTest.type = 'button';
      btnTest.className = 'btn-cancel';
      btnTest.textContent = '지문 인식 테스트';
      btnTest.style.marginLeft = '8px';
      fpBtns.appendChild(btnRegister);
      fpBtns.appendChild(btnTest);
      btnRegister.addEventListener('click', function () {
        if (!window.MES_WebAuthn || !window.MES_WebAuthn.isSupported()) {
          alert('이 브라우저는 지문 인식을 지원하지 않습니다.');
          return;
        }
        btnRegister.disabled = true;
        btnRegister.textContent = '등록 중...';
        window.MES_WebAuthn.registerCredential(userId, displayName).then(function (r) {
          btnRegister.disabled = false;
          btnRegister.textContent = '지문 등록';
          alert(r.success ? '지문이 등록되었습니다.' : (r.message || '등록에 실패했습니다.'));
        });
      });
      btnTest.addEventListener('click', function () {
        if (!window.MES_WebAuthn || !window.MES_WebAuthn.isSupported()) {
          alert('이 브라우저는 지문 인식을 지원하지 않습니다.');
          return;
        }
        btnTest.disabled = true;
        btnTest.textContent = '인식 중...';
        window.MES_WebAuthn.authenticateCredential(userId).then(function (r) {
          btnTest.disabled = false;
          btnTest.textContent = '지문 인식 테스트';
          alert(r.success ? '지문 인식에 성공했습니다.' : (r.message || '인식에 실패했습니다.'));
        });
      });
    }

    var actions = document.createElement('div');
    actions.className = 'form-actions';
    var btnSave = document.createElement('button');
    btnSave.type = 'submit';
    btnSave.className = 'btn-save';
    btnSave.textContent = '저장';
    var btnCancel = document.createElement('button');
    btnCancel.type = 'button';
    btnCancel.className = 'btn-cancel';
    btnCancel.textContent = '취소';
    btnCancel.addEventListener('click', function () {
      if (window.MES_FormState) window.MES_FormState.clear();
      onSaved();
    });
    actions.appendChild(btnSave);
    actions.appendChild(btnCancel);
    form.appendChild(actions);
    wrap.appendChild(form);
    container.appendChild(wrap);
    if (window.MES_FormState) window.MES_FormState.setForm(form);

    window.MES_DB.getAll('roles').then(function (roles) {
      window.MES_DB.getAll('user_roles').then(function (userRoles) {
        var assigned = (currentRow && keyOrId) ? userRoles.filter(function (ur) { return ur.user_id === keyOrId; }).map(function (ur) { return ur.role_id; }) : [];
        var cb = document.getElementById('userRoleCheckboxes');
        cb.innerHTML = '';
        roles.forEach(function (r) {
          var label = document.createElement('label');
          label.style.display = 'block';
          var input = document.createElement('input');
          input.type = 'checkbox';
          input.name = 'role_' + r.role_id;
          input.value = r.role_id;
          if (assigned.indexOf(r.role_id) >= 0) input.checked = true;
          label.appendChild(input);
          label.appendChild(document.createTextNode(' ' + r.role_name + ' (' + r.role_id + ')'));
          cb.appendChild(label);
        });
      });
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var obj = {};
      entityConfig.fields.forEach(function (f) {
        var el = form.querySelector('[name="' + f.name + '"]');
        if (!el) return;
        if (f.name === 'password' && el.value === '') return;
        obj[f.name] = el.value;
      });
      var roleIds = [];
      form.querySelectorAll('input[name^="role_"]:checked').forEach(function (c) { roleIds.push(c.value); });
      window.MES_DB.put('users', obj).then(function () {
        return window.MES_DB.getAll('user_roles').then(function (all) {
          var toDel = all.filter(function (ur) { return ur.user_id === obj.user_id; });
          return toDel.reduce(function (p, ur) {
            return p.then(function () { return window.MES_DB.remove('user_roles', ur.id); });
          }, Promise.resolve());
        });
      }).then(function () {
        return roleIds.reduce(function (p, roleId) {
          return p.then(function () { return window.MES_DB.put('user_roles', { user_id: obj.user_id, role_id: roleId }); });
        }, Promise.resolve());
      }).then(onSaved);
    });
  }

  function renderRoleForm(container, path, entityConfig, keyOrId, currentRow, onSaved) {
    var isNew = keyOrId == null;
    var menuData = window.menuData || { menus: [] };
    var paths = [];
    collectMenuPaths(menuData.menus, paths);

    container.innerHTML = '';
    var wrap = document.createElement('div');
    wrap.className = 'form-view';
    var h2 = document.createElement('h2');
    h2.textContent = (isNew ? '역할 추가' : '역할 수정') + (currentRow ? ' - ' + currentRow.role_id : '');
    wrap.appendChild(h2);
    var form = document.createElement('form');
    entityConfig.fields.forEach(function (f) {
      var div = document.createElement('div');
      div.className = 'form-field';
      var label = document.createElement('label');
      label.textContent = f.label + (f.required ? ' *' : '');
      div.appendChild(label);
      var input = document.createElement('input');
      input.name = f.name;
      input.type = 'text';
      input.value = (currentRow && currentRow[f.name] != null) ? currentRow[f.name] : (f.default || '');
      if (f.required && isNew) input.required = true;
      div.appendChild(input);
      form.appendChild(div);
    });
    var permSection = document.createElement('div');
    permSection.className = 'form-field';
    permSection.innerHTML = '<label>메뉴 권한</label><div class="table-wrap"><table class="data-table"><thead><tr><th>메뉴 경로</th><th>조회</th><th>등록</th><th>수정</th><th>삭제</th></tr></thead><tbody id="rolePermBody"></tbody></table></div>';
    if (isNew) {
      var codeRoleSection = document.createElement('div');
      codeRoleSection.className = 'form-field';
      codeRoleSection.innerHTML = '<label>역할 코드에서 선택 (코드로 관리)</label><select id="roleCodeSelect"><option value="">-- 코드 선택 --</option></select> <span class="text-secondary" style="font-size:12px;">선택 시 역할코드·역할명이 자동 입력됩니다.</span>';
      form.insertBefore(codeRoleSection, permSection);
      window.MES_DB.getAll('code_standard').then(function (list) {
        var roleCodes = (list || []).filter(function (c) { return c.code_group === 'ROLE' && (c.use_yn === 'Y' || c.use_yn === '1'); });
        roleCodes.sort(function (a, b) { return (a.sort_order || 0) - (b.sort_order || 0); });
        var sel = document.getElementById('roleCodeSelect');
        if (!sel) return;
        roleCodes.forEach(function (c) {
          var opt = document.createElement('option');
          opt.value = c.code;
          opt.textContent = (c.name_ko || c.name_en || c.code) + ' (' + c.code + ')';
          sel.appendChild(opt);
        });
        sel.addEventListener('change', function () {
          var code = sel.value;
          if (!code) return;
          var rec = roleCodes.find(function (r) { return r.code === code; });
          if (rec) {
            var fid = form.querySelector('[name="role_id"]');
            var fname = form.querySelector('[name="role_name"]');
            var fdesc = form.querySelector('[name="description"]');
            if (fid) fid.value = rec.code;
            if (fname) fname.value = rec.name_ko || rec.name_en || '';
            if (fdesc && rec.remark) fdesc.value = rec.remark;
          }
        });
      });
    }
    form.appendChild(permSection);
    var actions = document.createElement('div');
    actions.className = 'form-actions';
    actions.innerHTML = '<button type="submit" class="btn-save">저장</button><button type="button" class="btn-cancel">취소</button>';
    actions.querySelector('.btn-cancel').addEventListener('click', function () {
      if (window.MES_FormState) window.MES_FormState.clear();
      onSaved();
    });
    form.appendChild(actions);
    wrap.appendChild(form);
    container.appendChild(wrap);
    if (window.MES_FormState) window.MES_FormState.setForm(form);

    var tbody = document.getElementById('rolePermBody');
    function fillPermRows(permsByPath) {
      permsByPath = permsByPath || {};
      paths.forEach(function (p) {
        var tr = document.createElement('tr');
        var perm = permsByPath[p] || {};
        tr.innerHTML = '<td>' + p + '</td>' +
          '<td><input type="checkbox" name="v_' + p.replace(/\//g, '_') + '" ' + (perm.can_view ? 'checked' : '') + '></td>' +
          '<td><input type="checkbox" name="a_' + p.replace(/\//g, '_') + '" ' + (perm.can_add ? 'checked' : '') + '></td>' +
          '<td><input type="checkbox" name="e_' + p.replace(/\//g, '_') + '" ' + (perm.can_edit ? 'checked' : '') + '></td>' +
          '<td><input type="checkbox" name="d_' + p.replace(/\//g, '_') + '" ' + (perm.can_delete ? 'checked' : '') + '></td>';
        tbody.appendChild(tr);
      });
    }
    if (keyOrId) {
      window.MES_DB.getAll('role_permission').then(function (list) {
        var forRole = list.filter(function (p) { return p.role_id === keyOrId; });
        var permsByPath = {};
        forRole.forEach(function (p) { permsByPath[p.menu_path] = p; });
        fillPermRows(permsByPath);
      });
    } else {
      fillPermRows({});
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var obj = {};
      entityConfig.fields.forEach(function (f) {
        var el = form.querySelector('[name="' + f.name + '"]');
        if (el) obj[f.name] = el.value;
      });
      window.MES_DB.put('roles', obj).then(function () {
        return window.MES_DB.getAll('role_permission').then(function (all) {
          var toDel = all.filter(function (p) { return p.role_id === obj.role_id; });
          return toDel.reduce(function (p, r) { return p.then(function () { return window.MES_DB.remove('role_permission', r.id); }); }, Promise.resolve());
        });
      }).then(function () {
        var chain = Promise.resolve();
        paths.forEach(function (p) {
          var pre = p.replace(/\//g, '_');
          var rec = {
            role_id: obj.role_id,
            menu_path: p,
            can_view: form.querySelector('[name="v_' + pre + '"]').checked,
            can_add: form.querySelector('[name="a_' + pre + '"]').checked,
            can_edit: form.querySelector('[name="e_' + pre + '"]').checked,
            can_delete: form.querySelector('[name="d_' + pre + '"]').checked
          };
          if (rec.can_view || rec.can_add || rec.can_edit || rec.can_delete) {
            chain = chain.then(function () { return window.MES_DB.put('role_permission', rec); });
          }
        });
        return chain;
      }).then(onSaved);
    });
  }

  function renderTxnLogView(container) {
    container.innerHTML = '<h2>사용자 트랜잭션 로그</h2><div class="path">/system/txn-log</div>' +
      '<div class="list-view-header"><div></div><div><label>유형</label><select id="txnLogType"><option value="">전체</option><option value="LOGIN">로그인</option><option value="SCREEN">화면</option><option value="TXN">트랜잭션</option></select> <label>사용자</label><input type="text" id="txnLogUser" placeholder="user_id"> <button type="button" class="btn-add" id="txnLogSearch">조회</button></div></div>' +
      '<div class="table-wrap"><table class="data-table"><thead><tr><th>일시</th><th>유형</th><th>사용자</th><th>메뉴/경로</th><th>액션</th><th>상세</th></tr></thead><tbody id="txnLogBody"></tbody></table></div>';
    function load() {
      var type = document.getElementById('txnLogType').value;
      var user = document.getElementById('txnLogUser').value.trim();
      window.MES_DB.getAll('transaction_log').then(function (rows) {
        if (type) rows = rows.filter(function (r) { return r.log_type === type; });
        if (user) rows = rows.filter(function (r) { return (r.user_id || '').indexOf(user) >= 0; });
        rows.sort(function (a, b) { return (b.dt || '').localeCompare(a.dt || ''); });
        var tbody = document.getElementById('txnLogBody');
        tbody.innerHTML = '';
        rows.forEach(function (r) {
          var tr = document.createElement('tr');
          tr.innerHTML = '<td>' + (r.dt || '') + '</td><td>' + (r.log_type || '') + '</td><td>' + (r.user_id || '') + '</td><td>' + (r.menu_path || '') + '</td><td>' + (r.action || '') + '</td><td>' + (r.detail || '') + '</td>';
          tbody.appendChild(tr);
        });
      });
    }
    document.getElementById('txnLogSearch').addEventListener('click', load);
    load();
  }

  function renderDataUploadView(container) {
    var fileNameToStore = { 'common_code.csv': 'common_code', 'code_standard.csv': 'code_standard', 'plant_master.csv': 'plant_master', 'work_center_master.csv': 'work_center_master', 'item_master.csv': 'item_master', 'item_routing.csv': 'item_routing', 'process_master.csv': 'process_master', 'equipment_master.csv': 'equipment_master', 'warehouse_master.csv': 'warehouse_master', 'location_master.csv': 'location_master', 'partner_master.csv': 'partner_master', 'quality_spec_master.csv': 'quality_spec_master', 'bom_master.csv': 'bom_master', 'vehicle_master.csv': 'vehicle_master', 'users.csv': 'users', 'roles.csv': 'roles', 'user_roles.csv': 'user_roles', 'sales_order.csv': 'sales_order', 'production_order.csv': 'production_order', 'production_result.csv': 'production_result', 'inspection_result.csv': 'inspection_result', 'warehouse_transaction.csv': 'warehouse_transaction', 'defect_record.csv': 'defect_record', 'corrective_action.csv': 'corrective_action', 'equipment_maintenance.csv': 'equipment_maintenance', 'process_spec.csv': 'process_spec', 'dispatch_order.csv': 'dispatch_order', 'shipment.csv': 'shipment' };
    var storeToFileName = {};
    Object.keys(fileNameToStore).forEach(function (fn) { storeToFileName[fileNameToStore[fn]] = fn; });
    var allStores = Object.keys(storeToFileName).sort();
    function csvEscape(v) {
      if (v == null || v === '') return '';
      var s = String(v);
      if (s.indexOf(',') >= 0 || s.indexOf('"') >= 0 || s.indexOf('\n') >= 0) return '"' + s.replace(/"/g, '""') + '"';
      return s;
    }
    function rowsToCSV(rows) {
      if (!rows.length) return '';
      var headers = Object.keys(rows[0]);
      var lines = [headers.join(',')];
      rows.forEach(function (r) { lines.push(headers.map(function (h) { return csvEscape(r[h]); }).join(',')); });
      return '\uFEFF' + lines.join('\r\n');
    }
    function downloadStore(store) {
      var fn = storeToFileName[store] || store + '.csv';
      window.MES_DB.getAll(store).then(function (rows) {
        if (!rows || !rows.length) { alert(store + '에 데이터가 없습니다.'); return; }
        var csv = rowsToCSV(rows);
        var blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
        var a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = fn;
        a.click();
        URL.revokeObjectURL(a.href);
      }).catch(function (e) { alert('다운로드 오류: ' + (e.message || e)); });
    }
    function downloadAll() {
      var stores = ['common_code', 'code_standard', 'plant_master', 'work_center_master', 'item_master', 'process_master', 'item_routing', 'equipment_master', 'warehouse_master', 'location_master', 'partner_master', 'quality_spec_master', 'bom_master', 'vehicle_master', 'users', 'roles', 'user_roles', 'sales_order', 'production_order', 'production_result', 'inspection_result', 'warehouse_transaction', 'defect_record', 'corrective_action', 'equipment_maintenance', 'process_spec', 'dispatch_order', 'shipment'];
      stores.forEach(function (s) { downloadStore(s); });
    }
    container.innerHTML = '<h2>파일 데이터 일괄 업로드/다운로드</h2><div class="path">/system/data-upload</div>' +
      '<p class="upload-desc">영문 파일명(common_code.csv, item_master.csv 등)을 사용하여 기준정보 및 트랜잭션을 엑셀(CSV)로 업로드·다운로드 합니다.</p>' +
      '<div class="form-field"><label>대상 스토어</label><select id="uploadStore">' + allStores.map(function (s) { return '<option value="' + s + '">' + s + ' (' + storeToFileName[s] + ')</option>'; }).join('') + '</select> <button type="button" class="btn-add" id="downloadStoreBtn">선택 다운로드</button> <button type="button" class="btn-add" id="downloadAllBtn">전체 다운로드</button></div>' +
      '<div class="form-field"><label>파일 (CSV 또는 JSON)</label><input type="file" id="uploadFile" accept=".csv,.json"></div>' +
      '<div class="form-actions"><button type="button" class="btn-save" id="uploadApply">업로드 적용</button></div>' +
      '<div id="uploadResult" class="upload-result"></div>';
    document.getElementById('downloadStoreBtn').addEventListener('click', function () {
      var store = document.getElementById('uploadStore').value;
      downloadStore(store);
    });
    document.getElementById('downloadAllBtn').addEventListener('click', downloadAll);
    document.getElementById('uploadApply').addEventListener('click', function () {
      var storeSelect = document.getElementById('uploadStore');
      var fileInput = document.getElementById('uploadFile');
      var resultEl = document.getElementById('uploadResult');
      if (!fileInput.files.length) {
        resultEl.textContent = '파일을 선택하세요.';
        return;
      }
      var file = fileInput.files[0];
      var store = fileNameToStore[file.name] || storeSelect.value;
      var reader = new FileReader();
      reader.onload = function () {
        var text = reader.result;
        var rows = [];
        try {
          if (file.name.toLowerCase().endsWith('.json')) {
            var j = JSON.parse(text);
            rows = Array.isArray(j) ? j : (j[store] || []);
          } else {
            var lines = text.split(/\r?\n/).filter(function (l) { return l.trim(); });
            if (lines.length < 2) { resultEl.textContent = 'CSV에 헤더와 데이터가 필요합니다.'; return; }
            var rawHeaders = lines[0];
            var headers = [];
            var i = 0;
            while (i < rawHeaders.length) {
              if (rawHeaders[i] === '"') {
                var end = rawHeaders.indexOf('""', i + 1);
                if (end < 0) { end = rawHeaders.indexOf('"', i + 1); }
                if (end >= 0) { headers.push(rawHeaders.substring(i + 1, end).replace(/""/g, '"')); i = end + 1; continue; }
              }
              var comma = rawHeaders.indexOf(',', i);
              if (comma < 0) { headers.push(rawHeaders.substring(i).trim()); break; }
              headers.push(rawHeaders.substring(i, comma).trim());
              i = comma + 1;
            }
            if (headers.length === 0) headers = rawHeaders.split(',').map(function (h) { return h.trim(); });
            for (var r = 1; r < lines.length; r++) {
              var vals = lines[r].split(',');
              var row = {};
              headers.forEach(function (h, idx) { row[h] = vals[idx] != null ? vals[idx].replace(/^"|"$/g, '').replace(/""/g, '"') : ''; });
              rows.push(row);
            }
          }
        } catch (e) {
          resultEl.textContent = '파일 파싱 오류: ' + e.message;
          return;
        }
        var ok = 0, err = 0;
        rows.reduce(function (p, row) {
          return p.then(function () {
            return window.MES_DB.put(store, row).then(function () { ok++; }, function () { err++; });
          });
        }, Promise.resolve()).then(function () {
          resultEl.textContent = store + ' 적용 완료: 성공 ' + ok + '건' + (err ? ', 실패 ' + err + '건' : '');
        });
      };
      reader.readAsText(file, 'UTF-8');
    });
  }

  /**
   * 사용자 권한 부여 화면: 사용자 목록 + 역할 표시, 역할 편집 시 사용자 폼으로 이동
   * @param {HTMLElement} container
   * @param {function(string)} onEditUser - (userId) => 사용자 편집 폼 열기
   */
  function renderUserRoleAssignment(container, onEditUser) {
    container.innerHTML = '<h2>사용자 권한 부여</h2><div class="path">/system/user-role</div>' +
      '<p class="upload-desc">사용자별로 부여된 역할(권한)을 조회하고, 역할 편집을 눌러 해당 사용자의 역할을 수정할 수 있습니다.</p>' +
      '<div class="table-wrap"><table class="data-table"><thead><tr><th>사용자 ID</th><th>이름</th><th>부서</th><th>직책</th><th>부여된 역할</th><th>역할 편집</th></tr></thead><tbody id="userRoleBody"></tbody></table></div>';
    var tbody = document.getElementById('userRoleBody');
    function load() {
      Promise.all([window.MES_DB.getAll('users'), window.MES_DB.getAll('user_roles'), window.MES_DB.getAll('roles')]).then(function (arr) {
        var users = arr[0] || [];
        var userRoles = arr[1] || [];
        var roles = arr[2] || [];
        var roleMap = {};
        roles.forEach(function (r) { roleMap[r.role_id] = r.role_name || r.role_id; });
        tbody.innerHTML = '';
        users.forEach(function (u) {
          var assigned = userRoles.filter(function (ur) { return ur.user_id === u.user_id; }).map(function (ur) { return roleMap[ur.role_id] || ur.role_id; });
          var tr = document.createElement('tr');
          var btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'btn-save';
          btn.textContent = '역할 편집';
          btn.addEventListener('click', function () { if (onEditUser) onEditUser(u.user_id); });
          tr.innerHTML = '<td>' + (u.user_id || '') + '</td><td>' + (u.name || '') + '</td><td>' + (u.dept || '') + '</td><td>' + (u.title || '') + '</td><td>' + (assigned.join(', ') || '-') + '</td><td></td>';
          tr.lastElementChild.appendChild(btn);
          tbody.appendChild(tr);
        });
      });
    }
    load();
  }

  /** E2E 테스트 데이터: 스토어별 식별 필드, 키 필드, 삭제 순서(자식→부모) */
  var TEST_DATA_DELETE_CONFIG = [
    { store: 'production_result', testField: 'order_no', keyPath: 'id' },
    { store: 'warehouse_transaction', testField: 'transaction_no', keyPath: 'id' },
    { store: 'inspection_result', testField: 'lot_no', keyPath: 'id' },
    { store: 'defect_record', testField: 'lot_no', keyPath: 'id' },
    { store: 'corrective_action', testField: 'car_no', keyPath: 'id' },
    { store: 'equipment_maintenance', testField: 'equipment_cd', keyPath: 'id' },
    { store: 'sales_order', testField: 'so_no', keyPath: 'id' },
    { store: 'production_order', testField: 'order_no', keyPath: 'id' },
    { store: 'item_master', testField: 'item_cd', keyPath: 'item_cd' },
    { store: 'work_center_master', testField: 'work_center_cd', keyPath: 'work_center_cd' },
    { store: 'process_master', testField: 'process_cd', keyPath: 'process_cd' },
    { store: 'equipment_master', testField: 'equipment_cd', keyPath: 'equipment_cd' },
    { store: 'warehouse_master', testField: 'warehouse_cd', keyPath: 'warehouse_cd' },
    { store: 'location_master', testField: 'warehouse_cd', keyPath: ['warehouse_cd', 'location_cd'] },
    { store: 'partner_master', testField: 'partner_cd', keyPath: 'partner_cd' },
    { store: 'quality_spec_master', testField: 'spec_cd', keyPath: 'spec_cd' },
    { store: 'bom_master', testField: 'parent_item_cd', keyPath: ['parent_item_cd', 'child_item_cd'] },
    { store: 'putaway_strategy', testField: 'strategy_cd', keyPath: 'strategy_cd' },
    { store: 'code_standard', testField: 'code_group', testValue: 'TEST_E2E', keyPath: ['code_group', 'code'] }
  ];

  function isTestRecord(rec, config) {
    var val = rec[config.testField];
    if (val == null) return false;
    if (config.testValue) return String(val) === config.testValue;
    return String(val).indexOf('TEST-') === 0 || String(val).indexOf('E2E') >= 0;
  }

  function getKeyFromRecord(rec, config) {
    var k = config.keyPath;
    if (Array.isArray(k)) return k.map(function (f) { return rec[f]; });
    return rec[k];
  }

  function deleteTestDataFromStore(storeName, config) {
    return window.MES_DB.getAll(storeName).then(function (rows) {
      var testRows = rows.filter(function (r) { return isTestRecord(r, config); });
      return testRows.reduce(function (p, row) {
        return p.then(function () {
          var key = getKeyFromRecord(row, config);
          return window.MES_DB.delete(storeName, key);
        });
      }, Promise.resolve()).then(function () { return testRows.length; });
    });
  }

  function loadTestDataJson() {
    return fetch('data/test-data.json').then(function (r) { return r.json(); });
  }

  function renderTestDataManageView(container) {
    container.innerHTML = '<h2>테스트 데이터 관리</h2><div class="path">/system/test-data</div>' +
      '<p class="upload-desc">사용자 교육·E2E 테스트용 데이터를 한 번에 불러오거나, 테스트 완료 후 테스트 데이터만 삭제할 수 있습니다. (TEST- 접두사 또는 E2E 테스트용 코드 그룹)</p>' +
      '<div class="form-actions">' +
      '<button type="button" class="btn-add" id="testDataLoadBtn">테스트 데이터 불러오기</button> ' +
      '<button type="button" class="btn-cancel" id="testDataDeleteBtn">테스트 데이터 삭제</button>' +
      '</div>' +
      '<div id="testDataResult" class="upload-result"></div>';
    var resultEl = document.getElementById('testDataResult');

    document.getElementById('testDataLoadBtn').addEventListener('click', function () {
      resultEl.textContent = '불러오는 중...';
      loadTestDataJson().then(function (data) {
        var stores = Object.keys(data);
        var total = 0;
        stores.reduce(function (p, storeName) {
          return p.then(function () {
            var rows = data[storeName];
            if (!Array.isArray(rows) || !rows.length) return Promise.resolve();
            return rows.reduce(function (p2, row) {
              return p2.then(function () {
                return window.MES_DB.put(storeName, row).then(function () { total++; });
              });
            }, Promise.resolve());
          });
        }, Promise.resolve()).then(function () {
          resultEl.textContent = '테스트 데이터 불러오기 완료: ' + total + '건 적용';
        }, function (e) {
          resultEl.textContent = '오류: ' + (e && e.message ? e.message : e);
        });
      }, function (e) {
        resultEl.textContent = '파일 로드 실패: ' + (e && e.message ? e.message : e);
      });
    });

    document.getElementById('testDataDeleteBtn').addEventListener('click', function () {
      if (!confirm('TEST- 접두사 및 E2E 테스트용 데이터만 삭제합니다. 계속할까요?')) return;
      resultEl.textContent = '삭제 중...';
      var total = 0;
      TEST_DATA_DELETE_CONFIG.reduce(function (p, config) {
        return p.then(function () {
          return deleteTestDataFromStore(config.store, config).then(function (n) {
            total += n;
            return n;
          });
        });
      }, Promise.resolve()).then(function () {
        resultEl.textContent = '테스트 데이터 삭제 완료: ' + total + '건 삭제';
      }, function (e) {
        resultEl.textContent = '삭제 오류: ' + (e && e.message ? e.message : e);
      });
    });
  }

  return {
    renderUserForm: renderUserForm,
    renderRoleForm: renderRoleForm,
    renderUserRoleAssignment: renderUserRoleAssignment,
    renderTxnLogView: renderTxnLogView,
    renderDataUploadView: renderDataUploadView,
    renderTestDataManageView: renderTestDataManageView
  };
})();
