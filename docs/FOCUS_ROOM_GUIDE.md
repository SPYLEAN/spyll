# Make your study space yours

[Project home](../README.md) · [Product tour](PRODUCT_TOUR.md)

The V2 follow-up introduces the focus tools inside the existing LENS guide rather than adding a new audio engine.

## Study with me

Open the timer icon on mobile or the Study with me control on desktop. Choose 1, 2 or 3 hours, or a custom duration. Start, pause or resume; a saved Study Space uses the same linked countdown. Sound is optional.

## spyll. radio

Nine locally hosted lo-fi tracks: Chapter By Lamplight, 2 AM Debug Loop, Terminal Rain, Coffee Ring Notebook, Almost Floating, Midnight Window Glow, Stacks of Quiet Books, Window Seat Daydream and Moon Through Bamboo. Play/pause, skip, shuffle, repeat and adjust master volume. The floating player appears when sound is enabled and the drawer is closed; drag its handle or use its keyboard movement controls. Hide it without stopping music.

## Your soundspace

Open Customise sounds. Select a track, choose Music only, Rain only, Calm ambience, Deep focus, Silent study or Custom mix. Set Lo-fi beats, Soft rain and Soft wind independently; toggle each layer. The master controls overall volume. Music is opt-in and background playback depends on browser/OS restrictions.

## Four display modes

Light, Dark, Reading and Stress Mode change the interface rather than the syllabus or progress. Desktop uses the top bar; mobile uses the menu. ASK Study Mode (Standard, Focus, Simple, Exam Prep) is a separate answer-presentation setting.

## Guide implementation

The dashboard LENS tour points to the actual focus and mode controls. The native Focus Room dialog contains a seven-step inline coach mark with a highlighted live control. Start, skip, finish or replay without automatically playing sound or changing settings. See [guide engine](../src/engines/guideV2.ts), [GuideV2](../src/components/GuideV2.tsx), [focus room](../src/study-with-me/mount.js), [mode switcher](../src/components/ModeSwitcher.tsx) and [browser tests](../tests/e2e/v2-release-welcome.spec.ts).

This is an onboarding enhancement to existing features. Verification and deployment are tracked separately; the previous V2 screenshots remain historical evidence.
