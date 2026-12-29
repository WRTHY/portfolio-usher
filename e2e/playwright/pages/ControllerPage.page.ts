import type { Locator, Page } from '@playwright/test'

export type ControllerSection = 'experience' | 'projects' | 'case-studies'

// The controller redesign (controller.html), which lives beside the site
// while it's being decided on. See src/controller/README.md.
export class ControllerPage {
  readonly page: Page
  readonly menu: Locator
  readonly peek: Locator
  readonly footer: Locator
  readonly intro: Locator
  readonly crossfader: Locator
  readonly reader: Locator

  constructor(page: Page) {
    this.page = page
    this.menu = page.getByRole('navigation', { name: 'Main' })
    this.peek = page.getByRole('button', { name: 'Open footer' })
    this.footer = page.getByRole('contentinfo')
    this.intro = page.getByTestId('code-intro')
    this.crossfader = page.getByRole('slider', { name: 'Slide through case studies' })
    this.reader = page.getByRole('dialog')
  }

  async goto({ intro = false }: { intro?: boolean } = {}) {
    if (!intro) {
      await this.page.addInitScript(() => sessionStorage.setItem('ju-controller-intro-seen', '1'))
    }
    await this.page.goto('/controller.html')
    await this.menu.waitFor()
  }

  menuLink(name: string): Locator {
    return this.menu.getByRole('link', { name })
  }

  /** To a section by the top bar, and until it listens again: a jump ignores
   *  the wheel while the camera moves, for a little over a second. */
  async goToSection(name: 'Experience' | 'Projects' | 'Case Studies') {
    await this.menuLink(name).click()
    await this.page.waitForTimeout(1500)
  }

  item(id: string): Locator {
    return this.page.getByTestId(`controller-${id}`)
  }

  toggle(name: string): Locator {
    return this.page.getByRole('button', { name: `Details: ${name}` })
  }

  card(id: string): Locator {
    return this.page.getByTestId(`controller-card-${id}`)
  }

  /** How far the page is from the top of a section, in px. */
  distanceFrom(id: ControllerSection): Promise<number> {
    return this.page.evaluate(
      (section) => Math.round(scrollY - document.getElementById(section)!.offsetTop),
      id,
    )
  }

  scrollY(): Promise<number> {
    return this.page.evaluate(() => Math.round(scrollY))
  }

  /** A trackpad swipe: a burst of wheel events that fades out, as one sends
   *  after the fingers lift. Each is stamped with when a trackpad would have
   *  sent it, as real ones are: on a slow machine they're handled late, and
   *  without the stamps one swipe could look like two. */
  async swipe(strength: number, events = 60) {
    await this.page.evaluate(
      async ([size, count]) => {
        const target = document.elementFromPoint(innerWidth / 2, innerHeight / 2) ?? document.body
        const started = performance.now()
        for (let i = 0; i < count; i++) {
          const deltaY = size * Math.pow(0.95, i)
          if (Math.abs(deltaY) < 1) break
          const event = new WheelEvent('wheel', { deltaY, bubbles: true, cancelable: true })
          Object.defineProperty(event, 'timeStamp', { value: started + i * 16 })
          target.dispatchEvent(event)
          await new Promise((resolve) => setTimeout(resolve, 16))
        }
      },
      [strength, events],
    )
  }
}
