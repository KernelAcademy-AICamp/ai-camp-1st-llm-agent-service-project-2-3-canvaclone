/**
 * Export CSV Button Plugin
 * Exports current sheet data to CSV file
 */

import type { ICommand, Workbook } from '@univerjs/core';
import {
    CommandType,
    ICommandService,
    Inject,
    Injector,
    IUniverInstanceService,
    Plugin,
    UniverInstanceType,
} from '@univerjs/core';

// Inline DownloadIcon component
const DownloadIcon = () => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3"/></svg>`;
  return svg;
};

import {
    ComponentManager,
    IMenuManagerService,
    MenuItemType,
    RibbonOthersGroup,
} from '@univerjs/ui';

/**
 * Convert worksheet data to CSV format
 */
function worksheetToCSV(worksheet: any): string {
    const snapshot = worksheet.getSnapshot();
    const cellData = snapshot.cellData || {};
    const rowCount = snapshot.rowCount || 100;
    const columnCount = snapshot.columnCount || 26;

    const rows: string[][] = [];

    for (let row = 0; row < rowCount; row++) {
        const rowData: string[] = [];
        for (let col = 0; col < columnCount; col++) {
            const cell = cellData[row]?.[col];
            let value = '';

            if (cell) {
                // Get cell value
                if (cell.v !== undefined && cell.v !== null) {
                    value = String(cell.v);
                } else if (cell.p) {
                    // Rich text
                    value = cell.p.body?.dataStream || '';
                }
            }

            // Escape CSV special characters
            if (value.includes(',') || value.includes('"') || value.includes('\n')) {
                value = `"${value.replace(/"/g, '""')}"`;
            }

            rowData.push(value);
        }

        // Only add non-empty rows
        if (rowData.some(cell => cell !== '')) {
            rows.push(rowData);
        }
    }

    return rows.map(row => row.join(',')).join('\n');
}

/**
 * Download CSV file
 */
function downloadCSV(csvContent: string, filename: string) {
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);

    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    link.style.visibility = 'hidden';

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    URL.revokeObjectURL(url);
}

/**
 * Export CSV Button Plugin
 */
class ExportCSVButtonPlugin extends Plugin {
    static override pluginName = 'export-csv-plugin';

    constructor(
        _config: null,
        @Inject(Injector) readonly _injector: Injector,
        @Inject(IMenuManagerService) private readonly menuManagerService: IMenuManagerService,
        @Inject(ICommandService) private readonly commandService: ICommandService,
        @Inject(ComponentManager) private readonly componentManager: ComponentManager
    ) {
        super();
    }

    override onStarting() {
        // Register icon component
        this.disposeWithMe(
            this.componentManager.register('DownloadIcon', DownloadIcon)
        );

        const buttonId = 'export-csv-button';

        const command: ICommand = {
            type: CommandType.OPERATION,
            id: buttonId,
            handler: (accessor) => {
                const univerInstanceService = accessor.get(IUniverInstanceService);

                // Get current sheet
                const workbook = univerInstanceService.getCurrentUnitOfType<Workbook>(UniverInstanceType.UNIVER_SHEET);
                if (!workbook) return false;

                const worksheet = workbook.getActiveSheet();
                if (!worksheet) return false;

                // Convert to CSV
                const csvContent = worksheetToCSV(worksheet);

                // Download file
                const filename = `${worksheet.getName() || 'export'}.csv`;
                downloadCSV(csvContent, filename);

                return true;
            },
        };

        const menuItemFactory = () => ({
            id: buttonId,
            title: 'Export CSV',
            tooltip: 'Export to CSV',
            icon: 'DownloadIcon',
            type: MenuItemType.BUTTON,
        });

        this.menuManagerService.mergeMenu({
            [RibbonOthersGroup.OTHERS]: {
                [buttonId]: {
                    order: 11,
                    menuItemFactory,
                },
            },
        });

        this.commandService.registerCommand(command);
    }
}

export default ExportCSVButtonPlugin;
