# Critters

`python design/critters/build.py [name ...]`, from the repo root, writes one sheet per critter to `site/img/critters/`, 12 frames to a row:
four rows are the 48 frames of one stride, the fifth is the critter in the air. It needs Pillow, numpy and ffmpeg. It prints each one's
sizes: copy them to `CAST` in `site/critters.js`. `stride` there is how far the ground goes by in one stride. It is printed for the
characters; for the pets it is estimated from how fast the planted paws slide back. Darkrai floats, so his is only a pace.

| Source | What it is |
|---|---|
| `clips/NAME.mp4` | Hikaru's eight pets walking in place and then floating, made with Higgsfield from the prompt in `walk-prompt.md`. A stride there has 17 to 27 frames; ffmpeg works out the ones between from the motion, and where a paw comes out smeared or broken off the nearest real frame is used |
| `characters.webp` | a sheet Hikaru supplied: Mudkip, Piplup, Totodile, Bulbasaur, Darkrai, Creeper, Toph, Steve. One drawing of each is cut at the joints and moved like a paper puppet (`puppets.py`), never redrawn; mirrored where the figure looks left, because all walk to the right. Its Darkrai (an arm is missing) and its Steve are not used |
| `darkrai.webp` | the Darkrai Hikaru supplied, in two poses. They are used as they are, only mirrored to face right: half of the frames show one, half the other, and the page makes him hover |
| `steve.webp` | the Steve Hikaru supplied, in two poses. The faces of his boxes are cut out of the picture and the arms and legs turned (`steve` in `puppets.py`) |
| `pets.webp`, `trio.webp` | the pets' opening pictures: Yuki (golden), Momo (female Siamese: white paws and scarf), Kana (tabby), Hana (tabby with white patches), Sansão (male Siamese: whole face black); Hana (black Labrador), Ryo (Akita), Sakura (small, densely striped tabby). Higgsfield `gpt_image_2_6`, jobs 4881db6e-ba28-4df4-a351-b8f3f247237c and e5c69527-01f9-4ccf-8a7d-b00118e94f6a |

Sizes, from Hikaru: Sansão is the biggest cat and Momo a little smaller; Kana and Hana are twins, smaller than both; Sakura is
a little smaller still. The Labrador and the Akita are bigger than the golden. All stay near Toph's height. Heights are page pixels, at
most 65 (the lane is 70; `--crit` in `site/styles.css` shrinks both on a phone).
