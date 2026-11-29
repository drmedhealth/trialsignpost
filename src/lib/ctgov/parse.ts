/**
 * Normalises raw ClinicalTrials.gov records (validated by `schema.ts`) into the flat app types in
 * `types.ts`: unknown enum values become safe defaults and missing strings become "".
 */
import { isPhase, isStatus, isStudyType, type TrialSex, type TrialStatus } from "./labels";
import {
  SearchResponseSchema,
  StudySchema,
  type RawContact,
  type RawLocation,
  type RawStudy,
} from "./schema";
import type {
  SearchPage,
  TrialContact,
  TrialDetail,
  TrialLocation,
  TrialOutcome,
  TrialSummary,
} from "./types";

export class CtgovParseError extends Error {
  constructor(message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = "CtgovParseError";
  }
}

const text = (value: string | undefined): string => value?.trim() ?? "";

function toStatus(value: string | undefined): TrialStatus {
  return isStatus(value) ? value : "UNKNOWN";
}

function toSex(value: string | undefined): TrialSex {
  return value === "FEMALE" || value === "MALE" ? value : "ALL";
}

function toContact(raw: RawContact): TrialContact {
  const ext = text(raw.phoneExt);
  return {
    name: text(raw.name),
    role: text(raw.role),
    phone: [text(raw.phone), ext ? `ext. ${ext}` : ""].filter(Boolean).join(" "),
    email: text(raw.email),
  };
}

function toLocation(raw: RawLocation): TrialLocation {
  return {
    facility: text(raw.facility),
    city: text(raw.city),
    state: text(raw.state),
    zip: text(raw.zip),
    country: text(raw.country),
    status: isStatus(raw.status) ? raw.status : null,
    point: raw.geoPoint ? { lat: raw.geoPoint.lat, lon: raw.geoPoint.lon } : null,
    contacts: (raw.contacts ?? []).map(toContact),
  };
}

function toOutcome(o: {
  measure?: string;
  timeFrame?: string;
  description?: string;
}): TrialOutcome {
  return {
    measure: text(o.measure),
    timeFrame: text(o.timeFrame),
    description: text(o.description),
  };
}

export function toTrialSummary(study: RawStudy): TrialSummary {
  const p = study.protocolSection;
  const design = p.designModule;
  const eligibility = p.eligibilityModule;
  const studyType = design?.studyType;
  return {
    nctId: p.identificationModule.nctId,
    title: text(p.identificationModule.briefTitle) || text(p.identificationModule.officialTitle),
    acronym: text(p.identificationModule.acronym),
    status: toStatus(p.statusModule?.overallStatus),
    phases: (design?.phases ?? []).filter(isPhase),
    studyType: isStudyType(studyType) ? studyType : null,
    conditions: p.conditionsModule?.conditions ?? [],
    interventions: (p.armsInterventionsModule?.interventions ?? []).map((i) => ({
      type: text(i.type),
      name: text(i.name),
      description: text(i.description),
    })),
    sponsor: text(p.sponsorCollaboratorsModule?.leadSponsor?.name),
    briefSummary: text(p.descriptionModule?.briefSummary),
    minAge: text(eligibility?.minimumAge),
    maxAge: text(eligibility?.maximumAge),
    sex: toSex(eligibility?.sex),
    healthyVolunteers: eligibility?.healthyVolunteers ?? null,
    enrollment: design?.enrollmentInfo?.count ?? null,
    startDate: text(p.statusModule?.startDateStruct?.date),
    lastUpdated: text(p.statusModule?.lastUpdatePostDateStruct?.date),
    locations: (p.contactsLocationsModule?.locations ?? []).map(toLocation),
  };
}

export function toTrialDetail(study: RawStudy): TrialDetail {
  const p = study.protocolSection;
  const design = p.designModule;
  return {
    ...toTrialSummary(study),
    officialTitle: text(p.identificationModule.officialTitle),
    detailedDescription: text(p.descriptionModule?.detailedDescription),
    eligibilityText: p.eligibilityModule?.eligibilityCriteria ?? "",
    stdAges: p.eligibilityModule?.stdAges ?? [],
    arms: (p.armsInterventionsModule?.armGroups ?? []).map((a) => ({
      label: text(a.label),
      type: text(a.type),
      description: text(a.description),
      interventionNames: a.interventionNames ?? [],
    })),
    primaryOutcomes: (p.outcomesModule?.primaryOutcomes ?? []).map(toOutcome),
    secondaryOutcomes: (p.outcomesModule?.secondaryOutcomes ?? []).map(toOutcome),
    allocation: text(design?.designInfo?.allocation),
    masking: text(design?.designInfo?.maskingInfo?.masking),
    primaryPurpose: text(design?.designInfo?.primaryPurpose),
    primaryCompletionDate: text(p.statusModule?.primaryCompletionDateStruct?.date),
    completionDate: text(p.statusModule?.completionDateStruct?.date),
    firstPosted: text(p.statusModule?.studyFirstPostDateStruct?.date),
    collaborators: (p.sponsorCollaboratorsModule?.collaborators ?? [])
      .map((c) => text(c.name))
      .filter(Boolean),
    centralContacts: (p.contactsLocationsModule?.centralContacts ?? []).map(toContact),
    officials: (p.contactsLocationsModule?.overallOfficials ?? []).map((o) => ({
      name: text(o.name),
      affiliation: text(o.affiliation),
      role: text(o.role),
    })),
    hasResults: study.hasResults ?? false,
  };
}

export function parseSearchResponse(json: unknown): SearchPage {
  const result = SearchResponseSchema.safeParse(json);
  if (!result.success) {
    throw new CtgovParseError("ClinicalTrials.gov returned an unexpected search response.", {
      cause: result.error,
    });
  }
  return {
    trials: result.data.studies.map(toTrialSummary),
    totalCount: result.data.totalCount ?? null,
    nextPageToken: result.data.nextPageToken ?? null,
  };
}

export function parseStudyResponse(json: unknown): TrialDetail {
  const result = StudySchema.safeParse(json);
  if (!result.success) {
    throw new CtgovParseError("ClinicalTrials.gov returned an unexpected study record.", {
      cause: result.error,
    });
  }
  return toTrialDetail(result.data);
}

/** NCT IDs are "NCT" followed by exactly 8 digits. */
export const NCT_ID = /^NCT\d{8}$/;

export function isNctId(value: string | null | undefined): value is string {
  return typeof value === "string" && NCT_ID.test(value);
}

/** The official public record on ClinicalTrials.gov. */
export function officialRecordUrl(nctId: string): string {
  return `https://clinicaltrials.gov/study/${encodeURIComponent(nctId)}`;
}
