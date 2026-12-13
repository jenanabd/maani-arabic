/**
 * Tallies the Maani Pioneers discovery form by language segment.
 *
 * How to use:
 * 1. Open the "Maani Pioneers: discovery responses" sheet.
 * 2. Extensions → Apps Script. Paste this file and save.
 * 3. Run tallyResponses. It writes (or rewrites) a "Tally" tab.
 *
 * Opportunity = importance + max(importance - satisfaction, 0), using averages.
 */
function tallyResponses() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var src = ss.getSheets().filter(function (s) {
    return s.getLastRow() > 0 && s.getRange(1, 1).getValue() === 'Timestamp';
  })[0];
  if (!src || src.getLastRow() < 2) throw new Error('No responses found yet.');

  var data = src.getDataRange().getValues();
  var headers = data[0];
  var rows = data.slice(1);

  function col(prefix) {
    for (var i = 0; i < headers.length; i++) {
      if (String(headers[i]).indexOf(prefix) === 0) return i;
    }
    return -1;
  }
  function gridCols(prefix) {
    var out = {};
    headers.forEach(function (h, i) {
      h = String(h);
      if (h.indexOf(prefix) === 0) {
        var m = h.match(/\[(.*)\]\s*$/);
        if (m) out[m[1]] = i;
      }
    });
    return out;
  }

  var C = {
    firstLang: col('What is your first language?'),
    readLang: col('Which language do you read most comfortably?'),
    english: col('How comfortable are you learning from material in English?'),
    understand: col('When you recite Al-Fatiha'),
    tried: col('Have you ever tried to learn Arabic'),
    bayyinah: col('Have you used or heard of Bayyinah'),
    call: col('Could we talk for 10 minutes')
  };
  var IMP = gridCols('How IMPORTANT is each of these to you?');
  var SAT = gridCols('How well can you do each of these TODAY?');
  var needs = Object.keys(IMP);

  function avg(list) {
    var nums = list.map(Number).filter(function (n) { return !isNaN(n) && n > 0; });
    if (!nums.length) return '';
    return Math.round(nums.reduce(function (a, b) { return a + b; }, 0) / nums.length * 100) / 100;
  }
  function count(list, value) {
    return list.filter(function (v) { return v === value; }).length;
  }

  // Segments: everyone, everyone whose first language is not English/Arabic, then each first language.
  var segments = [['All respondents', rows]];
  segments.push(['First language not English or Arabic', rows.filter(function (r) {
    var l = String(r[C.firstLang]);
    return l !== 'English' && l !== 'Arabic';
  })]);
  var langs = {};
  rows.forEach(function (r) { var l = String(r[C.firstLang]) || '(blank)'; (langs[l] = langs[l] || []).push(r); });
  Object.keys(langs).sort(function (a, b) { return langs[b].length - langs[a].length; })
    .forEach(function (l) { segments.push(['First language: ' + l, langs[l]]); });

  var out = [];
  out.push(['Tally generated ' + new Date().toLocaleString(), '', '', '', '', '']);
  out.push(['', '', '', '', '', '']);

  // Overview by language
  out.push(['OVERVIEW BY FIRST LANGUAGE', 'n', 'English comfort avg (1-5)', 'Tried & stopped', 'Used Bayyinah', 'Open to a call']);
  Object.keys(langs).sort(function (a, b) { return langs[b].length - langs[a].length; }).forEach(function (l) {
    var rs = langs[l];
    out.push([
      l, rs.length,
      avg(rs.map(function (r) { return r[C.english]; })),
      count(rs.map(function (r) { return r[C.tried]; }), 'Yes, and I stopped'),
      count(rs.map(function (r) { return r[C.bayyinah]; }), 'I have used it'),
      count(rs.map(function (r) { return r[C.call]; }), 'Yes')
    ]);
  });
  out.push(['', '', '', '', '', '']);

  // Needs per segment
  segments.forEach(function (seg) {
    var name = seg[0], rs = seg[1];
    if (!rs.length) return;
    out.push([name.toUpperCase() + '  (n=' + rs.length + ')', 'Importance avg', 'Satisfaction avg', 'Opportunity', 'Gap (I-S)', '']);
    var lines = needs.map(function (need) {
      var i = avg(rs.map(function (r) { return r[IMP[need]]; }));
      var s = SAT[need] === undefined ? '' : avg(rs.map(function (r) { return r[SAT[need]]; }));
      var opp = (i === '' || s === '') ? '' : Math.round((i + Math.max(i - s, 0)) * 100) / 100;
      var gap = (i === '' || s === '') ? '' : Math.round((i - s) * 100) / 100;
      return [need, i, s, opp, gap, ''];
    });
    lines.sort(function (a, b) { return (b[3] || 0) - (a[3] || 0); });
    out = out.concat(lines);
    out.push(['', '', '', '', '', '']);
  });

  var tally = ss.getSheetByName('Tally') || ss.insertSheet('Tally');
  tally.clear();
  tally.getRange(1, 1, out.length, 6).setValues(out);
  tally.autoResizeColumn(1);
  ss.setActiveSheet(tally);
}
