# Critters

In every sheet row 1 is the stride, row 2 the legs together; the background is transparent. The pets were drawn with Higgsfield
(`gpt_image_2_6`, quality high, 2k, 1920x1088, two versions of each, the better one kept).

| Sheet | Source | Columns |
|---|---|---|
| `pets.webp` | job 4881db6e-ba28-4df4-a351-b8f3f247237c | Yuki (golden), Momo (female Siamese: white paws and scarf), Kana (tabby), Hana (tabby with white patches), Sansão (male Siamese: whole face black) |
| `trio.webp` | job e5c69527-01f9-4ccf-8a7d-b00118e94f6a, style reference the job above; the Labrador's coat darkened to 74% | Hana (black Labrador), Ryo (Akita), Sakura (small, densely striped tabby) |
| `characters.webp` | a picture Hikaru supplied, cut out and laid on this grid; not redrawn. The second Darkrai is mirrored, both have a thin violet rim so they read on the dark page, and the two frames of Darkrai, Creeper and Toph were brought to the same height | Mudkip, Piplup, Totodile, Bulbasaur, Darkrai, Creeper, Toph |
| `pixel.webp` | the grids that `site/critters.js` held at commit 6d409c3, 6 px a cell; only Steve is still used | Toph, Bulbasaur, Steve, Creeper |

Sizes, from Hikaru: Sansão is the biggest cat and Momo a little smaller; Kana and Hana are twins, smaller than both; Sakura is
a little smaller still. The Labrador and the Akita are bigger than the golden. All stay near Toph's height.

To rebuild `site/img/critters.webp`, from the repo root:

```
python design/critters/build.py site/img/critters.webp design/critters/pets.webp:5:yuki=60,momo=50,kana=45,hana=45,sansao=55 design/critters/trio.webp:3:hana=65,ryo=65,sakura=40 design/critters/characters.webp:7:mudkip=44,piplup=38,totodile=47,bulbasaur=40,darkrai=60,creeper=60,toph=54 design/critters/pixel.webp:4:-,-,steve=54,-
```

A `-` skips a column. It prints each figure's size and place in the sheet: copy them to `CAST` in `site/critters.js`. Heights are page pixels, at
most 65 (the lane is 70; `--crit` in `site/styles.css` shrinks both on a phone).
