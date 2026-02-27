(function () {
  'use strict';

  window.MES_FormState = {
    isFormVisible: false,
    isDirty: false,
    formEl: null,
    pendingNavigate: null,
    setForm: function (form) {
      this.formEl = form;
      this.isFormVisible = !!form;
      this.isDirty = false;
      if (form) {
        var self = this;
        form.addEventListener('change', function (e) {
          if (e.target && (e.target.matches('input, select, textarea'))) self.isDirty = true;
        });
        form.addEventListener('input', function (e) {
          if (e.target && (e.target.matches('input, select, textarea'))) self.isDirty = true;
        });
      }
    },
    clear: function () {
      this.formEl = null;
      this.isFormVisible = false;
      this.isDirty = false;
      this.pendingNavigate = null;
    }
  };

  const STORAGE_KEY = 'jscorp_mes_personalize';
  const DEFAULTS = {
    layout: 'default',
    fontColor: '#ffffff',
    fontSize: '13',
    bgColor: '#000000'
  };

  let menuData = { menus: [] };
  let currentPath = '';
  let currentEntityPath = null;
  let currentEntityConfig = null;

  function showLoginScreen() {
    var loginScreen = document.getElementById('loginScreen');
    var appMain = document.getElementById('appMain');
    if (loginScreen) loginScreen.classList.remove('hidden');
    if (appMain) appMain.classList.add('hidden');
  }

  function showAppMain() {
    var loginScreen = document.getElementById('loginScreen');
    var appMain = document.getElementById('appMain');
    if (loginScreen) loginScreen.classList.add('hidden');
    if (appMain) appMain.classList.remove('hidden');
    var user = window.MES_Auth && window.MES_Auth.getCurrentUser();
    var label = document.getElementById('currentUserLabel');
    if (label && user) label.textContent = (user.name || user.user_id) + ' 님';
  }

  function onLogout() {
    var user = window.MES_Auth && window.MES_Auth.getCurrentUser();
    if (window.MES_DB && window.MES_DB.addLog) {
      window.MES_DB.addLog({ log_type: 'LOGIN', action: 'LOGOUT', detail: user ? user.user_id : '', user_id: user ? user.user_id : 'system' });
    }
    if (window.MES_Auth) window.MES_Auth.clearSession();
    showLoginScreen();
    document.getElementById('topNav').innerHTML = '';
    document.getElementById('pageContent').innerHTML = '';
    document.getElementById('contentArea').querySelector('.welcome').classList.remove('hidden');
    document.getElementById('contentArea').querySelector('#pageContent').classList.add('hidden');
    var err = document.getElementById('loginError');
    if (err) { err.classList.add('hidden'); err.textContent = ''; }
  }

  function doLoginSuccess(user) {
    window.MES_Auth.setCurrentUser(user);
    if (window.MES_DB && window.MES_DB.addLog) {
      window.MES_DB.addLog({ log_type: 'LOGIN', action: 'LOGIN', detail: '성공', user_id: user.user_id });
    }
    var now = new Date().toISOString().slice(0, 19).replace('T', ' ');
    window.MES_DB.put('users', Object.assign({}, user, { last_login_at: now })).catch(function () {});
    showAppMain();
    loadMenu().then(function () {
      loadPersonalize();
      initPersonalize();
    });
  }

  function initLoginForm() {
    var form = document.getElementById('loginForm');
    var errEl = document.getElementById('loginError');
    if (!form) return;
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var userId = (document.getElementById('loginUserId') && document.getElementById('loginUserId').value) || '';
      var password = (document.getElementById('loginPassword') && document.getElementById('loginPassword').value) || '';
      var simpleLogin = !!(document.getElementById('loginSimple') && document.getElementById('loginSimple').checked);
      if (errEl) { errEl.classList.add('hidden'); errEl.textContent = ''; }
      window.MES_Auth.login(userId, password, simpleLogin).then(function (user) {
        if (!user) {
          if (errEl) {
            errEl.textContent = '사용자 ID 또는 비밀번호가 올바르지 않거나, 비활성/잠금 계정입니다.';
            errEl.classList.remove('hidden');
          }
          return;
        }
        doLoginSuccess(user);
      });
    });

    var btnFingerprint = document.getElementById('btnFingerprintLogin');
    if (btnFingerprint && window.MES_WebAuthn) {
      btnFingerprint.addEventListener('click', function () {
        var userId = (document.getElementById('loginUserId') && document.getElementById('loginUserId').value) || '';
        if (!userId.trim()) {
          if (errEl) {
            errEl.textContent = '사용자 ID를 입력한 후 지문 인식을 진행하세요.';
            errEl.classList.remove('hidden');
          }
          return;
        }
        if (errEl) { errEl.classList.add('hidden'); errEl.textContent = ''; }
        if (!window.MES_WebAuthn.isSupported()) {
          if (errEl) {
            errEl.textContent = '이 브라우저는 지문 인식을 지원하지 않습니다.';
            errEl.classList.remove('hidden');
          }
          return;
        }
        if (!window.MES_WebAuthn.isSecureContext()) {
          if (errEl) {
            errEl.textContent = '지문 인식은 HTTPS 또는 localhost에서만 사용 가능합니다.';
            errEl.classList.remove('hidden');
          }
          return;
        }
        btnFingerprint.disabled = true;
        btnFingerprint.querySelector('.fingerprint-icon') && (btnFingerprint.querySelector('.fingerprint-icon').style.opacity = '0.5');
        window.MES_WebAuthn.loginByFingerprint(userId.trim()).then(function (result) {
          btnFingerprint.disabled = false;
          btnFingerprint.querySelector('.fingerprint-icon') && (btnFingerprint.querySelector('.fingerprint-icon').style.opacity = '1');
          var user = result && result.user;
          if (!user) {
            if (errEl) {
              if (result && result.noCredential) {
                errEl.textContent = '지문이 등록되어 있지 않습니다. 먼저 ID/비밀번호로 로그인한 뒤, 우측 상단 [개인화]에서 지문을 등록하세요. (최대 3개)';
              } else {
                errEl.textContent = '지문 인식에 실패했습니다. 인증이 취소되었거나 실패했습니다.';
              }
              errEl.classList.remove('hidden');
            }
            return;
          }
          if (user.active_yn !== 'Y' && user.active_yn !== '1') {
            if (errEl) {
              errEl.textContent = '비활성화된 계정입니다.';
              errEl.classList.remove('hidden');
            }
            return;
          }
          if (user.locked_yn === 'Y' || user.locked_yn === '1') {
            if (errEl) {
              errEl.textContent = '잠긴 계정입니다.';
              errEl.classList.remove('hidden');
            }
            return;
          }
          doLoginSuccess(user);
        }).catch(function () {
          btnFingerprint.disabled = false;
          btnFingerprint.querySelector('.fingerprint-icon') && (btnFingerprint.querySelector('.fingerprint-icon').style.opacity = '1');
          if (errEl) {
            errEl.textContent = '지문 인식 중 오류가 발생했습니다.';
            errEl.classList.remove('hidden');
          }
        });
      });
    }
  }

  function loadMenu() {
    const path = 'MES_MENU.json';
    return fetch(path)
      .then(function (res) { return res.ok ? res.json() : Promise.reject(); })
      .then(function (data) {
        menuData = data;
        window.menuData = data;
        if (menuData.menus && !menuData.menus.some(function (m) { return m.path === '/help'; })) {
          menuData.menus.push({
            id: 'help',
            name: '도움말',
            path: '/help',
            functions: ['메뉴별 세부 기능 사용 안내', 'F1: 현재 화면 도움말 팝업'],
            children: []
          });
        }
        if (window.MES_Help) {
          window.MES_Help.setMenuData(menuData);
          window.MES_Help.setEntities(window.MES_ENTITIES || {});
        }
        renderTopNav();
        return data;
      })
      .catch(function () {
        menuData = { menus: [] };
        if (window.MES_Help) {
          window.MES_Help.setMenuData(menuData);
          window.MES_Help.setEntities(window.MES_ENTITIES || {});
        }
        renderTopNav();
      });
  }

  function renderTopNav() {
    const nav = document.getElementById('topNav');
    if (!nav) return;
    nav.innerHTML = '';
    const ul = document.createElement('ul');
    ul.setAttribute('role', 'menubar');
    (menuData.menus || []).forEach(function (m) {
      const li = document.createElement('li');
      li.className = 'nav-item';
      if (m.children && m.children.length > 0) {
        const a = document.createElement('a');
        a.href = '#';
        a.textContent = m.name;
        a.addEventListener('click', function (e) {
          e.preventDefault();
          selectMenu(m);
        });
        li.appendChild(a);
        const dropdown = document.createElement('div');
        dropdown.className = 'dropdown';
        m.children.forEach(function (child) {
          if (child.children && child.children.length > 0) {
            const subWrap = document.createElement('div');
            subWrap.className = 'sub-dropdown';
            const subA = document.createElement('a');
            subA.href = '#';
            subA.textContent = child.name;
            subA.addEventListener('click', function (e) {
              e.preventDefault();
              selectMenu(child);
            });
            subWrap.appendChild(subA);
            const subMenu = document.createElement('div');
            subMenu.className = 'sub-dropdown-menu';
            child.children.forEach(function (subChild) {
              const subLink = document.createElement('a');
              subLink.href = '#';
              subLink.textContent = subChild.name;
              subLink.addEventListener('click', function (e) {
                e.preventDefault();
                selectMenu(subChild);
              });
              subMenu.appendChild(subLink);
            });
            subWrap.appendChild(subMenu);
            dropdown.appendChild(subWrap);
          } else {
            const link = document.createElement('a');
            link.href = '#';
            link.textContent = child.name;
            link.addEventListener('click', function (e) {
              e.preventDefault();
              selectMenu(child);
            });
            dropdown.appendChild(link);
          }
        });
        li.appendChild(dropdown);
      } else {
        const a = document.createElement('a');
        a.href = '#';
        a.textContent = m.name;
        a.addEventListener('click', function (e) {
          e.preventDefault();
          selectMenu(m);
        });
        li.appendChild(a);
      }
      ul.appendChild(li);
    });
    nav.appendChild(ul);
  }

  function findMenuItem(pathOrItem) {
    if (typeof pathOrItem === 'string') {
      const path = pathOrItem;
      function search(list) {
        for (let i = 0; i < list.length; i++) {
          if (list[i].path === path) return list[i];
          if (list[i].children) {
            const found = search(list[i].children);
            if (found) return found;
          }
        }
        return null;
      }
      return search(menuData.menus || []);
    }
    return pathOrItem;
  }

  function collectAllItems(parent, out) {
    if (!parent) return;
    out.push(parent);
    (parent.children || []).forEach(function (c) { collectAllItems(c, out); });
  }

  function selectMenu(item) {
    var fs = window.MES_FormState;
    if (fs && fs.isFormVisible && fs.isDirty && fs.formEl) {
      var msg = '저장하지 않은 변경사항이 있습니다.\n\n저장 후 이동하시겠습니까?';
      if (confirm(msg)) {
        fs.pendingNavigate = item;
        if (typeof fs.formEl.requestSubmit === 'function') {
          fs.formEl.requestSubmit();
        } else {
          fs.formEl.dispatchEvent(new Event('submit', { cancelable: true }));
        }
      } else {
        fs.clear();
        doSelectMenu(item);
      }
      return;
    }
    doSelectMenu(item);
  }

  function doSelectMenu(item) {
    currentPath = item.path || '';
    if (window.MES_FormState) window.MES_FormState.clear();
    document.querySelectorAll('.nav-item').forEach(function (el) { el.classList.remove('active'); });
    document.querySelectorAll('.sub-menu-panel a').forEach(function (el) { el.classList.remove('active'); });

    const parent = findParentMenu(item);
    const subPanel = document.getElementById('subMenuPanel');
    const welcome = document.getElementById('welcome');
    const pageContent = document.getElementById('pageContent');

    if (parent && parent.children && parent.children.length > 0) {
      subPanel.classList.remove('hidden');
      subPanel.innerHTML = '';
      const h3 = document.createElement('h3');
      h3.textContent = parent.name;
      subPanel.appendChild(h3);
      const flat = [];
      collectAllItems(parent, flat);
      flat.forEach(function (c) {
        if (c.path === parent.path) return;
        const a = document.createElement('a');
        a.href = '#';
        a.textContent = c.name;
        if (c.path === item.path) a.classList.add('active');
        a.addEventListener('click', function (e) {
          e.preventDefault();
          selectMenu(c);
        });
        subPanel.appendChild(a);
      });
    } else {
      subPanel.classList.add('hidden');
    }

    welcome.classList.add('hidden');
    pageContent.classList.remove('hidden');
    pageContent.innerHTML = '';
    pageContent.dataset.currentPath = currentPath;

    if (item.path === '/help') {
      currentEntityPath = null;
      currentEntityConfig = null;
      renderHelpPage(pageContent);
      return;
    }
    if (item.path === '/dashboard') {
      currentEntityPath = null;
      currentEntityConfig = null;
      window.MES_DB.ensureSeeded().then(function () {
        renderDashboard(pageContent);
      }).catch(function () {
        renderDashboard(pageContent);
      });
      return;
    }

    if (item.path === '/system/txn-log') {
      currentEntityPath = null;
      currentEntityConfig = null;
      window.MES_DB.ensureSeeded().then(function () {
        window.MES_SystemViews.renderTxnLogView(pageContent);
      });
      return;
    }
    if (item.path === '/system/data-upload') {
      currentEntityPath = null;
      currentEntityConfig = null;
      window.MES_DB.ensureSeeded().then(function () {
        window.MES_SystemViews.renderDataUploadView(pageContent);
      });
      return;
    }
    if (item.path === '/system/test-data') {
      currentEntityPath = null;
      currentEntityConfig = null;
      window.MES_DB.ensureSeeded().then(function () {
        window.MES_SystemViews.renderTestDataManageView(pageContent);
      });
      return;
    }
    if (item.path === '/system/user-role') {
      currentEntityPath = null;
      currentEntityConfig = null;
      window.MES_DB.ensureSeeded().then(function () {
        window.MES_SystemViews.renderUserRoleAssignment(pageContent, function (userId) {
          currentPath = '/system/user';
          currentEntityConfig = window.MES_ENTITIES && window.MES_ENTITIES['/system/user'];
          if (currentEntityConfig) showEntityForm(pageContent, '/system/user', currentEntityConfig, userId, null);
        });
      });
      return;
    }

    var entityConfig = window.MES_ENTITIES && window.MES_ENTITIES[item.path];
    if (entityConfig) {
      currentEntityPath = item.path;
      currentEntityConfig = entityConfig;
      window.MES_DB.ensureSeeded().then(function () {
        if (entityConfig.customView && window.MES_MesViews && window.MES_MesViews.render) {
          window.MES_MesViews.render(pageContent, entityConfig.customView);
        } else {
          showEntityList(pageContent, item.path, entityConfig);
        }
      });
      return;
    }

    currentEntityPath = null;
    currentEntityConfig = null;
    const h2 = document.createElement('h2');
    h2.textContent = item.name;
    pageContent.appendChild(h2);
    const pathEl = document.createElement('div');
    pathEl.className = 'path';
    pathEl.textContent = item.path || '';
    pageContent.appendChild(pathEl);
    const ul = document.createElement('ul');
    ul.className = 'function-list';
    (item.functions || []).forEach(function (fn) {
      const li = document.createElement('li');
      li.textContent = fn;
      ul.appendChild(li);
    });
    pageContent.appendChild(ul);
  }

  function renderHelpPage(container) {
    container.innerHTML = '';
    var wrap = document.createElement('div');
    wrap.className = 'list-view help-index';
    var h2 = document.createElement('h2');
    h2.textContent = '도움말';
    wrap.appendChild(h2);
    var p = document.createElement('p');
    p.className = 'text-secondary';
    p.textContent = '메뉴별 세부 기능 안내입니다. 각 화면에서 F1 키를 누르면 해당 화면의 설명과 입력 항목 안내가 팝업으로 표시됩니다.';
    wrap.appendChild(p);
    var items = window.MES_Help && window.MES_Help.getAllHelpItems ? window.MES_Help.getAllHelpItems() : [];
    var byParent = {};
    items.forEach(function (it) {
      var key = it.parentName || '(상위메뉴)';
      if (!byParent[key]) byParent[key] = [];
      byParent[key].push(it);
    });
    Object.keys(byParent).sort().forEach(function (parentName) {
      var section = document.createElement('section');
      section.className = 'help-section';
      section.style.cssText = 'margin-bottom:24px;';
      var h3 = document.createElement('h3');
      h3.textContent = parentName;
      h3.style.cssText = 'font-size:16px;margin-bottom:8px;border-bottom:1px solid var(--border-color);padding-bottom:4px;';
      section.appendChild(h3);
      byParent[parentName].forEach(function (it) {
        var div = document.createElement('div');
        div.className = 'help-item';
        div.style.cssText = 'margin-bottom:12px;padding:10px;background:var(--bg-panel);border-radius:6px;border:1px solid var(--border-color);';
        var title = document.createElement('div');
        title.style.fontWeight = 'bold';
        title.textContent = (it.name || '') + ' (' + (it.path || '') + ')';
        div.appendChild(title);
        var ul = document.createElement('ul');
        ul.style.cssText = 'margin:8px 0 0 16px;font-size:13px;color:var(--text-secondary);';
        (it.functions || []).forEach(function (fn) {
          var li = document.createElement('li');
          li.textContent = fn;
          ul.appendChild(li);
        });
        div.appendChild(ul);
        section.appendChild(div);
      });
      wrap.appendChild(section);
    });
    container.appendChild(wrap);
  }

  function escapeHtml(s) {
    if (s == null || s === '') return '';
    var str = String(s);
    return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function showHelpPopup(path) {
    var help;
    try {
      help = (window.MES_Help && window.MES_Help.getHelpForPath) ? window.MES_Help.getHelpForPath(path || currentPath || '') : null;
    } catch (err) {
      help = null;
    }
    if (!help || typeof help !== 'object') {
      help = { path: path || '', title: '도움말', screenDescription: '이 화면에 대한 도움말이 없습니다.', businessFlow: [], prerequisites: [], inputDataNote: '', nextTasks: [], functions: [], fields: [] };
    }
    var existing = document.getElementById('mesHelpPopupOverlay');
    if (existing) existing.remove();
    var overlay = document.createElement('div');
    overlay.id = 'mesHelpPopupOverlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-label', '도움말');
    overlay.style.cssText = 'position:fixed;top:0;left:0;right:0;bottom:0;background:rgba(0,0,0,0.55);display:flex;align-items:center;justify-content:center;z-index:99999;';
    var panel = document.createElement('div');
    panel.style.cssText = 'background:#2a2a2a;color:#e0e0e0;max-width:600px;max-height:90vh;overflow:auto;border-radius:8px;box-shadow:0 4px 24px rgba(0,0,0,0.5);padding:20px;border:1px solid #444;';
    var sections = [];
    sections.push('<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;"><h3 style="margin:0;font-size:18px;">' + escapeHtml(help.title || '도움말') + '</h3><button type="button" id="mesHelpPopupClose" style="padding:6px 14px;cursor:pointer;background:#555;color:#fff;border:none;border-radius:4px;">닫기</button></div>');
    sections.push('<div style="margin-bottom:12px;font-size:12px;color:#999;">' + escapeHtml(help.path || '') + '</div>');
    if (help.screenDescription) sections.push('<p style="margin:0 0 14px;font-size:14px;line-height:1.5;">' + escapeHtml(help.screenDescription) + '</p>');
    if (help.businessFlow && help.businessFlow.length) {
      sections.push('<div style="margin-bottom:14px;"><strong style="font-size:13px;">① 업무 흐름</strong><ol style="margin:6px 0 0 18px;padding:0;font-size:13px;line-height:1.6;">' + help.businessFlow.map(function (s) { return '<li>' + escapeHtml(s) + '</li>'; }).join('') + '</ol></div>');
    }
    if (help.prerequisites && help.prerequisites.length) {
      sections.push('<div style="margin-bottom:14px;"><strong style="font-size:13px;">② 선행 확인 사항</strong><ul style="margin:6px 0 0 18px;padding:0;font-size:13px;line-height:1.6;">' + help.prerequisites.map(function (s) { return '<li>' + escapeHtml(s) + '</li>'; }).join('') + '</ul></div>');
    }
    if (help.inputDataNote) sections.push('<div style="margin-bottom:14px;"><strong style="font-size:13px;">③ 입력 데이터</strong><p style="margin:6px 0 0 0;font-size:13px;line-height:1.6;">' + escapeHtml(help.inputDataNote) + '</p></div>');
    if (help.fields && help.fields.length) sections.push('<div style="margin-bottom:14px;"><strong style="font-size:13px;">입력 항목 상세</strong><table style="margin-top:6px;font-size:12px;width:100%;border-collapse:collapse;"><thead><tr><th style="text-align:left;padding:6px;border-bottom:1px solid #444;">항목</th><th style="text-align:left;padding:6px;border-bottom:1px solid #444;">설명</th></tr></thead><tbody>' + help.fields.map(function (f) { return '<tr><td style="padding:6px;border-bottom:1px solid #333;">' + escapeHtml(f.label || f.name) + '</td><td style="padding:6px;border-bottom:1px solid #333;">' + escapeHtml(f.description || '') + '</td></tr>'; }).join('') + '</tbody></table></div>');
    if (help.nextTasks && help.nextTasks.length) {
      sections.push('<div style="margin-bottom:14px;"><strong style="font-size:13px;">④ 이후 진행 업무</strong><ul style="margin:6px 0 0 18px;padding:0;font-size:13px;line-height:1.6;">' + help.nextTasks.map(function (s) { return '<li>' + escapeHtml(s) + '</li>'; }).join('') + '</ul></div>');
    }
    if (help.functions && help.functions.length) sections.push('<div style="margin-bottom:0;"><strong style="font-size:13px;">기능 목록</strong><ul style="margin:6px 0 0 16px;padding:0;font-size:12px;line-height:1.5;">' + help.functions.map(function (f) { return '<li>' + escapeHtml(f) + '</li>'; }).join('') + '</ul></div>');
    panel.innerHTML = sections.join('');
    overlay.appendChild(panel);
    overlay.addEventListener('click', function (e) { if (e.target === overlay) overlay.remove(); });
    var closeBtn = overlay.querySelector('#mesHelpPopupClose');
    if (closeBtn) closeBtn.addEventListener('click', function () { overlay.remove(); });
    if (document.body) document.body.appendChild(overlay);
  }

  function showEntityList(container, path, entityConfig) {
    container.innerHTML = '';
    window.MES_Views.renderList(container, path, entityConfig, function (p, config, key, row) {
      showEntityForm(container, p, config, key, row);
    }, function (p, config) {
      showEntityForm(container, p, config, null, null);
    });
  }

  function renderDashboard(container) {
    container.innerHTML = '<h2>대시보드</h2><div class="path">/dashboard</div>' +
      '<div class="dashboard-cards" id="dashboardCards">로딩 중...</div>' +
      '<div class="dashboard-list-section hidden" id="dashboardListSection">' +
        '<h3 id="dashboardListTitle" style="margin-top:20px;margin-bottom:12px;font-size:14px;">상세 리스트</h3>' +
        '<div class="table-wrap"><table class="data-table"><thead><tr id="dashboardListHead"></tr></thead><tbody id="dashboardListBody"></tbody></table></div>' +
      '</div>' +
      '<div class="dashboard-process-section hidden" id="dashboardProcessSection">' +
        '<h3 id="dashboardProcessTitle" style="margin-top:20px;margin-bottom:12px;font-size:14px;">Process 진행 현황</h3>' +
        '<div id="dashboardProcessFlow" class="dashboard-process-flow"></div>' +
      '</div>';
    var cards = document.getElementById('dashboardCards');
    if (!cards) return;
    Promise.all([
      window.MES_DB.getAll('sales_order').catch(function () { return []; }),
      window.MES_DB.getAll('production_order').catch(function () { return []; }),
      window.MES_DB.getAll('production_result').catch(function () { return []; }),
      window.MES_DB.getAll('process_master').catch(function () { return []; })
    ]).then(function (res) {
      var soList = res[0], woList = res[1], resultList = res[2], processList = res[3];
      var soCard = document.createElement('div');
      soCard.className = 'card card-clickable';
      soCard.dataset.type = 'sales_order';
      soCard.innerHTML = '<span class="card-value">' + soList.length + '</span><span class="card-label">영업오더</span>';
      var woCard = document.createElement('div');
      woCard.className = 'card card-clickable';
      woCard.dataset.type = 'production_order';
      woCard.innerHTML = '<span class="card-value">' + woList.length + '</span><span class="card-label">생산오더</span>';
      var resCard = document.createElement('div');
      resCard.className = 'card card-clickable';
      resCard.dataset.type = 'production_result';
      resCard.innerHTML = '<span class="card-value">' + resultList.length + '</span><span class="card-label">생산실적</span>';
      cards.innerHTML = '';
      cards.appendChild(soCard);
      cards.appendChild(woCard);
      cards.appendChild(resCard);

      function showList(type) {
        var listSection = document.getElementById('dashboardListSection');
        var listTitle = document.getElementById('dashboardListTitle');
        var listHead = document.getElementById('dashboardListHead');
        var listBody = document.getElementById('dashboardListBody');
        var processSection = document.getElementById('dashboardProcessSection');
        if (!listSection || !listHead || !listBody) return;
        listSection.classList.remove('hidden');
        processSection.classList.add('hidden');
        var headers = [], rows = [], listData;
        if (type === 'sales_order') {
          listTitle.textContent = '영업오더 상세';
          headers = ['SO번호', '라인', '품목', '수량', '거래처', '납기', '상태'];
          listData = soList;
          rows = soList.map(function (r) {
            return { key: r.so_no + '_' + r.so_line, so_no: r.so_no, so_line: r.so_line, item_cd: r.item_cd, order_qty: r.order_qty, customer_cd: r.customer_cd, due_date: r.due_date, status: r.status };
          });
        } else if (type === 'production_order') {
          listTitle.textContent = '생산오더 상세';
          headers = ['작업지시번호', '라인', '품목', '계획수량', 'SO번호', '시작일', '종료일', '상태'];
          listData = woList;
          rows = woList.map(function (r) {
            return { key: r.order_no + '_' + (r.order_line || 1), order_no: r.order_no, order_line: r.order_line, item_cd: r.item_cd, plan_qty: r.plan_qty, so_no: r.so_no, plan_start_dt: r.plan_start_dt, plan_end_dt: r.plan_end_dt, status: r.status };
          });
        } else {
          listTitle.textContent = '생산실적 상세';
          headers = ['작업지시번호', 'LOT', '품목', '실적수량', '공정', '설비', '실적일시', '상태'];
          listData = resultList;
          rows = resultList.map(function (r, i) {
            return { key: 'res_' + (r.id || i), order_no: r.order_no, lot_no: r.lot_no, item_cd: r.item_cd, result_qty: r.result_qty, process_cd: r.process_cd, equipment_cd: r.equipment_cd, result_dt: r.result_dt, status: r.status };
          });
        }
        listHead.innerHTML = headers.map(function (h) { return '<th>' + h + '</th>'; }).join('');
        listBody.innerHTML = '';
        rows.forEach(function (row) {
          var tr = document.createElement('tr');
          tr.className = 'dashboard-list-row';
          tr.dataset.type = type;
          tr.dataset.key = row.key;
          var cells = type === 'sales_order'
            ? [row.so_no, row.so_line, row.item_cd, row.order_qty, row.customer_cd, row.due_date, row.status]
            : type === 'production_order'
            ? [row.order_no, row.order_line, row.item_cd, row.plan_qty, row.so_no, row.plan_start_dt, row.plan_end_dt, row.status]
            : [row.order_no, row.lot_no, row.item_cd, row.result_qty, row.process_cd, row.equipment_cd, row.result_dt, row.status];
          cells.forEach(function (c) {
            var td = document.createElement('td');
            td.textContent = c != null ? c : '';
            tr.appendChild(td);
          });
          tr.dataset.row = JSON.stringify(row);
          tr.style.cursor = 'pointer';
          tr.addEventListener('click', function () {
            container.querySelectorAll('.dashboard-list-row').forEach(function (r) { r.classList.remove('selected'); });
            tr.classList.add('selected');
            showProcessFlow(row, type, woList, resultList, processList);
          });
          listBody.appendChild(tr);
        });
        if (rows.length === 0) {
          var tr = document.createElement('tr');
          tr.innerHTML = '<td colspan="' + headers.length + '">데이터가 없습니다.</td>';
          listBody.appendChild(tr);
        }
      }

      function showProcessFlow(selectedRow, type, woList, resultList, processList) {
        var processSection = document.getElementById('dashboardProcessSection');
        var processTitle = document.getElementById('dashboardProcessTitle');
        var processFlow = document.getElementById('dashboardProcessFlow');
        if (!processSection || !processFlow) return;
        processSection.classList.remove('hidden');
        var orderNo = null, soNo = null, soLine = null, itemCd = selectedRow.item_cd || '';
        if (type === 'sales_order') {
          soNo = selectedRow.so_no;
          soLine = selectedRow.so_line;
          var wo = woList.find(function (w) { return w.so_no === soNo && (String(w.so_line || 1) === String(soLine || 1)); });
          orderNo = wo ? wo.order_no : null;
        } else {
          orderNo = selectedRow.order_no;
          var wo = woList.find(function (w) { return w.order_no === orderNo; });
          if (wo) { soNo = wo.so_no; soLine = wo.so_line; }
        }
        var resultsForOrder = orderNo ? resultList.filter(function (r) { return r.order_no === orderNo; }) : [];
        var completedProcesses = {};
        resultsForOrder.forEach(function (r) {
          if (r.process_cd) completedProcesses[r.process_cd] = true;
        });
        var processes = (processList || []).slice().sort(function (a, b) { return (a.sequence || 0) - (b.sequence || 0); });
        var steps = [
          { id: 'SO', label: '영업오더', done: !!(soNo || (type === 'sales_order' && selectedRow.so_no)) },
          { id: 'WO', label: '생산오더', done: !!orderNo }
        ];
        processes.forEach(function (p) {
          steps.push({ id: p.process_cd, label: (p.process_name_en || p.process_cd), done: !!completedProcesses[p.process_cd] });
        });
        var label = (soNo || orderNo || '') + (itemCd ? ' / ' + itemCd : '');
        processTitle.textContent = 'Process 진행 현황: ' + label;
        processFlow.innerHTML = '';
        steps.forEach(function (s, i) {
          var stepEl = document.createElement('div');
          stepEl.className = 'process-step' + (s.done ? ' process-step-done' : '');
          stepEl.innerHTML = '<span class="process-step-label">' + (s.label || s.id) + '</span><span class="process-step-status">' + (s.done ? '완료' : '대기') + '</span>';
          processFlow.appendChild(stepEl);
          if (i < steps.length - 1) {
            var arrow = document.createElement('div');
            arrow.className = 'process-arrow';
            arrow.textContent = '→';
            processFlow.appendChild(arrow);
          }
        });
      }

      soCard.addEventListener('click', function () {
        cards.querySelectorAll('.card').forEach(function (c) { c.classList.remove('card-selected'); });
        soCard.classList.add('card-selected');
        showList('sales_order');
      });
      woCard.addEventListener('click', function () {
        cards.querySelectorAll('.card').forEach(function (c) { c.classList.remove('card-selected'); });
        woCard.classList.add('card-selected');
        showList('production_order');
      });
      resCard.addEventListener('click', function () {
        cards.querySelectorAll('.card').forEach(function (c) { c.classList.remove('card-selected'); });
        resCard.classList.add('card-selected');
        showList('production_result');
      });
    }).catch(function () {
      cards.innerHTML = '<p class="text-secondary">데이터를 불러올 수 없습니다.</p>';
    });
  }

  function showEntityForm(container, path, entityConfig, keyOrId, currentRow) {
    var store = entityConfig.store;
    var onSaved = function () {
      if (window.MES_FormState && window.MES_FormState.pendingNavigate) {
        var navItem = window.MES_FormState.pendingNavigate;
        window.MES_FormState.clear();
        doSelectMenu(navItem);
      } else {
        showEntityList(container, path, entityConfig);
      }
    };
    if (entityConfig.customForm === 'user') {
      if (keyOrId != null && currentRow == null) {
        window.MES_DB.get(store, keyOrId).then(function (row) {
          container.innerHTML = '';
          window.MES_SystemViews.renderUserForm(container, path, entityConfig, keyOrId, row || undefined, onSaved);
        });
      } else {
        container.innerHTML = '';
        window.MES_SystemViews.renderUserForm(container, path, entityConfig, keyOrId, currentRow, onSaved);
      }
      return;
    }
    if (entityConfig.customForm === 'role') {
      if (keyOrId != null && currentRow == null) {
        window.MES_DB.get(store, keyOrId).then(function (row) {
          container.innerHTML = '';
          window.MES_SystemViews.renderRoleForm(container, path, entityConfig, keyOrId, row || undefined, onSaved);
        });
      } else {
        container.innerHTML = '';
        window.MES_SystemViews.renderRoleForm(container, path, entityConfig, keyOrId, currentRow, onSaved);
      }
      return;
    }
    if (keyOrId != null && currentRow == null) {
      window.MES_DB.get(store, keyOrId).then(function (row) {
        container.innerHTML = '';
        window.MES_Views.renderForm(container, path, entityConfig, keyOrId, row || undefined, onSaved);
      });
    } else {
      container.innerHTML = '';
      window.MES_Views.renderForm(container, path, entityConfig, keyOrId, currentRow, onSaved);
    }
  }

  function findParentMenu(item) {
    function search(list, parent) {
      for (let i = 0; i < list.length; i++) {
        if (list[i].path === item.path) return parent;
        if (list[i].children) {
          const found = search(list[i].children, list[i]);
          if (found) return found;
        }
      }
      return null;
    }
    return search(menuData.menus || [], null);
  }

  function loadPersonalize() {
    try {
      const s = localStorage.getItem(STORAGE_KEY);
      if (s) {
        const o = JSON.parse(s);
        document.body.style.backgroundColor = o.bgColor || DEFAULTS.bgColor;
        document.body.style.color = o.fontColor || DEFAULTS.fontColor;
        document.body.style.fontSize = (o.fontSize || DEFAULTS.fontSize) + 'px';
        document.body.className = 'layout-' + (o.layout || DEFAULTS.layout);
        if (document.getElementById('optLayout')) document.getElementById('optLayout').value = o.layout || DEFAULTS.layout;
        if (document.getElementById('optFontColor')) {
          document.getElementById('optFontColor').value = o.fontColor || DEFAULTS.fontColor;
          document.getElementById('fontColorHex').textContent = o.fontColor || DEFAULTS.fontColor;
        }
        if (document.getElementById('optFontSize')) document.getElementById('optFontSize').value = o.fontSize || DEFAULTS.fontSize;
        if (document.getElementById('optBgColor')) {
          document.getElementById('optBgColor').value = o.bgColor || DEFAULTS.bgColor;
          document.getElementById('bgColorHex').textContent = o.bgColor || DEFAULTS.bgColor;
        }
      }
    } catch (e) {}
  }

  function savePersonalize() {
    const o = {
      layout: document.getElementById('optLayout').value,
      fontColor: document.getElementById('optFontColor').value,
      fontSize: document.getElementById('optFontSize').value,
      bgColor: document.getElementById('optBgColor').value
    };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(o));
    } catch (e) {}
    document.body.style.backgroundColor = o.bgColor;
    document.body.style.color = o.fontColor;
    document.body.style.fontSize = o.fontSize + 'px';
    document.body.className = 'layout-' + o.layout;
    document.getElementById('fontColorHex').textContent = o.fontColor;
    document.getElementById('bgColorHex').textContent = o.bgColor;
  }

  function resetPersonalize() {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (e) {}
    document.getElementById('optLayout').value = DEFAULTS.layout;
    document.getElementById('optFontColor').value = DEFAULTS.fontColor;
    document.getElementById('optFontSize').value = DEFAULTS.fontSize;
    document.getElementById('optBgColor').value = DEFAULTS.bgColor;
    document.getElementById('fontColorHex').textContent = DEFAULTS.fontColor;
    document.getElementById('bgColorHex').textContent = DEFAULTS.bgColor;
    document.body.style.backgroundColor = DEFAULTS.bgColor;
    document.body.style.color = DEFAULTS.fontColor;
    document.body.style.fontSize = DEFAULTS.fontSize + 'px';
    document.body.className = 'layout-' + DEFAULTS.layout;
  }

  function refreshFingerprintSection() {
    var userLabel = document.getElementById('fingerprintUserLabel');
    var listEl = document.getElementById('fingerprintList');
    var btnRegister = document.getElementById('btnFingerprintRegister');
    var btnTest = document.getElementById('btnFingerprintTest');
    if (!userLabel || !listEl) return;
    var user = window.MES_Auth && window.MES_Auth.getCurrentUser();
    if (!user) {
      userLabel.textContent = '로그인 후 지문을 등록할 수 있습니다.';
      listEl.innerHTML = '';
      if (btnRegister) btnRegister.disabled = true;
      if (btnTest) btnTest.disabled = true;
      return;
    }
    userLabel.textContent = '현재 사용자: ' + (user.name || user.user_id) + ' (' + user.user_id + ')';
    if (!window.MES_WebAuthn || !window.MES_WebAuthn.isSupported()) {
      listEl.innerHTML = '<p class="text-secondary">이 브라우저는 지문 인식을 지원하지 않습니다.</p>';
      if (btnRegister) btnRegister.disabled = true;
      if (btnTest) btnTest.disabled = true;
      return;
    }
    window.MES_WebAuthn.getCredentialsForUser(user.user_id).then(function (creds) {
      var max = window.MES_WebAuthn.MAX_CREDENTIALS_PER_USER || 3;
      if (btnRegister) btnRegister.disabled = creds.length >= max;
      if (btnTest) btnTest.disabled = creds.length === 0;
      listEl.innerHTML = '';
      if (creds.length === 0) {
        listEl.innerHTML = '<p class="text-secondary">등록된 지문이 없습니다. [지문 등록]을 눌러 등록하세요.</p>';
        return;
      }
      creds.forEach(function (c, i) {
        var row = document.createElement('div');
        row.className = 'fingerprint-row';
        row.innerHTML = '<span>지문 ' + (i + 1) + '</span> <button type="button" class="btn-cancel btn-remove-fp" data-id="' + (c.id || '') + '" title="삭제">삭제</button>';
        listEl.appendChild(row);
      });
    });
  }

  function initPersonalize() {
    var overlay = document.getElementById('personalizeOverlay');
    var btnOpen = document.getElementById('btnPersonalize');
    var btnClose = document.getElementById('btnClosePersonalize');
    var btnApply = document.getElementById('btnApplyPersonalize');
    var btnReset = document.getElementById('btnResetPersonalize');

    if (btnOpen) btnOpen.addEventListener('click', function () {
      overlay.classList.remove('hidden');
      refreshFingerprintSection();
    });
    if (btnClose) btnClose.addEventListener('click', function () { overlay.classList.add('hidden'); });
    if (btnApply) {
      btnApply.addEventListener('click', function () {
        savePersonalize();
        overlay.classList.add('hidden');
      });
    }
    if (btnReset) btnReset.addEventListener('click', resetPersonalize);

    document.getElementById('optFontColor').addEventListener('input', function () {
      document.getElementById('fontColorHex').textContent = this.value;
    });
    document.getElementById('optBgColor').addEventListener('input', function () {
      document.getElementById('bgColorHex').textContent = this.value;
    });

    var btnFpRegister = document.getElementById('btnFingerprintRegister');
    var btnFpTest = document.getElementById('btnFingerprintTest');
    var fpList = document.getElementById('fingerprintList');
    if (btnFpRegister && window.MES_WebAuthn) {
      btnFpRegister.addEventListener('click', function () {
        var user = window.MES_Auth && window.MES_Auth.getCurrentUser();
        if (!user) { alert('로그인 후 이용하세요.'); return; }
        if (!window.MES_WebAuthn.isSecureContext()) { alert('지문 인식은 HTTPS 또는 localhost에서만 사용 가능합니다.'); return; }
        btnFpRegister.disabled = true;
        btnFpRegister.textContent = '등록 중...';
        window.MES_WebAuthn.registerCredential(user.user_id, (user.name || user.user_id) + '').then(function (r) {
          btnFpRegister.disabled = false;
          btnFpRegister.textContent = '지문 등록';
          alert(r.success ? '지문이 등록되었습니다.' : (r.message || '등록에 실패했습니다.'));
          refreshFingerprintSection();
        });
      });
    }
    if (btnFpTest && window.MES_WebAuthn) {
      btnFpTest.addEventListener('click', function () {
        var user = window.MES_Auth && window.MES_Auth.getCurrentUser();
        if (!user) { alert('로그인 후 이용하세요.'); return; }
        btnFpTest.disabled = true;
        btnFpTest.textContent = '인식 중...';
        window.MES_WebAuthn.authenticateCredential(user.user_id).then(function (r) {
          btnFpTest.disabled = false;
          btnFpTest.textContent = '지문 인식 테스트';
          alert(r.success ? '지문 인식에 성공했습니다.' : (r.message || '인식에 실패했습니다.'));
        });
      });
    }
    if (fpList) {
      fpList.addEventListener('click', function (e) {
        var btn = e.target && e.target.closest('.btn-remove-fp');
        if (!btn || !window.MES_WebAuthn) return;
        var id = btn.getAttribute('data-id');
        if (!id) return;
        if (!confirm('이 지문을 삭제하시겠습니까?')) return;
        window.MES_WebAuthn.removeCredentialById(parseInt(id, 10)).then(function () {
          refreshFingerprintSection();
        });
      });
    }
  }

  var btnLogout = document.getElementById('btnLogout');
  if (btnLogout) btnLogout.addEventListener('click', onLogout);

  function isF1Key(e) {
    if (!e) return false;
    if (e.key === 'F1') return true;
    var code = e.keyCode || e.which;
    return code === 112;
  }

  function onF1Help(e) {
    if (!isF1Key(e)) return;
    e.preventDefault();
    e.stopPropagation();
    var app = document.getElementById('appMain');
    if (!app || app.classList.contains('hidden')) return;
    try {
      var pathForHelp = currentPath || currentEntityPath || '';
      if (!pathForHelp) {
        var pageContent = document.getElementById('pageContent');
        if (pageContent) {
          pathForHelp = pageContent.dataset.currentPath || '';
          if (!pathForHelp) {
            var pathEl = pageContent.querySelector('.path');
            if (pathEl && pathEl.textContent) pathForHelp = pathEl.textContent.trim();
          }
        }
        if (!pathForHelp) pathForHelp = '/help';
      }
      showHelpPopup(pathForHelp);
    } catch (err) {
      try { showHelpPopup('/help'); } catch (e) { }
    }
  }

  document.addEventListener('keydown', onF1Help, true);
  window.addEventListener('keydown', onF1Help, true);
  if (document.body) document.body.addEventListener('keydown', onF1Help, true);
  window.MES_ShowHelp = function (path) {
    if (document.getElementById('appMain') && !document.getElementById('appMain').classList.contains('hidden')) {
      showHelpPopup(path || currentPath || '/help');
    } else {
      showHelpPopup('/help');
    }
  };

  window.MES_DB.ensureSeeded().then(function () {
    if (window.MES_Auth && window.MES_Auth.getCurrentUser()) {
      showAppMain();
      loadMenu().then(function () {
        loadPersonalize();
        initPersonalize();
      });
    } else {
      showLoginScreen();
      initLoginForm();
    }
  }).catch(function () {
    showLoginScreen();
    initLoginForm();
  });
})();
