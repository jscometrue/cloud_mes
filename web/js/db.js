/**
 * IndexedDB wrapper for JSCORP MES
 */
window.MES_DB = (function () {
  'use strict';
  const DB_NAME = 'kmchemical_mes';
  const DB_VERSION = 11;
  let db = null;

  const STORES = [
    { name: 'common_code', keyPath: ['code_group', 'code'] },
    { name: 'item_master', keyPath: 'item_cd' },
    { name: 'process_master', keyPath: 'process_cd' },
    { name: 'equipment_master', keyPath: 'equipment_cd' },
    { name: 'warehouse_master', keyPath: 'warehouse_cd' },
    { name: 'location_master', keyPath: ['warehouse_cd', 'location_cd'] },
    { name: 'putaway_strategy', keyPath: 'strategy_cd' },
    { name: 'putaway_rule', keyPath: 'id', autoIncrement: true },
    { name: 'partner_master', keyPath: 'partner_cd' },
    { name: 'quality_spec_master', keyPath: 'spec_cd' },
    { name: 'plant_master', keyPath: 'plant_cd' },
    { name: 'bom_master', keyPath: ['parent_item_cd', 'child_item_cd'] },
    { name: 'sales_order', keyPath: 'id', autoIncrement: true },
    { name: 'production_order', keyPath: 'id', autoIncrement: true },
    { name: 'production_result', keyPath: 'id', autoIncrement: true },
    { name: 'inspection_result', keyPath: 'id', autoIncrement: true },
    { name: 'defect_record', keyPath: 'id', autoIncrement: true },
    { name: 'corrective_action', keyPath: 'id', autoIncrement: true },
    { name: 'warehouse_transaction', keyPath: 'id', autoIncrement: true },
    { name: 'equipment_maintenance', keyPath: 'id', autoIncrement: true },
    { name: 'process_spec', keyPath: 'id', autoIncrement: true },
    { name: 'vehicle_master', keyPath: 'vehicle_cd' },
    { name: 'dispatch_order', keyPath: 'id', autoIncrement: true },
    { name: 'shipment', keyPath: 'id', autoIncrement: true },
    { name: 'users', keyPath: 'user_id' },
    { name: 'roles', keyPath: 'role_id' },
    { name: 'user_roles', keyPath: 'id', autoIncrement: true },
    { name: 'role_permission', keyPath: 'id', autoIncrement: true },
    { name: 'transaction_log', keyPath: 'id', autoIncrement: true },
    { name: 'code_standard', keyPath: ['code_group', 'code'] },
    { name: 'user_credentials', keyPath: 'id', autoIncrement: true },
    { name: 'integration_settings', keyPath: 'id', autoIncrement: true },
    { name: 'work_center_master', keyPath: 'work_center_cd' },
    { name: 'item_routing', keyPath: ['item_cd', 'process_cd'] },
    { name: 'equipment_runtime', keyPath: 'id', autoIncrement: true },
    { name: 'inspection_plan', keyPath: 'id', autoIncrement: true },
    { name: 'quality_hold', keyPath: 'id', autoIncrement: true },
    { name: 'calibration_master', keyPath: 'id', autoIncrement: true },
    { name: 'work_calendar', keyPath: 'cal_date' },
    { name: 'kpi_target', keyPath: ['period_type', 'period_key', 'kpi_code'] },
    { name: 'equipment_failure', keyPath: 'id', autoIncrement: true },
    { name: 'cycle_count_plan', keyPath: 'id', autoIncrement: true },
    { name: 'picking_list', keyPath: 'id', autoIncrement: true },
    { name: 'sop_master', keyPath: 'id', autoIncrement: true },
    { name: 'planning_scenario', keyPath: 'id', autoIncrement: true },
    { name: 'equipment_calendar', keyPath: 'id', autoIncrement: true },
    { name: 'pm_schedule', keyPath: 'id', autoIncrement: true },
    { name: 'spare_parts_master', keyPath: 'part_cd' },
    { name: 'spare_parts_stock', keyPath: 'id', autoIncrement: true },
    { name: 'audit_log', keyPath: 'id', autoIncrement: true },
    { name: 'electronic_signature', keyPath: 'id', autoIncrement: true },
    { name: 'container_master', keyPath: 'id', autoIncrement: true },
    { name: 'customs_log', keyPath: 'id', autoIncrement: true },
    { name: 'coa_template', keyPath: 'id', autoIncrement: true }
  ];

  function open() {
    return new Promise(function (resolve, reject) {
      if (db) {
        resolve(db);
        return;
      }
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onerror = function () { reject(req.error); };
      req.onsuccess = function () {
        db = req.result;
        resolve(db);
      };
      req.onupgradeneeded = function (e) {
        const database = e.target.result;
        STORES.forEach(function (s) {
          if (!database.objectStoreNames.contains(s.name)) {
            const opts = s.autoIncrement ? { keyPath: s.keyPath, autoIncrement: true } : { keyPath: s.keyPath };
            database.createObjectStore(s.name, opts);
          }
        });
      };
    });
  }

  function getAll(storeName) {
    return open().then(function (database) {
      return new Promise(function (resolve, reject) {
        const tx = database.transaction(storeName, 'readonly');
        const store = tx.objectStore(storeName);
        const req = store.getAll();
        req.onsuccess = function () { resolve(req.result || []); };
        req.onerror = function () { reject(req.error); };
      });
    });
  }

  function get(storeName, key) {
    return open().then(function (database) {
      return new Promise(function (resolve, reject) {
        const tx = database.transaction(storeName, 'readonly');
        const store = tx.objectStore(storeName);
        const req = store.get(key);
        req.onsuccess = function () { resolve(req.result); };
        req.onerror = function () { reject(req.error); };
      });
    });
  }

  function put(storeName, value) {
    return open().then(function (database) {
      return new Promise(function (resolve, reject) {
        const tx = database.transaction(storeName, 'readwrite');
        const store = tx.objectStore(storeName);
        const req = store.put(value);
        req.onsuccess = function () { resolve(req.result); };
        req.onerror = function () { reject(req.error); };
      });
    });
  }

  function remove(storeName, key) {
    return open().then(function (database) {
      return new Promise(function (resolve, reject) {
        const tx = database.transaction(storeName, 'readwrite');
        const store = tx.objectStore(storeName);
        const req = store.delete(key);
        req.onsuccess = function () { resolve(); };
        req.onerror = function () { reject(req.error); };
      });
    });
  }

  function count(storeName) {
    return open().then(function (database) {
      return new Promise(function (resolve, reject) {
        const tx = database.transaction(storeName, 'readonly');
        const store = tx.objectStore(storeName);
        const req = store.count();
        req.onsuccess = function () { resolve(req.result); };
        req.onerror = function () { reject(req.error); };
      });
    });
  }

  function seedFromJson(seed) {
    return open().then(function (database) {
      var chain = Promise.resolve();
      Object.keys(seed).forEach(function (storeName) {
        if (!database.objectStoreNames.contains(storeName)) return;
        var list = seed[storeName];
        if (!Array.isArray(list)) return;
        list.forEach(function (item) {
          chain = chain.then(function () { return put(storeName, item); });
        });
      });
      return chain;
    });
  }

  var SYSTEM_STORES = ['users', 'roles', 'user_roles', 'role_permission', 'code_standard', 'transaction_log', 'location_master', 'plant_master', 'bom_master', 'work_center_master', 'putaway_strategy', 'putaway_rule', 'inspection_result', 'defect_record', 'corrective_action', 'equipment_maintenance', 'process_spec', 'vehicle_master', 'dispatch_order', 'shipment'];

  function ensureSeeded() {
    return Promise.all(STORES.map(function (s) { return count(s.name); })).then(function (counts) {
      var allZero = counts.every(function (c) { return c === 0; });
      if (!allZero) return ensureSystemSeeded();
      return fetch('data/seed.json').then(function (r) { return r.json(); }).then(seedFromJson);
    }).catch(function () {
      return ensureSystemSeeded();
    });
  }

  function ensureSystemSeeded() {
    return fetch('data/seed.json').then(function (r) { return r.json(); }).then(function (seed) {
      var chain = Promise.resolve();
      SYSTEM_STORES.forEach(function (storeName) {
        if (!seed[storeName] || !Array.isArray(seed[storeName])) return;
        chain = chain.then(function () { return count(storeName); }).then(function (c) {
          if (c > 0) return;
          var list = seed[storeName];
          return list.reduce(function (p, item) {
            return p.then(function () { return put(storeName, item); });
          }, Promise.resolve());
        });
      });
      return chain;
    }).catch(function () {});
  }

  function addLog(entry) {
    var rec = {
      log_type: entry.log_type || 'TXN',
      user_id: entry.user_id || 'system',
      dt: entry.dt || new Date().toISOString().slice(0, 19).replace('T', ' '),
      menu_path: entry.menu_path || '',
      action: entry.action || '',
      detail: entry.detail || '',
      ip: entry.ip || ''
    };
    return put('transaction_log', rec);
  }

  function logAudit(storeName, recordKey, action, oldValue, newValue) {
    var userId = (typeof localStorage !== 'undefined' && localStorage.getItem('mes_user_id')) || '';
    return put('audit_log', {
      store_name: storeName,
      record_key: typeof recordKey === 'object' ? JSON.stringify(recordKey) : String(recordKey),
      action: action,
      old_value: oldValue != null ? JSON.stringify(oldValue) : '',
      new_value: newValue != null ? JSON.stringify(newValue) : '',
      user_id: userId,
      dt: new Date().toISOString()
    });
  }

  return {
    open: open,
    getAll: getAll,
    get: get,
    put: put,
    remove: remove,
    delete: remove,
    count: count,
    seedFromJson: seedFromJson,
    ensureSeeded: ensureSeeded,
    ensureSystemSeeded: ensureSystemSeeded,
    addLog: addLog,
    logAudit: logAudit
  };
})();
