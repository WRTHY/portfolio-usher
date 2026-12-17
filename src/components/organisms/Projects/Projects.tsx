import { useEffect, useId, useRef, useState } from 'react'
import type { MouseEvent, ReactNode } from 'react'
import { FaGithub } from 'react-icons/fa6'
import ExpandToggle from '../../atoms/ExpandToggle/ExpandToggle'
import LoopingClip from '../../atoms/LoopingClip/LoopingClip'
import Reveal from '../../atoms/Reveal/Reveal'
import CodePanel from '../../molecules/CodePanel/CodePanel'
import PipelineStages from '../../molecules/PipelineStages/PipelineStages'
import PrintTable from '../../molecules/PrintTable/PrintTable'
import type { Print, PrintPlacement } from '../../molecules/PrintTable/PrintTable'
import SectionHeader from '../../molecules/SectionHeader/SectionHeader'
import StatStrip from '../../molecules/StatStrip/StatStrip'
import { apiTestingIntro } from '../../../content/apiTesting'
import { codeExamples } from '../../../content/codeExamples'
import { links } from '../../../content/links'
import { getSectionLabel } from '../../../content/navigation'
import { pipeline, pipelineStages, tierOf } from '../../../content/pipeline'
import type { PipelineChoice, StageId } from '../../../content/pipeline'
import { nudgeMedia, nudgeStats, projectsCopy } from '../../../content/projects'
import { testCounts } from '../../../content/testCounts.generated'
import usePrefersReducedMotion from '../../../hooks/usePrefersReducedMotion'
import { FOLLOW_DURATION, useAccordion } from '../../../hooks/useAccordion'
import { isRowToggleClick } from '../../../utils/rowToggle'
import { scrollToTopFollowing } from '../../../utils/scrollToTopFollowing'
import styles from './Projects.module.css'

const sectionLabel = getSectionLabel('projects')

// The projects, numbered: an index beside the title jumps to any of them,
// so the later ones are known about without scrolling to find them.
const projects = [
  { number: '01', id: 'project-nudge', name: projectsCopy.nudge.name },
  { number: '02', id: 'project-site', name: projectsCopy.site.headline },
  { number: '03', id: 'project-api', name: projectsCopy.api.name },
] as const

type Project = (typeof projects)[number]
type ProjectId = Project['id']

// A project's "+": the row's own toggle, a direct child of its article.
const toggleOf = (id: ProjectId) =>
  document.getElementById(id)?.querySelector<HTMLButtonElement>(':scope > button[aria-expanded]')

const examplesFor = (ids: readonly string[]) => codeExamples.filter((example) => ids.includes(example.id))

// Each stage's test count: the sum of the suites it runs.
const stageCounts = Object.fromEntries(
  pipelineStages
    .filter((stage) => stage.counts.length > 0)
    .map((stage) => [
      stage.id,
      stage.counts.reduce((sum, id) => sum + (testCounts.suites.find((suite) => suite.id === id)?.count ?? 0), 0),
    ]),
) as Partial<Record<StageId, number>>

// What the code panel shows for the diagram's choice: the pipeline file, or
// a stage's code, with a line saying where it sits in the run.
const panelFor = (choice: PipelineChoice) => {
  if (choice === 'pipeline') {
    return {
      examples: pipeline.start.examples,
      name: pipeline.start.name,
      note: `Starts every run · calls tiers 1 to ${pipeline.tiers.length}, in order`,
    }
  }
  const stage = pipelineStages.find((item) => item.id === choice)!
  return {
    examples: stage.examples,
    name: stage.name,
    note: `Tier ${tierOf(choice).number} of ${pipeline.tiers.length} · ${stage.workflow}, called by ${pipeline.workflow}`,
  }
}

const apiExamples = codeExamples.filter((example) => example.testingType === 'api')

type ProjectRowProps = {
  project: Project
  open: boolean
  onToggle: () => void
  /** The project's repo, linked beside its name. */
  repo: string
  /** Shown under the name, open or closed. */
  intro: ReactNode
  /** What opening the row shows. */
  children: ReactNode
}

// One project: its number, name and intro, then everything else in a region
// that opens in place, like the ledgers above. A click anywhere on the intro
// opens or closes it too.
function ProjectRow({ project, open, onToggle, repo, intro, children }: ProjectRowProps) {
  const regionId = useId()
  const regionRef = useRef<HTMLDivElement>(null)

  const handleClick = (event: MouseEvent<HTMLElement>) => {
    if (isRowToggleClick(event.target, [regionRef.current])) onToggle()
  }

  return (
    <article id={project.id} className={styles.project} data-testid={project.id} data-accordion-row={project.id} onClick={handleClick}>
      <div className={styles.head}>
        <div className={styles.titleLine}>
          <h3 className={styles.projectName}>
            <span className={styles.number}>{project.number}</span>
            {project.name}
          </h3>
          <a
            className={styles.repoLink}
            href={repo}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`${projectsCopy.repoLink}: ${project.name}`}
          >
            <FaGithub aria-hidden="true" />
            {projectsCopy.repoLink}
          </a>
        </div>
        {intro}
      </div>
      <ExpandToggle
        className={styles.toggle}
        expanded={open}
        onToggle={onToggle}
        controls={regionId}
        label={`Open: ${project.name}`}
      />
      <Reveal id={regionId} ref={regionRef} open={open} className={styles.body}>
        {children}
      </Reveal>
    </article>
  )
}

// Where each of Nudge's prints lies on the table, wide: Today biggest, on
// the left; the project page behind it, top right; the focus screen across
// the middle; the phone on top at the right edge; the clip low left.
const printPlacements: Record<string, PrintPlacement> = {
  today: { x: 0, y: 4, width: 56, rotate: -3, layer: 3 },
  project: { x: 44, y: 0, width: 38, rotate: 4, layer: 2 },
  focus: { x: 34, y: 48, width: 40, rotate: -1.5, layer: 4 },
  phone: { x: 81, y: 22, width: 19, rotate: 7, layer: 5, narrowWidth: 45 },
  clip: { x: 3, y: 64, width: 28, rotate: 2.5, layer: 5 },
}

const { shots, clip } = nudgeMedia

// In reading order: the screenshots, then the clip.
const nudgePrints: Print[] = [
  ...shots.map((shot) => ({
    id: shot.id,
    caption: shot.caption,
    placement: printPlacements[shot.id],
    media: <img src={shot.src} alt={shot.alt} width={shot.width} height={shot.height} loading="lazy" />,
  })),
  {
    id: clip.id,
    caption: clip.caption,
    placement: printPlacements[clip.id],
    media: <LoopingClip src={clip.src} poster={clip.poster} label={clip.label} width={clip.width} height={clip.height} />,
  },
]

// Nudge opened: its screens as prints scattered on a table, across the
// row, then the story beside how it's tested.
function NudgeDetails() {
  return (
    <div className={styles.nudgeInner}>
      <PrintTable prints={nudgePrints} label="Screens from Nudge" />

      <div className={styles.nudgeText}>
        <div className={styles.nudgeStory}>
          <p>{projectsCopy.nudge.story}</p>
          <p className={styles.nudgeAside}>{projectsCopy.nudge.builtWith}</p>
        </div>

        <div className={styles.nudgeTesting}>
          <h4 className={styles.subheading}>{projectsCopy.nudge.testingHeading}</h4>
          <p>{projectsCopy.nudge.testing}</p>
          <StatStrip stats={nudgeStats} label={`${projectsCopy.nudge.testingHeading}: in numbers`} />
          <a className={styles.repoLink} href={links.nudgeHealth} target="_blank" rel="noopener noreferrer">
            {projectsCopy.nudge.healthLink}
          </a>
        </div>
      </div>
    </div>
  )
}

// The page's one violet section, holding three numbered projects. 01 is
// Nudge, a desktop app of James's, and starts open. 02 is this site's own
// testing, told through the CI pipeline it runs in (three tiers, cheapest
// first, each gating the next), which is also the way into its code. 03 is
// a separate suite against a third-party API, not part of this site's
// testing, so it sits apart under its own name.
function Projects() {
  const [choice, setChoice] = useState<PipelineChoice>('e2e')
  // One project open at a time; Nudge, 01, starts open.
  const { openId, setOpenId, toggle, scopeRef } = useAccordion<HTMLElement>('project-nudge')
  const stopJump = useRef<() => void>(undefined)
  const prefersReducedMotion = usePrefersReducedMotion()
  const panel = panelFor(choice)

  useEffect(() => () => stopJump.current?.(), [])

  // The index opens only the project it names, folding the other away, and
  // brings it to the top of the page. Focus moves to its "+", so the
  // keyboard carries on from there.
  const jumpTo = (event: MouseEvent<HTMLAnchorElement>, id: ProjectId) => {
    event.preventDefault()
    setOpenId(id)
    const element = document.getElementById(id)
    if (!element) return
    // The other projects' opened regions, which are about to fold away.
    const folding =
      openId && openId !== id
        ? [document.getElementById(toggleOf(openId as ProjectId)?.getAttribute('aria-controls') ?? '')].filter((region) => region !== null)
        : []
    toggleOf(id)?.focus({ preventScroll: true })
    stopJump.current?.()
    stopJump.current = scrollToTopFollowing(element, {
      duration: FOLLOW_DURATION,
      reducedMotion: prefersReducedMotion,
      folding,
    })
  }

  const rowProps = (project: Project) => ({
    project,
    open: openId === project.id,
    onToggle: () => toggle(project.id),
  })

  const [nudge, site, api] = projects

  const index = (
    <ol className={styles.index} aria-label="Projects in this section">
      {projects.map((project) => (
        <li key={project.id}>
          <a href={`#${project.id}`} onClick={(event) => jumpTo(event, project.id)}>
            <span className={styles.number}>{project.number}</span>
            {project.name}
          </a>
        </li>
      ))}
    </ol>
  )

  return (
    // data-surface marks it for fixed chrome passing over it (the left rail),
    // which switches to the violet field's colours here.
    <section ref={scopeRef} id="projects" className={styles.projects} aria-labelledby="projects-heading" data-surface="accent">
      <div className={styles.onField}>
        <SectionHeader id="projects-heading" title={sectionLabel} count={projects.length} aside={index} />

        <ProjectRow
          {...rowProps(nudge)}
          repo={links.nudgeRepo}
          intro={<p className={styles.description}>{projectsCopy.nudge.intro}</p>}
        >
          <NudgeDetails />
        </ProjectRow>

        <ProjectRow
          {...rowProps(site)}
          repo={links.portfolioRepo}
          intro={<p className={styles.description}>{projectsCopy.site.description}</p>}
        >
          <div className={styles.siteInner}>
            <PipelineStages
              label={projectsCopy.site.pipelineLabel}
              start={pipeline.start}
              tiers={pipeline.tiers}
              counts={stageCounts}
              value={choice}
              onChange={setChoice}
            />

            <CodePanel
              className={styles.page}
              key={choice}
              examples={examplesFor(panel.examples)}
              frameworkLabel={`${panel.name} framework`}
              note={panel.note}
            />
          </div>
        </ProjectRow>

        <ProjectRow
          {...rowProps(api)}
          repo={links.apiTestingRepo}
          intro={<p className={styles.apiSummary}>{projectsCopy.api.summary}</p>}>
          <div className={styles.apiInner}>
            <p className={styles.apiStory}>{apiTestingIntro}</p>
            <CodePanel className={styles.page} examples={apiExamples} frameworkLabel="API tool" />
          </div>
        </ProjectRow>
      </div>
    </section>
  )
}

export default Projects
