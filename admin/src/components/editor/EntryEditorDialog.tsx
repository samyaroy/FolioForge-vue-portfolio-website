import { useCallback, useMemo, useState } from 'react'
import { toast } from 'react-toastify'
import { Save, X } from 'lucide-react'
import { Button, IconButton, SelectField, TextareaField, TextField } from '@/components/form'
import type { PortfolioEntry } from '@/data/portfolioEntries'
import { driveFieldMode, fromDriveEditorValue, toDriveEditorValue } from '@/lib/driveLinks'
import { scalarFieldsOf, serializeScalarField } from '@/lib/entryScalarFields'
import { entryPresentation } from '@/lib/entryPresentation'
import { ExperienceProjectsEditor } from '@/components/editor/ExperienceProjectsEditor'
import { DescriptionLinesEditor } from '@/components/editor/DescriptionLinesEditor'
import { RichTextField } from '@/components/editor/RichTextField'
import { CurriculumEditor } from '@/components/editor/CurriculumEditor'
import { EducationSubFieldsEditor } from '@/components/editor/EducationSubFieldsEditor'
import { CredentialLinksEditor } from '@/components/editor/CredentialLinksEditor'
import { curriculumDraft, serializeCurriculum } from '@/lib/curriculum'
import { credentialLinksDraft, serializeCredentialLinks } from '@/lib/credentialLinks'
import { projectLinksDraft, serializeProjectLinks } from '@/lib/projectLinks'
import { objectFieldsDraft, serializeObjectFields } from '@/lib/objectFields'
import { listFieldsDraft, serializeListFields } from '@/lib/listFields'
import { ProjectLinksEditor } from '@/components/editor/ProjectLinksEditor'
import { ObjectFieldsEditor } from '@/components/editor/ObjectFieldsEditor'
import { ListFieldsEditor } from '@/components/editor/ListFieldsEditor'
import { fieldCaption } from '@/lib/fieldNames'
import { credentialStyleOf, fieldKeys, galleryImagesKeyOf, listChoicesOf, listFieldsOf, nestedListFieldsOf, objectFieldsOf, type EntryField } from '../../../../src/config/entryFields.ts'
import { mentoredProjectLinkCategories, ongoingProjectLinkCategories, projectLinkCategories } from '../../../../src/config/projectLinkCategories.ts'
import { ENTRY_ENABLED_KEY } from '../../../../src/config/entryStatus.ts'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { LogoSelector } from '@/components/editor/LogoSelector'
import { GalleryTagsEditor } from '@/components/editor/GalleryTagsEditor'
import { GalleryImagesEditor } from '@/components/editor/GalleryImagesEditor'
import { RoleLinkField } from '@/components/editor/RoleLinkField'
import { useGalleryUploads } from '@/hooks/useGalleryUploads'
import { hasDefinedTag, type GalleryTag } from '@/lib/galleryTags'
import { galleryImagesDraft, serializeGalleryImages } from '@/lib/galleryImages'
import { CREDENTIAL_KEY, hasRoleLink, isWebsiteUrl, WEBSITE_KEY, WEBSITE_URL_ERROR } from '@/lib/roleLinks'

type EntryEditorDialogProps = {
  entry?: PortfolioEntry
  /**
   * Where the entry lives, outermost first: the page, its section, and the
   * group when the section has them. Blanks are dropped, so a caller can pass
   * a title it may not have. Without it the dialog can only say "entry", and
   * every collection's editor looks like every other one's.
   */
  context?: (string | undefined)[]
  fieldGroups: string[]
  /** Entry keys this section cannot be saved without; see PortfolioSection. */
  requiredFields?: string[]
  /** A list whose rows stand in for the entry's own fields; see PortfolioSection. */
  groupedBy?: string
  /** Values offered for the entry's `type` field; see PortfolioSection. */
  typeOptions?: readonly string[]
  /** Every field an entry carries, with nested shapes; see PortfolioSection. */
  entryFields?: readonly EntryField[]
  /** The tag vocabulary `tags` is picked from; see PortfolioSection. */
  tagOptions?: readonly GalleryTag[]
  isExperience?: boolean
  isEducation?: boolean
  onClose: () => void
  onSave: (entry: PortfolioEntry) => void
  /** A save in flight, so the dialog cannot be submitted twice. */
  saving?: boolean
}

function editableValue(value: unknown): string {
  if (value === null || value === undefined) return ''
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') return String(value)
  return JSON.stringify(value, null, 2)
}

const categoryStyles = {
  categories: projectLinkCategories,
  mentoredCategories: mentoredProjectLinkCategories,
  ongoingCategories: ongoingProjectLinkCategories,
} as const

/** The tags an editor field holds; anything unparseable reads as none. */
function chosenTags(value: string | undefined): string[] {
  try {
    const parsed: unknown = JSON.parse(value ?? '[]')
    return Array.isArray(parsed) ? parsed.filter((tag): tag is string => typeof tag === 'string' && Boolean(tag.trim())) : []
  } catch {
    return []
  }
}

/** A sub-field's name is one string or a list of them, none left blank. */
function hasSubFieldNames(value: unknown): boolean {
  const names = Array.isArray(value) ? value : [value]
  return names.length > 0 && names.every(name => typeof name === 'string' && Boolean(name.trim()))
}

/** How many documents a credential lists, when it is a list rather than one link. */
function listedCredentials(value: string | undefined): number | undefined {
  if (!value || !/^[[{]/.test(value)) return undefined
  try {
    const parsed: unknown = JSON.parse(value)
    return Array.isArray(parsed) ? parsed.length : 1
  } catch {
    return undefined
  }
}

/** Website links in list rows that the site would not show. */
function invalidRowWebsite(value: string): boolean {
  try {
    const rows: unknown = JSON.parse(value)
    return Array.isArray(rows) && rows.some(row => {
      const website = row && typeof row === 'object' ? (row as Record<string, unknown>)[WEBSITE_KEY] : undefined
      return typeof website === 'string' && Boolean(website.trim()) && !isWebsiteUrl(website)
    })
  } catch {
    return false
  }
}

function fieldKey(label: string) {
  return label.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/(^_|_$)/g, '')
}

export function EntryEditorDialog({ entry, context = [], fieldGroups, requiredFields = [], groupedBy, typeOptions = [], entryFields: schema = [], tagOptions = [], isExperience = false, isEducation = false, onClose, onSave, saving = false }: EntryEditorDialogProps) {
  // Nesting is read off the schema, so a collection declares its shape once.
  const scalarFields = useMemo(() => scalarFieldsOf(schema), [schema])
  const entryFields = useMemo(() => fieldKeys(schema), [schema])
  const objectFields = useMemo(() => objectFieldsOf(schema), [schema])
  const listFields = useMemo(() => listFieldsOf(schema), [schema])
  const nestedListFields = useMemo(() => nestedListFieldsOf(schema), [schema])
  const listChoices = useMemo(() => listChoicesOf(schema), [schema])
  const credentialStyle = useMemo(() => credentialStyleOf(schema), [schema])
  const imagesKey = useMemo(() => galleryImagesKeyOf(schema), [schema])
  // A role's credential and website are one choice, never two filled boxes.
  const roleLink = useMemo(() => !credentialStyle && hasRoleLink(entryFields), [credentialStyle, entryFields])
  // The category styles are edited the same way; they differ only in which
  // categories the card behind them renders.
  const isCategoryStyle = credentialStyle ? credentialStyle in categoryStyles : false
  const linkCategories = credentialStyle && credentialStyle in categoryStyles ? categoryStyles[credentialStyle as keyof typeof categoryStyles] : projectLinkCategories
  // What an untouched field holds before anything is typed into it.
  const blankValue = useCallback((key: string) => {
    if (objectFields[key]) return JSON.stringify(objectFieldsDraft(undefined, objectFields[key]))
    if (listFields[key] || key === imagesKey || scalarFields[key]?.type === 'json-array') return '[]'
    if (key === 'cred_link' && credentialStyle) return '[]'
    if (isExperience && (key === 'projects' || key === 'description')) return '[]'
    if (isEducation && key === 'sub_field') return '[]'
    if (tagOptions.length && key === 'tags') return '[]'
    return ''
  }, [objectFields, listFields, imagesKey, credentialStyle, isExperience, isEducation, tagOptions, scalarFields])

  const initialFields = useMemo(() => {
    if (entry) {
      // The schema decides which fields exist; the entry only fills them in.
      // Keys outside it stay, after the declared ones, so nothing is lost.
      const withSchema = { ...Object.fromEntries(entryFields.map(key => [key, entry.raw[key] ?? ''])), ...entry.raw }
      const base = isExperience ? { ...withSchema, projects: entry.raw.projects ?? [], description: Array.isArray(entry.raw.description) ? entry.raw.description : entry.raw.description ? [entry.raw.description] : [] } : isEducation ? { ...withSchema, sub_field: entry.raw.sub_field ?? [] } : withSchema
      // Nested values the dialog edits as their own controls rather than JSON.
      const drafts: Record<string, unknown> = {
        ...(credentialStyle === 'documents' ? { cred_link: credentialLinksDraft(base.cred_link) } : {}),
        ...(isCategoryStyle ? { cred_link: projectLinksDraft(base.cred_link) } : {}),
        ...(imagesKey ? { [imagesKey]: galleryImagesDraft(base[imagesKey]) } : {}),
        // Declared object keys are drafted even when the entry lacks them, so
        // one can be filled in; an untouched blank group writes no key.
        ...Object.fromEntries(Object.entries(objectFields).map(([key, fields]) => [key, objectFieldsDraft(base[key], fields)])),
        ...Object.fromEntries(Object.entries(listFields).map(([key, fields]) => [key, listFieldsDraft(base[key], fields, nestedListFields[key])])),
      }
      const raw = { ...base, ...drafts }
      // Values drafted above already hold what their editor should show, so the
      // Drive pass must skip them: a project link is a plain URL, not a file ID.
      const drafted = new Set(Object.keys(drafts))
      return Object.fromEntries(Object.entries(raw).filter(([key]) => !entry.readOnlyFields?.includes(key) && !(isEducation && key === 'cirriculum')).map(([key, value]) => [key, editableValue(drafted.has(key) ? value : toDriveEditorValue(value))]))
    }
    if (entryFields.length) return Object.fromEntries(entryFields.map(key => [key, blankValue(key)]))
    if (isExperience) return { job_role: '', type: '', company: '', location: '', time_period: '', description: '[]', cred_link: '[]', projects: '[]' }
    if (isEducation) return { type: '', degree: '', field: '', institution: '', location: '', time_period: '', gpa: '', cred_link: '[]', category: '', sub_field: '[]' }
    return Object.fromEntries(fieldGroups.map(label => [fieldKey(label), '']))
  }, [entry, fieldGroups, isExperience, isEducation, credentialStyle, isCategoryStyle, imagesKey, objectFields, listFields, nestedListFields, entryFields, blankValue])
  const [fields, setFields] = useState<Record<string, string>>(initialFields)
  // Photos uploaded for a gallery entry, published to the media host on save.
  const photos = useGalleryUploads({
    id: fields.id ?? '',
    images: imagesKey ? JSON.parse(fields[imagesKey] ?? '[]') as string[] : [],
    updateImages: change => {
      if (imagesKey) setFields(current => ({ ...current, [imagesKey]: JSON.stringify(change(JSON.parse(current[imagesKey] ?? '[]') as string[])) }))
    },
  })
  const [publishing, setPublishing] = useState(false)
  // Closing mid-publish would discard a photo the host may already hold.
  const close = () => { if (!publishing) onClose() }
  // A credential written as a list of documents is shown, and saved untouched.
  const keptCredentials = roleLink ? listedCredentials(initialFields[CREDENTIAL_KEY]) : undefined
  const [educationTab, setEducationTab] = useState('details')
  const [curriculum, setCurriculum] = useState(() => curriculumDraft(entry?.raw.cirriculum))
  const fieldOrder = ['job_role', 'type', 'company', 'department', 'location', 'time_period', 'supervisor']
  const orderedFields = isExperience
    ? [
      ...fieldOrder.filter(key => key in fields),
      ...Object.keys(fields).filter(key => !fieldOrder.includes(key) && !['cred_link', 'description', 'projects'].includes(key)),
      ...['cred_link', 'description', 'projects'].filter(key => key in fields),
    ].map(key => [key, fields[key]] as const)
    : Object.entries(fields)

  // Only fields the dialog actually shows are enforced, so an older entry that
  // never carried one of these keys stays editable. A grouped entry's rows
  // carry what its own fields would, so a field they hold is theirs to fill.
  const grouped = Boolean(groupedBy && listFields[groupedBy] && (JSON.parse(fields[groupedBy] ?? '[]') as unknown[]).length)
  const isRequired = (key: string) => requiredFields.includes(key) && key in fields && !(grouped && listFields[groupedBy!].includes(key))

  const saveEntry = async () => {
    if (!Object.values(fields).some(value => value.trim())) {
      toast.error('Enter content before saving.')
      return
    }
    const blank = Object.keys(fields).find(key => isRequired(key) && (listFields[key] ? !JSON.parse(fields[key] || '[]').length : !fields[key].trim()))
    if (blank) {
      toast.error(`Enter ${blank.replaceAll('_', ' ')} before saving.`)
      return
    }
    // Checked on every save, not only when the field was touched: an entry
    // carrying nothing but tags the file does not define appears under no
    // filter, however it came to be that way.
    if (tagOptions.length && 'tags' in fields && !hasDefinedTag(chosenTags(fields.tags), tagOptions)) {
      toast.error('Choose at least one gallery tag, or nothing can filter to this entry.')
      return
    }
    // ExternalLink.vue drops anything but an http(s) address without a word,
    // so a link the site would not show is stopped here instead.
    const website = fields[WEBSITE_KEY]
    if ((website?.trim() && !isWebsiteUrl(website)) || Object.keys(listFields).some(key => listFields[key].includes(WEBSITE_KEY) && invalidRowWebsite(fields[key] ?? '[]'))) {
      toast.error(WEBSITE_URL_ERROR)
      return
    }
    // Only once everything else is in order, so a form that cannot be saved
    // never puts a photo on the media host.
    let values = fields
    if (imagesKey && photos.pending) {
      setPublishing(true)
      try {
        values = { ...fields, [imagesKey]: JSON.stringify(await photos.publishAll(JSON.parse(fields[imagesKey] ?? '[]') as string[])) }
      } catch (error) {
        toast.error(error instanceof Error ? error.message : 'Could not publish the photos.')
        return
      } finally {
        setPublishing(false)
      }
    }
    try {
      const raw = { ...entry?.raw, ...Object.fromEntries(Object.entries(values).map(([key, value]) => {
        const original = entry?.raw[key]
        if (value === initialFields[key] && original !== undefined) return [key, original]
        if (scalarFields[key]) return [key, serializeScalarField(value, scalarFields[key])]
        if (credentialStyle === 'documents' && key === 'cred_link') return [key, serializeCredentialLinks(JSON.parse(value), original)]
        if (isCategoryStyle && key === 'cred_link') return [key, serializeProjectLinks(JSON.parse(value), original)]
        if (key === imagesKey) return [key, serializeGalleryImages(JSON.parse(value), original)]
        if (objectFields[key]) return [key, serializeObjectFields(JSON.parse(value), original, objectFields[key], key)]
        if (listFields[key]) return [key, serializeListFields(JSON.parse(value), original, listFields[key], fieldCaption(key).toLowerCase(), nestedListFields[key])]
        const structured = (original !== null && typeof original === 'object') || (isExperience && (key === 'projects' || key === 'description')) || (isEducation && key === 'sub_field') || (key === 'logo' && value.startsWith('[')) || (tagOptions.length > 0 && key === 'tags')
        const parsed: unknown = structured ? JSON.parse(value) : value
        if (isEducation && key === 'sub_field' && Array.isArray(parsed) && parsed.some(item => !item || typeof item !== 'object' || typeof item.label !== 'string' || !item.label.trim() || !hasSubFieldNames(item.name))) throw new Error('Enter a label and every name for each sub-field before saving.')
        if (isExperience && key === 'description' && Array.isArray(parsed) && parsed.some(line => typeof line !== 'string' || !line.trim())) throw new Error('Enter text for each description line before saving.')
        if (isExperience && key === 'projects' && Array.isArray(parsed) && parsed.some(project => !project || typeof project !== 'object' || typeof project.title !== 'string' || !project.title.trim())) throw new Error('Enter a title for each project before saving.')
        return [key, fromDriveEditorValue(parsed, original, key)]
      })) }
      // A declared field is always written, blank if empty, so every entry in
      // the collection keeps the same shape. Undeclared ones vanish as before.
      for (const key of Object.keys(raw)) {
        if (raw[key] !== undefined) continue
        if (scalarFields[key]) delete raw[key]
        else if (entryFields.includes(key)) raw[key] = null
        else delete raw[key]
      }
      for (const key of entryFields) if (!(key in raw) && !scalarFields[key]) raw[key] = ''
      if (isEducation && (entry?.raw.cirriculum !== undefined || Object.keys(curriculum).length)) raw.cirriculum = serializeCurriculum(curriculum, entry?.raw.cirriculum)
      const presentation = entry?.presentation ?? { titlePaths: ['title', 'name', 'organization', 'role', 'degree', ...(groupedBy ? [] : [Object.keys(values)[0]])], subtitlePaths: ['institution', 'date', 'location'], fallbackTitle: entry?.title ?? 'New entry', groupedBy }
      onSave({
        ...entry,
        id: entry?.id ?? `local-${Date.now()}`,
        ...entryPresentation(raw, presentation),
        presentation,
        raw,
      })
    } catch (error) {
      toast.error(error instanceof SyntaxError ? 'Invalid entry JSON. Check the nested fields before saving.' : error instanceof Error ? error.message : 'Could not update this entry. Your edits are still open.')
    }
  }

  const where = context.filter(Boolean).join(' · ')
  const what = entry ? entry.title : 'New entry'

  return (
    <div className="entry-dialog-backdrop" role="presentation" onMouseDown={close}>
      <section className="entry-dialog" role="dialog" aria-modal="true" aria-label={`${entry ? `Editing ${what}` : what}${where ? ` in ${where}` : ''}`} onMouseDown={event => event.stopPropagation()}>
        <header>
          <div><span>{where || 'Collection entry'}</span><h2>{what}</h2></div>
          {/* The heading names the entry; this says which of the two things
              you are doing to it, which the entry's own name cannot. */}
          <span className="entry-dialog-mode" data-mode={entry ? 'edit' : 'new'}>{entry ? 'Editing' : 'New'}</span>
          <IconButton variant="bare" size="none" label="Close editor" onClick={close}><X aria-hidden="true" /></IconButton>
        </header>
        {isEducation && <Tabs value={educationTab} onValueChange={setEducationTab} className="education-editor-tabs"><TabsList><TabsTrigger value="details">Education details</TabsTrigger><TabsTrigger value="curriculum">Curriculum</TabsTrigger></TabsList></Tabs>}
        <div className="entry-dialog-body" hidden={isEducation && educationTab !== 'details'}>
          <div className="entry-field-divider"><span>{isExperience ? 'Role details' : 'Entry fields'}</span>{!isExperience && <small>{Object.keys(fields).length}</small>}</div>
          {orderedFields.filter(([key]) => key !== ENTRY_ENABLED_KEY).map(([key, value], index) => {
            const scalar = scalarFields[key]
            if (scalar) {
              const label = fieldCaption(key)
              const change = (next: string) => setFields(current => ({ ...current, [key]: next }))
              if (scalar.type === 'boolean') return <SelectField key={key} label={label} value={value || '__default'} options={[{ value: '__default', label: 'Default' }, { value: 'true', label: 'Yes' }, { value: 'false', label: 'No' }]} onChange={next => change(next === '__default' ? '' : next)} />
              if (scalar.type === 'number' || scalar.type === 'date') return <TextField key={key} label={label} type={scalar.type === 'number' ? 'number' : 'date'} min={scalar.min} max={scalar.max} step={scalar.type === 'number' ? 1 : undefined} value={value} onChange={change} />
              return <TextareaField key={key} label={scalar.type === 'text-or-list' ? `${label} (one value or a JSON list)` : scalar.type === 'json-array' ? `${label} (JSON list)` : label} value={value} placeholder={scalar.placeholder} onChange={change} />
            }
            if (key === 'logo') return <LogoSelector key={key} multiple={typeof entry?.raw.logo !== 'string'} values={value.startsWith('[') ? JSON.parse(value) : value ? [value] : []} onChange={logos => setFields(current => ({ ...current, logo: typeof entry?.raw.logo === 'string' ? logos[0] ?? '' : JSON.stringify(logos) }))} />
            if (key === imagesKey) {
              return (
                <GalleryImagesEditor
                  key={key}
                  images={JSON.parse(value)}
                  fallbackId={fields.id ?? ''}
                  uploads={photos.photos}
                  onUpload={photos.upload}
                  onChange={images => { photos.prune(images); setFields(current => ({ ...current, [key]: JSON.stringify(images) })) }}
                />
              )
            }
            if (roleLink && key === WEBSITE_KEY) return null
            if (roleLink && key === CREDENTIAL_KEY) {
              return (
                <RoleLinkField
                  key={key}
                  credential={keptCredentials === undefined ? value : ''}
                  website={fields[WEBSITE_KEY] ?? ''}
                  keptCredentials={keptCredentials}
                  onChange={link => setFields(current => ({ ...current, [CREDENTIAL_KEY]: keptCredentials === undefined ? link.credential : current[CREDENTIAL_KEY], [WEBSITE_KEY]: link.website }))}
                />
              )
            }
            if (tagOptions.length && key === 'tags') return <GalleryTagsEditor key={key} options={tagOptions} tags={chosenTags(value)} onChange={tags => setFields(current => ({ ...current, tags: JSON.stringify(tags) }))} />
            if (isEducation && key === 'sub_field') return <EducationSubFieldsEditor key={key} subFields={JSON.parse(value)} onChange={subFields => setFields(current => ({ ...current, sub_field: JSON.stringify(subFields) }))} />
            if (isExperience && key === 'projects') return <ExperienceProjectsEditor key={key} projects={JSON.parse(value)} onChange={projects => setFields(current => ({ ...current, projects: JSON.stringify(projects) }))} />
            if (isExperience && key === 'description') return <DescriptionLinesEditor key={key} lines={JSON.parse(value)} onChange={lines => setFields(current => ({ ...current, description: JSON.stringify(lines) }))} />
            if (credentialStyle === 'documents' && key === 'cred_link') return <CredentialLinksEditor key={key} links={JSON.parse(value)} onChange={links => setFields(current => ({ ...current, cred_link: JSON.stringify(links) }))} />
            if (isCategoryStyle && key === 'cred_link') return <ProjectLinksEditor key={key} categories={linkCategories} links={JSON.parse(value)} onChange={links => setFields(current => ({ ...current, cred_link: JSON.stringify(links) }))} />
            if (objectFields[key]) return <ObjectFieldsEditor key={key} name={key} draft={JSON.parse(value)} onChange={draft => setFields(current => ({ ...current, [key]: JSON.stringify(draft) }))} />
            if (listFields[key]) return <ListFieldsEditor key={key} name={key} fields={listFields[key]} children={nestedListFields[key]} choices={listChoices[key]} rows={JSON.parse(value)} onChange={rows => setFields(current => ({ ...current, [key]: JSON.stringify(rows) }))} />
            if (key === 'type' && typeOptions.length) {
              // Only types the site recognises; an unrecognised value from the
              // YAML stays listed so opening the entry does not drop it.
              const types = typeOptions.map(type => ({ value: type, label: fieldCaption(type) }))
              const options = value && !types.some(type => type.value === value) ? [{ value, label: `${value} (unsupported)` }, ...types] : types
              return <SelectField key={key} label={fieldCaption(key)} placeholder="Select type" required={isRequired(key)} value={value} options={options} onChange={type => setFields(current => ({ ...current, type }))} />
            }
            const isStructured = value.includes('\n') || value.startsWith('{') || value.startsWith('[')
            // Prose the site renders through SmartLink, so it can carry the
            // same marks wherever it is written rather than only on experience.
            if (key === 'description' && (!isStructured || groupedBy === 'affiliation')) {
              return <RichTextField key={key} label={groupedBy === 'affiliation' ? 'Shared description' : fieldCaption(key)} required={isRequired(key)} value={value} onChange={next => setFields(current => ({ ...current, description: next }))} />
            }
            // Outside a role-link choice the website has a box of its own,
            // which "Ext link" would not explain.
            const caption = key === WEBSITE_KEY ? 'Website (https:// link, opens in a new tab)' : fieldCaption(key)
            const label = `${caption}${!isStructured && driveFieldMode(key, entry?.raw[key]) ? ' (Drive file ID / URL)' : ''}`
            const change = (next: string) => setFields(current => ({ ...current, [key]: next }))
            return isStructured
              ? <TextareaField key={key} label={label} required={isRequired(key)} value={value} onChange={change} />
              : <TextField key={key} label={label} required={isRequired(key)} value={value} onChange={change} autoFocus={index === 0} />
          })}
        </div>
        {isEducation && <div className="entry-dialog-body curriculum-tab-body" hidden={educationTab !== 'curriculum'}><CurriculumEditor curriculum={curriculum} onChange={setCurriculum} /></div>}
        <footer><Button variant="outline" onClick={onClose} disabled={saving || publishing}>Cancel</Button><Button onClick={() => void saveEntry()} disabled={saving || publishing}><Save aria-hidden="true" /> {publishing ? 'Publishing photos...' : saving ? 'Saving...' : 'Save'}</Button></footer>
      </section>
    </div>
  )
}
