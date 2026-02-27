/**
 * WMS 공통 로직: 재고 집계, FIFO 할당 등
 */
window.MES_WMS = (function () {
  'use strict';

  function aggregateStock(rows) {
    var agg = {};
    (rows || []).forEach(function (r) {
      var sign = (r.transaction_type === 'IN' || r.transaction_type === 'INBOUND' || r.transaction_type === '입고') ? 1 : -1;
      var dt = (r.transaction_dt || '').toString();
      var key = (r.warehouse_cd || '') + '|' + (r.item_cd || '') + '|' + (r.lot_no || '') + '|' + (r.location_cd || '');
      if (!agg[key]) {
        agg[key] = {
          warehouse_cd: r.warehouse_cd || '',
          item_cd: r.item_cd || '',
          lot_no: r.lot_no || '',
          location_cd: r.location_cd || '',
          qty: 0,
          first_in_dt: dt || ''
        };
      }
      agg[key].qty += (Number(r.qty) || 0) * sign;
      if (sign > 0 && (!agg[key].first_in_dt || dt < agg[key].first_in_dt)) {
        agg[key].first_in_dt = dt;
      }
    });
    return Object.keys(agg).map(function (k) { return agg[k]; }).filter(function (r) { return r.qty !== 0; });
  }

  /**
   * 특정 창고·품목의 LOT별 재고 (FIFO용)
   */
  function getAvailableLots(warehouse_cd, item_cd) {
    return window.MES_DB.getAll('warehouse_transaction').then(function (rows) {
      var stock = aggregateStock(rows).filter(function (r) {
        return (!warehouse_cd || r.warehouse_cd === warehouse_cd) &&
               (!item_cd || r.item_cd === item_cd) &&
               r.qty > 0;
      });
      stock.sort(function (a, b) {
        return (a.first_in_dt || '').localeCompare(b.first_in_dt || '');
      });
      return stock;
    });
  }

  /**
   * 특정 창고 전체의 LOT별 재고 (실사 등)
   */
  function getStockForWarehouse(warehouse_cd) {
    return window.MES_DB.getAll('warehouse_transaction').then(function (rows) {
      var stock = aggregateStock(rows).filter(function (r) {
        return (!warehouse_cd || r.warehouse_cd === warehouse_cd);
      });
      stock.sort(function (a, b) {
        if ((a.item_cd || '') !== (b.item_cd || '')) {
          return (a.item_cd || '').localeCompare(b.item_cd || '');
        }
        if ((a.lot_no || '') !== (b.lot_no || '')) {
          return (a.lot_no || '').localeCompare(b.lot_no || '');
        }
        return (a.location_cd || '').localeCompare(b.location_cd || '');
      });
      return stock;
    });
  }

  /**
   * 단일 LOT 기반 FIFO: 가장 오래된 LOT 1개만 선택
   */
  function pickSingleLotByFifo(warehouse_cd, item_cd) {
    return getAvailableLots(warehouse_cd, item_cd).then(function (lots) {
      return lots.length ? lots[0] : null;
    });
  }

  return {
    aggregateStock: aggregateStock,
    getAvailableLots: getAvailableLots,
    getStockForWarehouse: getStockForWarehouse,
    pickSingleLotByFifo: pickSingleLotByFifo
  };
})();

