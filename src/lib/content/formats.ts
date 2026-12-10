export const CREATIVE_FORMATS = {
  photography: "Photography",
  film: "Film and video",
  audio: "Sound and music",
  art: "Art and design",
  literature: "Literature",
  interactive: "Interactive work",
  multidisciplinary: "Multidisciplinary work",
} as const;

export const WORK_REFERENCES = [{ type: "article" }, { type: "paper" }, { type: "creativeWork" }];
export const COLLECTION_SECTIONS = { introduction: "Introduction", credits: "Creative credits", featured: "Featured work", works: "Works", notes: "Curatorial notes" } as const;
export const COLLECTION_ORDER = Object.keys(COLLECTION_SECTIONS) as (keyof typeof COLLECTION_SECTIONS)[];
