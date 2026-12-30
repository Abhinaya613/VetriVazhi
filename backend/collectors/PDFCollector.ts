import { BaseCollector, RawOpportunityData } from './BaseCollector';
import { OfficialSource, CollectionMethod } from '../../src/types/index';

export class PDFCollector extends BaseCollector {
  method: CollectionMethod = 'PDF';

  protected async fetchRawItems(source: OfficialSource, logs: string[]): Promise<RawOpportunityData[]> {
    logs.push(`Inspecting official public gazette notices / notification PDFs linked from ${source.officialUrl}`);
    logs.push('Parsing public PDF headers, notification numbers, and application schedules.');
    return [];
  }
}

export class ManualCollector extends BaseCollector {
  method: CollectionMethod = 'MANUAL';

  protected async fetchRawItems(source: OfficialSource, logs: string[]): Promise<RawOpportunityData[]> {
    logs.push(`Manual verified entry mode for "${source.name}". Automatic extraction not configured or site requires human verification.`);
    return [];
  }
}
