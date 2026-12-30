import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { sampleOpportunities } from '../seed/sampleOpportunities';
import { sampleSources } from '../seed/sampleSources';
import { OpportunityModel } from '../models/Opportunity';
import { UserModel } from '../models/User';
import { sanitizeOfficialUrl } from '../../src/utils/safeLinks';

export let isConnectedToAtlas = false;

// In-memory persistent data store fallback for AI Studio or offline local development
export const localStore = {
  users: [] as any[],
  opportunities: [] as any[],
  sources: [] as any[],
  notifications: [] as any[],
  savedOpportunities: [] as any[],
  feedback: [] as any[],
  applications: [] as any[],
  reportedListings: [] as any[],
  auditLogs: [] as any[],
  userPreferences: [] as any[],
  eligibilityRules: [] as any[],
  sourceVerifications: [] as any[],
  userActivities: [] as any[]
};

const BCRYPT_PREFIX_REGEX = /^\$2[aby]\$\d{2}\$/;

export const getConfiguredAdminUsername = (): string =>
  (process.env.ADMIN_USERNAME || 'admin').toLowerCase().trim();

export const getConfiguredAdminEmail = (): string =>
  (process.env.ADMIN_EMAIL || 'admin@vetrivazhi.gov.in').toLowerCase().trim();

export const resolveAdminPasswordHash = async (): Promise<string> => {
  const envHash = (process.env.ADMIN_PASSWORD_HASH || '').trim();
  if (envHash && BCRYPT_PREFIX_REGEX.test(envHash)) {
    return envHash;
  }

  const envPlain = (process.env.ADMIN_PASSWORD || process.env.ADMIN_PASS || '').trim();
  if (envPlain.length > 0) {
    return bcrypt.hash(envPlain, 10);
  }

  // If a plain-text password was entered into ADMIN_PASSWORD_HASH via environment secrets,
  // hash it securely with bcrypt instead of silently falling back to the default password.
  if (envHash.length > 0) {
    return bcrypt.hash(envHash, 10);
  }

  return bcrypt.hash('Admin@12345', 10);
};

export const initializeLocalStore = async () => {
  if (localStore.opportunities.length === 0) {
    const defaultPasswordHash = await bcrypt.hash('User@12345', 10);
    const adminPasswordHash = await resolveAdminPasswordHash();

    // Default Regular User
    localStore.users.push({
      _id: 'usr_abinaya_01',
      name: 'Abinaya Sundaram',
      email: 'abinaya@example.com',
      phone: '9876543210',
      passwordHash: defaultPasswordHash,
      role: 'user',
      dateOfBirth: '2004-05-15',
      age: 20,
      gender: 'Female',
      state: 'Tamil Nadu',
      district: 'Tiruchirappalli',
      educationLevel: 'Undergraduate',
      course: 'B.Tech',
      currentYear: '3rd Year',
      passingYear: '2026',
      degreeCertificateObtained: false,
      category: 'OBC',
      incomeRange: '₹1,00,000 - ₹2,50,000',
      employmentStatus: 'Unemployed',
      studentStatus: 'Full-time Student',
      disabilityStatus: 'None',
      interests: [
        'Entrepreneurship & Startups',
        'MSME & Business Funding',
        'Scholarships',
        'Competitive Exams',
        'Government Schemes',
        'Government Jobs',
        'Education',
        'Women & Family Welfare'
      ],
      selectedCategories: [
        'Scholarships',
        'Government Exams',
        'Government Schemes',
        'Government Jobs',
        'Entrepreneurship Opportunities'
      ],
      selectedExams: [
        'SSC CGL',
        'TNPSC Group 2',
        'TNPSC Group 4'
      ],
      notificationPreferences: {
        subscriptionActive: true,
        email: true,
        inApp: true,
        deadlineAlerts: true,
        reminderDays: {
          sevenDays: true,
          threeDays: true,
          oneDay: true
        },
        eventTypes: {
          newAnnouncements: true,
          applicationForms: true,
          admitCards: true,
          examDates: true,
          results: true,
          corrections: true
        }
      },
      createdAt: new Date(),
      updatedAt: new Date()
    });

    // Default Admin Account (username + bcrypt-hashed password only; no personal citizen profile fields required)
    localStore.users.push({
      _id: 'usr_admin_01',
      username: getConfiguredAdminUsername(),
      name: 'VetriVazhi Administrator',
      email: getConfiguredAdminEmail(),
      phone: '',
      passwordHash: adminPasswordHash,
      role: 'admin',
      interests: [],
      notificationPreferences: {
        email: false,
        inApp: true,
        deadlineAlerts: false
      },
      createdAt: new Date(),
      updatedAt: new Date()
    });

    // Seed Sample Opportunities
    sampleOpportunities.forEach((opp, idx) => {
      localStore.opportunities.push({
        _id: `opp_${(idx + 1).toString().padStart(3, '0')}`,
        ...opp,
        createdAt: new Date(),
        updatedAt: new Date()
      });
    });

    // Seed Sample Sources
    sampleSources.forEach((src, idx) => {
      localStore.sources.push({
        _id: `src_${(idx + 1).toString().padStart(3, '0')}`,
        ...src,
        createdAt: new Date(),
        updatedAt: new Date()
      });
    });

    // Seed initial notification for demo user
    localStore.notifications.push({
      _id: 'notif_001',
      userId: 'usr_abinaya_01',
      opportunityId: 'opp_006',
      title: 'New Scholarship Matches Your Profile',
      message: 'Post-Matric Scholarship Scheme for Minorities & Backward Classes matches your state (Tamil Nadu), education (Undergraduate), and category (OBC).',
      type: 'NEW_OPPORTUNITY',
      milestone: 'OPENED',
      eventKey: 'opp_006:OPENED',
      category: 'Scholarships',
      subcategory: 'Post-Matric Scholarship',
      opportunityTitle: 'Post-Matric Scholarship Scheme for Minorities & Backward Classes',
      opportunityType: 'Scholarship',
      whyMatched: 'Subscribed category: Scholarships (Matches Tamil Nadu, Undergraduate, OBC)',
      eligibilityStatus: 'Eligible',
      currentStatus: 'Applications Open',
      publishedDate: new Date().toISOString().split('T')[0],
      applicationOpeningDate: new Date(Date.now() - 10 * 86400000).toISOString().split('T')[0],
      applicationDeadline: new Date(Date.now() + 23 * 86400000).toISOString().split('T')[0],
      daysRemaining: 23,
      officialSourceUrl: 'https://scholarships.gov.in',
      officialApplicationUrl: 'https://scholarships.gov.in',
      officialSourceName: 'National Scholarship Portal (NSP)',
      lastVerified: new Date().toISOString().split('T')[0],
      channel: 'in_app',
      deliveryStatus: 'delivered',
      read: false,
      createdAt: new Date(Date.now() - 3600000 * 4)
    });

    localStore.notifications.push({
      _id: 'notif_002',
      userId: 'usr_abinaya_01',
      opportunityId: 'opp_007',
      title: 'Closing Soon: SSC Combined Graduate Level (CGL) Examination',
      message: 'Application deadline is in 3 days. Verify official notification and complete your application.',
      type: 'DEADLINE_REMINDER',
      milestone: '3_DAYS',
      eventKey: 'opp_007:3_DAYS',
      category: 'Government Exams',
      subcategory: 'SSC CGL',
      opportunityTitle: 'SSC Combined Graduate Level (CGL) Examination',
      opportunityType: 'Competitive Exam',
      whyMatched: 'Subscribed exam: SSC CGL (Matches Undergraduate qualification)',
      eligibilityStatus: 'Eligible',
      currentStatus: 'Closing Soon',
      publishedDate: new Date().toISOString().split('T')[0],
      applicationOpeningDate: new Date(Date.now() - 20 * 86400000).toISOString().split('T')[0],
      applicationDeadline: new Date(Date.now() + 3 * 86400000).toISOString().split('T')[0],
      daysRemaining: 3,
      officialSourceUrl: 'https://ssc.gov.in',
      officialApplicationUrl: 'https://ssc.gov.in',
      officialSourceName: 'Staff Selection Commission (SSC)',
      lastVerified: new Date().toISOString().split('T')[0],
      channel: 'in_app',
      deliveryStatus: 'delivered',
      read: false,
      createdAt: new Date(Date.now() - 3600000 * 2)
    });

    // Pre-save one opportunity for demo user
    localStore.savedOpportunities.push({
      _id: 'saved_001',
      userId: 'usr_abinaya_01',
      opportunityId: 'opp_002',
      savedAt: new Date()
    });

    // Seed tracked applications for Application Tracker
    localStore.applications.push({
      _id: 'app_track_001',
      userId: 'usr_abinaya_01',
      opportunityId: 'opp_002', // SSC CGL
      status: 'Applied',
      stageName: 'Online Registration Completed & Fee Paid',
      notes: 'Registration completed online. Exam centre chosen: Tiruchirappalli.',
      appliedDate: new Date(Date.now() - 86400000 * 5).toISOString().split('T')[0],
      examDate: new Date(Date.now() + 86400000 * 25).toISOString().split('T')[0],
      resultStatus: 'Pending',
      documentsReady: ['Aadhaar Card', 'Undergraduate Degree Certificate', 'Passport Photograph'],
      reminderEnabled: true,
      createdAt: new Date(Date.now() - 86400000 * 5),
      updatedAt: new Date()
    });

    localStore.applications.push({
      _id: 'app_track_002',
      userId: 'usr_abinaya_01',
      opportunityId: 'opp_001', // Post-Matric Scholarship
      status: 'In Progress',
      stageName: 'Document verification with institution',
      notes: 'College bonafide signed by Principal. Bank passbook copy submitted.',
      appliedDate: new Date(Date.now() - 86400000 * 2).toISOString().split('T')[0],
      resultStatus: 'Pending',
      documentsReady: ['Bonafide Certificate', 'Income Certificate', 'Community Certificate'],
      reminderEnabled: true,
      createdAt: new Date(Date.now() - 86400000 * 2),
      updatedAt: new Date()
    });

    // Seed sample audit log
    localStore.auditLogs.push({
      _id: 'audit_001',
      action: 'SYSTEM_BOOT',
      adminId: 'usr_admin_01',
      adminEmail: 'admin@vetrivazhi.gov.in',
      details: 'VetriVazhi platform upgraded with Smart Matching, Career Roadmap & Scam Protection',
      createdAt: new Date()
    });

    // Seed User Preferences
    localStore.userPreferences.push({
      _id: 'pref_usr_abinaya_01',
      userId: 'usr_abinaya_01',
      interests: [
        'Scholarships',
        'Competitive Exams',
        'Government Schemes',
        'Government Jobs',
        'Education',
        'Women & Family Welfare'
      ],
      selectedCategories: [
        'Scholarships',
        'Government Exams',
        'Government Schemes',
        'Government Jobs',
        'Entrepreneurship Opportunities'
      ],
      selectedExams: [
        'SSC CGL',
        'TNPSC Group 2',
        'TNPSC Group 4'
      ],
      targetOpportunityTypes: ['Scholarship', 'Government Scheme', 'Competitive Exam'],
      targetInterests: ['Financial Assistance', 'Scholarships'],
      fieldOfStudy: 'AI & Data Science',
      deadlinePreference: 'Open Applications',
      targetLocation: 'Tamil Nadu',
      filters: {},
      notificationPreferences: {
        subscriptionActive: true,
        email: true,
        inApp: true,
        deadlineAlerts: true,
        reminderDays: {
          sevenDays: true,
          threeDays: true,
          oneDay: true
        },
        eventTypes: {
          newAnnouncements: true,
          applicationForms: true,
          admitCards: true,
          examDates: true,
          results: true,
          corrections: true
        }
      },
      createdAt: new Date(),
      updatedAt: new Date()
    });

    // Seed Eligibility Rules for sample opportunities
    localStore.opportunities.forEach((opp: any) => {
      localStore.eligibilityRules.push({
        _id: 'rule_' + opp._id,
        opportunityId: opp._id,
        opportunityTitle: opp.title,
        ageMin: opp.ageMin,
        ageMax: opp.ageMax,
        requiredEducation: opp.education || ['All'],
        fieldOfStudy: opp.fieldOfStudy || [],
        incomeCriteria: opp.incomeCriteria,
        stateRestrictions: opp.state ? [opp.state] : ['All India'],
        socialCategories: opp.category || ['All'],
        genderCriteria: opp.genderCriteria || 'All',
        disabilityCriteria: opp.disabilityCriteria || 'All',
        mandatoryConditions: [opp.eligibility],
        requiredDocuments: opp.requiredDocuments || ['Identity Proof'],
        officialSourceUrl: opp.officialSourceUrl,
        isRuleVerified: opp.isDeadlineVerified !== false,
        createdAt: new Date(),
        updatedAt: new Date()
      });
    });

    // Seed Source Verifications
    localStore.sources.forEach((src: any) => {
      const needsVerification = src.lastStatus === 'Warning';
      localStore.sourceVerifications.push({
        _id: 'verif_' + src._id,
        sourceId: src._id,
        sourceName: src.name,
        officialSourceUrl: src.officialUrl,
        sourceType: src.category,
        verificationStatus: needsVerification ? 'Needs Verification' : 'Verified',
        lastVerified: src.lastChecked || new Date().toISOString().split('T')[0],
        lastChecked: src.lastChecked || new Date().toISOString(),
        httpStatusCode: needsVerification ? undefined : 200,
        hasActivePortal: true,
        sourceCheckResults: needsVerification
          ? (src.errorMessage || 'Official portal preserved; automated probe returned 403/SSL/timeout and requires periodic browser check.')
          : 'Official government/institution portal verified and operational',
        errorDetails: needsVerification ? src.errorMessage : undefined,
        verifiedBy: 'Automated Official Verifier',
        createdAt: new Date(),
        updatedAt: new Date()
      });
    });
  }
};

export const seedAtlasIfEmpty = async () => {
  try {
    const oppCount = await OpportunityModel.countDocuments();
    if (oppCount === 0) {
      console.log('[Database] Atlas collection is empty. Seeding verified opportunities and initial accounts...');
      await OpportunityModel.insertMany(sampleOpportunities);
      const defaultPasswordHash = await bcrypt.hash('User@12345', 10);
      const adminPasswordHash = await resolveAdminPasswordHash();
      await UserModel.create([
        {
          name: 'Abinaya Sundaram',
          email: 'abinaya@example.com',
          phone: '9876543210',
          passwordHash: defaultPasswordHash,
          role: 'user',
          state: 'Tamil Nadu',
          district: 'Tiruchirappalli',
          educationLevel: 'Undergraduate',
          course: 'B.Tech',
          currentYear: '3rd Year',
          passingYear: '2026',
          degreeCertificateObtained: false,
          category: 'OBC',
          incomeRange: '₹1,00,000 - ₹2,50,000',
          interests: ['Scholarships', 'Competitive Exams', 'Government Schemes']
        },
        {
          username: getConfiguredAdminUsername(),
          name: 'VetriVazhi Administrator',
          email: getConfiguredAdminEmail(),
          phone: '',
          passwordHash: adminPasswordHash,
          role: 'admin',
          interests: []
        }
      ]);
      console.log('[Database] Successfully seeded Atlas database collections!');
    } else {
      // Ensure backend-configured admin account exists & stays synced with environment credentials
      const adminUsername = getConfiguredAdminUsername();
      const adminEmail = getConfiguredAdminEmail();
      const hasEnvUsername = Boolean((process.env.ADMIN_USERNAME || '').trim());
      const hasEnvPassword = Boolean(
        (process.env.ADMIN_PASSWORD_HASH || '').trim() ||
          (process.env.ADMIN_PASSWORD || '').trim() ||
          (process.env.ADMIN_PASS || '').trim()
      );

      let existingAdmin = await UserModel.findOne({
        role: 'admin',
        $or: [{ username: adminUsername }, { email: adminEmail }]
      });
      if (!existingAdmin) {
        existingAdmin = await UserModel.findOne({ role: 'admin' }).sort({ createdAt: 1 });
      }

      if (!existingAdmin) {
        const adminPasswordHash = await resolveAdminPasswordHash();
        await UserModel.create({
          username: adminUsername,
          name: 'VetriVazhi Administrator',
          email: adminEmail,
          phone: '',
          passwordHash: adminPasswordHash,
          role: 'admin',
          interests: []
        });
      } else {
        let changed = false;
        if (!existingAdmin.username || (hasEnvUsername && existingAdmin.username !== adminUsername)) {
          existingAdmin.username = adminUsername;
          changed = true;
        }
        if (hasEnvPassword) {
          existingAdmin.passwordHash = await resolveAdminPasswordHash();
          changed = true;
        }
        if (changed) {
          await existingAdmin.save();
        }
      }

      // Safely repair URLs and enrich TN Welfare metadata on existing Atlas opportunities without deleting or duplicating records
      const existingOpps = await OpportunityModel.find({});
      const normalizeT = (t: string) => t.toLowerCase().replace(/[^a-z0-9]/g, '');
      const seedByNormTitle = new Map(sampleOpportunities.map((o) => [normalizeT(o.title), o]));
      const existingNormTitles = new Set(existingOpps.map((d) => normalizeT(d.title)));
      const existingSchemeIds = new Set(existingOpps.map((d: any) => d.schemeId).filter(Boolean));
      let repairedCount = 0;

      for (const doc of existingOpps) {
        const nextSource = sanitizeOfficialUrl(doc.officialSourceUrl, doc.officialSourceUrl);
        const nextDetails = doc.officialDetailsUrl ? sanitizeOfficialUrl(doc.officialDetailsUrl, nextSource) : doc.officialDetailsUrl;
        const nextApp = doc.officialApplicationUrl ? sanitizeOfficialUrl(doc.officialApplicationUrl, nextSource) : doc.officialApplicationUrl;
        const seedMatch = seedByNormTitle.get(normalizeT(doc.title));

        let docChanged = false;
        if (nextSource && nextSource !== doc.officialSourceUrl) {
          doc.officialSourceUrl = nextSource;
          docChanged = true;
        }
        if (nextDetails && nextDetails !== doc.officialDetailsUrl) {
          doc.officialDetailsUrl = nextDetails;
          docChanged = true;
        }
        if (nextApp && nextApp !== doc.officialApplicationUrl) {
          doc.officialApplicationUrl = nextApp;
          docChanged = true;
        }
        if (seedMatch) {
          if (seedMatch.linkVerificationStatus && doc.linkVerificationStatus !== seedMatch.linkVerificationStatus) {
            doc.linkVerificationStatus = seedMatch.linkVerificationStatus;
            doc.linkVerificationNote = seedMatch.linkVerificationNote;
            docChanged = true;
          }
          if (seedMatch.isTNWelfareScheme && !doc.isTNWelfareScheme) {
            Object.assign(doc, {
              schemeId: seedMatch.schemeId,
              isTNWelfareScheme: true,
              governmentType: seedMatch.governmentType,
              implementingDepartment: seedMatch.implementingDepartment,
              mainBeneficiaryCategory: seedMatch.mainBeneficiaryCategory,
              beneficiaryCategories: seedMatch.beneficiaryCategories,
              targetBeneficiary: seedMatch.targetBeneficiary,
              benefits: seedMatch.benefits,
              benefitType: seedMatch.benefitType,
              benefitAmount: seedMatch.benefitAmount,
              applicationMethod: seedMatch.applicationMethod,
              schemeApplicationStatus: seedMatch.schemeApplicationStatus,
              verificationNotes: seedMatch.verificationNotes,
              disabilityPercentageMin: seedMatch.disabilityPercentageMin,
              disabilityCertificateRequired: seedMatch.disabilityCertificateRequired,
              isActive: seedMatch.isActive ?? true
            });
            docChanged = true;
          }
        }
        if (docChanged) {
          await doc.save();
          repairedCount++;
        }
      }

      // Insert any newly added TN Welfare schemes not yet present in Atlas
      const missingWelfareOpps = sampleOpportunities.filter(
        (s) =>
          s.isTNWelfareScheme &&
          (!s.schemeId || !existingSchemeIds.has(s.schemeId)) &&
          !existingNormTitles.has(normalizeT(s.title))
      );
      if (missingWelfareOpps.length > 0) {
        await OpportunityModel.insertMany(missingWelfareOpps);
        console.log(`[Database] Inserted ${missingWelfareOpps.length} new Tamil Nadu Welfare scheme(s) into Atlas.`);
      }
      if (repairedCount > 0) {
        console.log(`[Database] Safely updated ${repairedCount} existing Atlas opportunity record(s).`);
      }
    }
  } catch (err: any) {
    console.warn('[Database] Seeding Atlas error:', err.message);
  }
};

export const connectDB = async (): Promise<boolean> => {
  const uri = process.env.MONGODB_URI;
  if (!uri || uri.trim() === '') {
    console.log('[Database] MONGODB_URI not provided. Running on robust local development store.');
    await initializeLocalStore();
    isConnectedToAtlas = false;
    return false;
  }
  try {
    console.log('[Database] Connecting to MongoDB Atlas...');
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 5000,
      connectTimeoutMS: 5000
    });
    isConnectedToAtlas = true;
    console.log('[Database] Successfully connected to MongoDB Atlas cluster!');
    await seedAtlasIfEmpty();
    return true;
  } catch (error: any) {
    console.warn(`[Database] MongoDB Atlas connection error: ${error.message}. Switching to local development store.`);
    await initializeLocalStore();
    isConnectedToAtlas = false;
    return false;
  }
};
