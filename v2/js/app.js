// ===== 一加手机对比站 · 主逻辑 =====

// 参数列的配置
const SPEC_KEYS = [
  { key: 'model', label: '型号' },
  { key: 'en', label: '英文名' },
  { key: 'date', label: '发布时间' },
  { key: 'series', label: '系列' },
  { key: 'soc', label: '处理器' },
  { key: 'cpu', label: 'CPU' },
  { key: 'gpu', label: 'GPU' },
  { key: 'ram', label: '内存' },
  { key: 'storage', label: '存储' },
  { key: 'display', label: '屏幕' },
  { key: 'refresh', label: '刷新率' },
  { key: 'rear', label: '后置相机' },
  { key: 'front', label: '前置相机' },
  { key: 'battery', label: '电池' },
  { key: 'charge', label: '有线充电' },
  { key: 'wireless', label: '无线充电' },
  { key: 'os', label: '系统' },
  { key: 'weight', label: '重量' },
  { key: 'dim', label: '尺寸' },
  { key: 'material', label: '材质/颜色' },
];

function getSeries(p) {
  return p.series || '其他';
}

const SERIES = [...new Set(PHONES.map(getSeries))];

// ===== 状态 =====
let currentFilter = '';
let selected = [];

// 选中的机型 ID（A / B）
let selectedA = '';
let selectedB = '';

// ===== 可搜索下拉组件 =====
// 存储已创建的实例，便于全局访问
const ssInstances = {};

function createSearchSelect(side) {
  // side: 'A' or 'B'
  var input = document.getElementById('ssInput' + side);
  var dropdown = document.getElementById('ssDropdown' + side);
  var isOpen = false;
  var filterText = '';
  var highlightedIdx = -1;
  var currentResults = [];

  function getResults(query) {
    var q = query.toLowerCase().trim();
    if (!q) return PHONES.slice(0, 50); // 空搜索显示前50个
    return PHONES.filter(function (p) {
      var txt = (p.model + ' ' + p.en + ' ' + p.soc + ' ' + p.series).toLowerCase();
      return txt.indexOf(q) !== -1;
    }).slice(0, 80); // 最多显示80个
  }

  function highlightMatch(text, query) {
    if (!query.trim()) return text;
    var q = query.trim().toLowerCase();
    var idx = text.toLowerCase().indexOf(q);
    if (idx === -1) return text;
    return text.slice(0, idx) + '<em>' + text.slice(idx, idx + q.length) + '</em>' + text.slice(idx + q.length);
  }

  function renderDropdown() {
    if (!isOpen) {
      dropdown.classList.remove('open');
      dropdown.innerHTML = '';
      return;
    }

    var results = getResults(filterText);
    currentResults = results;

    if (results.length === 0) {
      dropdown.innerHTML = '<div class="ss-no-result">未找到匹配机型</div>';
      dropdown.classList.add('open');
      return;
    }

    var selectedId = side === 'A' ? selectedA : selectedB;

    dropdown.innerHTML = results.map(function (p, i) {
      var isSelected = (p.id === selectedId);
      var hl = function (txt) { return highlightMatch(txt, filterText); };
      return (
        '<div class="ss-item' +
          (i === highlightedIdx ? ' highlighted' : '') +
          (isSelected ? ' selected' : '') +
          '" data-index="' + i + '" data-id="' + p.id + '" onclick="ssInstances.' + side + '.selectItem(' + i + ')">' +
          '<div><span class="ss-name">' + hl(p.model) + '</span>' +
          '<span class="ss-series">' + p.series + '</span></div>' +
          '<span class="ss-meta">' + p.soc + ' · ' + p.date + '</span>' +
        '</div>'
      );
    }).join('');

    dropdown.classList.add('open');
    // 滚动到高亮项
    var hlEl = dropdown.querySelector('.highlighted');
    if (hlEl) hlEl.scrollIntoView({ block: 'nearest' });
  }

  function selectItem(index) {
    var results = getResults(filterText);
    var p = results[index];
    if (!p) return;

    if (side === 'A') {
      selectedA = p.id;
    } else {
      selectedB = p.id;
    }

    input.value = p.model + ' (' + p.date + ')';
    input.classList.add('has-value');
    closeDropdown();
    updateCompareBtn();
  }

  function openDropdown() {
    isOpen = true;
    highlightedIdx = -1;
    renderDropdown();
  }

  function closeDropdown() {
    isOpen = false;
    dropdown.classList.remove('open');
  }

  function toggleDropdown() {
    if (isOpen) {
      closeDropdown();
    } else {
      openDropdown();
    }
  }

  function clearSelection() {
    if (side === 'A') {
      selectedA = '';
    } else {
      selectedB = '';
    }
    input.value = '';
    input.classList.remove('has-value');
    filterText = '';
    closeDropdown();
    updateCompareBtn();
  }

  // 键盘导航
  function handleKeydown(e) {
    var results = getResults(filterText);
    if (results.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      highlightedIdx = Math.min(highlightedIdx + 1, results.length - 1);
      renderDropdown();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      highlightedIdx = Math.max(highlightedIdx - 1, 0);
      renderDropdown();
    } else if (e.key === 'Enter' && highlightedIdx >= 0) {
      e.preventDefault();
      selectItem(highlightedIdx);
    } else if (e.key === 'Escape') {
      closeDropdown();
    }
  }

  // 输入事件
  input.addEventListener('input', function () {
    filterText = input.value;
    highlightedIdx = -1;
    if (!isOpen) isOpen = true;
    renderDropdown();
  });

  input.addEventListener('focus', function () {
    openDropdown();
  });

  input.addEventListener('keydown', handleKeydown);

  // 点击外部关闭
  document.addEventListener('click', function (e) {
    var container = document.getElementById('ss' + side);
    if (container && !container.contains(e.target)) {
      closeDropdown();
    }
  });

  var instance = {
    selectItem: selectItem,
    clearSelection: clearSelection,
    refresh: function () {
      // 如果当前有选中，更新输入框显示
      var sid = side === 'A' ? selectedA : selectedB;
      if (sid) {
        var p = PHONES.find(function (x) { return x.id === sid; });
        if (p) {
          input.value = p.model + ' (' + p.date + ')';
          input.classList.add('has-value');
        }
      }
    }
  };

  ssInstances[side] = instance;
  return instance;
}

// ===== 初始化 =====
document.addEventListener('DOMContentLoaded', function () {
  // 渲染筛选标签
  var ft = document.getElementById('filterTabs');
  ft.innerHTML =
    '<span class="filter-tab active" data-s="" onclick="setFilter(\'\')">全部</span>' +
    SERIES.map(function (s) {
      return '<span class="filter-tab" data-s="' + s + '" onclick="setFilter(\'' + s + '\')">' + s + '</span>';
    }).join('');

  // 创建可搜索下拉
  createSearchSelect('A');
  createSearchSelect('B');

  renderGrid();
  document.getElementById('search').addEventListener('input', renderGrid);

  document.getElementById('detailModal').onclick = function (e) {
    if (e.target === this) closeModal();
  };
});

// ===== 筛选 =====
function setFilter(s) {
  currentFilter = s;
  document.querySelectorAll('.filter-tab').forEach(function (el) {
    el.classList.toggle('active', el.dataset.s === s);
  });
  renderGrid();
}

// ===== 获取过滤后的列表 =====
function getFiltered() {
  var q = document.getElementById('search').value.toLowerCase();
  return PHONES.filter(function (p) {
    if (currentFilter && getSeries(p) !== currentFilter) return false;
    if (q) {
      var txt = (p.model + p.en + p.soc + p.series).toLowerCase();
      if (txt.indexOf(q) === -1) return false;
    }
    return true;
  });
}

// ===== 渲染卡片网格 =====
function renderGrid() {
  var list = getFiltered();
  var grid = document.getElementById('phoneGrid');
  var info = document.getElementById('countInfo');
  info.textContent = '共 ' + PHONES.length + ' 款机型 · 当前筛选 ' + list.length + ' 款';

  grid.innerHTML = list.map(function (p) {
    var isSel = selected.indexOf(p.id) !== -1;
    return (
      '<div class="phone-card ' + (isSel ? 'selected' : '') + '" onclick="toggleSelect(\'' + p.id + '\')">' +
        '<div class="badge">' + p.series + '</div>' +
        '<h3>' + p.model + '</h3>' +
        '<div class="series-tag">' + p.en + ' · ' + p.date + '</div>' +
        '<div class="spec-row"><span class="spec-label">处理器</span><span class="spec-value">' + p.soc + '</span></div>' +
        '<div class="spec-row"><span class="spec-label">内存/存储</span><span class="spec-value">' + p.ram + ' / ' + p.storage + '</span></div>' +
        '<div class="spec-row"><span class="spec-label">屏幕</span><span class="spec-value">' + p.display + '</span></div>' +
        '<div class="spec-row"><span class="spec-label">电池</span><span class="spec-value">' + p.battery + ' · ' + p.charge + '</span></div>' +
        '<div class="spec-row"><span class="spec-label">后摄</span><span class="spec-value">' + p.rear + '</span></div>' +
        '<button class="specs-btn" onclick="event.stopPropagation();showDetail(\'' + p.id + '\')">查看完整参数</button>' +
      '</div>'
    );
  }).join('');

  updateCompareBtn();
}

// ===== 选择卡片（最多2个） =====
function toggleSelect(id) {
  var idx = selected.indexOf(id);
  if (idx >= 0) {
    selected.splice(idx, 1);
  } else {
    if (selected.length >= 2) selected.shift();
    selected.push(id);
  }
  renderGrid();
}

// ===== 校验对比按钮 =====
function updateCompareBtn() {
  document.getElementById('btnCompare').disabled = !(selectedA && selectedB);
}

// ===== 执行对比 =====
function doCompare() {
  if (!selectedA || !selectedB) return;

  var pa = PHONES.find(function (p) { return p.id === selectedA; });
  var pb = PHONES.find(function (p) { return p.id === selectedB; });
  if (!pa || !pb) return;

  var panel = document.getElementById('comparePanel');
  panel.classList.add('active');

  var rows = SPEC_KEYS.map(function (sk) {
    var va = pa[sk.key] || '—';
    var vb = pb[sk.key] || '—';
    var isDiff = va !== vb;
    return (
      '<tr class="' + (isDiff ? 'diff-row' : '') + '">' +
        '<td class="label-cell">' + sk.label + '</td>' +
        '<td class="' + (isDiff ? 'diff' : '') + '">' + va + (isDiff ? '<span class="diff-indicator">≠</span>' : '') + '</td>' +
        '<td class="' + (isDiff ? 'diff' : '') + '">' + vb + (isDiff ? '<span class="diff-indicator">≠</span>' : '') + '</td>' +
      '</tr>'
    );
  }).join('');

  panel.innerHTML =
    '<table class="compare-table">' +
      '<thead><tr><th>参数</th><th>' + pa.model + '</th><th>' + pb.model + '</th></tr></thead>' +
      '<tbody>' + rows + '</tbody>' +
    '</table>';

  panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// ===== 清除对比 =====
function clearCompare() {
  selectedA = '';
  selectedB = '';
  if (ssInstances.A) ssInstances.A.clearSelection();
  if (ssInstances.B) ssInstances.B.clearSelection();
  document.getElementById('comparePanel').classList.remove('active');
  document.getElementById('comparePanel').innerHTML = '';
  updateCompareBtn();
  selected = [];
  renderGrid();
}

// ===== 打开详情弹窗 =====
function showDetail(id) {
  var p = PHONES.find(function (x) { return x.id === id; });
  if (!p) return;

  var body = document.getElementById('modalBody');
  body.innerHTML =
    '<h2>' + p.model + ' <span style="font-size:14px;color:var(--muted);font-weight:400">' + p.en + '</span></h2>' +
    '<div class="spec-grid">' +
      SPEC_KEYS.map(function (sk) {
        return (
          '<div class="spec-item">' +
            '<div class="spec-label">' + sk.label + '</div>' +
            '<div class="spec-value">' + (p[sk.key] || '—') + '</div>' +
          '</div>'
        );
      }).join('') +
    '</div>';

  document.getElementById('detailModal').classList.add('open');
}

// ===== 关闭详情弹窗 =====
function closeModal() {
  document.getElementById('detailModal').classList.remove('open');
}
