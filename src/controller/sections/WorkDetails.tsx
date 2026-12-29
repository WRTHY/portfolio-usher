import { useState } from 'react'
import CodePanel from '../../components/molecules/CodePanel/CodePanel'
import DeviceStage from '../../components/molecules/DeviceStage/DeviceStage'
import PipelineStages from '../../components/molecules/PipelineStages/PipelineStages'
import StatStrip from '../../components/molecules/StatStrip/StatStrip'
import { apiTestingIntro } from '../../content/apiTesting'
import { codeExamples } from '../../content/codeExamples'
import { links } from '../../content/links'
import { pipeline, pipelineStages, tierOf } from '../../content/pipeline'
import type { PipelineChoice, StageId } from '../../content/pipeline'
import { nudgeMedia, nudgeStats, projectsCopy } from '../../content/projects'
import { testCounts } from '../../content/testCounts.generated'
import styles from './details.module.css'

// The projects opened. The pieces inside are the live site's own.

export function NudgeDetails() {
  const { intro, testingHeading, testing, healthLink } = projectsCopy.nudge
  return (
    <>
      <p>{intro}</p>
      <DeviceStage
        front={nudgeMedia.today}
        back={nudgeMedia.project}
        phone={nudgeMedia.phone}
        glow={nudgeMedia.glow}
        label="Screens from Nudge"
      />
      <h4 className={styles.heading}>{testingHeading}</h4>
      <p>{testing}</p>
      <StatStrip
        stats={nudgeStats}
        label={`${testingHeading}: in numbers`}
        href={links.nudgeHealth}
        hrefLabel={healthLink}
      />
    </>
  )
}

/** Each stage's test count: the sum of the suites it runs. */
const stageCounts = Object.fromEntries(
  pipelineStages
    .filter((stage) => stage.counts.length > 0)
    .map((stage) => [
      stage.id,
      stage.counts.reduce((sum, id) => sum + (testCounts.suites.find((suite) => suite.id === id)?.count ?? 0), 0),
    ]),
) as Partial<Record<StageId, number>>

const panelFor = (choice: PipelineChoice) => {
  if (choice === 'pipeline') return { ...pipeline.start, note: `Starts every run, tiers 1 to ${pipeline.tiers.length}` }
  const stage = pipelineStages.find((item) => item.id === choice)!
  return { ...stage, note: `Tier ${tierOf(choice).number} of ${pipeline.tiers.length} · ${stage.workflow}` }
}

export function SiteDetails() {
  const [choice, setChoice] = useState<PipelineChoice>('e2e')
  const panel = panelFor(choice)
  const shown: readonly string[] = panel.examples
  return (
    <>
      <p>{projectsCopy.site.description}</p>
      <PipelineStages
        label={projectsCopy.site.pipelineLabel}
        start={pipeline.start}
        tiers={pipeline.tiers}
        counts={stageCounts}
        value={choice}
        onChange={setChoice}
      />
      <CodePanel
        key={choice}
        examples={codeExamples.filter((example) => shown.includes(example.id))}
        frameworkLabel={`${panel.name} framework`}
        note={panel.note}
      />
    </>
  )
}

const apiExamples = codeExamples.filter((example) => example.testingType === 'api')

export function ApiDetails() {
  return (
    <>
      <p>{projectsCopy.api.summary}</p>
      <p>{apiTestingIntro}</p>
      <CodePanel examples={apiExamples} frameworkLabel="API tool" />
    </>
  )
}

/** Stands in for a screenshot of the test pipeline. */
export function TiersPicture() {
  return (
    <div className={styles.tiers}>
      {pipelineStages.map(({ id, name, tools }) => (
        <span key={id}>
          <b>{name}</b> {tools.split(/, /)[0]}
        </span>
      ))}
    </div>
  )
}

export function TargetPicture() {
  return (
    <div className={styles.target}>
      <span>
        <b>target</b> reqres.in
      </span>
      <span>
        <b>built for</b> practicing API testing
      </span>
    </div>
  )
}
