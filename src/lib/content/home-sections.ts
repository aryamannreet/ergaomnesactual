export const HOME_V2_SECTIONS = {
  introduction: "Introduction",
  lead: "Featured work",
  branches: "The two branches",
  originals: "Recent Originals",
  latest: "Latest Publications",
  collections: "Collections",
  about: "The institution",
  contribute: "Contribute",
  newsletter: "Newsletter",
} as const;

export const DEFAULT_HOME_ORDER = Object.keys(HOME_V2_SECTIONS) as (keyof typeof HOME_V2_SECTIONS)[];
