export type WorkplaceTypeOption = "" | "Remote" | "Hybrid" | "Onsite";
export type CommitmentTypeOption = "" | "Full Time" | "Part Time" | "Contract" | "Internship";
export type SeniorityLevelOption =
  | ""
  | "No Prior Experience Required"
  | "Entry Level"
  | "Mid Level"
  | "Senior Level";
export type DatePostedOption = "" | "1" | "3" | "7" | "14" | "30";

export type HiringCafeFilters = {
  searchQuery: string;
  workplaceType: WorkplaceTypeOption;
  commitmentType: CommitmentTypeOption;
  seniorityLevel: SeniorityLevelOption;
  dateFetchedPastNDays: DatePostedOption;
};

export type ParsedHiringCafeUrl = {
  filters: HiringCafeFilters;
  extraState: Record<string, unknown>;
  isSupportedUrl: boolean;
  hasExtraFilters: boolean;
};

export const EMPTY_HIRINGCAFE_FILTERS: HiringCafeFilters = {
  searchQuery: "",
  workplaceType: "",
  commitmentType: "",
  seniorityLevel: "",
  dateFetchedPastNDays: ""
};

const HIRINGCAFE_BASE_URL = "https://hiringcafe.com/";
const SUPPORTED_HOSTS = new Set([
  "hiringcafe.com",
  "www.hiringcafe.com",
  "hiring.cafe",
  "www.hiring.cafe",
  "hiringcafe.io",
  "www.hiringcafe.io"
]);

const WORKPLACE_VALUES = new Set<string>(["Remote", "Hybrid", "Onsite"]);
const COMMITMENT_VALUES = new Set<string>(["Full Time", "Part Time", "Contract", "Internship"]);
const SENIORITY_VALUES = new Set<string>([
  "No Prior Experience Required",
  "Entry Level",
  "Mid Level",
  "Senior Level"
]);
const DATE_POSTED_VALUES = new Set<string>(["1", "3", "7", "14", "30"]);

function isNonEmptyValue(value: unknown): boolean {
  if (value === null || value === undefined || value === "") return false;
  if (Array.isArray(value)) return value.length > 0;
  if (typeof value === "object") return Object.keys(value).length > 0;
  return true;
}

function extractSingleManagedOption<T extends string>(
  raw: unknown,
  allowed: Set<string>
): { value: T | ""; isExtra: boolean } {
  if (!Array.isArray(raw) || raw.length === 0) {
    return { value: "", isExtra: false };
  }
  if (raw.length === 1 && typeof raw[0] === "string" && allowed.has(raw[0])) {
    return { value: raw[0] as T, isExtra: false };
  }
  return { value: "", isExtra: true };
}

/**
 * Parses a HiringCafe search URL into visual filter dropdown values
 * while preserving any additional advanced `searchState` keys.
 */
export function parseHiringCafeUrl(rawUrl: string): ParsedHiringCafeUrl {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return {
      filters: { ...EMPTY_HIRINGCAFE_FILTERS },
      extraState: {},
      isSupportedUrl: true,
      hasExtraFilters: false
    };
  }

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(trimmed);
  } catch {
    return {
      filters: { ...EMPTY_HIRINGCAFE_FILTERS },
      extraState: {},
      isSupportedUrl: false,
      hasExtraFilters: false
    };
  }

  if (!SUPPORTED_HOSTS.has(parsedUrl.hostname.toLowerCase())) {
    return {
      filters: { ...EMPTY_HIRINGCAFE_FILTERS },
      extraState: {},
      isSupportedUrl: false,
      hasExtraFilters: false
    };
  }

  const rawState = parsedUrl.searchParams.get("searchState");
  if (!rawState) {
    return {
      filters: { ...EMPTY_HIRINGCAFE_FILTERS },
      extraState: {},
      isSupportedUrl: true,
      hasExtraFilters: false
    };
  }

  let stateObj: Record<string, unknown>;
  try {
    const decoded = JSON.parse(rawState) as unknown;
    if (!decoded || typeof decoded !== "object" || Array.isArray(decoded)) {
      return {
        filters: { ...EMPTY_HIRINGCAFE_FILTERS },
        extraState: {},
        isSupportedUrl: false,
        hasExtraFilters: false
      };
    }
    stateObj = decoded as Record<string, unknown>;
  } catch {
    return {
      filters: { ...EMPTY_HIRINGCAFE_FILTERS },
      extraState: {},
      isSupportedUrl: false,
      hasExtraFilters: false
    };
  }

  const searchQuery = typeof stateObj.searchQuery === "string" ? stateObj.searchQuery : "";
  const workplace = extractSingleManagedOption<WorkplaceTypeOption>(
    stateObj.workplaceTypes,
    WORKPLACE_VALUES
  );
  const commitment = extractSingleManagedOption<CommitmentTypeOption>(
    stateObj.commitmentTypes,
    COMMITMENT_VALUES
  );
  const seniority = extractSingleManagedOption<SeniorityLevelOption>(
    stateObj.seniorityLevel,
    SENIORITY_VALUES
  );

  let dateFetchedPastNDays: DatePostedOption = "";
  let dateIsExtra = false;
  if (stateObj.dateFetchedPastNDays !== undefined && stateObj.dateFetchedPastNDays !== null) {
    const dateStr = String(stateObj.dateFetchedPastNDays);
    if (DATE_POSTED_VALUES.has(dateStr)) {
      dateFetchedPastNDays = dateStr as DatePostedOption;
    } else if (isNonEmptyValue(stateObj.dateFetchedPastNDays)) {
      dateIsExtra = true;
    }
  }

  const managedKeys = new Set([
    "searchQuery",
    "workplaceTypes",
    "commitmentTypes",
    "seniorityLevel",
    "dateFetchedPastNDays"
  ]);

  let hasExtraFilters = workplace.isExtra || commitment.isExtra || seniority.isExtra || dateIsExtra;

  for (const [key, val] of Object.entries(stateObj)) {
    if (managedKeys.has(key)) continue;
    if (key === "sortBy" && val === "default") continue;
    if (isNonEmptyValue(val)) {
      hasExtraFilters = true;
      break;
    }
  }

  return {
    filters: {
      searchQuery,
      workplaceType: workplace.value,
      commitmentType: commitment.value,
      seniorityLevel: seniority.value,
      dateFetchedPastNDays
    },
    extraState: stateObj,
    isSupportedUrl: true,
    hasExtraFilters
  };
}

/**
 * Serializes visual filters back into a canonical `https://hiringcafe.com/?searchState=...` URL.
 * Preserves unknown/multi-select `searchState` fields unless that specific field was explicitly changed.
 */
export function buildHiringCafeUrl(
  filters: HiringCafeFilters,
  baseState: Record<string, unknown> = {},
  changedField?: keyof HiringCafeFilters
): string {
  const next: Record<string, unknown> = { ...baseState };

  if (filters.searchQuery.length > 0) {
    next.searchQuery = filters.searchQuery;
  } else {
    delete next.searchQuery;
  }

  if (filters.workplaceType) {
    next.workplaceTypes = [filters.workplaceType];
  } else if (changedField === undefined || changedField === "workplaceType") {
    delete next.workplaceTypes;
  }

  if (filters.commitmentType) {
    next.commitmentTypes = [filters.commitmentType];
  } else if (changedField === undefined || changedField === "commitmentType") {
    delete next.commitmentTypes;
  }

  if (filters.seniorityLevel) {
    next.seniorityLevel = [filters.seniorityLevel];
  } else if (changedField === undefined || changedField === "seniorityLevel") {
    delete next.seniorityLevel;
  }

  if (filters.dateFetchedPastNDays) {
    next.dateFetchedPastNDays = Number(filters.dateFetchedPastNDays);
  } else if (changedField === undefined || changedField === "dateFetchedPastNDays") {
    delete next.dateFetchedPastNDays;
  }

  if (Object.keys(next).length === 0) {
    return HIRINGCAFE_BASE_URL;
  }

  return `${HIRINGCAFE_BASE_URL}?searchState=${encodeURIComponent(JSON.stringify(next))}`;
}
