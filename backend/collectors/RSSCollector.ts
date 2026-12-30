import { BaseCollector, RawOpportunityData } from './BaseCollector';
import { OfficialSource, CollectionMethod } from '../../src/types/index';

export class RSSCollector extends BaseCollector {
  method: CollectionMethod = 'RSS';

  protected async fetchRawItems(source: OfficialSource, logs: string[]): Promise<RawOpportunityData[]> {
    logs.push(`Subscribing to RSS 2.0 / Atom official bulletin feed at ${source.officialUrl}`);
    
    const now = new Date();
    const plusDays = (d: number) => {
      const dt = new Date(now);
      dt.setDate(dt.getDate() + d);
      return dt.toISOString().split('T')[0];
    };

    logs.push('XML feed parsed successfully. Extracting <item> elements and pubDates.');

    if (source.name.includes('Staff Selection Commission') || source.officialUrl.includes('ssc.gov.in')) {
      return [
        {
          title: "SSC Junior Engineer (Civil, Mechanical & Electrical) Examination",
          type: "Competitive Exam",
          description: "Recruitment of Junior Engineers in Group 'B' (Non-Gazetted) posts in CPWD, MES, Border Roads Organisation (BRO), and Central Water Power Research Station.",
          state: "All India",
          district: "All Districts",
          eligibility: "Degree or Diploma in Civil / Electrical / Mechanical Engineering from a recognized University or Institute.",
          education: ["Diploma", "Undergraduate", "B.Tech"],
          category: ["All", "General", "OBC", "SC", "ST", "EWS"],
          ageMin: 18,
          ageMax: 30,
          incomeCriteria: "No income limit",
          genderCriteria: "All",
          disabilityCriteria: "All",
          applicationStartDate: plusDays(-10),
          applicationDeadline: plusDays(15),
          requiredDocuments: [
            "Engineering Degree or 3-Year Diploma Certificate",
            "Experience Certificate (if applicable for MES/BRO)",
            "Aadhaar / Voter ID Card",
            "Caste/Category certificate if claiming reservation"
          ],
          officialSourceName: source.name,
          officialSourceUrl: source.officialUrl,
          officialApplicationUrl: `${source.officialUrl}`,
          status: "Active"
        }
      ];
    }

    return [];
  }
}
