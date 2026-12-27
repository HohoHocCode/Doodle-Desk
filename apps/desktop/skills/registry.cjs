const catalog =
  `Smart rough cut|Rank shots by detail, movement and sound, then assemble in time order.
Silence removal|Trim quiet intervals with short breathing handles.
Filler removal|Cut isolated um, uh and erm from a timed transcript.
Best take|Compare detail, exposure and audio across the selected takes.
Scene detection|Find visual changes and split at likely boundaries.
Jump cuts|Tighten pauses and alternate close framing.
Multicam|Match audio envelopes and alternate synchronized camera angles.
Transcript edit|Remove the exact phrase you enter from timed speech.
B-roll|Overlay a related second shot without replacing dialogue.
Continuity check|Locate freezes and abrupt exposure changes.
Hook creator|Move the highest energy opening to the front.
Retention analysis|Flag low activity intervals as pacing estimates.
Story restructure|Arrange source chapters in the order you enter.
Emotional pacing|Build from calm shots to the most energetic moment.
Pattern interrupts|Add punch-ins during low-motion passages.
Highlights|Extract strong moments with context on either side.
Documentary|Build an interview with supporting cutaways and a speaker title.
Comedy timing|Keep a deliberate pause after a punchline and trim excess silence.
Trailer|Build a short rising montage with an end title.
Call to action|Place approved copy near a quiet closing beat.
Kinetic type|Reveal your words in a timed sequence.
Dynamic captions|Highlight each spoken word alongside its caption phrase.
Smart zoom|Punch in on the area with the most movement.
Motion tracking|Follow a selected image patch with a text label.
Background removal|Key a solid background color and show the result over a new backdrop.
Speed ramp|Accelerate through the middle with linked audio.
Transitions|Fade at shot boundaries.
Infographics|Turn comma-separated values into labeled bars.
Screen focus|Magnify a selected interface region and highlight it.
Titles|Create a lower third and optional subtitle.
Auto color|Balance exposure and channel casts from sampled frames.
Cinematic grade|Set contrast, saturation and a warm or cool tint.
Shot matching|Match channel averages and contrast to another shot.
Skin protection|Apply a grade with reduced strength near skin hues.
Stabilize|Estimate camera shake and compensate with bounded cropping.
Voice enhancement|Filter rumble, compress speech and normalize peaks.
Noise repair|Reduce broadband noise and gate quiet tails.
Audio mix|Duck a supplied backing track around the foreground.
Beat sync|Align visual cuts with detected onsets in your audio.
Sound design|Place a supplied effect at a visual change with fades.
Shorts|Extract an energetic vertical excerpt.
Reframe|Crop for a different aspect ratio around moving content.
Podcast|Reduce silent gaps and add a speaker lower third.
Product ad|Animate product photos or cut a video montage with approved copy.
Brand consistency|Apply your saved accent, type and label.
Reference analysis|Measure color, motion and typical shot duration.
Subtitle translation|Time translated lines to transcript phrases and export subtitles.
Thumbnails|Rank clear frames and save a selected still.
Quality control|Decode source media and check levels, black frames and caption collisions.
Editing critic|Review visual pacing, silence and exposure with timecoded suggestions.`
    .split("\n")
    .map((row, i) => {
      const [name, description] = row.split("|")
      return {
        id: i + 1,
        name,
        description,
        group: ["Assembly", "Story", "Motion", "Picture & sound", "Delivery"][
          Math.floor(i / 10)
        ],
      }
    })
function validate(input) {
  const o = {
    strength: 50,
    start: 0,
    end: 0,
    target: 15,
    text: "",
    color: "#ffd451",
    x: 50,
    y: 50,
    format: "9:16",
    ...input,
  }
  if (
    !Number.isInteger(o.id) ||
    !catalog[o.id - 1] ||
    typeof o.text !== "string" ||
    o.text.length > 5000 ||
    !/^#[a-f0-9]{6}$/i.test(o.color) ||
    ![o.strength, o.x, o.y].every(
      (n) => Number.isFinite(n) && n >= 0 && n <= 100
    ) ||
    ![o.start, o.end, o.target].every(
      (n) => Number.isFinite(n) && n >= 0 && n <= 86400
    ) ||
    (o.weights !== undefined &&
      (!Array.isArray(o.weights) || o.weights.length !== o.order?.length)) ||
    o.target < 0.2
  )
    throw Error("Check skill settings.")
  return o
}
module.exports = { catalog, validate }
