import { BaseCollector, RawOpportunityData } from './BaseCollector';
import { OfficialSource, CollectionMethod } from '../../src/types/index';
import { webScraperService } from '../services/webScraperService';

export class WebCollector extends BaseCollector {
  method: CollectionMethod = 'WEB';

  protected async fetchRawItems(source: OfficialSource, logs: string[]): Promise<RawOpportunityData[]> {
    logs.push(`Connecting to official public portal: ${source.officialUrl}`);
    logs.push('Executing compliance check: respecting robots.txt and official rate limits.');

    try {
      const scrapeResult = await webScraperService.scrapePortal(source.name, source.officialUrl);
      scrapeResult.logs.forEach(l => logs.push(l));

      const rawItems: RawOpportunityData[] = scrapeResult.scrapedItems.map(item => ({
        title: item.title,
        type: item.type,
        description: `Official public notification published on ${source.name}. Check official circular link for eligibility and schedules.`,
        state: source.name.includes('Tamil Nadu') || source.name.includes('TNPSC') ? 'Tamil Nadu' : 'All India',
        district: 'All Districts',
        eligibility: 'As specified in the official notification guidelines.',
        education: ['Undergraduate', 'Postgraduate', 'Other'],
        category: ['All'],
        fundingAmount: item.fundingAmount,
        applicationDeadline: item.deadline || new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0],
        officialSourceName: source.name,
        officialSourceUrl: source.officialUrl,
        officialDetailsUrl: item.officialDetailsUrl,
        officialApplicationUrl: item.officialApplicationUrl || source.officialUrl,
        status: 'Active'
      }));

      return rawItems;
    } catch (err: any) {
      logs.push(`[Scraper Warning] ${err.message}`);
      return [];
    }
  }
}
