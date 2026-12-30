import { OfficialSource, Opportunity, CollectionMethod } from '../../src/types/index';
import { dbRepository } from '../services/dbRepository';
import { dispatchOfficialNotificationEvent } from '../services/deadlineNotifier';

export interface RawOpportunityData {
  title: string;
  type: string;
  description: string;
  purpose?: string;
  eligibleApplicants?: string[];
  fundingAmount?: string;
  fundingType?: string;
  fundingCategory?: string;
  applicationSteps?: string[];
  verificationStatus?: string;
  state?: string;
  district?: string;
  eligibility?: string;
  education?: string[];
  category?: string[];
  ageMin?: number;
  ageMax?: number;
  incomeCriteria?: string;
  genderCriteria?: string;
  disabilityCriteria?: string;
  applicationStartDate?: string;
  applicationDeadline?: string;
  requiredDocuments?: string[];
  officialSourceName?: string;
  officialSourceUrl?: string;
  officialDetailsUrl?: string;
  officialApplicationUrl?: string;
  status?: string;
}

export interface CollectionResult {
  sourceId: string;
  sourceName: string;
  method: CollectionMethod;
  collectedCount: number;
  newCount: number;
  updatedCount: number;
  duplicateCount: number;
  errors: string[];
  logs: string[];
}

export abstract class BaseCollector {
  abstract method: CollectionMethod;

  async collectFromSource(source: OfficialSource): Promise<CollectionResult> {
    const result: CollectionResult = {
      sourceId: source._id,
      sourceName: source.name,
      method: this.method,
      collectedCount: 0,
      newCount: 0,
      updatedCount: 0,
      duplicateCount: 0,
      errors: [],
      logs: []
    };

    result.logs.push(`[${new Date().toISOString()}] Initiating collection for source: "${source.name}" via ${this.method}`);

    try {
      const rawItems = await this.fetchRawItems(source, result.logs);
      result.collectedCount = rawItems.length;
      result.logs.push(`Retrieved ${rawItems.length} prospective opportunity entries.`);

      for (const item of rawItems) {
        const normalized = this.normalizeOpportunity(item, source);
        const validation = this.validateOpportunity(normalized);
        if (!validation.isValid) {
          result.errors.push(`Validation failed for "${normalized.title}": ${validation.reason}`);
          continue;
        }

        const check = await this.checkDuplicateAndChanges(normalized);
        if (check.isExactDuplicate) {
          result.duplicateCount++;
          result.logs.push(`Duplicate skipped: "${normalized.title}" (No changes detected).`);
          continue;
        }

        if (check.existingId && check.hasChanges) {
          await this.updateOpportunity(check.existingId, normalized, check.changedFields);
          result.updatedCount++;
          result.logs.push(`Updated existing opportunity "${normalized.title}" with changed fields: [${check.changedFields.join(', ')}]`);
          continue;
        }

        await this.saveOpportunity(normalized);
        result.newCount++;
        result.logs.push(`Stored new verified opportunity: "${normalized.title}"`);
      }

      await dbRepository.sources.updateById(source._id, {
        lastChecked: new Date().toISOString(),
        lastStatus: result.errors.length > 0 ? 'Warning' : 'Success',
        errorCount: result.errors.length
      });
    } catch (err: any) {
      const errMsg = `Critical collection failure on source ${source.name}: ${err.message}`;
      result.errors.push(errMsg);
      result.logs.push(`ERROR: ${errMsg}`);

      await dbRepository.sources.updateById(source._id, {
        lastChecked: new Date().toISOString(),
        lastStatus: 'Error',
        errorCount: (source.errorCount || 0) + 1
      });
    }

    return result;
  }

  protected abstract fetchRawItems(source: OfficialSource, logs: string[]): Promise<RawOpportunityData[]>;

  normalizeOpportunity(data: RawOpportunityData, source: OfficialSource): Omit<Opportunity, '_id'> {
    const today = new Date().toISOString().split('T')[0];
    return {
      title: data.title?.trim() || 'Official Notification',
      type: (data.type as any) || 'Government Scheme',
      description: data.description?.trim() || 'Official notification details available on the source portal.',
      purpose: data.purpose?.trim() || 'Not confirmed check official source',
      eligibleApplicants: data.eligibleApplicants && data.eligibleApplicants.length > 0 ? data.eligibleApplicants : ['Indian Citizens / Startups'],
      fundingAmount: data.fundingAmount?.trim(),
      fundingType: (data.fundingType as any),
      fundingCategory: (data.fundingCategory as any),
      applicationSteps: data.applicationSteps && data.applicationSteps.length > 0 ? data.applicationSteps : [],
      verificationStatus: (data.verificationStatus as any) || 'Verified Official',
      state: data.state?.trim() || 'All India',
      district: data.district?.trim() || 'All Districts',
      eligibility: data.eligibility?.trim() || 'Refer to the official notification for complete eligibility criteria.',
      education: data.education && data.education.length > 0 ? data.education : ['Other'],
      category: data.category && data.category.length > 0 ? data.category : ['All'],
      ageMin: data.ageMin ?? 18,
      ageMax: data.ageMax ?? 65,
      incomeCriteria: data.incomeCriteria || 'As per official departmental norms',
      genderCriteria: (data.genderCriteria as any) || 'All',
      disabilityCriteria: (data.disabilityCriteria as any) || 'All',
      applicationStartDate: data.applicationStartDate || today,
      applicationDeadline: data.applicationDeadline || today,
      requiredDocuments: data.requiredDocuments || ['Aadhaar Card', 'Educational Certificates', 'Photo ID'],
      officialSourceName: data.officialSourceName || source.name,
      officialSourceUrl: data.officialSourceUrl || source.officialUrl,
      officialDetailsUrl: data.officialDetailsUrl || data.officialSourceUrl || source.officialUrl,
      officialApplicationUrl: data.officialApplicationUrl || source.officialUrl,
      lastVerified: today,
      publishedDate: today,
      isDeadlineVerified: Boolean(data.applicationDeadline),
      status: (data.status as any) || 'Active',
      isSampleData: false
    };
  }

  validateOpportunity(data: Omit<Opportunity, '_id'>): { isValid: boolean; reason?: string } {
    if (!data.title || data.title.length < 5) {
      return { isValid: false, reason: 'Title is missing or too brief.' };
    }
    if (!data.officialSourceUrl || !data.officialSourceUrl.startsWith('http')) {
      return { isValid: false, reason: 'Invalid or missing official source URL.' };
    }
    if (!data.applicationDeadline) {
      return { isValid: false, reason: 'Missing application deadline.' };
    }
    return { isValid: true };
  }

  async checkDuplicateAndChanges(data: Omit<Opportunity, '_id'>): Promise<{
    isExactDuplicate: boolean;
    existingId?: string;
    hasChanges: boolean;
    changedFields: string[];
  }> {
    const all = await dbRepository.opportunities.find({});
    const normalizedTitle = data.title.toLowerCase().trim();

    const match = all.find(
      (o: any) =>
        o.title.toLowerCase().trim() === normalizedTitle ||
        (o.officialSourceUrl === data.officialSourceUrl && o.type === data.type)
    );

    if (!match) {
      return { isExactDuplicate: false, hasChanges: false, changedFields: [] };
    }

    const changedFields: string[] = [];
    if (match.applicationDeadline !== data.applicationDeadline) {
      changedFields.push('applicationDeadline');
    }
    if (match.eligibility !== data.eligibility) {
      changedFields.push('eligibility');
    }
    if (match.status !== data.status) {
      changedFields.push('status');
    }
    if (data.fundingAmount && match.fundingAmount !== data.fundingAmount) {
      changedFields.push('fundingAmount');
    }

    if (changedFields.length > 0) {
      return {
        isExactDuplicate: false,
        existingId: match._id,
        hasChanges: true,
        changedFields
      };
    }

    return {
      isExactDuplicate: true,
      existingId: match._id,
      hasChanges: false,
      changedFields: []
    };
  }

  async updateOpportunity(id: string, data: Omit<Opportunity, '_id'>, changedFields: string[]) {
    const updatePayload: any = {
      lastVerified: new Date().toISOString().split('T')[0],
      updatedAt: new Date()
    };
    for (const field of changedFields) {
      updatePayload[field] = (data as any)[field];
    }
    const updated = await dbRepository.opportunities.updateById(id, updatePayload);
    if (updated && updated.status !== 'Closed' && updated.verificationStatus?.includes('Verified')) {
      await dispatchOfficialNotificationEvent({
        opportunity: updated,
        type: 'OFFICIAL_CORRECTION',
        milestone: 'CORRECTION',
        eventKey: `OFFICIAL_CORRECTION:${updated._id}:${updated.lastVerified}:${changedFields.join(',')}`
      });
    }
    return updated;
  }

  async saveOpportunity(data: Omit<Opportunity, '_id'>) {
    const saved = await dbRepository.opportunities.create(data);
    if (saved && saved.status !== 'Closed' && saved.verificationStatus?.includes('Verified')) {
      await dispatchOfficialNotificationEvent({
        opportunity: saved,
        type: 'NEW_OPPORTUNITY',
        milestone: 'OPENED',
        eventKey: `NEW_OPPORTUNITY:${saved._id}:${saved.applicationDeadline || 'open'}`
      });
    }
    return saved;
  }
}
