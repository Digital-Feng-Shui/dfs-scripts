/* Fundamentals V2 (/courses/fundamentals-v2, staging). Loaded only on that page (page head code):
   <script type="module" src="https://cdn.jsdelivr.net/gh/Digital-Feng-Shui/dfs-scripts@course-v2-v0.30.0/course/v2.js"></script>
   The course itself (lessons, player, cards) is dfsCourse in main.js; this adds the V2-only parts on top of it.

   Focus mode: a corner button on the video (FOCUS MODE). The menu rolls up to its top and the progress block above
   the lesson folds up into the line under the top bar, so the video rises to sit right under it; then the video
   slides out into the room the menu left, sized so it and the Previous / Next bar fill the screen (never taller than
   MAX_H: past that, black bars at the sides); then a menu tab (three bars) slides out from behind the video's right
   edge and rests 1rem off it. The tab, the button again or Esc play it back the other way. It stays on from lesson
   to lesson (Rim, 21 Oct): cards and actions show bigger in it, actions with more room around their two columns.
   The tab sits centred on the button's line: same job, same row (Rim, 21 Oct). Desktop only
   (under 992px the menu is a bar above the lesson anyway) and only over a video. While the pointer rests on the
   button, the video keeps its hover look (darker, controls) under it.
   The button is a viewfinder level with the menu's "0: Start" chevron: a small FOCUS in a 28px frame (Rim, 29/30 Oct);
   in focus mode the word backs out letter by letter and the marks turn in, leaving an exit icon.
   The menu: panels a step darker than the page, lesson rows alternating darker / lighter, dashed chevron buttons
   (blue on the open module), the open lesson's checkbox in blue.
   The open lesson's time: while its video plays, a small blue wave runs in its place; paused, it lies flat.
   End of a video, one moment: the whole player darkens as one surface, the bar's light sweeps once, COMPLETE AND
   CONTINUE types itself in (the mono of Previous / Next) and its arrow arrives; arrows nudge on hover.
   Course progress (Fundamentals n%): each digit wheel glides once to the width of the digit it lands on; the bar is the player's, with a light
   that runs root to head each time it grows.
   The progress bar: a blue light trace that glows and flows while the video plays, rests when paused, stays lit at
   the end; its drag handle is blue.
   Download (0.2, Rim, 29 Oct: Tinko is notarised, the Terminal line goes): Tinko and one Download Tinko button, the
   stage cards' layout; Osmo's download button behaviour in the site's own button.
   Copy (the old install line, hidden now): a bubble over the button says it's on the clipboard.
   Big screens: the frame stops at FRAME wide and never so wide that the video and Previous / Next leave the screen;
   cards grow their contents with the card.
   Midway note (2.6): one field, sent to Airtable; the thank-you takes the form's place.
   Not out yet (Rim, 21 Dec, soft launch): a menu row with data-soon is greyed; a click on it opens the midway video
   (2.6) at SOON_AT seconds, where Rim says what is still coming. A module whose rows are all data-soon shows a small
   SOON tag after its title (the title itself stays as it is). Take data-soon off a row in Webflow to release it.
   Speed tip: on videos of 7+ minutes still playing at 1x, a short bubble over the speed control suggests 1.5x.
   Volume (Rim, 14 Dec): the mute button grows a slider to its left on hover; drag it for softer or louder, the
   button still mutes. The level is remembered across lessons and visits.
   The instructor panel in 0.1 Welcome: the photo floats, the dashed circles turn; on desktop it runs the full width.
   Lesson texts: the tag sits top right on the title's line, with the same inset as the text; extra tags (workfile ↓,
   resources ↓) stack under it and glide down to the link boxes below the text. */

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const desktop = matchMedia('(min-width: 992px)');
const root = document.documentElement;
root.classList.add('dfs-v2');

// three bars on whole pixels, as thick as the focus button's corner marks
const BURGER = '<svg viewBox="0 0 15 10" fill="currentColor" shape-rendering="crispEdges" aria-hidden="true"><rect width="15" height="1.5"/><rect y="4" width="15" height="1.5"/><rect y="8" width="15" height="1.5"/></svg>';
const MAX_H = 820; // px, the tallest the video gets in focus mode (a big screen would otherwise be all video)
const FRAME = 1760; // px, the widest the page's frame gets (big screens get wider margins instead)
const CARD_W = 1100, CARD_MAX = 1.3; // a card wider than CARD_W px grows its contents with it, up to CARD_MAX times
const TAB_GAP = 16; // px between the video's edge and the menu tab (1rem, Rim, 30 Oct)
const SOON_OPENS = 'lesson-2.6'; // a lesson that isn't out yet (data-soon) opens this one instead: the midway video
const SOON_AT = 45;              // seconds into it: the pause before Rim says what is still coming
const WORD = 'Focus', SIDE = 14, LETTER_MS = 40; // the button's word, px of air either side, ms per letter

const css = `
:root.dfs-v2 .course_module:not(.is-active){background-color:var(--brand-colors--bage)}
/* lesson rows take turns: a shade darker, a shade lighter, so a long module still reads row by row */
:root.dfs-v2 .c_item:not(.is-active){background-color:color-mix(in srgb,var(--brand-colors--light-bage) 35%,var(--brand-colors--bage))}
:root.dfs-v2 .c_item:nth-child(even):not(.is-active){background-color:color-mix(in srgb,var(--brand-colors--light-bage) 90%,var(--brand-colors--bage))}
/* the chevron buttons: a dashed outline, blue on the open module */
:root.dfs-v2 .accordion-css__item-icon{border:1px dashed color-mix(in srgb,var(--brand-colors--dark_gray) 40%,transparent);
  transition:transform .6s cubic-bezier(.625,.05,0,1),border-color .2s ease,color .2s ease,background-color .2s ease}
:root.dfs-v2 .course_module.is-active .accordion-css__item-icon{border-color:var(--brand-colors--blue);color:var(--brand-colors--blue)}
:root.dfs-v2 .course_module.is-active .accordion-css__item-icon{background-color:transparent}
/* module titles: their capitals sat about 2px above the chevron's middle (PP Mondwest's line box is taller above the
   letters than below); 2px down centres them on it (Rim, 30 Oct), the optional tags with them */
:root.dfs-v2 .course_module .course_item_title{translate:0 2px}
:root.dfs-v2 .c_item .check_box{transition:border-color .25s ease}
:root.dfs-v2 .c_item.is-active .check_box{border-color:var(--brand-colors--blue)}
:root.dfs-v2 .c_item.is-active .check_fill{background-color:var(--brand-colors--blue)}

.v2-wave{display:none;width:2.4rem;height:.8rem;color:var(--brand-colors--blue)}
.v2-wave svg{display:block;width:100%;height:100%;overflow:visible}
.c_item.v2-wave-on .c_time{display:none}
.c_item.v2-wave-on .v2-wave{display:block}

/* the instructor panel (0.1): the photo floats up and down the way the homepage's does; the name tag floats on its own,
   less far and a beat behind, so the two drift against each other (depth). The two dashed circles turn slowly,
   opposite ways. All of it only moves while the panel is on screen. */
@keyframes v2-turn{to{transform:rotate(360deg)}}
@keyframes v2-float{0%,100%{translate:0 0}50%{translate:0 -12px}}
@keyframes v2-float-tag{0%,100%{translate:0 0}50%{translate:0 -5px}}
.v2-instructor_panel .instructor_circle{animation:v2-turn 70s linear infinite paused}
.v2-instructor_panel .instructor_circle.v2-circle-top{animation-duration:90s;animation-direction:reverse}
.v2-instructor_panel .instructor_image{animation:v2-float 6s ease-in-out infinite paused}
.v2-instructor_panel .instructor_tag{animation:v2-float-tag 6s ease-in-out -4.6s infinite paused}
.v2-instructor_panel.is-shown .instructor_circle,.v2-instructor_panel.is-shown .instructor_image,.v2-instructor_panel.is-shown .instructor_tag{animation-play-state:running}
/* the text sits in a column as wide as the lesson text's, centred in its half */
.v2-instructor_body>*{width:100%;max-width:32rem}
/* on desktop the panel runs the course's full width, under the menu's column too, which is empty that far down
   (Rim, 24 Oct); only while it clears the menu (is-wide, set below). The course text's dashed right edge would run
   through it: a strip of page colour covers that stretch. In focus mode the text already has the menu's room */
@media (min-width:992px){
  :root:not(.v2-focus) .v2-instructor_panel.is-wide{position:relative;margin-right:calc(-4rem - 1px - 20rem)}
  :root:not(.v2-focus) .v2-instructor_panel.is-wide::after{content:"";position:absolute;top:1px;bottom:1px;right:20rem;width:1px;
    background-color:var(--brand-colors--light-bage);pointer-events:none}
}
@media (max-width:767px){.v2-instructor_body>*{max-width:none}}
@media (prefers-reduced-motion:reduce){.v2-instructor_panel .instructor_circle,.v2-instructor_panel .instructor_image,.v2-instructor_panel .instructor_tag{animation:none}}

/* lesson text: the tag sits top right on the title's line, as far in from the right as the text is from the left,
   the same on every lesson (on phones it stays above the title). Extra tags (workfile ↓, resources ↓, ...) stack
   under it, right-aligned, and lead to the link boxes below the text. Title and text never run under the tags.
   A little more room above the title and under it; body lines a touch tighter than the site's 2 */
@media (min-width:768px){
  :root.dfs-v2 .course_content.is-active{padding-top:3rem}
  :root.dfs-v2 .course_content{position:relative}
  :root.dfs-v2 .course_content>.tags_box{position:absolute;top:calc(3rem + .625rem);right:4rem;flex-direction:column;align-items:flex-end;row-gap:.5rem}
  :root.dfs-v2 .course_content:has(>.tags_box>.hero_tag+.hero_tag) .p_course{max-width:min(32rem,calc(100% - 10rem))}
  :root.dfs-v2 .course_content .heading-style-h3{max-width:calc(100% - 10rem)}
}
@media (min-width:768px) and (max-width:991px){
  :root.dfs-v2 .course_content>.tags_box{top:calc(3rem + .475rem)}
}
:root.dfs-v2 .course_content .heading-style-h3{margin-bottom:.75rem}
:root.dfs-v2 .v2-welcome_flow>.heading-style-h3{margin-bottom:1.25rem}
:root.dfs-v2 .course_content .p_course{line-height:1.85}
.v2-note.is-sent{display:none}
.v2-note_error.is-shown{display:block}
.v2-note_thanks.is-shown{display:flex}
:root.dfs-v2 .course_content .hero_tag.is-template,:root.dfs-v2 .course_content .hero_tag.is-work{cursor:pointer}
.v2-text_links .v2-link{min-height:7.5rem}

.c_item[data-soon] .left_content,.c_item[data-soon] .lesson_duration{opacity:.36;transition:opacity .25s ease}
@media (hover:hover){.c_item[data-soon]:hover .left_content,.c_item[data-soon]:hover .lesson_duration{opacity:.6}}
.accordion-css__item:has(.c_item[data-soon]):not(:has(.c_item:not([data-soon]))) .course_item_title::after{content:"Soon";
  display:inline-block;vertical-align:middle;margin-left:.75rem;padding:.1rem .4rem;font-family:var(--_typography---font-styles--mono);
  font-size:.7rem;line-height:1.5;letter-spacing:.08em;text-transform:uppercase;
  background-color:var(--brand-colors--light-bleu);color:var(--brand-colors--blue)}
.v2-focus-btn,.v2-menu-box{display:none}
.next_lesson_container.v2-no-video::after{content:"Video coming soon";position:absolute;inset:0;z-index:12;display:flex;
  align-items:center;justify-content:center;background-color:#f1ebe1;color:#3d3a35;
  background-image:linear-gradient(#3d3a3512 1px,#0000 1px),linear-gradient(90deg,#3d3a3512 1px,#0000 1px);background-size:32px 32px;
  border:1px solid var(--brand-colors--dark-bage);
  font-family:var(--_typography---font-styles--mono);font-size:.75rem;letter-spacing:.1em;text-transform:uppercase}
/* the end of a video ("Complete and Continue"), as one moment (Rim, 30 Oct). The field is the player's own dark layer
   (the one that dims it when paused), under the controls: at the end it deepens to the field's shade over the whole
   player, so video, controls strip and field go dark as one surface, on the field's own clock (main.js fades the label
   block in over .5s, power2.out). Then the bar's light sweeps once from root to end, the words type themselves in,
   letter by letter in the mono of PREVIOUS / NEXT, and the arrow arrives after the last letter (see "the end" below).
   Hover nudges the arrow */
:root.dfs-v2 .lesson-complete_overlay,:root.dfs-v2 .lesson-complete_overlay:hover{background-color:transparent;column-gap:2rem}
.next_lesson_container:has(#finish_video[style*="flex"]) .bunny-player__dark{background-color:#181716;opacity:.94;
  transition:opacity .5s cubic-bezier(.33,1,.68,1)}
/* the player counts as paused there, which shows its big play button in the middle: not on the field */
.next_lesson_container:has(#finish_video[style*="flex"]) .bunny-player__playpause{opacity:0;visibility:hidden}
.lesson-complete_overlay .v2-chr{opacity:0}
.lesson-complete_overlay.v2-in .v2-chr{opacity:1;transition:opacity 60ms linear calc(.25s + var(--i) * 22ms)}
:root.dfs-v2 .lesson-complete_overlay .svg_arrow{opacity:0;transform:translateX(-12px);transition:translate .35s cubic-bezier(.3,.7,.4,1)}
:root.dfs-v2 .lesson-complete_overlay.v2-in .svg_arrow{opacity:1;transform:none;
  transition:translate .35s cubic-bezier(.3,.7,.4,1),opacity .3s ease calc(.3s + var(--n) * 22ms),transform .55s cubic-bezier(.3,.7,.4,1) calc(.3s + var(--n) * 22ms)}
:root.dfs-v2 .lesson-complete_overlay:hover .svg_arrow{translate:6px 0}
@keyframes v2-sweep{from{translate:-100% 0}to{translate:520% 0}}
[data-bunny-player-init] .bunny-player__timeline-progress::before{content:"";position:absolute;top:0;bottom:0;left:0;width:18%;z-index:1;
  background-image:linear-gradient(90deg,#fff0,#ffffffd9 60%,#fff0);translate:-100% 0;pointer-events:none}
.next_lesson_container:has(#finish_video[style*="flex"]) .bunny-player__timeline-progress::before{animation:v2-sweep .95s cubic-bezier(.45,.05,.3,1) .1s both}
@media (prefers-reduced-motion:reduce){
  .lesson-complete_overlay.v2-in .v2-chr{transition:none}
  :root.dfs-v2 .lesson-complete_overlay.v2-in .svg_arrow{transform:none;transition:opacity .3s ease}
  .next_lesson_container:has(#finish_video[style*="flex"]) .bunny-player__timeline-progress::before{animation:none}
}
/* the progress bar as a blue light trace (Rim, 30 Oct): bleu-pop, a step deeper at the start, with a lighter tip on its
   head's last 32px (the bar is a full-width strip slid left as the video plays, so its right end is always the head).
   While the video plays it glows and, while the controls are up, a soft light runs along it towards the head; paused it
   rests, unlit; at the end (Complete and Continue) it stays lit, still. The glow is a drop shadow on the bar, after
   its own rounded clipping, so it wraps the rounded start as it wraps the head; the grey track is drawn just behind
   the bar so it doesn't glow along. The drag handle is a blue light too, not the template's red */
[data-bunny-player-init] .bunny-player__timeline::before{content:"";position:absolute;left:0;right:0;top:50%;height:30%;translate:0 -50%;
  border-radius:1em;background-color:#ffffff26;pointer-events:none}
[data-bunny-player-init] .bunny-player__timeline-bg{opacity:0}
[data-bunny-player-init] .bunny-player__timeline-bar{transition:filter .5s ease}
[data-bunny-player-init] .bunny-player__timeline-progress{overflow:hidden;
  background-image:linear-gradient(90deg,#0277b6,var(--brand-colors--bleu-pop) calc(100% - 32px),#66ccff)}
[data-bunny-player-init] .bunny-player__timeline-progress::after{content:"";position:absolute;top:0;bottom:0;left:-160px;right:0;
  background-image:repeating-linear-gradient(90deg,#fff0 0,#ffffff52 80px,#fff0 160px);opacity:0;transition:opacity .4s ease}
@keyframes v2-flow{to{translate:160px 0}}
[data-bunny-player-init][data-player-status="playing"] .bunny-player__timeline-bar{filter:drop-shadow(0 0 3px #00acffb3) drop-shadow(0 0 8px #00acff59)}
[data-bunny-player-init][data-player-status="playing"][data-player-hover="active"] .bunny-player__timeline-progress::after{opacity:1;animation:v2-flow 1.6s linear infinite}
.next_lesson_container:has(#finish_video[style*="flex"]) .bunny-player__timeline-bar{filter:drop-shadow(0 0 3px #00acff99) drop-shadow(0 0 7px #00acff40)}
[data-bunny-player-init] .bunny-player__timeline-handle{background-color:var(--brand-colors--bleu-pop);box-shadow:0 0 0 4px #00acff33,0 0 14px #00acffb3}
@media (prefers-reduced-motion:reduce){[data-bunny-player-init] .bunny-player__timeline-progress::after{animation:none;opacity:0}}
/* the course progress (Fundamentals n%): its bar is the player's, the same thickness (.3rem) and the same blue (deeper at
   the start, a lighter tip on the head); each time it grows a light runs from its root to its head, stretching as it
   goes, and lights the head as it arrives (see "course progress" below). The fill is a full-width strip slid left
   (main.js, gsap xPercent), so the root of what shows is at 100% minus the fill */
:root.dfs-v2 .progression_bar{height:.3rem;border-radius:1em}
:root.dfs-v2 .progress_juice{position:relative;overflow:hidden;
  background-image:linear-gradient(90deg,#0277b6,var(--brand-colors--bleu-pop) calc(100% - 32px),#66ccff)}
:root.dfs-v2 .progress_juice::after{content:"";position:absolute;top:0;bottom:0;left:100%;width:56px;pointer-events:none;
  background-image:linear-gradient(90deg,#fff0,#ffffffcc 65%,#fff0);transform-origin:left center}
@keyframes v2-pulse{
  0%{left:calc(100% - var(--v2-fill,0%) - 56px);transform:scaleX(.6);opacity:0}
  15%{opacity:1}
  55%{transform:scaleX(1.7)}
  100%{left:100%;transform:scaleX(1);opacity:.9}
}
:root.dfs-v2 .progress_juice.v2-pulse::after{animation:v2-pulse 1.1s cubic-bezier(.45,.05,.3,1)}
@media (prefers-reduced-motion:reduce){:root.dfs-v2 .progress_juice.v2-pulse::after{animation:none}}
/* the arrows by PREVIOUS / NEXT / COMPLETE AND CONTINUE sat on their box's text line, so how high depended on the
   font around them (2.7px over the capitals' middle below, 1.3px under it in the field): centred in their box they
   share the capitals' middle (Rim, 30 Oct) */
:root.dfs-v2 :is(.cnb_option,.lesson-complete_overlay) .svg_arrow{display:flex;align-items:center}
:root.dfs-v2 :is(.cnb_option,.lesson-complete_overlay) .svg_arrow svg{display:block}
/* Previous / Next: the same nudge, each arrow towards where it goes */
:root.dfs-v2 .cnb_option .svg_arrow{transition:translate .35s cubic-bezier(.3,.7,.4,1)}
:root.dfs-v2 .cnb_option:hover .svg_arrow{translate:6px 0}
:root.dfs-v2 #previous.cnb_option:hover .svg_arrow{translate:-6px 0}
/* the speed tip: a small bubble over the speed control on long videos (see "speed tip" below) */
.v2-speed-tip,.v2-copy-pop{position:absolute;z-index:16;pointer-events:auto;cursor:pointer;max-width:15rem;padding:.7rem .9rem;
  background-color:#fbf7ee;color:#3d3a35;border-radius:.25rem;box-shadow:0 6px 24px rgba(0,0,0,.25);
  font-family:var(--_typography---font-styles--mono);font-size:.68rem;letter-spacing:.08em;text-transform:uppercase;line-height:1.5;
  opacity:0;translate:0 8px;transition:opacity .35s ease,translate .45s cubic-bezier(.3,.7,.4,1)}
.v2-speed-tip::after,.v2-copy-pop::after{content:"";position:absolute;bottom:-5px;left:var(--v2-tip-arrow,50%);width:10px;height:10px;margin-left:-5px;
  background:inherit;rotate:45deg}
.v2-speed-tip.is-in,.v2-copy-pop.is-in{opacity:1;translate:0 0}
.v2-copy-pop{z-index:60;pointer-events:none;white-space:nowrap}
/* the Download Tinko button (0.2): the site's card button with Osmo's download icon in its square. Hover lifts the
   arrow and widens its line; done (or handed to the browser), the arrow drops through the line, the line goes and
   a tick draws in (see "download" below) */
[data-download-icon-wrap]{justify-content:center}
/* (the label may carry data-download-success too, Osmo's "done" text, unused: the label keeps its words) */
svg[data-download-icon],svg[data-download-success]{flex:none;width:.6em;height:.6em;overflow:visible}
svg[data-download-success]{position:absolute}
[data-download-arrow],[data-download-base]{transition:transform .5s cubic-bezier(.625,.05,0,1)}
[data-download-base]{transform-origin:center center}
[data-download-success] path{transition:stroke-dashoffset .4s cubic-bezier(.625,.05,0,1)}
[data-download-src][data-download-state="downloading"]{pointer-events:none}
body:has([data-download-src][data-download-state="downloading"]){cursor:progress}
[data-download-src]:is([data-download-state="ready"],[data-download-state="fallback"]) [data-download-arrow]{transform:translate(0,200%)}
[data-download-src]:is([data-download-state="ready"],[data-download-state="fallback"]) [data-download-base]{transition-delay:.1s;transform:scale(0,1)}
[data-download-src]:is([data-download-state="ready"],[data-download-state="fallback"]) [data-download-success] path{transition-delay:.25s;stroke-dashoffset:0}
@media (hover:hover) and (pointer:fine){
  [data-download-src][data-download-state="idle"]:hover [data-download-arrow]{transform:translate(0,-30%)}
  [data-download-src][data-download-state="idle"]:hover [data-download-base]{transform:scale(1.2,1)}
}
[data-download-src][data-download-state="idle"]:focus-visible [data-download-arrow]{transform:translate(0,-30%)}
[data-download-src][data-download-state="idle"]:focus-visible [data-download-base]{transform:scale(1.2,1)}
/* the player hides its controls while a video plays; under the tip they stay, so the bubble points at something */
.bunny-player.v2-tip-on[data-player-status] .bunny-player__interface{opacity:1;transform:translateY(0) rotate(.001deg)}
@media (prefers-reduced-motion:reduce){.v2-speed-tip,.v2-copy-pop{translate:none;transition:opacity .3s ease}}
/* volume: a slider that opens to the left of the mute button on hover (and stays open while dragged or focused);
   as thick as the progress bar, white like the icons. Pointer devices only: a phone has its own volume buttons */
.v2-vol{display:flex;align-items:center}
.v2-vol_slide{display:none}
@media (hover:hover) and (pointer:fine){
  /* the slider keeps its full width inside a window that opens: at no width it can't sit over the mute button
     (Safari let a closed slider's knob take the button's clicks) */
  .v2-vol_slide{display:flex;justify-content:flex-end;align-items:center;flex:none;overflow:hidden;box-sizing:border-box;width:0;height:1.5em;
    opacity:0;transition:width .28s cubic-bezier(.3,.7,.2,1),opacity .2s ease}
  .v2-vol:hover .v2-vol_slide,.v2-vol.is-drag .v2-vol_slide,.v2-vol_slide:has(:focus-visible){width:5.4em;opacity:1}
  .v2-vol_range{display:block;-webkit-appearance:none;appearance:none;flex:none;width:4.5em;height:1.5em;margin:0 .6em 0 .3em;padding:0;border:0;
    background:none;font-size:inherit;color:inherit;cursor:pointer;outline:none}
  .v2-vol_range::-webkit-slider-runnable-track{height:.3em;border-radius:1em;
    background:linear-gradient(90deg,#fff var(--v2-vol,100%),#ffffff47 var(--v2-vol,100%))}
  .v2-vol_range::-webkit-slider-thumb{-webkit-appearance:none;appearance:none;width:.75em;height:.75em;margin-top:-.225em;border:0;border-radius:50%;
    background:#fff;transition:box-shadow .2s ease}
  .v2-vol_range::-moz-range-track{height:.3em;border-radius:1em;background:#ffffff47}
  .v2-vol_range::-moz-range-progress{height:.3em;border-radius:1em;background:#fff}
  .v2-vol_range::-moz-range-thumb{width:.75em;height:.75em;border:0;border-radius:50%;background:#fff;transition:box-shadow .2s ease}
  .v2-vol_range:focus-visible::-webkit-slider-thumb,.v2-vol.is-drag .v2-vol_range::-webkit-slider-thumb{box-shadow:0 0 0 .25em #ffffff40}
  .v2-vol_range:focus-visible::-moz-range-thumb,.v2-vol.is-drag .v2-vol_range::-moz-range-thumb{box-shadow:0 0 0 .25em #ffffff40}
  /* the controls stay while it is dragged, also when the pointer leaves the video */
  .bunny-player:has(.v2-vol.is-drag)[data-player-status] .bunny-player__interface{opacity:1;transform:translateY(0) rotate(.001deg)}
}
@media (prefers-reduced-motion:reduce){.v2-vol_slide{transition:opacity .2s ease}}
html.dfs-night .next_lesson_container.v2-no-video::after{background-color:var(--brand-colors--bage);color:var(--brand-colors--dark_gray);
  background-image:linear-gradient(#ddd8cc12 1px,#0000 1px),linear-gradient(90deg,#ddd8cc12 1px,#0000 1px)}
@media (min-width:992px){
  /* the focus button is a viewfinder: a small FOCUS inside a roomy frame of thin corner marks (Rim, 29 Oct: smaller
     word, bigger square, just "focus"), so it reads apart from the player's compact, heavier fullscreen icon below.
     It sits on the menu's first line (Rim, 30 Oct): its middle level with the "0: Start" chevron's and title's (40px
     down), a notch smaller than the chevron (28px against 32), its right edge on the fullscreen icon's line (27px in).
     In focus mode the word backs out letter by letter, the frame steps in to a 28px square and the marks turn round to
     point in (see "the word" below) */
  .v2-focus-btn{position:absolute;top:26px;right:27px;z-index:15;display:flex;align-items:center;justify-content:center;
    box-sizing:border-box;width:28px;height:28px;padding:0;border:0;background:none;color:rgba(255,255,255,.92);cursor:pointer;
    font-family:var(--_typography---font-styles--mono);font-size:.6rem;letter-spacing:.16em;text-transform:uppercase;line-height:1;
    transition:width 60ms linear,opacity .3s ease,visibility 0s linear 0s}
  /* a target as tall as the menu tab, not just the marks */
  .v2-focus-btn::before{content:"";position:absolute;inset:-4px}
  .v2-fc{position:absolute;width:6px;height:6px;pointer-events:none;border:0 solid currentColor;
    transition:scale .4s cubic-bezier(.6,0,.3,1),translate .35s cubic-bezier(.3,.7,.4,1)}
  .v2-fc.is-tl{top:0;left:0;border-top-width:1.5px;border-left-width:1.5px}
  .v2-fc.is-tr{top:0;right:0;border-top-width:1.5px;border-right-width:1.5px}
  .v2-fc.is-bl{bottom:0;left:0;border-bottom-width:1.5px;border-left-width:1.5px}
  .v2-fc.is-br{bottom:0;right:0;border-bottom-width:1.5px;border-right-width:1.5px}
  /* pointing out they step out on hover (make it big); turned in they step in (make it small again) */
  .v2-focus-btn:is(:hover,:focus-visible) .v2-fc.is-tl{translate:-3px -3px}
  .v2-focus-btn:is(:hover,:focus-visible) .v2-fc.is-tr{translate:3px -3px}
  .v2-focus-btn:is(:hover,:focus-visible) .v2-fc.is-bl{translate:-3px 3px}
  .v2-focus-btn:is(:hover,:focus-visible) .v2-fc.is-br{translate:3px 3px}
  .v2-focus-btn.is-in .v2-fc{scale:-1}
  .v2-focus-btn.is-in:is(:hover,:focus-visible) .v2-fc.is-tl{translate:2px 2px}
  .v2-focus-btn.is-in:is(:hover,:focus-visible) .v2-fc.is-tr{translate:-2px 2px}
  .v2-focus-btn.is-in:is(:hover,:focus-visible) .v2-fc.is-bl{translate:2px -2px}
  .v2-focus-btn.is-in:is(:hover,:focus-visible) .v2-fc.is-br{translate:-2px -2px}
  /* the button sits over the player, not in it, so reaching it counts as leaving the player: while the pointer is on
     it, hold the player's hover look (darker video, controls) so the white label keeps its ground */
  .next_lesson_container:has(.v2-focus-btn:hover) .bunny-player[data-player-status="playing"] .bunny-player__dark{opacity:.3}
  .next_lesson_container:has(.v2-focus-btn:hover) .bunny-player[data-player-status] .bunny-player__interface{opacity:1;transform:translateY(0) rotate(.001deg)}
  .v2-focus-btn:focus-visible{outline:none}
  /* the letter spacing also trails the last letter; taking it back centres the word between the marks. The capitals
     sit a fifth of a pixel high in their line, so a quarter pixel down */
  .v2-focus-btn span{margin-right:-.16em;translate:0 .25px;white-space:nowrap;text-shadow:0 1px 6px rgba(0,0,0,.35)}
  /* gone over a card, and while the video plays with its controls hidden (but never from under the pointer) */
  .next_lesson_container:has(.v2-card.is-active) .v2-focus-btn,
  .next_lesson_container:has(.bunny-player:not([data-player-src])) .v2-focus-btn,
  .next_lesson_container:has(.bunny-player[data-player-status="playing"]:not([data-player-hover="active"])) .v2-focus-btn:not(:hover){
    opacity:0;visibility:hidden;transition:opacity .3s ease,visibility 0s linear .3s}

  /* action cards in focus mode: still top-aligned (the tag and the first link box start on one line), but with more
     room at the top and on both sides, so the two columns come in from the edges of the bigger frame */
  :root.v2-focus .v2-card:has(>.v2-card_links)>.tinko-stage_copy{padding-top:4rem;padding-left:max(2.5rem,10%)}
  :root.v2-focus .v2-card:has(>.v2-card_links)>.v2-card_links{padding-top:4rem;padding-right:max(2.5rem,10%)}
  /* every edge of a card already has a line next to it (the frame on top and left, the menu or the page's side line on
     the right, the Previous / Next bar below), so the card's own border only doubled them: one line each */
  :root.dfs-v2 .v2-card{border-width:0}
  /* a lesson without a video yet (and without a card): a quiet panel instead of the last lesson's video */
  .next_lesson_container.v2-no-video .bunny-player,.next_lesson_container.v2-no-video .v2-focus-btn{visibility:hidden}
  /* the menu tab: waits behind the video's right edge; focus mode slides it out to rest a step (1rem) off that edge, a
     square the chevron's size on the focus button's line (it does the chevron's job there) */
  .v2-menu-box{position:absolute;top:24px;left:calc(100% + ${TAB_GAP}px);z-index:5;display:flex;align-items:center;justify-content:center;
    box-sizing:border-box;width:2rem;height:2rem;padding:0;border:1px solid var(--brand-colors--dark-bage);
    background-color:var(--brand-colors--bage);color:var(--brand-colors--dark_gray);cursor:pointer;visibility:hidden;
    transition:background-color .2s ease}
  .v2-menu-box svg{width:.9375rem;height:.625rem;flex:none}
  .v2-menu-box:hover{background-color:var(--brand-colors--dark-bage)}

  /* as big as fits between the top bar and Previous / Next (--v2-fit, set by fitVideo); past that, black sides */
  :root.v2-focus .bunny-player{background-color:#000}
  :root.v2-focus .bunny-player__before{padding-top:min(56.25%,var(--v2-fit,calc(100svh - 10rem)))}
  :root.v2-focus .bunny-player__placeholder{object-fit:contain}

  /* big screens: the page's frame (side lines, top bar, course) stops growing at FRAME wide, the way the Rhythms page's
     content does, and stays narrow enough that the video and Previous / Next fit under the top bar and the progress
     block (4 + 10 + 6rem, plus a little air). Every part of the frame hangs off Webflow's stroke padding, so that's the
     one thing to move; only the menu has its own 7% */
  :root.dfs-v2{--v2-frame:min(${FRAME}px,max(1000px,calc((100vh - 21.25rem) * 16 / 9 + 20rem)));
    --_ui-styles---stroke--padding:max(7%,calc((100% - var(--v2-frame)) / 2))}
  :root.dfs-v2 .absolute_menu{right:var(--_ui-styles---stroke--padding)}
  /* on whole pixels, so every edge in the frame (and the marks on the video) lands sharp */
  @supports (width:round(1.5px,1px)){
    :root.dfs-v2{--_ui-styles---stroke--padding:round(down,max(7%,calc((100% - var(--v2-frame)) / 2)),1px)}
  }
  /* cards grow with the frame (see "big cards" below) */
  .v2-card>*{zoom:var(--v2-zoom,1)}
}
`;
const style = document.createElement('style');
style.id = 'dfs-course-v2-css';
style.textContent = css;
document.head.appendChild(style);

/* ---------- focus mode ---------- */

const stage = document.querySelector('.next_lesson_container');
const spacing = document.querySelector('.menu_spacing');
const menu = document.querySelector('.absolute_menu');
const block = document.querySelector('.progress_top');          // the progress block above the lesson (grid, title, bar)
const blockInner = document.querySelector('.course_title_box');
const course = document.querySelector('.course');

const button = document.createElement('button');
button.type = 'button';
button.className = 'v2-focus-btn';
button.innerHTML = '<i class="v2-fc is-tl"></i><i class="v2-fc is-tr"></i><i class="v2-fc is-bl"></i><i class="v2-fc is-br"></i><span>' + WORD + '</span>';
const label = button.querySelector('span');

const box = document.createElement('button');
box.type = 'button';
box.className = 'v2-menu-box';
box.innerHTML = BURGER;
box.title = 'Menu';
box.setAttribute('aria-label', 'Show the course menu');

const ready = !!(stage && spacing && menu && course);
if (ready) {
  stage.appendChild(button);
  stage.appendChild(box);
}

// The word: the marks sit SIDE px either side of it, on whole pixels; with no word they close to the 28px square
function fitWord() {
  const w = label.getBoundingClientRect().width;
  button.style.width = w ? Math.round(w - parseFloat(getComputedStyle(label).letterSpacing) + 2 * SIDE) + 'px' : '';
}
// It backs out (or types in) a letter at a time, the marks stepping with it; then() once it's there
let typing = 0, turning = 0;
function retype(to, then) {
  clearInterval(typing);
  const step = () => {
    const now = label.textContent;
    if (now === to) { clearInterval(typing); if (then) then(); return true; }
    label.textContent = to.startsWith(now) ? to.slice(0, now.length + 1) : now.slice(0, -1);
    fitWord();
    return false;
  };
  if (reduce) { while (!step()); return; }
  typing = setInterval(step, LETTER_MS);
}
// In: the word goes, then the marks turn in. Out: the marks turn out, then the word comes back
function dressButton(on) {
  button.setAttribute('aria-label', on ? 'Exit focus mode' : 'Focus mode');
  button.title = on ? 'Exit focus mode' : '';
  clearTimeout(turning);
  if (on) { retype('', () => button.classList.add('is-in')); return; }
  button.classList.remove('is-in');
  turning = setTimeout(() => retype(WORD), reduce ? 0 : 250);
}

let focused = false;
let tl = null;
if (ready) {
  fitWord();
  if (document.fonts) document.fonts.ready.then(fitWord);
}

// Rolling an element up to its top (or back down) only over the part that's on screen, so it starts moving at once
function rollRange(el) {
  const r = el.getBoundingClientRect();
  const shown = Math.min(r.height, Math.max(0, innerHeight - r.top)); // from its top down to the screen's bottom
  const gone = r.height - Math.max(0, Math.min(r.height, -r.top));    // its bottom edge up at its top (or the screen's)
  return { open: `inset(0px 0px ${r.height - shown}px 0px)`, shut: `inset(0px 0px ${gone}px 0px)` };
}

// The room between the top bar and the Previous / Next bar, so the two fill the screen together
function fitVideo() {
  const nav = document.querySelector('.navbar_component');
  const bar = document.querySelector('.course_navigation_bar');
  const room = innerHeight - (nav ? nav.offsetHeight : 0) - (bar ? bar.offsetHeight : 0) - 2;
  root.style.setProperty('--v2-fit', Math.round(Math.min(MAX_H, Math.max(320, room))) + 'px');
}

// Focus mode starts at the top of the page, with the video right under the top bar
function toTop() {
  if (window.scrollY < 1) return;
  if (window.lenis && typeof window.lenis.scrollTo === 'function') window.lenis.scrollTo(0, { duration: reduce ? 0 : 0.7 });
  else window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
}

function enter() {
  const g = window.gsap;
  if (tl) tl.kill();
  root.classList.add('v2-focus');
  fitVideo();
  toTop();
  const away = -(box.offsetWidth + TAB_GAP);
  const from = spacing.getBoundingClientRect().width;
  if (!g || reduce) {
    menu.style.visibility = 'hidden';
    if (block) block.style.height = '0px';
    spacing.style.minWidth = '0px';
    box.style.visibility = 'visible';
    box.style.transform = 'none';
    return;
  }
  const m = rollRange(menu);
  tl = g.timeline();
  // 1. the menu rolls up to its top, and the progress block folds up into the line under the top bar
  tl.fromTo(menu, { clipPath: m.open }, { clipPath: m.shut, duration: 0.55, ease: 'power2.inOut' }, 0);
  tl.set(menu, { visibility: 'hidden' }, 0.55);
  if (block) {
    if (blockInner) tl.to(blockInner, { opacity: 0, duration: 0.35, ease: 'power1.in' }, 0);
    tl.to(block, { height: 0, duration: 0.6, ease: 'power2.inOut' }, 0.05);
  }
  // 2. the video slides out into the room
  tl.fromTo(spacing, { minWidth: from }, { minWidth: 0, duration: 0.75, ease: 'power3.inOut' }, 0.55);
  // 3. the MENU box comes out from behind it
  tl.fromTo(box, { x: away, visibility: 'visible' }, { x: 0, duration: 0.5, ease: 'power3.out' }, 1.2);
}

function leave() {
  const g = window.gsap;
  if (tl) tl.kill();
  const parts = [menu, block, blockInner, spacing, box].filter(Boolean);
  const done = () => {
    root.classList.remove('v2-focus');
    if (g) g.set(parts, { clearProps: 'clipPath,visibility,minWidth,transform,height,opacity' });
    else parts.forEach((el) => el.removeAttribute('style'));
  };
  if (!g || reduce) { done(); return; }
  // what the room and the progress block go back to: their own sizes, measured without the tweens' values
  const now = spacing.getBoundingClientRect().width;
  spacing.style.minWidth = '';
  const to = spacing.getBoundingClientRect().width;
  spacing.style.minWidth = now + 'px';
  let blockH = 0;
  if (block) {
    const h = block.style.height;
    block.style.height = '';
    blockH = block.offsetHeight;
    block.style.height = h;
  }
  g.set(menu, { visibility: 'visible' });
  const m = rollRange(menu);
  if (!menu.style.clipPath) g.set(menu, { clipPath: m.shut });
  tl = g.timeline({ onComplete: done });
  // the same steps backwards: the box slides back in behind the video, the video draws in, then the progress
  // block opens out of the line and the menu rolls down
  tl.to(box, { x: -(box.offsetWidth + TAB_GAP), duration: 0.35, ease: 'power2.in' }, 0);
  tl.set(box, { visibility: 'hidden' });
  tl.fromTo(spacing, { minWidth: now }, { minWidth: to, duration: 0.7, ease: 'power3.inOut' }, 0.25);
  if (block) {
    tl.to(block, { height: blockH, duration: 0.6, ease: 'power2.inOut' }, 0.8);
    if (blockInner) tl.to(blockInner, { opacity: 1, duration: 0.4, ease: 'power1.out' }, 1.1);
  }
  tl.to(menu, { clipPath: m.open, duration: 0.55, ease: 'power2.inOut' }, 0.95);
}

function setFocus(on) {
  on = !!on && desktop.matches && ready;
  if (on === focused) return;
  focused = on;
  dressButton(on);
  button.setAttribute('aria-pressed', on ? 'true' : 'false');
  hideTip(); // the player is about to change size under it
  if (on) enter(); else leave();
}

button.addEventListener('click', () => setFocus(!focused));
box.addEventListener('click', () => setFocus(false));
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape' || !focused) return;
  if (document.fullscreenElement || document.webkitFullscreenElement) return; // Esc leaves fullscreen first
  setFocus(false);
});
desktop.addEventListener('change', () => { if (!desktop.matches) setFocus(false); else fitWord(); });
addEventListener('resize', () => { hideTip(); if (focused) fitVideo(); });

/* ---------- the open lesson ---------- */

const W = 40, H = 12, MID = H / 2, AMP = 3.6, WAVELENGTH = 13, PERIOD = 1300; // svg units, ms per wave

let openItem = document.querySelector('.c_item.is-active');
let waveItem = null, path = null;
let amp = 0, target = 0, phase = 0, last = 0, raf = 0;

function waveIn(item) {
  let wave = item.querySelector('.v2-wave');
  if (!wave) {
    wave = document.createElement('div');
    wave.className = 'v2-wave';
    wave.setAttribute('aria-hidden', 'true');
    wave.innerHTML = `<svg viewBox="0 0 ${W} ${H}" fill="none"><path stroke="currentColor" stroke-width="1.3" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg>`;
    const duration = item.querySelector('.lesson_duration') || item;
    duration.appendChild(wave);
  }
  return wave.querySelector('path');
}

function draw() {
  let d = '';
  for (let x = 0; x <= W; x += 1) {
    const y = MID + amp * AMP * Math.sin((x / WAVELENGTH) * Math.PI * 2 - phase);
    d += (x ? 'L' : 'M') + x + ' ' + y.toFixed(2);
  }
  path.setAttribute('d', d);
}

function tick(now) {
  const dt = Math.min(64, now - (last || now));
  last = now;
  amp += (target - amp) * Math.min(1, dt / 160);
  if (Math.abs(target - amp) < 0.005) amp = target;
  if (!reduce) phase += (dt / PERIOD) * Math.PI * 2 * Math.max(amp, 0.15);
  if (!focused) draw(); // the menu is away in focus mode, nothing to see
  if (amp === target && target === 0) { raf = 0; last = 0; draw(); return; }
  raf = requestAnimationFrame(tick);
}

function run() { if (!raf && path) raf = requestAnimationFrame(tick); }

function setPlaying(playing) {
  if (playing && openItem) {
    if (waveItem !== openItem) {
      if (waveItem) waveItem.classList.remove('v2-wave-on');
      waveItem = openItem;
      path = waveIn(waveItem);
      amp = 0;
    }
    waveItem.classList.add('v2-wave-on');
  }
  target = playing ? 1 : 0;
  if (waveItem) run();
}

function onStatus(player) {
  const s = player.getAttribute('data-player-status');
  if (s === 'playing') setPlaying(true);
  else if (s === 'paused' || s === 'idle' || s === 'ready') setPlaying(false);
  // loading (buffering) keeps the wave as it is
}

// A lesson with no video (and no card over the player) would keep showing the last lesson's video: hide it, pause it
function markNoVideo() {
  if (!stage) return;
  const item = openItem;
  const none = !!item && !item.hasAttribute('data-video-src') && !document.querySelector(`[data-lesson-stage="${item.id}"]`);
  stage.classList.toggle('v2-no-video', none);
  if (none) { const v = document.querySelector('#video-player video'); if (v && !v.paused) v.pause(); }
}

function onLesson() {
  const now = document.querySelector('.c_item.is-active');
  if (now === openItem) return;
  // a lesson that isn't out yet never opens (the course starting on it, Complete and Continue): the midway video does
  if (now && now.hasAttribute('data-soon')) {
    const mid = document.getElementById(SOON_OPENS);
    if (mid && mid !== now && !mid.hasAttribute('data-soon')) { mid.click(); return; }
  }
  openItem = now;
  markNoVideo();
  hideTip();
  if (waveItem && waveItem !== openItem) {
    waveItem.classList.remove('v2-wave-on');
    waveItem = null; path = null;
    if (raf) cancelAnimationFrame(raf);
    raf = 0; last = 0; amp = 0; target = 0;
  }
}

new MutationObserver((records) => {
  let lesson = false;
  for (const r of records) {
    const el = r.target;
    if (r.attributeName === 'data-player-status' && el.matches('[data-bunny-player-init]')) onStatus(el);
    else if (r.attributeName === 'class' && el.classList.contains('c_item')) lesson = true;
  }
  if (lesson) onLesson();
}).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['data-player-status', 'class'] });

/* ---------- lessons that aren't out yet ---------- */

let soonRun = 0;

function playMidway() {
  const mid = document.getElementById(SOON_OPENS);
  if (!mid || mid.hasAttribute('data-soon')) return;
  if (!mid.classList.contains('is-active')) mid.click();   // main.js swaps the lesson in (and closes the phone menu)
  else if (document.body.classList.contains('menu-open')) {
    const burger = document.querySelector('.bold-nav-full__hamburger');
    if (burger) burger.click();
  }
  toTop();
  const run = ++soonRun;   // a second click takes over from the first
  let tries = 0, asked = false;
  (function go() {
    if (run !== soonRun) return;
    const player = document.getElementById('video-player');
    const video = player && player.querySelector('video');
    if (!video || !mid.classList.contains('is-active')) return;
    const mine = player.getAttribute('data-player-src') === mid.getAttribute('data-video-src');
    if (mine && video.readyState >= 1 && video.duration > SOON_AT + 1) {
      try { video.currentTime = SOON_AT; } catch (_) {}
      if (video.paused && !asked) { const play = player.querySelector('.bunny-player__playpause'); if (play) play.click(); }
      return;
    }
    // a player that only loads on play: ask for it once, the jump follows when the video knows its length
    if (mine && !asked && tries === 10 && video.readyState < 1) {
      asked = true;
      const play = player.querySelector('.bunny-player__playpause');
      if (play && video.paused) play.click();
    }
    if (++tries < 100) setTimeout(go, 100);
  })();
}

// before main.js's own row and checkbox handlers: a greyed row opens nothing and can't be ticked
document.addEventListener('click', (e) => {
  const row = e.target.closest && e.target.closest('.c_item[data-soon]');
  if (!row) return;
  e.preventDefault();
  e.stopImmediatePropagation();
  if (e.isTrusted) playMidway();   // Previous / Next and Complete and Continue click rows too: those just stop here
}, true);

/* ---------- the instructor (0.1) ---------- */

const panel = document.querySelector('.v2-instructor_panel');
if (panel && !reduce) {
  new IntersectionObserver((entries) => {
    for (const e of entries) panel.classList.toggle('is-shown', e.isIntersecting); // moves only while it can be seen
  }, { threshold: 0.1 }).observe(panel);
}
// Full width while it starts at least CLEAR px under the menu (a long module open on a small screen can reach it)
const CLEAR = 24;
if (panel && menu) {
  const widen = () => panel.classList.toggle('is-wide',
    desktop.matches && panel.offsetHeight > 0 && panel.getBoundingClientRect().top - menu.getBoundingClientRect().bottom >= CLEAR);
  const sizes = new ResizeObserver(widen);
  sizes.observe(menu);
  sizes.observe(panel);
  addEventListener('resize', widen);
  addEventListener('load', widen);
  if (document.fonts) document.fonts.ready.then(widen); // the text above it settles, and with it where it starts
}

/* ---------- the midway note (2.6) ---------- */

// One field under the 2.6 video. Webflow's own form handling never hears about it: the note goes to the site's form endpoint
// as a "feedback" answer, so it lands in Airtable: Feedback > Fundamentals, Segment "Midway note", text in "Anything else".
const NOTE_HOOK = 'https://dfs-cart.thomas-aukema.workers.dev/forms';
const note = document.querySelector('form[data-midway-form]');
const noteField = note && note.querySelector('textarea');
const noteSend = note && note.querySelector('[type="submit"]');
if (note && noteField && noteSend) {
  const error = note.querySelector('[data-midway-error]');
  const thanks = document.querySelector('[data-midway-thanks]');
  // The button says "Sending" while the note is on its way, at the width it had. Its letters are separate pieces (the
  // rolling hover is main.js's data-button-animate-chars), so those are put back afterwards.
  const word = noteSend.querySelector('[data-button-animate-chars]') || noteSend;
  let letters = null;
  const busy = (on) => {
    if (on) {
      letters = [...word.childNodes];
      noteSend.style.minWidth = noteSend.offsetWidth + 'px';
      word.textContent = 'Sending';
    } else if (letters) {
      word.replaceChildren(...letters);
      noteSend.style.minWidth = '';
      letters = null;
    }
  };
  let sending = false;
  // Webflow greys the button out until its own spam check is done; this form doesn't use that check
  const free = () => {
    if (noteSend.disabled) noteSend.disabled = false;
    if (noteSend.classList.contains('w-form-loading')) noteSend.classList.remove('w-form-loading');
  };
  free();
  new MutationObserver(free).observe(noteSend, { attributes: true, attributeFilter: ['disabled', 'class'] });
  const noteLabel = note.querySelector('label');
  if (noteLabel) noteLabel.htmlFor = noteField.id;   // Webflow drops this link
  const send = async () => {
    const text = noteField.value.trim();
    if (sending) return;
    if (!text) { noteField.focus(); return; }
    sending = true;
    busy(true);
    if (error) error.classList.remove('is-shown');
    let member = {};
    try { member = (await window.$memberstackDom.getCurrentMember()).data || {}; } catch (_) { /* signed out: the note still goes */ }
    let ok = false;
    try {
      ok = (await fetch(NOTE_HOOK, { method: 'POST', body: new URLSearchParams({
        formType: 'feedback', segment: 'Midway note', 'wishes-ideas': text, memberId: member.id || '',
        email: (member.auth && member.auth.email) || '', firstName: (member.customFields && member.customFields['first-name']) || '',
      }) })).ok;
    } catch (_) { /* offline */ }
    sending = false;
    busy(false);
    if (!ok) { if (error) error.classList.add('is-shown'); return; }   // the text stays in the field
    noteField.value = '';
    note.classList.add('is-sent');
    if (thanks) thanks.classList.add('is-shown');
  };
  // on the window, in the capture phase: before Webflow's listener on the document
  addEventListener('submit', (e) => { if (e.target === note) { e.preventDefault(); e.stopImmediatePropagation(); send(); } }, true);
}

/* ---------- lesson tags ---------- */

// workfile ↓, resources ↓ and the like point at the link boxes under the text: a click glides there
document.addEventListener('click', (e) => {
  const tag = e.target.closest && e.target.closest('.course_content .hero_tag.is-template, .course_content .hero_tag.is-work');
  if (!tag) return;
  const links = tag.closest('.course_content').querySelector('.v2-text_links');
  if (!links) return;
  if (window.lenis && typeof window.lenis.scrollTo === 'function') window.lenis.scrollTo(links, { offset: -96, duration: reduce ? 0 : 0.9 });
  else links.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
});

/* ---------- speed tip ---------- */

// Long lessons (7+ minutes; was 8 until 1.1 Before Tinko starts came in at 7:56, Rim 17 Nov) go down better a little faster. A few seconds into one, while it still plays at 1x, a small
// bubble over the speed control says so for a few seconds; a click on it sets 1.5x. Once per video per visit, and it
// leaves early on pause, a speed change or another lesson. Media events don't bubble, so this listens in the capture
// phase (the player element is swapped for every lesson).
const TIP_LONG = 7 * 60, TIP_AT = 8, TIP_FOR = 6500; // s, s, ms
const tipSeen = new Set();
let tip = null, tipTimer = 0;

function tipKey(player) { return player.getAttribute('data-player-src') || ''; }

function hideTip() {
  clearTimeout(tipTimer);
  const el = tip;
  tip = null;
  // a lesson switch copies the whole player, a showing tip included: clear those copies too, and the controls hold
  document.querySelectorAll('.v2-speed-tip').forEach((t) => { t.classList.remove('is-in'); if (t !== el) t.remove(); });
  document.querySelectorAll('.bunny-player.v2-tip-on').forEach((p) => p.classList.remove('v2-tip-on'));
  if (el) setTimeout(() => el.remove(), 450);
}

function showTip(player, video) {
  const speed = player.querySelector('[data-player-control="speed"]');
  if (!speed) return;
  tipSeen.add(tipKey(player));
  const el = document.createElement('div');
  el.className = 'v2-speed-tip';
  el.setAttribute('role', 'status');
  el.textContent = 'We recommend 1.5\u00d7 here';
  player.appendChild(el);
  player.classList.add('v2-tip-on'); // keep the controls (and the speed button) in view while it shows
  tip = el;
  // placed on the next frame, once the layout has settled, then faded in
  requestAnimationFrame(() => { if (tip !== el) return; placeTip(el, player, speed); requestAnimationFrame(() => el.classList.add('is-in')); });
  el.addEventListener('click', () => {
    for (let i = 0; i < 4 && video.playbackRate !== 1.5; i++) speed.click(); // the control steps 1, 1.2, 1.5, 2
    hideTip();
  });
  tipTimer = setTimeout(hideTip, TIP_FOR);
}

// Centred over the "x" of the speed label, its point on the x; shifted only where the player's edge would cut it
function placeTip(el, player, speed) {
  const p = player.getBoundingClientRect(), b = speed.getBoundingClientRect();
  const label = speed.querySelector('[data-player-speed-label]') || speed;
  let x = b.left + b.width / 2;
  const text = label.firstChild;
  if (text && text.nodeType === 3 && text.length) {
    const range = document.createRange();
    range.setStart(text, text.length - 1);
    range.setEnd(text, text.length);
    const r = range.getBoundingClientRect();
    if (r.width) x = r.left + r.width / 2;
  }
  const w = el.offsetWidth, at = x - p.left;
  const left = Math.min(Math.max(8, at - w / 2), p.width - w - 8);
  // the controls slide up 1em as they show, so measure where the speed control rests, not where it is right now
  // (offsets ignore that slide; the bounding box would put the bubble on top of the label)
  // (measured from the "1.0x" label itself, not its button, so the button's own padding can't bring it down)
  let top = 0, n = label;
  while (n && n !== player) { top += n.offsetTop; n = n.offsetParent; }
  if (n !== player) top = label.getBoundingClientRect().top - p.top;
  el.style.left = left + 'px';
  el.style.bottom = (player.offsetHeight - top + 18) + 'px';
  el.style.setProperty('--v2-tip-arrow', (at - left) + 'px');
}

document.addEventListener('timeupdate', (e) => {
  const video = e.target;
  if (!(video instanceof HTMLVideoElement) || tip) return;
  const player = video.closest('[data-bunny-player-init]');
  if (!player || video.paused || video.playbackRate > 1) return;
  if (!(video.duration >= TIP_LONG) || video.currentTime < TIP_AT || video.currentTime > TIP_AT + 60) return;
  if (tipSeen.has(tipKey(player))) return;
  showTip(player, video);
}, true);
document.addEventListener('pause', hideTip, true);
document.addEventListener('ratechange', (e) => { if (tip && e.target.playbackRate !== 1) hideTip(); }, true);

/* ---------- volume ---------- */

// The player (main.js) only mutes. Here the mute button gets a slider (Rim, 14 Dec: "turn it a little softer or
// louder"): it and the button share one wrapper, so hovering either keeps the slider open
// (the slider in a window of its own that opens, see the CSS). A real range input, so it
// drags, takes the arrow keys when focused and reads out as a slider. Dragged down to nothing it mutes, and unmuting
// brings back the last level you settled on. The player element is cloned for every lesson: the slider comes along in
// the clone, and every new video gets the level as soon as it loads or plays (media events, capture phase).
// iPhone and iPad don't let a page set the volume, so they keep the plain mute button.
const VOL_KEY = 'dfs-course-volume';
const volOk = (() => { const v = document.createElement('video'); v.volume = 0.5; return v.volume === 0.5; })();
let volume = 1;
try { const v = parseFloat(localStorage.getItem(VOL_KEY)); if (v > 0 && v <= 1) volume = v; } catch (_) {}
let settled = volume >= 0.1 ? volume : 0.5; // what unmuting returns to after a drag down to nothing

function paintVolume(player, video) {
  const input = player.querySelector('.v2-vol_range');
  if (!input) return;
  const pct = Math.round((video.muted ? 0 : video.volume) * 100);
  if (+input.value !== pct) input.value = pct;
  input.style.setProperty('--v2-vol', pct + '%');
  input.setAttribute('aria-valuetext', pct ? pct + '%' : 'Muted');
}

function dressVolume(player) {
  const video = player.querySelector('video');
  const mute = player.querySelector('[data-player-control="mute"]');
  if (!video || !mute) return;
  if (!mute.closest('.v2-vol')) {
    const wrap = document.createElement('div');
    wrap.className = 'v2-vol';
    const input = document.createElement('input');
    input.type = 'range'; input.min = '0'; input.max = '100'; input.step = '1';
    input.className = 'v2-vol_range';
    input.setAttribute('aria-label', 'Volume');
    const slide = document.createElement('div');
    slide.className = 'v2-vol_slide';
    slide.appendChild(input);
    mute.parentNode.insertBefore(wrap, mute);
    wrap.append(slide, mute);
  }
  if (video.volume !== volume) video.volume = volume;
  paintVolume(player, video);
}

if (volOk) {
  document.querySelectorAll('[data-bunny-player-init]').forEach(dressVolume);
  ['loadstart', 'play', 'volumechange'].forEach((type) => document.addEventListener(type, (e) => {
    const video = e.target;
    const player = video instanceof HTMLVideoElement && video.closest('[data-bunny-player-init]');
    if (!player) return;
    if (type === 'volumechange') paintVolume(player, video); // also the mute button's own clicks
    else dressVolume(player);
  }, true));

  document.addEventListener('input', (e) => {
    const input = e.target;
    if (!input.classList || !input.classList.contains('v2-vol_range')) return;
    const player = input.closest('[data-bunny-player-init]');
    const video = player && player.querySelector('video');
    if (!video) return;
    const v = input.value / 100;
    volume = v > 0 ? v : settled;
    video.volume = volume;
    video.muted = v === 0;
    player.setAttribute('data-player-muted', video.muted ? 'true' : 'false'); // the player's own flag: swaps the icon
    paintVolume(player, video);
  });
  // released (or an arrow key): this is the level to keep
  document.addEventListener('change', (e) => {
    const input = e.target;
    if (!input.classList || !input.classList.contains('v2-vol_range')) return;
    if (input.value >= 10) settled = input.value / 100;
    try { localStorage.setItem(VOL_KEY, String(volume)); } catch (_) {}
  });
  document.addEventListener('pointerdown', (e) => {
    const input = e.target.closest && e.target.closest('.v2-vol_range');
    if (!input) return;
    const wrap = input.closest('.v2-vol');
    wrap.classList.add('is-drag');
    const up = () => { wrap.classList.remove('is-drag'); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); };
    addEventListener('pointerup', up);
    addEventListener('pointercancel', up);
  });
  // the slider pushes the speed control aside as it opens, and the speed tip points at that control: it goes
  document.addEventListener('pointerover', (e) => { if (tip && e.target.closest && e.target.closest('.v2-vol')) hideTip(); });
}

/* ---------- copied ---------- */

// The install line's Copy button (main.js copies it and turns the label into "Copied"): once it has, the same kind of
// bubble as the speed tip rises over the button and says so, then goes. Listens on window in the capture phase, like
// main.js, whose handler stops the click there.
const COPY_FOR = 1900; // ms
let copyPop = null, copyTimer = 0;

function showCopied(button) {
  clearTimeout(copyTimer);
  if (copyPop) copyPop.remove();
  const el = document.createElement('div');
  el.className = 'v2-copy-pop';
  el.setAttribute('role', 'status');
  el.textContent = 'Copied to clipboard';
  document.body.appendChild(el);
  const b = button.getBoundingClientRect();
  const w = el.offsetWidth;
  const x = b.left + b.width / 2 + scrollX;
  const left = Math.max(scrollX + 8, Math.min(x - w / 2, scrollX + innerWidth - w - 8));
  el.style.left = left + 'px';
  el.style.top = (b.top + scrollY - el.offsetHeight - 14) + 'px';
  el.style.setProperty('--v2-tip-arrow', (x - left) + 'px');
  copyPop = el;
  requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('is-in')));
  copyTimer = setTimeout(() => {
    el.classList.remove('is-in');
    setTimeout(() => { el.remove(); if (copyPop === el) copyPop = null; }, 450);
  }, COPY_FOR);
}

addEventListener('click', (e) => {
  const button = e.target.closest && e.target.closest('[data-helper-copy]');
  if (!button) return;
  // the clipboard answers in a moment; the bubble only comes once the label says it worked
  let tries = 0;
  const check = () => {
    if (/copied/i.test(button.textContent)) showCopied(button);
    else if (++tries < 8) setTimeout(check, 60);
  };
  setTimeout(check, 30);
}, true);

/* ---------- big cards ---------- */
// A card fills the whole video frame, which on a big screen (and in focus mode) is far bigger than the size it was set
// in, while its text stays put. Past CARD_W wide, everything in it grows with the card (padding too), up to CARD_MAX,
// so it reads as the same card, just closer. Hidden cards measure 0 and are left alone.
const cardSize = new ResizeObserver((entries) => {
  for (const entry of entries) {
    const w = entry.contentRect.width;
    if (!w) continue;
    entry.target.style.setProperty('--v2-zoom', Math.min(CARD_MAX, Math.max(1, w / CARD_W)).toFixed(3));
  }
});
document.querySelectorAll('.v2-card').forEach((card) => cardSize.observe(card));

/* ---------- download (0.2) ---------- */
// Osmo's download button (Osmo Supply, Rim, 29 Oct), wired the same way: a click fetches [data-download-src] and saves
// it as [data-download-name]; where the host doesn't allow the fetch (CORS), the browser takes it from the link
// itself. data-download-state = idle | downloading | ready | fallback drives the icon (CSS above) for 3 s; the label
// keeps its words, like Osmo's demo (Rim, 30 Oct: no "Downloaded" swap, it flashed). Listens on window in the capture
// phase, before Webflow's href="#" scroll.
const DONE_FOR = 3000; // ms
function saveFile(url, name) {
  const a = document.createElement('a');
  a.href = url;
  if (name) a.download = name;
  a.rel = 'noopener';
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  a.remove();
}
document.querySelectorAll('[data-download-src]').forEach((el) => { el.dataset.downloadState = 'idle'; });
addEventListener('click', async (e) => {
  const el = e.target.closest && e.target.closest('[data-download-src]');
  if (!el) return;
  e.preventDefault();
  e.stopPropagation();
  if (el.dataset.downloadState === 'downloading') return;
  const src = el.getAttribute('data-download-src');
  if (!src) return;
  const name = el.getAttribute('data-download-name') || new URL(src, location.href).pathname.split('/').pop() || 'download';
  el.blur();
  const done = (state) => {
    el.dataset.downloadState = state;
    clearTimeout(el._downloadReset);
    el._downloadReset = setTimeout(() => { el.dataset.downloadState = 'idle'; }, DONE_FOR);
  };
  try {
    el.dataset.downloadState = 'downloading';
    const res = await fetch(src, { mode: 'cors', credentials: 'omit' });
    if (!res.ok) throw new Error('bad status');
    const url = URL.createObjectURL(await res.blob());
    saveFile(url, name);
    done('ready');
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  } catch (err) {
    saveFile(src, name);
    done('fallback');
  }
}, true);

/* ---------- the end ---------- */
// COMPLETE AND CONTINUE types itself in when main.js shows the field (display flex), each letter on its own delay (CSS
// above, --i), the arrow after the last (--n); hidden again, it's ready to type the next time.
const field = document.getElementById('finish_video');
const fieldLabel = field && field.querySelector('.inherit_txt_cl');
if (field && fieldLabel) {
  const text = fieldLabel.textContent;
  field.setAttribute('aria-label', text);
  fieldLabel.setAttribute('aria-hidden', 'true');
  fieldLabel.textContent = '';
  [...text].forEach((ch, i) => {
    const c = document.createElement('span');
    c.className = 'v2-chr';
    c.style.setProperty('--i', i);
    c.textContent = ch;
    if (ch === ' ') c.style.whiteSpace = 'pre';
    fieldLabel.appendChild(c);
  });
  field.style.setProperty('--n', text.length);
  let shown = false;
  new MutationObserver(() => {
    const on = getComputedStyle(field).display !== 'none';
    if (on === shown) return;
    shown = on;
    if (on) requestAnimationFrame(() => requestAnimationFrame(() => field.classList.add('v2-in')));
    else field.classList.remove('v2-in');
  }).observe(field, { attributes: true, attributeFilter: ['style'] });
}

/* ---------- course progress ---------- */
// The percentage is three digit wheels (main.js rolls each one's list with gsap yPercent). Each wheel was as wide as its
// widest digit, so a narrow 1 stood apart from its neighbour ("1 2%"). Now each wheel takes the width of the digit it
// lands on, the empty first one none: once per roll, gliding on the roll's own time and curve (power2.out), so the
// number settles into place instead of twitching with every digit that rolls past (Rim, 30 Oct).
const numbers = document.querySelector('[data-progress-numbers="fundamentals-v2"]');
if (numbers && window.gsap) {
  const wheels = [...numbers.querySelectorAll('.loading__number-group')].map((group) => ({
    group, list: group.querySelector('.loading__number-wrap'), widths: [], at: -1,
  })).filter((w) => w.list);
  const measure = () => wheels.forEach((w) => {
    w.widths = [...w.list.children].map((digit) => {
      if (!digit.textContent.trim()) return 0;
      const range = document.createRange();
      range.selectNodeContents(digit);
      return range.getBoundingClientRect().width;
    });
  });
  // the digit a wheel is heading for (the running roll's end), or the one it shows
  const fit = (w, force) => {
    const n = w.list.children.length;
    const roll = gsap.getTweensOf(w.list, true)[0];
    const y = roll && typeof roll.vars.yPercent === 'number' ? roll.vars.yPercent : Number(gsap.getProperty(w.list, 'yPercent')) || 0;
    const at = Math.max(0, Math.min(n - 1, Math.round(-y / (100 / n))));
    if (at === w.at && !force) return;
    w.at = at;
    const left = roll ? roll.duration() * (1 - roll.progress()) : 0;
    w.group.style.transition = left > 0.05 ? `width ${left.toFixed(2)}s cubic-bezier(.33,1,.68,1)` : 'none';
    w.group.style.width = (w.widths[at] || 0).toFixed(2) + 'px';
  };
  measure();
  wheels.forEach((w) => fit(w, true));
  if (document.fonts) document.fonts.ready.then(() => { measure(); wheels.forEach((w) => fit(w, true)); });
  wheels.forEach((w) => new MutationObserver(() => fit(w)).observe(w.list, { attributes: true, attributeFilter: ['style'] }));
}
// The bar: --v2-fill follows the fill as main.js moves it; when it grows, one light runs root to head (CSS above)
const juice = document.querySelector('.progress_juice');
if (juice && window.gsap) {
  let last = null;
  new MutationObserver(() => {
    const x = Number(gsap.getProperty(juice, 'xPercent')) || 0;
    juice.style.setProperty('--v2-fill', (100 + x).toFixed(2) + '%');
    if (last !== null && x > last + 0.05 && !juice.classList.contains('v2-pulse')) {
      juice.classList.add('v2-pulse');
      juice.addEventListener('animationend', () => juice.classList.remove('v2-pulse'), { once: true });
    }
    last = x;
  }).observe(juice, { attributes: true, attributeFilter: ['style'] });
}
