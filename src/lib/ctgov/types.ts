import type { LatLon } from "@/lib/geo/distance";

import type { StudyType, TrialPhase, TrialSex, TrialStatus } from "./labels";

/** A study site, normalised from `contactsLocationsModule.locations[]`. */
export interface TrialLocation {
  facility: string;
  city: string;
  state: string;
  zip: string;
  country: string;
  /** Site-level recruitment status (can differ from the overall status). */
  status: TrialStatus | null;
  point: LatLon | null;
  contacts: TrialContact[];
}

export interface TrialContact {
  name: string;
  role: string;
  phone: string;
  email: string;
}

export interface TrialIntervention {
  type: string;
  name: string;
  description: string;
}

/** Everything a results card needs. Contains public registry data only. */
export interface TrialSummary {
  nctId: string;
  title: string;
  acronym: string;
  status: TrialStatus;
  phases: TrialPhase[];
  studyType: StudyType | null;
  conditions: string[];
  interventions: TrialIntervention[];
  sponsor: string;
  briefSummary: string;
  minAge: string;
  maxAge: string;
  sex: TrialSex;
  healthyVolunteers: boolean | null;
  enrollment: number | null;
  startDate: string;
  lastUpdated: string;
  locations: TrialLocation[];
}

export interface TrialArm {
  label: string;
  type: string;
  description: string;
  interventionNames: string[];
}

export interface TrialOutcome {
  measure: string;
  timeFrame: string;
  description: string;
}

/** The full record shown on the trial page. */
export interface TrialDetail extends TrialSummary {
  officialTitle: string;
  detailedDescription: string;
  eligibilityText: string;
  stdAges: string[];
  arms: TrialArm[];
  primaryOutcomes: TrialOutcome[];
  secondaryOutcomes: TrialOutcome[];
  allocation: string;
  masking: string;
  primaryPurpose: string;
  primaryCompletionDate: string;
  completionDate: string;
  firstPosted: string;
  collaborators: string[];
  centralContacts: TrialContact[];
  officials: { name: string; affiliation: string; role: string }[];
  hasResults: boolean;
}

/** A trial annotated with the distance to the chosen place. */
export interface RankedTrial {
  trial: TrialSummary;
  /** Nearest site to the search origin, or null when there is no origin or no coordinates. */
  nearestSite: TrialLocation | null;
  distance: number | null;
}

export interface SearchPage {
  trials: TrialSummary[];
  totalCount: number | null;
  nextPageToken: string | null;
}
