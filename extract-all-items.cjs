const XLSX = require('xlsx');
const fs = require('fs');
const workbook = XLSX.readFile('/tmp/cc-agent/61659523/project/data/manual_monitoria_hag_.xlsx');

const allForms = {};

workbook.SheetNames.forEach(sheetName => {
  const sheet = workbook.Sheets[sheetName];
  const data = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });

  let currentSection = '';
  let currentCategory = '';
  const items = [];

  data.forEach((row, idx) => {
    const firstCol = String(row[0] || '');

    if (firstCol.includes('FALHAS NÃO CRÍTICAS') || firstCol.includes('FALHAS NAO CRITICAS')) {
      currentSection = 'nao_critica';
    } else if (firstCol.includes('FALHAS') && firstCol.includes('CRÍTICAS') && firstCol.indexOf('NÃO') === -1 && firstCol.indexOf('NAO') === -1) {
      currentSection = 'critica';
    } else if (currentSection && row[0] === 'Categoria' && row[1] === 'Item') {
      // Header row, skip
    } else if (currentSection && row[1] && row[2] && row[3]) {
      // Data row with item
      const category = String(row[0]).trim() || currentCategory;
      if (category) {
        currentCategory = category;
      }

      items.push({
        section: currentSection,
        category: currentCategory,
        item: String(row[1]).trim(),
        description: String(row[2]).trim(),
        weight: Number(row[3]) || 0,
        partial: String(row[4]).trim()
      });
    }
  });

  allForms[sheetName] = items;
});

console.log(JSON.stringify(allForms, null, 2));
