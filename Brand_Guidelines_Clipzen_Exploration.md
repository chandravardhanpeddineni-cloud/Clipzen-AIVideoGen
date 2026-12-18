# Clipzen Brand Guidelines — Visual Exploration

## 1. Design brief

Clipzen is an internal creative workspace for turning an idea into an educational video. The interface should feel like a carefully designed professional creative tool. Aim for clear hierarchy, confident typography, generous space, precise controls and a small amount of distinctive color.

These are three proposed directions for comparison in Google Stitch. They share the same product structure so the team can evaluate the visual language fairly. No direction is approved yet.

The dashboard brand is independent of the Field Notes video art direction. Keep the approved Field Notes look inside generated videos. Video thumbnails may introduce its cream, green and terracotta colors into the application naturally.

### Shared principles

- Put the user's projects and next action first. The homepage is the signed-in personal dashboard.
- Make the identity recognizable through typography, color and a custom geometric mark.
- Use mostly neutral surfaces with one strong action color and one restrained accent.
- Let real video thumbnails provide visual richness. Use simple abstract diagrams for missing thumbnails.
- Keep borders, shadows and motion subtle. Avoid decorative gradients, glowing outlines, excessive glass effects and a wall of identical cards.
- Use a consistent icon family with visible labels for important actions. Reserve color for meaning.
- Keep future, creative character in the geometry and motion of a few details, with legibility across the entire application.

## 2. Direction A — Cobalt Paper

**Character**  
Precise, contemporary and energetic. Cool paper surfaces and vivid cobalt give the workspace an editorial, technical identity. Recommended starting direction.

| Token | Value | Use |
|---|---|---|
| canvas | #F5F6F8 | Application background |
| surface | #FFFFFF | Panels, menus and project cards |
| ink | #17243B | Headings and main text |
| muted | #526178 | Secondary text |
| border | #DDE2EA | Dividers and quiet outlines |
| primary | #315DFF | Main actions, selected navigation |
| accent | #BCEB6B | Small decorative markers or selected visual details |
| primary text | #FFFFFF | Text on primary buttons |

Use cobalt sparingly across the page. Lime is a small visual accent, with dark text when it carries information. Avoid using lime as small text on white.

**Typography**  
Use Manrope for headings and interface text, with system sans-serif fallback. Headings use 650–700 weight. Body uses 400–500. The open letterforms keep dense project information readable.

**Signature detail**  
A simple mark of offset rectangular frames suggests a video sequence. Repeat the frame geometry lightly in empty-state art and thumbnail placeholders.

**Best for**  
A polished creative tool with a confident, slightly futuristic personality.

## 3. Direction B — Verdant Signal

**Character**  
Calm, intentional and modern. Deep green ink and teal actions give the product a distinct identity with a quiet connection to the Field Notes videos.

| Token | Value | Use |
|---|---|---|
| canvas | #F3F5EF | Application background |
| surface | #FFFFFF | Panels, menus and project cards |
| ink | #183C35 | Headings and main text |
| muted | #4D645E | Secondary text |
| border | #DCE4D9 | Dividers and quiet outlines |
| primary | #087F69 | Main actions, selected navigation |
| accent | #D5F263 | Small highlight and decorative details |
| primary text | #FFFFFF | Text on primary buttons |

Keep lime in small areas. Use the primary teal for interaction and dark ink for text on the accent.

**Typography**  
Use DM Sans for headings and interface text, with system sans-serif fallback. Use 650–700 for headings and 400–500 for body text. Give headings a little more breathing room.

**Signature detail**  
A compact mark made from three connected nodes suggests an idea becoming a sequence. Apply subtle connecting lines to placeholders and workflow indicators.

**Best for**  
A calm professional workspace with an approachable creative identity.

## 4. Direction C — Violet Clay

**Character**  
Expressive and precise. Violet paired with warm off-white brings a creative studio feel. Muted clay provides warmth without saturating the interface.

| Token | Value | Use |
|---|---|---|
| canvas | #F7F3F2 | Application background |
| surface | #FFFFFF | Panels, menus and project cards |
| ink | #30243B | Headings and main text |
| muted | #61546A | Secondary text |
| border | #E5DCE2 | Dividers and quiet outlines |
| primary | #7045D8 | Main actions, selected navigation |
| accent | #ED976D | Small decorative highlights |
| primary text | #FFFFFF | Text on primary buttons |

Use the clay accent for small illustrations and selected details. Keep violet as the primary interaction color.

**Typography**  
Use Space Grotesk for headings and DM Sans for interface text. Use 600–700 for headings and 400–500 for body text. Check the heading shapes at small sizes before adoption.

**Signature detail**  
A geometric mark of two intersecting planes suggests an editable sequence. Use the same angles in empty states and restrained decorative linework.

**Best for**  
A creative studio identity with more personality and a slightly more expressive edge.

## 5. Shared design system

### Typography scale

| Role | Desktop | Weight | Use |
|---|---|---|---|
| Display | 40 / 48 px | 650–700 | Dashboard greeting or major page heading |
| Heading 1 | 32 / 40 px | 650–700 | Page titles |
| Heading 2 | 24 / 32 px | 600–700 | Section headings |
| Heading 3 | 18 / 26 px | 600 | Project titles and panel headings |
| Body | 15 / 24 px | 400–500 | Reading and forms |
| Label | 13 / 18 px | 500–600 | Controls and metadata |
| Caption | 12 / 16 px | 500 | Supplementary information |

Use sentence case. Limit uppercase to short labels where it improves scanning. Keep text aligned to the same baseline. Check font availability and licensing before production.

### Layout

- Start with a 240 px desktop sidebar and a flexible content area.
- Use 32–48 px desktop page padding and a consistent 8 px spacing scale.
- Use 24 px gaps between major sections and 16–20 px between cards.
- Display project cards in a responsive grid of two or three columns when space allows.
- Collapse navigation to a compact header and menu on smaller screens.
- Avoid fixed-height text containers that clip longer names.

### Components

| Component | Direction |
|---|---|
| Primary button | Solid primary color, white label, 10 px radius, 44 px minimum height |
| Secondary button | Surface background, quiet border, ink label |
| Icon button | Clear accessible label, visible focus, generous target |
| Project card | 12 px radius, thin border, 16:9 thumbnail crop, title and status below |
| Status chip | Text plus a small indicator, neutral styling for draft, distinct success and error states |
| Input | Visible label, 10 px radius, 44 px minimum height, clear focus and error states |
| Dialog | Focused panel, clear title, action hierarchy, explicit cancel |
| Navigation | Simple line icons with text, soft selected background and primary accent |
| Empty state | Small bespoke vector illustration, short message, one primary action |
| Video player | Vertical 9:16 frame with controls and a separate caption editing area |

Use a consistent line icon set such as Lucide. Choose recognizable icons for dashboard, new video, play, download, settings, edit, delete and retry. Pair ambiguous icons with text. Do not use sparkle icons as a default symbol for every AI action.

### States and motion

Use explicit labels for Draft, In review, Rendering, Completed, Failed and Cancelled. Add semantic success, warning and error colors after selecting a direction. Never depend on color alone. Check text contrast on every surface and in every state.

Use 120–180 ms transitions for hover and focus, and up to 240 ms for dialogs or panels. Keep motion tied to user actions. Honor reduced-motion preferences. Show real progress only when available.

### Accessibility

Aim for WCAG AA text contrast, visible keyboard focus, labeled controls, keyboard-operated dialogs and comfortable touch targets. Use descriptive error messages. Check the final color combinations, including hover and disabled states, in the selected design.

## 6. Homepage experiment in Stitch

Use the same signed-in dashboard content for all three concepts. This makes color, type, spacing and visual character easy to compare.

**Shared content**

- Left navigation with Clipzen wordmark, Dashboard, Create video and Settings.
- Header with “Your workspace” and a prominent “Create new video” action.
- “Recent projects” section with a grid of six sample projects.
- Sample titles such as “How the water cycle works”, “Why cities get warmer” and “How a battery stores energy”.
- Mix Completed, Draft, Rendering and Failed states with meaningful thumbnails.
- A small project menu for rename and delete.
- A separate empty-state variant with the create action.

### Stitch prompt A

~~~text
Design a high-fidelity desktop web dashboard for Clipzen, an internal educational video creation workspace. Use the Cobalt Paper direction. Background #F5F6F8, white panels, ink #17243B, muted #526178, border #DDE2EA, cobalt #315DFF for primary actions, and tiny #BCEB6B accents. Use Manrope typography with bold clear headings. Create a distinctive geometric video-frame logo. Use a 240px sidebar with Dashboard, Create video and Settings. Main area has a compact “Your workspace” heading, a Create new video button and a Recent projects grid with six realistic educational video thumbnails, project titles, dates and status labels. Include draft, rendering, completed and failed states. Use generous spacing, precise thin borders, restrained rounded corners and simple line icons. Aim for a professional creative tool with an editorial technical feel. Avoid glowing effects, heavy gradients, generic AI sparkles and oversized marketing hero sections. Show the signed-in product homepage.
~~~

### Stitch prompt B

~~~text
Design a high-fidelity desktop web dashboard for Clipzen, an internal educational video creation workspace. Use the Verdant Signal direction. Background #F3F5EF, white panels, dark green ink #183C35, muted #4D645E, borders #DCE4D9, teal #087F69 for primary actions and small #D5F263 accents. Use DM Sans typography. Create a distinctive connected-node geometric logo. Use a 240px sidebar with Dashboard, Create video and Settings. Main area has a compact “Your workspace” heading, a Create new video button and a Recent projects grid with six realistic educational video thumbnails, project titles, dates and status labels. Include draft, rendering, completed and failed states. Use generous spacing, precise thin borders, restrained rounded corners and simple line icons. Aim for a calm, modern professional creative tool. Avoid glowing effects, heavy gradients, generic AI sparkles and oversized marketing hero sections. Show the signed-in product homepage.
~~~

### Stitch prompt C

~~~text
Design a high-fidelity desktop web dashboard for Clipzen, an internal educational video creation workspace. Use the Violet Clay direction. Background #F7F3F2, white panels, ink #30243B, muted #61546A, borders #E5DCE2, violet #7045D8 for primary actions and small #ED976D accents. Use Space Grotesk headings and DM Sans interface text. Create a distinctive geometric intersecting-plane logo. Use a 240px sidebar with Dashboard, Create video and Settings. Main area has a compact “Your workspace” heading, a Create new video button and a Recent projects grid with six realistic educational video thumbnails, project titles, dates and status labels. Include draft, rendering, completed and failed states. Use generous spacing, precise thin borders, restrained rounded corners and simple line icons. Aim for an expressive professional creative studio. Avoid glowing effects, heavy gradients, generic AI sparkles and oversized marketing hero sections. Show the signed-in product homepage.
~~~

## 7. Review and selection

1. Generate each direction with the same dashboard content and comparable viewport.
2. Compare hierarchy, readability, distinctive identity, thumbnail balance and button visibility.
3. Pick one direction or explicitly identify which elements to combine.
4. Refine the selected homepage with empty, loading, error and mobile states.
5. Record approved colors, type, spacing, components and interaction decisions in a final design system.
6. Apply that system to new video, storyboard review, render status, preview and publishing screens.

No frontend implementation is required during this exploration. Start implementation after the visual direction and key screen states are approved.

## Reference

[Google Stitch](https://stitch.withgoogle.com/) is the proposed design exploration tool. [Google's Stitch overview](https://blog.google/innovation-and-ai/models-and-research/google-labs/stitch-ai-ui-design/) describes its prompt-based design workflow.
