# Plain mode's project pictures (Higgsfield, 2026-12)

Generated illustrations that look like photographs, one per project, each from a real picture of that project: the room's map, the
AquaSense diagram and dashboard, an ECOS room, Ferrovia's map, the Fábio title screen, the safe's display, MyLarpList's home screen.
They are not photographs of the prototypes, and their alt texts say "illustration".

Model `auto` (Nano Banana 3; Seedream 5.5 for ECOS and the portfolio's edit), 3:2, 2k. Every prompt follows the same shape:

```
The reference is {WHAT IT IS} from the author's own {PROJECT}. Make a photorealistic {photograph | film still} of {THE REAL SCENE}.
{WHAT MUST BE THERE, and any words on a display, quoted exactly.} {Low-key light with the project's colour as the accent.}
{Lens, grain, documentary or engineering photography.} No people, no logos, no brands, no recognizable characters.
```

The portfolio took a second pass (use case `edit`) that turned the game screens into a green terminal and abstract shapes, so that
nothing in the room belongs to someone else's game.

`python design/pictures/build.py` crops them into `site/img/` (1120x700). A picture whose subject sits under the page's fade (right side
in the 1st, 3rd, 5th and 7th projects, left in the others, on a wide screen) can be mirrored there, if it has no text.
