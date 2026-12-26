import { RESOURCE_LEVELS } from './resourceLevels.ts'

/**
 * The canonical field list for each content collection, in the order the editor
 * shows them.
 *
 * Every entry in a collection carries every key, blank where it does not apply,
 * so a field is never missing just because one entry never used it: a project
 * without a DOI still offers the `doi` box. The editor writes the full set back
 * when an entry is saved.
 *
 * The lists come from the keys the content already uses, plus keys the site
 * renders but no entry happens to fill in yet. A collection with no entries to
 * learn from is left out until its shape is settled.
 */
/**
 * One item a menu offers: what is saved, and what it reads as. An empty value
 * names the blank choice, which reads "None" otherwise.
 */
export type FieldChoice = { value: string; label: string }

/**
 * A field is either a plain key, or a key with the shape of what sits inside
 * it: an object edited as named sub-fields, a list edited as rows of columns,
 * a credential holder, or a list of gallery image keys. The first sub-field or
 * column is the head — the rest mean nothing without it. A column named in
 * `choices` is picked from a menu rather than typed.
 */
export type EntryField =
  | string
  | { key: string; type: 'number' | 'boolean' | 'date' | 'text-or-list' | 'json-array' | 'multiline'; min?: number; max?: number; placeholder?: string }
  | { key: string; object: readonly string[] }
  | { key: string; list: readonly string[]; children?: Record<string, readonly string[]>; choices?: Record<string, readonly FieldChoice[]> }
  | { key: string; credentials: 'documents' | 'categories' | 'mentoredCategories' | 'ongoingCategories' }
  | { key: string; images: 'gallery' }

/** Only a paid material says so; "No" leaves the key out. */
const PAID_CHOICES = [{ value: '', label: 'No' }, { value: 'true', label: 'Yes' }] as const

export const entryFields = {
  experience: ['job_role', 'type', 'company', 'department', 'location', 'time_period', 'supervisor', 'projects', 'description', { key: 'cred_link', credentials: 'documents' }],
  // `ext_link` is a site the card links to beside its credentials, not
  // instead of them, so it stays its own box rather than a role-link choice.
  education: ['type', 'degree', 'field', 'sub_field', 'institution', 'campus', 'location', 'time_period', 'current_level', 'gpa', 'category', { key: 'cred_link', credentials: 'documents' }, 'ext_link'],
  researchInterests: ['key'],
  announcements: ['message', 'icon'],
  // Achievements carry no `prize`; they share the set and leave it blank, as
  // an education entry without a GPA does.
  awards: ['title', 'id', 'year', 'organization', 'category', 'prize', 'description', 'cred_link'],

  projects: ['title', 'type', 'description', 'role', 'affiliation', 'tech_stack', 'time_period', { key: 'guide', object: ['name', 'title', 'department', 'institution'] }, { key: 'collaborators', list: ['name', 'email', 'linkedin', 'github', 'orcid', 'link'] }, 'doi', 'logo', { key: 'cred_link', credentials: 'categories' }],
  articles: ['title', { key: 'publication', object: ['name', 'host'] }, { key: 'collaborators', list: ['name', 'email', 'linkedin', 'github', 'orcid', 'link'] }, 'field', 'article_type', 'type', 'date', 'link', 'cred_link'],

  // The card renders `instructor`, `institution` and `duration` although no
  // entry fills them in yet; they are declared so one can be, without hand
  // editing the YAML. `guide` is the same role under the older name.
  ongoingProjects: ['title', 'type', 'description', 'affiliation', 'tech_stack', 'time_period', 'instructor', 'institution', 'duration', { key: 'guide', object: ['name', 'title', 'department', 'institution'] }, { key: 'collaborators', list: ['name', 'email', 'linkedin', 'github', 'orcid', 'link'] }, { key: 'cred_link', credentials: 'ongoingCategories' }],

  // A mentoring engagement: one internship programme, mentored once. The
  // projects it produced are their own collection.
  mentoringEngagements: ['semester', 'role', 'programme', 'time_period', 'focus', { key: 'institution', object: ['name', 'location'] }],
  otherTeaching: ['title', 'role', { key: 'institution', object: ['name', 'location'] }, 'duration', 'audience', 'students', 'description', 'link'],
  mentoredProjects: ['title', 'course', { key: 'students', list: ['name', 'email', 'Linkedin'] }, 'registration_number', { key: 'affiliation', object: ['name', 'location'] }, 'description', { key: 'cred_link', credentials: 'mentoredCategories' }],

  memberships: ['organization', 'chapter', 'role', 'membership_id', 'period', 'location', 'cred_link'],
  // People on the Collaborators tab. `type` is mentor, guide or peer. A person
  // can have several affiliations, and `projects` are titles that link to
  // their cards, so both take one value or a list.
  collaborators: ['name', 'type', 'role', { key: 'affiliation', type: 'text-or-list' }, 'location', 'period', { key: 'projects', type: 'text-or-list' }],
  internships: ['role', 'type', 'company', 'department', 'location', 'time_period', { key: 'guide', object: ['name', 'title', 'institution'] }, 'project', 'description', 'cred_link'],
  // Teammates are `collaborators`, the same list projects use, so a teammate
  // gets the same columns and contact icons as a project collaborator.
  competitions: ['title', 'type', 'event', 'host', 'location', 'date', 'result', 'prize', 'category', 'team_name', { key: 'collaborators', list: ['name', 'email', 'linkedin', 'github', 'orcid', 'link'] }, 'description', 'link', 'gallery', 'cred_link'],
  certifications: ['title', { key: 'issuer', object: ['institution', 'platform', 'location'] }, 'instructor', 'date', 'duration', 'tag', 'logo', 'cred_link'],

  // An event can have several hosts -- a host institute and an industry
  // partner, say -- so `institution` (and a conference's `organizer`) is a list
  // of rows, never one text box. Each collection offers the columns its card
  // renders: a workshop shows a host's role, a conference only its name.
  // `gallery` is a gallery.yml post id; conference, bootcamp and workshop
  // cards link to that post.
  conferences: ['title', { key: 'organizer', list: ['name', 'department'] }, { key: 'institution', list: ['name'] }, 'location', 'date', 'link', 'cred_link', 'gallery'],
  fdps: ['title', { key: 'institution', list: ['name', 'department', 'role', 'location'] }, 'date', 'duration', 'mode', 'cred_link'],
  // `special` marks a workshop to set apart on the Workshops tab (a navy
  // border instead of steel). The Other Learning Engagements popup keeps its
  // own colour either way.
  workshops: ['title', { key: 'special', type: 'boolean' }, 'instructor', { key: 'institution', list: ['name', 'department', 'role', 'location'] }, 'date', 'duration', 'mode', 'cred_link', 'details_cred', 'gallery'],
  bootcamps: ['title', 'instructor', { key: 'institution', list: ['name', 'department', 'location'] }, 'location', 'date', 'duration', 'cirriculum', 'link', 'cred_link', 'gallery'],
  otherLearning: ['title', 'type', 'speaker', 'host', 'date', 'mode', 'link', 'cred_link'],

  // One leadership entry can hold several roles, each at its own organisation,
  // with its own host and period. `cred_link` on an affiliation may be a list
  // of labelled documents, which is preserved rather than edited here.
  //
  // In both co-curricular collections a role carries either `cred_link` (a
  // document, opened in the viewer) or `ext_link` (a site, opened in a new
  // tab) -- never both; the card shows the credential if both are set. Where
  // the two sit side by side, the admin edits them as one choice. `ext_link`
  // belongs to the role, unlike `organization.web_link`, which is the
  // organisation's own site.
  leadership: [{ key: 'affiliation', list: ['role', 'enabled', 'organization.name', 'organization.web_link', 'host.name', 'host.web_link', 'institute', 'time_period', 'description', 'cred_link', 'ext_link', 'gallery'] }, 'description', 'gallery'],
  volunteering: ['role', 'organization', { key: 'roles', list: ['role', 'enabled', 'organization', 'time_period', 'skills', 'cred_link', 'ext_link', 'gallery', 'field'], children: { field: ['sub_field', 'enabled', 'time_period', 'skills'] } }, { key: 'field', list: ['sub_field', 'enabled', 'time_period', 'skills'] }, 'time_period', 'cred_link', 'ext_link', 'gallery'],
  hostedEvents: ['title', 'event_type', 'guest_speakers', 'institution', 'date', 'mode'],

  facts: ['title', 'description', 'icon'],
  // `source` is where the line is from -- a book, a film -- and is optional.
  pageQuotes: ['text', 'author', 'source'],

  // The CV library (src/content/cv/library.yml). A row's keys beyond these are
  // wording variants, which the editor shows as columns of their own; `tags`
  // is left to the YAML.
  cvEntries: ['ref', 'id', 'title', 'subtitle', 'tech', 'context', 'link', 'link_label', 'location', 'period', 'coursework', 'short_title', 'short_context'],
  cvBullets: ['id', 'ref', 'kind', 'text'],
  cvSummaries: ['id', 'text'],
  cvSkills: ['id', 'label', 'text'],
  cvInterests: ['id', 'text'],
  galleryItems: ['id', 'title', 'type', 'event', 'location', 'date', 'caption', 'tags', 'featured', { key: 'images', images: 'gallery' }, 'manifestDescription', 'externalUrl'],
  studyMaterial: ['title', { key: 'materials', list: ['title', 'meta', 'level', 'instructor', 'distributor', 'logo', 'link', 'paid'], choices: { level: RESOURCE_LEVELS, paid: PAID_CHOICES } }],
  worthExploring: ['group', 'links'],
  worthSubscribing: ['group', 'id', 'icon', { key: 'links', list: ['label', 'url', 'cadence', 'speciality', 'incharge'] }],

  // Blog collections.
  blogRecommended: ['id', 'title', 'author', 'source', 'publisher', 'category', { key: 'year', type: 'number' }, { key: 'published', type: 'date' }, 'url', 'subtitle', { key: 'note', type: 'multiline' }, { key: 'readingMinutes', type: 'number' }, 'level'],
  blogReadings: ['id', 'title', 'author', 'genre', { key: 'date', type: 'date' }, 'description', { key: 'note', type: 'multiline' }, { key: 'rating', type: 'number', min: 1, max: 5 }, 'image', 'link'],
  blogMovies: ['id', 'title', 'director', 'genre', { key: 'year', type: 'number' }, { key: 'date', type: 'date' }, 'description', { key: 'note', type: 'multiline' }, { key: 'rating', type: 'number', min: 1, max: 5 }, 'image', 'link'],
  blogTravel: ['state', 'purpose', { key: 'home', type: 'boolean' }, { key: 'cities', type: 'json-array', placeholder: '[{"name":"Chennai","visits":1,"stayed":true,"stayReason":"College","home":false,"lat":13.08,"lng":80.27}]' }],
  blogHobbies: ['label', 'icon', { key: 'imageId', type: 'text-or-list' }, { key: 'image', type: 'text-or-list' }, { key: 'tint', type: 'boolean' }],
} as const satisfies Record<string, readonly EntryField[]>

/** Just the keys, in order. */
export function fieldKeys(fields: readonly EntryField[]): string[] {
  return fields.map(field => typeof field === 'string' ? field : field.key)
}

/** Keys edited as named sub-fields, mapped to those sub-fields. */
export function objectFieldsOf(fields: readonly EntryField[]): Record<string, readonly string[]> {
  return Object.fromEntries(fields.flatMap(field => typeof field !== 'string' && 'object' in field ? [[field.key, field.object]] : []))
}

/** Keys edited as rows, mapped to their columns. */
export function listFieldsOf(fields: readonly EntryField[]): Record<string, readonly string[]> {
  return Object.fromEntries(fields.flatMap(field => typeof field !== 'string' && 'list' in field ? [[field.key, field.list]] : []))
}

export function nestedListFieldsOf(fields: readonly EntryField[]): Record<string, Record<string, readonly string[]>> {
  return Object.fromEntries(fields.flatMap(field => typeof field !== 'string' && 'list' in field && field.children ? [[field.key, field.children]] : []))
}

/** Keys edited as rows, mapped to the columns picked from a menu. */
export function listChoicesOf(fields: readonly EntryField[]): Record<string, Record<string, readonly FieldChoice[]>> {
  return Object.fromEntries(fields.flatMap(field => typeof field !== 'string' && 'list' in field && field.choices ? [[field.key, field.choices]] : []))
}

/** The key that lists gallery image keys, if the collection has one. */
export function galleryImagesKeyOf(fields: readonly EntryField[]): string | undefined {
  const field = fields.find(item => typeof item !== 'string' && 'images' in item)
  return field && typeof field !== 'string' ? field.key : undefined
}

/** How this collection's `cred_link` is shaped, if it holds credentials. */
export function credentialStyleOf(fields: readonly EntryField[]): 'documents' | 'categories' | 'mentoredCategories' | 'ongoingCategories' | undefined {
  const field = fields.find(item => typeof item !== 'string' && 'credentials' in item)
  return field && typeof field !== 'string' && 'credentials' in field ? field.credentials : undefined
}

export type EntryCollection = keyof typeof entryFields
