/** What a key does to a 0-to-1 control: a step, or all the way with Home and
 *  End. Undefined for any other key. */
export const dialStep = (key: string): number | undefined =>
  ({
    ArrowUp: 0.05,
    ArrowRight: 0.05,
    ArrowDown: -0.05,
    ArrowLeft: -0.05,
    PageUp: 0.2,
    PageDown: -0.2,
    Home: -1,
    End: 1,
  })[key]
