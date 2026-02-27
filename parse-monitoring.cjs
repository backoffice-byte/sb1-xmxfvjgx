const XLSX = require('xlsx');
const workbook = XLSX.readFile('/tmp/cc-agent/61659523/project/data/manual_monitoria_hag_.xlsx');

workbook.SheetNames.forEach(sheetName => {
  console.log('\n========================================');
  console.log('SHEET:', sheetName);
  console.log('========================================');
  const sheet = workbook.Sheets[sheetName];
  const data = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });

  let currentSection = '';
  let currentCategory = '';

  data.forEach((row, idx) => {
    const firstCol = String(row[0] || '');
    if (firstCol.includes('FALHAS NÃO CRÍTICAS') || firstCol.includes('FALHAS NAO CRITICAS')) {
      currentSection = 'nao_critica';
      console.log('\n--- FALHAS NÃO CRÍTICAS ---');
    } else if (firstCol.includes('FALHAS') && firstCol.includes('CRÍTICAS') && firstCol.indexOf('NÃO') === -1 && firstCol.indexOf('NAO') === -1) {
      currentSection = 'critica';
      console.log('\n--- FALHAS CRÍTICAS ---');
    } else if (currentSection && row[0] === 'Categoria' && row[1] === 'Item') {
      // Header row, skip
    } else if (currentSection && row[0] && row[1] && row[2] && row[3]) {
      // Data row
      if (row[0] !== currentCategory && String(row[0]).trim() !== '') {
        currentCategory = row[0];
        console.log('\n  CATEGORIA:', currentCategory);
      }
      console.log('    Item:', row[1]);
      console.log('      Descrição:', String(row[2]).substring(0, 100));
      console.log('      Peso:', row[3]);
      console.log('      Parcial:', row[4]);
    }
  });
});
