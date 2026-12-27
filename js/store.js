/* ============================================================
   赭山府 · 数据层
   所有数据只存在本机浏览器：状态存 IndexedDB，图片/照片存 Blob。
   不经过服务器上传，所以图纸多大都不受服务器限制。
   ============================================================ */
(function (global) {
  'use strict';

  var DB_NAME = 'zheshanfu';
  var DB_VER = 1;
  var db = null;
  var urlCache = new Map();

  function open() {
    return new Promise(function (resolve, reject) {
      var req = indexedDB.open(DB_NAME, DB_VER);
      req.onupgradeneeded = function (e) {
        var d = e.target.result;
        if (!d.objectStoreNames.contains('kv')) d.createObjectStore('kv');
        if (!d.objectStoreNames.contains('media')) d.createObjectStore('media', { keyPath: 'id' });
      };
      req.onsuccess = function () { db = req.result; resolve(db); };
      req.onerror = function () { reject(req.error); };
    });
  }

  function tx(store, mode) {
    return db.transaction(store, mode).objectStore(store);
  }

  function reqP(request) {
    return new Promise(function (resolve, reject) {
      request.onsuccess = function () { resolve(request.result); };
      request.onerror = function () { reject(request.error); };
    });
  }

  function uid(prefix) {
    return (prefix || 'id') + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  }

  /* ---------------- 状态 ---------------- */

  function seedState() {
    var now = Date.now();
    return {
      meta: {
        project: '赭山府 · 家庭设计',
        client: '枫先生',
        designer: '赭山府设计所',
        currency: '¥',
        updatedAt: now
      },
      floorplans: [
        {
          id: uid('fp'), name: '云顶叠院 · A户型', layout: '四室两厅三卫',
          area: 168, price: 2850000, orientation: '南', floor: '三层',
          tags: ['主卧套房', '双阳台', '独立书房'],
          notes: '起居厅挑高 4.2 米，南向双阳台串联客厅与主卧。',
          images: [], fields: [{ k: '得房率', v: '82%' }, { k: '交付标准', v: '毛坯 + 定制柜体' }],
          createdAt: now
        },
        {
          id: uid('fp'), name: '溪岸平层 · B户型', layout: '三室两厅两卫',
          area: 128, price: 1980000, orientation: '东南', floor: '八层',
          tags: ['横厅', '厨房带阳台'],
          notes: '紧凑横厅布局，客餐厅一体，承重墙不动。',
          images: [], fields: [{ k: '车位', v: '2 个' }],
          createdAt: now
        },
        {
          id: uid('fp'), name: '岭上合院 · C户型', layout: '五室三厅',
          area: 236, price: 4680000, orientation: '南北', floor: '一层 + 阁楼',
          tags: ['带院', '中西厨', '双套房'],
          notes: '首层带前院与独立中西厨，阁楼做整面天窗书房。',
          images: [], fields: [{ k: '庭院', v: '38㎡' }],
          createdAt: now
        }
      ],
      furniture: [
        {
          id: uid('fu'), name: '客厅', cats: [
            {
              id: uid('cat'), name: '沙发茶几', items: [
                { id: uid('it'), name: '云栖意式真皮沙发', brand: '顾家', spec: '3200×980×780mm', price: 26800, qty: 1, color: '焦糖棕', note: '贵妃位可拆洗', images: [], fields: [] },
                { id: uid('it'), name: '岩板长茶几', brand: '林氏木业', spec: '1400×700×380mm', price: 3600, qty: 1, color: '赭石纹', note: '', images: [], fields: [] }
              ]
            },
            {
              id: uid('cat'), name: '电视影音', items: [
                { id: uid('it'), name: '85 寸 Mini LED 电视', brand: 'TCL', spec: '1440×830×70mm', price: 12999, qty: 1, color: '黑', note: '壁挂', images: [], fields: [] }
              ]
            },
            {
              id: uid('cat'), name: '水景', items: [
                { id: uid('it'), name: '客厅生态鱼缸', brand: '定制', spec: '1800×600×800mm', price: 12800, qty: 1, color: '超白玻璃', note: '含过滤与照明，底柜哑光赭红', images: [], fields: [] }
              ]
            }
          ]
        },
        {
          id: uid('fu'), name: '主卧', cats: [
            {
              id: uid('cat'), name: '床与床垫', items: [
                { id: uid('it'), name: '实木软包床', brand: '源氏木语', spec: '2000×1800mm', price: 7800, qty: 1, color: '胡桃色', note: '', images: [], fields: [] }
              ]
            },
            {
              id: uid('cat'), name: '窗帘布艺', items: [
                { id: uid('it'), name: '双层遮光窗帘', brand: '摩力克', spec: '高 2800mm', price: 4200, qty: 2, color: '砂金', note: '客厅与主卧各一', images: [], fields: [] }
              ]
            }
          ]
        },
        {
          id: uid('fu'), name: '卫浴', cats: [
            {
              id: uid('cat'), name: '日用细物', items: [
                { id: uid('it'), name: '电动牙刷', brand: 'Oral-B', spec: '', price: 399, qty: 2, color: '白', note: '家庭装', images: [], fields: [] },
                { id: uid('it'), name: '竹盐牙膏', brand: '冷酸灵', spec: '120g', price: 19.9, qty: 6, color: '', note: '常备', images: [], fields: [] }
              ]
            }
          ]
        }
      ],
      parking: [
        {
          id: uid('pk'), name: '地下一层 · B区', cols: 4, rows: 3, aisle: 6.0,
          cellW: 2.5, cellL: 5.3, gate: '电梯厅侧',
          spots: [
            { id: uid('sp'), no: 'B-01', type: '产权', price: 280000, rent: 0, status: 'free', note: '靠柱', images: [], fields: [] },
            { id: uid('sp'), no: 'B-02', type: '产权', price: 280000, rent: 0, status: 'sold', note: '', images: [], fields: [] },
            { id: uid('sp'), no: 'B-03', type: '租赁', price: 0, rent: 600, status: 'rent', note: '月租', images: [], fields: [] },
            { id: uid('sp'), no: 'B-04', type: '产权', price: 260000, rent: 0, status: 'free', note: '临通道口', images: [], fields: [] }
          ]
        }
      ]
    };
  }

  var state = null;

  function load() {
    if (state) return Promise.resolve(state);
    return open().then(function () {
      return reqP(tx('kv', 'readonly').get('state'));
    }).then(function (saved) {
      state = saved || seedState();
      if (!saved) return save();
      return state;
    });
  }

  function save() {
    if (!state) return Promise.resolve();
    state.meta.updatedAt = Date.now();
    return open().then(function () {
      return reqP(tx('kv', 'readwrite').put(state, 'state'));
    });
  }

  /* ---------------- 媒体（图片 / 照片） ---------------- */

  function addMedia(file) {
    return open().then(function () {
      var rec = {
        id: uid('m'), name: file.name || '未命名',
        type: file.type || 'application/octet-stream',
        size: file.size || 0, blob: file, addedAt: Date.now()
      };
      return reqP(tx('media', 'readwrite').put(rec)).then(function () { return rec.id; });
    });
  }

  function getMedia(id) {
    if (!id) return Promise.resolve(null);
    return open().then(function () {
      return reqP(tx('media', 'readonly').get(id));
    });
  }

  function mediaURL(id) {
    if (!id) return Promise.resolve(null);
    if (urlCache.has(id)) return Promise.resolve(urlCache.get(id));
    return getMedia(id).then(function (rec) {
      if (!rec) return null;
      var url = URL.createObjectURL(rec.blob);
      urlCache.set(id, url);
      return url;
    });
  }

  function delMedia(id) {
    if (!id) return Promise.resolve();
    if (urlCache.has(id)) { URL.revokeObjectURL(urlCache.get(id)); urlCache.delete(id); }
    return open().then(function () {
      return reqP(tx('media', 'readwrite').delete(id));
    });
  }

  function mediaStats() {
    return open().then(function () {
      return reqP(tx('media', 'readonly').getAll());
    }).then(function (all) {
      var size = 0, count = (all || []).length;
      (all || []).forEach(function (r) { size += r.size || 0; });
      return { count: count, size: size };
    });
  }

  global.Store = {
    load: load, save: save, uid: uid,
    get state() { return state; },
    set state(v) { state = v; },
    seed: seedState,
    addMedia: addMedia, getMedia: getMedia, mediaURL: mediaURL, delMedia: delMedia, mediaStats: mediaStats
  };
})(window);
