/**
 * zod schemas for the parts of the ClinicalTrials.gov API v2 response that TrialSignpost reads.
 *
 * The API returns a deep `protocolSection` tree in which almost every module and field is
 * optional (older records and observational studies omit a lot). Every field is therefore
 * optional here and objects are loose (unknown keys are kept, not rejected), so a new field
 * upstream never breaks parsing. Normalisation into app types happens in `parse.ts`.
 *
 * Reference: https://clinicaltrials.gov/data-api/api (data model: /data-api/about-api/study-data-structure)
 */
import { z } from "zod";

const DateStruct = z.looseObject({ date: z.string().optional(), type: z.string().optional() });

export const GeoPointSchema = z.looseObject({ lat: z.number(), lon: z.number() });

export const ContactSchema = z.looseObject({
  name: z.string().optional(),
  role: z.string().optional(),
  phone: z.string().optional(),
  phoneExt: z.string().optional(),
  email: z.string().optional(),
});

export const LocationSchema = z.looseObject({
  facility: z.string().optional(),
  status: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  zip: z.string().optional(),
  country: z.string().optional(),
  contacts: z.array(ContactSchema).optional(),
  geoPoint: GeoPointSchema.optional(),
});

const InterventionSchema = z.looseObject({
  type: z.string().optional(),
  name: z.string().optional(),
  description: z.string().optional(),
});

const ArmGroupSchema = z.looseObject({
  label: z.string().optional(),
  type: z.string().optional(),
  description: z.string().optional(),
  interventionNames: z.array(z.string()).optional(),
});

const OutcomeSchema = z.looseObject({
  measure: z.string().optional(),
  description: z.string().optional(),
  timeFrame: z.string().optional(),
});

export const ProtocolSectionSchema = z.looseObject({
  identificationModule: z.looseObject({
    nctId: z.string(),
    briefTitle: z.string().optional(),
    officialTitle: z.string().optional(),
    acronym: z.string().optional(),
  }),
  statusModule: z
    .looseObject({
      overallStatus: z.string().optional(),
      lastUpdatePostDateStruct: DateStruct.optional(),
      startDateStruct: DateStruct.optional(),
      primaryCompletionDateStruct: DateStruct.optional(),
      completionDateStruct: DateStruct.optional(),
      studyFirstPostDateStruct: DateStruct.optional(),
    })
    .optional(),
  sponsorCollaboratorsModule: z
    .looseObject({
      leadSponsor: z.looseObject({ name: z.string().optional() }).optional(),
      collaborators: z.array(z.looseObject({ name: z.string().optional() })).optional(),
    })
    .optional(),
  descriptionModule: z
    .looseObject({
      briefSummary: z.string().optional(),
      detailedDescription: z.string().optional(),
    })
    .optional(),
  conditionsModule: z
    .looseObject({
      conditions: z.array(z.string()).optional(),
      keywords: z.array(z.string()).optional(),
    })
    .optional(),
  designModule: z
    .looseObject({
      studyType: z.string().optional(),
      phases: z.array(z.string()).optional(),
      designInfo: z
        .looseObject({
          allocation: z.string().optional(),
          primaryPurpose: z.string().optional(),
          maskingInfo: z.looseObject({ masking: z.string().optional() }).optional(),
        })
        .optional(),
      enrollmentInfo: z
        .looseObject({ count: z.number().optional(), type: z.string().optional() })
        .optional(),
    })
    .optional(),
  armsInterventionsModule: z
    .looseObject({
      armGroups: z.array(ArmGroupSchema).optional(),
      interventions: z.array(InterventionSchema).optional(),
    })
    .optional(),
  outcomesModule: z
    .looseObject({
      primaryOutcomes: z.array(OutcomeSchema).optional(),
      secondaryOutcomes: z.array(OutcomeSchema).optional(),
    })
    .optional(),
  eligibilityModule: z
    .looseObject({
      eligibilityCriteria: z.string().optional(),
      healthyVolunteers: z.boolean().optional(),
      sex: z.string().optional(),
      minimumAge: z.string().optional(),
      maximumAge: z.string().optional(),
      stdAges: z.array(z.string()).optional(),
    })
    .optional(),
  contactsLocationsModule: z
    .looseObject({
      centralContacts: z.array(ContactSchema).optional(),
      overallOfficials: z
        .array(
          z.looseObject({
            name: z.string().optional(),
            affiliation: z.string().optional(),
            role: z.string().optional(),
          }),
        )
        .optional(),
      locations: z.array(LocationSchema).optional(),
    })
    .optional(),
});

export const StudySchema = z.looseObject({
  protocolSection: ProtocolSectionSchema,
  hasResults: z.boolean().optional(),
});

export const SearchResponseSchema = z.looseObject({
  studies: z.array(StudySchema),
  totalCount: z.number().optional(),
  nextPageToken: z.string().optional(),
});

/** `/api/int/suggest` returns a plain array of strings. */
export const SuggestResponseSchema = z.array(z.string());

export const StatsSizeSchema = z.looseObject({ totalStudies: z.number() });

export type RawStudy = z.infer<typeof StudySchema>;
export type RawLocation = z.infer<typeof LocationSchema>;
export type RawContact = z.infer<typeof ContactSchema>;
export type SearchResponse = z.infer<typeof SearchResponseSchema>;
