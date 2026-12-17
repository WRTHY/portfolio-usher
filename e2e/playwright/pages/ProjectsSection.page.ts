import type { Locator, Page } from '@playwright/test'

export type StageId = 'pipeline' | 'static' | 'unit' | 'component' | 'e2e'
export type Framework = 'playwright' | 'cypress' | 'postman'

export type PieceId = 'today' | 'project' | 'focus' | 'phone' | 'clip'

// The Projects section: three numbered projects, each a row that opens in
// place. Nudge (a desktop app, its screens hung on a gallery wall) starts open;
// this site's own testing (its CI pipeline, which is also how its code is
// browsed) and the separate API suite start closed.
export class ProjectsSection {
  readonly section: Locator
  readonly nudgeProject: Locator
  readonly siteProject: Locator
  readonly apiProject: Locator
  // The site's code panel. Every file panel is force-mounted at once (see
  // CodeFileTabs.tsx), so only the testid'd one is unambiguous; scoped to
  // the site project, since the API suite has a panel of its own.
  readonly activeCodePanel: Locator
  readonly activeFilePath: Locator
  readonly activeFileNote: Locator

  constructor(page: Page) {
    this.section = page.locator('#projects')
    this.nudgeProject = this.section.getByTestId('project-nudge')
    this.siteProject = this.section.getByTestId('project-site')
    this.apiProject = this.section.getByTestId('project-api')
    this.activeCodePanel = this.siteProject.getByTestId('active-code-panel')
    this.activeFilePath = this.siteProject.getByTestId('active-file-path')
    this.activeFileNote = this.siteProject.getByTestId('active-file-note')
  }

  /** An entry in the index beside the title (01 to 03), which jumps to it. */
  indexLink(name: RegExp): Locator {
    return this.section.getByRole('list', { name: 'Projects in this section' }).getByRole('link', { name })
  }

  /** One of the pipeline's nodes (ci.yml, or a stage): a radio that shows its code. */
  stage(id: StageId): Locator {
    return this.siteProject.getByTestId(`pipeline-stage-${id}`)
  }

  // Only the end-to-end stage has two frameworks to switch between. By
  // testid: its accessible name ('Playwright') is also part of the stage
  // card's longer name, so a role query would match both.
  frameworkOption(name: Framework): Locator {
    return this.siteProject.getByTestId(`end-to-end-framework-${name}`)
  }

  fileTab(name: string): Locator {
    return this.siteProject.getByRole('tab', { name })
  }

  get nudgeToggle(): Locator {
    return this.nudgeProject.getByRole('button', { name: /^Open:/ })
  }

  /** One of Nudge's pieces on the wall: a screenshot, or the clip, with its placard. */
  piece(id: PieceId): Locator {
    return this.nudgeProject.getByTestId(`piece-${id}`)
  }

  get nudgeRepoLink(): Locator {
    return this.nudgeProject.getByRole('link', { name: /^Repo in Github:/ })
  }

  get siteToggle(): Locator {
    return this.siteProject.getByRole('button', { name: /^Open:/ })
  }

  get apiToggle(): Locator {
    return this.apiProject.getByRole('button', { name: /^Open:/ })
  }

  apiToolOption(name: Framework): Locator {
    return this.apiProject.getByTestId(`api-tool-${name}`)
  }

  get apiActiveCodePanel(): Locator {
    return this.apiProject.getByTestId('active-code-panel')
  }

  /** This site's project starts closed: open it to reach its pipeline and code. */
  async openSite() {
    await this.siteToggle.click()
  }

  async selectStage(id: StageId) {
    await this.stage(id).click()
  }

  async selectFramework(name: Framework) {
    await this.frameworkOption(name).click()
  }

  async selectFile(name: string) {
    await this.fileTab(name).click()
  }
}
