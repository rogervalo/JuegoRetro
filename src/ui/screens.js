(function (root, factory) {
  'use strict';
  var api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  } else {
    root.JuegoIA = root.JuegoIA || {};
    root.JuegoIA.screens = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  function createScreens(options) {
    var doc = options.document || document;

    function clear(tbody) {
      while (tbody.firstChild) tbody.removeChild(tbody.firstChild);
    }

    function addCell(row, text, className) {
      var cell = doc.createElement('td');
      cell.textContent = String(text);
      if (className) cell.className = className;
      row.appendChild(cell);
    }

    function renderRows(tbody, entries, highlightIndex) {
      if (!tbody) return;
      clear(tbody);
      if (!entries || entries.length === 0) {
        var emptyRow = doc.createElement('tr');
        var emptyCell = doc.createElement('td');
        emptyCell.colSpan = 4;
        emptyCell.className = 'scores__empty';
        emptyCell.textContent = 'Aún no hay puntuaciones';
        emptyRow.appendChild(emptyCell);
        tbody.appendChild(emptyRow);
        return;
      }
      for (var i = 0; i < entries.length; i += 1) {
        var row = doc.createElement('tr');
        if (i === highlightIndex) row.className = 'score-row--new';
        addCell(row, i + 1);
        addCell(row, entries[i].score, 'scores__score');
        addCell(row, entries[i].wave);
        addCell(row, entries[i].date);
        tbody.appendChild(row);
      }
    }

    function showStart(entries) {
      renderRows(options.startScores, entries, -1);
      options.startScreen.classList.remove('hidden');
      options.gameoverScreen.classList.add('hidden');
    }

    function showGameOver(state, result) {
      options.finalScore.textContent = String(state.score);
      renderRows(options.finalScores, result.entries, result.highlightIndex);
      if (options.finalNote) {
        options.finalNote.textContent = result.highlightIndex >= 0
          ? '¡Nuevo top 5!'
          : 'No entró en el top 5';
      }
      options.gameoverScreen.classList.remove('hidden');
      options.startScreen.classList.add('hidden');
    }

    function hideAll() {
      options.startScreen.classList.add('hidden');
      options.gameoverScreen.classList.add('hidden');
    }

    function bindActions(onStart, onRestart) {
      options.startButton.addEventListener('click', onStart);
      options.restartButton.addEventListener('click', onRestart);
    }

    return {
      showStart: showStart,
      showGameOver: showGameOver,
      hideAll: hideAll,
      bindActions: bindActions
    };
  }

  return { createScreens: createScreens };
});
