export type AdminTab = 'overview' | 'departments' | 'audit';

export type VerificationStatus = 'Pending' | 'Verified' | 'ClarificationRequested';

export interface DoctorProfile {
  id: string;
  name: string;
  specialty: string;
  departmentId: string;
  mmcReg: string;
  qualification: string;
  experienceYears: number;
  submittedAt: string;
  status: VerificationStatus;
  verifiedAt?: string;
  verifiedBy?: string;
  documents: {
    mmcCertificate: boolean;
    identityKyc: boolean;
    degreeProof: boolean;
  };
  notes?: string;
}

export type AuditCategory = 'Clinical' | 'Verification' | 'Patient' | 'Governance' | 'Security';

export interface AuditEvent {
  id: string;
  eventType: string;
  resourceId: string;
  actorName: string;
  actorId: string;
  detailSuffix?: string;
  category: AuditCategory;
  timestamp: string;
  isoTimestamp: string;
  ipAddress: string;
  tenantId: string;
  isolationStatus: 'Enforced' | 'Blocked';
  sha256Hash: string;
  previousHash: string;
  summary: string;
}

export interface Department {
  id: string;
  name: string;
  rooms: string;
  verifiedDoctorsCount: number;
  dailySlotCapacity: number;
  utilizationPct: number;
  headDoctor: string;
  active: boolean;
  leadClinicians: {
    id: string;
    name: string;
    mmcReg: string;
    shift: string;
  }[];
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: string;
  tenantId: string;
  tenantName: string;
}

export interface ClinicMetrics {
  verifiedDoctorsCount: number;
  pendingApprovalsCount: number;
  registeredPatientsCount: number;
  monthlyAppointmentsCount: number;
  slotCompletionPct: number;
  encryptedStorageUsedGb: number;
  crossTenantIsolationPct: number;
  unauthorizedAttempts: number;
}

export interface SubscriptionPlan {
  id: 'starter' | 'pro' | 'enterprise';
  name: string;
  priceInr: string;
  billingCycle: string;
  maxDoctors: number | null;
  patientRecordsLabel: string;
  storageGb: number;
  retentionDays: number;
  renewsOn: string;
  summary: string;
}
