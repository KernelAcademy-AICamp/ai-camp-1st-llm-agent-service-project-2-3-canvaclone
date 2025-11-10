/**
 * Improved Excel Export Utility
 * Properly extracts cell data including types, formulas, and rich text from Univer
 */

export async function exportToExcel(univerAPI: any) {
  try {
    if (!univerAPI) {
      console.error('UniverAPI not available');
      return;
    }

    const activeWorkbook = univerAPI.getActiveWorkbook();
    if (!activeWorkbook) {
      console.error('No active workbook');
      return;
    }

    const snapshot = activeWorkbook.getSnapshot();
    const sheets = snapshot.sheets || {};

    const XLSX = await import('xlsx');
    const wb = XLSX.utils.book_new();

    Object.keys(sheets).forEach((sheetId) => {
      const sheet = sheets[sheetId];
      const cellData = sheet.cellData || {};
      const sheetName = sheet.name || 'Sheet1';

      const data: any[][] = [];
      const rowCount = sheet.rowCount || 100;
      const columnCount = sheet.columnCount || 26;

      // Build complete 2D array with proper type handling
      for (let row = 0; row < rowCount; row++) {
        const rowData: any[] = [];
        for (let col = 0; col < columnCount; col++) {
          const cell = cellData[row]?.[col];

          if (!cell) {
            rowData.push('');
            continue;
          }

          // Extract value with proper type handling
          let value: any = '';

          // Handle formula cells
          if (cell.f) {
            value = cell.f;
          }
          // Handle regular value cells
          else if (cell.v !== undefined && cell.v !== null) {
            value = cell.v;

            // Type conversion based on cell type
            // t=1: String, t=2: Number, t=3: Boolean, t=4: Error
            if (cell.t === 2) {
              // Number type
              value = Number(value);
            } else if (cell.t === 1) {
              // String type
              value = String(value);
            } else if (cell.t === 3 || cell.t === 4) {
              // Boolean or other types
              value = Boolean(value);
            }
          }
          // Handle rich text cells
          else if (cell.p && cell.p.body && cell.p.body.dataStream) {
            value = cell.p.body.dataStream.replace(/\r/g, '');
          }

          rowData.push(value);
        }
        data.push(rowData);
      }

      // Remove trailing completely empty rows
      while (data.length > 0) {
        const lastRow = data[data.length - 1];
        const isEmpty = lastRow.every(cell =>
          cell === '' || cell === null || cell === undefined
        );
        if (!isEmpty) break;
        data.pop();
      }

      // Remove trailing empty columns from all rows
      if (data.length > 0) {
        let maxCol = 0;
        for (let row = 0; row < data.length; row++) {
          for (let col = data[row].length - 1; col >= 0; col--) {
            const cell = data[row][col];
            if (cell !== '' && cell !== null && cell !== undefined) {
              maxCol = Math.max(maxCol, col + 1);
              break;
            }
          }
        }
        // Trim all rows to maxCol
        data.forEach(row => row.splice(maxCol));
      }

      // Create worksheet with proper options
      const ws = XLSX.utils.aoa_to_sheet(data, {
        cellDates: true,
        dateNF: 'yyyy-mm-dd'
      });

      // Apply column widths from Univer if available
      if (sheet.columnData) {
        const wscols: any[] = [];
        Object.keys(sheet.columnData).forEach(colIndex => {
          const colData = sheet.columnData[colIndex];
          if (colData.w) {
            wscols[Number(colIndex)] = { wch: Math.round(colData.w / 7) };
          }
        });
        if (wscols.length > 0) {
          ws['!cols'] = wscols;
        }
      }

      // Apply row heights from Univer if available
      if (sheet.rowData) {
        const wsrows: any[] = [];
        Object.keys(sheet.rowData).forEach(rowIndex => {
          const rowData = sheet.rowData[rowIndex];
          if (rowData.h) {
            wsrows[Number(rowIndex)] = { hpt: rowData.h };
          }
        });
        if (wsrows.length > 0) {
          ws['!rows'] = wsrows;
        }
      }

      XLSX.utils.book_append_sheet(wb, ws, sheetName);
    });

    // Generate Excel file
    const wbout = XLSX.write(wb, {
      bookType: 'xlsx',
      type: 'array',
      cellDates: true
    });

    // Create download link
    const blob = new Blob([wbout], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `workbook-${Date.now()}.xlsx`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    console.log('Excel export completed successfully');
  } catch (error) {
    console.error('Excel export failed:', error);
    throw error;
  }
}
