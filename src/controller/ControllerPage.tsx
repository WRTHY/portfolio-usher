import { useCallback, useEffect, useRef, useState } from 'react'
import type { MouseEvent } from 'react'
import { caseStudies } from '../content/caseStudies'
import { experience } from '../content/experience'
import { links } from '../content/links'
import { getSectionLabel } from '../content/navigation'
import type { SectionId } from '../content/navigation'
import { nudgeMedia, projectsCopy } from '../content/projects'
import usePrefersReducedMotion from '../hooks/usePrefersReducedMotion'
import CaseReader from './cases/CaseReader'
import SongCard from './cases/SongCard'
import cases from './cases/cases.module.css'
import { jobLines, workLines, yearsOf } from './copy'
import { createController } from './createController'
import type { Controller } from './createController'
import CodeIntro from './intro/CodeIntro'
import { INTRO_SEEN_KEY, shouldPlayIntro } from './intro/playIntro'
import CueButton from './mixer/CueButton'
import Knob from './mixer/Knob'
import VolumeSlider from './mixer/VolumeSlider'
import TopBar from './nav/TopBar'
import type { RoomId } from './scroll/track'
import JobDetails from './sections/JobDetails'
import OpenItem from './sections/OpenItem'
import SummaryList from './sections/SummaryList'
import { ApiDetails, NudgeDetails, SiteDetails, TargetPicture, TiersPicture } from './sections/WorkDetails'
import details from './sections/details.module.css'
import FooterSheet from './sheet/FooterSheet'
import styles from './ControllerPage.module.css'

const KNOBS = ['high', 'mid', 'low']
const CHANNELS = [1, 2]

const jobs = experience.map((entry) => ({
  id: entry.id,
  name: entry.role,
  detail: [entry.company, yearsOf(entry.dates)].join(', '),
}))

const works = [
  {
    id: 'nudge',
    name: workLines.nudge.name,
    line: workLines.nudge.line,
    detail: workLines.nudge.kind,
    repo: links.nudgeRepo,
    picture: <img src={nudgeMedia.today.src} alt={nudgeMedia.today.alt} />,
    opened: <NudgeDetails />,
  },
  {
    id: 'site',
    name: projectsCopy.site.headline,
    line: workLines.site.line,
    detail: workLines.site.kind,
    repo: links.portfolioRepo,
    picture: <TiersPicture />,
    opened: <SiteDetails />,
  },
  {
    id: 'api',
    name: projectsCopy.api.name,
    line: workLines.api.line,
    detail: workLines.api.kind,
    repo: links.apiTestingRepo,
    picture: <TargetPicture />,
    opened: <ApiDetails />,
  },
]

const sectionOf = (room: RoomId | null): SectionId | null => (room === 'cases' ? 'case-studies' : room)

// The site as one DJ controller with a camera moving over it: the mixer is
// the hero, the left wheel is Experience, the right one Projects, the
// crossfader runs the case studies, and the footer is a sheet over it all.
// React renders the parts; createController finds them by data-part and
// moves them.
function ControllerPage() {
  const rootRef = useRef<HTMLDivElement>(null)
  const controllerRef = useRef<Controller>(null)
  const reducedMotion = usePrefersReducedMotion()
  const [playsIntro] = useState(shouldPlayIntro)
  const [entered, setEntered] = useState(!playsIntro)
  const enteredRef = useRef(!playsIntro)
  const [room, setRoom] = useState<RoomId | null>(null)
  const [frontCard, setFrontCard] = useState(0)
  const [openId, setOpenId] = useState<string | null>(null)
  const [readingId, setReadingId] = useState<string | null>(null)

  useEffect(() => {
    if (!rootRef.current) return
    const controller = createController(rootRef.current, {
      reducedMotion,
      paused: !enteredRef.current,
      onSection: setRoom,
      onFrontCard: setFrontCard,
      onLeaveReading: () => setOpenId(null),
    })
    controllerRef.current = controller
    if (enteredRef.current && window.location.hash) controller.followHash(window.location.hash)
    return () => {
      controller.destroy()
      controllerRef.current = null
    }
  }, [reducedMotion])

  // The wheel scrolls the open item until it's closed or scrolled past.
  useEffect(() => {
    const item = rootRef.current?.querySelector<HTMLElement>('[data-part="item"][data-open]')
    controllerRef.current?.setReading(item ?? null)
  }, [openId])

  useEffect(() => {
    controllerRef.current?.setModal(readingId !== null)
  }, [readingId])

  const enter = useCallback(() => {
    try {
      sessionStorage.setItem(INTRO_SEEN_KEY, '1')
    } catch {
      // Storage can be blocked; the intro then plays again next time.
    }
    enteredRef.current = true
    setEntered(true)
    controllerRef.current?.enter()
    if (window.location.hash) controllerRef.current?.followHash(window.location.hash)
  }, [])

  const navigate = (event: MouseEvent<HTMLAnchorElement>) => {
    if (controllerRef.current?.followHash(event.currentTarget.hash)) {
      event.preventDefault()
      setOpenId(null)
    }
  }

  const toggle = (id: string) => setOpenId((current) => (current === id ? null : id))
  const reading = caseStudies.find((caseStudy) => caseStudy.id === readingId)

  return (
    <div
      ref={rootRef}
      className={styles.controller}
      data-intro={!entered || undefined}
      data-entered={(playsIntro && entered) || undefined}
    >
      <canvas className={styles.board} data-part="board" aria-hidden="true" />
      <TopBar current={sectionOf(room)} onNavigate={navigate} />

      <main>
        <div>
          <section id="top" className={styles.top} data-part="top" tabIndex={-1} aria-label="Mixer">
            <div className={styles.mixer} data-part="mixer">
              <a className={styles.deck} data-part="deck" href="#experience" aria-label="Go to Experience" onClick={navigate} />
              <a className={styles.deck} data-part="deck" href="#projects" aria-label="Go to Projects" onClick={navigate} />
              {CHANNELS.flatMap((channel, c) =>
                KNOBS.map((name, k) => (
                  <Knob
                    key={`${channel} ${name}`}
                    label={`Channel ${channel} ${name}`}
                    onChange={(value) => controllerRef.current?.setDial('knob', c * KNOBS.length + k, value)}
                  />
                )),
              )}
              {CHANNELS.map((channel, c) => (
                <VolumeSlider
                  key={channel}
                  label={`Volume ${channel}`}
                  onChange={(value) => controllerRef.current?.setDial('volume', c, value)}
                />
              ))}
              {CHANNELS.map((channel) => (
                <CueButton key={channel} label={`Cue ${channel}`} />
              ))}
            </div>
          </section>

          <section
            id="experience"
            className={styles.experience}
            data-part="experience"
            tabIndex={-1}
            aria-labelledby="controller-experience"
          >
            <div className={styles.pin}>
              <div className={styles.wheel} data-part="wheel-left" aria-hidden="true" />
              <div className={styles.side}>
                <h2 id="controller-experience" className={styles.srOnly}>
                  {getSectionLabel('experience')}
                </h2>
                <div className={styles.stack}>
                  {experience.map((entry) => (
                    <OpenItem
                      key={entry.id}
                      id={entry.id}
                      name={entry.role}
                      meta={`${entry.company}, ${entry.dates.replace(' – ', ' to ')}`}
                      line={jobLines[entry.id] ?? entry.impact}
                      open={openId === entry.id}
                      onToggle={() => toggle(entry.id)}
                    >
                      <JobDetails entry={entry} />
                    </OpenItem>
                  ))}
                  <SummaryList label="All experience" rows={jobs} onPick={(index) => controllerRef.current?.showItem('experience', index)} />
                </div>
              </div>
            </div>
          </section>

          <section
            id="projects"
            className={styles.projects}
            data-part="projects"
            tabIndex={-1}
            aria-labelledby="controller-projects"
          >
            <div className={styles.pin}>
              <div className={styles.wheel} data-part="wheel-right" aria-hidden="true" />
              <div className={styles.side}>
                <h2 id="controller-projects" className={styles.srOnly}>
                  {getSectionLabel('projects')}
                </h2>
                <div className={styles.stack}>
                  {works.map((work) => (
                    <OpenItem
                      key={work.id}
                      id={work.id}
                      name={work.name}
                      line={work.line}
                      picture={work.picture}
                      link={
                        <a className={details.link} href={work.repo} target="_blank" rel="noopener noreferrer">
                          View on GitHub
                        </a>
                      }
                      open={openId === work.id}
                      onToggle={() => toggle(work.id)}
                    >
                      {work.opened}
                    </OpenItem>
                  ))}
                  <SummaryList label="All projects" rows={works} onPick={(index) => controllerRef.current?.showItem('projects', index)} />
                </div>
              </div>
            </div>
          </section>

          <section
            id="case-studies"
            className={styles.cases}
            data-part="cases"
            tabIndex={-1}
            aria-labelledby="controller-cases"
          >
            <div className={styles.pin}>
              <h2 id="controller-cases" className={styles.srOnly}>
                {getSectionLabel('case-studies')}
              </h2>
              {caseStudies.map((caseStudy, i) => (
                <SongCard
                  key={caseStudy.id}
                  caseStudy={caseStudy}
                  front={frontCard === i}
                  onOpen={() => setReadingId(caseStudy.id)}
                  onBringForward={() => controllerRef.current?.showCard(i)}
                />
              ))}
              <input
                className={cases.fader}
                data-part="fader"
                type="range"
                min={0}
                max={caseStudies.length - 1}
                step={0.001}
                defaultValue={0}
                aria-label="Slide through case studies"
              />
              <div className={cases.faderRing} data-part="fader-ring" />
            </div>
          </section>
        </div>
      </main>

      <div className={styles.wholeBoard} />
      <FooterSheet onNavigate={navigate} onToggle={() => controllerRef.current?.toggleSheet()} />
      {reading && <CaseReader caseStudy={reading} onClose={() => setReadingId(null)} />}
      {playsIntro && <CodeIntro onDone={enter} />}
    </div>
  )
}

export default ControllerPage
